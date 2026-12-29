// What he's been up to while you listen: counts saved per machine, and the tricks he has
// "learned" so far (more unlock the longer you listen).

type StatsData = {
  listenMs: number;
  moves: Record<string, number>;
  genres: Record<string, number>;
  /** Moves danced to each genre, for his favourites. */
  genreMoves: Record<string, Record<string, number>>;
  pokes: number;
};

const storageKey = "floatlyrics.buddy-stats.v1";
const minutesPerTrick = 8;
const totalTricks = 10;

function load(): StatsData {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) ?? "null") as Partial<StatsData> | null;
    return {
      listenMs: typeof parsed?.listenMs === "number" ? parsed.listenMs : 0,
      moves: parsed?.moves && typeof parsed.moves === "object" ? parsed.moves : {},
      genres: parsed?.genres && typeof parsed.genres === "object" ? parsed.genres : {},
      genreMoves: parsed?.genreMoves && typeof parsed.genreMoves === "object" ? parsed.genreMoves : {},
      pokes: typeof parsed?.pokes === "number" ? parsed.pokes : 0
    };
  } catch {
    return { listenMs: 0, moves: {}, genres: {}, genreMoves: {}, pokes: 0 };
  }
}

function formatDuration(ms: number) {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

function top(counts: Record<string, number>) {
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
}

// Moves that aren't really dances don't count as favourites.
const notDances = /^(travel:|skate$|shadow-boxing$|basketball$|football$|keepy-uppy$|drum-solo$|guitar-solo$)/;
const favouriteAfter = 12;

/** His favourite move for each genre he's danced to a lot (the top three genres only). */
export function pickFavourites(data: Pick<StatsData, "genres" | "genreMoves">) {
  const favourites: Record<string, string> = {};
  const topGenres = Object.entries(data.genres).sort((a, b) => b[1] - a[1]).slice(0, 3);
  for (const [genre] of topGenres) {
    const best = Object.entries(data.genreMoves[genre] ?? {})
      .filter(([move, count]) => !notDances.test(move) && count >= favouriteAfter)
      .sort((a, b) => b[1] - a[1])[0];
    if (best) favourites[genre] = best[0];
  }
  return favourites;
}

export function getFavourites() {
  return pickFavourites(load());
}

export function createStats() {
  const data = load();
  let dirty = false;
  let genre = "";

  return {
    addListen(ms: number) {
      data.listenMs += ms;
      dirty = true;
    },
    addMove(name: string) {
      data.moves[name] = (data.moves[name] ?? 0) + 1;
      if (genre) {
        const counts = (data.genreMoves[genre] ??= {});
        counts[name] = (counts[name] ?? 0) + 1;
      }
      dirty = true;
    },
    addGenre(name: string) {
      genre = name;
      if (!name) return;
      data.genres[name] = (data.genres[name] ?? 0) + 1;
      dirty = true;
    },
    addPoke() {
      data.pokes += 1;
      dirty = true;
    },
    unlockedTricks() {
      return Math.min(totalTricks, 3 + Math.floor(data.listenMs / 60000 / minutesPerTrick));
    },
    save() {
      if (!dirty) return;
      dirty = false;
      try {
        localStorage.setItem(storageKey, JSON.stringify(data));
      } catch {
        // Stats are a nicety; losing them is fine.
      }
    },
    summary() {
      const moveTotal = Object.values(data.moves).reduce((sum, count) => sum + count, 0);
      const favourite = top(data.moves);
      const skating = (data.moves.skate ?? 0) + (data.moves["travel:skate"] ?? 0);
      const genre = top(data.genres);
      return [
        { label: "Listened with him", value: formatDuration(data.listenMs) },
        { label: "Moves danced", value: String(moveTotal) },
        ...(favourite ? [{ label: "Favourite move", value: favourite.replace(/^travel:/, "").replace(/-/g, " ") }] : []),
        { label: "Skate sessions", value: String(skating) },
        ...(genre ? [{ label: "Top style", value: genre }] : []),
        { label: "Tricks learned", value: `${this.unlockedTricks()} of ${totalTricks}` },
        { label: "Times poked", value: String(data.pokes) }
      ];
    }
  };
}
