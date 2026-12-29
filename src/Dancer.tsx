import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { getBeatPosition, type BeatGrid } from "./lib/beat";
import type { SpotifyPlayback } from "./lib/spotify";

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

type DancerProps = {
  kind: BuddyKind;
  grid: BeatGrid;
  playback: SpotifyPlayback | null;
  playbackUpdatedAt: number;
  syncAdjustmentMs: number;
  controlsRef: RefObject<HTMLElement | null>;
};

type Pose = {
  hipX: number;
  hipDrop: number;
  lean: number;
  headTilt: number;
  leftArm: number;
  leftElbow: number;
  rightArm: number;
  rightElbow: number;
  leftFootX: number;
  leftFootLift: number;
  rightFootX: number;
  rightFootLift: number;
};

type Move = {
  name: string;
  slowOk: boolean;
  pose: (beat: number, down: number, sway: number) => Pose;
};

const restPose: Pose = {
  hipX: 0,
  hipDrop: 0,
  lean: 0,
  headTilt: 0,
  leftArm: 0.25,
  leftElbow: 0.3,
  rightArm: 0.25,
  rightElbow: 0.3,
  leftFootX: -13,
  leftFootLift: 0,
  rightFootX: 13,
  rightFootLift: 0
};

function snap(value: number, sharpness = 4) {
  return Math.tanh(value * sharpness) / Math.tanh(sharpness);
}

// Arm angles: 0 hangs straight down, PI/2 points out sideways, PI points straight up.
const moves: Move[] = [
  {
    name: "bounce",
    slowOk: true,
    pose: (_beat, down, sway) => ({
      ...restPose,
      hipDrop: down * 7,
      hipX: sway * 2,
      headTilt: down * 0.12,
      leftArm: 0.35 + 0.3 * Math.max(0, sway),
      leftElbow: 1.9,
      rightArm: 0.35 + 0.3 * Math.max(0, -sway),
      rightElbow: 1.9
    })
  },
  {
    name: "disco",
    slowOk: false,
    pose: (_beat, down, sway) => {
      const point = snap(sway);
      return {
        ...restPose,
        hipX: point * 6,
        hipDrop: down * 4,
        lean: point * 0.1,
        headTilt: point * 0.18,
        leftArm: 0.7,
        leftElbow: -2.1,
        rightArm: 1.05 + point * 1.55,
        rightElbow: 0,
        leftFootX: -11,
        rightFootX: 15
      };
    }
  },
  {
    name: "clap",
    slowOk: true,
    pose: (_beat, down, sway) => ({
      ...restPose,
      hipX: sway * 7,
      hipDrop: down * 5,
      lean: sway * 0.06,
      headTilt: sway * 0.1,
      leftArm: 0.95 - down * 0.35,
      leftElbow: 1.25 + down * 0.55,
      rightArm: 0.95 - down * 0.35,
      rightElbow: 1.25 + down * 0.55,
      leftFootX: -13 + sway * 6,
      leftFootLift: Math.max(0, -sway) * 5,
      rightFootX: 13 + sway * 6,
      rightFootLift: Math.max(0, sway) * 5
    })
  },
  {
    name: "sway",
    slowOk: true,
    pose: (beat, down) => {
      const slowSway = Math.cos((Math.PI * beat) / 2);
      return {
        ...restPose,
        hipX: slowSway * 8,
        hipDrop: down * 3,
        lean: -slowSway * 0.14,
        headTilt: -slowSway * 0.2,
        leftArm: 2.75 + slowSway * 0.2,
        leftElbow: 0.15,
        rightArm: 2.75 - slowSway * 0.2,
        rightElbow: 0.15
      };
    }
  },
  {
    name: "robot",
    slowOk: false,
    pose: (beat, down) => {
      const frames: Array<[number, number, number, number]> = [
        [1.57, 1.57, 0.2, 0],
        [0.2, 0, 1.57, 1.57],
        [1.57, -1.57, 1.57, -1.57],
        [1.57, 1.57, 1.57, 1.57]
      ];
      const frame = frames[((Math.floor(beat) % 4) + 4) % 4];
      return {
        ...restPose,
        hipDrop: down * 3,
        headTilt: (Math.floor(beat) % 2 === 0 ? 1 : -1) * 0.22,
        leftArm: frame[0],
        leftElbow: frame[1],
        rightArm: frame[2],
        rightElbow: frame[3]
      };
    }
  },
  {
    name: "running-man",
    slowOk: false,
    pose: (beat, down) => {
      const stride = Math.sin(Math.PI * beat);
      return {
        ...restPose,
        hipDrop: down * 6,
        lean: 0.06,
        headTilt: down * 0.1,
        leftArm: 0.55 + stride * 0.45,
        leftElbow: 1.5,
        rightArm: 0.55 - stride * 0.45,
        rightElbow: 1.5,
        leftFootX: -9 - stride * 6,
        leftFootLift: Math.max(0, stride) * 13,
        rightFootX: 9 - stride * 6,
        rightFootLift: Math.max(0, -stride) * 13
      };
    }
  }
];

