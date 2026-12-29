import type { Pose } from "./stickFigure";

// Follow-through for the stick figure: expressive channels chase their target pose through
// critically damped springs, so snaps soften, turns ease, and the head settles a touch late.
// Anything that has to line up with the world (feet, jump height, the board, grips) is left
// exact so nothing slides.

/** Natural frequency per channel (rad/s): higher follows more tightly. */
const stiffness: Partial<Record<keyof Pose, number>> = {
  yaw: 13,
  lean: 17,
  pitch: 17,
  hipX: 20,
  hipDrop: 26,
  headTilt: 11,
  headNod: 11,
  headYaw: 9,
  leftArm: 16,
  leftElbow: 16,
  leftSwing: 16,
  leftForeSwing: 14,
  rightArm: 16,
  rightElbow: 16,
  rightSwing: 16,
  rightForeSwing: 14,
  guitarNeck: 12,
  fret: 18
};

/** Angles that may wrap a full turn (a spin ending at 2π is the same as 0). */
const wrapping = new Set<keyof Pose>(["yaw", "leftArm", "rightArm"]);
const maximumStepMs = 8;

function wrapAngle(angle: number) {
  return angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI));
}

export function createPoseSpring() {
  let value: Partial<Record<keyof Pose, number>> | null = null;
  const velocity: Partial<Record<keyof Pose, number>> = {};

  return {
    update(target: Pose, deltaMs: number): Pose {
      if (!value) {
        value = { ...target };
        return target;
      }

      const next: Pose = { ...target };
      for (const key of Object.keys(stiffness) as Array<keyof Pose>) {
        const omega = stiffness[key] ?? 0;
        let current = value[key] ?? target[key];
        let speed = velocity[key] ?? 0;
        // Chase the nearest equivalent angle instead of unwinding a full turn.
        const goal = wrapping.has(key) ? current + wrapAngle(target[key] - current) : target[key];
        for (let elapsed = 0; elapsed < deltaMs; elapsed += maximumStepMs) {
          const step = Math.min(maximumStepMs, deltaMs - elapsed) / 1000;
          speed += (omega * omega * (goal - current) - 2 * omega * speed) * step;
          current += speed * step;
        }
        value[key] = current;
        velocity[key] = speed;
        next[key] = current;
      }
      return next;
    }
  };
}
