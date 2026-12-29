import type { DanceProfile } from "./danceStyles";
import type { SectionKind } from "./lib/sections";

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
  /** Hand targets in the body frame (monkey bars), with how strongly each hand holds on. */
  leftGripX: number;
  leftGripY: number;
  leftGripZ: number;
  leftGrip: number;
  rightGripX: number;
  rightGripY: number;
  rightGripZ: number;
  rightGrip: number;
  /** 1 while the board is grinding a rail (sparks). */
  grind: number;
  /** Whole-body roll in the frontal plane around the middle of the body (cartwheels). */
  bodyRoll: number;
  /** Whole-body forward tip from the ankles (the Smooth Criminal lean). */
  tilt: number;
  /** Head turn relative to the body: positive looks towards his own right (screen right). */
  headYaw: number;
  /** 0..1: how firmly each foot is planted on the deck, following its tilt and height. */
  leftFootOnBoard: number;
  rightFootOnBoard: number;
  /** 0..1: guitar strapped on (it grows in and out with this). */
  guitarShow: number;
  /** 1 acoustic, 2 electric. */
  guitarKind: number;
  /** Extra neck angle, raised for solos. */
  guitarNeck: number;
  /** 0..1 along the neck where the fretting hand sits. */
  fret: number;
  /** Strumming hand across the strings, -1..1. */
  strum: number;
  /** 0..1: how much the strumming hand stays on the strings (windmills let go). */
  strumHold: number;
  /** A ball for activities: 1 basketball, 2 football, 3 soccer ball. */
  ballShow: number;
  ballKind: number;
  /** 0: ball position is in the body frame (held); 1: in the world, relative to where he stands. */
  ballFrame: number;
  ballX: number;
  ballY: number;
  ballZ: number;
  /** Seam rotation, or for a thrown football the angle of its flight. */
  ballSpin: number;
  leftOnBall: number;
  rightOnBall: number;
  /** A basketball hoop at hoopX (world, relative to where he stands) with its rim at hoopY. */
  hoopShow: number;
  hoopX: number;
  hoopY: number;
  hoopSwish: number;
  /** A skipping rope; one full turn per unit of ropePhase. */
  ropeShow: number;
  ropePhase: number;
  /** Cartoon stars circling his head after a fall. */
  dizzy: number;
  dizzySpin: number;
  /** A small mouth: shown while singing or yawning, open 0..1. */
  mouthShow: number;
  mouthOpen: number;
  /** 0 none, 1 cap, 2 backwards cap, 3 beanie, 4 cowboy hat, 5 bucket hat. */
  hatKind: number;
  glasses: number;
  /** Floating Zzz while he naps. */
  zzz: number;
  zzzPhase: number;
};

export type Travel = {
  /** +1 walks towards screen right, -1 towards screen left. */
  direction: 1 | -1;
  /** Distance to cover, in body units. */
  distance: number;
};

