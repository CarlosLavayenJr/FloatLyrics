# Dance styles

Generated from `src/danceStyles.ts` by `npm run dance-styles`. Edit that file, not this one.

Genres come from Deezer album genres. The first style that matches a genre, artist, or title wins;
easter eggs are checked first and layered on top. Weights replace a move's default weight.

## Genre styles

| Style | Genres | Artist / title hints | Moves | Travel |
| --- | --- | --- | --- | --- |
| Brazilian | `brazil\|samba\|bossa\|mpb\|sertanejo\|forr[oó]\|pagode\|ax[eé]\|baile funk\|funk carioca` | `jorge ben\|sergio mendes\|s[eé]rgio mendes\|gilberto gil\|caetano\|jo[aã]o gilberto\|jobim\|anitta\|seu jorge\|marisa monte\|elis regina\|ludmilla\|tim maia\|os mutantes\|bebel gilberto\|ivete sangalo\|pabllo vittar`<br>`ção\|ções\|\bnão\b\|\bvocê\b\|\bsaudade\b` | capoeira ×6, sway ×2, clap ×2 | — |
| Acoustic version | `^acoustic$` | `acoustic\|unplugged\|stripped\|mtv live\|live session\|in session` | acoustic-guitar ×9, sway ×3 | — |
| Folk and singer-songwriter | `folk\|singer\|songwriter\|acoustic` | `mumford\|lumineers\|bon iver\|iron & wine\|jos[eé] gonz[aá]lez\|damien rice\|jack johnson\|tracy chapman\|simon & garfunkel\|nick drake\|passenger\|vance joy\|ben howard\|fleet foxes\|the head and the heart\|noah kahan\|gregory alan isakov\|ray lamontagne\|jason mraz\|sufjan stevens\|phoebe bridgers\|ed sheeran` | acoustic-guitar ×7, sway ×3, clap ×1 | skip ×1.5 |
| Metal | `metal\|hardcore` | `metallica\|slayer\|iron maiden\|megadeth\|slipknot\|system of a down\|pantera\|black sabbath\|judas priest\|motörhead\|motorhead\|tool\|lamb of god\|gojira\|mastodon\|korn\|rammstein\|avenged sevenfold\|disturbed\|sepultura\|dio\b` | headbang ×7, electric-guitar ×6, air-guitar ×2, hype ×2 | skate ×1.5 |
| Rock | `rock\|punk\|grunge\|alternative\|indie` | — | electric-guitar ×5, headbang ×4, air-guitar ×2, hype ×2 | skate ×2 |
| Hip-hop | `rap\|hip.?hop\|trap\|drill\|grime` | — | head-bop ×6, running-man ×3, dab ×3, bounce ×3 | skate ×1.5 |
| Electronic | `electro\|dance\|house\|techno\|edm\|trance\|drum\|dubstep\|club` | — | hype ×4, running-man ×4, robot ×3, floss ×3, bounce ×2 | — |
| K-pop | `k-?pop\|j-?pop\|asian` | — | gangnam ×4, floss ×3, clap ×3, disco ×2 | — |
| Latin | `latin\|reggaeton\|salsa\|cumbia\|bachata\|merengue\|mexican\|tropical` | — | macarena ×4, sway ×3, clap ×3, hype ×1 | — |
| R&B and funk | `r&b\|rnb\|soul\|funk\|disco\|motown` | — | moonwalk ×4, carlton ×3, disco ×3, sway ×2, bounce ×2 | — |
| Country | `country\|bluegrass\|americana` | — | line-dance ×6, acoustic-guitar ×4, clap ×3, sway ×2 | skip ×2 |
| Classical and film | `classical\|opera\|orchestra\|film\|games\|soundtrack\|score` | — | conductor ×8, sway ×3 | skate ×0.4 |
| Jazz and blues | `jazz\|blues\|swing` | — | sway ×4, bounce ×3, electric-guitar ×2, moonwalk ×2, conductor ×1 | — |
| Reggae | `reggae\|ska\|dancehall\|dub\b` | `bob marley\|peter tosh\|jimmy cliff\|toots\|burning spear\|damian marley\|ub40\|sean paul\|shaggy\|chronixx\|protoje\|steel pulse` | sway ×5, bounce ×3, head-bop ×2 | — |
| Kids | `kids\|children` | — | ymca ×3, macarena ×3, clap ×3, floss ×3 | skip ×3 |
| Pop | `pop` | — | disco ×3, clap ×3, floss ×2, ymca ×1, macarena ×1 | — |

## Easter eggs

| Name | Title | Artist | Signature move (every other phrase) | Extra moves | Travel |
| --- | --- | --- | --- | --- | --- |
| Y.M.C.A. | `y\.?\s?m\.?\s?c\.?\s?a` | — | ymca | — | — |
| Macarena | `macarena` | — | macarena | — | — |
| Gangnam Style | `gangnam` | — | gangnam | — | — |
| PSY | — | `^psy$` | — | gangnam ×6 | — |
| Thriller | `^thriller` | — | zombie | moonwalk ×4 | — |
| Billie Jean / Smooth Criminal | `billie jean\|smooth criminal` | — | moonwalk | — | — |
| Michael Jackson | — | `michael jackson` | — | moonwalk ×8, robot ×1 | — |
| Robots | — | `daft punk\|kraftwerk` | — | robot ×7 | — |
| Rickroll | `never gonna give you up` | — | rickroll | — | — |
| The Carlton | `it'?s not unusual` | — | carlton | — | — |
| Wayne's World | `bohemian rhapsody` | — | — | headbang ×7 | — |
| Teen Spirit | `smells like teen spirit` | — | — | headbang ×6 | skate ×4 |
| Eye of the Tiger | `eye of the tiger` | — | — | hype ×8 | skip ×3 |
| Tony Hawk mode | `^superman$` | `goldfinger` | — | skate ×10 | skate ×10, skip ×0, bars ×0 |
| Capoeira | `parana[uê]\|capoeira` | — | capoeira | — | — |
| Campfire classics | `^wonderwall\|^hallelujah\|^blackbird\|wish you were here\|tears in heaven\|more than words\|^fast car\|^the a team\|^skinny love\|^creep \(acoustic` | — | acoustic-guitar | — | — |
| Guitar heroes | `sweet child o'? ?mine\|johnny b\.? goode\|smoke on the water\|thunderstruck\|back in black\|enter sandman\|highway to hell\|crazy train\|paranoid\|eruption` | — | electric-guitar | — | — |
