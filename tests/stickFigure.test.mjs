import assert from "node:assert/strict";
import test from "node:test";
import {
  danceMoveNames,
  getDancePose,
  getMovePose,
  getStickDrawing
} from "../.test-build/stickFigure.js";

function assertFinitePath(path, label) {
  const numbers = path.match(/-?\d+(\.\d+)?|NaN|Infinity/g) ?? [];
  assert.ok(numbers.length > 0, `${label} drew nothing`);
  assert.ok(numbers.every((value) => Number.isFinite(Number(value))), `${label} has a non-finite coordinate`);
}

test("every dance move draws finite coordinates across its phrase", () => {
  for (const name of danceMoveNames) {
    for (let beat = 0; beat < 16; beat += 0.125) {
      const pose = getMovePose(name, beat);
      const drawing = getStickDrawing(pose, 1, 0);
      assertFinitePath(drawing.thin, `${name} @ ${beat}`);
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

test("only the kickflip brings out the skateboard", () => {
  for (const name of danceMoveNames) {
    const showsBoard = [0.5, 3, 5, 7].some((beat) => getMovePose(name, beat).boardShow > 0.5);
    assert.equal(showsBoard, name === "kickflip", name);
  }
});

test("move choice is deterministic per song and blends across phrase changes", () => {
  const first = getDancePose("Song|Artist", 40.3, 120, false);
  const again = getDancePose("Song|Artist", 40.3, 120, false);
  assert.deepEqual(first, again);
  const acrossBoundary = getDancePose("Song|Artist", 48.2, 120, false);
  assert.ok(Object.values(acrossBoundary).every(Number.isFinite));
});
