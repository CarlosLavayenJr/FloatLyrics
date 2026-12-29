import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { createAmbience, type AmbienceView } from "./ambience";
import type { DanceProfile } from "./danceStyles";
import { createPoseSpring } from "./poseSpring";
import { getBeatPosition, type BeatGrid } from "./lib/beat";
import { getSectionAt, type SectionKind, type SongSection } from "./lib/sections";
import type { SpotifyPlayback } from "./lib/spotify";
import {
  applyWind,
  blendPoses,
  getDancePose,
  getPhraseHeadphones,
  getPropReveal,
  getStickDrawing,
  getTravelFraction,
  getTravelPlan,
  getTravelProps,
  projectPropPoint,
  sectionTakesOver,
  phraseBeats,
  restPose,
  smoothStep
} from "./stickFigure";

export type BuddyKind = "off" | "mono" | "stick";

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
const travelEveryPhrases = 4;
const headphonesChangeMs = 1100;
const svgNamespace = "http://www.w3.org/2000/svg";

type StickFigure = {
  props: SVGPathElement;
  group: SVGGElement;
  shadow: SVGPathElement;
  thin: SVGPathElement;
  thick: SVGPathElement;
};

type DancerProps = {
  kind: BuddyKind;
  grid: BeatGrid;
  playback: SpotifyPlayback | null;
  playbackUpdatedAt: number;
  syncAdjustmentMs: number;
  profile: DanceProfile;
  sections: SongSection[];
  /** The lyric being sung, for lyric-driven weather. */
  lyric: string;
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
  profile,
  sections,
  lyric,
  controlsRef
}: DancerProps) {
  const stage = useRef<HTMLDivElement | null>(null);
  const monoRig = useRef<HTMLDivElement | null>(null);
  const monoArm = useRef<HTMLDivElement | null>(null);
  const monoHeadphones = useRef<SVGSVGElement | null>(null);
  const stickSvg = useRef<SVGSVGElement | null>(null);
  const ambienceSvg = useRef<SVGSVGElement | null>(null);
  const ambienceStrokes = useRef<SVGPathElement | null>(null);
  const ambienceFills = useRef<SVGPathElement | null>(null);
  const ambienceBackSvg = useRef<SVGSVGElement | null>(null);
  const ambienceBackStrokes = useRef<SVGPathElement | null>(null);
  const boilNoise = useRef<SVGFETurbulenceElement | null>(null);
  const live = useRef({ grid, playback, playbackUpdatedAt, syncAdjustmentMs, profile, sections, lyric });
  live.current = { grid, playback, playbackUpdatedAt, syncAdjustmentMs, profile, sections, lyric };

  useEffect(() => {
    const stageElement = stage.current;
    if (kind === "off" || !stageElement) return;
    const measuredStage = stageElement;
    // Captured up front: StrictMode detaches refs before effect cleanup runs.
    const stickSvgElement = stickSvg.current;
    const ambienceLayer = ambienceSvg.current;
    const ambienceStrokePath = ambienceStrokes.current;
    const ambienceFillPath = ambienceFills.current;
    const ambienceBackLayer = ambienceBackSvg.current;
    const ambienceBackPath = ambienceBackStrokes.current;

    const reducedMotion = prefersReducedMotion();
    let width = 0;
    let height = 0;
    let floorY = 0;
    let figure: StickFigure | null = null;
    // Which side the stick figure is standing on (-1 left, 1 right) and the trip in progress.
    let side: -1 | 1 = -1;
    let trip: { phrase: number; from: -1 | 1 } | null = null;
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
    const ambience = createAmbience();
    const poseSpring = createPoseSpring();
    let wind = 0;
    let head: AmbienceView["head"] = null;
    let notesFromHeadphones = false;
    let layerOpacity = 0.5;
    let motion: AmbienceView["motion"] = null;
    let sparks: AmbienceView["sparks"] = null;
    let lastFigureX: number | null = null;
    let velocityX = 0;
    let lookAt: number | null = null;

    function measure() {
      width = measuredStage.clientWidth;
      height = measuredStage.clientHeight;
      const stageTop = measuredStage.getBoundingClientRect().top;
      const controls = controlsRef.current;
      floorY = controls
        ? Math.min(height - 4, controls.getBoundingClientRect().top - stageTop + 2)
        : height - 8;
      if (kind === "stick") buildStickFigure();
      ambienceLayer?.setAttribute("viewBox", `0 0 ${Math.max(1, width)} ${Math.max(1, height)}`);
      ambienceBackLayer?.setAttribute("viewBox", `0 0 ${Math.max(1, width)} ${Math.max(1, height)}`);
    }

    function buildStickFigure() {
      const svg = stickSvgElement;
      if (!svg) return;
      svg.setAttribute("viewBox", `0 0 ${Math.max(1, width)} ${Math.max(1, height)}`);
      if (figure) return;

      const props = document.createElementNS(svgNamespace, "path");
      props.classList.add("stick-props");
      svg.appendChild(props);
      const group = document.createElementNS(svgNamespace, "g");
      const shadow = document.createElementNS(svgNamespace, "path");
      const thin = document.createElementNS(svgNamespace, "path");
      const thick = document.createElementNS(svgNamespace, "path");
      shadow.classList.add("stick-shadow");
      thick.classList.add("stick-thick");
      group.append(shadow, thin, thick);
      svg.appendChild(group);
      figure = { props, group, shadow, thin, thick };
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

    function renderMono(beat: number, down: number, sway: number, deltaMs: number) {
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
      const tilt = sway * 6 * energy + wind * 9;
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
      layerOpacity = placement.opacity;
      const facingSign = facing < 0 ? -1 : 1;
      head = {
        x: placement.x - facingSign * figureWidth * 0.05,
        y: floorY - figureHeight - lift + figureHeight * 0.1,
        scale: figureHeight / 150
      };
      notesFromHeadphones = headphones > 0.8 && energy > 0.6;
      trackMotion(placement.x, head.y, deltaMs);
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

    // Sketches the trip's props in stage pixels, revealing the lines in order as if drawn by hand.
    function drawProps(
      lines: ReturnType<typeof getTravelProps>,
      reveal: number,
      startX: number,
      direction: 1 | -1,
      scale: number
    ) {
      if (lines.length === 0 || reveal <= 0) return "";
      const projected = lines.map((line) =>
        line.map((point) => {
          const { along, up } = projectPropPoint(point);
          return { x: startX + direction * along * scale, y: floorY - up * scale };
        })
      );
      const total = projected.reduce(
        (sum, line) => sum + line.slice(1).reduce((length, point, index) =>
          length + Math.hypot(point.x - line[index].x, point.y - line[index].y), 0),
        0
      );
      let budget = total * reveal;
      const parts: string[] = [];
      for (const line of projected) {
        if (budget <= 0) break;
        let part = `M${line[0].x.toFixed(1)} ${line[0].y.toFixed(1)}`;
        for (let index = 1; index < line.length && budget > 0; index += 1) {
          const from = line[index - 1];
          const to = line[index];
          const length = Math.hypot(to.x - from.x, to.y - from.y);
          const amount = Math.min(1, budget / (length || 1));
          budget -= length;
          part += ` L${(from.x + (to.x - from.x) * amount).toFixed(1)} ${(from.y + (to.y - from.y) * amount).toFixed(1)}`;
        }
        parts.push(part);
      }
      return parts.join(" ");
    }

    // Speed of the dancer across the screen drives the wind streaks behind him.
    function trackMotion(x: number, top: number, deltaMs: number) {
      if (lastFigureX !== null && deltaMs > 0) {
        const instant = (x - lastFigureX) / deltaMs;
        velocityX += (instant - velocityX) * Math.min(1, deltaMs / 120);
      }
      lastFigureX = x;
      motion = { x, top, bottom: floorY, vx: velocityX };
    }

    function renderStick(
      beat: number,
      bpm: number,
      seed: string,
      isIdle: boolean,
      deltaMs: number,
      section: SectionKind | undefined
    ) {
      if (!figure) return;

      const isSide = width / Math.max(1, height) >= sideLayoutAspect;
      const figureHeight = Math.max(40, (floorY - 24) * (isSide ? 0.88 : 0.92));
      const scale = figureHeight / stickUnitHeight;
      const sideX = (at: -1 | 1) => (at === -1 ? 20 + 36 * scale : width - 36 - 36 * scale);
      const canTravel = isSide && !reducedMotion && !isIdle && sideX(1) - sideX(-1) > 40 * scale;
      // A solo, drop, or other section move keeps him on the spot for that phrase.
      const sectionHoldsHim = sectionTakesOver(live.current.profile, section);
      const isTravelPhrase = (phrase: number) =>
        canTravel &&
        !(phrase === Math.floor(beat / phraseBeats) && sectionHoldsHim) &&
        ((phrase % travelEveryPhrases) + travelEveryPhrases) % travelEveryPhrases === travelEveryPhrases - 1;

      const phrase = Math.floor(beat / phraseBeats);
      if (trip && trip.phrase !== phrase) {
        side = trip.from === -1 ? 1 : -1;
        trip = null;
      }
      if (!trip && isTravelPhrase(phrase)) trip = { phrase, from: side };

      let x = isSide ? sideX(side) : width / 2;
      let travel: { direction: 1 | -1; distance: number } | undefined;
      let propsPath = "";
      if (trip && isSide) {
        const to: -1 | 1 = trip.from === -1 ? 1 : -1;
        const start = sideX(trip.from);
        const end = sideX(to);
        const phraseBeat = beat - phrase * phraseBeats;
        travel = { direction: to, distance: Math.abs(end - start) / scale };
        const plan = getTravelPlan(seed, phrase, travel.distance, live.current.profile);
        x = start + (end - start) * getTravelFraction(phraseBeat, plan);
        propsPath = drawProps(getTravelProps(plan, travel.distance), getPropReveal(phraseBeat), start, to, scale);
      }
      figure.props.setAttribute("d", propsPath);

      // Headphones come on and off between moves, and always come off when the music stops.
      const { profile: danceProfile } = live.current;
      const phraseHeadphones = getPhraseHeadphones(seed, beat, bpm, isTravelPhrase, danceProfile);
      const worn = headphones * phraseHeadphones.worn;
      const reach = Math.max(reachForCups, phraseHeadphones.reach * headphones);

      const target = applyWind(blendPoses(restPose, getDancePose(seed, beat, bpm, isIdle, travel, danceProfile, isSide && side === 1 ? -1 : 1, section), energy), wind);
      // Something going by catches his eye: the head turns to follow it.
      if (lookAt !== null) {
        const towards = Math.max(-1, Math.min(1, (lookAt - x) / (140 * scale))) * 1.1;
        const relative = Math.max(-1.3, Math.min(1.3, towards - target.yaw));
        target.headYaw += (relative - target.headYaw) * 0.75;
      }
      const pose = reducedMotion ? target : poseSpring.update(target, deltaMs);
      const drawing = getStickDrawing(pose, worn, reach);
      figure.shadow.setAttribute("d", drawing.shadow);
      figure.shadow.style.opacity = String(drawing.shadowOpacity);
      figure.thin.setAttribute("d", drawing.thin);
      figure.thick.setAttribute("d", drawing.thick);
      const originX = x + pose.shiftX * scale;
      figure.group.setAttribute(
        "transform",
        `translate(${originX.toFixed(1)} ${floorY.toFixed(1)}) scale(${scale.toFixed(3)})`
      );
      layerOpacity = isSide ? 0.55 : 0.18;
      figure.group.style.opacity = String(layerOpacity);
      figure.props.style.opacity = String(layerOpacity);
      head = { x: originX + drawing.head.x * scale, y: floorY + drawing.head.y * scale, scale };
      notesFromHeadphones = worn > 0.8 && !isIdle;
      trackMotion(originX, head.y, deltaMs);
      sparks = pose.grind > 0.5
        ? { x: originX + pose.boardX * scale, y: floorY - (pose.boardLift - 4) * scale }
        : null;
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

      // Ambient events use last frame's head position; their wind pushes this frame's pose.
      if (!reducedMotion && ambienceStrokePath && ambienceFillPath && ambienceLayer) {
        const scene = ambience.update(now, {
          width,
          height,
          floorY,
          head,
          notesFromHeadphones,
          motion,
          sparks,
          lyric: live.current.playback?.is_playing ? live.current.lyric : ""
        });
        wind = scene.wind;
        ambienceStrokePath.setAttribute("d", scene.strokes);
        ambienceFillPath.setAttribute("d", scene.fills);
        ambienceLayer.style.opacity = String(layerOpacity);
        ambienceBackPath?.setAttribute("d", scene.backStrokes);
        if (ambienceBackLayer) ambienceBackLayer.style.opacity = String(layerOpacity * 0.55);
        lookAt = scene.lookAt;
      }

      const down = 0.5 + 0.5 * Math.cos(2 * Math.PI * beat);
      const sway = Math.cos(Math.PI * beat);
      const seed = currentPlayback ? `${currentPlayback.title}|${currentPlayback.artist}` : "idle";
      if (kind === "mono") renderMono(beat, down, sway, deltaMs);
      else {
        // The section a phrase belongs to is read a beat and a half in, so a solo that starts
        // just after the phrase boundary still claims it.
        const msPerBeat = 60000 / currentGrid.bpm;
        const phraseStartMs = progressMs === null
          ? null
          : progressMs - (beat - Math.floor(beat / phraseBeats) * phraseBeats) * msPerBeat;
        const section = phraseStartMs === null || live.current.sections.length === 0
          ? undefined
          : getSectionAt(live.current.sections, phraseStartMs + msPerBeat * 1.5);
        renderStick(beat, currentGrid.bpm, seed, !isDancing, deltaMs, section);
      }
    }

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(measuredStage);
    measure();
    animationFrame = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      stickSvgElement?.replaceChildren();
      figure = null;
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
      <svg className="ambience-stage ambience-back" ref={ambienceBackSvg} focusable="false">
        <path ref={ambienceBackStrokes} />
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
      <svg className="ambience-stage" ref={ambienceSvg} focusable="false">
        <path ref={ambienceStrokes} />
        <path className="ambience-fills" ref={ambienceFills} />
      </svg>
    </div>
  );
}
