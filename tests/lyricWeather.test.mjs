import assert from "node:assert/strict";
import test from "node:test";
import { createLyricWeather, lyricTriggers } from "../.test-build/lyricWeather.js";

function seeded(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

const view = (lyric) => ({ width: 900, height: 340, floorY: 220, head: { x: 120, y: 90, scale: 1.4 }, lyric, wind: 0 });

function run(lyric, ms = 3000) {
  const weather = createLyricWeather(seeded(7));
  let frame;
  for (let now = 0; now < ms; now += 16) frame = weather.update(now, view(lyric));
  return frame;
}

test("the words being sung set the weather", () => {
  assert.ok(run("standing in the rain tonight").strokes.length > 200, "rain falls");
  assert.ok(run("let it snow").strokes.length > 50, "snow falls");
  assert.ok(run("here comes the sun").back.length > 50, "the sun comes out");
  assert.equal(run("waiting for the train").strokes, "", "train is not rain");
  assert.equal(run("nothing special here").back, "");
});

test("a storm brings wind and its effects fade once the word has passed", () => {
  const weather = createLyricWeather(seeded(3));
  let windy = 0;
  for (let now = 0; now < 4000; now += 16) {
    if (weather.update(now, view("thunder and lightning")).wind !== 0) windy += 1;
  }
  assert.ok(windy > 50);
  let last;
  for (let now = 4000; now < 20000; now += 16) last = weather.update(now, view("quiet now"));
  assert.equal(last.strokes, "");
  assert.equal(last.back, "");
});

test("every trigger has a word pattern", () => {
  assert.ok(lyricTriggers.length >= 12);
  for (const trigger of lyricTriggers) assert.ok(trigger.words instanceof RegExp);
});
