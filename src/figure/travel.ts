// Crossing the screen: skipping, monkey bars, skating (push or run), and props.

import type { DanceProfile } from "../danceStyles";
import { defaultProfile } from "./moves";
import {
  groundDeckLift,
  onBoardFootLift,
  cameraElevation,
  clamp01,
  smoothStep,
  lerp,
  mirrorPose,
  hashString,
  length,
  blendPoses,
  restPose
} from "./core";
import type { Pose, Travel, MoveContext } from "./core";
import {
  pop,
  pickTricks,
  skateStance,
  trickInAir,
  doTrick
} from "./skate";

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

export const skipStartBeat = 2;
export const skipEndBeat = 6;
export const skipContact = 0.45;
export const barStartBeat = 2;
export const barEndBeat = 6.5;
export const barHeight = 146;
export const hangingAirY = 23;
export const railHeight = 16;
export const railOnBeat = 4.15;
export const railOffBeat = 4.95;
export const kickerRideBeat = 3.6;
export const kickerLaunchBeat = 4.0;
export const stanceBeat = 3.6;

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

export type SpeedRamp = { at: number; over: number; gain: number };

// Speed changes as smooth ramps; distance is their exact integral (∫ smoothstep = u³ - u⁴/2).
export function rampDistance(beat: number, ramps: SpeedRamp[]) {
  return ramps.reduce((sum, ramp) => {
    const u = clamp01((beat - ramp.at) / ramp.over);
    return sum + ramp.gain * (ramp.over * (u ** 3 - u ** 4 / 2) + Math.max(0, beat - ramp.at - ramp.over));
  }, 0);
}

// Pushing: each stroke of the planted foot adds speed. Running: he gets up to speed on foot and
// carries it onto the board. Both coast to a stop at the end.
export const pushPlantBeats = [1.65, 2.55];
export const pushRamps: SpeedRamp[] = [
  { at: pushPlantBeats[0], over: 0.45, gain: 0.55 },
  { at: pushPlantBeats[1], over: 0.45, gain: 0.45 },
  { at: 6.0, over: 0.7, gain: -1 }
];
export const runRamps: SpeedRamp[] = [{ at: 1.2, over: 0.9, gain: 1 }, { at: 6.0, over: 0.7, gain: -1 }];

export function skateFraction(phraseBeat: number, plan?: TravelPlan) {
  const ramps = plan?.launch === "run" ? runRamps : pushRamps;
  return clamp01(rampDistance(phraseBeat, ramps) / rampDistance(7.5, ramps));
}

// Monkey bars: one hand swings to the next rung per move while the other holds on.
// Hand 0 goes 0 -> 1 -> 3 -> 5..., hand 1 goes 0 -> 2 -> 4...; the body hangs between them.
export function getBarHands(phraseBeat: number, moves: number) {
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

export function turnTowards(t: number) {
  return smoothStep((t - 0.6) / 0.6) * (1 - smoothStep((t - 6.6) / 0.6));
}

// Skipping, one skip per beat (or two on longer trips): step onto a foot and hop off it while
// the other knee drives up, then land on the other foot, always on the beat. He eases into it:
// the first skips are small and grow with his speed, then settle again before he stops.
export function skipFraction(phraseBeat: number) {
  const u = clamp01((phraseBeat - skipStartBeat) / (skipEndBeat - skipStartBeat));
  const accel = 0.2;
  const top = 1 / (1 - accel);
  if (u < accel) return (0.5 * top * u * u) / accel;
  if (u < 1 - accel) return 0.5 * top * accel + top * (u - accel);
  return 1 - (0.5 * top * (1 - u) ** 2) / accel;
}

export function skipAcross({ phraseBeat: t, down }: MoveContext, travel: Travel, plan: TravelPlan): Pose {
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

export function barsAcross({ phraseBeat: t, down }: MoveContext, travel: Travel, plan: TravelPlan): Pose {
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

export function skateAcross(context: MoveContext, travel: Travel, plan: TravelPlan): Pose {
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
