import assert from "node:assert/strict";
import test from "node:test";
import {
  buildBeatGrid,
  estimateTempoFromLyrics,
  foldTempo,
  getBeatPosition
} from "../.test-build/lib/beat.js";

function linesOnGrid(bpm, offsetMs, beatSteps) {
  const periodMs = 60000 / bpm;
  let beat = 0;
  return beatSteps.map((step, index) => {
    beat += step;
    return { timeMs: offsetMs + beat * periodMs, text: `line ${index}` };
  });
}

test("folds tempos into a danceable range", () => {
  assert.equal(foldTempo(174), 87);
  assert.equal(foldTempo(60), 120);
  assert.equal(foldTempo(116), 116);
});

test("estimates tempo from lyric lines that land on a beat grid", () => {
  const steps = [4, 4, 8, 4, 6, 2, 4, 8, 4, 4, 4, 8, 4, 2, 6];
  assert.equal(estimateTempoFromLyrics(linesOnGrid(120, 1300, steps)), 120);
});

test("declines to guess from too few lyric lines", () => {
  assert.equal(estimateTempoFromLyrics(linesOnGrid(120, 0, [4, 4, 4])), null);
});

test("prefers a reported BPM and aligns the beat phase to lyric onsets", () => {
  const lines = linesOnGrid(100, 250, [4, 4, 8, 4, 4, 8, 4, 4]);
  const grid = buildBeatGrid(100, lines);
  assert.equal(grid.source, "deezer");
  assert.equal(grid.songBpm, 100);
  assert.ok(Math.abs(grid.offsetMs - 250) < 1);
  assert.ok(Math.abs(getBeatPosition(grid, 250 + 600 * 3) - 3) < 1e-9);
});

test("falls back to a gentle default without tempo data", () => {
  const grid = buildBeatGrid(null, []);
  assert.equal(grid.source, "default");
  assert.equal(grid.offsetMs, 0);
});
