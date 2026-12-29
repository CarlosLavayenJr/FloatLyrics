// Every dance move and activity, and how the genre style weights them.

import type { DanceProfile } from "../danceStyles";
import {
  clamp01,
  smoothStep,
  snap,
  lerp,
  blendPoses,
  mirrorPose,
  stepThrough,
  hashString,
  vec,
  length,
  mixVec,
  restPose,
  steppedArms,
  drumKit,
  standingHipHeight,
  phraseBeats
} from "./core";
import type { Pose, Move, DrumName } from "./core";
import {
  pop,
  skateSession
} from "./skate";

// ---------------------------------------------------------------------------
// Dance moves. Arm angles: 0 hangs straight down, PI/2 points out sideways, PI points
// straight up; past PI the forearm crosses back over towards the other side.

export const moves: Move[] = [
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
    pose: ({ beat, phrase, phraseBeat, down }) => {
      // The real 16 counts over two phrases: arms out, palms up, opposite shoulders, behind the
      // head, opposite hips, back pockets, three hip circles, then a jump with a quarter turn.
      const count = (((phrase % 2) + 2) % 2) * 8 + phraseBeat;
      const step = Math.floor(count);
      const into = smoothStep((count - step) / 0.25);
      type Spot = { x: number; y: number; z: number } | "out" | "up" | "rest";
      const right: Spot[] = ["out", "out", "up", "up", { x: -5, y: 84, z: 6 }, { x: -5, y: 84, z: 6 }, { x: 3, y: 104, z: -6 }, { x: 3, y: 104, z: -6 },
        { x: -6, y: 53, z: 9 }, { x: -6, y: 53, z: 9 }, { x: 7, y: 48, z: -6 }, { x: 7, y: 48, z: -6 }, { x: 7, y: 48, z: -6 }, { x: 7, y: 48, z: -6 }, { x: 7, y: 48, z: -6 }, { x: 7, y: 48, z: -6 }];
      const left: Spot[] = ["rest", "out", "out", "up", "up", { x: 5, y: 84, z: 6 }, { x: 5, y: 84, z: 6 }, { x: -3, y: 104, z: -6 },
        { x: -3, y: 104, z: -6 }, { x: 6, y: 53, z: 9 }, { x: 6, y: 53, z: 9 }, { x: -7, y: 48, z: -6 }, { x: -7, y: 48, z: -6 }, { x: -7, y: 48, z: -6 }, { x: -7, y: 48, z: -6 }, { x: -7, y: 48, z: -6 }];
      // Arm held straight out in front, palm down ("out") or turned up ("up").
      const reach = (spot: Spot | undefined, side: -1 | 1): Pose => {
        const pose = { ...restPose };
        if (!spot || spot === "rest") return pose;
        if (spot === "out" || spot === "up") {
          return side < 0
            ? { ...pose, leftArm: 0.25, leftSwing: 1.45, leftElbow: 0, leftForeSwing: spot === "up" ? 0.12 : 0 }
            : { ...pose, rightArm: 0.25, rightSwing: 1.45, rightElbow: 0, rightForeSwing: spot === "up" ? 0.12 : 0 };
        }
        return side < 0
          ? { ...pose, leftGripX: spot.x, leftGripY: spot.y, leftGripZ: spot.z, leftGrip: 1 }
          : { ...pose, rightGripX: spot.x, rightGripY: spot.y, rightGripZ: spot.z, rightGrip: 1 };
      };
      const arms = (index: number) => {
        const r = reach(right[Math.max(0, index)], 1);
        const l = reach(left[Math.max(0, index)], -1);
        return {
          ...r,
          leftArm: l.leftArm, leftSwing: l.leftSwing, leftElbow: l.leftElbow, leftForeSwing: l.leftForeSwing,
          leftGripX: l.leftGripX, leftGripY: l.leftGripY, leftGripZ: l.leftGripZ, leftGrip: l.leftGrip
        };
      };
      const pose = blendPoses(arms(step - 1), arms(step), into);
      const circling = step >= 12 && step < 15;
      const jump = step === 15 ? Math.sin(Math.PI * (count - 15)) : 0;
      return {
        ...pose,
        // Turned enough that arms held out in front read instead of pointing at the camera.
        yaw: 0.7 + (step === 15 ? (Math.PI / 2) * smoothStep(count - 15) : 0),
        hipX: circling ? Math.sin(2 * Math.PI * count) * 7 : 0,
        lean: circling ? Math.cos(2 * Math.PI * count) * 0.08 : 0,
        hipDrop: down * 3 + (circling ? 3 : 0),
        airY: jump * 14,
        leftFootLift: jump * 4,
        rightFootLift: jump * 4
      };
    }
  },
  {
    name: "hoedown",
    weight: 0,
    slowOk: false,
    pose: ({ beat, phraseBeat: t, down }) => {
      // Cotton Eye Joe: heel, toe, kick, stomp with thumbs in the belt, then a do-si-do turn.
      if (t >= 6) {
        const spin = smoothStep((t - 6) / 1.6);
        return {
          ...restPose,
          yaw: spin < 1 ? 2 * Math.PI * spin : 0,
          hipDrop: 4 + down * 3,
          leftGripX: 4, leftGripY: 86, leftGripZ: 8, leftGrip: 1,
          rightGripX: -4, rightGripY: 86, rightGripZ: 8, rightGrip: 1,
          leftFootLift: Math.max(0, Math.sin(2 * Math.PI * beat)) * 5,
          rightFootLift: Math.max(0, -Math.sin(2 * Math.PI * beat)) * 5
        };
      }
      const count = Math.floor(t) % 4;
      const within = t - Math.floor(t);
      const kickLeg = Math.floor(t / 4) % 2 === 0 ? "right" : "left";
      const foot = { z: 0, lift: 0 };
      if (count === 0) foot.z = 10 * smoothStep(within / 0.3);
      if (count === 1) foot.z = -8 * smoothStep(within / 0.3);
      if (count === 2) { foot.z = 12; foot.lift = 16 * Math.sin(Math.PI * Math.min(1, within / 0.6)); }
      if (count === 3) foot.lift = 6 * (1 - smoothStep(within / 0.2));
      const pose: Pose = {
        ...restPose,
        yaw: 0.3,
        hipDrop: 5 + down * 3,
        pitch: 0.06,
        headNod: down * 0.4,
        leftArm: 0.7,
        leftElbow: -1.2,
        rightArm: 0.7,
        rightElbow: -1.2,
        rightFootZ: kickLeg === "right" ? foot.z : 0,
        rightFootLift: kickLeg === "right" ? foot.lift : 0,
        leftFootZ: kickLeg === "left" ? foot.z : 0,
        leftFootLift: kickLeg === "left" ? foot.lift : 0
      };
      return pose;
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
      // Esquiva: drop low and lean away from an imaginary kick, guard up, then back into the ginga.
      const dodge = Math.sin(Math.PI * Math.min(1, Math.max(0, (phraseBeat - 6) / 1.6)));
      const flow = ginga(phraseBeat);
      return {
        ...flow,
        hipDrop: flow.hipDrop + 14 * dodge,
        lean: -0.35 * dodge,
        pitch: flow.pitch + 0.2 * dodge,
        leftArm: lerp(flow.leftArm, 2.2, dodge),
        leftElbow: lerp(flow.leftElbow, 1.6, dodge),
        rightArm: lerp(flow.rightArm, 0.5, dodge),
        rightElbow: lerp(flow.rightElbow, 0.4, dodge)
      };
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
    name: "thriller",
    weight: 0,
    slowOk: true,
    pose: ({ beat, phraseBeat: t, down }) => {
      const lurch = Math.sin(Math.PI * beat);
      const jerk = (Math.floor(beat) % 2 === 0 ? 1 : -1) * 0.35;
      // Clawed hands: elbows bent, forearms up, held out in front.
      const claws = (pose: Pose, height: number): Pose => ({
        ...pose,
        leftArm: 0.9 + height,
        rightArm: 0.9 + height,
        leftElbow: 1.9,
        rightElbow: 1.9,
        leftSwing: 0.55,
        rightSwing: 0.55,
        leftForeSwing: 0.3,
        rightForeSwing: 0.3
      });
      if (t < 2) {
        // Zombie shuffle: step, drag, sideways, head lolling, claws up.
        const step = Math.sin(Math.PI * beat);
        return claws({
          ...restPose,
          yaw: 0.35,
          shiftX: Math.sin((Math.PI * t) / 2) * 10,
          hipDrop: 6 + down * 2,
          pitch: 0.15,
          lean: step * 0.1,
          headTilt: 0.4 + 0.1 * step,
          headNod: 0.3,
          leftFootX: -12 + Math.max(0, step) * 5,
          rightFootX: 12 + Math.max(0, step) * 5,
          leftFootLift: Math.max(0, step) * 3,
          rightFootLift: 0
        }, 0.3);
      }
      if (t < 4) {
        // Shoulder shrugs, claws at the chest, the head snapping side to side on the beat.
        const shrug = Math.max(0, Math.cos(2 * Math.PI * beat));
        return claws({
          ...restPose,
          hipDrop: 4 + down * 4,
          pitch: 0.1,
          headTilt: snap(Math.cos(Math.PI * beat), 5) * 0.45,
          headNod: 0.2 - 0.25 * shrug,
          leftFootX: -14,
          rightFootX: 14
        }, 0.1 + 0.35 * shrug);
      }
      if (t < 6) {
        // The claw swipe: both hands up to one side, then raked across, alternating.
        const within = (t - 4) % 1;
        const side = Math.floor(t - 4) % 2 === 0 ? 1 : -1;
        const rake = smoothStep(within / 0.45);
        const high = 2.4 - 1.5 * rake;
        const pose: Pose = {
          ...restPose,
          hipDrop: 8 + 6 * rake,
          pitch: 0.12 + 0.12 * rake,
          lean: side * (0.22 - 0.4 * rake),
          headTilt: side * 0.25,
          leftArm: side > 0 ? 3.2 - 1.6 * rake : high,
          rightArm: side > 0 ? high : 3.2 - 1.6 * rake,
          leftElbow: 0.9,
          rightElbow: 0.9,
          leftSwing: 0.4,
          rightSwing: 0.4,
          leftFootX: -15,
          rightFootX: 15
        };
        return pose;
      }
      // The lurch: arms straight out, shuffling, head jerking on the beat.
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
    name: "drum-solo",
    weight: 0,
    slowOk: true,
    pose: ({ beat, phraseBeat: t, down }) => {
      // Groove, tom fill, building snare roll, a fill round the kit, then the crash.
      const sub = t < 4 ? 2 : 4;
      const step = Math.floor(t * sub);
      const u = t * sub - step;
      const fill: DrumName[] = ["highTom", "highTom", "midTom", "midTom", "floorTom", "floorTom", "snare", "snare"];
      const round: DrumName[] = ["snare", "highTom", "midTom", "floorTom"];
      let leftDrum: DrumName = "snare";
      let rightDrum: DrumName = "hiHat";
      let leftLift = 1;
      let rightLift = 1;
      const bounce = Math.sin(Math.PI * u);
      if (t < 2) {
        // Right hand keeps eighths on the hi-hat; left hand cracks the snare on the backbeat.
        rightLift = bounce;
        const backbeat = Math.floor(t) % 2 === 1;
        leftLift = backbeat && u < 1 ? Math.sin(Math.PI * (t % 1)) : 0.8;
      } else if (t < 7) {
        const drum = t < 4 ? fill[step % fill.length] : t < 6 ? "snare" : round[step % round.length];
        const rightTurn = step % 2 === 0;
        if (rightTurn) {
          rightDrum = drum;
          rightLift = bounce * (t >= 4 && t < 6 ? 0.55 : 1);
          leftDrum = drum === "floorTom" ? "midTom" : drum;
          leftLift = 0.7;
        } else {
          leftDrum = drum === "floorTom" ? "midTom" : drum;
          leftLift = bounce * (t >= 4 && t < 6 ? 0.55 : 1);
          rightDrum = drum;
          rightLift = 0.7;
        }
      } else {
        // Crash on both cymbals, then sticks up.
        leftDrum = "crash";
        rightDrum = "ride";
        const smash = Math.sin(Math.PI * Math.min(1, (t - 7) / 0.35));
        leftLift = smash;
        rightLift = smash;
      }
      // Hands sit behind and above the drum so the sticks reach down onto it.
      const handOver = (name: DrumName, lift: number, side: -1 | 1) => {
        const drum = drumKit[name];
        return { x: drum.x - side * 1.5, y: drum.y + 7 + lift * 11, z: drum.z - 13 };
      };
      const left = handOver(leftDrum, leftLift, -1);
      const right = handOver(rightDrum, rightLift, 1);
      const sticksUp = t > 7.55 ? Math.min(1, (t - 7.55) / 0.3) : 0;
      const kickBeat = t < 6 ? beat : beat * 2;
      return {
        ...restPose,
        drumsShow: 1,
        // Three-quarters on, so the drummer and the kit separate in depth.
        yaw: 0.55,
        crashHit: t >= 7 ? Math.max(0, 1 - (t - 7) / 1) : 0,
        hipDrop: standingHipHeight - drumKit.throneHeight - 3,
        pitch: 0.12 + 0.06 * down,
        headNod: 0.2 + down * 0.5,
        lean: (right.x + left.x) * 0.004,
        leftFootX: -14,
        leftFootZ: 8,
        leftFootLift: Math.max(0, Math.sin(Math.PI * (beat + 0.5))) * 2.5,
        rightFootX: 6,
        rightFootZ: 11,
        rightFootLift: (1 - (0.5 + 0.5 * Math.cos(2 * Math.PI * kickBeat))) * 3,
        leftGripX: left.x,
        leftGripY: left.y,
        leftGripZ: left.z,
        leftGrip: 1 - sticksUp,
        rightGripX: right.x,
        rightGripY: right.y,
        rightGripZ: right.z,
        rightGrip: 1 - sticksUp,
        leftArm: 2.7,
        rightArm: 2.7,
        leftElbow: 0.2,
        rightElbow: 0.2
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

export const defaultProfile: DanceProfile = { key: "default", label: "", weights: {}, travel: {}, sections: {}, outfit: { hat: "none" }, scene: "none", cues: [] };
export const poolCache = new Map<string, Move[]>();

// The genre style or easter egg decides how often each move comes up (danceStyles.ts).
export function getMovePool(profile: DanceProfile, slow: boolean) {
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

// How far apart two poses are, for picking a next move that flows from the last one.
function poseDistance(a: Pose, b: Pose) {
  const angle = (x: number, y: number) => {
    const turn = Math.abs(x - y) % (2 * Math.PI);
    return Math.min(turn, 2 * Math.PI - turn);
  };
  return (
    angle(a.leftArm, b.leftArm) + angle(a.rightArm, b.rightArm) +
    0.5 * (Math.abs(a.leftElbow - b.leftElbow) + Math.abs(a.rightElbow - b.rightElbow)) +
    0.5 * (Math.abs(a.leftSwing - b.leftSwing) + Math.abs(a.rightSwing - b.rightSwing)) +
    Math.abs(a.hipDrop - b.hipDrop) / 12 + Math.abs(a.airY - b.airY) / 15 + angle(a.yaw, b.yaw) +
    // Carrying straight on with the same prop reads as one long move.
    (a.guitarShow > 0.5 !== b.guitarShow > 0.5 ? 1 : 0) + (a.boardShow > 0.5 !== b.boardShow > 0.5 ? 1 : 0)
  );
}

function phraseContext(seed: string, phrase: number, phraseBeat: number) {
  const beat = phrase * phraseBeats + phraseBeat;
  return { seed, room: 1 as const, phrase, beat, phraseBeat, down: 0.5 + 0.5 * Math.cos(2 * Math.PI * beat), sway: Math.cos(Math.PI * beat) };
}

// Each song's sequence of moves, worked out once and remembered.
const chains = new Map<string, Move[]>();
const maximumChains = 24;
const maximumChainLength = 600;

export function pickMove(seed: string, phrase: number, bpm: number, profile: DanceProfile = defaultProfile) {
  // An easter egg's signature dance takes three phrases out of four.
  const signature = profile.signature ? moves.find((move) => move.name === profile.signature) : undefined;
  if (signature && ((phrase % 4) + 4) % 4 !== 3) return signature;

  const pool = getMovePool(profile, bpm < 95);
  const raw = (atPhrase: number, option = 0) => pool[hashString(`${seed}:${atPhrase}:${option}`) % pool.length];
  if (phrase < 0 || phrase >= maximumChainLength) return raw(phrase);

  const key = `${seed}|${profile.key}|${bpm < 95}`;
  let chain = chains.get(key);
  if (!chain) {
    if (chains.size >= maximumChains) chains.delete(chains.keys().next().value as string);
    chain = [];
    chains.set(key, chain);
  }
  // Extend the chain up to this phrase: of a handful of candidates (weighted by style), take
  // the one that flows best from how the previous move ends, with a little chance thrown in.
  while (chain.length <= phrase) {
    const index = chain.length;
    const previous = signature && ((index - 1) % 4 + 4) % 4 !== 3 ? signature : chain[index - 1];
    const candidates = [...new Set(Array.from({ length: 6 }, (_, option) => raw(index, option)))].filter((move) => move !== previous);
    if (!previous || candidates.length === 0) {
      chain.push(candidates[0] ?? raw(index));
      continue;
    }
    const ending = previous.pose(phraseContext(seed, index - 1, 7.6));
    let best = candidates[0];
    let bestScore = -Infinity;
    candidates.forEach((candidate, option) => {
      const opening = candidate.pose(phraseContext(seed, index, 0.4));
      const luck = (hashString(`${seed}:${index}:luck:${option}`) % 1000) / 1000;
      const score = Math.exp(-poseDistance(ending, opening) / 2) * (0.55 + 0.45 * luck);
      if (score > bestScore) {
        bestScore = score;
        best = candidate;
      }
    });
    chain.push(best);
  }
  return chain[phrase];
}
