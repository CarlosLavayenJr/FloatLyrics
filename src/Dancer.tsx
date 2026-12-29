import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { getBeatPosition, type BeatGrid } from "./lib/beat";
import type { SpotifyPlayback } from "./lib/spotify";
import { blendPoses, getDancePose, getStickDrawing, restPose, smoothStep } from "./stickFigure";

export type BuddyKind = "off" | "mono" | "stick" | "crew";

// Mono's artwork is personal and gitignored; the option only appears when it is present locally.
const privateArt = import.meta.glob<string>("./assets/private/monkey-*-ink.png", {
  eager: true,
  query: "?url",
  import: "default"
});
const monoBodyUrl = privateArt["./assets/private/monkey-body-ink.png"];
const monoArmUrl = privateArt["./assets/private/monkey-arm-ink.png"];
export const hasMonoArt = Boolean(monoBodyUrl && monoArmUrl);

const monoAspect = 1115 / 1297;
const stickUnitHeight = 124;
const sideLayoutAspect = 2.3;
const travelEveryBeats = 32;
const travelBeats = 2;
const idleBpm = 42;
const boilFrameMs = 120;
const crewOffsets = [0, 0.04, -0.03, 0.06, -0.05, 0.02];
const headphonesChangeMs = 1100;
const svgNamespace = "http://www.w3.org/2000/svg";

type StickFigure = { group: SVGGElement; thin: SVGPathElement; thick: SVGPathElement };

type DancerProps = {
  kind: BuddyKind;
  grid: BeatGrid;
  playback: SpotifyPlayback | null;
  playbackUpdatedAt: number;
  syncAdjustmentMs: number;
  controlsRef: RefObject<HTMLElement | null>;
};

function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

