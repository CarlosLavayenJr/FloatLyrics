import assert from "node:assert/strict";
import test from "node:test";
import {
  danceMoveNames,
  getDancePose,
  getMovePose,
  getStickDrawing,
  getTravelFraction,
  getTravelPose,
  getTravelProps,
  getTrickPose,
  phraseBeats,
  trickNames
} from "../.test-build/stickFigure.js";

const skipPlan = { mode: "skip", spot: "plain", launch: "push", skipsPerBeat: 2, barMoves: 7 };
const barsPlan = { mode: "bars", spot: "plain", launch: "push", skipsPerBeat: 0, barMoves: 7 };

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

test("the planted foot stays put while skipping across the screen", () => {
  const travel = { direction: 1, distance: 300 };
  let previous = null;
  let checked = 0;
  for (let beat = 2.01; beat < 5.99; beat += 0.01) {
    const pose = getTravelPose(beat, travel, "preview", skipPlan);
    const bodyX = getTravelFraction(beat, skipPlan) * travel.distance;
    for (const side of ["left", "right"]) {
      const footX = bodyX + pose[`${side}FootZ`];
      const grounded = pose[`${side}FootLift`] === 0 && pose.airY === 0;
      const key = `${side}`;
      if (previous?.[key]?.grounded && grounded) {
        assert.ok(Math.abs(footX - previous[key].x) < 0.05, `${side} foot slid at beat ${beat.toFixed(2)}`);
        checked += 1;
      }
      previous = { ...previous, [key]: { x: footX, grounded } };
    }
  }
  assert.ok(checked > 40, "expected planted frames to check");
});

test("skipping lands on the beat", () => {
  const travel = { direction: -1, distance: 300 };
  for (let beat = 2.5; beat < 6; beat += 0.5) {
    assert.equal(getTravelPose(beat, travel, "preview", skipPlan).airY, 0, `airborne on beat ${beat}`);
  }
  assert.ok(Math.abs(getTravelPose(4, travel, "preview", skipPlan).yaw + Math.PI / 2) < 1e-6);
});

test("monkey bars: both hands stay on the bars while he crosses", () => {
  const travel = { direction: 1, distance: 280 };
  for (let beat = 2; beat < 6.5; beat += 0.05) {
    const pose = getTravelPose(beat, travel, "preview", barsPlan);
    assert.equal(pose.leftGrip, 1);
    assert.equal(pose.rightGrip, 1);
    assert.ok(pose.airY > 20, "hanging above the floor");
  }
  assert.equal(getTravelFraction(2, barsPlan), 0);
  assert.equal(getTravelFraction(6.5, barsPlan), 1);
  assert.ok(getTravelProps(barsPlan, travel.distance).length >= barsPlan.barMoves + 1);
});

test("rails and kickers come with props, plain skating does not", () => {
  const plan = (spot) => ({ mode: "skate", spot, skipsPerBeat: 0, barMoves: 5 });
  assert.equal(getTravelProps(plan("plain"), 400).length, 0);
  assert.ok(getTravelProps(plan("rail"), 400).length > 0);
  assert.ok(getTravelProps(plan("kicker"), 400).length > 0);
  for (const spot of ["plain", "rail", "kicker"]) {
    for (let beat = 0; beat < 8; beat += 0.05) {
      const drawing = getStickDrawing(getTravelPose(beat, { direction: 1, distance: 400 }, "p", plan(spot)), 1, 0);
      assertFinitePath(drawing.thin, `${spot} @ ${beat}`);
    }
  }
});

test("travel phrases hand over cleanly too", () => {
  const travel = { direction: 1, distance: 300 };
  for (let phrase = 1; phrase < 40; phrase += 1) {
    const boundary = phrase * phraseBeats;
    const before = getStickDrawing(getDancePose(`Song ${phrase}`, boundary - 0.01, 120, false, travel), 1, 0);
    const after = getStickDrawing(getDancePose(`Song ${phrase}`, boundary + 0.01, 120, false, travel), 1, 0);
    assert.ok(maxJointJump(before, after) < 1.5, `jump at travel phrase ${phrase}`);
  }
});

test("move choice is deterministic per song", () => {
  assert.deepEqual(
    getDancePose("Song|Artist", 40.3, 120, false),
    getDancePose("Song|Artist", 40.3, 120, false)
  );
});

test("the pose spring settles on its target and never unwinds a full turn", async () => {
  const { createPoseSpring } = await import("../.test-build/poseSpring.js");
  const spring = createPoseSpring();
  const start = getMovePose("bounce", 0);
  spring.update(start, 16);
  const target = { ...start, yaw: 2 * Math.PI - 0.05, leftArm: 2.5, leftFootLift: 9 };
  const first = spring.update(target, 16);
  assert.equal(first.leftFootLift, 9, "feet are never smoothed");
  assert.ok(Math.abs(first.yaw) < 0.1, "spin wraps to the nearest equivalent angle");
  let settled = first;
  for (let frame = 0; frame < 120; frame += 1) settled = spring.update(target, 16);
  assert.ok(Math.abs(settled.leftArm - 2.5) < 0.01);
  assert.ok(Math.abs(Math.cos(settled.yaw) - Math.cos(target.yaw)) < 0.01);
});

