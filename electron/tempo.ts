import { net } from "electron";
import { createDiskCache } from "./diskCache.js";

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
  album?: { id?: number };
};

const deezerApi = "https://api.deezer.com";
export type TrackInfo = { bpm: number | null; genres: string[] };

const infoCache = createDiskCache<TrackInfo>("track-info-cache.json", 2000);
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

// Set when a lookup couldn't reach Deezer, so an offline miss isn't remembered as "no BPM".
let networkFailed = false;

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const response = await net.fetch(url, { headers: { Accept: "application/json" } });
    if (!response.ok) {
      if (response.status >= 500 || response.status === 429) networkFailed = true;
      return null;
    }
    return (await response.json()) as T;
  } catch {
    networkFailed = true;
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

// Spotify retired audio-features (tempo) for new apps and its local app has no genre, so both
// come from Deezer's public API: BPM from the track, genres from its album.
export async function getTrackInfo(query: TrackTempoQuery): Promise<TrackInfo> {
  const empty: TrackInfo = { bpm: null, genres: [] };
  if (!query.title || !query.artist) return empty;

  const cacheKey = `${normalize(query.title)}|${normalize(query.artist)}|${Math.round(query.durationMs / 1000)}`;
  const cached = await infoCache.get(cacheKey);
  if (cached) return cached;
  networkFailed = false;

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

  // Compilations often carry no genre, so try the song's other releases too.
  let genres: string[] = [];
  const albumIds = [...new Set(matches.map((match) => match.album?.id).filter((id): id is number => typeof id === "number"))];
  for (const albumId of albumIds.slice(0, maximumBpmLookups)) {
    const album = await getJson<{ genres?: { data?: Array<{ name?: string }> } }>(`${deezerApi}/album/${albumId}`);
    genres = (album?.genres?.data ?? [])
      .map((genre) => genre.name)
      .filter((name): name is string => typeof name === "string" && name.length > 0);
    if (genres.length > 0) break;
  }

  const info = { bpm, genres };
  if (!networkFailed || bpm !== null || genres.length > 0) await infoCache.set(cacheKey, info);
  return info;
}
