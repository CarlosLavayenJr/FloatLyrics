// Procedural stick-figure dancer. Local units: feet on y = 0, head near y = -118.

export type Pose = {
  hipX: number;
  hipDrop: number;
  lean: number;
  headTilt: number;
  headNod: number;
  leftArm: number;
  leftElbow: number;
  rightArm: number;
  rightElbow: number;
  leftFootX: number;
  leftFootLift: number;
  rightFootX: number;
  rightFootLift: number;
  /** Whole-body jump height. */
  airY: number;
  /** Whole-body slide, e.g. a moonwalk. */
  shiftX: number;
  /** 0..1 of a full turn on the spot. */
  spin: number;
  leftHandOnCup: number;
  rightHandOnCup: number;
  boardShow: number;
  boardX: number;
  /** Height of the deck's centre above the ground. */
  boardLift: number;
  /** 0..1 of a full kickflip rotation around the board's long axis. */
  boardFlip: number;
  boardPitch: number;
};

type MoveContext = {
  /** Beats since the song's beat grid started. */
  beat: number;
  /** Beats into the current 8-beat phrase. */
  phraseBeat: number;
  /** 1 on the beat, 0 halfway between beats. */
  down: number;
  /** +1 on even beats, -1 on odd beats. */
  sway: number;
};

type Move = {
  name: string;
  weight: number;
  slowOk: boolean;
  pose: (context: MoveContext) => Pose;
};

export const phraseBeats = 8;
const blendBeats = 0.75;
const standingHipY = -50;
const groundDeckLift = 5;
const onBoardFootLift = 7;

export const restPose: Pose = {
  hipX: 0,
  hipDrop: 0,
  lean: 0,
  headTilt: 0,
  headNod: 0,
  leftArm: 0.25,
  leftElbow: 0.3,
  rightArm: 0.25,
  rightElbow: 0.3,
  leftFootX: -13,
  leftFootLift: 0,
  rightFootX: 13,
  rightFootLift: 0,
  airY: 0,
  shiftX: 0,
  spin: 0,
  leftHandOnCup: 0,
  rightHandOnCup: 0,
  boardShow: 0,
  boardX: 0,
  boardLift: groundDeckLift,
  boardFlip: 0,
  boardPitch: 0
};

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function smoothStep(value: number) {
  const clamped = clamp01(value);
  return clamped * clamped * (3 - 2 * clamped);
}

function snap(value: number, sharpness = 4) {
  return Math.tanh(value * sharpness) / Math.tanh(sharpness);
}

function lerp(from: number, to: number, amount: number) {
  return from + (to - from) * amount;
}

export function blendPoses(from: Pose, to: Pose, amount: number): Pose {
  const blended = { ...to };
  for (const key of Object.keys(to) as Array<keyof Pose>) {
    blended[key] = lerp(from[key], to[key], amount);
  }
  return blended;
}

function mirrorPose(pose: Pose): Pose {
  return {
    ...pose,
    hipX: -pose.hipX,
    lean: -pose.lean,
    headTilt: -pose.headTilt,
    shiftX: -pose.shiftX,
    leftArm: pose.rightArm,
    leftElbow: pose.rightElbow,
    rightArm: pose.leftArm,
    rightElbow: pose.leftElbow,
    leftFootX: -pose.rightFootX,
    leftFootLift: pose.rightFootLift,
    rightFootX: -pose.leftFootX,
    rightFootLift: pose.leftFootLift,
    leftHandOnCup: pose.rightHandOnCup,
    rightHandOnCup: pose.leftHandOnCup,
    boardX: -pose.boardX
  };
}

// Hold a key pose for most of the beat, snapping into it just after the beat lands.
function stepThrough<T>(frames: T[], phraseBeat: number, snapBeats = 0.18) {
  const index = Math.floor(phraseBeat);
  const current = frames[((index % frames.length) + frames.length) % frames.length];
  const previous = frames[(((index - 1) % frames.length) + frames.length) % frames.length];
  return { previous, current, amount: smoothStep((phraseBeat - index) / snapBeats) };
}

function armsPose(base: Pose, arms: [number, number, number, number]): Pose {
  return { ...base, leftArm: arms[0], leftElbow: arms[1], rightArm: arms[2], rightElbow: arms[3] };
}

function steppedArms(base: Pose, frames: Array<[number, number, number, number]>, phraseBeat: number) {
  const { previous, current, amount } = stepThrough(frames, phraseBeat);
  return blendPoses(armsPose(base, previous), armsPose(base, current), amount);
}

