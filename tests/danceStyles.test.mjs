import assert from "node:assert/strict";
import test from "node:test";
import { easterEggs, genreStyles, getDanceProfile } from "../.test-build/danceStyles.js";
import { danceMoveNames } from "../.test-build/stickFigure.js";

test("every move named in the mapping exists", () => {
  const named = [
    ...genreStyles.flatMap((style) => Object.keys(style.moves)),
    ...easterEggs.flatMap((egg) => [...Object.keys(egg.moves ?? {}), ...(egg.signature ? [egg.signature] : [])])
  ];
  for (const move of named) assert.ok(danceMoveNames.includes(move), `unknown move "${move}"`);
});

test("genres pick a style", () => {
  const profile = (genres, artist = "Someone", title = "Something") => getDanceProfile({ title, artist, genres });
  assert.match(profile(["Rap/Hip Hop"]).label, /^Hip-hop/);
  assert.match(profile(["Brazilian Music"]).label, /^Brazilian/);
  assert.match(profile(["Rock"]).label, /^Rock/);
  assert.match(profile(["Rock"], "Metallica").label, /^Metal/);
  assert.match(profile(["Asian Music"]).label, /^K-pop/);
  assert.match(profile(["Films/Games"]).label, /^Classical/);
  assert.equal(profile([]).label, "");
  assert.equal(profile(["Rock"]).weights.headbang, 4);
});

test("easter eggs win and bring their signature dance", () => {
  const ymca = getDanceProfile({ title: "Y.M.C.A.", artist: "Village People", genres: ["Pop"] });
  assert.equal(ymca.signature, "ymca");
  assert.match(ymca.label, /Easter egg/);
  assert.equal(getDanceProfile({ title: "Never Gonna Give You Up", artist: "Rick Astley", genres: [] }).signature, "rickroll");
  const tonyHawk = getDanceProfile({ title: "Superman", artist: "Goldfinger", genres: ["Rock"] });
  assert.equal(tonyHawk.travel.skate, 10);
  assert.equal(tonyHawk.weights.headbang, 4, "genre weights still apply under an easter egg");
});

test("acoustic songs get the acoustic, hard rock gets the electric", () => {
  const profile = (title, artist, genres) => getDanceProfile({ title, artist, genres });
  assert.ok(profile("Shallow (Acoustic)", "Lady Gaga", ["Pop"]).weights["acoustic-guitar"] >= 7);
  assert.ok(profile("Ho Hey", "The Lumineers", ["Alternative"]).weights["acoustic-guitar"] >= 7);
  assert.ok(profile("Highway Star", "Deep Purple", ["Rock"]).weights["electric-guitar"] >= 5);
  assert.equal(profile("Wonderwall", "Oasis", ["Rock"]).signature, "acoustic-guitar");
  assert.equal(profile("Sweet Child O' Mine", "Guns N' Roses", ["Rock"]).signature, "electric-guitar");
});

test("song sections pick the right move for the style", () => {
  const stairway = getDanceProfile({ title: "Stairway to Heaven", artist: "Led Zeppelin", genres: ["Rock"] });
  assert.equal(stairway.sections.intro, "acoustic-guitar");
  assert.equal(stairway.sections.instrumental, "guitar-solo");
  const rock = getDanceProfile({ title: "Some Rock Song", artist: "A Band", genres: ["Rock"] });
  assert.equal(rock.sections.intro, "electric-guitar");
  const electronic = getDanceProfile({ title: "Club Thing", artist: "DJ", genres: ["Dance"] });
  assert.equal(electronic.sections.instrumental, "drop");
  const sectionMoves = [...genreStyles, ...easterEggs].flatMap((entry) => Object.values(entry.sections ?? {}).flat());
  for (const move of sectionMoves) assert.ok(danceMoveNames.includes(move), `unknown section move "${move}"`);
});

test("rock breaks alternate guitar and drum solos; drum songs get the kit", () => {
  const rock = getDanceProfile({ title: "Some Rock Song", artist: "A Band", genres: ["Rock"] });
  assert.deepEqual(rock.sections.instrumental, ["guitar-solo", "drum-solo"]);
  const moby = getDanceProfile({ title: "Moby Dick", artist: "Led Zeppelin", genres: ["Rock"] });
  assert.equal(moby.sections.instrumental, "drum-solo");
});

test("easter eggs come first", async () => {
  const { describePhrase } = await import("../.test-build/stickFigure.js");
  const thriller = getDanceProfile({ title: "Thriller", artist: "Michael Jackson", genres: ["Rock"] });
  assert.equal(thriller.signature, "thriller");
  assert.deepEqual(thriller.sections, {}, "the style's solos don't apply to a signature song");
  const names = Array.from({ length: 8 }, (_, phrase) => describePhrase("Thriller|Michael Jackson", phrase * 8 + 1, 118, thriller));
  assert.equal(names.filter((name) => name === "thriller").length, 6, names.join(", "));
  assert.equal(describePhrase("Thriller|Michael Jackson", 9, 118, thriller, "instrumental"), "thriller");
  // Eggs with their own sections still use them.
  const stairway = getDanceProfile({ title: "Stairway to Heaven", artist: "Led Zeppelin", genres: ["Rock"] });
  assert.equal(stairway.sections.intro, "acoustic-guitar");
});

test("lyric cues point at real moves and called steps", () => {
  const calls = ["left", "right", "back", "hop", "stomp-right", "stomp-left", "cha-cha", "criss-cross", "low", "clap", "reverse", "knees", "lasso"];
  for (const egg of easterEggs) {
    for (const cue of egg.cues ?? []) {
      if (cue.move) assert.ok(danceMoveNames.includes(cue.move), `${egg.name}: unknown move ${cue.move}`);
      if (cue.call) assert.ok(calls.includes(cue.call), `${egg.name}: unknown call ${cue.call}`);
    }
  }
  const slide = getDanceProfile({ title: "Cha Cha Slide", artist: "DJ Casper", genres: ["Dance"] });
  const callFor = (line) => slide.cues.find((cue) => cue.words.test(line))?.call;
  assert.equal(callFor("Slide to the left"), "left");
  assert.equal(callFor("Take it back now y'all"), "back");
  assert.equal(callFor("Cha cha real smooth"), "cha-cha");
  assert.equal(callFor("Criss cross"), "criss-cross");
});

test("favourites come from the top genres and only real dances", async () => {
  const { pickFavourites } = await import("../.test-build/buddyStats.js");
  const favourites = pickFavourites({
    genres: { Rock: 40, Pop: 30, Jazz: 20, Reggae: 5 },
    genreMoves: {
      Rock: { headbang: 30, "air-guitar": 14, "travel:skate": 90 },
      Pop: { macarena: 5 },
      Reggae: { skank: 50 }
    }
  });
  assert.deepEqual(favourites, { Rock: "headbang" });
});

test("album colour picks the vivid hue and keeps it readable", async () => {
  const { pickAlbumColor } = await import("../.test-build/lib/albumColor.js");
  const pixels = [];
  for (let index = 0; index < 100; index += 1) pixels.push(...(index < 30 ? [220, 30, 40, 255] : [20, 20, 20, 255]));
  const color = pickAlbumColor(pixels, "#000000");
  assert.match(color, /^#[0-9A-F]{6}$/);
  assert.ok(parseInt(color.slice(1, 3), 16) > 180, color);
  assert.equal(pickAlbumColor(Array.from({ length: 400 }, (_, i) => (i % 4 === 3 ? 255 : 128)), "#000000"), null);
});
