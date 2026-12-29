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
  assert.ok(run("raindrops keep falling on my head").strokes.length > 200, "raindrops are rain");
  assert.equal(run("somewhere over the rainbow").strokes, "", "a rainbow brings no rain");
  assert.ok(run("somewhere over the rainbow").back.length > 100, "but it does bring a rainbow");
  assert.equal(run("nothing special here").back, "");
});

test("word stems count, near misses do not", () => {
  const effectsFor = (lyric) => lyricTriggers.filter((trigger) => trigger.words.test(lyric)).map((trigger) => trigger.effect);
  assert.deepEqual(effectsFor("raindrops"), ["rain"]);
  assert.deepEqual(effectsFor("dancing in the moonbeams"), ["moon"]);
  assert.deepEqual(effectsFor("a sunny day"), ["sun"]);
  assert.deepEqual(effectsFor("moonlight"), ["moon"]);
  assert.deepEqual(effectsFor("starlit sky"), ["stars"]);
  assert.deepEqual(effectsFor("snowflakes falling"), ["snow"]);
  assert.deepEqual(effectsFor("wildfire"), ["fire"]);
  for (const miss of ["we sung that song on sunday", "let's start again", "this season", "searching", "staring at the wall", "my brain hurts", "fireflies"]) {
    assert.deepEqual(effectsFor(miss), [], miss);
  }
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
