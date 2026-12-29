// Pose, rest pose, maths and blending shared by every part of the stick figure.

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
  /** Whole-body roll in the frontal plane around the middle of the body (headspins). */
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
  /** Sitting at a drum kit (drum solos), and how recently the crash cymbal was hit (0..1). */
  drumsShow: number;
  crashHit: number;
  /** 0 none, 1 cap, 2 backwards cap, 3 beanie, 4 cowboy hat, 5 bucket hat. */
  hatKind: number;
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

export type MoveContext = {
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

export type Move = {
  name: string;
  weight: number;
  slowOk: boolean;
  pose: (context: MoveContext) => Pose;
};

export const phraseBeats = 8;
export const envelopeBeats = 0.5;
export const standingHipHeight = 50;
export const groundDeckLift = 5;
export const onBoardFootLift = 7;
export const cameraElevation = 0.2;
export const travelStartBeat = 1.5;
export const travelEndBeat = 6.5;

/** Where the drum kit's pieces sit in the body frame, shared by the drum solo and the drawing. */
export const drumKit = {
  throneHeight: 27,
  kick: { x: 0, y: 14, z: 24, radius: 14 },
  snare: { x: -9, y: 40, z: 14, radius: 6.5 },
  highTom: { x: -5, y: 50, z: 23, radius: 5.5 },
  midTom: { x: 7, y: 50, z: 23, radius: 6 },
  floorTom: { x: 16, y: 34, z: 13, radius: 8 },
  hiHat: { x: -20, y: 52, z: 11, radius: 7 },
  crash: { x: -15, y: 70, z: 20, radius: 9 },
  ride: { x: 19, y: 63, z: 18, radius: 10 }
};

export type DrumName = Exclude<keyof typeof drumKit, "throneHeight">;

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
  drumsShow: 0,
  crashHit: 0,
  hatKind: 0,
  zzz: 0,
  zzzPhase: 0
};

export function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function smoothStep(value: number) {
  const clamped = clamp01(value);
  return clamped * clamped * (3 - 2 * clamped);
}

export function snap(value: number, sharpness = 4) {
  return Math.tanh(value * sharpness) / Math.tanh(sharpness);
}

export function lerp(from: number, to: number, amount: number) {
  return from + (to - from) * amount;
}

export function blendPoses(from: Pose, to: Pose, amount: number): Pose {
  const blended = { ...to };
  for (const key of Object.keys(to) as Array<keyof Pose>) {
    blended[key] = lerp(from[key], to[key], amount);
  }
  return blended;
}

export function mirrorPose(pose: Pose): Pose {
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

const expressiveFields: Array<keyof Pose> = ["hipX", "hipDrop", "lean", "pitch", "headTilt", "headNod"];
const leftArmFields: Array<keyof Pose> = ["leftArm", "leftElbow", "leftSwing", "leftForeSwing"];
const rightArmFields: Array<keyof Pose> = ["rightArm", "rightElbow", "rightSwing", "rightForeSwing"];

/** Whether his hands are on something (a grip, the headphones, a guitar, drums, a ball). */
export function handsBusy(pose: Pose) {
  return {
    left: pose.leftGrip > 0.01 || pose.leftHandOnCup > 0.01 || pose.leftOnBall > 0.01 || pose.guitarShow > 0.3 || pose.drumsShow > 0.5,
    right: pose.rightGrip > 0.01 || pose.rightHandOnCup > 0.01 || pose.rightOnBall > 0.01 || (pose.guitarShow > 0.3 && pose.strumHold > 0.5) || pose.drumsShow > 0.5
  };
}

/**
 * Makes a move bigger or smaller (energy, chill vs chaotic, mood) without touching anything that
 * has to line up with the world: props, grips, jumps, footwork, and hands that are holding on.
 */
export function scaleMotion(pose: Pose, amount: number): Pose {
  if (Math.abs(amount - 1) < 1e-6) return pose;
  const scaled = { ...pose };
  const scale = (fields: Array<keyof Pose>) => {
    for (const field of fields) scaled[field] = restPose[field] + (pose[field] - restPose[field]) * amount;
  };
  scale(expressiveFields);
  const busy = handsBusy(pose);
  if (!busy.left) scale(leftArmFields);
  if (!busy.right) scale(rightArmFields);
  return scaled;
}

// Hold a key pose for most of the beat, snapping into it just after the beat lands.
export function stepThrough<T>(frames: T[], phraseBeat: number, snapBeats = 0.18) {
  const index = Math.floor(phraseBeat);
  const current = frames[((index % frames.length) + frames.length) % frames.length];
  const previous = frames[(((index - 1) % frames.length) + frames.length) % frames.length];
  return { previous, current, amount: smoothStep((phraseBeat - index) / snapBeats) };
}

export function armsPose(base: Pose, arms: [number, number, number, number]): Pose {
  return { ...base, leftArm: arms[0], leftElbow: arms[1], rightArm: arms[2], rightElbow: arms[3] };
}

export function steppedArms(base: Pose, frames: Array<[number, number, number, number]>, phraseBeat: number) {
  const { previous, current, amount } = stepThrough(frames, phraseBeat);
  return blendPoses(armsPose(base, previous), armsPose(base, current), amount);
}

export function hashString(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export type Vec = { x: number; y: number; z: number };

export const vec = (x: number, y: number, z: number): Vec => ({ x, y, z });
export const plus = (a: Vec, b: Vec): Vec => vec(a.x + b.x, a.y + b.y, a.z + b.z);
export const minus = (a: Vec, b: Vec): Vec => vec(a.x - b.x, a.y - b.y, a.z - b.z);
export const times = (a: Vec, scale: number): Vec => vec(a.x * scale, a.y * scale, a.z * scale);
export const dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y + a.z * b.z;
export const length = (a: Vec) => Math.sqrt(dot(a, a));
export const mixVec = (a: Vec, b: Vec, amount: number) => plus(a, times(minus(b, a), amount));

export function rotateX(point: Vec, angle: number): Vec {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return vec(point.x, point.y * cos + point.z * sin, -point.y * sin + point.z * cos);
}

export function rotateY(point: Vec, angle: number): Vec {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return vec(point.x * cos + point.z * sin, point.y, -point.x * sin + point.z * cos);
}

export function rotateZ(point: Vec, angle: number): Vec {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return vec(point.x * cos - point.y * sin, point.x * sin + point.y * cos, point.z);
}