export default function Dancer({
  kind,
  grid,
  playback,
  playbackUpdatedAt,
  syncAdjustmentMs,
  controlsRef
}: DancerProps) {
  const stage = useRef<HTMLDivElement | null>(null);
  const monoRig = useRef<HTMLDivElement | null>(null);
  const monoArm = useRef<HTMLDivElement | null>(null);
  const monoHeadphones = useRef<SVGSVGElement | null>(null);
  const stickSvg = useRef<SVGSVGElement | null>(null);
  const boilNoise = useRef<SVGFETurbulenceElement | null>(null);
  const live = useRef({ grid, playback, playbackUpdatedAt, syncAdjustmentMs });
  live.current = { grid, playback, playbackUpdatedAt, syncAdjustmentMs };

  useEffect(() => {
    const stageElement = stage.current;
    if (kind === "off" || !stageElement) return;
    const measuredStage = stageElement;

    const reducedMotion = prefersReducedMotion();
    let width = 0;
    let height = 0;
    let floorY = 0;
    let figures: StickFigure[] = [];
    let animationFrame = 0;
    let lastFrameAt = performance.now();
    let lastBoilAt = 0;
    let boilSeed = 0;
    let idleBeat = 0;
    let smoothedProgress = -1;
    let energy = 0;
    let frameCount = 0;
    let headphones = 0;
    let reachForCups = 0;

    function measure() {
      width = measuredStage.clientWidth;
      height = measuredStage.clientHeight;
      const stageTop = measuredStage.getBoundingClientRect().top;
      const controls = controlsRef.current;
      floorY = controls
        ? Math.min(height - 4, controls.getBoundingClientRect().top - stageTop + 2)
        : height - 8;
      if (kind === "stick" || kind === "crew") buildStickFigures();
    }

    function getCrewLayout() {
      const figureHeight = Math.min(110, Math.max(40, floorY * 0.42));
      const count = Math.min(14, Math.max(3, Math.round(width / (figureHeight * 0.85))));
      return { figureHeight, count };
    }

    function buildStickFigures() {
      const svg = stickSvg.current;
      if (!svg) return;
      const count = kind === "crew" ? getCrewLayout().count : 1;
      svg.setAttribute("viewBox", `0 0 ${Math.max(1, width)} ${Math.max(1, height)}`);
      if (figures.length === count) return;

      svg.replaceChildren();
      figures = Array.from({ length: count }, () => {
        const group = document.createElementNS(svgNamespace, "g");
        const thin = document.createElementNS(svgNamespace, "path");
        const thick = document.createElementNS(svgNamespace, "path");
        thick.classList.add("stick-thick");
        group.append(thin, thick);
        svg.appendChild(group);
        return { group, thin, thick };
      });
    }

    function getProgressMs(deltaMs: number) {
      const { playback: currentPlayback, playbackUpdatedAt: updatedAt, syncAdjustmentMs: adjustment } = live.current;
      if (!currentPlayback) return null;

      const rawProgress = currentPlayback.is_playing
        ? currentPlayback.progress_ms + Math.max(0, Date.now() - updatedAt)
        : currentPlayback.progress_ms;
      const target = rawProgress - adjustment;

      // Polls land every second with a little jitter; glide towards them instead of jumping.
      if (smoothedProgress < 0 || Math.abs(target - smoothedProgress) > 400) {
        smoothedProgress = target;
      } else {
        if (currentPlayback.is_playing) smoothedProgress += deltaMs;
        smoothedProgress += (target - smoothedProgress) * 0.08;
      }
      return smoothedProgress;
    }

    function getSoloPlacement(beat: number, figureWidth: number) {
      const isSide = width / Math.max(1, height) >= sideLayoutAspect;
      if (!isSide) {
        return { x: width / 2, opacity: 0.16, facing: 1 };
      }

      const leftX = 20 + figureWidth * 0.6;
      const rightX = width - 36 - figureWidth * 0.6;
      if (reducedMotion) return { x: leftX, opacity: 0.5, facing: 1 };

      const lap = Math.floor(beat / travelEveryBeats);
      const intoLap = beat - lap * travelEveryBeats;
      const fromRight = lap % 2 === 1;
      const travel = smoothStep((intoLap - (travelEveryBeats - travelBeats)) / travelBeats);
      const start = fromRight ? rightX : leftX;
      const end = fromRight ? leftX : rightX;
      const isTravelling = travel > 0 && travel < 1;
      const facing = isTravelling ? (end > start ? 1 : -1) : fromRight ? -1 : 1;
      return { x: start + (end - start) * travel, opacity: 0.5, facing };
    }

    function renderMono(beat: number, down: number, sway: number) {
      const rig = monoRig.current;
      const arm = monoArm.current;
      if (!rig || !arm) return;

      const isSide = width / Math.max(1, height) >= sideLayoutAspect;
      const figureHeight = Math.max(40, (floorY - 30) * (isSide ? 0.9 : 0.95));
      const figureWidth = figureHeight * monoAspect;
      const placement = getSoloPlacement(beat, figureWidth);
      const up = 1 - down;
      const impact = down ** 4;
      const lift = up * figureHeight * 0.06 * energy;
      const tilt = sway * 6 * energy;
      const squashX = 1 + impact * 0.05 * energy;
      const squashY = 1 - impact * 0.06 * energy;

      // A quick paper-flip turn every 16 beats while dancing in place.
      const intoTurn = beat - Math.floor(beat / 16) * 16;
      const turn = intoTurn > 15 && energy > 0.6 ? Math.cos(Math.PI * (intoTurn - 15)) : 1;
      const turns = Math.floor(beat / 16) % 2 === 1 ? -1 : 1;
      const facing = placement.facing * turns * (Math.abs(turn) < 0.08 ? 0.08 * Math.sign(turn || 1) : turn);

      rig.style.width = `${figureWidth}px`;
      rig.style.height = `${figureHeight}px`;
      rig.style.opacity = String(placement.opacity);
      rig.style.transform =
        `translate(${placement.x - figureWidth / 2}px, ${floorY - figureHeight - lift}px) ` +
        `rotate(${tilt}deg) scale(${facing * squashX}, ${squashY})`;

      const gear = monoHeadphones.current;
      if (gear) {
        gear.style.opacity = String(Math.min(1, headphones * 4));
        gear.style.transform = `translateY(${((1 - smoothStep(headphones)) * 15).toFixed(2)}%)`;
      }

      const raised = Math.floor(beat / 16) % 2 === 1;
      arm.style.transform = raised
        ? `translate(0, -5%) rotate(${-14 + Math.sin(Math.PI * beat) * 12 * energy}deg) scale(1.05, -1.3)`
        : `rotate(${-up * 34 * energy}deg)`;
    }

    function drawFigure(
      figure: StickFigure,
      seed: string,
      beat: number,
      bpm: number,
      isIdle: boolean,
      x: number,
      scale: number,
      facing: number,
      opacity: number
    ) {
      const pose = blendPoses(restPose, getDancePose(seed, beat, bpm, isIdle), energy);
      const drawing = getStickDrawing(pose, headphones, reachForCups);
      const spin = Math.cos(2 * Math.PI * pose.spin);
      const turn = Math.abs(spin) < 0.06 ? 0.06 * Math.sign(spin || 1) : spin;
      figure.thin.setAttribute("d", drawing.thin);
      figure.thick.setAttribute("d", drawing.thick);
      figure.group.setAttribute(
        "transform",
        `translate(${(x + pose.shiftX * scale * facing).toFixed(1)} ${floorY.toFixed(1)}) ` +
          `scale(${(scale * facing * turn).toFixed(3)} ${scale.toFixed(3)})`
      );
      figure.group.style.opacity = String(opacity);
    }

    function renderStick(beat: number, bpm: number, seed: string, isIdle: boolean) {
      if (figures.length === 0) return;

      if (kind === "stick") {
        const isSide = width / Math.max(1, height) >= sideLayoutAspect;
        const figureHeight = Math.max(40, (floorY - 24) * (isSide ? 0.88 : 0.92));
        const scale = figureHeight / stickUnitHeight;
        const placement = getSoloPlacement(beat, 60 * scale);
        drawFigure(figures[0], seed, beat, bpm, isIdle, placement.x, scale, placement.facing, placement.opacity);
        return;
      }

      const { figureHeight, count } = getCrewLayout();
      const scale = figureHeight / stickUnitHeight;
      const spacing = (width - 40) / count;
      figures.forEach((figure, index) => {
        const offset = crewOffsets[index % crewOffsets.length];
        const facing = index % 2 === 0 ? 1 : -1;
        const x = 20 + spacing * (index + 0.5);
        drawFigure(figure, `${seed}:${index}`, beat + offset, bpm, isIdle, x, scale, facing, 0.28);
      });
    }

    function frame(now: number) {
      animationFrame = window.requestAnimationFrame(frame);
      const deltaMs = Math.min(100, now - lastFrameAt);
      lastFrameAt = now;
      frameCount += 1;
      if (frameCount % 30 === 0) measure();

      const { grid: currentGrid, playback: currentPlayback } = live.current;
      const progressMs = getProgressMs(deltaMs);
      const isDancing = Boolean(currentPlayback?.is_playing) && progressMs !== null;
      const targetEnergy = (isDancing ? 1 : 0.22) * (reducedMotion ? 0.3 : 1);
      energy += (targetEnergy - energy) * Math.min(1, deltaMs / 400);

      // Headphones go on when the music starts and back around the neck when it stops.
      const headphonesTarget = isDancing ? 1 : 0;
      const headphonesStep = deltaMs / (reducedMotion ? headphonesChangeMs / 4 : headphonesChangeMs);
      const isMovingHeadphones = headphones !== headphonesTarget;
      headphones = headphonesTarget > headphones
        ? Math.min(1, headphones + headphonesStep)
        : Math.max(0, headphones - headphonesStep);
      reachForCups = isMovingHeadphones ? Math.min(1, Math.min(headphones, 1 - headphones) * 5) : 0;

      let beat: number;
      if (isDancing && progressMs !== null) {
        beat = getBeatPosition(currentGrid, progressMs);
        idleBeat = beat;
      } else {
        idleBeat += (deltaMs / 60000) * idleBpm;
        beat = idleBeat;
      }

      if (now - lastBoilAt > boilFrameMs && boilNoise.current && !reducedMotion) {
        lastBoilAt = now;
        boilSeed = (boilSeed + 1) % 5;
        boilNoise.current.setAttribute("seed", String(boilSeed + 1));
      }

      const down = 0.5 + 0.5 * Math.cos(2 * Math.PI * beat);
      const sway = Math.cos(Math.PI * beat);
      const seed = currentPlayback ? `${currentPlayback.title}|${currentPlayback.artist}` : "idle";
      if (kind === "mono") renderMono(beat, down, sway);
      else renderStick(beat, currentGrid.bpm, seed, !isDancing);
    }

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(measuredStage);
    measure();
    animationFrame = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      stickSvg.current?.replaceChildren();
    };
  }, [kind, controlsRef]);

  if (kind === "off" || (kind === "mono" && !hasMonoArt)) return null;

  return (
    <div className={`dancer-stage dancer-${kind}`} ref={stage} aria-hidden="true">
      <svg className="dancer-defs" width="0" height="0" focusable="false">
        <filter id="dancer-boil" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence ref={boilNoise} type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="1" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="3.2" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      {kind === "mono" ? (
        <div className="mono-rig" ref={monoRig}>
          <div className="mono-part" style={{ "--mono-art": `url("${monoBodyUrl}")` } as CSSProperties} />
          <div
            className="mono-part mono-arm"
            ref={monoArm}
            style={{ "--mono-art": `url("${monoArmUrl}")` } as CSSProperties}
          />
          <svg className="mono-headphones" ref={monoHeadphones} viewBox="0 0 1115 1297" focusable="false">
            <path className="mono-headphones-band" d="M324 150 Q492 -250 676 140" />
            <rect className="mono-headphones-cup" x="292" y="118" width="62" height="114" rx="28" />
            <rect className="mono-headphones-cup" x="648" y="108" width="62" height="114" rx="28" />
          </svg>
        </div>
      ) : (
        <svg className="stick-stage" ref={stickSvg} />
      )}
    </div>
  );
}
