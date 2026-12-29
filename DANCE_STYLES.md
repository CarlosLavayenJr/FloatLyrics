# Dance styles

Generated from `src/danceStyles.ts` by `npm run dance-styles`. Edit that file, not this one.

Genres come from Deezer album genres. The first style that matches a genre, artist, or title wins;
easter eggs are checked first and layered on top. Weights replace a move's default weight.
Song sections come from the synced lyrics: long gaps between lines are instrumental breaks,
lines that keep repeating are the chorus, and the time before the first and after the last line
is the intro and outro. A section move takes over that phrase; choruses without one use the
easter egg's signature or the style's favourite moves.

## Genre styles

| Style | Genres | Artist / title hints | Moves | Song sections | Outfit | Scene | Travel |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Acoustic version | `^acoustic$` | `acoustic\|unplugged\|stripped\|mtv live\|live session\|in session\|live from the` | acoustic-guitar ×9, sway ×3 | intro → acoustic-guitar, instrumental → acoustic-guitar, outro → acoustic-guitar | beanie | — | — |
| Brazilian | `brazil\|samba\|bossa\|mpb\|sertanejo\|forr[oó]\|pagode\|ax[eé]\|baile funk\|funk carioca` | `jorge ben\|s[eé]rgio mendes\|gilberto gil\|caetano\|jo[aã]o gilberto\|jobim\|anitta\|seu jorge\|marisa monte\|elis regina\|ludmilla\|tim maia\|os mutantes\|bebel gilberto\|ivete sangalo\|pabllo vittar\|alceu valen[cç]a\|djavan\|chico buarque`<br>`ção\|ções\|\bnão\b\|\bvocê\b\|\bsaudade\b` | capoeira ×6, samba ×5, sway ×2, clap ×2 | instrumental → capoeira, chorus → samba | — | beach | — |
| Celtic | `celtic\|irish\|scottish\|gaelic` | `the pogues\|dropkick murphys\|flogging molly\|the dubliners\|clannad\|enya\|the chieftains\|riverdance\|celtic woman\|the corrs` | riverdance ×7, line-dance ×2, clap ×2 | instrumental → riverdance, intro → riverdance | cap | — | skip ×2 |
| Russian and Eastern European | `russian\|ukrain\|polish\|balkan\|slavic\|hardbass\|eastern europe` | `boney m\|little big\|t\.?a\.?t\.?u\|leningrad\|go_a\|verka serduchka\|goran bregovi[cć]\|shantel\|dj blyatman`<br>`kalinka\|katyusha\|korobeiniki\|rasputin\|cossack` | kazachok ×7, hype ×2, clap ×2 | instrumental → kazachok | — | — | — |
| Indian and Bollywood | `indian\|bollywood\|bhangra\|punjabi\|desi\|tollywood` | `diljit\|ap dhillon\|sidhu moose\|daler mehndi\|panjabi mc\|honey singh\|badshah\|guru randhawa\|arijit singh\|a\.?\s?r\.?\s?rahman\|shreya ghoshal\|karan aujla\|shubh\b` | bhangra ×8, clap ×2, hype ×1 | instrumental → bhangra, chorus → bhangra | — | — | — |
| Afrobeats | `african\|afro\|amapiano\|highlife\|naija` | `wizkid\|burna boy\|davido\|tems\|rema\|ayra starr\|asake\|fireboy\|ckay\|tyla\|mr eazi\|yemi alade\|fela kuti\|tiwa savage\|omah lay\|kizz daniel` | azonto ×7, bounce ×2, two-step ×2, sway ×2 | instrumental → azonto | bucket | beach | — |
| Folk and singer-songwriter | `folk\|singer\|songwriter\|acoustic` | `jack johnson\|ben harper\|g\.?\s?love\|xavier rudd\|donavon frankenreiter\|matt costa\|alo\b\|john mayer\|james taylor\|cat stevens\|yusuf\|neil young\|bob dylan\|paul simon\|simon & garfunkel\|john denver\|joni mitchell\|jim croce\|mumford\|lumineers\|bon iver\|iron & wine\|jos[eé] gonz[aá]lez\|damien rice\|tracy chapman\|nick drake\|passenger\|vance joy\|ben howard\|fleet foxes\|the head and the heart\|noah kahan\|gregory alan isakov\|ray lamontagne\|jason mraz\|sufjan stevens\|phoebe bridgers\|ed sheeran\|colbie caillat\|kina grannis\|tash sultana\|dermot kennedy\|hozier\|zach bryan\|the paper kites\|of monsters and men\|the tallest man on earth\|angus & julia stone\|novo amor\|jack white acoustic` | acoustic-guitar ×7, sway ×3, clap ×1 | intro → acoustic-guitar, instrumental → acoustic-guitar, outro → acoustic-guitar | beanie | — | skip ×1.5 |
| Rock and roll | `rock ?(&\|and\|n'?) ?roll\|rockabilly\|oldies\|doo.?wop\|surf` | `elvis presley\|chuck berry\|chubby checker\|little richard\|buddy holly\|jerry lee lewis\|bill haley\|the beach boys\|ritchie valens\|eddie cochran\|the everly brothers\|bo diddley\|fats domino` | twist ×6, electric-guitar ×3, two-step ×2, clap ×2 | instrumental → electric-guitar, chorus → twist | — | stage | skip ×1.5 |
| Ska | `ska\b\|two.?tone` | `the specials\|madness\|reel big fish\|sublime\|no doubt\|the mighty mighty bosstones\|streetlight manifesto\|less than jake\|the selecter\|operation ivy` | skank ×7, pogo ×2, sway ×1 | instrumental → skank, intro → skank | cap | skatepark | skate ×2 |
| Punk | `punk\|hardcore\|emo\|pop.?punk\|grunge` | `ramones\|sex pistols\|the clash\|green day\|blink-?182\|sum 41\|the offspring\|bad religion\|nofx\|rancid\|misfits\|my chemical romance\|paramore\|fall out boy\|the descendents\|idles\|turnstile` | pogo ×6, headbang ×3, electric-guitar ×3, air-drums ×2 | intro → pogo, instrumental → guitar-solo / drum-solo, chorus → pogo | beanie | skatepark | skate ×3 |
| Metal | `metal\|djent\|thrash` | `metallica\|slayer\|iron maiden\|megadeth\|slipknot\|system of a down\|pantera\|black sabbath\|judas priest\|motörhead\|motorhead\|\btool\b\|lamb of god\|gojira\|mastodon\|korn\|rammstein\|avenged sevenfold\|disturbed\|sepultura\|\bdio\b\|ghost\|bring me the horizon\|trivium\|machine head\|deftones` | headbang ×7, electric-guitar ×6, air-drums ×3, air-guitar ×2, hype ×2 | intro → electric-guitar, instrumental → guitar-solo / drum-solo, outro → guitar-solo, chorus → headbang | — | stage | skate ×1.5 |
| Rock | `rock\|alternative\|indie` | — | electric-guitar ×5, headbang ×4, air-drums ×3, air-guitar ×2, hype ×2, pogo ×1 | intro → electric-guitar, instrumental → guitar-solo / drum-solo, outro → guitar-solo | cap | stage | skate ×2 |
| Hip-hop | `rap\|hip.?hop\|trap\|drill\|grime` | — | head-bop ×5, dougie ×3, griddy ×3, milly-rock ×3, whip-nae-nae ×2, stanky-leg ×2, breakdance ×2, running-man ×2, dab ×2, bounce ×2 | intro → head-bop, instrumental → breakdance | backwards-cap | city | skate ×1.5 |
| Electronic | `electro\|dance\|house\|techno\|edm\|trance\|drum\|dubstep\|club\|garage\|hardstyle` | — | shuffle ×5, fist-pump ×4, arm-wave ×3, dj-scratch ×3, hype ×3, robot ×2, running-man ×2, floss ×2 | intro → dj-scratch, instrumental → drop, outro → dj-scratch | — | stage | — |
| K-pop | `k-?pop\|j-?pop\|asian` | — | hand-heart ×5, arm-wave ×3, gangnam ×3, floss ×2, disco ×2, clap ×2 | instrumental → arm-wave, chorus → hand-heart | bucket | stage | — |
| Salsa and tropical | `salsa\|mambo\|merengue\|tropical\|son cubano\|timba` | `celia cruz\|marc anthony\|h[eé]ctor lavoe\|tito puente\|gloria estefan\|buena vista\|willie col[oó]n\|rub[eé]n blades\|la sonora` | salsa ×7, sway ×2, clap ×2 | instrumental → salsa | — | beach | — |
| Bachata | `bachata` | `romeo santos\|aventura\|prince royce\|juan luis guerra\|xtreme` | bachata ×7, sway ×2, salsa ×1 | instrumental → bachata | — | beach | — |
| Latin | `latin\|reggaeton\|cumbia\|mexican\|urbano\|dembow` | — | macarena ×3, bachata ×3, sway ×3, salsa ×2, clap ×2, two-step ×2, hype ×1 | instrumental → salsa | — | beach | — |
| R&B and funk | `r&b\|rnb\|soul\|funk\|motown\|neo.?soul` | — | two-step ×4, moonwalk ×3, carlton ×3, disco ×2, sway ×2, vogue ×1, arm-wave ×1 | instrumental → moonwalk | — | city | — |
| Disco | `disco\|boogie\|nu.?disco` | — | disco ×6, vogue ×3, two-step ×2, moonwalk ×2, hand-heart ×1 | instrumental → vogue, chorus → disco | — | stage | — |
| Country | `country\|bluegrass\|americana\|honky` | — | line-dance ×6, acoustic-guitar ×4, two-step ×3, clap ×3, sway ×2 | intro → acoustic-guitar, instrumental → acoustic-guitar, chorus → line-dance | cowboy | none | skip ×2 |
| Classical and film | `classical\|opera\|orchestra\|film\|games\|soundtrack\|score` | — | conductor ×8, sway ×3 | intro → conductor, instrumental → conductor, outro → conductor | — | — | skate ×0.4 |
| Jazz and blues | `jazz\|blues\|swing\|big band` | — | sway ×4, two-step ×3, bounce ×2, electric-guitar ×2, moonwalk ×2, conductor ×1 | instrumental → drum-solo / air-drums | — | — | — |
| Reggae | `reggae\|dancehall\|dub\b\|roots` | `bob marley\|peter tosh\|jimmy cliff\|toots\|burning spear\|damian marley\|ub40\|sean paul\|shaggy\|chronixx\|protoje\|steel pulse\|koffee\|skip marley\|stick figure\|rebelution\|slightly stoopid` | sway ×5, bounce ×3, skank ×2, head-bop ×2 | instrumental → skank | bucket | beach | — |
| Kids | `kids\|children` | — | chicken-dance ×4, ymca ×3, macarena ×3, clap ×3, floss ×3, sprinkler ×2 | chorus → chicken-dance | cap | — | skip ×3 |
| Pop | `pop` | — | disco ×3, clap ×3, hand-heart ×2, two-step ×2, sprinkler ×2, floss ×2, vogue ×1, ymca ×1, macarena ×1 | instrumental → two-step | — | stage | — |

