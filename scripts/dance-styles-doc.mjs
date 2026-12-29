// Regenerates DANCE_STYLES.md from src/danceStyles.ts so the genre mapping is easy to read.
import { build } from "esbuild";
import { writeFileSync } from "node:fs";

const bundle = await build({
  entryPoints: ["src/danceStyles.ts"],
  bundle: true,
  format: "esm",
  platform: "node",
  write: false
});
const source = Buffer.from(bundle.outputFiles[0].text).toString("base64");
const { genreStyles, easterEggs } = await import(`data:text/javascript;base64,${source}`);

const weatherBundle = await build({ entryPoints: ["src/lyricWeather.ts"], bundle: true, format: "esm", platform: "node", write: false });
const { lyricTriggers } = await import(
  `data:text/javascript;base64,${Buffer.from(weatherBundle.outputFiles[0].text).toString("base64")}`
);

const moves = (weights = {}) =>
  Object.entries(weights)
    .sort((a, b) => b[1] - a[1])
    .map(([move, weight]) => `${move} ×${weight}`)
    .join(", ");
const travel = (weights = {}) =>
  Object.entries(weights).map(([mode, weight]) => `${mode} ×${weight}`).join(", ") || "—";
const sections = (map = {}) =>
  Object.entries(map).map(([part, move]) => `${part} → ${Array.isArray(move) ? move.join(" / ") : move}`).join(", ") || "—";
const outfit = (value) =>
  value?.hat && value.hat !== "none" ? value.hat : "—";
const pattern = (regex) => (regex ? `\`${regex.source.replace(/\|/g, "\\|")}\`` : "—");

const lines = [
  "# Dance styles",
  "",
  "Generated from `src/danceStyles.ts` by `npm run dance-styles`. Edit that file, not this one.",
  "",
  "Genres come from Deezer album genres. The first style that matches a genre, artist, or title wins;",
  "easter eggs are checked first and layered on top. Weights replace a move's default weight.",
  "Song sections come from the synced lyrics: long gaps between lines are instrumental breaks,",
  "lines that keep repeating are the chorus, and the time before the first and after the last line",
  "is the intro and outro. A section move takes over that phrase; choruses without one use the",
  "easter egg's signature or the style's favourite moves.",
  "",
  "## Genre styles",
  "",
  "| Style | Genres | Artist / title hints | Moves | Song sections | Outfit | Scene | Travel |",
  "| --- | --- | --- | --- | --- | --- | --- | --- |",
  ...genreStyles.map((style) =>
    `| ${style.name} | ${pattern(style.genres)} | ${[style.artists, style.titles].filter(Boolean).map(pattern).join("<br>") || "—"} | ${moves(style.moves)} | ${sections(style.sections)} | ${outfit(style.outfit)} | ${style.scene ?? "—"} | ${travel(style.travel)} |`
  ),
  "",
  "## Easter eggs",
  "",
  "| Name | Title | Artist | Signature move | Extra moves | Song sections | Lyric cues | Travel |",
  "| --- | --- | --- | --- | --- | --- | --- | --- |",
  ...easterEggs.map((egg) =>
    `| ${egg.name} | ${pattern(egg.title)} | ${pattern(egg.artist)} | ${egg.signature ?? "—"} | ${moves(egg.moves) || "—"} | ${sections(egg.sections)} | ${(egg.cues ?? []).map((cue) => `${pattern(cue.words)} → ${cue.move ?? cue.call}`).join("<br>") || "—"} | ${travel(egg.travel)} |`
  ),
  "",
  "## Lyric weather",
  "",
  "From `src/lyricWeather.ts`: when the line being sung (or the next one) has one of these words,",
  "the effect fades in and lingers about seven seconds.",
  "",
  "| Effect | Words |",
  "| --- | --- |",
  ...lyricTriggers.map((trigger) => `| ${trigger.effect} | ${pattern(trigger.words)} |`),
  ""
];
writeFileSync("DANCE_STYLES.md", lines.join("\n"));
console.log(`Wrote DANCE_STYLES.md (${genreStyles.length} styles, ${easterEggs.length} easter eggs, ${lyricTriggers.length} lyric effects)`);
