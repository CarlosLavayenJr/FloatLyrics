// Skateboarding: tricks, the riding stance, and the stationary skate session.

import {
  groundDeckLift,
  onBoardFootLift,
  clamp01,
  smoothStep,
  lerp,
  hashString,
  restPose
} from "./core";
import type { Pose, MoveContext } from "./core";

// ---------------------------------------------------------------------------
// Skateboarding

export type Trick = {
  name: string;
  /** Board rotation at air progress 0..1. */
  board: (air: number) => { roll: number; pitch: number; yaw: number };
  height: number;
  grounded?: boolean;
};

export function rotation(air: number) {
  return smoothStep((air - 0.1) / 0.65);
}

// Every trick starts with the same pop: tail snaps down, nose comes up, then levels out.
export function pop(air: number) {
  return air < 0.3 ? 0.45 * (air / 0.3) : 0.45 * (1 - smoothStep((air - 0.3) / 0.35));
}

export const tricks: Trick[] = [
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
export const trickLadder = ["ollie", "pop-shove-it", "manual", "kickflip", "heelflip", "360-shove-it", "varial-flip", "impossible", "tre-flip", "double-kickflip"];
export let unlockedTricks = trickLadder.length;

export function setUnlockedTricks(count: number) {
  unlockedTricks = Math.max(3, Math.min(trickLadder.length, Math.round(count)));
}

export function getTrickLadder() {
  return trickLadder.slice();
}

export function pickTricks(key: string, count: number) {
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

export const skateStance: Pose = {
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
export function getTrickFootwork(trick: Trick) {
  const middle = trick.board(0.5);
  const flips = trick.name !== "ollie" && !trick.grounded;
  return {
    flips,
    flick: middle.roll === 0 ? 0 : -Math.sign(middle.roll),
    scoop: middle.yaw !== 0 ? 1 : 0
  };
}

/** Airborne part of a trick, `air` running 0..1 from pop to landing. */
export function trickInAir(trick: Trick, air: number, baseHeight = 0, extraHeight = 0): Pose {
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
export function doTrick(trick: Trick, t: number, down: number): Pose {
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

export function skateSession({ seed, phrase, phraseBeat: t, down }: MoveContext): Pose {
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
