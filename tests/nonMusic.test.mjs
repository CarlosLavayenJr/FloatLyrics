import assert from "node:assert/strict";
import test from "node:test";
import { isTalkingSegment } from "../.test-build/lib/nonMusic.js";

const track = (title, artist, durationMs = 200000) => ({ title, artist, album: "", progress_ms: 0, duration_ms: durationMs, is_playing: true });

test("Spotify DJ segments and ads aren't songs", () => {
  assert.equal(isTalkingSegment(track("Up next", "DJ X", 0)), true);
  assert.equal(isTalkingSegment(track("Up next", "DJ X")), true);
  assert.equal(isTalkingSegment(track("Anything", "DJ")), true);
  assert.equal(isTalkingSegment(track("Advertisement", "")), true);
  assert.equal(isTalkingSegment(track("Short", "Someone", 1200)), true);
});

test("real songs, including ones by DJs, still dance", () => {
  assert.equal(isTalkingSegment(track("Howl", "Mei Semones")), false);
  assert.equal(isTalkingSegment(track("Turn Down for What", "DJ Snake, Lil Jon")), false);
  assert.equal(isTalkingSegment(track("Up Next", "Someone Else", 180000)), true, "an 'Up next' title is treated as talk");
  assert.equal(isTalkingSegment(null), false);
});
