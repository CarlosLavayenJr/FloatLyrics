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

const moves = (weights = {}) =>
  Object.entries(weights)
    .sort((a, b) => b[1] - a[1])
    .map(([move, weight]) => `${move} ×${weight}`)
    .join(", ");
const travel = (weights = {}) =>
  Object.entries(weights).map(([mode, weight]) => `${mode} ×${weight}`).join(", ") || "—";
const pattern = (regex) => (regex ? `\`${regex.source.replace(/\|/g, "\\|")}\`` : "—");

const lines = [
  "# Dance styles",
  "",
  "Generated from `src/danceStyles.ts` by `npm run dance-styles`. Edit that file, not this one.",
  "",
  "Genres come from Deezer album genres. The first style that matches a genre, artist, or title wins;",
  "easter eggs are checked first and layered on top. Weights replace a move's default weight.",
  "",
  "## Genre styles",
  "",
  "| Style | Genres | Artist / title hints | Moves | Travel |",
  "| --- | --- | --- | --- | --- |",
  ...genreStyles.map((style) =>
    `| ${style.name} | ${pattern(style.genres)} | ${[style.artists, style.titles].filter(Boolean).map(pattern).join("<br>") || "—"} | ${moves(style.moves)} | ${travel(style.travel)} |`
  ),
  "",
  "## Easter eggs",
  "",
  "| Name | Title | Artist | Signature move (every other phrase) | Extra moves | Travel |",
  "| --- | --- | --- | --- | --- | --- |",
  ...easterEggs.map((egg) =>
    `| ${egg.name} | ${pattern(egg.title)} | ${pattern(egg.artist)} | ${egg.signature ?? "—"} | ${moves(egg.moves) || "—"} | ${travel(egg.travel)} |`
  ),
  ""
];
writeFileSync("DANCE_STYLES.md", lines.join("\n"));
console.log(`Wrote DANCE_STYLES.md (${genreStyles.length} styles, ${easterEggs.length} easter eggs)`);