function hashString(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pickMove(seed: string, phrase: number, bpm: number) {
  const pool = bpm < 95 ? moves.filter((move) => move.slowOk) : moves;
  return pool[hashString(`${seed}:${phrase}`) % pool.length];
}

function blendPoses(from: Pose, to: Pose, amount: number): Pose {
  const blended = { ...to };
  for (const key of Object.keys(to) as Array<keyof Pose>) {
    blended[key] = from[key] + (to[key] - from[key]) * amount;
  }
  return blended;
}

function scalePose(pose: Pose, energy: number): Pose {
  return blendPoses(restPose, pose, energy);
}

function smoothStep(value: number) {
  const clamped = Math.min(1, Math.max(0, value));
  return clamped * clamped * (3 - 2 * clamped);
}

function getDancePose(seed: string, beat: number, bpm: number) {
  const down = 0.5 + 0.5 * Math.cos(2 * Math.PI * beat);
  const sway = Math.cos(Math.PI * beat);
  const phrase = Math.floor(beat / 8);
  const current = pickMove(seed, phrase, bpm).pose(beat, down, sway);
  const intoPhrase = beat - phrase * 8;
  if (intoPhrase >= 0.75) return current;

  const previous = pickMove(seed, phrase - 1, bpm).pose(beat, down, sway);
  return blendPoses(previous, current, smoothStep(intoPhrase / 0.75));
}

type Point = { x: number; y: number };

function armPoint(origin: Point, angle: number, length: number, side: -1 | 1): Point {
  return {
    x: origin.x + side * Math.sin(angle) * length,
    y: origin.y + Math.cos(angle) * length
  };
}

function solveKnee(hip: Point, foot: Point, side: -1 | 1): Point {
  const segment = 26;
  const dx = foot.x - hip.x;
  const dy = foot.y - hip.y;
  const distance = Math.min(Math.hypot(dx, dy), segment * 2 - 0.5);
  const reach = Math.sqrt(Math.max(0, segment * segment - (distance / 2) ** 2));
  const length = Math.hypot(dx, dy) || 1;
  const midX = hip.x + (dx / length) * (distance / 2);
  const midY = hip.y + (dy / length) * (distance / 2);
  let normalX = -dy / length;
  let normalY = dx / length;
  if (Math.sign(normalX) !== side) {
    normalX = -normalX;
    normalY = -normalY;
  }
  return { x: midX + normalX * reach, y: midY + normalY * reach };
}

function format(point: Point) {
  return `${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
}

// Stick figure in local units: feet on y = 0, head near y = -118.
function getStickPath(pose: Pose) {
  const hip = { x: pose.hipX, y: -50 + pose.hipDrop };
  const neck = { x: hip.x + Math.sin(pose.lean) * 38, y: hip.y - Math.cos(pose.lean) * 38 };
  const headAngle = pose.lean * 1.5 + pose.headTilt;
  const head = { x: neck.x + Math.sin(headAngle) * 16, y: neck.y - Math.cos(headAngle) * 16 };
  const shoulder = { x: neck.x, y: neck.y + 3 };

  const leftElbow = armPoint(shoulder, pose.leftArm, 21, -1);
  const leftHand = armPoint(leftElbow, pose.leftArm + pose.leftElbow, 19, -1);
  const rightElbow = armPoint(shoulder, pose.rightArm, 21, 1);
  const rightHand = armPoint(rightElbow, pose.rightArm + pose.rightElbow, 19, 1);

  const leftHip = { x: hip.x - 3, y: hip.y };
  const rightHip = { x: hip.x + 3, y: hip.y };
  const leftFoot = { x: pose.leftFootX, y: -pose.leftFootLift };
  const rightFoot = { x: pose.rightFootX, y: -pose.rightFootLift };
  const leftKnee = solveKnee(leftHip, leftFoot, -1);
  const rightKnee = solveKnee(rightHip, rightFoot, 1);
  const radius = 11;

  return [
    `M${format({ x: leftFoot.x - 5, y: leftFoot.y })} L${format(leftFoot)} L${format(leftKnee)} L${format(leftHip)}`,
    `L${format(rightHip)} L${format(rightKnee)} L${format(rightFoot)} L${format({ x: rightFoot.x + 5, y: rightFoot.y })}`,
    `M${format(hip)} L${format(neck)}`,
    `M${format(leftHand)} L${format(leftElbow)} L${format(shoulder)} L${format(rightElbow)} L${format(rightHand)}`,
    `M${(head.x + radius).toFixed(1)} ${head.y.toFixed(1)} a${radius} ${radius} 0 1 0 ${-radius * 2} 0 a${radius} ${radius} 0 1 0 ${radius * 2} 0`
  ].join(" ");
}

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
    let figures: SVGPathElement[] = [];
    let animationFrame = 0;
    let lastFrameAt = performance.now();
    let lastBoilAt = 0;
    let boilSeed = 0;
    let idleBeat = 0;
    let smoothedProgress = -1;
    let energy = 0;
    let frameCount = 0;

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
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        svg.appendChild(path);
        return path;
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

      const raised = Math.floor(beat / 16) % 2 === 1;
      arm.style.transform = raised
        ? `translate(0, -5%) rotate(${-14 + Math.sin(Math.PI * beat) * 12 * energy}deg) scale(1.05, -1.3)`
        : `rotate(${-up * 34 * energy}deg)`;
    }

    function renderStick(beat: number, bpm: number, seed: string) {
      if (figures.length === 0) return;

      if (kind === "stick") {
        const isSide = width / Math.max(1, height) >= sideLayoutAspect;
        const figureHeight = Math.max(40, (floorY - 24) * (isSide ? 0.88 : 0.92));
        const scale = figureHeight / stickUnitHeight;
        const placement = getSoloPlacement(beat, 60 * scale);
        const pose = scalePose(getDancePose(seed, beat, bpm), energy);
        const figure = figures[0];
        figure.setAttribute("d", getStickPath(pose));
        figure.setAttribute(
          "transform",
          `translate(${placement.x.toFixed(1)} ${floorY.toFixed(1)}) scale(${(scale * placement.facing).toFixed(3)} ${scale.toFixed(3)})`
        );
        figure.style.opacity = String(placement.opacity);
        return;
      }

      const { figureHeight, count } = getCrewLayout();
      const scale = figureHeight / stickUnitHeight;
      const spacing = (width - 40) / count;
      figures.forEach((figure, index) => {
        const offset = crewOffsets[index % crewOffsets.length];
        const pose = scalePose(getDancePose(`${seed}:${index}`, beat + offset, bpm), energy);
        const facing = index % 2 === 0 ? 1 : -1;
        figure.setAttribute("d", getStickPath(pose));
        figure.setAttribute(
          "transform",
          `translate(${(20 + spacing * (index + 0.5)).toFixed(1)} ${floorY.toFixed(1)}) scale(${(scale * facing).toFixed(3)} ${scale.toFixed(3)})`
        );
        figure.style.opacity = "0.28";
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
      else renderStick(beat, currentGrid.bpm, seed);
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
        </div>
      ) : (
        <svg className="stick-stage" ref={stickSvg} />
      )}
    </div>
  );
}