type MoveContext = {
  seed: string;
  /** +1 when there is more room to his right (screen right), -1 to his left. */
  room: 1 | -1;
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
  boardYaw: 0,
  leftGripX: 0,
  leftGripY: 0,
  leftGripZ: 0,
  leftGrip: 0,
  rightGripX: 0,
  rightGripY: 0,
  rightGripZ: 0,
  rightGrip: 0,
  grind: 0,
  bodyRoll: 0,
  tilt: 0,
  headYaw: 0,
  leftFootOnBoard: 0,
  rightFootOnBoard: 0,
  guitarShow: 0,
  guitarKind: 1,
  guitarNeck: 0,
  fret: 0.3,
  strum: 0,
  strumHold: 1,
  ballShow: 0,
  ballKind: 1,
  ballFrame: 0,
  ballX: 0,
  ballY: 0,
  ballZ: 0,
  ballSpin: 0,
  leftOnBall: 0,
  rightOnBall: 0,
  hoopShow: 0,
  hoopX: 0,
  hoopY: 0,
  hoopSwish: 0,
  ropeShow: 0,
  ropePhase: 0,
  dizzy: 0,
  dizzySpin: 0,
  mouthShow: 0,
  mouthOpen: 0,
  hatKind: 0,
  glasses: 0,
  zzz: 0,
  zzzPhase: 0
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
    boardYaw: -pose.boardYaw,
    leftGripX: -pose.rightGripX,
    leftGripY: pose.rightGripY,
    leftGripZ: pose.rightGripZ,
    leftGrip: pose.rightGrip,
    rightGripX: -pose.leftGripX,
    rightGripY: pose.leftGripY,
    rightGripZ: pose.leftGripZ,
    rightGrip: pose.leftGrip,
    bodyRoll: -pose.bodyRoll,
    headYaw: -pose.headYaw,
    leftFootOnBoard: pose.rightFootOnBoard,
    rightFootOnBoard: pose.leftFootOnBoard,
    ballX: -pose.ballX,
    ballSpin: Math.round(pose.ballKind) === 2 ? Math.PI - pose.ballSpin : -pose.ballSpin,
    leftOnBall: pose.rightOnBall,
    rightOnBall: pose.leftOnBall,
    hoopX: -pose.hoopX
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

// Tricks in rough order of difficulty; he learns more of them the longer you listen.
const trickLadder = ["ollie", "pop-shove-it", "manual", "kickflip", "heelflip", "360-shove-it", "varial-flip", "impossible", "tre-flip", "double-kickflip"];
let unlockedTricks = trickLadder.length;

export function setUnlockedTricks(count: number) {
  unlockedTricks = Math.max(3, Math.min(trickLadder.length, Math.round(count)));
}

export function getTrickLadder() {
  return trickLadder.slice();
}

function pickTricks(key: string, count: number) {
  const known = tricks.filter((trick) => trickLadder.indexOf(trick.name) < unlockedTricks);
  const chosen: Trick[] = [];
  let attempt = 0;
  while (chosen.length < count && attempt < 20) {
    const trick = known[hashString(`${key}:${attempt}`) % known.length];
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
  leftFootOnBoard: 1,
  rightFootOnBoard: 1,
  leftArm: 1.35,
  leftElbow: 0.3,
  rightArm: 1.2,
  rightElbow: 0.3,
  pitch: 0.06,
  // Riding along the board means looking out over the nose, not at the camera.
  headYaw: 0.9,
  headNod: 0.15
};

/** How the feet work a trick: kickflips flick the front foot out, heelflips back, shove-its scoop. */
function getTrickFootwork(trick: Trick) {
  const middle = trick.board(0.5);
  const flips = trick.name !== "ollie" && !trick.grounded;
  return {
    flips,
    flick: middle.roll === 0 ? 0 : -Math.sign(middle.roll),
    scoop: middle.yaw !== 0 ? 1 : 0
  };
}

/** Airborne part of a trick, `air` running 0..1 from pop to landing. */
function trickInAir(trick: Trick, air: number, baseHeight = 0, extraHeight = 0): Pose {
  const footwork = getTrickFootwork(trick);
  const height = baseHeight + Math.sin(Math.PI * air) * (trick.height + extraHeight);
  const tuck = Math.sin(Math.PI * air) * 10;
  const board = trick.board(air);
  // The back foot snaps the tail down while the front foot slides up towards the nose.
  const slide = smoothStep(air / 0.18) * (1 - smoothStep((air - 0.35) / 0.4));
  // Flip tricks: both feet leave the board for the rotation and catch it before landing.
  const attached = footwork.flips
    ? 1 - smoothStep((air - 0.1) / 0.12) + smoothStep((air - 0.72) / 0.12)
    : 1;
  const kick = Math.sin(Math.PI * clamp01((air - 0.1) / 0.4));
  const tailStaysDown = Math.abs(board.pitch) < 1 ? 18 * Math.sin(Math.max(0, board.pitch)) : 0;

  return {
    ...skateStance,
    airY: height,
    hipDrop: tuck * 0.5,
    pitch: 0.1,
    leftFootLift: onBoardFootLift + tuck,
    rightFootLift: onBoardFootLift + tuck,
    leftFootOnBoard: attached,
    rightFootOnBoard: attached,
    rightFootX: 11 + 5 * slide,
    rightFootZ: footwork.flick * 9 * kick,
    leftFootZ: -footwork.scoop * 7 * kick,
    boardLift: height + groundDeckLift + tuck * 0.7 + tailStaysDown,
    boardRoll: board.roll,
    boardPitch: board.pitch,
    boardYaw: board.yaw,
    leftArm: 1.95,
    leftElbow: 0.4,
    rightArm: 2.05,
    rightElbow: 0.4,
    // Watching the board spin under him.
    headYaw: footwork.flips ? 0.4 : 0.7,
    headNod: footwork.flips ? 0.75 : 0.35
  };
}

/** A trick lasting 1.5 beats: crouch, pop, air, land. `t` runs 0..1.5. */
function doTrick(trick: Trick, t: number, down: number): Pose {
  if (trick.grounded) {
    const hold = smoothStep(t / 0.25) * (1 - smoothStep((t - 1.25) / 0.25));
    return {
      ...skateStance,
      pitch: -0.12 * hold,
      boardLift: groundDeckLift + 3 * hold,
      boardPitch: trick.board(0).pitch * hold,
      leftArm: 1.6,
      rightArm: 1.7,
      rightElbow: 0.1,
      headYaw: 0.9 - 0.3 * hold,
      headNod: 0.15 + 0.35 * hold
    };
  }

  if (t < 0.3) {
    // Crouch and look down at the board to line up the pop.
    const crouch = smoothStep(t / 0.25);
    return {
      ...skateStance,
      hipDrop: 15 * crouch,
      pitch: 0.16 * crouch,
      leftArm: 0.6,
      rightArm: 0.5,
      headYaw: lerp(0.9, 0.5, crouch),
      headNod: lerp(0.15, 0.6, crouch)
    };
  }
  if (t < 1.2) return trickInAir(trick, (t - 0.3) / 0.9);

  const landing = smoothStep((t - 1.2) / 0.3);
  return {
    ...skateStance,
    hipDrop: 13 * (1 - landing) + down * 2,
    leftArm: 1.6,
    rightArm: 1.6,
    headYaw: lerp(0.5, 0.9, landing),
    headNod: lerp(0.5, 0.15, landing)
  };
}

function skateSession({ seed, phrase, phraseBeat: t, down }: MoveContext): Pose {
  const [first, second] = pickTricks(`${seed}:tricks:${phrase}`, 2);

  if (t < 1) {
    // Watch the board roll in.
    const arriving = smoothStep(t);
    return {
      ...restPose,
      boardShow: 1,
      boardX: lerp(80, 0, arriving),
      headYaw: lerp(1.1, 0.2, arriving),
      headNod: 0.2 + 0.4 * arriving
    };
  }
  if (t < 1.6) {
    const leftOn = smoothStep((t - 1) / 0.3);
    const rightOn = smoothStep((t - 1.3) / 0.3);
    return {
      ...skateStance,
      leftFootX: lerp(-13, -9, leftOn),
      leftFootLift: onBoardFootLift * leftOn + Math.sin(Math.PI * leftOn) * 6,
      leftFootOnBoard: leftOn * leftOn,
      rightFootX: lerp(13, 11, rightOn),
      rightFootLift: onBoardFootLift * rightOn + Math.sin(Math.PI * rightOn) * 6,
      rightFootOnBoard: rightOn * rightOn,
      headYaw: lerp(0.2, 0.9, rightOn),
      headNod: lerp(0.6, 0.15, rightOn)
    };
  }
  if (t < 2.3) return { ...skateStance, hipDrop: down * 4 };
  if (t < 3.8) return doTrick(first, t - 2.3, down);
  if (t < 4.6) return { ...skateStance, hipDrop: down * 4, headNod: 0.15 + down * 0.3 };
  if (t < 6.1) return doTrick(second, t - 4.6, down);
  if (t < 6.9) return { ...skateStance, hipDrop: down * 4, rightArm: 2.75, rightElbow: 0.2, headNod: down * 0.4 };

  const off = smoothStep((t - 6.9) / 0.5);
  return {
    ...restPose,
    boardShow: 1,
    boardX: lerp(0, -90, smoothStep((t - 7) / 0.6)),
    leftFootX: lerp(-9, -13, off),
    rightFootX: lerp(11, 13, off),
    leftFootLift: onBoardFootLift * (1 - off),
    rightFootLift: onBoardFootLift * (1 - off) + Math.sin(Math.PI * off) * 5,
    leftFootOnBoard: 1 - off,
    rightFootOnBoard: 1 - smoothStep((t - 6.9) / 0.25),
    headYaw: lerp(0.9, -0.9, smoothStep((t - 7) / 0.6)) * (1 - smoothStep((t - 7.5) / 0.4)),
    headNod: 0.3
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
  // The moves below only show up through a genre style or an easter egg (see danceStyles.ts).
  {
    name: "headbang",
    weight: 0,
    slowOk: true,
    pose: ({ down, phraseBeat }) => {
      const pose: Pose = {
        ...restPose,
        pitch: 0.08 + 0.22 * down,
        headNod: 1.5 * down,
        hipDrop: down * 7,
        rightArm: 2.55 + down * 0.2,
        rightElbow: 0.35,
        leftArm: 0.5,
        leftElbow: 0.9,
        leftFootX: -17,
        rightFootX: 17
      };
      // Devil horns swap hands halfway through.
      return phraseBeat >= 4 ? mirrorPose(pose) : pose;
    }
  },
  {
    name: "capoeira",
    weight: 0,
    slowOk: true,
    pose: ({ beat, phraseBeat, down }) => {
      // Ginga: rocking back-step from side to side, one arm guarding the face.
      const ginga = (at: number): Pose => {
        const side = Math.cos((Math.PI * at) / 2);
        const back = Math.abs(side);
        return {
          ...restPose,
          yaw: side * 0.45,
          hipDrop: 11 + down * 2,
          pitch: 0.12,
          hipX: side * 4,
          leftFootX: -16,
          rightFootX: 16,
          leftFootZ: side > 0 ? -16 * back : 4,
          rightFootZ: side < 0 ? -16 * back : 4,
          leftArm: side > 0 ? 1.9 : 0.6,
          leftElbow: side > 0 ? 2.0 : 0.4,
          rightArm: side < 0 ? 1.9 : 0.6,
          rightElbow: side < 0 ? 2.0 : 0.4,
          leftSwing: side > 0 ? 0.6 : -0.5,
          rightSwing: side < 0 ? 0.6 : -0.5
        };
      };
      if (phraseBeat < 4) return ginga(beat);
      if (phraseBeat < 6) {
        // Meia lua de frente: a crescent kick sweeping across the front.
        const kick = smoothStep((phraseBeat - 4.3) / 1.2);
        const arc = Math.sin(Math.PI * kick);
        return {
          ...ginga(4),
          yaw: 0,
          pitch: -0.08 * arc,
          lean: -0.15 * arc,
          hipDrop: 6,
          rightFootX: lerp(-22, 24, kick),
          rightFootZ: 12 * arc,
          rightFootLift: 58 * arc,
          leftArm: 1.5,
          leftElbow: 1.2,
          rightArm: 1.2,
          rightElbow: 1.2
        };
      }
      // Aú: a cartwheel through a star shape, landing back in the ginga.
      const turn = smoothStep((phraseBeat - 6) / 1.4);
      const star: Pose = {
        ...restPose,
        bodyRoll: turn < 1 ? -2 * Math.PI * turn : 0,
        leftArm: 2.75,
        leftElbow: 0,
        rightArm: 2.75,
        rightElbow: 0,
        leftFootX: -26,
        rightFootX: 26
      };
      const intoStar = smoothStep((phraseBeat - 6) / 0.25) * (1 - smoothStep((phraseBeat - 7.4) / 0.4));
      return blendPoses(ginga(phraseBeat), star, intoStar);
    }
  },
  {
    name: "line-dance",
    weight: 0,
    slowOk: true,
    pose: ({ beat, phraseBeat, down }) => {
      // Grapevine right for four beats, back left for four, thumbs hooked in the belt.
      const along = phraseBeat < 4 ? smoothStep(phraseBeat / 4) : 1 - smoothStep((phraseBeat - 4) / 4);
      const step = Math.sin(Math.PI * beat);
      const heelTap = Math.max(0, Math.sin(Math.PI * 2 * beat)) * (Math.floor(phraseBeat) % 4 === 3 ? 1 : 0);
      return {
        ...restPose,
        shiftX: along * 22,
        hipDrop: down * 4,
        headTilt: step * 0.1,
        leftArm: 0.7,
        leftElbow: -1.2,
        rightArm: 0.7,
        rightElbow: -1.2,
        leftFootX: -10 + step * 6,
        rightFootX: 10 + step * 6,
        leftFootLift: Math.max(0, step) * 6,
        rightFootLift: Math.max(0, -step) * 6,
        rightFootZ: heelTap * 10
      };
    }
  },
  {
    name: "conductor",
    weight: 0,
    slowOk: true,
    pose: ({ beat, phraseBeat }) => {
      // Beating 4/4: down, in, out, up; the other hand shapes the phrase.
      const pattern: Array<[number, number]> = [[0.8, 0.5], [1.3, 1.7], [1.7, 0.2], [2.6, 0.3]];
      const { previous, current, amount } = stepThrough(pattern, phraseBeat, 0.55);
      return {
        ...restPose,
        lean: Math.sin((Math.PI * beat) / 4) * 0.05,
        headTilt: Math.sin((Math.PI * beat) / 4) * 0.12,
        headNod: 0.25 * (0.5 + 0.5 * Math.cos(2 * Math.PI * beat)),
        rightArm: lerp(previous[0], current[0], amount),
        rightElbow: lerp(previous[1], current[1], amount),
        leftArm: 1.2 + Math.sin((Math.PI * beat) / 2) * 0.25,
        leftElbow: 0.9,
        leftFootX: -9,
        rightFootX: 9
      };
    }
  },
  {
    name: "zombie",
    weight: 0,
    slowOk: true,
    pose: ({ beat, down }) => {
      const lurch = Math.sin(Math.PI * beat);
      const jerk = (Math.floor(beat) % 2 === 0 ? 1 : -1) * 0.35;
      return {
        ...restPose,
        yaw: 0.55,
        lean: lurch * 0.12,
        hipDrop: down * 3,
        headTilt: jerk,
        headNod: 0.4,
        leftArm: 0.15,
        rightArm: 0.15,
        leftElbow: 0,
        rightElbow: 0,
        leftSwing: 1.5,
        rightSwing: 1.45,
        leftFootZ: lurch * 6,
        rightFootZ: -lurch * 6,
        leftFootLift: Math.max(0, lurch) * 3,
        rightFootLift: Math.max(0, -lurch) * 3
      };
    }
  },
  {
    name: "rickroll",
    weight: 0,
    slowOk: true,
    pose: ({ sway, down }) => {
      // The Astley: side step, bent arms swinging, little head bob.
      const step = snap(sway, 2);
      return {
        ...restPose,
        yaw: step * 0.2,
        hipX: step * 6,
        hipDrop: down * 5,
        headNod: down * 0.5,
        leftArm: 0.3,
        rightArm: 0.3,
        leftElbow: 0.2,
        rightElbow: 0.2,
        leftSwing: step * 0.55,
        rightSwing: -step * 0.55,
        leftForeSwing: 1.3,
        rightForeSwing: 1.3,
        leftFootX: -12 + step * 6,
        rightFootX: 12 + step * 6,
        leftFootLift: Math.max(0, -step) * 4,
        rightFootLift: Math.max(0, step) * 4
      };
    }
  },
  // ---- Hip-hop ----
  {
    name: "dougie",
    weight: 0,
    slowOk: true,
    pose: ({ phraseBeat, down, sway }) => {
      // Lean back, roll the shoulders, brush a hand over the head.
      const pose: Pose = {
        ...restPose,
        lean: sway * 0.14,
        pitch: -0.08,
        hipX: -sway * 3,
        hipDrop: 4 + down * 3,
        headTilt: sway * 0.15,
        headNod: down * 0.3,
        rightArm: 2.3 + 0.25 * sway,
        rightElbow: 1.7,
        leftArm: 0.5 + 0.2 * sway,
        leftElbow: 0.6
      };
      return phraseBeat >= 4 ? mirrorPose(pose) : pose;
    }
  },
  {
    name: "whip-nae-nae",
    weight: 0,
    slowOk: false,
    pose: ({ beat, phraseBeat, down }) => {
      if (phraseBeat < 4) {
        // Whip: step out, knee bent, snap the "wheel" on the beat.
        const hit = snap(Math.cos(2 * Math.PI * beat), 3);
        return {
          ...restPose,
          hipDrop: 8 + down * 3,
          lean: -0.1 - 0.05 * hit,
          rightArm: 1.15 - 0.25 * hit,
          rightElbow: 1.3,
          rightSwing: 0.8,
          leftArm: 0.4,
          leftElbow: 0.8,
          rightFootX: 18,
          headNod: down * 0.4,
          headTilt: -0.1
        };
      }
      // Nae nae: one arm up waving, slow sway.
      const slow = Math.sin((Math.PI * beat) / 2);
      return {
        ...restPose,
        hipX: slow * 7,
        lean: -slow * 0.12,
        hipDrop: 3 + down * 3,
        rightArm: 2.7,
        rightElbow: 0.3 * Math.sin(Math.PI * 2 * beat),
        leftArm: 0.4,
        leftElbow: 1.3,
        headTilt: -slow * 0.2
      };
    }
  },
  {
    name: "milly-rock",
    weight: 0,
    slowOk: true,
    pose: ({ beat, down, sway }) => {
      // Arms rolling in circles while stepping side to side.
      const roll = Math.PI * beat;
      return {
        ...restPose,
        yaw: sway * 0.25,
        hipX: sway * 6,
        hipDrop: 3 + down * 4,
        headNod: down * 0.3,
        leftArm: 0.5 + 0.25 * Math.cos(roll),
        rightArm: 0.5 + 0.25 * Math.cos(roll + Math.PI / 2),
        leftElbow: 1.4,
        rightElbow: 1.4,
        leftSwing: 0.7 * Math.sin(roll),
        rightSwing: 0.7 * Math.sin(roll + Math.PI / 2),
        leftFootLift: Math.max(0, -sway) * 5,
        rightFootLift: Math.max(0, sway) * 5
      };
    }
  },
  {
    name: "griddy",
    weight: 1,
    slowOk: false,
    pose: ({ beat, phraseBeat }) => {
      const quick = 0.5 + 0.5 * Math.cos(4 * Math.PI * beat);
      const glasses = Math.floor(phraseBeat) % 4 === 3 ? smoothStep((phraseBeat % 1) / 0.2) : 0;
      // Heel-toe taps on the half beat, arms swinging hard.
      const tap = Math.sin(2 * Math.PI * beat);
      const run: Pose = {
        ...restPose,
        pitch: 0.15,
        hipDrop: 8 + quick * 3,
        headNod: 0.2,
        leftFootZ: tap * 8,
        rightFootZ: -tap * 8,
        leftFootLift: Math.max(0, tap) * 5,
        rightFootLift: Math.max(0, -tap) * 5,
        leftArm: 0.2,
        rightArm: 0.2,
        leftElbow: 0.3,
        rightElbow: 0.3,
        leftSwing: -tap * 0.9,
        rightSwing: tap * 0.9
      };
      // Every fourth beat, hands make glasses around the eyes.
      return blendPoses(run, { ...run, leftArm: 2.0, leftElbow: 2.4, rightArm: 2.0, rightElbow: 2.4, leftSwing: 0.4, rightSwing: 0.4, pitch: 0 }, glasses);
    }
  },
  {
    name: "stanky-leg",
    weight: 0,
    slowOk: true,
    pose: ({ beat, phraseBeat, down }) => {
      // One knee circles while the hips sway.
      const circle = 2 * Math.PI * beat;
      const pose: Pose = {
        ...restPose,
        hipDrop: 6 + down * 2,
        hipX: Math.cos(circle) * 3,
        lean: -Math.cos(circle) * 0.06,
        rightFootX: 12 + Math.cos(circle) * 5,
        rightFootZ: Math.sin(circle) * 6,
        rightFootLift: 3 + Math.sin(circle) * 2,
        leftArm: 0.7,
        leftElbow: 0.5,
        rightArm: 0.9 + 0.2 * Math.cos(circle),
        rightElbow: 0.4,
        headNod: down * 0.3
      };
      return phraseBeat >= 4 ? mirrorPose(pose) : pose;
    }
  },
  {
    name: "breakdance",
    weight: 0,
    slowOk: false,
    pose: ({ phraseBeat: t, sway, down }) => {
      if (t < 3) {
        // Toprock: crossing steps, arms opening and closing.
        const cross = snap(sway, 2);
        return {
          ...restPose,
          hipDrop: 6 + down * 3,
          pitch: 0.1,
          yaw: cross * 0.3,
          leftFootX: cross > 0 ? 6 : -14,
          rightFootX: cross < 0 ? -6 : 14,
          leftFootZ: cross > 0 ? 8 : 0,
          rightFootZ: cross < 0 ? 8 : 0,
          leftArm: 0.9 + 0.5 * cross,
          rightArm: 0.9 - 0.5 * cross,
          leftElbow: 1.2,
          rightElbow: 1.2,
          headNod: down * 0.4
        };
      }
      if (t < 3.6) {
        // Drop: hands to the floor.
        const drop = smoothStep((t - 3) / 0.5);
        return { ...restPose, hipDrop: 30 * drop, pitch: 0.5 * drop, leftArm: 0.3, rightArm: 0.3, leftSwing: 0.9 * drop, rightSwing: 0.9 * drop };
      }
      // Headspin, legs in a V, then roll forward back onto the feet.
      const spin = smoothStep((t - 3.6) / 3.2);
      const invert = smoothStep((t - 3.6) / 0.35);
      const comeUp = smoothStep((t - 6.8) / 0.7);
      const roll = comeUp > 0 ? Math.PI + Math.PI * comeUp : Math.PI * invert;
      return {
        ...restPose,
        bodyRoll: comeUp >= 1 ? 0 : roll,
        yaw: t < 6.8 ? 2 * Math.PI * 4 * spin : 0,
        airY: 7 * invert * (1 - comeUp),
        leftFootX: -22,
        rightFootX: 22,
        leftArm: 1.4,
        rightArm: 1.4,
        leftElbow: 0.6,
        rightElbow: 0.6
      };
    }
  },
  // ---- Electronic ----
  {
    name: "shuffle",
    weight: 0,
    slowOk: false,
    pose: ({ beat, down }) => {
      // Cutting shapes: running-man hops with the toes swivelling, hands slicing across.
      const half = Math.sin(2 * Math.PI * beat);
      const swivel = Math.sin(4 * Math.PI * beat);
      return {
        ...restPose,
        hipDrop: 5 + (0.5 + 0.5 * Math.cos(4 * Math.PI * beat)) * 4,
        leftFootX: -10 + swivel * 5,
        rightFootX: 10 + swivel * 5,
        leftFootLift: Math.max(0, half) * 12,
        rightFootLift: Math.max(0, -half) * 12,
        leftFootZ: Math.max(0, half) * 6,
        rightFootZ: Math.max(0, -half) * 6,
        leftArm: 1.0,
        rightArm: 1.0,
        leftElbow: 1.6 + 0.5 * swivel,
        rightElbow: 1.6 - 0.5 * swivel,
        leftSwing: 0.5,
        rightSwing: 0.5,
        headNod: down * 0.4
      };
    }
  },
  {
    name: "fist-pump",
    weight: 1,
    slowOk: false,
    pose: ({ phraseBeat, down }) => {
      const both = Math.floor(phraseBeat) % 4 === 3;
      return {
        ...restPose,
        hipDrop: down * 7,
        headNod: down * 0.6,
        rightArm: 2.2 + down * 0.6,
        rightElbow: 0.8 * (1 - down),
        leftArm: both ? 2.2 + down * 0.6 : 0.7,
        leftElbow: both ? 0.8 * (1 - down) : -1.2,
        airY: both ? down * 6 : 0
      };
    }
  },
  {
    name: "arm-wave",
    weight: 1,
    slowOk: true,
    pose: ({ beat, down }) => {
      // A popping wave rolls from one hand, through the shoulders, to the other and back.
      const wave = Math.sin((Math.PI * beat) / 2) * 1.3;
      const bump = (at: number) => Math.exp(-(((wave - at) / 0.35) ** 2));
      return {
        ...restPose,
        hipDrop: down * 2,
        leftArm: 1.5 + 0.45 * bump(-0.6),
        leftElbow: 0.8 * bump(-1.1) - 0.3 * bump(-0.6),
        rightArm: 1.5 + 0.45 * bump(0.6),
        rightElbow: 0.8 * bump(1.1) - 0.3 * bump(0.6),
        lean: 0.12 * (bump(0.2) - bump(-0.2)),
        headTilt: 0.2 * (bump(0.1) - bump(-0.1))
      };
    }
  },
  {
    name: "dj-scratch",
    weight: 0,
    slowOk: false,
    needsHeadphones: true,
    pose: ({ beat, phraseBeat, down }) => {
      const pump = Math.floor(phraseBeat) % 4 === 3;
      return {
        ...restPose,
        rightHandOnCup: 1,
        hipDrop: down * 6,
        headNod: down * 0.9,
        headTilt: 0.15,
        leftArm: pump ? 2.3 + down * 0.5 : 0.9,
        leftElbow: pump ? 0.5 : 1.5,
        leftSwing: pump ? 0 : 0.6,
        leftForeSwing: pump ? 0 : 0.4 * Math.sin(6 * Math.PI * beat)
      };
    }
  },
  // ---- Pop, party and dad dances ----
  {
    name: "sprinkler",
    weight: 1,
    slowOk: true,
    pose: ({ phraseBeat, down }) => {
      // Tick, tick, tick across, then sweep back.
      const ticks = phraseBeat < 6 ? Math.floor(phraseBeat * 2) / 12 : 1 - smoothStep((phraseBeat - 6) / 1.5);
      return {
        ...restPose,
        yaw: -0.6 + 1.2 * ticks,
        hipDrop: 3 + down * 2,
        leftArm: 2.4,
        leftElbow: 2.0,
        leftSwing: -0.4,
        rightArm: 1.5,
        rightElbow: 0,
        rightSwing: 0.6,
        rightFootLift: phraseBeat < 6 ? Math.max(0, Math.sin(4 * Math.PI * phraseBeat)) * 3 : 0
      };
    }
  },
  {
    name: "lawnmower",
    weight: 0,
    slowOk: true,
    pose: ({ phraseBeat }) => {
      // Bend over, yank the cord on each beat.
      const pull = smoothStep((phraseBeat % 1) / 0.25) * (1 - smoothStep(((phraseBeat % 1) - 0.4) / 0.6));
      return {
        ...restPose,
        yaw: 0.6,
        pitch: 0.4 - 0.15 * pull,
        hipDrop: 8,
        leftArm: 0.5,
        leftSwing: 0.7,
        rightArm: lerp(0.3, 2.2, pull),
        rightElbow: lerp(0.4, 0.2, pull),
        rightSwing: lerp(0.8, -0.4, pull),
        rightFootZ: -8,
        leftFootZ: 6
      };
    }
  },
  {
    name: "vogue",
    weight: 0,
    slowOk: true,
    pose: ({ beat, phraseBeat }) => {
      // Strike a pose on every beat.
      const frames: Pose[] = [
        { ...restPose, leftArm: 2.2, leftElbow: 2.6, rightArm: 2.8, rightElbow: 0.3, headTilt: 0.3, hipX: 5 },
        { ...restPose, leftArm: 2.0, leftElbow: 2.6, rightArm: 2.0, rightElbow: 2.6, headTilt: -0.2, yaw: 0.3 },
        { ...restPose, leftArm: 1.57, leftElbow: 1.57, rightArm: 0.4, rightElbow: 1.57, headTilt: 0.25, hipX: -5 },
        { ...restPose, rightArm: 3.0, rightElbow: 0.5, leftArm: 0.7, leftElbow: -1.2, headTilt: -0.3, yaw: -0.3 }
      ];
      const { previous, current, amount } = stepThrough(frames, phraseBeat, 0.2);
      return { ...blendPoses(previous, current, amount), hipDrop: 2 + (0.5 + 0.5 * Math.cos(2 * Math.PI * beat)) * 2 };
    }
  },
  {
    name: "single-ladies",
    weight: 0,
    slowOk: true,
    pose: ({ beat, phraseBeat, sway, down }) => {
      const pop = snap(sway, 3);
      const flip = Math.floor(phraseBeat) % 4 === 3 ? Math.sin(Math.PI * (phraseBeat % 1)) : 0;
      return {
        ...restPose,
        hipX: pop * 7,
        lean: -pop * 0.1,
        hipDrop: 3 + down * 3,
        leftArm: 0.7,
        leftElbow: -1.2,
        rightArm: 2.7 - 1.4 * flip,
        rightElbow: 0.3,
        rightForeSwing: 0.5 * Math.sin(4 * Math.PI * beat),
        headTilt: pop * 0.15,
        rightFootLift: Math.max(0, -pop) * 4
      };
    }
  },
  {
    name: "hand-heart",
    weight: 0,
    slowOk: true,
    pose: ({ beat, phraseBeat, sway, down }) => {
      const part = Math.floor(phraseBeat / 2);
      const base: Pose = { ...restPose, hipDrop: 2 + down * 3, headNod: down * 0.2 };
      if (part === 0) return { ...base, rightArm: 2.2, rightElbow: 2.3, rightSwing: 0.3, headTilt: 0.25, hipX: 3 };
      if (part === 1) return { ...base, leftArm: 2.8, leftElbow: 1.6, rightArm: 2.8, rightElbow: 1.6, headTilt: -0.1 };
      if (part === 2) {
        const point = snap(sway, 4);
        return { ...base, rightArm: 1.6 + 0.4 * point, rightElbow: 0, leftArm: 1.6 - 0.4 * point, leftElbow: 0, yaw: point * 0.25, headTilt: point * 0.2 };
      }
      return { ...base, leftArm: 2.0, leftElbow: 2.6, rightArm: 2.0, rightElbow: 2.6, hipX: Math.sin(Math.PI * beat) * 5, headTilt: 0.2 };
    }
  },
  {
    name: "twist",
    weight: 0,
    slowOk: false,
    pose: ({ beat, phraseBeat }) => {
      // Twisting down low and back up over the phrase.
      const twist = Math.sin(2 * Math.PI * beat);
      return {
        ...restPose,
        yaw: twist * 0.5,
        hipDrop: 6 + 12 * (0.5 - 0.5 * Math.cos((Math.PI * phraseBeat) / 4)),
        leftArm: 0.9 - 0.4 * twist,
        rightArm: 0.9 + 0.4 * twist,
        leftElbow: 1.4,
        rightElbow: 1.4,
        rightFootLift: phraseBeat > 4 ? Math.max(0, twist) * 4 : 0
      };
    }
  },
  {
    name: "egyptian",
    weight: 0,
    slowOk: true,
    pose: ({ beat, phraseBeat }) => {
      // Walk like an Egyptian: flat angular arms, head sliding on the beat.
      const step = Math.sin(Math.PI * beat);
      const pose: Pose = {
        ...restPose,
        yaw: 0.9,
        leftArm: 1.57,
        leftElbow: 1.57,
        rightArm: 1.57,
        rightElbow: -1.57,
        headTilt: snap(Math.cos(Math.PI * beat), 3) * 0.2,
        leftFootZ: step * 6,
        rightFootZ: -step * 6,
        leftFootLift: Math.max(0, step) * 3,
        rightFootLift: Math.max(0, -step) * 3
      };
      return phraseBeat >= 4 ? mirrorPose(pose) : pose;
    }
  },
  {
    name: "chicken-dance",
    weight: 0,
    slowOk: true,
    pose: ({ beat, phraseBeat, down }) => {
      const part = Math.floor(phraseBeat / 2);
      if (part === 0) {
        // Beaks.
        return { ...restPose, leftArm: 1.2, rightArm: 1.2, leftElbow: 1.5, rightElbow: 1.5, leftSwing: 0.9, rightSwing: 0.9, leftForeSwing: 0.3 * Math.sin(8 * Math.PI * beat), rightForeSwing: 0.3 * Math.sin(8 * Math.PI * beat) };
      }
      if (part === 1) {
        // Wings.
        const flap = 0.5 + 0.5 * Math.sin(8 * Math.PI * beat);
        return { ...restPose, leftArm: 0.4 + flap * 0.8, rightArm: 0.4 + flap * 0.8, leftElbow: 2.6, rightElbow: 2.6 };
      }
      if (part === 2) {
        // Tail feathers.
        return { ...restPose, hipDrop: 14, pitch: 0.2, hipX: Math.sin(8 * Math.PI * beat) * 5, leftArm: 0.6, rightArm: 0.6, leftElbow: 2.4, rightElbow: 2.4 };
      }
      // Four claps.
      const clap = 0.5 + 0.5 * Math.cos(4 * Math.PI * beat);
      return { ...restPose, hipDrop: down * 3, leftArm: 0.95 - clap * 0.35, rightArm: 0.95 - clap * 0.35, leftElbow: 1.25 + clap * 0.55, rightElbow: 1.25 + clap * 0.55 };
    }
  },
  {
    name: "criminal-lean",
    weight: 0,
    slowOk: true,
    pose: ({ phraseBeat }) => {
      // The anti-gravity lean: whole body tipping forward from the ankles.
      const lean = smoothStep((phraseBeat - 1.5) / 1) * (1 - smoothStep((phraseBeat - 5) / 0.8));
      const hat = smoothStep((phraseBeat - 6) / 0.4);
      return {
        ...restPose,
        yaw: 1.2,
        tilt: 0.55 * lean,
        leftFootX: -5,
        rightFootX: 5,
        leftArm: 0.15,
        rightArm: lerp(0.15, 2.6, hat),
        rightElbow: lerp(0.1, 1.7, hat),
        headNod: 0.2 + 0.2 * lean,
        rightFootLift: hat * 4
      };
    }
  },
  // ---- Rock, punk, ska ----
  {
    name: "pogo",
    weight: 0,
    slowOk: false,
    pose: ({ beat, phraseBeat }) => {
      const hop = Math.sin(Math.PI * (beat % 1));
      const flail = Math.floor(phraseBeat / 2) % 2 === 1;
      return {
        ...restPose,
        airY: hop * 16,
        hipDrop: (1 - hop) * 5,
        leftFootX: -6,
        rightFootX: 6,
        leftFootLift: hop * 3,
        rightFootLift: hop * 3,
        leftArm: flail ? 2.4 + Math.sin(3 * Math.PI * beat) * 0.5 : 0.15,
        rightArm: flail ? 2.2 - Math.sin(3 * Math.PI * beat) * 0.5 : 0.15,
        headNod: 0.6 * hop
      };
    }
  },
  {
    name: "skank",
    weight: 0,
    slowOk: false,
    pose: ({ beat, down }) => {
      // Running on the spot, fists punching alternately down and forward.
      const step = Math.sin(Math.PI * beat);
      return {
        ...restPose,
        pitch: 0.15,
        hipDrop: 5 + down * 3,
        leftFootLift: Math.max(0, step) * 12,
        rightFootLift: Math.max(0, -step) * 12,
        leftFootZ: Math.max(0, step) * 6,
        rightFootZ: Math.max(0, -step) * 6,
        leftArm: 0.4,
        rightArm: 0.4,
        leftElbow: 1.6,
        rightElbow: 1.6,
        leftSwing: -step * 0.7,
        rightSwing: step * 0.7,
        headNod: down * 0.4
      };
    }
  },
  {
    name: "air-drums",
    weight: 0,
    slowOk: true,
    pose: ({ beat, phraseBeat, down }) => {
      const hit = Math.sin(4 * Math.PI * beat);
      const crash = Math.floor(phraseBeat) % 4 === 3 ? Math.sin(Math.PI * (phraseBeat % 1)) : 0;
      return {
        ...restPose,
        hipDrop: 8,
        pitch: 0.12,
        headNod: down * 0.8,
        leftArm: 0.9,
        leftElbow: 1.4 + hit * 0.5,
        leftSwing: 0.4,
        rightArm: 0.9 + crash * 1.3,
        rightElbow: 1.4 - hit * 0.5 - crash * 1.2,
        rightSwing: 0.4,
        rightFootLift: Math.max(0, Math.cos(2 * Math.PI * beat)) * 3
      };
    }
  },
  // ---- R&B, country ----
  {
    name: "two-step",
    weight: 1,
    slowOk: true,
    pose: ({ beat, down, sway }) => {
      // Side step, close, snapping fingers, shoulders riding the groove.
      const step = snap(sway, 2);
      const snapFingers = 0.5 + 0.5 * Math.cos(2 * Math.PI * beat);
      return {
        ...restPose,
        hipX: step * 6,
        lean: step * 0.05,
        hipDrop: 3 + down * 4,
        headNod: down * 0.4,
        headTilt: step * 0.1,
        leftArm: 0.6,
        rightArm: 0.6,
        leftElbow: 1.6 + snapFingers * 0.25,
        rightElbow: 1.6 + snapFingers * 0.25,
        leftFootX: -12 + step * 5,
        rightFootX: 12 + step * 5,
        leftFootLift: Math.max(0, -step) * 4,
        rightFootLift: Math.max(0, step) * 4
      };
    }
  },
  // ---- Around the world ----
  {
    name: "riverdance",
    weight: 0,
    slowOk: false,
    pose: ({ beat }) => {
      // Arms rigid by the sides, legs flying.
      const kick = Math.sin(2 * Math.PI * beat);
      return {
        ...restPose,
        leftArm: 0.04,
        rightArm: 0.04,
        leftElbow: 0,
        rightElbow: 0,
        airY: Math.max(0, Math.sin(4 * Math.PI * beat)) * 4,
        leftFootX: -5,
        rightFootX: 5,
        leftFootZ: Math.max(0, kick) * 14,
        rightFootZ: Math.max(0, -kick) * 14,
        leftFootLift: Math.max(0, kick) * 18,
        rightFootLift: Math.max(0, -kick) * 18
      };
    }
  },
  {
    name: "kazachok",
    weight: 0,
    slowOk: false,
    pose: ({ beat }) => {
      // Deep squat, arms folded, kicking each leg out in turn.
      const kick = Math.sin(Math.PI * beat);
      return {
        ...restPose,
        hipDrop: 26,
        pitch: -0.05,
        airY: Math.abs(Math.sin(2 * Math.PI * beat)) * 3,
        leftArm: 1.3,
        rightArm: 1.3,
        leftElbow: 2.4,
        rightElbow: 2.4,
        leftSwing: 0.5,
        rightSwing: 0.5,
        leftFootZ: Math.max(0, kick) * 24,
        rightFootZ: Math.max(0, -kick) * 24,
        leftFootLift: Math.max(0, kick) * 12,
        rightFootLift: Math.max(0, -kick) * 12
      };
    }
  },
  {
    name: "bhangra",
    weight: 0,
    slowOk: false,
    pose: ({ beat, phraseBeat, down, sway }) => {
      // Arms up screwing in light bulbs, shoulders bouncing, hopping on one leg.
      const bulb = Math.sin(4 * Math.PI * beat);
      const hopLeg = Math.floor(phraseBeat / 4) % 2 === 0;
      const hop = Math.max(0, Math.sin(2 * Math.PI * beat));
      const pose: Pose = {
        ...restPose,
        hipDrop: down * 5,
        lean: sway * 0.06,
        headTilt: sway * 0.2,
        leftArm: 2.6,
        rightArm: 2.6,
        leftElbow: 0.4 + 0.3 * bulb,
        rightElbow: 0.4 - 0.3 * bulb,
        airY: hop * 4,
        leftFootLift: 14,
        leftFootZ: 6,
        rightFootLift: hop * 2
      };
      return hopLeg ? pose : mirrorPose(pose);
    }
  },
  {
    name: "salsa",
    weight: 0,
    slowOk: true,
    pose: ({ phraseBeat, down }) => {
      // Basic step forward and back (1-2-3, 5-6-7), arms in frame, a spin near the end.
      const bar = phraseBeat % 4;
      const forward = bar < 1 ? smoothStep(bar) : bar < 2 ? 1 - smoothStep(bar - 1) : 0;
      const back = phraseBeat >= 4 && bar < 2 ? (bar < 1 ? smoothStep(bar) : 1 - smoothStep(bar - 1)) : 0;
      const spin = smoothStep((phraseBeat - 6) / 1.2);
      return {
        ...restPose,
        yaw: spin > 0 && spin < 1 ? 2 * Math.PI * spin : 0,
        hipX: (forward - back) * 4,
        lean: (forward - back) * 0.06,
        hipDrop: 3 + down * 2,
        leftFootZ: phraseBeat < 4 ? forward * 10 : 0,
        rightFootZ: phraseBeat >= 4 ? -back * 10 : 0,
        leftArm: 1.3,
        leftElbow: 1.6,
        rightArm: 0.9,
        rightElbow: 1.7,
        headTilt: 0.1
      };
    }
  },
  {
    name: "bachata",
    weight: 0,
    slowOk: true,
    pose: ({ phraseBeat, down }) => {
      // Side, side, side, tap with a hip pop, then back the other way.
      const toRight = phraseBeat < 4;
      const step = Math.min(3, Math.floor(phraseBeat % 4));
      const within = smoothStep((phraseBeat % 1) / 0.5);
      const along = toRight ? Math.min(3, step + (step < 3 ? within : 0)) : 3 - Math.min(3, step + (step < 3 ? within : 0));
      const tap = Math.floor(phraseBeat % 4) === 3 ? Math.sin(Math.PI * (phraseBeat % 1)) : 0;
      return {
        ...restPose,
        shiftX: along * 6,
        hipX: (toRight ? 1 : -1) * tap * 5,
        hipDrop: 3 + down * 2,
        leftArm: 0.8,
        rightArm: 0.8,
        leftElbow: 1.6,
        rightElbow: 1.6,
        leftSwing: 0.4,
        rightSwing: 0.4,
        rightFootLift: toRight ? tap * 4 : 0,
        leftFootLift: toRight ? 0 : tap * 4,
        headTilt: (toRight ? 1 : -1) * 0.1
      };
    }
  },
  {
    name: "samba",
    weight: 0,
    slowOk: false,
    pose: ({ beat, down }) => {
      // Samba no pé: quick little steps, hips bouncing, arms rolling at the waist.
      const quick = Math.sin(4 * Math.PI * beat);
      return {
        ...restPose,
        pitch: -0.06,
        hipDrop: 4 + down * 3,
        hipX: Math.sin(2 * Math.PI * beat) * 3,
        leftFootLift: Math.max(0, quick) * 5,
        rightFootLift: Math.max(0, -quick) * 5,
        leftFootZ: Math.max(0, quick) * 5,
        rightFootZ: Math.max(0, -quick) * 5,
        leftArm: 1.2 + 0.3 * Math.sin(2 * Math.PI * beat),
        rightArm: 1.2 - 0.3 * Math.sin(2 * Math.PI * beat),
        leftElbow: 0.8,
        rightElbow: 0.8,
        headTilt: Math.sin(Math.PI * beat) * 0.12
      };
    }
  },
  {
    name: "azonto",
    weight: 0,
    slowOk: true,
    pose: ({ beat, down }) => {
      // Afrobeats: hands miming in front, shoulders shimmying, knees riding the groove.
      const mime = Math.sin(2 * Math.PI * beat);
      return {
        ...restPose,
        hipDrop: 6 + down * 4,
        hipX: Math.sin(4 * Math.PI * beat) * 2,
        lean: Math.sin(4 * Math.PI * beat) * 0.05,
        headNod: down * 0.3,
        leftArm: 0.8,
        rightArm: 0.8,
        leftElbow: 1.5,
        rightElbow: 1.5,
        leftSwing: 0.5,
        rightSwing: 0.5,
        leftForeSwing: 0.6 * mime,
        rightForeSwing: -0.6 * mime,
        leftFootLift: Math.max(0, Math.sin(Math.PI * beat)) * 3,
        rightFootLift: Math.max(0, -Math.sin(Math.PI * beat)) * 3
      };
    }
  },
  // ---- Random activities (any genre). `room` says which side has space, so the hoop and the
  // throw always go towards the open side of the window. ----
  {
    name: "shadow-boxing",
    weight: 1,
    slowOk: true,
    pose: ({ beat, phraseBeat, room }) => {
      // Side-on stance, up on the toes, hands aimed at real points in front of him so the guard
      // sits at the chin and every punch extends forwards.
      const bounce = Math.abs(Math.sin(2 * Math.PI * beat));
      const shuffle = Math.sin((Math.PI * beat) / 2) * 5;
      const step = Math.floor(phraseBeat);
      const within = phraseBeat - step;
      // Snap out fast, come back a little slower.
      const strike = smoothStep(within / 0.14) * (1 - smoothStep((within - 0.24) / 0.36));
      const combo = ["jab", "jab", "cross", "bob", "hook", "uppercut", "cross", "step"][step % 8];
      const leadGuard = vec(-4, 99, 13);
      const rearGuard = vec(5, 97, 9);
      let lead = leadGuard;
      let rear = rearGuard;
      let yaw = 1.0;
      let hipDrop = 7;
      let lean = 0;
      let pitch = 0.08;
      let extraAir = 0;
      let slide = 0;
      if (combo === "jab") lead = mixVec(leadGuard, vec(-2, 96, 35), strike);
      if (combo === "cross") {
        rear = mixVec(rearGuard, vec(1, 96, 36), strike);
        yaw = lerp(1.0, 0.55, strike);
      }
      if (combo === "hook") {
        rear = mixVec(rearGuard, vec(-6, 97, 24), strike);
        yaw = lerp(1.0, 0.35, strike);
      }
      if (combo === "uppercut") {
        const load = Math.sin(Math.PI * clamp01(within / 0.3));
        rear = mixVec(mixVec(rearGuard, vec(5, 80, 14), load), vec(2, 108, 20), strike);
        hipDrop = 7 + 6 * load;
      }
      if (combo === "bob") {
        const dip = Math.sin(Math.PI * within);
        hipDrop = 7 + 13 * dip;
        lean = 0.25 * Math.sin(2 * Math.PI * within);
        pitch = 0.08 + 0.2 * dip;
      }
      if (combo === "step") {
        slide = -8 * Math.sin(Math.PI * within);
        extraAir = Math.sin(Math.PI * within) * 5;
      }
      const pose: Pose = {
        ...restPose,
        yaw,
        hipDrop,
        lean,
        pitch,
        airY: bounce * 3 + extraAir,
        shiftX: shuffle + slide,
        leftFootX: -7,
        rightFootX: 9,
        leftFootZ: 7,
        rightFootZ: -6,
        leftFootLift: bounce * 2,
        rightFootLift: (1 - bounce) * 2 + (combo === "cross" ? strike * 3 : 0),
        leftGripX: lead.x,
        leftGripY: lead.y,
        leftGripZ: lead.z,
        leftGrip: 1,
        rightGripX: rear.x,
        rightGripY: rear.y,
        rightGripZ: rear.z,
        rightGrip: 1,
        headNod: 0.3
      };
      return room === 1 ? pose : mirrorPose(pose);
    }
  },
  {
    name: "basketball",
    weight: 1,
    slowOk: true,
    pose: ({ beat, phraseBeat: t, room }) => {
      const hoopX = 85;
      const hoopY = 112;
      const base: Pose = { ...restPose, ballShow: 1, ballKind: 1, hoopShow: 1, hoopX, hoopY };
      let pose: Pose;
      if (t < 3) {
        // Crossover dribble: low stance, ball bouncing from hand to hand.
        const side = -Math.cos(Math.PI * beat);
        const height = 3 + 33 * Math.abs(Math.cos(2 * Math.PI * beat));
        const inHand = smoothStep((height - 24) / 10);
        pose = {
          ...base,
          yaw: 0.3,
          hipDrop: 11,
          pitch: 0.18,
          headNod: 0.2,
          headYaw: 0.4,
          ballX: side * 8,
          ballY: height,
          ballZ: 9,
          ballSpin: beat * 6,
          leftOnBall: side < 0 ? inHand : 0,
          rightOnBall: side > 0 ? inHand : 0,
          leftArm: 0.5,
          rightArm: 0.5,
          leftElbow: 0.7,
          rightElbow: 0.7,
          leftSwing: 0.6,
          rightSwing: 0.6,
          leftFootX: -15,
          rightFootX: 15
        };
      } else if (t < 3.9) {
        // Step back, square up to the hoop, rise into the shot.
        const back = smoothStep((t - 3) / 0.45);
        const rise = smoothStep((t - 3.45) / 0.45);
        const ballAt = { x: lerp(2, 0, rise), y: lerp(70, 128, rise), z: lerp(8, 3, rise) };
        pose = {
          ...base,
          yaw: lerp(0.3, Math.PI / 2, back),
          shiftX: -12 * back - 6 * rise,
          airY: Math.sin(Math.PI * back) * 6 * (1 - rise) + 20 * rise,
          hipDrop: 10 * (1 - rise),
          pitch: -0.12 * rise,
          headYaw: 0,
          headNod: -0.15 * rise,
          ballFrame: 0,
          ballX: ballAt.x,
          ballY: ballAt.y,
          ballZ: ballAt.z,
          leftOnBall: 1,
          rightOnBall: 1,
          leftFootX: lerp(-15, -5, back),
          rightFootX: lerp(15, 5, back),
          leftFootLift: 4 * rise,
          rightFootLift: 4 * rise
        };
      } else {
        // Release on the way up, fade away, hold the follow-through; then three goggles.
        const flight = clamp01((t - 3.9) / 1.0);
        const releaseX = -18 + 4;
        const ballX = lerp(releaseX, hoopX, flight);
        const ballY = flight < 1 ? lerp(132, hoopY + 2, flight) + 4 * 38 * flight * (1 - flight) : hoopY + 2;
        const drop = clamp01((t - 4.9) / 0.25);
        const roll = clamp01((t - 5.15) / 1.4);
        const land = smoothStep((t - 4.15) / 0.35);
        const goggles = smoothStep((t - 5.3) / 0.3);
        const ballAfter = roll > 0
          ? { x: hoopX + 22 * roll, y: 4 + Math.abs(Math.cos(roll * 3 * Math.PI)) * 30 * (1 - roll) }
          : { x: hoopX, y: hoopY + 2 - 28 * drop };
        pose = {
          ...base,
          yaw: Math.PI / 2 * (1 - goggles) + 0.2 * goggles,
          shiftX: -18 * (1 - smoothStep((t - 5.4) / 1.5)),
          airY: 20 * (1 - land),
          pitch: -0.15 * (1 - land),
          hipDrop: Math.sin(Math.PI * land) * 8,
          ballFrame: 1,
          ballX: flight < 1 ? ballX : ballAfter.x,
          ballY: flight < 1 ? ballY : ballAfter.y,
          ballZ: 0,
          ballSpin: -t * 9,
          ballShow: roll < 0.95 ? 1 : 0,
          hoopSwish: t > 4.9 ? Math.max(0, 1 - (t - 4.9) / 0.8) : 0,
          // Gooseneck follow-through reaching at the rim, then the three-goggles celebration.
          rightArm: lerp(2.9, 2.0, goggles),
          rightElbow: lerp(0.2, 2.5, goggles),
          rightSwing: lerp(-0.9, 0, goggles),
          rightForeSwing: lerp(1.3, 0, goggles),
          leftArm: lerp(2.5, 0.7, goggles),
          leftElbow: lerp(0.3, -1.2, goggles),
          leftSwing: lerp(-0.3, 0, goggles),
          headTilt: 0.15 * goggles,
          hoopShow: t < 7.2 ? 1 : 0
        };
      }
      return room === 1 ? pose : mirrorPose(pose);
    }
  },
  {
    name: "football",
    weight: 1,
    slowOk: true,
    pose: ({ phraseBeat: t, sway, room }) => {
      const base: Pose = { ...restPose, ballShow: 1, ballKind: 2, yaw: Math.PI / 2 * smoothStep(t / 0.8) };
      let pose: Pose;
      if (t < 2.2) {
        // Three-step drop, ball held high at the chest.
        const drop = smoothStep((t - 0.8) / 1.4);
        const step = Math.max(0, Math.sin(Math.PI * clamp01((t - 0.8) / 1.4) * 3));
        pose = {
          ...base,
          shiftX: -15 * drop,
          hipDrop: 5,
          leftFootZ: -step * 6,
          leftFootLift: step * 5,
          ballX: 0,
          ballY: 92,
          ballZ: 9,
          rightOnBall: 1,
          leftOnBall: 0.8,
          headYaw: 0
        };
      } else if (t < 3.0) {
        // Plant and cock the ball back behind the ear, front arm pointing at the target.
        const cock = smoothStep((t - 2.2) / 0.5);
        const whip = smoothStep((t - 2.75) / 0.25);
        pose = {
          ...base,
          shiftX: -15,
          hipDrop: 6,
          pitch: -0.08 * cock + 0.12 * whip,
          ballX: 5,
          ballY: lerp(92, 112, cock) - whip * 4,
          ballZ: lerp(9, -14, cock) + whip * 24,
          rightOnBall: 1,
          leftOnBall: 0.8 * (1 - cock),
          leftArm: lerp(0.6, 1.5, cock),
          leftElbow: 0.1,
          leftSwing: lerp(0.3, 0.9, cock),
          leftFootZ: 10 * whip,
          leftFootLift: 6 * Math.sin(Math.PI * whip)
        };
      } else {
        // Release: the ball spirals off towards the open side; follow through, watch it, touchdown.
        const flight = clamp01((t - 3.0) / 1.6);
        const follow = smoothStep((t - 3.0) / 0.3);
        const watch = smoothStep((t - 3.4) / 0.5) * (1 - smoothStep((t - 4.8) / 0.4));
        const touchdown = smoothStep((t - 5.1) / 0.4);
        const hop = touchdown > 0 ? Math.max(0, Math.sin(2 * Math.PI * (t - 5.1))) : 0;
        pose = {
          ...base,
          yaw: Math.PI / 2 * (1 - touchdown),
          shiftX: -15 + 6 * follow,
          pitch: 0.15 * follow * (1 - watch) * (1 - touchdown),
          ballFrame: 1,
          ballX: -15 + 6 + 260 * flight,
          ballY: 112 + 95 * 4 * flight * (1 - flight) - 30 * flight,
          ballZ: 0,
          ballSpin: Math.atan2(95 * 4 * (1 - 2 * flight) - 30, 260),
          ballShow: flight < 1 ? 1 : 0,
          rightArm: lerp(0.4, 2.95, touchdown),
          rightElbow: 0.1,
          rightSwing: 0.9 * follow * (1 - touchdown),
          leftArm: touchdown > 0 ? lerp(2.1, 2.95, touchdown) : lerp(1.5, 2.1, watch),
          leftElbow: touchdown > 0 ? lerp(2.6, 0.1, touchdown) : lerp(0.1, 2.6, watch),
          leftFootZ: 10 * (1 - touchdown),
          airY: hop * 10,
          headNod: -0.2 * watch,
          hipDrop: 3 + sway * 0
        };
      }
      return room === 1 ? pose : mirrorPose(pose);
    }
  },
  {
    name: "keepy-uppy",
    weight: 1,
    slowOk: true,
    pose: ({ phraseBeat: t, down }) => {
      // Juggling a football (soccer): foot, foot, foot, knee, foot, foot, header, catch.
      const touches: Array<{ part: "right" | "left" | "knee" | "head"; height: number }> = [
        { part: "right", height: 8 }, { part: "left", height: 8 }, { part: "right", height: 8 },
        { part: "knee", height: 44 }, { part: "right", height: 8 }, { part: "left", height: 8 },
        { part: "head", height: 128 }, { part: "right", height: 60 }
      ];
      const index = Math.min(7, Math.floor(t));
      const u = t - Math.floor(t);
      const from = touches[index];
      const to = touches[Math.min(7, index + 1)];
      const caught = t >= 7;
      const ballY = caught ? 60 : lerp(from.height, to.height, u) + 4 * 34 * u * (1 - u);
      const kick = Math.max(0, 1 - Math.abs(u - 1) / 0.25, 1 - u / 0.2);
      const part = u > 0.6 ? to.part : from.part;
      const near = u > 0.6 ? smoothStep((u - 0.6) / 0.4) : 1 - smoothStep(u / 0.3);
      return {
        ...restPose,
        ballShow: 1,
        ballKind: 3,
        ballX: part === "left" ? -4 : part === "right" ? 4 : 0,
        ballY,
        ballZ: 10,
        ballSpin: t * 5,
        hipDrop: 3 + down * 2,
        headNod: caught ? 0.2 : 0.55 - (part === "head" ? 0.9 * near : 0),
        airY: part === "head" ? 4 * near : 0,
        rightFootLift: part === "right" ? 8 * near * kick : 0,
        rightFootZ: part === "right" ? 8 * near : 0,
        leftFootLift: part === "left" ? 8 * near * kick : part === "knee" ? 30 * near : 0,
        leftFootZ: part === "left" ? 8 * near : part === "knee" ? 10 * near : 0,
        leftArm: 0.7,
        rightArm: 0.7,
        leftElbow: 0.5,
        rightElbow: 0.5,
        leftOnBall: caught ? 1 : 0,
        rightOnBall: caught ? 1 : 0
      };
    }
  },
  {
    name: "banana-slip",
    weight: 1,
    slowOk: true,
    pose: ({ beat, phraseBeat: t, down, room }) => {
      // A peel lies on the floor. He strolls over, steps on it, feet fly out, lands flat on his
      // back seeing stars, gets up rubbing his head, glares at it, and walks back.
      const peelAt = 26;
      const walkOut = smoothStep((t - 1.2) / 1.4);
      const yaw = (Math.PI / 2) * smoothStep((t - 0.9) / 0.4) * (1 - smoothStep((t - 7.0) / 0.5));
      const stepping = t > 1.2 && t < 2.6 ? Math.sin(Math.PI * 2 * beat) : 0;
      const base: Pose = {
        ...restPose,
        ballShow: t < 7.4 ? 1 : 0,
        ballKind: 4,
        ballFrame: 1,
        ballX: peelAt,
        ballY: 0.5,
        ballZ: 4,
        yaw,
        shiftX: (peelAt - 4) * walkOut,
        hipDrop: down * 2,
        leftFootZ: stepping * 7,
        rightFootZ: -stepping * 7,
        leftFootLift: Math.max(0, stepping) * 5,
        rightFootLift: Math.max(0, -stepping) * 5,
        leftSwing: -stepping * 0.4,
        rightSwing: stepping * 0.4,
        headNod: 0.15
      };
      let pose = base;
      if (t >= 2.6 && t < 3.1) {
        // Whoops: feet shoot forward, arms fly up, over he goes.
        const slip = smoothStep((t - 2.6) / 0.5);
        pose = {
          ...base,
          tilt: -1.45 * slip,
          airY: Math.sin(Math.PI * slip) * 8,
          leftFootZ: 22 * slip,
          rightFootZ: 18 * slip,
          leftFootLift: 22 * Math.sin(Math.PI * slip),
          rightFootLift: 16 * Math.sin(Math.PI * slip),
          leftArm: 2.6 * slip,
          rightArm: 2.4 * slip,
          leftSwing: -0.8 * slip,
          rightSwing: -0.5 * slip,
          headNod: -0.5 * slip,
          ballX: peelAt - 30 * slip,
          ballSpin: slip * 6
        };
      } else if (t >= 3.1 && t < 5.4) {
        // Flat on his back, seeing stars, then up via a crouch with a hand on his head.
        const getUp = smoothStep((t - 4.2) / 1.1);
        const rub = smoothStep((t - 4.4) / 0.3);
        pose = {
          ...base,
          tilt: -1.45 * (1 - getUp),
          hipDrop: 22 * Math.sin(Math.PI * getUp),
          leftFootZ: 10 * (1 - getUp),
          rightFootZ: 6 * (1 - getUp),
          leftFootLift: 6 * (1 - getUp),
          rightFootLift: 10 * (1 - getUp),
          leftArm: lerp(1.2, 0.3, getUp),
          rightArm: rub > 0 ? 2.4 : 1.4,
          rightElbow: rub > 0 ? 1.9 : 0.2,
          headNod: lerp(0.2, 0.4, getUp),
          headTilt: Math.sin(t * 7) * 0.15 * (1 - getUp),
          dizzy: 1 - smoothStep((t - 4.9) / 0.5),
          dizzySpin: t * 4,
          ballX: peelAt - 30
        };
      } else if (t >= 5.4) {
        // Glare at the peel and shake a fist, then walk back.
        const glare = smoothStep((t - 5.4) / 0.3) * (1 - smoothStep((t - 6.4) / 0.3));
        const back = smoothStep((t - 6.3) / 1.2);
        const walking = t > 6.3 && t < 7.5 ? Math.sin(Math.PI * 2 * beat) : 0;
        pose = {
          ...base,
          shiftX: (peelAt - 4) * (1 - back),
          headYaw: -1.0 * glare,
          headNod: 0.4 * glare,
          rightArm: lerp(0.25, 2.1, glare),
          rightElbow: lerp(0.3, 1.2 + 0.4 * Math.sin(t * 20), glare),
          leftFootZ: walking * 7,
          rightFootZ: -walking * 7,
          leftFootLift: Math.max(0, walking) * 5,
          rightFootLift: Math.max(0, -walking) * 5,
          ballX: peelAt - 30
        };
      }
      return room === 1 ? pose : mirrorPose(pose);
    }
  },
  {
    name: "jump-rope",
    weight: 1,
    slowOk: true,
    pose: ({ beat, phraseBeat }) => {
      // The rope slaps the floor on the beat; quick small bounces on the balls of the feet,
      // hands at the hips turning it with little wrist circles. Double-unders mid-phrase.
      const doubles = phraseBeat >= 4 && phraseBeat < 6;
      const turns = doubles ? beat * 2 + 0.5 : beat + 0.5;
      const angle = 2 * Math.PI * turns;
      const hop = Math.max(0, Math.cos(2 * Math.PI * beat)) ** 1.5;
      const land = Math.max(0, -Math.cos(2 * Math.PI * beat));
      const wrist = (side: -1 | 1) => vec(side * 18, 54 + 2.5 * Math.cos(angle), 7 + 2.5 * Math.sin(angle));
      const left = wrist(-1);
      const right = wrist(1);
      return {
        ...restPose,
        ropeShow: 1,
        ropePhase: turns,
        yaw: 0.4,
        airY: hop * (doubles ? 13 : 6),
        hipDrop: 2 + land * 4,
        leftFootX: -5,
        rightFootX: 5,
        leftFootLift: hop * 2,
        rightFootLift: hop * 2,
        leftGripX: left.x,
        leftGripY: left.y,
        leftGripZ: left.z,
        leftGrip: 1,
        rightGripX: right.x,
        rightGripY: right.y,
        rightGripZ: right.z,
        rightGrip: 1,
        headNod: 0.15
      };
    }
  },
  {
    name: "guitar-solo",
    weight: 0,
    slowOk: true,
    pose: ({ beat, phraseBeat: t, down }) => {
      const shred = Math.sin(Math.PI * beat * 4);
      const run = 0.45 + 0.4 * Math.sin(Math.PI * beat * 1.5) ** 2;
      const base: Pose = {
        ...restPose,
        guitarShow: 1,
        guitarKind: 2,
        guitarNeck: 0.55,
        fret: run,
        strum: Math.cos(2 * Math.PI * beat * 4) * 0.6
      };
      if (t < 4) {
        // Rock-star knee slide into shredding on the knees, leaning back, head thrown back.
        const slide = smoothStep(t / 1.2);
        return {
          ...base,
          shiftX: 18 * slide,
          hipDrop: 34 * slide,
          pitch: -0.32 * slide,
          headNod: -0.5 * slide + 0.15 * shred * slide,
          headTilt: 0.12 * shred,
          leftFootX: -9,
          rightFootX: 9,
          leftFootZ: -22 * slide,
          rightFootZ: -22 * slide,
          leftFootLift: 2 * slide,
          rightFootLift: 2 * slide
        };
      }
      // Back up, one foot up on the monitor, leaning over it, then easing back to the spot.
      const stand = smoothStep((t - 4) / 0.8);
      const monitor = smoothStep((t - 4.6) / 0.5) * (1 - smoothStep((t - 7.2) / 0.5));
      return {
        ...base,
        shiftX: 18 * (1 - smoothStep((t - 5) / 2.6)),
        hipDrop: 34 * (1 - stand) + 4 + down * 3,
        pitch: lerp(-0.32, 0.2 * monitor, stand),
        headNod: lerp(-0.5, 0.3 + down * 0.8, stand),
        guitarNeck: lerp(0.55, 0.25, monitor),
        leftFootZ: -22 * (1 - stand),
        rightFootZ: -22 * (1 - stand) + 12 * monitor,
        rightFootLift: 20 * monitor,
        leftFootX: -11,
        rightFootX: 11
      };
    }
  },
  {
    name: "drop",
    weight: 0,
    slowOk: false,
    pose: ({ beat, phraseBeat: t }) => {
      if (t < 4) {
        // The build: sinking lower, arms rising, the bounce doubling up, then a held breath.
        const build = clamp01(t / 3.5);
        const rate = t < 2 ? 2 : t < 3 ? 4 : 8;
        const hold = t >= 3.5 ? 0 : 1;
        const bounce = (0.5 + 0.5 * Math.cos(Math.PI * beat * rate)) * hold;
        return {
          ...restPose,
          hipDrop: 4 + 20 * build + bounce * 3,
          pitch: 0.2 * build,
          headNod: 0.6 * build,
          leftArm: lerp(0.3, 2.5, build),
          rightArm: lerp(0.3, 2.5, build),
          leftElbow: 0.4,
          rightElbow: 0.4,
          airY: bounce * 2
        };
      }
      // The drop: launch, then jump and pump on every beat.
      const launch = t < 4.6 ? Math.sin(Math.PI * clamp01((t - 4) / 0.6)) * 30 : 0;
      const hop = t >= 4.6 ? Math.sin(Math.PI * (beat % 1)) * 14 : 0;
      const down = 0.5 + 0.5 * Math.cos(2 * Math.PI * beat);
      return {
        ...restPose,
        airY: launch + hop,
        hipDrop: (1 - Math.min(1, (launch + hop) / 14)) * 6,
        leftArm: t < 4.6 ? 2.6 : 2.2 + down * 0.6,
        rightArm: t < 4.6 ? 2.6 : 2.2 + down * 0.6,
        leftElbow: 0.3,
        rightElbow: 0.3,
        headNod: down * 0.7,
        leftFootLift: (launch + hop) * 0.3,
        rightFootLift: (launch + hop) * 0.3
      };
    }
  },
  {
    name: "acoustic-guitar",
    weight: 0,
    slowOk: true,
    pose: ({ beat, phraseBeat, down }) => {
      // Strumming eighth notes, changing chord every two beats, swaying and tapping a foot.
      const chords = [0.22, 0.38, 0.14, 0.3];
      const chord = Math.floor(phraseBeat / 2);
      const change = smoothStep((phraseBeat - chord * 2) / 0.25);
      const sway = Math.sin((Math.PI * beat) / 2);
      return {
        ...restPose,
        guitarShow: 1,
        guitarKind: 1,
        fret: lerp(chords[(chord + 3) % 4], chords[chord % 4], change),
        strum: Math.cos(2 * Math.PI * beat * 2) * 0.9,
        hipX: sway * 3,
        lean: sway * 0.05,
        pitch: 0.06,
        hipDrop: down * 2,
        headTilt: -0.12 + sway * 0.06,
        headNod: 0.25 + down * 0.35,
        headYaw: -0.25,
        leftFootX: -11,
        rightFootX: 12,
        rightFootLift: Math.max(0, Math.cos(2 * Math.PI * beat)) ** 3 * 4
      };
    }
  },
  {
    name: "electric-guitar",
    weight: 0,
    slowOk: false,
    pose: ({ beat, phraseBeat, down }) => {
      const base: Pose = {
        ...restPose,
        guitarShow: 1,
        guitarKind: 2,
        leftFootX: -17,
        rightFootX: 17,
        hipDrop: 6 + down * 5,
        pitch: 0.12 + down * 0.08,
        headNod: 0.3 + down * 0.9,
        fret: 0.25,
        strum: Math.cos(2 * Math.PI * beat * 2) * (0.4 + 0.6 * down)
      };
      if (phraseBeat < 4) return base;
      if (phraseBeat < 6) {
        // Solo: neck up, leaning back, fretting hand running up the neck.
        const solo = smoothStep((phraseBeat - 4) / 0.4) * (1 - smoothStep((phraseBeat - 5.6) / 0.4));
        return {
          ...base,
          guitarNeck: 0.45 * solo,
          pitch: lerp(base.pitch, -0.16, solo),
          headNod: lerp(base.headNod, -0.4, solo),
          headTilt: -0.2 * solo,
          fret: lerp(0.25, 0.55 + 0.3 * Math.sin(Math.PI * beat * 2) ** 2, solo),
          strum: Math.cos(2 * Math.PI * beat * 4) * 0.5
        };
      }
      // Windmill power chords, then a rock-star jump to finish the phrase.
      const windmill = clamp01((phraseBeat - 6) / 1.2);
      const jump = phraseBeat > 7.1 ? Math.sin(Math.PI * clamp01((phraseBeat - 7.1) / 0.6)) : 0;
      const letGo = Math.sin(Math.PI * windmill);
      return {
        ...base,
        strumHold: 1 - letGo,
        // A full circle; once it is done the angle is back where it started.
        rightArm: windmill < 1 ? 0.5 + windmill * 2 * Math.PI : 0.5,
        rightElbow: 0.1,
        airY: jump * 24,
        leftFootLift: jump * 10,
        rightFootLift: jump * 14,
        hipDrop: base.hipDrop * (1 - jump),
        headNod: base.headNod + jump * 0.5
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

const defaultProfile: DanceProfile = { key: "default", label: "", weights: {}, travel: {}, sections: {}, outfit: { hat: "none", glasses: false }, scene: "none" };
const poolCache = new Map<string, Move[]>();

// The genre style or easter egg decides how often each move comes up (danceStyles.ts).
function getMovePool(profile: DanceProfile, slow: boolean) {
  const key = `${profile.key}:${slow}`;
  const cached = poolCache.get(key);
  if (cached) return cached;

  const build = (allowFast: boolean) => moves.flatMap((move) => {
    const styled = profile.weights[move.name];
    const weight = styled ?? move.weight;
    if (!allowFast && !move.slowOk && styled === undefined) return [];
    return Array.from({ length: Math.round(weight) }, () => move);
  });
  let pool = build(!slow);
  if (pool.length === 0) pool = build(true);
  poolCache.set(key, pool);
  return pool;
}

function pickMove(seed: string, phrase: number, bpm: number, profile: DanceProfile = defaultProfile) {
  if (profile.signature && phrase % 2 === 0) {
    const signature = moves.find((move) => move.name === profile.signature);
    if (signature) return signature;
  }
  const pool = getMovePool(profile, bpm < 95);
  const choose = (atPhrase: number) => pool[hashString(`${seed}:${atPhrase}`) % pool.length];
  const move = choose(phrase);
  if (move !== choose(phrase - 1)) return move;
  const next = pool.find((candidate) => candidate !== move);
  return next ?? move;
}

// ---------------------------------------------------------------------------
// Travelling across the screen: skipping to the beat, skating (sometimes over a rail or
// off a kicker), or swinging along monkey bars that sketch themselves in for the trip.

export type TravelMode = "skip" | "skate" | "bars";
export type SkateSpot = "plain" | "rail" | "kicker";

export type TravelPlan = {
  mode: TravelMode;
  spot: SkateSpot;
  /** How a skate trip starts: pushing off, or running with the board and dropping it. */
  launch: "push" | "run";
  skipsPerBeat: number;
  barMoves: number;
};

const skipStartBeat = 2;
const skipEndBeat = 6;
const skipContact = 0.45;
const barStartBeat = 2;
const barEndBeat = 6.5;
const barHeight = 146;
const hangingAirY = 23;
const railHeight = 16;
const railOnBeat = 4.15;
const railOffBeat = 4.95;
const kickerRideBeat = 3.6;
const kickerLaunchBeat = 4.0;
const stanceBeat = 3.6;

export function getTravelPlan(
  seed: string,
  phrase: number,
  distance: number,
  profile: DanceProfile = defaultProfile
): TravelPlan {
  const skipsPerBeat = distance / (skipEndBeat - skipStartBeat) <= 50 ? 1 : distance / ((skipEndBeat - skipStartBeat) * 2) <= 62 ? 2 : 0;
  const barMoves = Math.min(9, Math.max(3, Math.round(distance / 48 + 0.5)));
  const barsFit = distance / (barMoves - 0.5) <= 62;

  const options: TravelMode[] = [];
  const add = (mode: TravelMode, weight: number) => {
    const count = Math.round(weight * (profile.travel[mode] ?? 1));
    for (let index = 0; index < count; index += 1) options.push(mode);
  };
  add("skate", 3);
  if (skipsPerBeat) add("skip", 3);
  if (barsFit) add("bars", 2);
  if (options.length === 0) options.push("skate");
  const mode = options[hashString(`${seed}:travel:${phrase}`) % options.length];
  const spots: SkateSpot[] = distance >= 200 ? ["plain", "rail", "kicker"] : ["plain"];
  const spot = spots[hashString(`${seed}:spot:${phrase}`) % spots.length];
  const launch = hashString(`${seed}:launch:${phrase}`) % 2 === 0 ? "push" : "run";
  return { mode, spot, launch, skipsPerBeat, barMoves };
}

type SpeedRamp = { at: number; over: number; gain: number };

// Speed changes as smooth ramps; distance is their exact integral (∫ smoothstep = u³ - u⁴/2).
function rampDistance(beat: number, ramps: SpeedRamp[]) {
  return ramps.reduce((sum, ramp) => {
    const u = clamp01((beat - ramp.at) / ramp.over);
    return sum + ramp.gain * (ramp.over * (u ** 3 - u ** 4 / 2) + Math.max(0, beat - ramp.at - ramp.over));
  }, 0);
}

// Pushing: each stroke of the planted foot adds speed. Running: he gets up to speed on foot and
// carries it onto the board. Both coast to a stop at the end.
const pushPlantBeats = [1.65, 2.55];
const pushRamps: SpeedRamp[] = [
  { at: pushPlantBeats[0], over: 0.45, gain: 0.55 },
  { at: pushPlantBeats[1], over: 0.45, gain: 0.45 },
  { at: 6.0, over: 0.7, gain: -1 }
];
const runRamps: SpeedRamp[] = [{ at: 1.2, over: 0.9, gain: 1 }, { at: 6.0, over: 0.7, gain: -1 }];

function skateFraction(phraseBeat: number, plan?: TravelPlan) {
  const ramps = plan?.launch === "run" ? runRamps : pushRamps;
  return clamp01(rampDistance(phraseBeat, ramps) / rampDistance(7.5, ramps));
}

// Monkey bars: one hand swings to the next rung per move while the other holds on.
// Hand 0 goes 0 -> 1 -> 3 -> 5..., hand 1 goes 0 -> 2 -> 4...; the body hangs between them.
function getBarHands(phraseBeat: number, moves: number) {
  const moveBeats = (barEndBeat - barStartBeat) / moves;
  const progress = clamp01((phraseBeat - barStartBeat) / (barEndBeat - barStartBeat)) * moves;
  const move = Math.min(moves - 1, Math.floor(progress));
  const within = progress >= moves ? 1 : progress - move;
  const rungOf = (hand: 0 | 1, afterMoves: number) => {
    // Rung a hand holds after `afterMoves` moves have finished.
    if (afterMoves <= 0) return 0;
    const lastOwnMove = hand === 0
      ? (afterMoves - 1) % 2 === 0 ? afterMoves - 1 : afterMoves - 2
      : (afterMoves - 1) % 2 === 1 ? afterMoves - 1 : afterMoves - 2;
    return lastOwnMove < 0 ? 0 : lastOwnMove + 1;
  };
  const movingHand = (move % 2) as 0 | 1;
  const swing = smoothStep(within);
  const position = (hand: 0 | 1) =>
    hand === movingHand ? lerp(rungOf(hand, move), rungOf(hand, move + 1), swing) : rungOf(hand, move);
  return {
    hands: [position(0), position(1)] as [number, number],
    movingHand,
    lift: Math.sin(Math.PI * within),
    within,
    moveBeats
  };
}

/** Fraction of the trip the body has covered by `phraseBeat`. */
export function getTravelFraction(phraseBeat: number, plan?: TravelPlan) {
  if (!plan || plan.mode === "skate") return skateFraction(phraseBeat, plan);
  if (plan.mode === "skip") return skipFraction(phraseBeat);
  const { hands } = getBarHands(phraseBeat, plan.barMoves);
  return clamp01((hands[0] + hands[1]) / 2 / (plan.barMoves - 0.5));
}

function turnTowards(t: number) {
  return smoothStep((t - 0.6) / 0.6) * (1 - smoothStep((t - 6.6) / 0.6));
}

// Skipping, one skip per beat (or two on longer trips): step onto a foot and hop off it while
// the other knee drives up, then land on the other foot, always on the beat. He eases into it:
// the first skips are small and grow with his speed, then settle again before he stops.
function skipFraction(phraseBeat: number) {
  const u = clamp01((phraseBeat - skipStartBeat) / (skipEndBeat - skipStartBeat));
  const accel = 0.2;
  const top = 1 / (1 - accel);
  if (u < accel) return (0.5 * top * u * u) / accel;
  if (u < 1 - accel) return 0.5 * top * accel + top * (u - accel);
  return 1 - (0.5 * top * (1 - u) ** 2) / accel;
}

function skipAcross({ phraseBeat: t, down }: MoveContext, travel: Travel, plan: TravelPlan): Pose {
  const turn = turnTowards(t);
  const base: Pose = {
    ...restPose,
    yaw: travel.direction * (Math.PI / 2) * turn,
    leftFootX: lerp(-13, -4, turn),
    rightFootX: lerp(13, 4, turn),
    hipDrop: down * 2.5 * (1 - turn)
  };
  if (t < skipStartBeat || t >= skipEndBeat) return base;

  const skipBeats = 1 / plan.skipsPerBeat;
  const travelled = (beat: number) => skipFraction(beat) * travel.distance;
  const topSpeed = travel.distance / ((skipEndBeat - skipStartBeat) * 0.8);
  const speedAt = (beat: number) => (travelled(beat + 0.01) - travelled(beat - 0.01)) / 0.02;

  const skips = (t - skipStartBeat) / skipBeats;
  const index = Math.floor(skips);
  const u = skips - index;
  const skipStart = skipStartBeat + index * skipBeats;
  const takeoff = skipStart + skipBeats * skipContact;
  const energy = clamp01(speedAt(t) / topSpeed);
  // Distance covered while each foot is on the floor; the planted foot is pinned to that spot.
  const contactStride = (start: number) => travelled(start + skipBeats * skipContact) - travelled(start);
  const strideNow = contactStride(skipStart);
  const stridePrevious = index > 0 ? contactStride(skipStart - skipBeats) : 0;
  const strideNext = contactStride(skipStart + skipBeats);
  const plantedSpot = travelled(skipStart) + strideNow / 2;

  const planted = u < skipContact
    ? { z: plantedSpot - travelled(t), lift: 0 }
    : {
        z: plantedSpot - travelled(takeoff),
        lift: Math.sin(Math.PI * (u - skipContact) / (1 - skipContact)) * 5 * energy
      };
  // The free leg makes one smooth arc: from behind, knee driving up, down to the next landing.
  const free = {
    z: lerp(-stridePrevious / 2, strideNext / 2, smoothStep(u)),
    lift: Math.sin(Math.PI * u) ** 1.3 * 16 * Math.max(0.35, energy)
  };
  const leftPlanted = index % 2 === 0;
  const left = leftPlanted ? planted : free;
  const right = leftPlanted ? free : planted;
  const flight = u < skipContact ? 0 : (u - skipContact) / (1 - skipContact);
  // Arms swing continuously, opposite to the driving knee.
  const armSwing = Math.sin(Math.PI * skips) * 1.05 * Math.max(0.3, energy);

  return {
    ...base,
    airY: Math.sin(Math.PI * flight) * 12 * energy,
    hipDrop: (u < skipContact ? Math.sin(Math.PI * (u / skipContact)) * 4 : 0) * energy,
    pitch: 0.09 * energy,
    headNod: 0.15 + 0.1 * Math.sin(Math.PI * 2 * u) * energy,
    leftFootZ: left.z,
    leftFootLift: left.lift,
    rightFootZ: right.z,
    rightFootLift: right.lift,
    leftArm: 0.12,
    rightArm: 0.12,
    leftElbow: 0,
    rightElbow: 0,
    leftSwing: armSwing,
    rightSwing: -armSwing,
    leftForeSwing: 0.4 + 0.5 * energy,
    rightForeSwing: 0.4 + 0.5 * energy
  };
}

function barsAcross({ phraseBeat: t, down }: MoveContext, travel: Travel, plan: TravelPlan): Pose {
  const turn = turnTowards(t);
  const spacing = travel.distance / (plan.barMoves - 0.5);
  const bodyAt = getTravelFraction(t, plan) * travel.distance;
  const base: Pose = {
    ...restPose,
    yaw: travel.direction * (Math.PI / 2) * turn,
    leftFootX: lerp(-13, -4, turn),
    rightFootX: lerp(13, 4, turn)
  };
  // Grip targets in the body frame: forwards (z) is the direction of travel.
  const grip = (rung: number, lift: number) => ({ z: rung * spacing - bodyAt, y: barHeight + lift });

  if (t < 1.2) return { ...base, hipDrop: down * 3, headNod: -0.3 * turn };
  if (t < barStartBeat) {
    // Crouch, then jump up and grab the first rung.
    const crouch = smoothStep((t - 1.2) / 0.3) * (1 - smoothStep((t - 1.5) / 0.15));
    const jump = smoothStep((t - 1.5) / 0.35);
    const reach = smoothStep((t - 1.35) / 0.4);
    const first = grip(0, 0);
    return {
      ...base,
      hipDrop: crouch * 12,
      airY: hangingAirY * jump,
      leftArm: lerp(0.25, 2.9, reach),
      rightArm: lerp(0.25, 2.9, reach),
      leftGripX: -3,
      leftGripY: first.y,
      leftGripZ: first.z,
      leftGrip: jump,
      rightGripX: 3,
      rightGripY: first.y,
      rightGripZ: first.z,
      rightGrip: jump,
      leftFootLift: hangingAirY * jump * 0.2,
      rightFootLift: hangingAirY * jump * 0.2
    };
  }
  if (t < barEndBeat) {
    const { hands, movingHand, lift, within } = getBarHands(t, plan.barMoves);
    const left = grip(hands[0], movingHand === 0 ? lift * 7 : 0);
    const right = grip(hands[1], movingHand === 1 ? lift * 7 : 0);
    // The body swings like a pendulum with each reach, legs trailing behind the swing.
    const swing = Math.sin(Math.PI * 2 * within) * 0.14;
    return {
      ...base,
      airY: hangingAirY,
      pitch: swing,
      headNod: 0.1,
      leftGripX: -3,
      leftGripY: left.y,
      leftGripZ: left.z,
      leftGrip: 1,
      rightGripX: 3,
      rightGripY: right.y,
      rightGripZ: right.z,
      rightGrip: 1,
      leftFootZ: -swing * 40 - 3,
      rightFootZ: -swing * 40 + 4,
      leftFootLift: 3,
      rightFootLift: 6
    };
  }

  // Let go, drop, and absorb the landing.
  const drop = smoothStep((t - barEndBeat) / 0.3);
  const land = smoothStep((t - barEndBeat - 0.3) / 0.4);
  const lastHands = getBarHands(barEndBeat, plan.barMoves).hands;
  const hold = grip(Math.max(lastHands[0], lastHands[1]), 0);
  return {
    ...base,
    airY: hangingAirY * (1 - drop),
    hipDrop: Math.sin(Math.PI * land) * 12,
    leftGripX: -3,
    leftGripY: hold.y,
    leftGripZ: hold.z,
    leftGrip: 1 - drop,
    rightGripX: 3,
    rightGripY: hold.y,
    rightGripZ: hold.z,
    rightGrip: 1 - drop,
    leftArm: lerp(2.9, 0.4, drop),
    rightArm: lerp(2.9, 0.4, drop)
  };
}

function skateAcross(context: MoveContext, travel: Travel, plan: TravelPlan): Pose {
  const { phraseBeat: t, down, seed, phrase } = context;
  const trick = pickTricks(`${seed}:across:${phrase}`, 1)[0];
  const at = (beat: number) => skateFraction(beat, plan) * travel.distance;
  const facing = (Math.PI / 2) * 0.9;

  // Built riding towards screen right, mirrored for the other way. While he faces the way he is
  // going, the board's yaw cancels his so it keeps its line along the ground.
  function turnToStance(t: number, from: Pose) {
    // Bring the back foot onto the tail and turn side-on into the riding stance.
    const turn = smoothStep((t - (stanceBeat - 0.4)) / 0.4);
    const yaw = facing * (1 - turn);
    return {
      ...blendPoses(from, skateStance, turn),
      yaw,
      boardYaw: -yaw,
      leftFootOnBoard: Math.max(from.leftFootOnBoard, turn ** 2),
      rightFootOnBoard: 1
    };
  }

  function pushOff(t: number): Pose {
    if (t < 1) {
      const arriving = smoothStep((t - 0.2) / 0.8);
      return { ...restPose, boardShow: 1, boardX: lerp(-60, 0, arriving), headYaw: lerp(-1.1, -0.2, arriving), headNod: 0.2 + 0.4 * arriving };
    }
    const turnIn = smoothStep((t - 1) / 0.45);
    const yaw = facing * turnIn;
    // Front foot on the board over the front truck, toes forward; left foot does the pushing on
    // the side nearest the camera.
    const riding: Pose = {
      ...restPose,
      boardShow: 1,
      yaw,
      boardYaw: -yaw,
      rightFootX: 9,
      rightFootOnBoard: smoothStep((t - 1.05) / 0.3),
      rightFootLift: onBoardFootLift,
      leftFootX: -7,
      pitch: 0.1,
      hipDrop: 6,
      headNod: 0.1
    };
    if (t < 1.5) return { ...riding, rightFootLift: onBoardFootLift + Math.sin(Math.PI * smoothStep((t - 1.05) / 0.3)) * 6 };

    // Two pushes on the beat: reach down by the front foot, plant, drive back as the board rolls
    // past (the board speeds up exactly while the foot is down), then swing the foot back up.
    const pushBeats = 0.9;
    const index = Math.min(1, Math.floor((t - 1.5) / pushBeats));
    const cycleStart = 1.5 + index * pushBeats;
    const u = clamp01((t - cycleStart) / pushBeats);
    const plantedAt = pushPlantBeats[index];
    const liftedAt = plantedAt + 0.45;
    const reachZ = 6;
    let foot: { z: number; lift: number };
    if (t < plantedAt) {
      const reach = smoothStep((t - cycleStart) / (plantedAt - cycleStart));
      foot = { z: lerp(index === 0 ? 0 : -18, reachZ, reach), lift: (1 - reach) * (index === 0 ? 0 : 8) + Math.sin(Math.PI * reach) * 4 };
    } else if (t < liftedAt) {
      // Pinned to the ground: his forward axis runs at `facing` to the board's line.
      foot = { z: reachZ - (at(t) - at(plantedAt)) / Math.sin(facing), lift: 0 };
    } else {
      const back = reachZ - (at(liftedAt) - at(plantedAt)) / Math.sin(facing);
      const recover = smoothStep((t - liftedAt) / (cycleStart + pushBeats - liftedAt));
      foot = { z: lerp(back, index === 0 ? reachZ : -18, recover * (index === 0 ? 1 : 0.4)), lift: Math.sin(Math.PI * recover) * 10 };
    }
    const drive = t >= plantedAt && t < liftedAt ? Math.sin((Math.PI * (t - plantedAt)) / 0.45) : 0;
    const pushing: Pose = {
      ...riding,
      rightFootOnBoard: 1,
      leftFootZ: foot.z,
      leftFootLift: foot.lift,
      hipDrop: 6 + 10 * drive,
      pitch: 0.12 + 0.14 * drive,
      leftSwing: 0.5 * drive - 0.2,
      rightSwing: -0.6 * drive + 0.2,
      leftArm: 0.3,
      rightArm: 0.3,
      leftForeSwing: 0.6,
      rightForeSwing: 0.6
    };
    return t < stanceBeat - 0.4 ? pushing : turnToStance(t, { ...pushing, leftFootX: -9, leftFootZ: 0, leftFootLift: onBoardFootLift });
  }

  function runAndDrop(t: number): Pose {
    // Running side-on with the board carried on its edge, near-side hand on the top rail.
    const turnIn = smoothStep((t - 0.5) / 0.6);
    const yaw = facing * turnIn;
    const carryUntil = 3.0;
    const runWeight = smoothStep((t - 1.1) / 0.35) * (1 - smoothStep((t - 2.85) / 0.2));
    const travelled = at(t);
    const cycle = 88;
    const stride = 0.38 * cycle;
    const phase = travelled / cycle;
    const leg = (offset: number) => {
      const p = (((phase + offset) % 1) + 1) % 1;
      if (p < 0.38) return { z: stride / 2 - stride * (p / 0.38), lift: 0 };
      const swing = (p - 0.38) / 0.62;
      return { z: -stride / 2 + stride * smoothStep(swing), lift: Math.sin(Math.PI * swing) * 14 };
    };
    const left = leg(0);
    const right = leg(0.5);
    const pump = Math.sin(2 * Math.PI * phase);

    const carried: Pose = {
      ...restPose,
      boardShow: 1,
      yaw,
      // Carried by the truck at his side, nose up, deck facing out.
      boardYaw: -yaw,
      boardRoll: Math.PI / 2,
      boardPitch: Math.PI / 2 - 0.25,
      boardX: -12,
      boardLift: 33,
      leftGripX: -12,
      leftGripY: 54,
      leftGripZ: 0,
      leftGrip: 1,
      leftFootX: -4,
      rightFootX: 4,
      leftFootZ: left.z * runWeight,
      leftFootLift: left.lift * runWeight,
      rightFootZ: right.z * runWeight,
      rightFootLift: right.lift * runWeight,
      pitch: 0.18 * runWeight,
      hipDrop: (4 + Math.abs(pump) * 4) * runWeight,
      rightArm: 0.15,
      rightElbow: 0,
      rightSwing: pump * 0.8 * runWeight,
      rightForeSwing: 1.4 * runWeight,
      headNod: 0.1
    };
    if (t < carryUntil) return carried;

    // Drop it ahead: the board swings down flat under him as he hops on at speed.
    const drop = smoothStep((t - carryUntil) / 0.3);
    const hop = Math.sin(Math.PI * clamp01((t - carryUntil) / 0.45));
    const landed = smoothStep((t - carryUntil - 0.3) / 0.15);
    const dropping: Pose = {
      ...carried,
      boardRoll: (Math.PI / 2) * (1 - drop),
      boardPitch: (Math.PI / 2 - 0.25) * (1 - drop),
      boardX: lerp(-12, 0, drop),
      boardLift: lerp(33, groundDeckLift, drop),
      leftGrip: 1 - smoothStep((t - carryUntil) / 0.1),
      airY: hop * 12,
      leftFootZ: 0,
      rightFootZ: 0,
      leftFootX: lerp(-4, -9, landed),
      rightFootX: lerp(4, 9, landed),
      leftFootLift: onBoardFootLift * landed + hop * 6,
      rightFootLift: onBoardFootLift * landed + hop * 6,
      leftFootOnBoard: landed,
      rightFootOnBoard: landed,
      leftArm: 1.2,
      rightArm: 1.2,
      rightSwing: 0,
      rightForeSwing: 0,
      pitch: 0.12,
      hipDrop: 8 * landed
    };
    return turnToStance(t, dropping);
  }

  const riding = ((): Pose => {
    if (plan.spot === "rail") {
      if (t < railOnBeat - 0.35) return { ...skateStance, hipDrop: 12 * smoothStep((t - stanceBeat) / 0.25), pitch: 0.14 };
      if (t < railOnBeat) {
        // Ollie up onto the rail.
        const up = smoothStep((t - (railOnBeat - 0.35)) / 0.35);
        const arc = Math.sin(Math.PI * up) * 10;
        const tilt = pop(up);
        return {
          ...skateStance,
          airY: railHeight * up + arc,
          boardLift: groundDeckLift + railHeight * up + arc + 18 * Math.sin(Math.max(0, tilt)) * (1 - up),
          boardPitch: tilt,
          rightFootX: 11 + 4 * Math.sin(Math.PI * up),
          leftArm: 1.8,
          rightArm: 1.9,
          headYaw: 0.6,
          headNod: 0.5
        };
      }
      if (t < railOffBeat) {
        // 50-50 grind: balanced on the rail, arms out, a little wobble.
        const wobble = Math.sin(t * 9) * 0.06;
        return {
          ...skateStance,
          grind: 1,
          airY: railHeight,
          boardLift: groundDeckLift + railHeight,
          hipDrop: 5,
          lean: wobble,
          headYaw: 1.0,
          leftArm: 1.55 + wobble * 3,
          rightArm: 1.45 - wobble * 3,
          headNod: 0.35
        };
      }
      if (t < railOffBeat + 1.5) {
        // Pop off the end, landing back on the ground.
        const off = doTrick(trick, t - railOffBeat, down);
        const drop = railHeight * (1 - smoothStep((t - railOffBeat - 0.3) / 0.9));
        return { ...off, airY: off.airY + drop, boardLift: off.boardLift + drop };
      }
    } else if (plan.spot === "kicker") {
      if (t < kickerRideBeat) return { ...skateStance, hipDrop: down * 3 };
      const rampLength = at(kickerLaunchBeat) - at(kickerRideBeat);
      const rampHeight = rampLength * 0.55;
      if (t < kickerLaunchBeat) {
        // Rolling up the curved ramp: board follows its surface.
        const along = clamp01((at(t) - at(kickerRideBeat)) / rampLength);
        const height = rampHeight * along * along;
        return {
          ...skateStance,
          airY: height,
          boardLift: groundDeckLift + height,
          boardPitch: Math.atan((2 * rampHeight * along) / rampLength),
          hipDrop: 8 * along,
          pitch: 0.12
        };
      }
      if (t < kickerLaunchBeat + 1.4) {
        // Big air off the lip with a trick, coming back down to the ground.
        const air = (t - kickerLaunchBeat) / 1.4;
        return trickInAir(trick, air, rampHeight * (1 - air), 46 - trick.height);
      }
      if (t < kickerLaunchBeat + 1.8) {
        const landing = smoothStep((t - kickerLaunchBeat - 1.4) / 0.3);
        return { ...skateStance, hipDrop: 14 * (1 - landing), leftArm: 1.6, rightArm: 1.6 };
      }
    } else {
      if (t < 4.5) return { ...skateStance, hipDrop: down * 3 };
      if (t < 6.0) return doTrick(trick, t - 4.5, down);
    }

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
  const pose = t < stanceBeat ? (plan.launch === "run" ? runAndDrop(t) : pushOff(t)) : riding;
  return travel.direction === 1 ? pose : mirrorPose(pose);
}

// Props are polylines in path coordinates: `d` runs along the trip from where it starts,
// `y` is height above the floor, `z` is depth towards the camera.
export type PropPoint = { d: number; y: number; z: number };

export function getTravelProps(plan: TravelPlan, distance: number): PropPoint[][] {
  if (plan.mode === "bars") {
    const spacing = distance / (plan.barMoves - 0.5);
    const first = -spacing * 0.4;
    const last = plan.barMoves * spacing + spacing * 0.4;
    const lines: PropPoint[][] = [];
    for (const end of [first, last]) {
      const out = end === first ? -1 : 1;
      for (const z of [-6, 6]) {
        lines.push([{ d: end + out * 12, y: 0, z: z * 1.6 }, { d: end, y: barHeight, z }]);
      }
    }
    for (const z of [-6, 6]) lines.push([{ d: first, y: barHeight, z }, { d: last, y: barHeight, z }]);
    for (let rung = 0; rung <= plan.barMoves; rung += 1) {
      lines.push([{ d: rung * spacing, y: barHeight, z: -6 }, { d: rung * spacing, y: barHeight, z: 6 }]);
    }
    return lines;
  }

  if (plan.mode === "skate" && plan.spot === "rail") {
    const start = skateFraction(railOnBeat, plan) * distance - 8;
    const end = skateFraction(railOffBeat, plan) * distance + 8;
    return [
      [{ d: start, y: railHeight, z: 0 }, { d: end, y: railHeight, z: 0 }],
      [{ d: start + 6, y: 0, z: 0 }, { d: start + 6, y: railHeight, z: 0 }],
      [{ d: end - 6, y: 0, z: 0 }, { d: end - 6, y: railHeight, z: 0 }],
      [{ d: start + 1, y: 0, z: 0 }, { d: start + 11, y: 0, z: 0 }],
      [{ d: end - 11, y: 0, z: 0 }, { d: end - 1, y: 0, z: 0 }]
    ];
  }

  if (plan.mode === "skate" && plan.spot === "kicker") {
    const lip = skateFraction(kickerLaunchBeat, plan) * distance;
    const length = lip - skateFraction(kickerRideBeat, plan) * distance;
    const height = length * 0.55;
    const surface = (z: number) =>
      Array.from({ length: 7 }, (_, step) => {
        const along = step / 6;
        return { d: lip - length + length * along, y: height * along * along, z };
      });
    return [
      surface(-8),
      surface(8),
      [{ d: lip, y: height, z: -8 }, { d: lip, y: height, z: 8 }],
      [{ d: lip, y: 0, z: -8 }, { d: lip, y: height, z: -8 }],
      [{ d: lip, y: 0, z: 8 }, { d: lip, y: height, z: 8 }],
      [{ d: lip - length, y: 0, z: -8 }, { d: lip, y: 0, z: -8 }],
      [{ d: lip - length, y: 0, z: 8 }, { d: lip, y: 0, z: 8 }]
    ];
  }

  return [];
}

/** How much of the props are drawn: they sketch in at the start of the trip and erase at the end. */
export function getPropReveal(phraseBeat: number) {
  if (phraseBeat < 7) return smoothStep((phraseBeat - 0.1) / 1.2);
  return 1 - smoothStep((phraseBeat - 7) / 0.8);
}

/** Projects a prop point the same way the figure is projected. */
export function projectPropPoint(point: PropPoint) {
  return {
    along: point.d,
    up: point.y * Math.cos(cameraElevation) - point.z * Math.sin(cameraElevation)
  };
}

// ---------------------------------------------------------------------------
// Putting it together

function getContext(seed: string, beat: number, room: 1 | -1 = 1): MoveContext {
  const phrase = Math.floor(beat / phraseBeats);
  return {
    seed,
    room,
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

export function getMovePose(name: string, beat: number, seed = "preview", room: 1 | -1 = 1) {
  const move = moves.find((candidate) => candidate.name === name);
  return move ? move.pose(getContext(seed, beat, room)) : null;
}

/** One trick in isolation; `t` runs 0..1.5 beats (crouch, pop, air, land). */
export function getTrickPose(name: string, t: number) {
  const trick = tricks.find((candidate) => candidate.name === name);
  return trick ? doTrick(trick, t, 0.5 + 0.5 * Math.cos(2 * Math.PI * t)) : null;
}

export function getTravelPose(
  beat: number,
  travel: Travel,
  seed = "preview",
  plan?: TravelPlan,
  profile: DanceProfile = defaultProfile
) {
  const context = getContext(seed, beat);
  const chosen = plan ?? getTravelPlan(seed, context.phrase, travel.distance, profile);
  if (chosen.mode === "skip") return skipAcross(context, travel, chosen);
  if (chosen.mode === "bars") return barsAcross(context, travel, chosen);
  return skateAcross(context, travel, chosen);
}

export function getDancePose(
  seed: string,
  beat: number,
  bpm: number,
  isIdle: boolean,
  travel?: Travel,
  profile: DanceProfile = defaultProfile,
  room: 1 | -1 = 1,
  section?: SectionKind,
  forcedMove?: string
) {
  const context = getContext(seed, beat, room);
  const base = groove(context);
  if (isIdle) return base;

  const move = travel
    ? getTravelPose(beat, travel, seed, undefined, profile)
    : choosePhraseMove(seed, context.phrase, bpm, profile, section, forcedMove).pose(context);
  const envelope =
    smoothStep(context.phraseBeat / envelopeBeats) *
    smoothStep((phraseBeats - context.phraseBeat) / envelopeBeats);
  return blendPoses(base, move, envelope);
}

/**
 * The song's structure picks the move where it matters: instrumental breaks, intros and outros
 * use the style's section moves (a guitar solo, a drop, a breakdance), choruses its signature.
 */
function getSectionMove(profile: DanceProfile, section: SectionKind, phrase: number) {
  const named = profile.sections[section];
  if (named) return moves.find((move) => move.name === named);
  if (section !== "chorus") return undefined;

  if (profile.signature) return moves.find((move) => move.name === profile.signature);
  const favourites = Object.entries(profile.weights)
    .filter(([, weight]) => weight > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([name]) => name);
  if (favourites.length === 0) return undefined;
  return moves.find((move) => move.name === favourites[((phrase % favourites.length) + favourites.length) % favourites.length]);
}

function choosePhraseMove(
  seed: string,
  phrase: number,
  bpm: number,
  profile: DanceProfile,
  section: SectionKind | undefined,
  forcedMove: string | undefined
) {
  const forced = forcedMove ? moves.find((move) => move.name === forcedMove) : undefined;
  const sectionMove = section ? getSectionMove(profile, section, phrase) : undefined;
  return forced ?? sectionMove ?? pickMove(seed, phrase, bpm, profile);
}

/** The name of what he will do this phrase, for listening stats. */
export function describePhrase(
  seed: string,
  beat: number,
  bpm: number,
  profile: DanceProfile = defaultProfile,
  section?: SectionKind,
  forcedMove?: string,
  travel?: Travel
) {
  const phrase = Math.floor(beat / phraseBeats);
  if (travel) return `travel:${getTravelPlan(seed, phrase, travel.distance, profile).mode}`;
  return choosePhraseMove(seed, phrase, bpm, profile, section, forcedMove).name;
}

/** Whether the song's structure takes over this phrase (so he stays put instead of travelling). */
export function sectionTakesOver(profile: DanceProfile, section: SectionKind | undefined) {
  return Boolean(section && section !== "verse" && section !== "chorus" && profile.sections[section]);
}

function wantsHeadphones(seed: string, phrase: number, bpm: number, travels: boolean, profile: DanceProfile) {
  if (!travels && pickMove(seed, phrase, bpm, profile).needsHeadphones) return true;
  return (hashString(`${seed}:headphones:${phrase}`) % 100) / 100 < headphonesOnChance;
}

/** Headphones come on and off between moves; the swap happens in the first beat of a phrase. */
export function getPhraseHeadphones(
  seed: string,
  beat: number,
  bpm: number,
  isTravelPhrase: (phrase: number) => boolean,
  profile: DanceProfile = defaultProfile
) {
  const { phrase, phraseBeat } = getContext(seed, beat);
  const previous = wantsHeadphones(seed, phrase - 1, bpm, isTravelPhrase(phrase - 1), profile) ? 1 : 0;
  const current = wantsHeadphones(seed, phrase, bpm, isTravelPhrase(phrase), profile) ? 1 : 0;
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
  const rollPivot = vec(0, 62, 0);
  const project = (point: Vec, withRoll = true) => {
    const tipped = withRoll && pose.tilt ? rotateX(point, -pose.tilt) : point;
    const rolled = withRoll && pose.bodyRoll ? plus(rotateZ(minus(tipped, rollPivot), pose.bodyRoll), rollPivot) : tipped;
    const turned = rotateY(rolled, pose.yaw);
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
    rotateX(rotateZ(rotateY(point, pose.headYaw), -(pose.lean * 1.5 + pose.headTilt)), -(pose.pitch + pose.headNod * 0.25));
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

  const guitar = pose.guitarShow > 0.3 ? getGuitar(pose, hip) : null;
  const ballIsLoose = pose.ballFrame >= 0.5;
  // The ball in the body frame, for the hands to hold it.
  const ballInBody = ballIsLoose
    ? rotateY(vec(pose.ballX - pose.shiftX, pose.ballY, pose.ballZ), -pose.yaw)
    : vec(pose.ballX, pose.ballY, pose.ballZ);

  function arm(side: -1 | 1, angle: number, bend: number, swing: number, foreSwing: number, onCup: number, cupAt: Vec) {
    const elbow = plus(shoulder, times(armDirection(angle, swing, side), 21));
    const hand = plus(elbow, times(armDirection(angle + bend, swing + foreSwing, side), 19));
    const grip = Math.max(onCup * worn, reachForCups);
    let arm = { elbow, hand };
    if (grip > 0) {
      const target = plus(cupAt, vec(side * 2.5, 0, 0));
      const reachedElbow = solveJoint(shoulder, target, 21, 19, vec(side, -0.4, 0.3));
      arm = { elbow: mixVec(elbow, reachedElbow, grip), hand: mixVec(hand, target, grip) };
    }

    // Holding on to something in the world (monkey bars).
    const hold = side === -1 ? pose.leftGrip : pose.rightGrip;
    if (hold > 0) {
      const target = side === -1
        ? vec(pose.leftGripX, pose.leftGripY, pose.leftGripZ)
        : vec(pose.rightGripX, pose.rightGripY, pose.rightGripZ);
      const reachedElbow = solveJoint(shoulder, target, 21, 19, vec(side * 0.6, -0.3, -0.5));
      arm = { elbow: mixVec(arm.elbow, reachedElbow, hold), hand: mixVec(arm.hand, target, hold) };
    }

    // Holding a ball: both hands either side of it, or just the throwing hand on a football.
    const onBall = pose.ballShow >= 0.5 ? (side === -1 ? pose.leftOnBall : pose.rightOnBall) : 0;
    if (onBall > 0) {
      const target = plus(ballInBody, vec(side * (Math.round(pose.ballKind) === 2 ? 1.5 : 5), 0, 0));
      const reachedElbow = solveJoint(shoulder, target, 21, 19, vec(side * 0.6, -0.6, 0.2));
      arm = { elbow: mixVec(arm.elbow, reachedElbow, onBall), hand: mixVec(arm.hand, target, onBall) };
    }

    // Playing guitar: fretting hand on the neck, strumming hand over the strings.
    if (guitar) {
      const play = side === -1 ? guitar.show : guitar.show * pose.strumHold;
      if (play > 0) {
        const target = side === -1 ? guitar.fretHand : guitar.strumHand;
        const hint = side === -1 ? vec(-0.5, -0.8, 0.3) : vec(0.7, -0.5, -0.3);
        const reachedElbow = solveJoint(shoulder, target, 21, 19, hint);
        arm = { elbow: mixVec(arm.elbow, reachedElbow, play), hand: mixVec(arm.hand, target, play) };
      }
    }
    return arm;
  }

  const left = arm(-1, pose.leftArm, pose.leftElbow, pose.leftSwing, pose.leftForeSwing, pose.leftHandOnCup, leftCup);
  const right = arm(1, pose.rightArm, pose.rightElbow, pose.rightSwing, pose.rightForeSwing, pose.rightHandOnCup, rightCup);

  const leftHip = plus(hip, vec(-3, 0, 0));
  const rightHip = plus(hip, vec(3, 0, 0));
  // Feet on the board sit on the deck's surface, following its height and tilt.
  const onDeck = (x: number, z: number) => placeOnBoard(pose, vec(x - pose.boardX, 1, z * 0.4));
  const freeLeft = vec(pose.leftFootX, pose.leftFootLift + pose.airY, pose.leftFootZ);
  const freeRight = vec(pose.rightFootX, pose.rightFootLift + pose.airY, pose.rightFootZ);
  const leftFoot = pose.leftFootOnBoard > 0
    ? mixVec(freeLeft, onDeck(pose.leftFootX, pose.leftFootZ), pose.leftFootOnBoard)
    : freeLeft;
  const rightFoot = pose.rightFootOnBoard > 0
    ? mixVec(freeRight, onDeck(pose.rightFootX, pose.rightFootZ), pose.rightFootOnBoard)
    : freeRight;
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
  if (guitar) thin.push(...guitar.outlines.map((outline) => line(outline)));

  // Activity props: rope through his hands, the ball, a hoop.
  const projectWorld = (point: Vec) => ({
    x: point.x - pose.shiftX,
    y: -point.y * Math.cos(cameraElevation) + point.z * Math.sin(cameraElevation)
  });
  const flat = (point: { x: number; y: number }) => `${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
  if (pose.ropeShow >= 0.5) {
    // The rope's loop turns around his middle: over the head at the top, slapping the floor at
    // the bottom. It bellies out round between the hands, with a little lag at the tips.
    const turn = 2 * Math.PI * pose.ropePhase;
    const radius = 66;
    const middle = 63 + pose.airY * 0.3;
    const far = vec(0, middle + radius * Math.cos(turn), radius * Math.sin(turn));
    const rope = Array.from({ length: 15 }, (_, step) => {
      const along = step / 14;
      const reach = Math.sin(Math.PI * along) ** 0.4;
      const between = mixVec(left.hand, right.hand, along);
      const point = mixVec(between, vec(between.x, far.y, far.z), reach);
      return vec(point.x, Math.max(0, point.y), point.z);
    });
    thin.push(line(rope));
  }
  // Face and outfit, in the head's own frame so they turn with it.
  const onHead = (x: number, y: number, z: number) => plus(head, headTurn(vec(x, y, z)));
  const facesCamera = (x: number, y: number, z: number) =>
    rotateY(headTurn(vec(x, y, z)), pose.yaw).z > 2;
  if (pose.mouthShow > 0.3 && facesCamera(0, -5.5, 9.6)) {
    const mouth = project(onHead(0, -5.5, 9.6));
    const open = 0.5 + 3.2 * clamp01(pose.mouthOpen);
    thin.push(
      `M${(mouth.x - 2.2).toFixed(1)} ${mouth.y.toFixed(1)} A2.2 ${(open / 2).toFixed(2)} 0 1 0 ${(mouth.x + 2.2).toFixed(1)} ${mouth.y.toFixed(1)} ` +
      `A2.2 ${(open / 2).toFixed(2)} 0 1 0 ${(mouth.x - 2.2).toFixed(1)} ${mouth.y.toFixed(1)}`
    );
  }
  if (pose.glasses >= 0.5) {
    for (const side of [-1, 1]) {
      if (!facesCamera(side * 4.2, 1.5, 10)) continue;
      thick.push(line([onHead(side * 2.4, 1.5, 10.6), onHead(side * 6, 1.5, 9.2)]));
    }
    if (facesCamera(0, 1.5, 11)) thin.push(line([onHead(-2.4, 2, 10.8), onHead(2.4, 2, 10.8)]));
  }
  const hat = Math.round(pose.hatKind);
  if (hat > 0) {
    const ring = (y: number, radius: number, steps = 14) =>
      Array.from({ length: steps + 1 }, (_, step) => {
        const angle = (Math.PI * 2 * step) / steps;
        return onHead(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      });
    const dome = (height: number, radius = 11.6, base = 3) =>
      Array.from({ length: 11 }, (_, step) => {
        const angle = (Math.PI * step) / 10;
        return onHead(Math.cos(angle) * radius, base + Math.sin(angle) * height, 0);
      });
    if (hat === 1 || hat === 2) {
      const forward = hat === 1 ? 1 : -1;
      thin.push(line(dome(9.5)));
      thick.push(line([onHead(-7, 3.5, forward * 7), onHead(0, 3, forward * 17), onHead(7, 3.5, forward * 7)]));
    } else if (hat === 3) {
      thin.push(line(dome(11)), line([onHead(-11.6, 3, 0), onHead(11.6, 3, 0)]));
      const pom = project(onHead(0, 15.5, 0));
      thin.push(`M${(pom.x + 2.6).toFixed(1)} ${pom.y.toFixed(1)} a2.6 2.6 0 1 0 -5.2 0 a2.6 2.6 0 1 0 5.2 0`);
    } else if (hat === 4) {
      thin.push(line(ring(6, 19)));
      thin.push(line([onHead(-8, 6, 0), onHead(-7.5, 16, 0), onHead(0, 13.5, 0), onHead(7.5, 16, 0), onHead(8, 6, 0)]));
    } else if (hat === 5) {
      thin.push(line(ring(4.5, 15)));
      thin.push(line([onHead(-9.5, 5, 0), onHead(-8, 13, 0), onHead(8, 13, 0), onHead(9.5, 5, 0)]));
    }
  }
  if (pose.zzz > 0.05) {
    // Little z's floating up from his head while he sleeps.
    const from = project(plus(head, vec(6, 8, 0)));
    for (let letter = 0; letter < 3; letter += 1) {
      const rise = ((pose.zzzPhase * 0.5 + letter / 3) % 1);
      const size = (2.5 + rise * 4) * pose.zzz;
      const x = from.x + 6 + rise * 14 + Math.sin((pose.zzzPhase + letter) * 2) * 2;
      const y = from.y - rise * 30;
      thin.push(
        `M${(x - size).toFixed(1)} ${(y - size).toFixed(1)} L${(x + size).toFixed(1)} ${(y - size).toFixed(1)} ` +
        `L${(x - size).toFixed(1)} ${(y + size).toFixed(1)} L${(x + size).toFixed(1)} ${(y + size).toFixed(1)}`
      );
    }
  }
  if (pose.dizzy > 0.05) {
    // Cartoon stars orbiting above his head.
    const orbit = project(plus(head, vec(0, radius + 4, 0)));
    for (let star = 0; star < 3; star += 1) {
      const angle = pose.dizzySpin + (Math.PI * 2 * star) / 3;
      const cx = orbit.x + Math.cos(angle) * 15;
      const cy = orbit.y + Math.sin(angle) * 4;
      const size = 3 * pose.dizzy;
      thin.push(
        `M${(cx - size).toFixed(1)} ${cy.toFixed(1)} L${(cx + size).toFixed(1)} ${cy.toFixed(1)} ` +
        `M${cx.toFixed(1)} ${(cy - size).toFixed(1)} L${cx.toFixed(1)} ${(cy + size).toFixed(1)}`
      );
    }
  }
  if (pose.ballShow >= 0.5) {
    thin.push(drawBall(
      ballIsLoose ? projectWorld(vec(pose.ballX, pose.ballY, pose.ballZ)) : project(ballInBody),
      Math.round(pose.ballKind),
      pose.ballSpin
    ));
  }
  if (pose.hoopShow >= 0.5) {
    const side = Math.sign(pose.hoopX) || 1;
    const rimAt = vec(pose.hoopX, pose.hoopY, 0);
    const board = pose.hoopX + side * 9.5;
    const rim = Array.from({ length: 13 }, (_, step) => {
      const angle = (Math.PI * 2 * step) / 12;
      return projectWorld(plus(rimAt, vec(Math.cos(angle) * 7.5, 0, Math.sin(angle) * 7.5)));
    });
    const flare = 0.55 + 0.3 * pose.hoopSwish;
    const net = Array.from({ length: 6 }, (_, step) => {
      const angle = (Math.PI * 2 * step) / 6 + 0.3;
      const top = plus(rimAt, vec(Math.cos(angle) * 7.5, 0, Math.sin(angle) * 7.5));
      const wiggle = Math.sin(step * 2 + pose.hoopSwish * 12) * 2 * pose.hoopSwish;
      const bottom = plus(rimAt, vec(Math.cos(angle) * 7.5 * flare + wiggle, -14, Math.sin(angle) * 7.5 * flare));
      return `M${flat(projectWorld(top))} L${flat(projectWorld(bottom))}`;
    });
    thin.push(
      `M${rim.map(flat).join(" L")}`,
      ...net,
      `M${[vec(board, pose.hoopY - 4, -11), vec(board, pose.hoopY + 18, -11), vec(board, pose.hoopY + 18, 11), vec(board, pose.hoopY - 4, 11)]
        .map((point) => flat(projectWorld(point))).join(" L")} Z`,
      `M${flat(projectWorld(vec(pose.hoopX + side * 7.5, pose.hoopY, 0)))} L${flat(projectWorld(vec(board, pose.hoopY, 0)))}`,
      `M${flat(projectWorld(vec(board + side * 4, 0, 0)))} L${flat(projectWorld(vec(board + side * 4, pose.hoopY + 8, 0)))} L${flat(projectWorld(vec(board, pose.hoopY + 8, 0)))}`
    );
  }

  if (pose.boardShow >= 0.5) {
    const board = getBoardPaths(pose, format, line);
    thin.push(board.thin);
    thick.push(board.thick);
  }

  // Ground shadow: shrinks and fades as he leaves the floor.
  const shadowCenter = project(vec(pose.hipX, 0, 0), false);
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

// Balls in screen space around their projected centre.
function drawBall(center: { x: number; y: number }, kind: number, spin: number) {
  const at = (x: number, y: number) => `${(center.x + x).toFixed(1)} ${(center.y + y).toFixed(1)}`;
  if (kind === 4) {
    // Banana peel lying open on the floor: three floppy lobes and a stalk.
    const cos = Math.cos(spin);
    const sin = Math.sin(spin) * 0.35;
    const point = (u: number, v: number) => at(u * cos - v * sin, u * sin * 0.6 + v);
    return `M${point(0, -1)} Q${point(-5, -2)} ${point(-8, 0.8)} M${point(0, -1)} Q${point(5, -2)} ${point(8, 0.6)} ` +
      `M${point(0, -1)} Q${point(1, 0)} ${point(3, 2)} M${point(0, -1)} L${point(-1, -3.5)} ` +
      `M${point(-8, 0.8)} Q${point(-3, 1.5)} ${point(0, 0.5)} Q${point(4, 1.5)} ${point(8, 0.6)}`;
  }
  if (kind === 2) {
    // Football: a pointed oval along its flight, with laces.
    const cos = Math.cos(-spin);
    const sin = Math.sin(-spin);
    const point = (u: number, v: number) => at(u * cos - v * sin, u * sin + v * cos);
    const outline = Array.from({ length: 17 }, (_, step) => {
      const angle = (Math.PI * 2 * step) / 16;
      return point(Math.cos(angle) * 6.5, Math.sin(angle) * 3.6 * (1 - 0.25 * Math.cos(angle) ** 2));
    });
    return `M${outline.join(" L")} M${point(-2.5, -1)} L${point(2.5, -1)}`;
  }
  const radius = kind === 3 ? 5 : 5.5;
  const circle = `M${at(radius, 0)} A${radius} ${radius} 0 1 0 ${at(-radius, 0)} A${radius} ${radius} 0 1 0 ${at(radius, 0)}`;
  const cos = Math.cos(spin);
  const sin = Math.sin(spin);
  if (kind === 3) {
    // Soccer ball: a pentagon patch that turns as it spins.
    const patch = Array.from({ length: 6 }, (_, step) => {
      const angle = spin + (Math.PI * 2 * step) / 5;
      return at(Math.cos(angle) * 2, Math.sin(angle) * 2);
    });
    return `${circle} M${patch.join(" L")}`;
  }
  // Basketball: one seam straight through, one curving.
  return `${circle} M${at(-radius * cos, -radius * sin)} L${at(radius * cos, radius * sin)} ` +
    `M${at(-radius * sin, radius * cos)} Q${at(cos * 2, sin * 2)} ${at(radius * sin, -radius * cos)}`;
}

type GuitarShape = { body: Array<[number, number]>; neckStart: number; neckEnd: number; extras: Array<Array<[number, number]>> };

function ellipseHalf(u: number, center: number, radiusU: number, radiusV: number) {
  const k = (u - center) / radiusU;
  return Math.abs(k) >= 1 ? 0 : radiusV * Math.sqrt(1 - k * k);
}

// Guitar outlines in guitar-local coordinates: u runs from the sound hole up the neck, v across.
function getGuitarShape(kind: number): GuitarShape {
  if (kind === 2) {
    // Electric: double-cutaway solid body, two pickups, angled headstock.
    return {
      body: [
        [-13, 0], [-12, -6], [-8, -9], [-2, -8.5], [2, -6], [5, -7.5], [8, -6.5], [6, -3.2],
        [6, 3.2], [9, 6], [11.5, 8], [7, 8.8], [3, 6.5], [-1, 8.5], [-7, 9.5], [-12, 6.5], [-13, 0]
      ],
      neckStart: 6,
      neckEnd: 33,
      extras: [
        [[-6, -3.5], [-6, 3.5]],
        [[-1.5, -3.5], [-1.5, 3.5]],
        [[-9.5, -2.5], [-9.5, 2.5]],
        [[33, -1.5], [39, -2.8], [41, 0.5], [36, 2], [33, 1.5]],
        [[-9.5, 0], [33, 0]]
      ]
    };
  }
  // Acoustic: a waisted body from two bouts, round sound hole, bridge, straight headstock.
  const top: Array<[number, number]> = [];
  for (let step = 0; step <= 24; step += 1) {
    const u = -15.5 + (27 * step) / 24;
    top.push([u, Math.max(ellipseHalf(u, -6, 9.5, 10.5), ellipseHalf(u, 5.5, 6, 7.8), 0.6)]);
  }
  const body = [...top, ...top.slice().reverse().map(([u, v]) => [u, -v] as [number, number]), top[0]];
  const hole = Array.from({ length: 11 }, (_, step) => {
    const angle = (Math.PI * 2 * step) / 10;
    return [1 + Math.cos(angle) * 3, Math.sin(angle) * 3] as [number, number];
  });
  return {
    body,
    neckStart: 11,
    neckEnd: 37,
    extras: [
      hole,
      [[-9, -3.2], [-9, 3.2]],
      [[37, -2.4], [44, -2.4], [44, 2.4], [37, 2.4]],
      [[-9, 0], [37, 0]]
    ]
  };
}

/** Guitar held against the body: neck up to his left, body on his right hip, turning with the torso. */
function getGuitar(pose: Pose, hip: Vec) {
  const show = smoothStep((pose.guitarShow - 0.3) / 0.7);
  const torso = (point: Vec) => rotateX(rotateZ(point, -pose.lean), -pose.pitch);
  const angle = 0.42 + pose.guitarNeck;
  const axis = torso(vec(-Math.cos(angle), Math.sin(angle), 0));
  const across = torso(vec(Math.sin(angle), Math.cos(angle), 0));
  const origin = plus(hip, torso(vec(3, 13, 7)));
  const size = 1.3 * show;
  const at = (u: number, v: number) => plus(origin, plus(times(axis, u * size), times(across, v * size)));
  const shape = getGuitarShape(Math.round(pose.guitarKind));

  const outlines: Vec[][] = [
    shape.body.map(([u, v]) => at(u, v)),
    [at(shape.neckStart, 1.6), at(shape.neckEnd, 1.6)],
    [at(shape.neckStart, -1.6), at(shape.neckEnd, -1.6)],
    ...shape.extras.map((extra) => extra.map(([u, v]) => at(u, v)))
  ];
  const fretAt = shape.neckStart + 2 + pose.fret * (shape.neckEnd - shape.neckStart - 4);
  return {
    show,
    outlines,
    fretHand: at(fretAt, -2),
    strumHand: at(Math.round(pose.guitarKind) === 2 ? -3.5 : 0.5, pose.strum * 4.5)
  };
}

/** A point on the board (board-local: x along the deck, y up from the deck, z across it) in the body frame. */
function placeOnBoard(pose: Pose, point: Vec) {
  return plus(
    rotateY(rotateZ(rotateX(point, pose.boardRoll), pose.boardPitch), pose.boardYaw),
    vec(pose.boardX, pose.boardLift, 0)
  );
}

function getBoardPaths(pose: Pose, format: (point: Vec) => string, line: (points: Vec[]) => string) {
  const place = (point: Vec) => placeOnBoard(pose, point);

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