// Arm angles: 0 hangs straight down, PI/2 points out sideways, PI points straight up;
// past PI the forearm crosses back over towards the other side.
const moves: Move[] = [
  {
    name: "bounce",
    weight: 3,
    slowOk: true,
    pose: ({ down, sway }) => ({
      ...restPose,
      hipDrop: down * 7,
      hipX: sway * 2,
      headNod: down * 0.6,
      leftArm: 0.35 + 0.3 * Math.max(0, sway),
      leftElbow: 1.9,
      rightArm: 0.35 + 0.3 * Math.max(0, -sway),
      rightElbow: 1.9
    })
  },
  {
    name: "head-bop",
    weight: 3,
    slowOk: true,
    pose: ({ down, sway, phraseBeat }) => {
      const raiseTheRoof = phraseBeat >= 4;
      return {
        ...restPose,
        hipDrop: down * 6,
        hipX: sway * 2.5,
        headNod: down ** 1.5,
        headTilt: sway * 0.08,
        rightHandOnCup: 1,
        leftHandOnCup: raiseTheRoof ? 0 : 1,
        leftArm: 2.3 + down * 0.35,
        leftElbow: 1.2 - down * 0.5,
        leftFootX: -14,
        rightFootX: 14
      };
    }
  },
  {
    name: "disco",
    weight: 2,
    slowOk: false,
    pose: ({ down, sway }) => {
      const point = snap(sway);
      return {
        ...restPose,
        hipX: point * 6,
        hipDrop: down * 4,
        lean: point * 0.1,
        headTilt: point * 0.18,
        leftArm: 0.7,
        leftElbow: -1.2,
        rightArm: 1.05 + point * 1.55,
        rightElbow: 0,
        leftFootX: -11,
        rightFootX: 15
      };
    }
  },
  {
    name: "clap",
    weight: 2,
    slowOk: true,
    pose: ({ down, sway }) => ({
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
    weight: 2,
    slowOk: true,
    pose: ({ beat, down }) => {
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
    weight: 1,
    slowOk: false,
    pose: ({ phraseBeat, down }) => ({
      ...steppedArms(
        { ...restPose, hipDrop: down * 3 },
        [
          [1.57, 1.57, 0.2, 0],
          [0.2, 0, 1.57, 1.57],
          [1.57, -1.57, 1.57, -1.57],
          [1.57, 1.57, 1.57, 1.57]
        ],
        phraseBeat
      ),
      headTilt: (Math.floor(phraseBeat) % 2 === 0 ? 1 : -1) * 0.22
    })
  },
  {
    name: "running-man",
    weight: 1,
    slowOk: false,
    pose: ({ beat, down }) => {
      const stride = Math.sin(Math.PI * beat);
      return {
        ...restPose,
        hipDrop: down * 6,
        lean: 0.06,
        headNod: down * 0.4,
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
  },
  {
    name: "floss",
    weight: 2,
    slowOk: false,
    pose: ({ sway, down }) => {
      const swing = snap(sway, 3);
      return {
        ...restPose,
        hipX: -swing * 7,
        hipDrop: down * 3,
        lean: -swing * 0.05,
        leftArm: 0.225 + 0.575 * swing,
        leftElbow: 0.05,
        rightArm: 0.225 - 0.575 * swing,
        rightElbow: 0.05,
        leftFootX: -10,
        rightFootX: 10
      };
    }
  },
  {
    name: "dab",
    weight: 1,
    slowOk: true,
    pose: ({ phraseBeat, down, sway }) => {
      const cycle = phraseBeat % 4;
      const hit = smoothStep(cycle / 0.15) * (1 - smoothStep((cycle - 1.6) / 0.3));
      const groove: Pose = { ...restPose, hipDrop: down * 5, hipX: sway * 2, headNod: down * 0.4 };
      const dab: Pose = {
        ...restPose,
        hipDrop: 5,
        lean: -0.15,
        headTilt: -0.5,
        headNod: 0.6,
        leftArm: 2.2,
        leftElbow: 2.4,
        rightArm: 2.25,
        rightElbow: 0,
        leftFootX: -15,
        rightFootX: 12
      };
      const pose = blendPoses(groove, dab, hit);
      return phraseBeat >= 4 ? mirrorPose(pose) : pose;
    }
  },
  {
    name: "carlton",
    weight: 1,
    slowOk: false,
    pose: ({ sway, down }) => {
      const swing = snap(sway, 2.5);
      return {
        ...restPose,
        hipX: -swing * 6,
        hipDrop: down * 4,
        headTilt: -swing * 0.15,
        leftArm: 0.3 + 0.9 * swing,
        leftElbow: 0.35,
        rightArm: 0.3 - 0.9 * swing,
        rightElbow: 0.35,
        leftFootX: -12 - swing * 3,
        leftFootLift: Math.max(0, -swing) * 4,
        rightFootX: 12 - swing * 3,
        rightFootLift: Math.max(0, swing) * 4
      };
    }
  },
  {
    name: "ymca",
    weight: 1,
    slowOk: true,
    pose: ({ phraseBeat, down }) => {
      const letters: Pose[] = [
        { ...restPose, leftArm: 2.55, leftElbow: 0, rightArm: 2.55, rightElbow: 0 },
        { ...restPose, leftArm: 2.25, leftElbow: 1.95, rightArm: 2.25, rightElbow: 1.95, hipDrop: 3 },
        { ...restPose, leftArm: 0.9, leftElbow: -1.6, rightArm: 2.9, rightElbow: 0.9, lean: -0.18, hipX: 5 },
        { ...restPose, leftArm: 2.85, leftElbow: 0.45, rightArm: 2.85, rightElbow: 0.45 }
      ];
      const { previous, current, amount } = stepThrough(letters, phraseBeat, 0.22);
      const pose = blendPoses(previous, current, amount);
      return { ...pose, hipDrop: pose.hipDrop + down * 4 };
    }
  },
  {
    name: "gangnam",
    weight: 1,
    slowOk: false,
    pose: ({ beat, phraseBeat, sway }) => {
      const gallop = 0.5 + 0.5 * Math.cos(4 * Math.PI * beat);
      const lasso = phraseBeat >= 4;
      return {
        ...restPose,
        hipX: sway * 3,
        hipDrop: gallop * 6,
        headNod: gallop * 0.4,
        leftArm: 0.9,
        leftElbow: 1.9,
        rightArm: lasso ? 2.8 : 0.9,
        rightElbow: lasso ? 0.5 + 0.5 * Math.sin(4 * Math.PI * beat) : 1.9,
        leftFootX: -12,
        leftFootLift: Math.max(0, Math.sin(2 * Math.PI * beat)) * 8,
        rightFootX: 12,
        rightFootLift: Math.max(0, -Math.sin(2 * Math.PI * beat)) * 8
      };
    }
  },
  {
    name: "macarena",
    weight: 1,
    slowOk: true,
    pose: ({ beat, phraseBeat, down }) => {
      // Each beat moves one arm: out, palm up, opposite shoulder, behind the head.
      const armStages: Array<[number, number]> = [[0.25, 0.3], [1.6, 0], [1.6, 0.3], [0.7, 3.2], [2.3, 2]];
      const step = Math.floor(phraseBeat);
      const stageFor = (side: 0 | 1, atStep: number) =>
        armStages[Math.min(armStages.length - 1, Math.max(0, Math.floor((atStep - side) / 2) + 1))];
      const into = smoothStep((phraseBeat - step) / 0.2);
      const right = [0, 1].map((index) => lerp(stageFor(0, step - 1)[index], stageFor(0, step)[index], into));
      const left = [0, 1].map((index) => lerp(stageFor(1, step - 1)[index], stageFor(1, step)[index], into));
      return {
        ...restPose,
        hipX: step >= 6 ? Math.sin(Math.PI * beat) * 7 : 0,
        hipDrop: down * 4,
        leftArm: left[0],
        leftElbow: left[1],
        rightArm: right[0],
        rightElbow: right[1]
      };
    }
  },
  {
    name: "air-guitar",
    weight: 1,
    slowOk: false,
    pose: ({ down, sway }) => ({
      ...restPose,
      hipDrop: down * 7,
      lean: 0.08,
      headNod: down,
      headTilt: sway * 0.1,
      leftArm: 1.25,
      leftElbow: 0.25,
      rightArm: 0.35,
      rightElbow: 1.4 + down * 0.6,
      leftFootX: -17,
      rightFootX: 17
    })
  },
  {
    name: "hype",
    weight: 1,
    slowOk: false,
    pose: ({ phraseBeat, down }) => {
      if (phraseBeat < 4) {
        return {
          ...restPose,
          hipDrop: down * 7,
          headNod: down * 0.6,
          rightArm: 2.0 + down * 0.75,
          rightElbow: 0.6 * (1 - down),
          leftArm: 0.6,
          leftElbow: -1.2
        };
      }

      const hop = Math.sin(Math.PI * (phraseBeat % 1));
      return {
        ...restPose,
        airY: hop * 22,
        hipDrop: (1 - hop) * 6,
        leftFootLift: hop * 6,
        rightFootLift: hop * 6,
        leftArm: 2.5,
        leftElbow: 0.2,
        rightArm: 2.5,
        rightElbow: 0.2
      };
    }
  },
  {
    name: "moonwalk",
    weight: 1,
    slowOk: false,
    pose: ({ beat, phraseBeat, down }) => {
      if (phraseBeat < 4) {
        const glide = Math.sin(Math.PI * beat);
        return {
          ...restPose,
          shiftX: -phraseBeat * 9,
          lean: 0.06,
          hipDrop: down * 2,
          leftArm: 0.3 + glide * 0.2,
          leftElbow: 0.5,
          rightArm: 0.3 - glide * 0.2,
          rightElbow: 0.5,
          leftFootX: -6 + glide * 5,
          leftFootLift: Math.max(0, glide) * 5,
          rightFootX: 6 + glide * 5,
          rightFootLift: Math.max(0, -glide) * 5
        };
      }

      // Spin back to centre, then the toe stand.
      const back = smoothStep((phraseBeat - 4) / 2);
      const toeStand = smoothStep((phraseBeat - 5) / 0.3);
      return {
        ...restPose,
        shiftX: -36 * (1 - back),
        spin: phraseBeat < 5 ? smoothStep(phraseBeat - 4) : 0,
        hipDrop: -3 * toeStand,
        headTilt: 0.22 * toeStand,
        leftArm: 0.5,
        leftElbow: 0.3,
        rightArm: lerp(0.3, 2.6, toeStand),
        rightElbow: lerp(0.5, 1.7, toeStand),
        leftFootX: -4,
        leftFootLift: 4 * toeStand,
        rightFootX: 4,
        rightFootLift: 4 * toeStand
      };
    }
  },
  {
    name: "kickflip",
    weight: 1,
    slowOk: true,
    pose: ({ phraseBeat, down }) => {
      const t = phraseBeat;
      const stance: Pose = {
        ...restPose,
        boardShow: 1,
        leftFootX: -9,
        rightFootX: 11,
        leftFootLift: onBoardFootLift,
        rightFootLift: onBoardFootLift,
        leftArm: 1.4,
        leftElbow: 0.3,
        rightArm: 1.2,
        rightElbow: 0.3
      };

      if (t < 1) {
        return { ...restPose, boardShow: 1, boardX: lerp(80, 0, smoothStep(t)), headTilt: 0.25, headNod: 0.5 };
      }
      if (t < 2) {
        const leftOn = smoothStep((t - 1) / 0.5);
        const rightOn = smoothStep((t - 1.5) / 0.5);
        return {
          ...stance,
          leftFootX: lerp(-13, -9, leftOn),
          leftFootLift: onBoardFootLift * leftOn + Math.sin(Math.PI * leftOn) * 6,
          rightFootX: lerp(13, 11, rightOn),
          rightFootLift: onBoardFootLift * rightOn + Math.sin(Math.PI * rightOn) * 6,
          headNod: 0.4
        };
      }
      if (t < 4) {
        return { ...stance, hipDrop: down * 5, leftArm: 1.4 + down * 0.15, rightArm: 1.2 - down * 0.15 };
      }
      if (t < 4.5) {
        const crouch = smoothStep((t - 4) / 0.4);
        return { ...stance, hipDrop: 16 * crouch, lean: 0.1 * crouch, leftArm: 0.5, rightArm: 0.4 };
      }
      if (t < 5.75) {
        const air = (t - 4.5) / 1.25;
        const height = Math.sin(Math.PI * air) * 34;
        const tuck = Math.sin(Math.PI * air) * 10;
        return {
          ...stance,
          airY: height,
          hipDrop: tuck * 0.5,
          leftFootLift: onBoardFootLift + tuck,
          rightFootLift: onBoardFootLift + tuck,
          boardLift: height + groundDeckLift + tuck,
          boardFlip: smoothStep((air - 0.1) / 0.7),
          boardPitch: -Math.sin(Math.PI * air) * 0.2,
          leftArm: 2.0,
          leftElbow: 0.4,
          rightArm: 2.1,
          rightElbow: 0.4
        };
      }
      if (t < 6.25) {
        return { ...stance, hipDrop: 14 * (1 - smoothStep((t - 5.75) / 0.5)), leftArm: 1.6, rightArm: 1.6 };
      }
      if (t < 7.25) {
        return { ...stance, hipDrop: down * 4, rightArm: 2.75, rightElbow: 0.2, headNod: down * 0.5 };
      }
      const off = smoothStep((t - 7.25) / 0.6);
      return {
        ...restPose,
        boardShow: 1,
        boardX: lerp(0, -90, off),
        leftFootLift: onBoardFootLift * (1 - off),
        rightFootLift: onBoardFootLift * (1 - off)
      };
    }
  }
];

const weightedMoves = moves.flatMap((move) => Array.from({ length: move.weight }, () => move));
const weightedSlowMoves = weightedMoves.filter((move) => move.slowOk);
const idleMove = moves[0];

function hashString(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pickMove(seed: string, phrase: number, bpm: number) {
  const pool = bpm < 95 ? weightedSlowMoves : weightedMoves;
  const choose = (atPhrase: number) => pool[hashString(`${seed}:${atPhrase}`) % pool.length];
  const move = choose(phrase);
  if (move !== choose(phrase - 1)) return move;
  return pool[(pool.indexOf(move) + move.weight) % pool.length];
}

function getContext(beat: number): MoveContext {
  const phrase = Math.floor(beat / phraseBeats);
  return {
    beat,
    phraseBeat: beat - phrase * phraseBeats,
    down: 0.5 + 0.5 * Math.cos(2 * Math.PI * beat),
    sway: Math.cos(Math.PI * beat)
  };
}

export const danceMoveNames = moves.map((move) => move.name);

export function getMovePose(name: string, beat: number) {
  const move = moves.find((candidate) => candidate.name === name);
  return move ? move.pose(getContext(beat)) : null;
}

export function getDancePose(seed: string, beat: number, bpm: number, isIdle: boolean) {
  const context = getContext(beat);
  if (isIdle) return idleMove.pose(context);

  const phrase = Math.floor(beat / phraseBeats);
  const current = pickMove(seed, phrase, bpm).pose(context);
  if (context.phraseBeat >= blendBeats) return current;

  const previous = pickMove(seed, phrase - 1, bpm).pose({
    ...context,
    phraseBeat: context.phraseBeat + phraseBeats
  });
  return blendPoses(previous, current, smoothStep(context.phraseBeat / blendBeats));
}

type Point = { x: number; y: number };

function rotate(point: Point, angle: number): Point {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: point.x * cos - point.y * sin, y: point.x * sin + point.y * cos };
}

function add(a: Point, b: Point): Point {
  return { x: a.x + b.x, y: a.y + b.y };
}

function mix(a: Point, b: Point, amount: number): Point {
  return { x: lerp(a.x, b.x, amount), y: lerp(a.y, b.y, amount) };
}

function limbPoint(origin: Point, angle: number, length: number, side: -1 | 1): Point {
  return { x: origin.x + side * Math.sin(angle) * length, y: origin.y + Math.cos(angle) * length };
}

// Two-bone IK: the middle joint bends outwards on the given side.
function solveJoint(start: Point, end: Point, upper: number, lower: number, side: -1 | 1): Point {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy) || 1;
  const reach = Math.min(length, upper + lower - 0.5);
  const along = (upper * upper - lower * lower + reach * reach) / (2 * reach);
  const across = Math.sqrt(Math.max(0, upper * upper - along * along));
  let normalX = -dy / length;
  let normalY = dx / length;
  if (Math.sign(normalX) !== side) {
    normalX = -normalX;
    normalY = -normalY;
  }
  return {
    x: start.x + (dx / length) * along + normalX * across,
    y: start.y + (dy / length) * along + normalY * across
  };
}

function format(point: Point) {
  return `${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
}

function circle(center: Point, radius: number) {
  return `M${(center.x + radius).toFixed(1)} ${center.y.toFixed(1)} ` +
    `a${radius} ${radius} 0 1 0 ${-radius * 2} 0 a${radius} ${radius} 0 1 0 ${radius * 2} 0`;
}

function getBoardPaths(pose: Pose) {
  if (pose.boardShow < 0.5) return { thin: "", thick: "" };

  const center = { x: pose.boardX, y: -pose.boardLift };
  const flip = 2 * Math.PI * pose.boardFlip;
  const edgeOn = Math.cos(flip);
  const faceOn = Math.abs(Math.sin(flip));
  const at = (x: number, y: number) => add(center, rotate({ x, y }, pose.boardPitch));

  const thick = `M${format(at(-19, 0))} L${format(at(19, 0))}`;
  const tail = -Math.sign(edgeOn || 1) * 3.5;
  let thin = `M${format(at(-19, 0))} L${format(at(-23, tail))} M${format(at(19, 0))} L${format(at(23, tail))}`;
  if (faceOn > 0.2) {
    const half = faceOn * 4;
    thin += ` M${format(at(-21, -half))} L${format(at(21, -half))} L${format(at(21, half))} L${format(at(-21, half))} Z`;
  }
  const wheelOffset = edgeOn * 3.2;
  thin += ` ${circle(at(-13, wheelOffset), 2.3)} ${circle(at(13, wheelOffset), 2.3)}`;
  return { thin, thick };
}

/**
 * Builds the figure's outline. `headphones` runs from 0 (around the neck) to 1 (on the ears);
 * `reachForCups` pulls both hands onto the ear cups while they are being moved.
 */
export function getStickDrawing(pose: Pose, headphones: number, reachForCups: number) {
  const hip = { x: pose.hipX, y: standingHipY + pose.hipDrop - pose.airY };
  const neck = add(hip, rotate({ x: 0, y: -38 }, pose.lean));
  const headAngle = pose.lean * 1.5 + pose.headTilt + pose.headNod * 0.08;
  const head = add(neck, rotate({ x: 0, y: -16 + pose.headNod * 3 }, headAngle));
  const shoulder = { x: neck.x, y: neck.y + 3 };
  const radius = 11;

  const wornAmount = smoothStep(headphones);
  const leftCup = mix(add(neck, { x: -8, y: 6 }), add(head, rotate({ x: -12, y: 1 }, headAngle)), wornAmount);
  const rightCup = mix(add(neck, { x: 8, y: 6 }), add(head, rotate({ x: 12, y: 1 }, headAngle)), wornAmount);
  const bandTop = mix(add(neck, { x: 0, y: -4 }), add(head, rotate({ x: 0, y: -28 }, headAngle)), wornAmount);
  const cupAngle = headAngle * wornAmount;
  const cupStroke = (cup: Point) =>
    `M${format(add(cup, rotate({ x: 0, y: -3.5 }, cupAngle)))} L${format(add(cup, rotate({ x: 0, y: 3.5 }, cupAngle)))}`;

  function arm(angle: number, elbowBend: number, onCup: number, cup: Point, side: -1 | 1) {
    const elbow = limbPoint(shoulder, angle, 21, side);
    const hand = limbPoint(elbow, angle + elbowBend, 19, side);
    const grip = Math.max(onCup * wornAmount, reachForCups);
    if (grip <= 0) return { elbow, hand };

    const target = add(cup, { x: side * 2.5, y: 0 });
    const reachedElbow = solveJoint(shoulder, target, 21, 19, side);
    return { elbow: mix(elbow, reachedElbow, grip), hand: mix(hand, target, grip) };
  }

  const left = arm(pose.leftArm, pose.leftElbow, pose.leftHandOnCup, leftCup, -1);
  const right = arm(pose.rightArm, pose.rightElbow, pose.rightHandOnCup, rightCup, 1);

  const leftHip = { x: hip.x - 3, y: hip.y };
  const rightHip = { x: hip.x + 3, y: hip.y };
  const leftFoot = { x: pose.leftFootX, y: -(pose.leftFootLift + pose.airY) };
  const rightFoot = { x: pose.rightFootX, y: -(pose.rightFootLift + pose.airY) };
  const leftKnee = solveJoint(leftHip, leftFoot, 26, 26, -1);
  const rightKnee = solveJoint(rightHip, rightFoot, 26, 26, 1);
  const board = getBoardPaths(pose);

  const thin = [
    `M${format({ x: leftFoot.x - 5, y: leftFoot.y })} L${format(leftFoot)} L${format(leftKnee)} L${format(leftHip)}`,
    `L${format(rightHip)} L${format(rightKnee)} L${format(rightFoot)} L${format({ x: rightFoot.x + 5, y: rightFoot.y })}`,
    `M${format(hip)} L${format(neck)}`,
    `M${format(left.hand)} L${format(left.elbow)} L${format(shoulder)} L${format(right.elbow)} L${format(right.hand)}`,
    circle(head, radius),
    `M${format(leftCup)} Q${format(bandTop)} ${format(rightCup)}`,
    board.thin
  ].join(" ");

  return { thin, thick: `${cupStroke(leftCup)} ${cupStroke(rightCup)} ${board.thick}` };
}
