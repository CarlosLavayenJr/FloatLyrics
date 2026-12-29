// Which moves the stick figure favours for a song. This is the one place to read or change
// the mapping; `npm run dance-styles` regenerates DANCE_STYLES.md from it.
//
// Genres come from Deezer's album genres (looked up alongside the BPM). A style's `moves`
// replace the default weights of those moves; any move not listed keeps its default weight
// (and the genre-only moves stay at 0). `travel` scales how often he skates, skips, or takes
// the monkey bars across the screen.

export type TrackInfo = {
  title: string;
  artist: string;
  genres: string[];
};

export type DanceProfile = {
  key: string;
  /** Short description for the app, e.g. "Rock: headbanging, air guitar". */
  label: string;
  weights: Record<string, number>;
  /** An easter egg's dance, done on every other phrase. */
  signature?: string;
  travel: Partial<Record<"skate" | "skip" | "bars", number>>;
};

type Style = {
  name: string;
  /** Matched against each Deezer genre name. */
  genres: RegExp;
  /** Deezer's genres are coarse (Metallica is just "Rock"), so artists and titles can hint too. */
  artists?: RegExp;
  titles?: RegExp;
  moves: Record<string, number>;
  travel?: DanceProfile["travel"];
};

type EasterEgg = {
  name: string;
  title?: RegExp;
  artist?: RegExp;
  signature?: string;
  moves?: Record<string, number>;
  travel?: DanceProfile["travel"];
};

// Checked in order; the first style whose pattern matches one of the song's genres wins.
export const genreStyles: Style[] = [
  {
    name: "Brazilian",
    genres: /brazil|samba|bossa|mpb|sertanejo|forr[oó]|pagode|ax[eé]|baile funk|funk carioca/i,
    artists: /jorge ben|sergio mendes|s[eé]rgio mendes|gilberto gil|caetano|jo[aã]o gilberto|jobim|anitta|seu jorge|marisa monte|elis regina|ludmilla|tim maia|os mutantes|bebel gilberto|ivete sangalo|pabllo vittar/i,
    titles: /ção|ções|\bnão\b|\bvocê\b|\bsaudade\b/i,
    moves: { capoeira: 6, sway: 2, clap: 2 }
  },
  {
    name: "Acoustic version",
    genres: /^acoustic$/i,
    titles: /acoustic|unplugged|stripped|mtv live|live session|in session/i,
    moves: { "acoustic-guitar": 9, sway: 3 }
  },
  {
    name: "Folk and singer-songwriter",
    genres: /folk|singer|songwriter|acoustic/i,
    artists: /mumford|lumineers|bon iver|iron & wine|jos[eé] gonz[aá]lez|damien rice|jack johnson|tracy chapman|simon & garfunkel|nick drake|passenger|vance joy|ben howard|fleet foxes|the head and the heart|noah kahan|gregory alan isakov|ray lamontagne|jason mraz|sufjan stevens|phoebe bridgers|ed sheeran/i,
    moves: { "acoustic-guitar": 7, sway: 3, clap: 1 },
    travel: { skip: 1.5 }
  },
  {
    name: "Metal",
    genres: /metal|hardcore/i,
    artists: /metallica|slayer|iron maiden|megadeth|slipknot|system of a down|pantera|black sabbath|judas priest|motörhead|motorhead|tool|lamb of god|gojira|mastodon|korn|rammstein|avenged sevenfold|disturbed|sepultura|dio\b/i,
    moves: { headbang: 7, "electric-guitar": 6, "air-guitar": 2, hype: 2 },
    travel: { skate: 1.5 }
  },
  {
    name: "Rock",
    genres: /rock|punk|grunge|alternative|indie/i,
    moves: { "electric-guitar": 5, headbang: 4, "air-guitar": 2, hype: 2 },
    travel: { skate: 2 }
  },
  {
    name: "Hip-hop",
    genres: /rap|hip.?hop|trap|drill|grime/i,
    moves: { "head-bop": 6, "running-man": 3, dab: 3, bounce: 3 },
    travel: { skate: 1.5 }
  },
  {
    name: "Electronic",
    genres: /electro|dance|house|techno|edm|trance|drum|dubstep|club/i,
    moves: { hype: 4, robot: 3, floss: 3, "running-man": 4, bounce: 2 }
  },
  {
    name: "K-pop",
    genres: /k-?pop|j-?pop|asian/i,
    moves: { gangnam: 4, floss: 3, disco: 2, clap: 3 }
  },
  {
    name: "Latin",
    genres: /latin|reggaeton|salsa|cumbia|bachata|merengue|mexican|tropical/i,
    moves: { macarena: 4, sway: 3, clap: 3, hype: 1 }
  },
  {
    name: "R&B and funk",
    genres: /r&b|rnb|soul|funk|disco|motown/i,
    moves: { moonwalk: 4, carlton: 3, disco: 3, sway: 2, bounce: 2 }
  },
  {
    name: "Country",
    genres: /country|bluegrass|americana/i,
    moves: { "line-dance": 6, "acoustic-guitar": 4, clap: 3, sway: 2 },
    travel: { skip: 2 }
  },
  {
    name: "Classical and film",
    genres: /classical|opera|orchestra|film|games|soundtrack|score/i,
    moves: { conductor: 8, sway: 3 },
    travel: { skate: 0.4 }
  },
  {
    name: "Jazz and blues",
    genres: /jazz|blues|swing/i,
    moves: { sway: 4, bounce: 3, "electric-guitar": 2, moonwalk: 2, conductor: 1 }
  },
  {
    name: "Reggae",
    genres: /reggae|ska|dancehall|dub\b/i,
    artists: /bob marley|peter tosh|jimmy cliff|toots|burning spear|damian marley|ub40|sean paul|shaggy|chronixx|protoje|steel pulse/i,
    moves: { sway: 5, bounce: 3, "head-bop": 2 }
  },
  {
    name: "Kids",
    genres: /kids|children/i,
    moves: { ymca: 3, macarena: 3, clap: 3, floss: 3 },
    travel: { skip: 3 }
  },
  {
    name: "Pop",
    genres: /pop/i,
    moves: { disco: 3, clap: 3, floss: 2, ymca: 1, macarena: 1 }
  }
];

