import assert from "node:assert/strict";
import test from "node:test";
import { getSectionAt, getSongSections } from "../.test-build/lib/sections.js";

const line = (seconds, text) => ({ timeMs: seconds * 1000, text });

test("song sections come from the lyrics: intro, chorus, instrumental break, outro", () => {
  const lines = [
    line(20, "first verse line"), line(24, "second verse line"), line(28, "we sing the hook"),
    line(32, "another verse line"), line(36, "we sing the hook"), line(40, "yet another line"),
    // 30-second gap: a solo
    line(70, "we sing the hook"), line(74, "last verse line")
  ];
  const sections = getSongSections(lines, 120000);
  assert.equal(getSectionAt(sections, 5000), "intro");
  assert.equal(getSectionAt(sections, 29000), "chorus");
  assert.equal(getSectionAt(sections, 25000), "verse");
  assert.equal(getSectionAt(sections, 55000), "instrumental");
  assert.equal(getSectionAt(sections, 100000), "outro");
});

test("too few lyrics means no structure", () => {
  assert.deepEqual(getSongSections([line(1, "a"), line(2, "b")], 60000), []);
});
