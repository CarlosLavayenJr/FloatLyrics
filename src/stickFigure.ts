// Procedural 2.5D stick-figure dancer.
// Body frame: x to the figure's right (screen right when facing the camera), y up, z towards the camera.
// Feet stand on y = 0 and the head sits near y = 118. A slightly raised camera gives the 2.5D look.

export type Pose = {
  hipX: number;
  hipDrop: number;
  /** Sideways torso lean. */
  lean: number;
  /** Forward bow of the torso. */
  pitch: number;
  headTilt: number;
  headNod: number;
  /** Body turn: 0 faces the camera, PI/2 faces screen right. */
  yaw: number;
  leftArm: number;
  leftElbow: number;
  leftSwing: number;
  leftForeSwing: number;
  rightArm: number;
  rightElbow: number;
  rightSwing: number;
  rightForeSwing: number;
  leftFootX: number;
  leftFootZ: number;
  leftFootLift: number;
  rightFootX: number;
  rightFootZ: number;
  rightFootLift: number;
  /** Whole-body jump height. */
  airY: number;
  /** Whole-body slide along the screen, e.g. a moonwalk. */
  shiftX: number;
  leftHandOnCup: number;
  rightHandOnCup: number;
  boardShow: number;
  boardX: number;
  /** Height of the deck's centre above the ground. */
  boardLift: number;
  /** Rotation around the board's long axis (kickflips), radians. */
  boardRoll: number;
  /** Nose up / down (ollies, manuals, impossibles), radians. */
  boardPitch: number;
  /** Spin around the vertical axis (shove-its), radians. */
  boardYaw: number;
};

export type Travel = {
  /** +1 walks towards screen right, -1 towards screen left. */
  direction: 1 | -1;
  /** Distance to cover, in body units. */
  distance: number;
};

type MoveContext = {
  seed: string;
  phrase: number;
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
  /** Dancing with headphones on is forced for moves that hold the ear cups. */
  needsHeadphones?: boolean;
  pose: (context: MoveContext) => Pose;
};

export const phraseBeats = 8;
const envelopeBeats = 0.5;
const standingHipHeight = 50;
const groundDeckLift = 5;
const onBoardFootLift = 7;
const cameraElevation = 0.2;
const travelStartBeat = 1.5;
const travelEndBeat = 6.5;
const headphonesOnChance = 0.7;

