import type { LyricLine } from "./lyrics";

// Song structure isn't available from Spotify or Deezer any more, so it is read off the synced
// lyrics: long gaps between lines are instrumental breaks (solos, drops), lines that keep coming
// back are the chorus.

export type SectionKind = "intro" | "verse" | "chorus" | "instrumental" | "outro";

export type SongSection = { startMs: number; endMs: number; kind: SectionKind };

const instrumentalGapMs = 9000;
const introMinimumMs = 6000;
const lineSingTimeMs = 4500;

function normalizeLine(text: string) {
  return text.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, "").replace(/\s+/g, " ").trim();
}

export function getSongSections(lines: LyricLine[], durationMs: number): SongSection[] {
  const sung = lines.filter((line) => line.text.trim().length > 0);
  if (sung.length < 4) return [];

  const counts = new Map<string, number>();
  for (const line of sung) {
    const key = normalizeLine(line.text);
    if (key.length > 3) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const repeatsNeeded = sung.length > 30 ? 3 : 2;
  const isChorus = (line: LyricLine) => (counts.get(normalizeLine(line.text)) ?? 0) >= repeatsNeeded;

  const sections: SongSection[] = [];
  const push = (startMs: number, endMs: number, kind: SectionKind) => {
    if (endMs <= startMs) return;
    const last = sections[sections.length - 1];
    if (last && last.kind === kind && Math.abs(last.endMs - startMs) < 1) last.endMs = endMs;
    else sections.push({ startMs, endMs, kind });
  };

  if (sung[0].timeMs >= introMinimumMs) push(0, sung[0].timeMs, "intro");
  else push(0, sung[0].timeMs, "verse");

  sung.forEach((line, index) => {
    const next = sung[index + 1];
    const end = next ? next.timeMs : Math.min(durationMs, line.timeMs + lineSingTimeMs);
    const gap = end - line.timeMs;
    if (next && gap >= instrumentalGapMs) {
      // Sing the line, then the band takes over until just before the next line.
      push(line.timeMs, line.timeMs + lineSingTimeMs, isChorus(line) ? "chorus" : "verse");
      push(line.timeMs + lineSingTimeMs, next.timeMs, "instrumental");
    } else {
      push(line.timeMs, end, isChorus(line) ? "chorus" : "verse");
    }
  });

  const lastEnd = sections[sections.length - 1]?.endMs ?? 0;
  if (durationMs - lastEnd > 1000) push(lastEnd, durationMs, durationMs - lastEnd >= introMinimumMs ? "outro" : "verse");
  return sections;
}

export function getSectionAt(sections: SongSection[], progressMs: number): SectionKind {
  for (const section of sections) {
    if (progressMs >= section.startMs && progressMs < section.endMs) return section.kind;
  }
  return "verse";
}
