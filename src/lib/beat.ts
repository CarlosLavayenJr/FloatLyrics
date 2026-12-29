import type { LyricLine } from "./lyrics";

export type BeatSource = "deezer" | "lyrics" | "default";

export type BeatGrid = {
  /** Tempo the dancer moves at, folded into a danceable range. */
  bpm: number;
  /** Tempo as reported (Deezer) or estimated (lyrics). */
  songBpm: number;
  offsetMs: number;
  source: BeatSource;
};

const defaultBpm = 84;
const minimumDanceBpm = 70;
const maximumDanceBpm = 150;

// A dancer reads 174 BPM drum & bass as an 87 BPM bounce, and 60 BPM ballads as 120.
export function foldTempo(bpm: number) {
  let folded = bpm;
  while (folded > maximumDanceBpm) folded /= 2;
  while (folded < minimumDanceBpm) folded *= 2;
  return folded;
}

function getOnsets(lines: LyricLine[]) {
  return lines
    .filter((line) => line.text.trim().length > 0)
    .map((line) => line.timeMs);
}

// Mean resultant vector of onset phases for a beat period (Rayleigh test):
// its length says how well the onsets land on a grid, its angle says where the grid sits.
function getPhaseVector(onsetsMs: number[], periodMs: number) {
  let x = 0;
  let y = 0;
  for (const onset of onsetsMs) {
    const angle = (2 * Math.PI * onset) / periodMs;
    x += Math.cos(angle);
    y += Math.sin(angle);
  }

  const count = Math.max(1, onsetsMs.length);
  return { strength: Math.hypot(x, y) / count, angle: Math.atan2(y, x) };
}

export function estimateTempoFromLyrics(lines: LyricLine[]) {
  const onsets = getOnsets(lines);
  if (onsets.length < 10) return null;

  let best = { bpm: 0, score: 0, strength: 0 };
  for (let bpm = minimumDanceBpm; bpm <= maximumDanceBpm; bpm += 0.5) {
    const { strength } = getPhaseVector(onsets, 60000 / bpm);
    // Faster grids fit sparse onsets for free, so lean towards a comfortable ~110 BPM.
    const prior = Math.exp(-((Math.log2(bpm / 110) / 0.5) ** 2));
    const score = strength * (0.75 + 0.25 * prior);
    if (score > best.score) best = { bpm, score, strength };
  }

  return best.strength >= 0.48 ? best.bpm : null;
}

export function buildBeatGrid(deezerBpm: number | null, lines: LyricLine[]): BeatGrid {
  const lyricBpm = deezerBpm ? null : estimateTempoFromLyrics(lines);
  const source: BeatSource = deezerBpm ? "deezer" : lyricBpm ? "lyrics" : "default";
  const songBpm = deezerBpm ?? lyricBpm ?? defaultBpm;
  const bpm = foldTempo(songBpm);
  const periodMs = 60000 / bpm;

  const onsets = getOnsets(lines);
  const offsetMs = onsets.length >= 4
    ? (((getPhaseVector(onsets, periodMs).angle / (2 * Math.PI)) * periodMs) + periodMs) % periodMs
    : 0;

  return { bpm, songBpm, offsetMs, source };
}

export function getBeatPosition(grid: BeatGrid, progressMs: number) {
  return (progressMs - grid.offsetMs) / (60000 / grid.bpm);
}
