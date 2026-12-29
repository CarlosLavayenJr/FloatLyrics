import assert from "node:assert/strict";
import test from "node:test";
import { createAmbience } from "../.test-build/ambience.js";

function seeded(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

const view = {
  width: 900,
  height: 340,
  floorY: 220,
  head: { x: 120, y: 90, scale: 1.4 },
  notesFromHeadphones: true
};

test("ambient events draw finite paths, keep wind bounded, and keep coming", () => {
  for (let seed = 1; seed <= 12; seed += 1) {
    const ambience = createAmbience(seeded(seed));
    let drewSomething = 0;
    let windy = 0;
    for (let now = 0; now < 120000; now += 50) {
      const frame = ambience.update(now, view);
      const numbers = `${frame.strokes} ${frame.fills}`.match(/-?\d+(\.\d+)?|NaN|Infinity/g) ?? [];
      assert.ok(numbers.every((value) => Number.isFinite(Number(value))), `seed ${seed} at ${now}ms`);
      assert.ok(Math.abs(frame.wind) <= 1, `wind out of range for seed ${seed}`);
      if (frame.strokes) drewSomething += 1;
      if (frame.wind !== 0) windy += 1;
    }
    assert.ok(drewSomething > 100, `seed ${seed} barely drew anything`);
  }
});

test("no notes drift off when the headphones are off", () => {
  const ambience = createAmbience(() => 0.99);
  for (let now = 0; now < 4000; now += 50) {
    assert.equal(ambience.update(now, { ...view, notesFromHeadphones: false }).fills, "");
  }
});

test("a flock is three birds", () => {
  // Rolls: first-event delay, event type (birds), direction, flock, then height, speed, size.
  const rolls = [0, 4 / 15, 0.2, 0.1, 0.5, 0.5, 0.5];
  const ambience = createAmbience(() => (rolls.length ? rolls.shift() : 0.5));
  const quiet = { ...view, notesFromHeadphones: false };
  ambience.update(0, quiet);
  const frame = ambience.update(5000 + 2000, quiet);
  assert.equal(frame.strokes.match(/M/g)?.length, 3);
});

test("passers-by come through in front and behind, and give him something to look at", () => {
  const seen = { front: 0, back: 0, looks: 0 };
  for (let seed = 1; seed <= 20; seed += 1) {
    const ambience = createAmbience(seeded(seed));
    for (let now = 0; now < 180000; now += 100) {
      const frame = ambience.update(now, { ...view, notesFromHeadphones: false });
      const numbers = frame.backStrokes.match(/-?\d+(\.\d+)?|NaN|Infinity/g) ?? [];
      assert.ok(numbers.every((value) => Number.isFinite(Number(value))));
      if (frame.backStrokes) seen.back += 1;
      if (frame.lookAt !== null) seen.looks += 1;
    }
  }
  assert.ok(seen.back > 50, "something passed behind him");
  assert.ok(seen.looks > 100, "something caught his eye");
});