test("feet on the board follow the deck when it tilts", () => {
  const riding = getTrickPose("manual", 0.75);
  const drawing = getStickDrawing(riding, 0, 0);
  assertFinitePath(drawing.thin, "manual");
  assert.ok(riding.leftFootOnBoard === 1 && riding.boardPitch > 0.1);
});

test("guitars are drawn with the hands on them", () => {
  for (const name of ["acoustic-guitar", "electric-guitar"]) {
    for (let beat = 0; beat < 8; beat += 0.1) {
      const pose = getMovePose(name, beat);
      assert.equal(pose.guitarShow, 1, name);
      assertFinitePath(getStickDrawing(pose, 1, 0).thin, `${name} @ ${beat}`);
    }
  }
  assert.equal(getMovePose("acoustic-guitar", 1).guitarKind, 1);
  assert.equal(getMovePose("electric-guitar", 1).guitarKind, 2);
  assert.equal(getMovePose("bounce", 1).guitarShow, 0);
});

test("activities draw their props and face the open side", () => {
  for (const name of ["shadow-boxing", "basketball", "football", "keepy-uppy", "breakdance", "criminal-lean"]) {
    for (const room of [1, -1]) {
      for (let beat = 0; beat < 8; beat += 0.1) {
        assertFinitePath(getStickDrawing(getMovePose(name, beat, "p", room), 1, 0).thin, `${name} @ ${beat} room ${room}`);
      }
    }
  }
  assert.ok(getMovePose("basketball", 2, "p", 1).hoopX > 0);
  assert.ok(getMovePose("basketball", 2, "p", -1).hoopX < 0, "hoop goes on the open side");
  assert.ok(getMovePose("football", 4, "p", -1).ballX < 0, "throw goes to the open side");
  const shot = getMovePose("basketball", 3.7, "p", 1);
  assert.equal(shot.leftOnBall, 1);
  assert.equal(shot.rightOnBall, 1);
});

test("pushing: the push foot stays planted while the board rolls past it", () => {
  for (const launch of ["push", "run"]) {
    const plan = { mode: "skate", spot: "plain", launch, skipsPerBeat: 0, barMoves: 5 };
    const travel = { direction: 1, distance: 400 };
    let previous = null;
    let checked = 0;
    for (let beat = 1.5; beat < 3.0; beat += 0.01) {
      const pose = getTravelPose(beat, travel, "p", plan);
      const bodyX = getTravelFraction(beat, plan) * travel.distance;
      // Facing the way he goes, so his own forward axis (z) runs along the ground.
      const footX = bodyX + pose.leftFootZ * Math.sin(pose.yaw) + pose.leftFootX * Math.cos(pose.yaw);
      const planted = pose.leftFootLift === 0 && pose.leftFootOnBoard === 0 && pose.airY === 0;
      if (previous?.planted && planted && launch === "push") {
        assert.ok(Math.abs(footX - previous.x) < 0.3, `push foot slid at beat ${beat.toFixed(2)}`);
        checked += 1;
      }
      previous = { x: footX, planted };
    }
    if (launch === "push") assert.ok(checked > 30, "expected planted push frames");
    // The board holds its line along the ground while he faces forward.
    const facingForward = getTravelPose(2, travel, "p", plan);
    assert.ok(Math.abs(facingForward.yaw + facingForward.boardYaw) < 1e-9);
  }
});

test("drum solo: sat at the kit, sticks on the drums, through the whole phrase", () => {
  for (let beat = 0; beat < 8; beat += 0.05) {
    const pose = getMovePose("drum-solo", beat);
    assert.equal(pose.drumsShow, 1);
    assertFinitePath(getStickDrawing(pose, 1, 0).thin, `drums @ ${beat}`);
  }
  assert.ok(getMovePose("drum-solo", 7.1).crashHit > 0.8, "crash at the end of the phrase");
});

test("energy and mood scaling never move props, grips, or footwork", async () => {
  const { scaleMotion } = await import("../.test-build/figure/core.js");
  const { applyMood } = await import("../.test-build/figureLayers.js");
  const fixed = ["ballX", "ballY", "ballZ", "leftGrip", "rightGrip", "leftGripX", "leftGripY", "rightGripY", "guitarShow", "fret",
    "strum", "drumsShow", "airY", "shiftX", "boardLift", "boardPitch", "leftFootZ", "rightFootLift", "leftOnBall", "rightOnBall"];
  for (const [name, beat] of [["electric-guitar", 1.3], ["basketball", 3.7], ["football", 2.5], ["drum-solo", 2.4], ["acoustic-guitar", 0.6]]) {
    const pose = getMovePose(name, beat);
    for (const changed of [scaleMotion(pose, 0.6), scaleMotion(pose, 1.2), applyMood(pose, -1), applyMood(pose, 1)]) {
      for (const field of fixed) assert.equal(changed[field], pose[field], `${name}: ${field} moved`);
    }
  }
});

test("move chains flow without back-to-back repeats and stay the same per song", async () => {
  const { describePhrase } = await import("../.test-build/stickFigure.js");
  const run = () => Array.from({ length: 40 }, (_, phrase) => describePhrase("Flow|Test", phrase * 8 + 2, 120));
  const first = run();
  assert.deepEqual(run(), first, "deterministic");
  for (let index = 1; index < first.length; index += 1) assert.notEqual(first[index], first[index - 1], `repeat at phrase ${index}`);
});