// Checked before genres and layered on top of the genre style.
export const easterEggs: EasterEgg[] = [
  { name: "Y.M.C.A.", title: /y\.?\s?m\.?\s?c\.?\s?a/i, signature: "ymca" },
  { name: "Macarena", title: /macarena/i, signature: "macarena" },
  { name: "Gangnam Style", title: /gangnam/i, signature: "gangnam" },
  { name: "PSY", artist: /^psy$/i, moves: { gangnam: 6 } },
  { name: "Thriller", title: /^thriller/i, signature: "zombie", moves: { moonwalk: 4 } },
  { name: "Billie Jean / Smooth Criminal", title: /billie jean|smooth criminal/i, signature: "moonwalk" },
  { name: "Michael Jackson", artist: /michael jackson/i, moves: { moonwalk: 8, robot: 1 } },
  { name: "Robots", artist: /daft punk|kraftwerk/i, moves: { robot: 7 } },
  { name: "Rickroll", title: /never gonna give you up/i, signature: "rickroll" },
  { name: "The Carlton", title: /it'?s not unusual/i, signature: "carlton" },
  { name: "Wayne's World", title: /bohemian rhapsody/i, moves: { headbang: 7 } },
  { name: "Teen Spirit", title: /smells like teen spirit/i, moves: { headbang: 6 }, travel: { skate: 4 } },
  { name: "Eye of the Tiger", title: /eye of the tiger/i, moves: { hype: 8 }, travel: { skip: 3 } },
  {
    name: "Tony Hawk mode",
    title: /^superman$/i,
    artist: /goldfinger/i,
    moves: { skate: 10 },
    travel: { skate: 10, skip: 0, bars: 0 }
  },
  { name: "Capoeira", title: /parana[uê]|capoeira/i, signature: "capoeira" },
  {
    name: "Campfire classics",
    title: /^wonderwall|^hallelujah|^blackbird|wish you were here|tears in heaven|more than words|^fast car|^the a team|^skinny love|^creep \(acoustic/i,
    signature: "acoustic-guitar"
  },
  {
    name: "Guitar heroes",
    title: /sweet child o'? ?mine|johnny b\.? goode|smoke on the water|thunderstruck|back in black|enter sandman|highway to hell|crazy train|paranoid|eruption/i,
    signature: "electric-guitar"
  }
];

function describe(moves: Record<string, number>) {
  return Object.entries(moves)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([move]) => move.replace(/-/g, " "))
    .join(", ");
}

export function getDanceProfile(track: TrackInfo | null): DanceProfile {
  if (!track) return { key: "default", label: "", weights: {}, travel: {} };

  const style = genreStyles.find((candidate) =>
    track.genres.some((genre) => candidate.genres.test(genre)) ||
    candidate.artists?.test(track.artist) ||
    candidate.titles?.test(track.title)
  );
  const egg = easterEggs.find((candidate) =>
    (!candidate.title || candidate.title.test(track.title)) &&
    (!candidate.artist || candidate.artist.test(track.artist)) &&
    (candidate.title || candidate.artist)
  );

  const weights = { ...style?.moves, ...egg?.moves };
  const travel = { ...style?.travel, ...egg?.travel };
  const label = egg
    ? `Easter egg: ${egg.name}`
    : style
      ? `${style.name}: ${describe(style.moves)}`
      : "";
  return {
    key: `${style?.name ?? "none"}|${egg?.name ?? "none"}`,
    label,
    weights,
    signature: egg?.signature,
    travel
  };
}
