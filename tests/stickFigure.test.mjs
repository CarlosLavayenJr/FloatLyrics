import assert from "node:assert/strict";
import test from "node:test";
import {
  danceMoveNames,
  getDancePose,
  getGait,
  getMovePose,
  getStickDrawing,
  getTravelFraction,
  getTravelPose,
  phraseBeats,
  trickNames
} from "../.test-build/stickFigure.js";

function assertFinitePath(path, label) {
  const numbers = path.match(/-?\d+(\.\d+)?|NaN|Infinity/g) ?? [];
  assert.ok(numbers.length > 0, `${label} drew nothing`);
  assert.ok(numbers.every((value) => Number.isFinite(Number(value))), `${label} has a non-finite coordinate`);
}

test("every dance move draws finite coordinates across its phrase", () => {
  for (const name of danceMoveNames) {
    for (let beat = 0; beat < 16; beat += 0.125) {
      const drawing = getStickDrawing(getMovePose(name, beat, `seed-${beat}`), 1, 0);
      assertFinitePath(drawing.thin, `${name} @ ${beat}`);
      assertFinitePath(drawing.shadow, `${name} shadow @ ${beat}`);
    }
  }
});

test("headphones move from the neck to the ears without breaking the outline", () => {
  const pose = getMovePose("bounce", 0);
  for (let amount = 0; amount <= 1; amount += 0.1) {
    const drawing = getStickDrawing(pose, amount, Math.min(amount, 1 - amount) * 5);
    assertFinitePath(drawing.thick, `headphones ${amount}`);
  }
});

test("only skating brings out the board, and sessions use real tricks", () => {
  for (const name of danceMoveNames) {
    const showsBoard = [0.5, 3, 5, 7].some((beat) => getMovePose(name, beat).boardShow > 0.5);
    assert.equal(showsBoard, name === "skate", name);
  }
  for (const name of ["kickflip", "heelflip", "tre-flip", "360-shove-it", "impossible", "manual"]) {
    assert.ok(trickNames.includes(name), name);
  }
});

function maxJointJump(a, b) {
  const numbers = (drawing) => drawing.thin.match(/-?\d+(\.\d+)?/g).map(Number);
  const before = numbers(a);
  const after = numbers(b);
  if (before.length !== after.length) return Infinity;
  return Math.max(...before.map((value, index) => Math.abs(value - after[index])));
}

test("moves hand over cleanly at phrase boundaries", () => {
  for (let phrase = 1; phrase < 40; phrase += 1) {
    const boundary = phrase * phraseBeats;
    const before = getStickDrawing(getDancePose("Song|Artist", boundary - 0.01, 120, false), 1, 0);
    const after = getStickDrawing(getDancePose("Song|Artist", boundary + 0.01, 120, false), 1, 0);
    assert.ok(maxJointJump(before, after) < 1.5, `jump at phrase ${phrase}`);
  }
});

test("the stance foot stays planted while walking across the screen", () => {
  const travel = { direction: 1, distance: 260 };
  const gait = getGait(travel.distance);
  let previous = null;
  let checked = 0;
  for (let beat = 2.2; beat < 5.8; beat += 0.02) {
    const pose = getTravelPose("walk", beat, travel);
    const bodyX = getTravelFraction(beat) * travel.distance;
    const footWorldX = bodyX + pose.leftFootZ;
    if (previous && pose.leftFootLift === 0 && previous.lift === 0) {
      assert.ok(Math.abs(footWorldX - previous.x) < 0.05, `left foot slid at beat ${beat.toFixed(2)}`);
      checked += 1;
    }
    previous = { x: footWorldX, lift: pose.leftFootLift };
  }
  assert.ok(checked > 20, "expected stance frames to check");
  assert.ok(gait.cycle > 0);
});

test("walking turns side-on and comes back to face the camera", () => {
  const travel = { direction: -1, distance: 300 };
  assert.ok(Math.abs(getTravelPose("walk", 4, travel).yaw + Math.PI / 2) < 1e-6);
  assert.ok(Math.abs(getTravelPose("walk", 7.5, travel).yaw) < 1e-9);
  assert.equal(getTravelFraction(1), 0);
  assert.equal(getTravelFraction(7), 1);
});

test("move choice is deterministic per song", () => {
  assert.deepEqual(
    getDancePose("Song|Artist", 40.3, 120, false),
    getDancePose("Song|Artist", 40.3, 120, false)
  );
});
