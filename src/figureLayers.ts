import {
  blendPoses,
  getTrickPose,
  restPose,
  smoothStep,
  type Pose
} from "./stickFigure";

// Layers on top of whatever he is dancing: acting out the lyrics, his mood, resting between
// songs, reacting to song changes, and things you make him do (click, drag, keys).

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;

// ---------------------------------------------------------------------------
// Acting out the lyrics

export type GestureName =
  | "call" | "you" | "me" | "hands-up" | "wave" | "look" | "turn-around" | "jump" | "kiss"
  | "cry" | "heart" | "money" | "clap" | "pray" | "shh" | "think" | "flex" | "point-up";

/**
 * Words that make him act. `chance` keeps common words ("you", "me", "look") from turning
 * every line into charades. Add a word here to teach him a new gesture trigger.
 */
export const lyricGestures: Array<{ gesture: GestureName; words: RegExp; chance: number }> = [
  { gesture: "call", words: /\b(call me|calling|phone|ring me|hit me up|hotline)\b/i, chance: 1 },
  { gesture: "hands-up", words: /\b(hands? up|put your hands|raise (it|them|your)|reach (for|up)|in the air)\b/i, chance: 1 },
  { gesture: "wave", words: /\b(hello|goodbye|good ?bye|bye|so long|farewell|wave|waving)\b/i, chance: 1 },
  { gesture: "turn-around", words: /\b(turn around|spin(ning)?|round and round|twirl)\b/i, chance: 1 },
  { gesture: "kiss", words: /\b(kiss(es|ing)?|mwah)\b/i, chance: 1 },
  { gesture: "cry", words: /\b(cry(ing)?|cried|tears?|weep(ing)?|sob(bing)?)\b/i, chance: 1 },
  { gesture: "clap", words: /\b(clap(ping)?|applause|hands together)\b/i, chance: 1 },
  { gesture: "shh", words: /\b(quiet|silence|silent|secret|shh+|whisper(ing)?|hush)\b/i, chance: 1 },
  { gesture: "flex", words: /\b(strong(er)?|power(ful)?|muscles?|unstoppable)\b/i, chance: 0.8 },
  { gesture: "money", words: /\b(money|cash|rich|dollars?|bands)\b/i, chance: 0.6 },
  { gesture: "heart", words: /\b(heart|hearts)\b/i, chance: 0.7 },
  { gesture: "pray", words: /\b(pray(ing)?|amen|god|lord|heaven sent)\b/i, chance: 0.6 },
  { gesture: "point-up", words: /\b(sky|skies|heaven|above|up there|stars?)\b/i, chance: 0.5 },
  { gesture: "jump", words: /\b(jump(ing)?|fly(ing)?|bounce|leap)\b/i, chance: 0.7 },
  { gesture: "think", words: /\b(think(ing)?|thought|wonder(ing)?|remember|imagine)\b/i, chance: 0.5 },
  { gesture: "look", words: /\b(look(ing)?|watch(ing)?|searching|see me)\b/i, chance: 0.35 },
  { gesture: "you", words: /\b(you|your|you're)\b/i, chance: 0.18 },
  { gesture: "me", words: /\b(me|myself|i'm|mine)\b/i, chance: 0.15 }
];

const gestureSeconds = 1.7;

function hashLine(text: string) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967295;
}

/** The gesture (if any) a lyric line calls for; deterministic per line so replays match. */
export function pickGesture(line: string): GestureName | null {
  const roll = hashLine(line);
  for (const trigger of lyricGestures) {
    if (trigger.words.test(line)) return roll < trigger.chance ? trigger.gesture : null;
  }
  return null;
}

type Point = { x: number; y: number; z: number };

function hold(pose: Pose, side: "left" | "right", point: Point, weight = 1): Pose {
  return side === "left"
    ? { ...pose, leftGripX: point.x, leftGripY: point.y, leftGripZ: point.z, leftGrip: weight }
    : { ...pose, rightGripX: point.x, rightGripY: point.y, rightGripZ: point.z, rightGrip: weight };
}

/** Arms (and a few extras) for a gesture `seconds` after it starts; null once it is over. */
export function getGesturePose(name: GestureName, seconds: number, base: Pose): Pose | null {
  if (seconds < 0 || seconds > gestureSeconds) return null;
  const amount = smoothStep(seconds / 0.25) * (1 - smoothStep((seconds - (gestureSeconds - 0.35)) / 0.35));
  const wiggle = Math.sin(seconds * 12);
  // Clear the arms of whatever the dance had them holding, then act.
  let act: Pose = { ...base, leftGrip: 0, rightGrip: 0, leftHandOnCup: 0, rightHandOnCup: 0 };

  switch (name) {
    case "call": act = hold(act, "right", { x: 12, y: 104, z: 3 }); act.headTilt = 0.25; break;
    case "you": act = hold(act, "right", { x: 15, y: 95, z: 32 }); act.headNod = 0.1; break;
    case "me": act = hold(act, "right", { x: 2, y: 86, z: 9 }); act = hold(act, "left", { x: -3, y: 84, z: 9 }); break;
    case "hands-up": act = { ...act, leftArm: 2.85, rightArm: 2.85, leftElbow: 0.15, rightElbow: 0.15, headNod: -0.3 }; break;
    case "wave": act = { ...act, rightArm: 2.5, rightElbow: 0.35 + 0.45 * wiggle }; break;
    case "look": act = hold(act, "right", { x: 4, y: 112, z: 9 }); act.headYaw = 0.6 * Math.sin(seconds * 2.5); break;
    case "turn-around": act = { ...act, yaw: base.yaw + 2 * Math.PI * smoothStep((seconds - 0.2) / 1.1) }; break;
    case "jump": act = { ...act, airY: base.airY + Math.max(0, Math.sin(Math.PI * clamp01((seconds - 0.3) / 0.7))) * 22, leftArm: 2.7, rightArm: 2.7 }; break;
    case "kiss": {
      const away = smoothStep((seconds - 0.6) / 0.5);
      act = hold(act, "right", { x: lerp(2, 10, away), y: lerp(100, 105, away), z: lerp(11, 36, away) });
      break;
    }
    case "cry":
      act = hold(act, "left", { x: -4 - wiggle, y: 106, z: 9 });
      act = hold(act, "right", { x: 4 + wiggle, y: 106, z: 9 });
      act.headNod = 0.4;
      break;
    case "heart":
      act = hold(act, "left", { x: -2.5, y: 95, z: 13 });
      act = hold(act, "right", { x: 2.5, y: 95, z: 13 });
      act.headTilt = 0.2;
      break;
    case "money": act = { ...act, rightArm: 2.2 + 0.5 * Math.max(0, wiggle), rightElbow: 0.6, rightSwing: 0.5 }; break;
    case "clap": {
      const apart = 0.5 + 0.5 * Math.cos(seconds * Math.PI * 5);
      act = hold(act, "left", { x: -1 - 6 * apart, y: 92, z: 14 });
      act = hold(act, "right", { x: 1 + 6 * apart, y: 92, z: 14 });
      break;
    }
    case "pray": act = hold(act, "left", { x: -1, y: 92, z: 11 }); act = hold(act, "right", { x: 1, y: 92, z: 11 }); act.headNod = 0.35; break;
    case "shh": act = hold(act, "right", { x: 1, y: 100, z: 12 }); act.headNod = 0.15; break;
    case "think": act = hold(act, "right", { x: 2, y: 97, z: 10 }); act.headTilt = 0.2; act.headYaw = 0.3; break;
    case "flex": act = { ...act, leftArm: 1.57, rightArm: 1.57, leftElbow: 1.7, rightElbow: 1.7, pitch: 0.05 }; break;
    case "point-up": act = { ...act, rightArm: 2.95, rightElbow: 0, headNod: -0.4 }; break;
  }
  return blendPoses(base, act, amount);
}

// ---------------------------------------------------------------------------
// Mood from the words: sad lyrics slump him, party lyrics put more bounce in him.

const sadWords = /\b(alone|lonely|cry(ing)?|tears?|goodbye|broken|miss(ing)? you|cold|dark(ness)?|lost|hurt(s|ing)?|pain|sorry|die|dying|empty|sad|blue|gone|never again|heartbreak)\b/i;
const hypeWords = /\b(party|dance|dancing|wild|jump|loud|crazy|turn (it )?up|lit|fun|celebrate|let'?s go|hands up|tonight|club|bounce)\b/i;

export function getLineMood(line: string) {
  const sad = sadWords.test(line) ? 1 : 0;
  const hype = hypeWords.test(line) ? 1 : 0;
  return hype - sad;
}

/** Leans the pose sadder (negative mood) or more hyped (positive). */
export function applyMood(pose: Pose, mood: number): Pose {
  if (Math.abs(mood) < 0.01) return pose;
  if (mood < 0) {
    const sad = -mood;
    return {
      ...blendPoses(pose, { ...restPose, hipX: pose.hipX * 0.4, airY: pose.airY * 0.3 }, sad * 0.35),
      pitch: pose.pitch + 0.16 * sad,
      headNod: pose.headNod + 0.45 * sad,
      airY: pose.airY * (1 - 0.6 * sad)
    };
  }
  return { ...pose, airY: pose.airY * (1 + 0.4 * mood), hipDrop: pose.hipDrop * (1 + 0.3 * mood), headNod: pose.headNod * (1 + 0.3 * mood) };
}

// ---------------------------------------------------------------------------
// Between songs: idle, then sit, then yawn, then lie down asleep.

export function getRestingPose(pausedSeconds: number, timeSeconds: number): Pose {
  const breath = Math.sin(timeSeconds * 1.6);
  const idle: Pose = { ...restPose, hipDrop: 1 + breath * 0.8, headNod: 0.05 + breath * 0.03 };
  if (pausedSeconds < 6) return idle;

  const sit = smoothStep((pausedSeconds - 6) / 1.4);
  // Turned three-quarters so his legs read as stretched out in front of him.
  const sitting: Pose = {
    ...restPose,
    yaw: 0.8,
    hipDrop: 38,
    pitch: -0.05 + breath * 0.02,
    leftFootX: -12,
    rightFootX: 12,
    leftFootZ: 18,
    rightFootZ: 16,
    leftFootLift: 0,
    rightFootLift: 0,
    leftArm: 0.5,
    rightArm: 0.5,
    leftSwing: 0.9,
    rightSwing: 0.9,
    leftElbow: 0.6,
    rightElbow: 0.6,
    headNod: 0.1 + breath * 0.04,
    headYaw: -0.5 + Math.sin(timeSeconds * 0.4) * 0.4
  };
  let pose = blendPoses(idle, sitting, sit);

  // A big stretch-yawn somewhere around 13 seconds in.
  if (pausedSeconds > 12 && pausedSeconds < 15.5) {
    const yawn = Math.sin(Math.PI * clamp01((pausedSeconds - 12) / 3.5));
    pose = {
      ...pose,
      leftArm: lerp(pose.leftArm, 2.9, yawn),
      rightArm: lerp(pose.rightArm, 2.9, yawn),
      leftSwing: lerp(pose.leftSwing, -0.2, yawn),
      rightSwing: lerp(pose.rightSwing, -0.2, yawn),
      headNod: lerp(pose.headNod, -0.5, yawn),
      mouthShow: 1,
      mouthOpen: yawn
    };
  }

  // Then he lies back for a nap.
  const nap = smoothStep((pausedSeconds - 18) / 2);
  if (nap > 0) {
    // Side-on so he lies along the floor rather than into it.
    pose = {
      ...pose,
      yaw: lerp(0.8, Math.PI / 2, nap),
      tilt: -1.45 * nap,
      hipDrop: lerp(38, 4, nap),
      leftFootZ: lerp(18, 6, nap),
      rightFootZ: lerp(16, 4, nap),
      leftSwing: lerp(pose.leftSwing, -0.6, nap),
      rightSwing: lerp(pose.rightSwing, -0.6, nap),
      leftArm: lerp(pose.leftArm, 2.6, nap),
      rightArm: lerp(pose.rightArm, 2.6, nap),
      leftElbow: lerp(pose.leftElbow, 2.0, nap),
      rightElbow: lerp(pose.rightElbow, 2.0, nap),
      headYaw: 0,
      zzz: nap,
      zzzPhase: timeSeconds
    };
  }
  return pose;
}

// ---------------------------------------------------------------------------
// One-off actions: reactions and things you ask for.

export type ActionName =
  | "wake" | "new-song" | "shrug" | "bow" | "high-five" | "kickflip" | "cartwheel" | "jump" | "wave" | "flail" | "land" | "yawn";

export const actionSeconds: Record<ActionName, number> = {
  wake: 1.3,
  "new-song": 1.6,
  shrug: 1.4,
  bow: 2.6,
  "high-five": 1.4,
  kickflip: 1.9,
  cartwheel: 1.5,
  jump: 1.1,
  wave: 1.6,
  flail: 1e9,
  land: 0.7,
  yawn: 2.4
};

/** Pose for an action `seconds` in; blends in and out of the dance underneath. */
export function getActionPose(name: ActionName, seconds: number, base: Pose, room: 1 | -1): Pose | null {
  const length = actionSeconds[name];
  if (seconds < 0 || seconds > length) return null;
  const amount = name === "flail" ? smoothStep(seconds / 0.15) : smoothStep(seconds / 0.2) * (1 - smoothStep((seconds - (length - 0.3)) / 0.3));
  const u = seconds / length;
  let act: Pose = { ...base, leftGrip: 0, rightGrip: 0 };

  switch (name) {
    case "wake": {
      // Startled awake: up from the floor in one hop.
      const pop = Math.sin(Math.PI * clamp01(u * 1.4));
      act = { ...restPose, airY: pop * 16, leftArm: 2.4 * pop, rightArm: 2.4 * pop, headNod: -0.3 * pop, mouthShow: 1, mouthOpen: pop };
      break;
    }
    case "new-song": {
      const hop = Math.max(0, Math.sin(Math.PI * clamp01((seconds - 0.2) / 0.6)));
      act = { ...act, headYaw: 0.6 * Math.sin(seconds * 9) * (1 - u), airY: hop * 14, rightArm: 2.5 + 0.3 * hop, rightElbow: 0.6 * (1 - hop), mouthShow: 1, mouthOpen: 0.6 * hop };
      break;
    }
    case "shrug": {
      const up = Math.sin(Math.PI * u);
      act = { ...act, leftArm: 0.9, rightArm: 0.9, leftElbow: -1.4 * up - 0.2, rightElbow: -1.4 * up - 0.2, headTilt: 0.25 * up, hipDrop: 2 };
      break;
    }
    case "bow": {
      const down = Math.sin(Math.PI * clamp01(u * 1.3));
      const wave = u > 0.65 ? Math.sin((u - 0.65) * 30) : 0;
      act = {
        ...restPose,
        pitch: 0.65 * down,
        headNod: 0.4 * down,
        rightArm: u > 0.65 ? 2.5 : 0.7,
        rightElbow: u > 0.65 ? 0.4 + 0.4 * wave : 2.0,
        rightSwing: u > 0.65 ? 0 : 0.6,
        leftArm: 0.5,
        leftSwing: -0.6 * down
      };
      break;
    }
    case "high-five": {
      const reach = Math.sin(Math.PI * clamp01(u * 1.2));
      act = { ...act, rightGripX: 8, rightGripY: 118, rightGripZ: 30, rightGrip: reach, airY: base.airY + reach * 6, mouthShow: 1, mouthOpen: 0.5 * reach };
      break;
    }
    case "kickflip": {
      // A board appears under him for one trick.
      const trick = getTrickPose("kickflip", Math.min(1.5, seconds * 0.95));
      act = trick ? { ...trick, boardShow: seconds < length - 0.25 ? 1 : 0 } : act;
      break;
    }
    case "cartwheel": {
      const turn = smoothStep(clamp01((seconds - 0.15) / 1.15));
      act = {
        ...restPose,
        bodyRoll: (turn < 1 ? -2 * Math.PI * turn : 0) * room,
        leftArm: 2.75,
        rightArm: 2.75,
        leftElbow: 0,
        rightElbow: 0,
        leftFootX: -26,
        rightFootX: 26,
        shiftX: base.shiftX + 30 * turn * room
      };
      break;
    }
    case "jump": {
      const hop = Math.sin(Math.PI * clamp01((seconds - 0.15) / 0.75));
      act = { ...act, airY: base.airY + hop * 26, hipDrop: seconds < 0.15 ? 10 : 0, leftArm: 2.7 * hop, rightArm: 2.7 * hop, leftFootLift: hop * 10, rightFootLift: hop * 10 };
      break;
    }
    case "wave": act = { ...act, rightArm: 2.5, rightElbow: 0.35 + 0.45 * Math.sin(seconds * 12), headTilt: 0.15, mouthShow: 1, mouthOpen: 0.3 }; break;
    case "flail": {
      // Being dragged around: arms and legs going everywhere.
      const kick = Math.sin(seconds * 14);
      act = {
        ...restPose,
        airY: 0,
        leftArm: 2.3 + 0.5 * Math.sin(seconds * 11),
        rightArm: 2.3 + 0.5 * Math.cos(seconds * 13),
        leftElbow: 0.6 * kick,
        rightElbow: -0.6 * kick,
        leftFootLift: 10 + 6 * kick,
        rightFootLift: 10 - 6 * kick,
        leftFootZ: 6 * kick,
        rightFootZ: -6 * kick,
        headTilt: 0.3 * Math.sin(seconds * 7),
        mouthShow: 1,
        mouthOpen: 0.8
      };
      break;
    }
    case "yawn": {
      const stretch = Math.sin(Math.PI * u);
      act = {
        ...act,
        leftArm: lerp(base.leftArm, 2.9, stretch),
        rightArm: lerp(base.rightArm, 2.9, stretch),
        leftElbow: 0.2,
        rightElbow: 0.2,
        headNod: -0.5 * stretch,
        mouthShow: 1,
        mouthOpen: stretch
      };
      break;
    }
    case "land": {
      const squash = Math.sin(Math.PI * u);
      act = { ...restPose, hipDrop: 16 * squash, pitch: 0.2 * squash, leftArm: 1.2 * squash, rightArm: 1.2 * squash };
      break;
    }
  }
  return blendPoses(base, act, amount);
}