## Easter eggs

| Name | Title | Artist | Signature move | Extra moves | Song sections | Lyric cues | Travel |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Stairway to Heaven | `stairway to heaven` | — | — | acoustic-guitar ×5, electric-guitar ×4, sway ×3 | intro → acoustic-guitar, instrumental → guitar-solo, outro → guitar-solo | — | — |
| Hotel California | `hotel california` | — | — | acoustic-guitar ×4, electric-guitar ×4, sway ×3 | intro → acoustic-guitar, instrumental → guitar-solo, outro → guitar-solo | — | — |
| Acoustic intros | `wish you were here\|nothing else matters\|fade to black\|patience\|more than a feeling\|blackbird\|tears in heaven` | — | — | — | intro → acoustic-guitar, instrumental → guitar-solo | — | — |
| Epic outro solos | `free bird\|comfortably numb\|november rain\|layla\|while my guitar gently weeps\|bohemian rhapsody` | — | — | headbang ×4 | instrumental → guitar-solo, outro → guitar-solo | — | — |
| Y.M.C.A. | `y\.?\s?m\.?\s?c\.?\s?a` | — | ymca | — | — | `y\.?\s?m\.?\s?c\.?\s?a` → ymca | — |
| Macarena | `macarena` | — | macarena | — | — | `macarena` → macarena | — |
| Gangnam Style | `gangnam\|^gentleman$` | — | gangnam | — | — | `gangnam style` → gangnam<br>`sexy lady` → lasso | — |
| Thriller | `^thriller` | — | thriller | moonwalk ×4 | — | — | — |
| Smooth Criminal | `smooth criminal` | — | criminal-lean | moonwalk ×5 | — | — | — |
| Billie Jean | `billie jean\|beat it\|bad\b.*michael` | — | moonwalk | — | — | — | — |
| Rickroll | `never gonna give you up` | — | rickroll | — | — | — | — |
| The Carlton | `it'?s not unusual` | — | carlton | — | — | — | — |
| Chicken Dance | `chicken dance\|der ententanz\|vogeltanz` | — | chicken-dance | — | — | — | — |
| The Twist | `^the twist$\|twist and shout\|let'?s twist again\|la bamba` | — | twist | — | — | — | — |
| Walk Like an Egyptian | `walk like an egyptian` | — | egyptian | — | — | — | — |
| Single Ladies | `single ladies` | — | single-ladies | — | — | `put a ring on it` → single-ladies | — |
| Vogue | `^vogue$\|^express yourself$` | — | vogue | — | — | — | — |
| Teach Me How to Dougie | `dougie` | — | dougie | — | — | — | — |
| Watch Me (Whip/Nae Nae) | `watch me.*whip\|whip.*nae nae\|^nae nae$` | — | whip-nae-nae | — | — | — | — |
| Milly Rock | `milly rock` | — | milly-rock | — | — | — | — |
| Stanky Legg | `stanky leg` | — | stanky-leg | — | — | — | — |
| Rasputin | `^rasputin\|kalinka\|katyusha\|cossack` | — | kazachok | — | — | — | — |
| Lord of the Dance | `riverdance\|lord of the dance\|whiskey in the jar\|i'?m shipping up to boston` | — | riverdance | — | — | — | — |
| Mundian To Bach Ke | `mundian to bach\|tunak tunak\|jind mahi` | — | bhangra | — | — | — | — |
| Cha Cha Slide | `cha cha slide` | — | line-dance | — | — | `to the left` → left<br>`to the right` → right<br>`take it back` → back<br>`one hop` → hop<br>`right foot` → stomp-right<br>`left foot` → stomp-left<br>`criss.?cross` → criss-cross<br>`how low` → low<br>`clap your hands` → clap<br>`reverse` → reverse<br>`hands on your knees` → knees<br>`cha cha` → cha-cha | — |
| Cupid Shuffle | `cupid shuffle` | — | line-dance | — | — | `to the right` → right<br>`to the left` → left<br>`kick` → stomp-right<br>`walk it` → reverse | — |
| Cotton Eye Joe | `cotton eye joe` | — | hoedown | — | — | — | — |
| Line dances | `achy breaky\|electric slide\|boot scootin\|copperhead road` | — | line-dance | — | — | — | — |
| Old Town Road | `old town road` | — | line-dance | two-step ×4 | — | — | — |
| Party Rock | `party rock anthem\|everyday i'?m shufflin` | — | shuffle | — | — | — | — |
| Sandstorm | `^sandstorm\|turn down for what\|^pump it$\|^levels$` | — | fist-pump | — | — | — | — |
| Jump Around | `jump around\|^jump$\|^kernkraft\|^insomnia$` | — | hype | — | — | — | — |
| Mo Bamba | `mo bamba\|sicko mode\|goosebumps\|highest in the room\|^fein$` | — | pogo | — | — | — | — |
| Mr. Brightside | `mr\.? brightside\|basket case\|all the small things\|american idiot` | — | pogo | air-drums ×3 | — | — | — |
| We Will Rock You | `we will rock you` | — | clap | headbang ×3 | — | — | — |
| Hey Jude | `hey jude\|sweet caroline\|don'?t look back in anger\|wonderwall live` | — | arm-wave | sway ×5 | — | — | — |
| Disco classics | `stayin'? alive\|dancing queen\|i will survive\|le freak\|september\|boogie wonderland\|got to be real\|funkytown\|ymca` | — | disco | — | — | — | — |
| Uptown Funk | `uptown funk\|24k magic\|treasure\|happy$\|^yeah!?$\|superstition` | — | two-step | moonwalk ×3 | — | — | — |
| Ice Ice Baby | `ice ice baby\|u can'?t touch this\|bust a move\|2 legit` | — | running-man | — | — | — | — |
| Waka Waka | `waka waka\|mas que nada\|hips don'?t lie\|magalenha\|aquarela` | — | samba | — | — | — | — |
| Despacito | `despacito\|obsesi[oó]n\|propuesta indecente\|bailando` | — | bachata | — | — | — | — |
| Air drums | `^africa$\|^one$` | — | air-drums | — | — | — | — |
| Drum solos | `in the air tonight\|moby dick\|^toad$\|wipe ?out\|rosanna\|^yyz$\|tom sawyer\|sing,? sing,? sing\|hot for teacher\|^the mule$\|^walk this way$\|^rat salad$\|^aja$` | — | air-drums | — | instrumental → drum-solo, outro → drum-solo, intro → drum-solo | — | — |
| Take On Me | `take on me\|^footloose\|don'?t stop me now\|walking on sunshine\|livin'? la vida loca` | — | sprinkler | disco ×3 | — | — | — |
| Lose Yourself | `lose yourself\|still d\.?r\.?e\|in da club\|hypnotize\|juicy\|nuthin'? but a .g. thang` | — | head-bop | — | — | — | — |
| Breakbeat | `it'?s like that\|apache\|the mexican\|planet rock\|jump on it` | — | breakdance | — | — | — | — |
| Finger hearts | `dynamite\|butter\|ddu-du\|how you like that\|pink venom\|fancy\|super shy\|ditto\|hype boy` | — | hand-heart | — | — | — | — |
| Thunderous DJ | `^animals$\|^titanium$\|^wake me up$\|^clarity$\|^strobe$\|^one more time$` | — | dj-scratch | — | — | — | — |
| Wayne's World | `bohemian rhapsody` | — | — | headbang ×7 | — | — | — |
| Teen Spirit | `smells like teen spirit` | — | — | headbang ×6, pogo ×3 | — | — | skate ×4 |
| Eye of the Tiger | `eye of the tiger\|gonna fly now\|lose control\|till i collapse` | — | — | hype ×8 | — | — | skip ×3 |
| Tony Hawk mode | `^superman$` | `goldfinger` | — | skate ×10 | — | — | skate ×10, skip ×0, bars ×0 |
| Tony Hawk mode | `^guerrilla radio$\|^police truck$\|^when worlds collide$\|^no cigar$` | — | — | skate ×10 | — | — | skate ×10, skip ×0, bars ×0 |
| Capoeira | `parana[uê]\|capoeira\|berimbau` | — | capoeira | — | — | — | — |
| Campfire classics | `^wonderwall\|^hallelujah\|^blackbird\|wish you were here\|tears in heaven\|more than words\|^fast car\|^the a team\|^skinny love\|^creep \(acoustic\|^banana pancakes\|^better together\|^upside down$\|^sitting,? waiting,? wishing\|^riptide\|^ho hey\|^i will wait\|^budapest\|^let her go` | — | acoustic-guitar | — | — | — | — |
| Guitar heroes | `sweet child o'? ?mine\|johnny b\.? goode\|smoke on the water\|thunderstruck\|back in black\|enter sandman\|highway to hell\|crazy train\|paranoid\|eruption\|seven nation army\|free bird\|layla\|purple haze\|master of puppets\|through the fire and flames\|cliffs of dover\|sultans of swing` | — | electric-guitar | — | — | — | — |
| Michael Jackson | — | `michael jackson\|jackson 5` | — | moonwalk ×8, criminal-lean ×2, robot ×1 | — | — | — |
| Beyoncé | — | `beyonc[eé]\|destiny'?s child` | — | single-ladies ×6, vogue ×2 | — | — | — |
| Madonna | — | `madonna` | — | vogue ×7 | — | — | — |
| Lady Gaga | — | `lady gaga` | — | vogue ×4, hand-heart ×2 | — | — | — |
| Robots | — | `daft punk\|kraftwerk\|justice\b` | — | robot ×7, dj-scratch ×2 | — | — | — |
| PSY | — | `^psy$` | — | gangnam ×7 | — | — | — |
| K-pop idols | — | `\bbts\b\|blackpink\|twice\|newjeans\|stray kids\|seventeen\|le sserafim\|aespa\|itzy\|exo\b\|big ?bang\|red velvet\|ive\b` | — | hand-heart ×6, arm-wave ×3 | — | — | — |
| Travis Scott | — | `travis scott` | — | pogo ×7 | — | — | — |
| Bruno Mars | — | `bruno mars\|silk sonic` | — | two-step ×6, moonwalk ×3 | — | — | — |
| Jack Johnson | — | `jack johnson` | — | acoustic-guitar ×9, sway ×3 | — | — | skate ×2 |
| Elvis | — | `elvis presley` | — | twist ×6, electric-guitar ×3 | — | — | — |
| Boney M | — | `boney m` | — | kazachok ×5, disco ×5 | — | — | — |
| ABBA and the Bee Gees | — | `^abba$\|bee gees\|donna summer\|chic\b\|earth,? wind` | — | disco ×8, vogue ×2 | — | — | — |
| MC Hammer | — | `mc hammer\|vanilla ice` | — | running-man ×7 | — | — | — |
| Eminem | — | `eminem` | — | head-bop ×7 | — | — | — |
| Village People | — | `village people` | ymca | — | — | — | — |
| Shakira | — | `shakira` | — | samba ×3, bachata ×3, salsa ×3 | — | — | — |
| Bad Bunny | — | `bad bunny` | — | bachata ×3, two-step ×3, hand-heart ×1 | — | — | — |
| Ed Sheeran | — | `ed sheeran` | — | acoustic-guitar ×6, two-step ×2 | — | — | — |
| Queen | — | `^queen$` | — | electric-guitar ×4, air-guitar ×3, clap ×3 | — | — | — |
| AC/DC | — | `ac\/?dc` | — | electric-guitar ×8, headbang ×4 | — | — | — |
| Skrillex | — | `skrillex\|deadmau5\|calvin harris\|avicii\|david guetta\|martin garrix\|fred again\|swedish house mafia` | — | dj-scratch ×6, fist-pump ×4, shuffle ×3 | — | — | — |
| Tony Hawk soundtrack | — | `goldfinger\|rage against the machine\|the dead kennedys\|suicidal tendencies\|millencolin\|bad religion` | — | skate ×6 | — | — | skate ×6 |

