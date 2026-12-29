// Which moves the stick figure favours for a song. This is the one place to read or change
// the mapping; `npm run dance-styles` regenerates DANCE_STYLES.md from it.
//
// Genres come from Deezer's album genres (looked up alongside the BPM). A style's `moves`
// replace the default weights of those moves; any move not listed keeps its default weight
// (and the genre-only moves stay at 0). `travel` scales how often he skates, skips, or takes
// the monkey bars across the screen.

import type { SectionKind } from "./lib/sections";
import type { SceneName } from "./scenery";
import type { CallName } from "./figureLayers";

/** Words in a line that start a dance (from its first beat) or a called step, e.g. "to the left". */
export type LyricCue = { words: RegExp; move?: string; call?: CallName };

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
  /**
   * Moves for parts of the song found in the lyrics: intro, instrumental breaks, outro, chorus.
   * A list takes turns phrase by phrase (a guitar solo, then a drum solo...).
   */
  sections: Partial<Record<SectionKind, string | string[]>>;
  outfit: Outfit;
  /** The backdrop behind him (scenery.ts). */
  scene: SceneName;
  /** Lyric cues from the easter egg. */
  cues: LyricCue[];
};

export type HatName = "none" | "cap" | "backwards-cap" | "beanie" | "cowboy" | "bucket";
export type Outfit = { hat: HatName };
export const hatKinds: Record<HatName, number> = { none: 0, cap: 1, "backwards-cap": 2, beanie: 3, cowboy: 4, bucket: 5 };

type Style = {
  name: string;
  /** Matched against each Deezer genre name. */
  genres: RegExp;
  /** Deezer's genres are coarse (Metallica is just "Rock"), so artists and titles can hint too. */
  artists?: RegExp;
  titles?: RegExp;
  moves: Record<string, number>;
  travel?: DanceProfile["travel"];
  sections?: DanceProfile["sections"];
  outfit?: Partial<Outfit>;
  scene?: SceneName;
};

type EasterEgg = {
  name: string;
  title?: RegExp;
  artist?: RegExp;
  signature?: string;
  moves?: Record<string, number>;
  travel?: DanceProfile["travel"];
  sections?: DanceProfile["sections"];
  outfit?: Partial<Outfit>;
  cues?: LyricCue[];
};

