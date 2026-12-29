import assert from "node:assert/strict";
import test from "node:test";
import { actionSeconds, getActionPose, getGesturePose, getRestingPose, lyricGestures, pickGesture } from "../.test-build/figureLayers.js";
import { getMovePose, getStickDrawing, restPose } from "../.test-build/stickFigure.js";
import { sanitizeBuddySettings, defaultBuddySettings } from "../.test-build/buddySettings.js";
import { drawScenery } from "../.test-build/scenery.js";

function assertFinite(path, label) {
  const numbers = path.match(/-?\d+(\.\d+)?|NaN|Infinity/g) ?? [];
  assert.ok(numbers.every((value) => Number.isFinite(Number(value))), label);
}

test("every lyric gesture acts out cleanly and finishes", () => {
  const base = getMovePose("bounce", 1.3);
  for (const { gesture } of lyricGestures) {
    for (let seconds = 0; seconds < 1.7; seconds += 0.05) {
      assertFinite(getStickDrawing(getGesturePose(gesture, seconds, base), 1, 0).thin, `${gesture} @ ${seconds}`);
    }
    assert.equal(getGesturePose(gesture, 2, base), null);
  }
});

test("lyrics pick gestures", () => {
  assert.equal(pickGesture("call me on my cell phone"), "call");
  assert.equal(pickGesture("put your hands up"), "hands-up");
  assert.equal(pickGesture("hello from the other side"), "wave");
  assert.equal(pickGesture("nothing to act out here"), null);
});

test("between songs he idles, sits, then naps", () => {
  assert.ok(getRestingPose(2, 0).hipDrop < 5, "still standing");
  assert.ok(getRestingPose(9, 0).hipDrop > 30, "sitting down");
  const napping = getRestingPose(30, 3);
  assert.ok(napping.tilt < -1.3 && napping.zzz > 0.9, "lying down asleep");
  assertFinite(getStickDrawing(napping, 0, 0).thin, "nap drawing");
});

test("every action plays out and hands back control", () => {
  for (const name of Object.keys(actionSeconds)) {
    if (name === "flail") continue;
    for (let seconds = 0; seconds < actionSeconds[name]; seconds += 0.05) {
      assertFinite(getStickDrawing(getActionPose(name, seconds, restPose, 1), 1, 0).thin, `${name} @ ${seconds}`);
    }
    assert.equal(getActionPose(name, actionSeconds[name] + 0.1, restPose, 1), null, name);
  }
});

test("hats draw without breaking", () => {
  for (let hat = 0; hat <= 5; hat += 1) {
    const pose = { ...getMovePose("bounce", 0.5), hatKind: hat, zzz: 1 };
    assertFinite(getStickDrawing(pose, 1, 0).thin, `hat ${hat}`);
  }
});

test("settings are cleaned up when loaded", () => {
  const settings = sanitizeBuddySettings({ chaos: 400, listen: "yes", city: "x".repeat(200), gestures: false });
  assert.equal(settings.chaos, 100);
  assert.equal(settings.listen, defaultBuddySettings.listen);
  assert.equal(settings.city.length, 80);
  assert.equal(settings.gestures, false);
});

test("every scene draws", () => {
  for (const scene of ["none", "stage", "city", "beach", "skatepark"]) {
    for (const hour of [2, 6, 13, 19]) {
      const path = drawScenery({ width: 900, floorY: 220, scene, bigMoment: true, slow: hour < 12, beat: 3.3, dancerX: 120, hour, unit: 1.4 }, 1000);
      assertFinite(path, `${scene} at ${hour}`);
    }
  }
});

test("called steps and rap hands play out cleanly", async () => {
  const { getCallPose, callSeconds, getRapHandsPose, getLineDensity, rapDensity } = await import("../.test-build/figureLayers.js");
  const base = getMovePose("bounce", 0.4);
  for (const call of ["left", "right", "back", "hop", "stomp-right", "stomp-left", "cha-cha", "criss-cross", "low", "clap", "reverse", "knees", "lasso"]) {
    for (let seconds = 0; seconds < callSeconds; seconds += 0.05) {
      assertFinite(getStickDrawing(getCallPose(call, seconds, seconds * 2, base), 1, 0).thin, `${call} @ ${seconds}`);
    }
    assert.equal(getCallPose(call, callSeconds + 0.1, 0, base), null);
  }
  for (let seconds = 0; seconds < 2; seconds += 0.05) {
    assertFinite(getStickDrawing(getRapHandsPose(base, seconds * 2, seconds, 2), 1, 0).thin, `rap @ ${seconds}`);
  }
  assert.ok(getLineDensity("I'm beginning to feel like a Rap God, Rap God, all my people from the front", 3000) > rapDensity);
  assert.ok(getLineDensity("Hello from the other side", 4000) < rapDensity);
});

test("the Macarena runs all sixteen counts and the hoedown draws", () => {
  for (let beat = 0; beat < 16; beat += 0.1) {
    assertFinite(getStickDrawing(getMovePose("macarena", beat), 1, 0).thin, `macarena @ ${beat}`);
    assertFinite(getStickDrawing(getMovePose("hoedown", beat), 1, 0).thin, `hoedown @ ${beat}`);
  }
  assert.ok(getMovePose("macarena", 15.5).airY > 8, "the jump on count 16");
  assert.equal(getMovePose("macarena", 9.5).rightGrip, 1, "hands on the hips");
});
