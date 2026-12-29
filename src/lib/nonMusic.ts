// Spotify's DJ talks between songs and reports it as a "track" (title "Up next", artist "DJ X",
// no real length); ads look similar. These aren't songs to dance to or look up.
export function isTalkingSegment(playback: { title: string; artist: string; duration_ms: number } | null) {
  if (!playback) return false;
  const artist = playback.artist.trim();
  const title = playback.title.trim();
  return (
    /^dj( x)?$/i.test(artist) ||
    /^(up next|coming up|dj)$/i.test(title) ||
    /^(advertisement|spotify)$/i.test(title) ||
    playback.duration_ms < 5000
  );
}