export const restPose: Pose = {
  hipX: 0,
  hipDrop: 0,
  lean: 0,
  pitch: 0,
  headTilt: 0,
  headNod: 0,
  yaw: 0,
  leftArm: 0.25,
  leftElbow: 0.3,
  leftSwing: 0,
  leftForeSwing: 0,
  rightArm: 0.25,
  rightElbow: 0.3,
  rightSwing: 0,
  rightForeSwing: 0,
  leftFootX: -13,
  leftFootZ: 0,
  leftFootLift: 0,
  rightFootX: 13,
  rightFootZ: 0,
  rightFootLift: 0,
  airY: 0,
  shiftX: 0,
  leftHandOnCup: 0,
  rightHandOnCup: 0,
  boardShow: 0,
  boardX: 0,
  boardLift: groundDeckLift,
  boardRoll: 0,
  boardPitch: 0,
  boardYaw: 0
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
    yaw: -pose.yaw,
    shiftX: -pose.shiftX,
    leftArm: pose.rightArm,
    leftElbow: pose.rightElbow,
    leftSwing: pose.rightSwing,
    leftForeSwing: pose.rightForeSwing,
    rightArm: pose.leftArm,
    rightElbow: pose.leftElbow,
    rightSwing: pose.leftSwing,
    rightForeSwing: pose.leftForeSwing,
    leftFootX: -pose.rightFootX,
    leftFootZ: pose.rightFootZ,
    leftFootLift: pose.rightFootLift,
    rightFootX: -pose.leftFootX,
    rightFootZ: pose.leftFootZ,
    rightFootLift: pose.leftFootLift,
    leftHandOnCup: pose.rightHandOnCup,
    rightHandOnCup: pose.leftHandOnCup,
    boardX: -pose.boardX,
    boardRoll: -pose.boardRoll,
    boardPitch: -pose.boardPitch,
    boardYaw: -pose.boardYaw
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

function hashString(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

// ---------------------------------------------------------------------------
// Skateboarding

type Trick = {
  name: string;
  /** Board rotation at air progress 0..1. */
  board: (air: number) => { roll: number; pitch: number; yaw: number };
  height: number;
  grounded?: boolean;
};

function rotation(air: number) {
  return smoothStep((air - 0.1) / 0.65);
}

// Every trick starts with the same pop: tail snaps down, nose comes up, then levels out.
function pop(air: number) {
  return air < 0.3 ? 0.45 * (air / 0.3) : 0.45 * (1 - smoothStep((air - 0.3) / 0.35));
}

const tricks: Trick[] = [
  { name: "ollie", height: 30, board: (air) => ({ roll: 0, pitch: pop(air), yaw: 0 }) },
  { name: "kickflip", height: 32, board: (air) => ({ roll: -2 * Math.PI * rotation(air), pitch: pop(air) * 0.5, yaw: 0 }) },
  { name: "heelflip", height: 32, board: (air) => ({ roll: 2 * Math.PI * rotation(air), pitch: pop(air) * 0.5, yaw: 0 }) },
  { name: "pop-shove-it", height: 26, board: (air) => ({ roll: 0, pitch: pop(air) * 0.4, yaw: Math.PI * rotation(air) }) },
  { name: "360-shove-it", height: 30, board: (air) => ({ roll: 0, pitch: pop(air) * 0.4, yaw: 2 * Math.PI * rotation(air) }) },
  {
    name: "varial-flip",
    height: 32,
    board: (air) => ({ roll: -2 * Math.PI * rotation(air), pitch: pop(air) * 0.4, yaw: Math.PI * rotation(air) })
  },
  {
    name: "tre-flip",
    height: 36,
    board: (air) => ({ roll: -2 * Math.PI * rotation(air), pitch: pop(air) * 0.4, yaw: 2 * Math.PI * rotation(air) })
  },
  { name: "double-kickflip", height: 38, board: (air) => ({ roll: -4 * Math.PI * rotation(air), pitch: pop(air) * 0.4, yaw: 0 }) },
  { name: "impossible", height: 34, board: (air) => ({ roll: 0, pitch: 2 * Math.PI * rotation(air), yaw: 0 }) },
  { name: "manual", height: 0, grounded: true, board: () => ({ roll: 0, pitch: 0.24, yaw: 0 }) }
];

export const trickNames = tricks.map((trick) => trick.name);

function pickTricks(key: string, count: number) {
  const chosen: Trick[] = [];
  let attempt = 0;
  while (chosen.length < count && attempt < 20) {
    const trick = tricks[hashString(`${key}:${attempt}`) % tricks.length];
    if (!chosen.includes(trick)) chosen.push(trick);
    attempt += 1;
  }
  return chosen;
}

const skateStance: Pose = {
  ...restPose,
  boardShow: 1,
  leftFootX: -9,
  rightFootX: 11,
  leftFootLift: onBoardFootLift,
  rightFootLift: onBoardFootLift,
  leftArm: 1.35,
  leftElbow: 0.3,
  rightArm: 1.2,
  rightElbow: 0.3,
  pitch: 0.06
};

/** A trick lasting 1.5 beats: crouch, pop, air, land. `t` runs 0..1.5. */
function doTrick(trick: Trick, t: number, down: number): Pose {
  if (trick.grounded) {
    const hold = smoothStep(t / 0.25) * (1 - smoothStep((t - 1.25) / 0.25));
    return {
      ...skateStance,
      pitch: -0.12 * hold,
      leftFootLift: onBoardFootLift + 4 * hold,
      boardLift: groundDeckLift + 3 * hold,
      boardPitch: trick.board(0).pitch * hold,
      leftArm: 1.6,
      rightArm: 1.7,
      rightElbow: 0.1,
      headNod: 0.3 * hold
    };
  }

  if (t < 0.3) {
    const crouch = smoothStep(t / 0.25);
    return { ...skateStance, hipDrop: 15 * crouch, pitch: 0.16 * crouch, leftArm: 0.6, rightArm: 0.5 };
  }
  if (t < 1.2) {
    const air = (t - 0.3) / 0.9;
    const height = Math.sin(Math.PI * air) * trick.height;
    const tuck = Math.sin(Math.PI * air) * 10;
    const board = trick.board(air);
    return {
      ...skateStance,
      airY: height,
      hipDrop: tuck * 0.5,
      pitch: 0.1,
      leftFootLift: onBoardFootLift + tuck,
      rightFootLift: onBoardFootLift + tuck,
      boardLift: height + groundDeckLift + tuck * 0.7,
      boardRoll: board.roll,
      boardPitch: board.pitch,
      boardYaw: board.yaw,
      leftArm: 1.95,
      leftElbow: 0.4,
      rightArm: 2.05,
      rightElbow: 0.4
    };
  }
  const landing = smoothStep((t - 1.2) / 0.3);
  return { ...skateStance, hipDrop: 13 * (1 - landing) + down * 2, leftArm: 1.6, rightArm: 1.6 };
}

function skateSession({ seed, phrase, phraseBeat: t, down }: MoveContext): Pose {
  const [first, second] = pickTricks(`${seed}:tricks:${phrase}`, 2);

  if (t < 1) {
    return { ...restPose, boardShow: 1, boardX: lerp(80, 0, smoothStep(t)), headTilt: 0.25, headNod: 0.5 };
  }
  if (t < 1.6) {
    const leftOn = smoothStep((t - 1) / 0.3);
    const rightOn = smoothStep((t - 1.3) / 0.3);
    return {
      ...skateStance,
      leftFootX: lerp(-13, -9, leftOn),
      leftFootLift: onBoardFootLift * leftOn + Math.sin(Math.PI * leftOn) * 6,
      rightFootX: lerp(13, 11, rightOn),
      rightFootLift: onBoardFootLift * rightOn + Math.sin(Math.PI * rightOn) * 6,
      headNod: 0.4
    };
  }
  if (t < 2.3) return { ...skateStance, hipDrop: down * 4 };
  if (t < 3.8) return doTrick(first, t - 2.3, down);
  if (t < 4.6) return { ...skateStance, hipDrop: down * 4, headNod: down * 0.4 };
  if (t < 6.1) return doTrick(second, t - 4.6, down);
  if (t < 6.9) return { ...skateStance, hipDrop: down * 4, rightArm: 2.75, rightElbow: 0.2, headNod: down * 0.5 };

  const off = smoothStep((t - 6.9) / 0.5);
  return {
    ...restPose,
    boardShow: 1,
    boardX: lerp(0, -90, smoothStep((t - 7) / 0.6)),
    leftFootX: lerp(-9, -13, off),
    rightFootX: lerp(11, 13, off),
    leftFootLift: onBoardFootLift * (1 - off),
    rightFootLift: onBoardFootLift * (1 - off) + Math.sin(Math.PI * off) * 5
  };
}

// ---------------------------------------------------------------------------
// Dance moves. Arm angles: 0 hangs straight down, PI/2 points out sideways, PI points
// straight up; past PI the forearm crosses back over towards the other side.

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
    needsHeadphones: true,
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
        // Side-on, gliding backwards while the feet alternate heel-toe.
        const turn = smoothStep(phraseBeat / 0.5);
        const glide = Math.sin(Math.PI * beat);
        return {
          ...restPose,
          yaw: (Math.PI / 2) * turn,
          shiftX: -Math.max(0, phraseBeat - 0.5) * 9,
          pitch: 0.06,
          hipDrop: down * 2,
          leftSwing: glide * 0.25,
          rightSwing: -glide * 0.25,
          leftFootX: -4,
          rightFootX: 4,
          leftFootZ: glide * 7,
          rightFootZ: -glide * 7,
          leftFootLift: Math.max(0, -glide) * 5,
          rightFootLift: Math.max(0, glide) * 5
        };
      }

      // Spin back round to face the camera, then the toe stand.
      const spin = smoothStep(phraseBeat - 4);
      const back = smoothStep((phraseBeat - 4) / 2);
      const toeStand = smoothStep((phraseBeat - 5) / 0.3);
      return {
        ...restPose,
        yaw: phraseBeat < 5 ? Math.PI / 2 + (Math.PI * 3 / 2) * spin : 0,
        shiftX: -31.5 * (1 - back),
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
  { name: "skate", weight: 3, slowOk: true, pose: skateSession }
];

export const danceMoveNames = moves.map((move) => move.name);

const weightedMoves = moves.flatMap((move) => Array.from({ length: move.weight }, () => move));
const weightedSlowMoves = weightedMoves.filter((move) => move.slowOk);

function pickMove(seed: string, phrase: number, bpm: number) {
  const pool = bpm < 95 ? weightedSlowMoves : weightedMoves;
  const choose = (atPhrase: number) => pool[hashString(`${seed}:${atPhrase}`) % pool.length];
  const move = choose(phrase);
  if (move !== choose(phrase - 1)) return move;
  return pool[(pool.indexOf(move) + move.weight) % pool.length];
}

// ---------------------------------------------------------------------------
// Travelling across the screen: walk, jog, or skate.

/** Fraction of the trip covered by `phraseBeat`, easing in and out of a constant speed. */
export function getTravelFraction(phraseBeat: number) {
  const u = clamp01((phraseBeat - travelStartBeat) / (travelEndBeat - travelStartBeat));
  const accel = 0.12;
  const top = 1 / (1 - accel);
  if (u < accel) return (0.5 * top * u * u) / accel;
  if (u < 1 - accel) return 0.5 * top * accel + top * (u - accel);
  return 1 - (0.5 * top * (1 - u) ** 2) / accel;
}

type Gait = { cycle: number; stance: number; lift: number; armSwing: number; foreSwing: number; pitch: number };

const walkGait: Gait = { cycle: 52, stance: 0.6, lift: 7, armSwing: 0.45, foreSwing: 0.3, pitch: 0.04 };
const jogGait: Gait = { cycle: 96, stance: 0.4, lift: 13, armSwing: 0.8, foreSwing: 1.5, pitch: 0.16 };

export function getGait(distance: number) {
  const travelBeats = travelEndBeat - travelStartBeat;
  const walkStepsPerBeat = ((distance / walkGait.cycle) * 2) / travelBeats;
  return walkStepsPerBeat > 2.4 ? jogGait : walkGait;
}

// Distance-driven gait: the stance foot slides back exactly as fast as the body moves forward,
// so feet stay planted on the floor.
function footPhase(phase: number, gait: Gait) {
  const stride = gait.stance * gait.cycle;
  if (phase < gait.stance) return { z: stride / 2 - stride * (phase / gait.stance), lift: 0 };
  const swing = (phase - gait.stance) / (1 - gait.stance);
  return { z: -stride / 2 + stride * smoothStep(swing), lift: Math.sin(Math.PI * swing) * gait.lift };
}

function walkAcross({ phraseBeat: t }: MoveContext, travel: Travel): Pose {
  const gait = getGait(travel.distance);
  const travelled = getTravelFraction(t) * travel.distance;
  const stride = gait.stance * gait.cycle;
  const turn = smoothStep((t - 0.6) / 0.6) * (1 - smoothStep((t - 6.6) / 0.6));
  const stepping = smoothStep((t - 1.2) / 0.3) * (1 - smoothStep((t - 6.5) / 0.4));
  const phase = travelled / gait.cycle;
  const left = footPhase(((phase % 1) + 1) % 1, gait);
  const right = footPhase((((phase + 0.5) % 1) + 1) % 1, gait);
  const bob = Math.abs(Math.cos(2 * Math.PI * phase));

  return {
    ...restPose,
    yaw: travel.direction * (Math.PI / 2) * turn,
    pitch: gait.pitch * stepping,
    hipDrop: (gait === jogGait ? 4 + bob * 4 : bob * 2.5) * stepping,
    headNod: 0.15 * stepping,
    leftFootX: lerp(-13, -4, turn),
    rightFootX: lerp(13, 4, turn),
    leftFootZ: left.z * stepping,
    rightFootZ: right.z * stepping,
    leftFootLift: left.lift * stepping,
    rightFootLift: right.lift * stepping,
    leftSwing: (right.z / (stride / 2)) * gait.armSwing * stepping,
    rightSwing: (left.z / (stride / 2)) * gait.armSwing * stepping,
    leftForeSwing: gait.foreSwing * stepping,
    rightForeSwing: gait.foreSwing * stepping,
    leftArm: lerp(0.25, 0.08, stepping),
    rightArm: lerp(0.25, 0.08, stepping),
    leftElbow: lerp(0.3, 0, stepping),
    rightElbow: lerp(0.3, 0, stepping)
  };
}

function skateAcross(context: MoveContext, travel: Travel): Pose {
  const { phraseBeat: t, down, seed, phrase } = context;
  // Built riding towards screen right, mirrored for the other way.
  const pose = ((): Pose => {
    if (t < 1) {
      return { ...restPose, boardShow: 1, boardX: lerp(-60, 0, smoothStep((t - 0.2) / 0.8)), headTilt: -0.2 };
    }
    if (t < 1.5) {
      const on = smoothStep((t - 1) / 0.5);
      return {
        ...blendPoses(restPose, skateStance, on),
        boardShow: 1,
        rightFootLift: onBoardFootLift * on + Math.sin(Math.PI * on) * 6
      };
    }
    if (t < 3) {
      // Two pushes with the back foot.
      const push = ((t - 1.5) / 0.75) % 1;
      const onGround = push < 0.6;
      const sweep = onGround ? push / 0.6 : 1 - (push - 0.6) / 0.4;
      return {
        ...skateStance,
        pitch: 0.12,
        hipDrop: 6,
        leftFootX: lerp(-4, -24, sweep),
        leftFootZ: 8,
        leftFootLift: onGround ? 0 : onBoardFootLift * 0.6 + Math.sin(Math.PI * sweep) * 3
      };
    }
    if (t < 4.2) return { ...skateStance, hipDrop: down * 3 };
    if (t < 5.7) return doTrick(pickTricks(`${seed}:across:${phrase}`, 1)[0], t - 4.2, down);
    if (t < 6.5) return { ...skateStance, hipDrop: down * 3, rightArm: 2.7, rightElbow: 0.2 };

    const off = smoothStep((t - 6.5) / 0.5);
    return {
      ...restPose,
      boardShow: 1,
      boardX: lerp(0, 90, smoothStep((t - 6.6) / 0.7)),
      leftFootX: lerp(-9, -13, off),
      rightFootX: lerp(11, 13, off),
      leftFootLift: onBoardFootLift * (1 - off) + Math.sin(Math.PI * off) * 5,
      rightFootLift: onBoardFootLift * (1 - off)
    };
  })();
  return travel.direction === 1 ? pose : mirrorPose(pose);
}

export function getTravelMode(seed: string, phrase: number) {
  return hashString(`${seed}:travel:${phrase}`) % 5 < 2 ? "skate" : "walk";
}

// ---------------------------------------------------------------------------
// Putting it together

function getContext(seed: string, beat: number): MoveContext {
  const phrase = Math.floor(beat / phraseBeats);
  return {
    seed,
    phrase,
    beat,
    phraseBeat: beat - phrase * phraseBeats,
    down: 0.5 + 0.5 * Math.cos(2 * Math.PI * beat),
    sway: Math.cos(Math.PI * beat)
  };
}

/** The small groove every move eases out to and the next eases in from. */
function groove({ down }: MoveContext): Pose {
  return { ...restPose, hipDrop: down * 2.5, headNod: down * 0.25 };
}

export function getMovePose(name: string, beat: number, seed = "preview") {
  const move = moves.find((candidate) => candidate.name === name);
  return move ? move.pose(getContext(seed, beat)) : null;
}

/** One trick in isolation; `t` runs 0..1.5 beats (crouch, pop, air, land). */
export function getTrickPose(name: string, t: number) {
  const trick = tricks.find((candidate) => candidate.name === name);
  return trick ? doTrick(trick, t, 0.5 + 0.5 * Math.cos(2 * Math.PI * t)) : null;
}

export function getTravelPose(mode: "walk" | "skate", beat: number, travel: Travel, seed = "preview") {
  const context = getContext(seed, beat);
  return mode === "walk" ? walkAcross(context, travel) : skateAcross(context, travel);
}

export function getDancePose(seed: string, beat: number, bpm: number, isIdle: boolean, travel?: Travel) {
  const context = getContext(seed, beat);
  const base = groove(context);
  if (isIdle) return base;

  const move = travel
    ? getTravelPose(getTravelMode(seed, context.phrase), beat, travel, seed)
    : pickMove(seed, context.phrase, bpm).pose(context);
  const envelope =
    smoothStep(context.phraseBeat / envelopeBeats) *
    smoothStep((phraseBeats - context.phraseBeat) / envelopeBeats);
  return blendPoses(base, move, envelope);
}

function wantsHeadphones(seed: string, phrase: number, bpm: number, travels: boolean) {
  if (!travels && pickMove(seed, phrase, bpm).needsHeadphones) return true;
  return (hashString(`${seed}:headphones:${phrase}`) % 100) / 100 < headphonesOnChance;
}

/** Headphones come on and off between moves; the swap happens in the first beat of a phrase. */
export function getPhraseHeadphones(
  seed: string,
  beat: number,
  bpm: number,
  isTravelPhrase: (phrase: number) => boolean
) {
  const { phrase, phraseBeat } = getContext(seed, beat);
  const previous = wantsHeadphones(seed, phrase - 1, bpm, isTravelPhrase(phrase - 1)) ? 1 : 0;
  const current = wantsHeadphones(seed, phrase, bpm, isTravelPhrase(phrase)) ? 1 : 0;
  if (previous === current) return { worn: current, reach: 0 };

  const progress = smoothStep((phraseBeat - 0.15) / 1.1);
  const reach = progress > 0 && progress < 1 ? Math.min(1, Math.min(progress, 1 - progress) * 5) : 0;
  return { worn: lerp(previous, current, progress), reach };
}

/**
 * Wind along the screen's x axis (-1..1) pushes him downwind: he leans and his arms and head
 * get blown over. Works whichever way he is facing by splitting the wind into his own frame.
 */
export function applyWind(pose: Pose, wind: number): Pose {
  if (wind === 0) return pose;
  const sideways = wind * Math.cos(pose.yaw);
  const forwards = wind * Math.sin(pose.yaw);
  const flutter = Math.sin(pose.hipDrop * 0.7 + wind * 9) * 0.06 * Math.abs(wind);
  return {
    ...pose,
    lean: pose.lean + sideways * 0.16,
    pitch: pose.pitch + forwards * 0.12,
    hipX: pose.hipX + sideways * 2.5,
    headTilt: pose.headTilt + sideways * 0.12,
    leftArm: pose.leftArm - sideways * 0.35 + flutter,
    rightArm: pose.rightArm + sideways * 0.35 - flutter,
    leftSwing: pose.leftSwing + forwards * 0.4,
    rightSwing: pose.rightSwing + forwards * 0.4
  };
}

// ---------------------------------------------------------------------------
// Drawing

type Vec = { x: number; y: number; z: number };

const vec = (x: number, y: number, z: number): Vec => ({ x, y, z });
const plus = (a: Vec, b: Vec): Vec => vec(a.x + b.x, a.y + b.y, a.z + b.z);
const minus = (a: Vec, b: Vec): Vec => vec(a.x - b.x, a.y - b.y, a.z - b.z);
const times = (a: Vec, scale: number): Vec => vec(a.x * scale, a.y * scale, a.z * scale);
const dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y + a.z * b.z;
const length = (a: Vec) => Math.sqrt(dot(a, a));
const mixVec = (a: Vec, b: Vec, amount: number) => plus(a, times(minus(b, a), amount));

function rotateX(point: Vec, angle: number): Vec {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return vec(point.x, point.y * cos + point.z * sin, -point.y * sin + point.z * cos);
}

function rotateY(point: Vec, angle: number): Vec {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return vec(point.x * cos + point.z * sin, point.y, -point.x * sin + point.z * cos);
}

function rotateZ(point: Vec, angle: number): Vec {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return vec(point.x * cos - point.y * sin, point.x * sin + point.y * cos, point.z);
}

// Two-bone IK in 3D: the middle joint bends towards `hint`.
function solveJoint(start: Vec, end: Vec, upper: number, lower: number, hint: Vec): Vec {
  const span = minus(end, start);
  const spanLength = length(span) || 1;
  const along = span.x === 0 && span.y === 0 && span.z === 0 ? vec(0, -1, 0) : times(span, 1 / spanLength);
  const reach = Math.min(spanLength, upper + lower - 0.5);
  const alongDistance = (upper * upper - lower * lower + reach * reach) / (2 * reach);
  const across = Math.sqrt(Math.max(0, upper * upper - alongDistance * alongDistance));
  const bend = minus(hint, times(along, dot(hint, along)));
  const bendLength = length(bend) || 1;
  return plus(plus(start, times(along, alongDistance)), times(bend, across / bendLength));
}

// Arm direction in the body frame: frontal-plane angle, then swung forwards around the shoulder axis.
function armDirection(angle: number, swing: number, side: -1 | 1) {
  return rotateX(vec(side * Math.sin(angle), -Math.cos(angle), 0), swing);
}

/**
 * Builds the figure's outline in screen units (feet on y = 0, up is negative).
 * `headphones` runs from 0 (around the neck) to 1 (on the ears); `reachForCups` pulls
 * both hands onto the ear cups while they are being moved.
 */
export function getStickDrawing(pose: Pose, headphones: number, reachForCups: number) {
  const project = (point: Vec) => {
    const turned = rotateY(point, pose.yaw);
    return {
      x: turned.x,
      y: -turned.y * Math.cos(cameraElevation) + turned.z * Math.sin(cameraElevation)
    };
  };
  const format = (point: Vec) => {
    const projected = project(point);
    return `${projected.x.toFixed(1)} ${projected.y.toFixed(1)}`;
  };
  const line = (points: Vec[]) => `M${points.map(format).join(" L")}`;

  const hip = vec(pose.hipX, standingHipHeight - pose.hipDrop + pose.airY, 0);
  const spine = rotateX(rotateZ(vec(0, 38, 0), -pose.lean), -pose.pitch);
  const neck = plus(hip, spine);
  const headTurn = (point: Vec) =>
    rotateX(rotateZ(point, -(pose.lean * 1.5 + pose.headTilt)), -(pose.pitch + pose.headNod * 0.25));
  const head = plus(neck, headTurn(vec(0, 16 - pose.headNod * 3, 0)));
  const shoulder = plus(neck, vec(0, -3, 0));

  const worn = smoothStep(headphones);
  const cup = (side: -1 | 1) =>
    mixVec(plus(neck, vec(side * 8, -6, 2)), plus(head, headTurn(vec(side * 12, -1, 0))), worn);
  const leftCup = cup(-1);
  const rightCup = cup(1);
  const bandTop = mixVec(plus(neck, vec(0, 4, -2)), plus(head, headTurn(vec(0, 28, 0))), worn);
  const cupAxis = mixVec(vec(0, 1, 0), headTurn(vec(0, 1, 0)), worn);
  const cupStroke = (center: Vec) => line([plus(center, times(cupAxis, 3.5)), minus(center, times(cupAxis, 3.5))]);

  function arm(side: -1 | 1, angle: number, bend: number, swing: number, foreSwing: number, onCup: number, cupAt: Vec) {
    const elbow = plus(shoulder, times(armDirection(angle, swing, side), 21));
    const hand = plus(elbow, times(armDirection(angle + bend, swing + foreSwing, side), 19));
    const grip = Math.max(onCup * worn, reachForCups);
    if (grip <= 0) return { elbow, hand };

    const target = plus(cupAt, vec(side * 2.5, 0, 0));
    const reachedElbow = solveJoint(shoulder, target, 21, 19, vec(side, -0.4, 0.3));
    return { elbow: mixVec(elbow, reachedElbow, grip), hand: mixVec(hand, target, grip) };
  }

  const left = arm(-1, pose.leftArm, pose.leftElbow, pose.leftSwing, pose.leftForeSwing, pose.leftHandOnCup, leftCup);
  const right = arm(1, pose.rightArm, pose.rightElbow, pose.rightSwing, pose.rightForeSwing, pose.rightHandOnCup, rightCup);

  const leftHip = plus(hip, vec(-3, 0, 0));
  const rightHip = plus(hip, vec(3, 0, 0));
  const leftFoot = vec(pose.leftFootX, pose.leftFootLift + pose.airY, pose.leftFootZ);
  const rightFoot = vec(pose.rightFootX, pose.rightFootLift + pose.airY, pose.rightFootZ);
  // Knees bend forwards, splaying a little outwards so they still read from the front.
  const leftKnee = solveJoint(leftHip, leftFoot, 26, 26, vec(-0.45, 0, 0.9));
  const rightKnee = solveJoint(rightHip, rightFoot, 26, 26, vec(0.45, 0, 0.9));
  const toe = (foot: Vec) => plus(foot, vec(0, 0, 5));

  const headCenter = project(head);
  const radius = 11;
  const thin = [
    line([toe(leftFoot), leftFoot, leftKnee, leftHip, rightHip, rightKnee, rightFoot, toe(rightFoot)]),
    line([hip, neck]),
    line([left.hand, left.elbow, shoulder, right.elbow, right.hand]),
    `M${(headCenter.x + radius).toFixed(1)} ${headCenter.y.toFixed(1)} ` +
      `a${radius} ${radius} 0 1 0 ${-radius * 2} 0 a${radius} ${radius} 0 1 0 ${radius * 2} 0`,
    `M${format(leftCup)} Q${format(bandTop)} ${format(rightCup)}`
  ];
  const thick = [cupStroke(leftCup), cupStroke(rightCup)];

  if (pose.boardShow >= 0.5) {
    const board = getBoardPaths(pose, format, line);
    thin.push(board.thin);
    thick.push(board.thick);
  }

  // Ground shadow: shrinks and fades as he leaves the floor.
  const shadowCenter = project(vec(pose.hipX, 0, 0));
  const lift = Math.min(1, pose.airY / 60);
  const shadowRadius = (pose.boardShow >= 0.5 ? 25 : 17) * (1 - lift * 0.45);
  const shadowHeight = shadowRadius * 0.3;
  const shadow =
    `M${(shadowCenter.x - shadowRadius).toFixed(1)} ${shadowCenter.y.toFixed(1)} ` +
    `a${shadowRadius.toFixed(1)} ${shadowHeight.toFixed(1)} 0 1 0 ${(shadowRadius * 2).toFixed(1)} 0 ` +
    `a${shadowRadius.toFixed(1)} ${shadowHeight.toFixed(1)} 0 1 0 ${(-shadowRadius * 2).toFixed(1)} 0`;

  return {
    thin: thin.join(" "),
    thick: thick.join(" "),
    shadow,
    shadowOpacity: 1 - lift * 0.6,
    head: headCenter
  };
}

function getBoardPaths(pose: Pose, format: (point: Vec) => string, line: (points: Vec[]) => string) {
  const place = (point: Vec) =>
    plus(
      rotateY(rotateZ(rotateX(point, pose.boardRoll), pose.boardPitch), pose.boardYaw),
      vec(pose.boardX, pose.boardLift, 0)
    );

  // Deck outline: a stadium shape with kicked-up nose and tail.
  const outline: Vec[] = [];
  const halfWidth = 5.5;
  const straight = 16.5;
  const kick = (x: number) => Math.max(0, Math.abs(x) - 15) * 0.45;
  for (let step = 0; step <= 6; step += 1) {
    const angle = -Math.PI / 2 + (Math.PI * step) / 6;
    const x = straight + Math.cos(angle) * halfWidth;
    outline.push(place(vec(x, kick(x), Math.sin(angle) * halfWidth)));
  }
  for (let step = 0; step <= 6; step += 1) {
    const angle = Math.PI / 2 + (Math.PI * step) / 6;
    const x = -straight + Math.cos(angle) * halfWidth;
    outline.push(place(vec(x, kick(x), Math.sin(angle) * halfWidth)));
  }
  let thin = `${line(outline)} Z`;

  for (const x of [-14.5, 14.5]) {
    const nearWheel = place(vec(x, -3.2, 4.2));
    const farWheel = place(vec(x, -3.2, -4.2));
    thin += ` ${line([farWheel, nearWheel])} ${line([place(vec(x, -3.2, 0)), place(vec(x, 0, 0))])}`;
    for (const wheel of [nearWheel, farWheel]) {
      const [wx, wy] = format(wheel).split(" ").map(Number);
      thin += ` M${(wx + 2.2).toFixed(1)} ${wy.toFixed(1)} a2.2 2.2 0 1 0 -4.4 0 a2.2 2.2 0 1 0 4.4 0`;
    }
  }

  // When the grip tape faces away from the camera, show the bottom graphic so flips read.
  const normal = minus(place(vec(0, 1, 0)), place(vec(0, 0, 0)));
  const towardCamera = rotateY(vec(0, Math.sin(cameraElevation), Math.cos(cameraElevation)), -pose.yaw);
  const thick = dot(normal, towardCamera) < 0 ? line([place(vec(-12, -0.4, 0)), place(vec(12, -0.4, 0))]) : "";
  return { thin, thick };
}