// Checked in order; the first style whose genre, artist, or title pattern matches wins.
export const genreStyles: Style[] = [
  {
    name: "Acoustic version",
    outfit: { hat: "beanie" },
    sections: { intro: "acoustic-guitar", instrumental: "acoustic-guitar", outro: "acoustic-guitar" },
    genres: /^acoustic$/i,
    titles: /acoustic|unplugged|stripped|mtv live|live session|in session|live from the/i,
    moves: { "acoustic-guitar": 9, sway: 3 }
  },
  {
    name: "Brazilian",
    scene: "beach",
    sections: { instrumental: "capoeira", chorus: "samba" },
    genres: /brazil|samba|bossa|mpb|sertanejo|forr[oó]|pagode|ax[eé]|baile funk|funk carioca/i,
    artists: /jorge ben|s[eé]rgio mendes|gilberto gil|caetano|jo[aã]o gilberto|jobim|anitta|seu jorge|marisa monte|elis regina|ludmilla|tim maia|os mutantes|bebel gilberto|ivete sangalo|pabllo vittar|alceu valen[cç]a|djavan|chico buarque/i,
    titles: /ção|ções|\bnão\b|\bvocê\b|\bsaudade\b/i,
    moves: { capoeira: 6, samba: 5, sway: 2, clap: 2 }
  },
  {
    name: "Celtic",
    outfit: { hat: "cap" },
    sections: { instrumental: "riverdance", intro: "riverdance" },
    genres: /celtic|irish|scottish|gaelic/i,
    artists: /the pogues|dropkick murphys|flogging molly|the dubliners|clannad|enya|the chieftains|riverdance|celtic woman|the corrs/i,
    moves: { riverdance: 7, "line-dance": 2, clap: 2 },
    travel: { skip: 2 }
  },
  {
    name: "Russian and Eastern European",
    sections: { instrumental: "kazachok" },
    genres: /russian|ukrain|polish|balkan|slavic|hardbass|eastern europe/i,
    artists: /boney m|little big|t\.?a\.?t\.?u|leningrad|go_a|verka serduchka|goran bregovi[cć]|shantel|dj blyatman/i,
    titles: /kalinka|katyusha|korobeiniki|rasputin|cossack/i,
    moves: { kazachok: 7, hype: 2, clap: 2 }
  },
  {
    name: "Indian and Bollywood",
    sections: { instrumental: "bhangra", chorus: "bhangra" },
    genres: /indian|bollywood|bhangra|punjabi|desi|tollywood/i,
    artists: /diljit|ap dhillon|sidhu moose|daler mehndi|panjabi mc|honey singh|badshah|guru randhawa|arijit singh|a\.?\s?r\.?\s?rahman|shreya ghoshal|karan aujla|shubh\b/i,
    moves: { bhangra: 8, clap: 2, hype: 1 }
  },
  {
    name: "Afrobeats",
    scene: "beach",
    outfit: { hat: "bucket" },
    sections: { instrumental: "azonto" },
    genres: /african|afro|amapiano|highlife|naija/i,
    artists: /wizkid|burna boy|davido|tems|rema|ayra starr|asake|fireboy|ckay|tyla|mr eazi|yemi alade|fela kuti|tiwa savage|omah lay|kizz daniel/i,
    moves: { azonto: 7, bounce: 2, "two-step": 2, sway: 2 }
  },
  {
    name: "Folk and singer-songwriter",
    outfit: { hat: "beanie" },
    sections: { intro: "acoustic-guitar", instrumental: "acoustic-guitar", outro: "acoustic-guitar" },
    genres: /folk|singer|songwriter|acoustic/i,
    artists: /jack johnson|ben harper|g\.?\s?love|xavier rudd|donavon frankenreiter|matt costa|alo\b|john mayer|james taylor|cat stevens|yusuf|neil young|bob dylan|paul simon|simon & garfunkel|john denver|joni mitchell|jim croce|mumford|lumineers|bon iver|iron & wine|jos[eé] gonz[aá]lez|damien rice|tracy chapman|nick drake|passenger|vance joy|ben howard|fleet foxes|the head and the heart|noah kahan|gregory alan isakov|ray lamontagne|jason mraz|sufjan stevens|phoebe bridgers|ed sheeran|colbie caillat|kina grannis|tash sultana|dermot kennedy|hozier|zach bryan|the paper kites|of monsters and men|the tallest man on earth|angus & julia stone|novo amor|jack white acoustic/i,
    moves: { "acoustic-guitar": 7, sway: 3, clap: 1 },
    travel: { skip: 1.5 }
  },
  {
    name: "Rock and roll",
    scene: "stage",
    sections: { instrumental: "electric-guitar", chorus: "twist" },
    genres: /rock ?(&|and|n'?) ?roll|rockabilly|oldies|doo.?wop|surf/i,
    artists: /elvis presley|chuck berry|chubby checker|little richard|buddy holly|jerry lee lewis|bill haley|the beach boys|ritchie valens|eddie cochran|the everly brothers|bo diddley|fats domino/i,
    moves: { twist: 6, "electric-guitar": 3, "two-step": 2, clap: 2 },
    travel: { skip: 1.5 }
  },
  {
    name: "Ska",
    scene: "skatepark",
    outfit: { hat: "cap" },
    sections: { instrumental: "skank", intro: "skank" },
    genres: /ska\b|two.?tone/i,
    artists: /the specials|madness|reel big fish|sublime|no doubt|the mighty mighty bosstones|streetlight manifesto|less than jake|the selecter|operation ivy/i,
    moves: { skank: 7, pogo: 2, sway: 1 },
    travel: { skate: 2 }
  },
  {
    name: "Punk",
    scene: "skatepark",
    outfit: { hat: "beanie" },
    sections: { intro: "pogo", instrumental: ["guitar-solo", "drum-solo"], chorus: "pogo" },
    genres: /punk|hardcore|emo|pop.?punk|grunge/i,
    artists: /ramones|sex pistols|the clash|green day|blink-?182|sum 41|the offspring|bad religion|nofx|rancid|misfits|my chemical romance|paramore|fall out boy|the descendents|idles|turnstile/i,
    moves: { pogo: 6, headbang: 3, "electric-guitar": 3, "air-drums": 2 },
    travel: { skate: 3 }
  },
  {
    name: "Metal",
    scene: "stage",
    sections: { intro: "electric-guitar", instrumental: ["guitar-solo", "drum-solo"], outro: "guitar-solo", chorus: "headbang" },
    genres: /metal|djent|thrash/i,
    artists: /metallica|slayer|iron maiden|megadeth|slipknot|system of a down|pantera|black sabbath|judas priest|motörhead|motorhead|\btool\b|lamb of god|gojira|mastodon|korn|rammstein|avenged sevenfold|disturbed|sepultura|\bdio\b|ghost|bring me the horizon|trivium|machine head|deftones/i,
    moves: { headbang: 7, "electric-guitar": 6, "air-drums": 3, "air-guitar": 2, hype: 2 },
    travel: { skate: 1.5 }
  },
  {
    name: "Rock",
    scene: "stage",
    outfit: { hat: "cap" },
    sections: { intro: "electric-guitar", instrumental: ["guitar-solo", "drum-solo"], outro: "guitar-solo" },
    genres: /rock|alternative|indie/i,
    moves: { "electric-guitar": 5, headbang: 4, "air-drums": 3, "air-guitar": 2, hype: 2, pogo: 1 },
    travel: { skate: 2 }
  },
  {
    name: "Hip-hop",
    scene: "city",
    outfit: { hat: "backwards-cap" },
    sections: { intro: "head-bop", instrumental: "breakdance" },
    genres: /rap|hip.?hop|trap|drill|grime/i,
    moves: {
      "head-bop": 5,
      dougie: 3,
      griddy: 3,
      "milly-rock": 3,
      "whip-nae-nae": 2,
      "stanky-leg": 2,
      breakdance: 2,
      "running-man": 2,
      dab: 2,
      bounce: 2
    },
    travel: { skate: 1.5 }
  },
  {
    name: "Electronic",
    scene: "stage",
    sections: { intro: "dj-scratch", instrumental: "drop", outro: "dj-scratch" },
    genres: /electro|dance|house|techno|edm|trance|drum|dubstep|club|garage|hardstyle/i,
    moves: { shuffle: 5, "fist-pump": 4, "arm-wave": 3, "dj-scratch": 3, hype: 3, robot: 2, "running-man": 2, floss: 2 }
  },
  {
    name: "K-pop",
    scene: "stage",
    outfit: { hat: "bucket" },
    sections: { instrumental: "arm-wave", chorus: "hand-heart" },
    genres: /k-?pop|j-?pop|asian/i,
    moves: { "hand-heart": 5, "arm-wave": 3, gangnam: 3, floss: 2, disco: 2, clap: 2 }
  },
  {
    name: "Salsa and tropical",
    scene: "beach",
    sections: { instrumental: "salsa" },
    genres: /salsa|mambo|merengue|tropical|son cubano|timba/i,
    artists: /celia cruz|marc anthony|h[eé]ctor lavoe|tito puente|gloria estefan|buena vista|willie col[oó]n|rub[eé]n blades|la sonora/i,
    moves: { salsa: 7, sway: 2, clap: 2 }
  },
  {
    name: "Bachata",
    scene: "beach",
    sections: { instrumental: "bachata" },
    genres: /bachata/i,
    artists: /romeo santos|aventura|prince royce|juan luis guerra|xtreme/i,
    moves: { bachata: 7, sway: 2, salsa: 1 }
  },
  {
    name: "Latin",
    scene: "beach",
    sections: { instrumental: "salsa" },
    genres: /latin|reggaeton|cumbia|mexican|urbano|dembow/i,
    moves: { macarena: 3, bachata: 3, salsa: 2, sway: 3, clap: 2, "two-step": 2, hype: 1 }
  },
  {
    name: "R&B and funk",
    scene: "city",
    sections: { instrumental: "moonwalk" },
    genres: /r&b|rnb|soul|funk|motown|neo.?soul/i,
    moves: { "two-step": 4, moonwalk: 3, carlton: 3, disco: 2, sway: 2, vogue: 1, "arm-wave": 1 }
  },
  {
    name: "Disco",
    scene: "stage",
    sections: { instrumental: "vogue", chorus: "disco" },
    genres: /disco|boogie|nu.?disco/i,
    moves: { disco: 6, vogue: 3, "two-step": 2, "hand-heart": 1, moonwalk: 2 }
  },
  {
    name: "Country",
    scene: "none",
    outfit: { hat: "cowboy" },
    sections: { intro: "acoustic-guitar", instrumental: "acoustic-guitar", chorus: "line-dance" },
    genres: /country|bluegrass|americana|honky/i,
    moves: { "line-dance": 6, "acoustic-guitar": 4, "two-step": 3, clap: 3, sway: 2 },
    travel: { skip: 2 }
  },
  {
    name: "Classical and film",
    sections: { intro: "conductor", instrumental: "conductor", outro: "conductor" },
    genres: /classical|opera|orchestra|film|games|soundtrack|score/i,
    moves: { conductor: 8, sway: 3 },
    travel: { skate: 0.4 }
  },
  {
    name: "Jazz and blues",
    sections: { instrumental: ["drum-solo", "air-drums"] },
    genres: /jazz|blues|swing|big band/i,
    moves: { sway: 4, "two-step": 3, bounce: 2, "electric-guitar": 2, moonwalk: 2, conductor: 1 }
  },
  {
    name: "Reggae",
    scene: "beach",
    outfit: { hat: "bucket" },
    sections: { instrumental: "skank" },
    genres: /reggae|dancehall|dub\b|roots/i,
    artists: /bob marley|peter tosh|jimmy cliff|toots|burning spear|damian marley|ub40|sean paul|shaggy|chronixx|protoje|steel pulse|koffee|skip marley|stick figure|rebelution|slightly stoopid/i,
    moves: { sway: 5, bounce: 3, skank: 2, "head-bop": 2 }
  },
  {
    name: "Kids",
    outfit: { hat: "cap" },
    sections: { chorus: "chicken-dance" },
    genres: /kids|children/i,
    moves: { "chicken-dance": 4, ymca: 3, macarena: 3, clap: 3, floss: 3, sprinkler: 2 },
    travel: { skip: 3 }
  },
  {
    name: "Pop",
    scene: "stage",
    sections: { instrumental: "two-step" },
    genres: /pop/i,
    moves: { disco: 3, clap: 3, "hand-heart": 2, "two-step": 2, sprinkler: 2, floss: 2, vogue: 1, ymca: 1, macarena: 1 }
  }
];

// Checked before genres and layered on top of the genre style. Specific songs come before artists.
export const easterEggs: EasterEgg[] = [
  // Songs whose structure is the point: acoustic intros that turn into big electric solos.
  {
    name: "Stairway to Heaven",
    title: /stairway to heaven/i,
    moves: { "acoustic-guitar": 5, "electric-guitar": 4, sway: 3 },
    sections: { intro: "acoustic-guitar", instrumental: "guitar-solo", outro: "guitar-solo" }
  },
  {
    name: "Hotel California",
    title: /hotel california/i,
    moves: { "acoustic-guitar": 4, "electric-guitar": 4, sway: 3 },
    sections: { intro: "acoustic-guitar", instrumental: "guitar-solo", outro: "guitar-solo" }
  },
  {
    name: "Acoustic intros",
    title: /wish you were here|nothing else matters|fade to black|patience|more than a feeling|blackbird|tears in heaven/i,
    sections: { intro: "acoustic-guitar", instrumental: "guitar-solo" }
  },
  {
    name: "Epic outro solos",
    title: /free bird|comfortably numb|november rain|layla|while my guitar gently weeps|bohemian rhapsody/i,
    sections: { instrumental: "guitar-solo", outro: "guitar-solo" },
    moves: { headbang: 4 }
  },
  // Songs with their own dance
  { name: "Y.M.C.A.", title: /y\.?\s?m\.?\s?c\.?\s?a/i, signature: "ymca", cues: [{ words: /y\.?\s?m\.?\s?c\.?\s?a/i, move: "ymca" }] },
  { name: "Macarena", title: /macarena/i, signature: "macarena", cues: [{ words: /macarena/i, move: "macarena" }] },
  {
    name: "Gangnam Style",
    title: /gangnam|^gentleman$/i,
    signature: "gangnam",
    cues: [{ words: /gangnam style/i, move: "gangnam" }, { words: /sexy lady/i, call: "lasso" }]
  },
  { name: "Thriller", title: /^thriller/i, signature: "thriller", moves: { moonwalk: 4 } },
  { name: "Smooth Criminal", title: /smooth criminal/i, signature: "criminal-lean", moves: { moonwalk: 5 } },
  { name: "Billie Jean", title: /billie jean|beat it|bad\b.*michael/i, signature: "moonwalk" },
  { name: "Rickroll", title: /never gonna give you up/i, signature: "rickroll" },
  { name: "The Carlton", title: /it'?s not unusual/i, signature: "carlton" },
  { name: "Chicken Dance", title: /chicken dance|der ententanz|vogeltanz/i, signature: "chicken-dance" },
  { name: "The Twist", title: /^the twist$|twist and shout|let'?s twist again|la bamba/i, signature: "twist" },
  { name: "Walk Like an Egyptian", title: /walk like an egyptian/i, signature: "egyptian" },
  { name: "Single Ladies", title: /single ladies/i, signature: "single-ladies", cues: [{ words: /put a ring on it/i, move: "single-ladies" }] },
  { name: "Vogue", title: /^vogue$|^express yourself$/i, signature: "vogue" },
  { name: "Teach Me How to Dougie", title: /dougie/i, signature: "dougie" },
  { name: "Watch Me (Whip/Nae Nae)", title: /watch me.*whip|whip.*nae nae|^nae nae$/i, signature: "whip-nae-nae" },
  { name: "Milly Rock", title: /milly rock/i, signature: "milly-rock" },
  { name: "Stanky Legg", title: /stanky leg/i, signature: "stanky-leg" },
  { name: "Rasputin", title: /^rasputin|kalinka|katyusha|cossack/i, signature: "kazachok" },
  { name: "Lord of the Dance", title: /riverdance|lord of the dance|whiskey in the jar|i'?m shipping up to boston/i, signature: "riverdance" },
  { name: "Mundian To Bach Ke", title: /mundian to bach|tunak tunak|jind mahi/i, signature: "bhangra" },
  {
    name: "Cha Cha Slide",
    title: /cha cha slide/i,
    signature: "line-dance",
    cues: [
      { words: /to the left/i, call: "left" },
      { words: /to the right/i, call: "right" },
      { words: /take it back/i, call: "back" },
      { words: /one hop/i, call: "hop" },
      { words: /right foot/i, call: "stomp-right" },
      { words: /left foot/i, call: "stomp-left" },
      { words: /criss.?cross/i, call: "criss-cross" },
      { words: /how low/i, call: "low" },
      { words: /clap your hands/i, call: "clap" },
      { words: /reverse/i, call: "reverse" },
      { words: /hands on your knees/i, call: "knees" },
      { words: /cha cha/i, call: "cha-cha" }
    ]
  },
  {
    name: "Cupid Shuffle",
    title: /cupid shuffle/i,
    signature: "line-dance",
    cues: [
      { words: /to the right/i, call: "right" },
      { words: /to the left/i, call: "left" },
      { words: /kick/i, call: "stomp-right" },
      { words: /walk it/i, call: "reverse" }
    ]
  },
  { name: "Cotton Eye Joe", title: /cotton eye joe/i, signature: "hoedown" },
  { name: "Line dances", title: /achy breaky|electric slide|boot scootin|copperhead road/i, signature: "line-dance" },
  { name: "Old Town Road", title: /old town road/i, signature: "line-dance", moves: { "two-step": 4 } },
  { name: "Party Rock", title: /party rock anthem|everyday i'?m shufflin/i, signature: "shuffle" },
  { name: "Sandstorm", title: /^sandstorm|turn down for what|^pump it$|^levels$/i, signature: "fist-pump" },
  { name: "Jump Around", title: /jump around|^jump$|^kernkraft|^insomnia$/i, signature: "hype" },
  { name: "Mo Bamba", title: /mo bamba|sicko mode|goosebumps|highest in the room|^fein$/i, signature: "pogo" },
  { name: "Mr. Brightside", title: /mr\.? brightside|basket case|all the small things|american idiot/i, signature: "pogo", moves: { "air-drums": 3 } },
  { name: "We Will Rock You", title: /we will rock you/i, signature: "clap", moves: { headbang: 3 } },
  { name: "Hey Jude", title: /hey jude|sweet caroline|don'?t look back in anger|wonderwall live/i, signature: "arm-wave", moves: { sway: 5 } },
  { name: "Disco classics", title: /stayin'? alive|dancing queen|i will survive|le freak|september|boogie wonderland|got to be real|funkytown|ymca/i, signature: "disco" },
  { name: "Uptown Funk", title: /uptown funk|24k magic|treasure|happy$|^yeah!?$|superstition/i, signature: "two-step", moves: { moonwalk: 3 } },
  { name: "Ice Ice Baby", title: /ice ice baby|u can'?t touch this|bust a move|2 legit/i, signature: "running-man" },
  { name: "Waka Waka", title: /waka waka|mas que nada|hips don'?t lie|magalenha|aquarela/i, signature: "samba" },
  { name: "Despacito", title: /despacito|obsesi[oó]n|propuesta indecente|bailando/i, signature: "bachata" },
  { name: "Air drums", title: /^africa$|^one$/i, signature: "air-drums" },
  {
    name: "Drum solos",
    title: /in the air tonight|moby dick|^toad$|wipe ?out|rosanna|^yyz$|tom sawyer|sing,? sing,? sing|hot for teacher|^the mule$|^walk this way$|^rat salad$|^aja$/i,
    signature: "air-drums",
    sections: { instrumental: "drum-solo", outro: "drum-solo", intro: "drum-solo" }
  },
  { name: "Take On Me", title: /take on me|^footloose|don'?t stop me now|walking on sunshine|livin'? la vida loca/i, signature: "sprinkler", moves: { disco: 3 } },
  { name: "Lose Yourself", title: /lose yourself|still d\.?r\.?e|in da club|hypnotize|juicy|nuthin'? but a .g. thang/i, signature: "head-bop" },
  { name: "Breakbeat", title: /it'?s like that|apache|the mexican|planet rock|jump on it/i, signature: "breakdance" },
  { name: "Finger hearts", title: /dynamite|butter|ddu-du|how you like that|pink venom|fancy|super shy|ditto|hype boy/i, signature: "hand-heart" },
  { name: "Thunderous DJ", title: /^animals$|^titanium$|^wake me up$|^clarity$|^strobe$|^one more time$/i, signature: "dj-scratch" },
  { name: "Wayne's World", title: /bohemian rhapsody/i, moves: { headbang: 7 } },
  { name: "Teen Spirit", title: /smells like teen spirit/i, moves: { headbang: 6, pogo: 3 }, travel: { skate: 4 } },
  { name: "Eye of the Tiger", title: /eye of the tiger|gonna fly now|lose control|till i collapse/i, moves: { hype: 8 }, travel: { skip: 3 } },
  {
    name: "Tony Hawk mode",
    title: /^superman$/i,
    artist: /goldfinger/i,
    moves: { skate: 10 },
    travel: { skate: 10, skip: 0, bars: 0 },
    outfit: { hat: "cap" }
  },
  {
    name: "Tony Hawk mode",
    title: /^guerrilla radio$|^police truck$|^when worlds collide$|^no cigar$/i,
    moves: { skate: 10 },
    travel: { skate: 10, skip: 0, bars: 0 },
    outfit: { hat: "cap" }
  },
  { name: "Capoeira", title: /parana[uê]|capoeira|berimbau/i, signature: "capoeira" },
  {
    name: "Campfire classics",
    title: /^wonderwall|^hallelujah|^blackbird|wish you were here|tears in heaven|more than words|^fast car|^the a team|^skinny love|^creep \(acoustic|^banana pancakes|^better together|^upside down$|^sitting,? waiting,? wishing|^riptide|^ho hey|^i will wait|^budapest|^let her go/i,
    signature: "acoustic-guitar"
  },
  {
    name: "Guitar heroes",
    title: /sweet child o'? ?mine|johnny b\.? goode|smoke on the water|thunderstruck|back in black|enter sandman|highway to hell|crazy train|paranoid|eruption|seven nation army|free bird|layla|purple haze|master of puppets|through the fire and flames|cliffs of dover|sultans of swing/i,
    signature: "electric-guitar"
  },

  // Artists
  { name: "Michael Jackson", artist: /michael jackson|jackson 5/i, moves: { moonwalk: 8, "criminal-lean": 2, robot: 1 } },
  { name: "Beyoncé", artist: /beyonc[eé]|destiny'?s child/i, moves: { "single-ladies": 6, vogue: 2 } },
  { name: "Madonna", artist: /madonna/i, moves: { vogue: 7 } },
  { name: "Lady Gaga", artist: /lady gaga/i, moves: { vogue: 4, "hand-heart": 2 } },
  { name: "Robots", artist: /daft punk|kraftwerk|justice\b/i, moves: { robot: 7, "dj-scratch": 2 } },
  { name: "PSY", artist: /^psy$/i, moves: { gangnam: 7 } },
  { name: "K-pop idols", artist: /\bbts\b|blackpink|twice|newjeans|stray kids|seventeen|le sserafim|aespa|itzy|exo\b|big ?bang|red velvet|ive\b/i, moves: { "hand-heart": 6, "arm-wave": 3 } },
  { name: "Travis Scott", artist: /travis scott/i, moves: { pogo: 7 } },
  { name: "Bruno Mars", artist: /bruno mars|silk sonic/i, moves: { "two-step": 6, moonwalk: 3 } },
  { name: "Jack Johnson", artist: /jack johnson/i, moves: { "acoustic-guitar": 9, sway: 3 }, travel: { skate: 2 } },
  { name: "Elvis", artist: /elvis presley/i, moves: { twist: 6, "electric-guitar": 3 } },
  { name: "Boney M", artist: /boney m/i, moves: { kazachok: 5, disco: 5 } },
  { name: "ABBA and the Bee Gees", artist: /^abba$|bee gees|donna summer|chic\b|earth,? wind/i, moves: { disco: 8, vogue: 2 } },
  { name: "MC Hammer", artist: /mc hammer|vanilla ice/i, moves: { "running-man": 7 } },
  { name: "Eminem", artist: /eminem/i, moves: { "head-bop": 7 } },
  { name: "Village People", artist: /village people/i, signature: "ymca" },
  { name: "Shakira", artist: /shakira/i, moves: { samba: 3, bachata: 3, salsa: 3 } },
  { name: "Bad Bunny", artist: /bad bunny/i, moves: { bachata: 3, "two-step": 3, "hand-heart": 1 } },
  { name: "Ed Sheeran", artist: /ed sheeran/i, moves: { "acoustic-guitar": 6, "two-step": 2 } },
  { name: "Queen", artist: /^queen$/i, moves: { "air-guitar": 3, "electric-guitar": 4, clap: 3 } },
  { name: "AC/DC", artist: /ac\/?dc/i, moves: { "electric-guitar": 8, headbang: 4 } },
  { name: "Skrillex", artist: /skrillex|deadmau5|calvin harris|avicii|david guetta|martin garrix|fred again|swedish house mafia/i, moves: { "dj-scratch": 6, "fist-pump": 4, shuffle: 3 } },
  { name: "Tony Hawk soundtrack", artist: /goldfinger|rage against the machine|the dead kennedys|suicidal tendencies|millencolin|bad religion/i, moves: { skate: 6 }, travel: { skate: 6 } }
];

function describe(moves: Record<string, number>) {
  return Object.entries(moves)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([move]) => move.replace(/-/g, " "))
    .join(", ");
}

export function getDanceProfile(track: TrackInfo | null): DanceProfile {
  if (!track) return { key: "default", label: "", weights: {}, travel: {}, sections: {}, outfit: { hat: "none" }, scene: "none", cues: [] };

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
  // A signature song plays by its own rules: the style's section moves only apply when the egg
  // doesn't have a signature dance of its own.
  const sections = egg?.signature ? { ...egg.sections } : { ...style?.sections, ...egg?.sections };
  const outfit: Outfit = { hat: "none", ...style?.outfit, ...egg?.outfit };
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
    travel,
    sections,
    outfit,
    scene: style?.scene ?? "none",
    cues: egg?.cues ?? []
  };
}
