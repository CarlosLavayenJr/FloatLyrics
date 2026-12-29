import { net } from "electron";

export type TrackTempoQuery = {
  title: string;
  artist: string;
  durationMs: number;
};

type DeezerSearchTrack = {
  id: number;
  title: string;
  duration: number;
  artist?: { name?: string };
};

const deezerApi = "https://api.deezer.com";
const tempoCache = new Map<string, number | null>();
const maximumCacheEntries = 200;
const maximumBpmLookups = 4;

function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/\s*[([].*?[)\]]\s*/g, " ")
    .replace(/\s+-\s+.*$/, "")
    .replace(/feat\..*$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const response = await net.fetch(url, { headers: { Accept: "application/json" } });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

async function searchDeezer(query: string) {
  const result = await getJson<{ data?: DeezerSearchTrack[] }>(
    `${deezerApi}/search?limit=10&q=${encodeURIComponent(query)}`
  );
  return result?.data ?? [];
}

function rankMatches(candidates: DeezerSearchTrack[], query: TrackTempoQuery) {
  const title = normalize(query.title);
  const artist = normalize(query.artist.split(",")[0] ?? query.artist);
  const durationSeconds = query.durationMs / 1000;

  const scored = candidates
    .map((candidate) => {
      const durationGap = Math.abs(candidate.duration - durationSeconds);
      const titleMatches = normalize(candidate.title) === title;
      const artistMatches = normalize(candidate.artist?.name ?? "").includes(artist);
      const score = (titleMatches ? 0 : 20) + (artistMatches ? 0 : 30) + Math.min(durationGap, 30);
      return { candidate, durationGap, score };
    })
    .filter(({ durationGap, score }) => durationGap <= 8 && score < 30)
    .sort((a, b) => a.score - b.score);

  return scored.map(({ candidate }) => candidate);
}

// Spotify retired audio-features (tempo) for new apps, so BPM comes from Deezer's public API.
export async function getTrackTempo(query: TrackTempoQuery): Promise<number | null> {
  if (!query.title || !query.artist) return null;

  const cacheKey = `${normalize(query.title)}|${normalize(query.artist)}|${Math.round(query.durationMs / 1000)}`;
  if (tempoCache.has(cacheKey)) return tempoCache.get(cacheKey) ?? null;

  const primaryArtist = query.artist.split(",")[0]?.trim() ?? query.artist;
  let matches = rankMatches(
    await searchDeezer(`artist:"${primaryArtist}" track:"${normalize(query.title)}"`),
    query
  );
  if (matches.length === 0) {
    matches = rankMatches(await searchDeezer(`${primaryArtist} ${normalize(query.title)}`), query);
  }

  // Deezer stores BPM per release and often leaves it at 0, so try a few copies of the song.
  let bpm: number | null = null;
  for (const match of matches.slice(0, maximumBpmLookups)) {
    const track = await getJson<{ bpm?: number }>(`${deezerApi}/track/${match.id}`);
    if (typeof track?.bpm === "number" && track.bpm >= 40 && track.bpm <= 250) {
      bpm = track.bpm;
      break;
    }
  }

  if (tempoCache.size >= maximumCacheEntries) {
    const oldestKey = tempoCache.keys().next().value;
    if (oldestKey !== undefined) tempoCache.delete(oldestKey);
  }
  tempoCache.set(cacheKey, bpm);
  return bpm;
}