## Lyric weather

From `src/lyricWeather.ts`: when the line being sung (or the next one) has one of these words,
the effect fades in and lingers about seven seconds.

| Effect | Words |
| --- | --- |
| ufo | `\b(ufos?\|aliens?\|outer space\|spaceships?\|flying saucers?\|abduct\w*\|martians?)\b` |
| clouds | `\b(clouds?\|cloudy\|overcast)\b` |
| fog | `\b(fog\w*\|mist\w*\|haze\|hazy\|smoke)\b` |
| storm | `\b(storm\w*\|thunder\w*\|lightning\|hurricanes?\|tornado\w*\|tempest)\b` |
| rainbow | `\brainbows?\b` |
| rain | `\b(rain(?!bow)\w*\|drizzl\w*\|showers?\|downpour\w*\|umbrellas?\|pouring)\b` |
| snow | `\b(snow\w*\|blizzard\w*\|winter\w*\|frozen\|freez\w*\|frost\w*\|sleet)\b` |
| hearts | `\b(lov(e\|es\|ed\|er\|ers\|ing\|in'?\|ely)\|heart\w*\|kiss\w*\|valentines?\|sweetheart)\b` |
| money | `\b(money\|cash\|dollars?\|bills\|racks\|bands\|millionaires?\|billionaires?\|paid\|benjamins\|stacks)\b` |
| stars | `\b(stars?\|star(light\|lit\|ry\|dust\|shine\|burst\|gaz\w*)\|galax\w*\|constellations?\|shooting stars?)\b` |
| sun | `\b(sun(?!day\|g\b\|k\b\|dae)\w*\|summertime)\b` |
| moon | `\bmoon\w*\b` |
| fire | `\b(\w*fire(?!fly\|flies)\w*\|burn\w*\|flam(e\|es\|ing)\|blaz\w*\|inferno)\b` |
| petals | `\b(flowers?\w*\|roses\|petals?\|bloom\w*\|blossom\w*\|dais(y\|ies)\|tulips?\|lilies\|lily)\b` |
| bubbles | `\b(bubbl\w*\|champagne)\b` |
| balloons | `\b(balloons?\|float away\|up up and away)\b` |
| waves | `\b(ocean\w*\|seas?\|sea(side\|shore\|shell\w*)\|waves\|tides?\|beach\w*\|shore\w*\|surf\w*)\b` |
| sparkle | `\b(diamonds?\|sparkl\w*\|shin(e\|es\|ing\|y)\|glitter\w*\|gold\w*\|glow\w*)\b` |
