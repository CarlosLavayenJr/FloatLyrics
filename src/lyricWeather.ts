// The words being sung set the scene: "rain" brings rain, "snow" snow, "money" makes it rain
// bills, and so on. An effect fades in when its word comes up and lingers a few seconds after.
// Everything is drawn in stage pixels into the ambience layers.

export type WeatherView = {
  width: number;
  height: number;
  floorY: number;
  head: { x: number; y: number; scale: number } | null;
  /** The lyric line being sung (and the next one, so effects can start a touch early). */
  lyric: string;
  /** Natural wind, so rain slants with a gust. */
  wind: number;
  /** Effects that stay on quietly in the background (the real weather outside). */
  ambient?: Effect[];
  /** Lyric-driven effects switched off in settings. */
  lyricsOff?: boolean;
};

export type Effect =
  | "clouds"
  | "fog"
  | "ufo"
  | "rain"
  | "rainbow"
  | "storm"
  | "snow"
  | "hearts"
  | "money"
  | "stars"
  | "sun"
  | "moon"
  | "fire"
  | "petals"
  | "bubbles"
  | "balloons"
  | "waves"
  | "sparkle";

/**
 * Which words bring which effect. Patterns match word stems, so "raindrops", "moonbeam", or
 * "sunbeams" all count, with guards against near misses like "sung", "start", or "season".
 * Add a word or stem here to teach him a new one.
 */
export const lyricTriggers: Array<{ effect: Effect; words: RegExp }> = [
  { effect: "ufo", words: /\b(ufos?|aliens?|outer space|spaceships?|flying saucers?|abduct\w*|martians?)\b/i },
  { effect: "clouds", words: /\b(clouds?|cloudy|overcast)\b/i },
  { effect: "fog", words: /\b(fog\w*|mist\w*|haze|hazy|smoke)\b/i },
  { effect: "storm", words: /\b(storm\w*|thunder\w*|lightning|hurricanes?|tornado\w*|tempest)\b/i },
  { effect: "rainbow", words: /\brainbows?\b/i },
  { effect: "rain", words: /\b(rain(?!bow)\w*|drizzl\w*|showers?|downpour\w*|umbrellas?|pouring)\b/i },
  { effect: "snow", words: /\b(snow\w*|blizzard\w*|winter\w*|frozen|freez\w*|frost\w*|sleet)\b/i },
  { effect: "hearts", words: /\b(lov(e|es|ed|er|ers|ing|in'?|ely)|heart\w*|kiss\w*|valentines?|sweetheart)\b/i },
  { effect: "money", words: /\b(money|cash|dollars?|bills|racks|bands|millionaires?|billionaires?|paid|benjamins|stacks)\b/i },
  { effect: "stars", words: /\b(stars?|star(light|lit|ry|dust|shine|burst|gaz\w*)|galax\w*|constellations?|shooting stars?)\b/i },
  { effect: "sun", words: /\b(sun(?!day|g\b|k\b|dae)\w*|summertime)\b/i },
  { effect: "moon", words: /\bmoon\w*\b/i },
  { effect: "fire", words: /\b(\w*fire(?!fly|flies)\w*|burn\w*|flam(e|es|ing)|blaz\w*|inferno)\b/i },
  { effect: "petals", words: /\b(flowers?\w*|roses|petals?|bloom\w*|blossom\w*|dais(y|ies)|tulips?|lilies|lily)\b/i },
  { effect: "bubbles", words: /\b(bubbl\w*|champagne)\b/i },
  { effect: "balloons", words: /\b(balloons?|float away|up up and away)\b/i },
  { effect: "waves", words: /\b(ocean\w*|seas?|sea(side|shore|shell\w*)|waves|tides?|beach\w*|shore\w*|surf\w*)\b/i },
  { effect: "sparkle", words: /\b(diamonds?|sparkl\w*|shin(e|es|ing|y)|glitter\w*|gold\w*|glow\w*)\b/i }
];

type Drop = { x: number; y: number; speed: number };
type Splash = { x: number; born: number };
type Flake = { x: number; y: number; phase: number; size: number };
type Floater = { x: number; y: number; born: number; phase: number; size: number; until?: number };

const lingerMs = 7000;
const fadeInMs = 1200;
const fadeOutMs = 2500;

const f = (value: number) => value.toFixed(1);

function circlePath(x: number, y: number, radius: number) {
  return `M${f(x + radius)} ${f(y)} A${f(radius)} ${f(radius)} 0 1 0 ${f(x - radius)} ${f(y)} A${f(radius)} ${f(radius)} 0 1 0 ${f(x + radius)} ${f(y)}`;
}

function heartPath(x: number, y: number, size: number) {
  return `M${f(x)} ${f(y + size * 0.9)} C${f(x - size * 1.4)} ${f(y)} ${f(x - size * 0.9)} ${f(y - size * 1.1)} ${f(x)} ${f(y - size * 0.35)} ` +
    `C${f(x + size * 0.9)} ${f(y - size * 1.1)} ${f(x + size * 1.4)} ${f(y)} ${f(x)} ${f(y + size * 0.9)}`;
}

function twinkle(x: number, y: number, size: number) {
  return `M${f(x - size)} ${f(y)} L${f(x + size)} ${f(y)} M${f(x)} ${f(y - size)} L${f(x)} ${f(y + size)} ` +
    `M${f(x - size * 0.45)} ${f(y - size * 0.45)} L${f(x + size * 0.45)} ${f(y + size * 0.45)} ` +
    `M${f(x - size * 0.45)} ${f(y + size * 0.45)} L${f(x + size * 0.45)} ${f(y - size * 0.45)}`;
}

export function createLyricWeather(random: () => number = Math.random) {
  const lastSeen = new Map<Effect, number>();
  const level = new Map<Effect, number>();
  let lastLyric = "";
  let matched: Effect[] = [];
  let lastNow: number | null = null;

  let drops: Drop[] = [];
  let splashes: Splash[] = [];
  let flakes: Flake[] = [];
  let hearts: Floater[] = [];
  let bills: Floater[] = [];
  let petals: Floater[] = [];
  let bubbles: Floater[] = [];
  let balloons: Floater[] = [];
  let sparkles: Floater[] = [];
  let bolt: { points: Array<{ x: number; y: number }>; born: number } | null = null;
  let nextBoltAt = 0;
  let starField: Array<{ x: number; y: number; phase: number }> | null = null;
  // Only roll the dice for effects that are on, so a quiet song leaves the shared random alone.
  const chance = (odds: number) => odds > 0 && random() < odds;

  return {
    update(now: number, view: WeatherView) {
      const deltaMs = lastNow === null ? 16 : Math.min(100, now - lastNow);
      lastNow = now;
      const lyric = view.lyricsOff ? "" : view.lyric;
      if (lyric !== lastLyric) {
        lastLyric = lyric;
        matched = lyricTriggers.filter((trigger) => trigger.words.test(lyric)).map((trigger) => trigger.effect);
      }
      for (const effect of matched) lastSeen.set(effect, now);
      if (matched.includes("storm")) lastSeen.set("rain", now);
      const ambient = new Set(view.ambient ?? []);
      if (ambient.has("storm")) ambient.add("rain");

      // Each effect eases towards on while its word is recent (or the real weather calls for
      // it, more gently), then fades out.
      const intensity = (effect: Effect) => {
        const seen = lastSeen.get(effect);
        const sung = seen !== undefined && now - seen < lingerMs;
        const wanted = sung ? 1 : ambient.has(effect) ? 0.5 : 0;
        const current = level.get(effect) ?? 0;
        const step = deltaMs / (wanted ? fadeInMs : fadeOutMs);
        const next = current < wanted ? Math.min(wanted, current + step) : Math.max(wanted, current - step);
        level.set(effect, next);
        return next;
      };

      const strokes: string[] = [];
      const fills: string[] = [];
      const back: string[] = [];
      let wind = 0;
      const unit = view.head?.scale ?? 1.4;
      const floor = view.floorY;

      // Rain: slanting streaks that splash on the floor.
      const rain = intensity("rain");
      const slant = view.wind * 0.35 + 0.05;
      for (let spawn = 0; spawn < rain * 3 && drops.length < 90; spawn += 1) {
        if (chance(rain)) drops.push({ x: random() * (view.width + 80) - 40, y: -10, speed: 0.55 + random() * 0.2 });
      }
      drops = drops.filter((drop) => {
        drop.y += drop.speed * deltaMs;
        drop.x += slant * drop.speed * deltaMs;
        if (drop.y >= floor) {
          splashes.push({ x: drop.x, born: now });
          return false;
        }
        return true;
      });
      for (const drop of drops) strokes.push(`M${f(drop.x)} ${f(drop.y)} L${f(drop.x - slant * 14)} ${f(drop.y - 14)}`);
      splashes = splashes.filter((splash) => now - splash.born < 180).slice(-40);
      for (const splash of splashes) {
        const t = (now - splash.born) / 180;
        strokes.push(`M${f(splash.x - 2 - 3 * t)} ${f(floor - 2 * t)} L${f(splash.x - 4 - 3 * t)} ${f(floor - 4 * t)} M${f(splash.x + 2 + 3 * t)} ${f(floor - 2 * t)} L${f(splash.x + 4 + 3 * t)} ${f(floor - 4 * t)}`);
      }

      // Storm: rain plus lightning and gusts.
      const storm = intensity("storm");
      if (storm > 0.3) {
        wind += Math.sin(now * 0.0013) * 0.4 * storm;
        if (now >= nextBoltAt && chance(0.02)) {
          const startX = random() * view.width;
          const points = [{ x: startX, y: 0 }];
          for (let segment = 1; segment <= 6; segment += 1) {
            points.push({ x: startX + (random() - 0.5) * 30 + segment * 3, y: (floor * 0.65 * segment) / 6 });
          }
          bolt = { points, born: now };
          nextBoltAt = now + 2500 + random() * 3500;
        }
      }
      if (bolt && now - bolt.born < 220 && Math.floor((now - bolt.born) / 55) % 2 === 0) {
        back.push(`M${bolt.points.map((point) => `${f(point.x)} ${f(point.y)}`).join(" L")}`);
      }

      // Snow: little flakes drifting down.
      const snow = intensity("snow");
      if (chance(snow * 0.6) && flakes.length < 60) {
        flakes.push({ x: random() * view.width, y: -6, phase: random() * 6, size: 1.6 + random() * 1.6 });
      }
      flakes = flakes.filter((flake) => {
        flake.y += 0.045 * deltaMs;
        flake.x += (Math.sin(now * 0.002 + flake.phase) * 0.03 + view.wind * 0.06) * deltaMs;
        return flake.y < floor;
      });
      for (const flake of flakes) strokes.push(twinkle(flake.x, flake.y, flake.size));

      // Hearts: floating up off him.
      const love = intensity("hearts");
      if (view.head && chance(love * 0.025) && hearts.length < 6) {
        hearts.push({ x: view.head.x + (random() - 0.5) * 30, y: view.head.y, born: now, phase: random() * 6, size: 3 + random() * 2 });
      }
      hearts = hearts.filter((heart) => now - heart.born < 2600);
      for (const heart of hearts) {
        const t = (now - heart.born) / 2600;
        const size = heart.size * (t < 0.2 ? t / 0.2 : 1 - Math.max(0, (t - 0.7) / 0.3));
        strokes.push(heartPath(heart.x + Math.sin(t * 6 + heart.phase) * 6, heart.y - t * 60, size));
      }

      // Money: bills fluttering down.
      const money = intensity("money");
      if (chance(money * 0.12) && bills.length < 22) {
        bills.push({ x: random() * view.width, y: -10, born: now, phase: random() * 6, size: 1 });
      }
      bills = bills.filter((bill) => {
        bill.y += 0.06 * deltaMs;
        return bill.y < floor;
      });
      for (const bill of bills) {
        const angle = Math.sin(now * 0.004 + bill.phase) * 0.8;
        const x = bill.x + Math.sin(now * 0.002 + bill.phase) * 12;
        const corner = (u: number, v: number) => `${f(x + u * Math.cos(angle) - v * Math.sin(angle))} ${f(bill.y + u * Math.sin(angle) * 0.6 + v * Math.cos(angle))}`;
        strokes.push(`M${corner(-6, -3)} L${corner(6, -3)} L${corner(6, 3)} L${corner(-6, 3)} Z M${corner(-1.5, 0)} L${corner(1.5, 0)}`);
      }

      // Night sky: twinkling stars, a crescent moon, behind him.
      const stars = intensity("stars");
      if (stars > 0) {
        starField ??= Array.from({ length: 12 }, () => ({ x: random(), y: random(), phase: random() * 6 }));
        for (const star of starField) {
          const size = (1.5 + 1.5 * (0.5 + 0.5 * Math.sin(now * 0.004 + star.phase))) * stars;
          back.push(twinkle(star.x * view.width, 10 + star.y * floor * 0.45, size));
        }
      }
      const moon = intensity("moon");
      if (moon > 0) {
        const x = view.width * 0.24;
        const y = 30;
        const radius = 12 * (0.6 + 0.4 * moon);
        back.push(`M${f(x)} ${f(y - radius)} A${f(radius)} ${f(radius)} 0 1 0 ${f(x)} ${f(y + radius)} A${f(radius * 0.75)} ${f(radius)} 0 1 1 ${f(x)} ${f(y - radius)}`);
      }

      // Sun in the corner, rays turning slowly.
      const sun = intensity("sun");
      if (sun > 0) {
        const x = view.width * 0.74;
        const y = 30;
        const radius = 11 * (0.6 + 0.4 * sun);
        back.push(circlePath(x, y, radius));
        for (let ray = 0; ray < 8; ray += 1) {
          const angle = now * 0.0004 + (Math.PI * 2 * ray) / 8;
          const length = (6 + 2 * Math.sin(now * 0.004 + ray)) * sun;
          back.push(`M${f(x + Math.cos(angle) * (radius + 3))} ${f(y + Math.sin(angle) * (radius + 3))} L${f(x + Math.cos(angle) * (radius + 3 + length))} ${f(y + Math.sin(angle) * (radius + 3 + length))}`);
        }
      }

      // Rainbow: an arc across the sky behind him.
      const rainbow = intensity("rainbow");
      if (rainbow > 0) {
        const centerX = view.width / 2;
        for (let band = 0; band < 3; band += 1) {
          const radius = (Math.min(view.width * 0.42, floor * 1.2) - band * 6) * (0.85 + 0.15 * rainbow);
          const sweep = Math.PI * rainbow;
          const start = Math.PI + (Math.PI - sweep) / 2;
          const points: string[] = [];
          for (let step = 0; step <= 24; step += 1) {
            const angle = start + (sweep * step) / 24;
            points.push(`${f(centerX + Math.cos(angle) * radius)} ${f(floor + Math.sin(angle) * radius)}`);
          }
          back.push(`M${points.join(" L")}`);
        }
      }

      // Fire: flames licking along the floor.
      const fire = intensity("fire");
      if (fire > 0) {
        const count = Math.max(4, Math.round(view.width / 70));
        for (let flame = 0; flame < count; flame += 1) {
          const x = ((flame + 0.5) / count) * view.width;
          const height = (14 + 10 * Math.abs(Math.sin(now * 0.009 + flame * 1.7))) * fire * unit;
          const lean = Math.sin(now * 0.006 + flame) * 3;
          strokes.push(`M${f(x - 5)} ${f(floor)} Q${f(x - 6 + lean)} ${f(floor - height * 0.5)} ${f(x + lean * 1.5)} ${f(floor - height)} Q${f(x + 6 + lean)} ${f(floor - height * 0.5)} ${f(x + 5)} ${f(floor)}`);
        }
      }

      // Petals: tumbling down.
      const flowers = intensity("petals");
      if (chance(flowers * 0.1) && petals.length < 26) {
        petals.push({ x: random() * view.width, y: -6, born: now, phase: random() * 6, size: 2.5 + random() * 1.5 });
      }
      petals = petals.filter((petal) => {
        petal.y += 0.04 * deltaMs;
        return petal.y < floor;
      });
      for (const petal of petals) {
        const x = petal.x + Math.sin(now * 0.0025 + petal.phase) * 14;
        const spin = now * 0.005 + petal.phase;
        const dx = Math.cos(spin) * petal.size;
        const dy = Math.sin(spin) * petal.size * 0.5;
        strokes.push(`M${f(x - dx)} ${f(petal.y - dy)} Q${f(x + dy * 2)} ${f(petal.y - dx * 0.6)} ${f(x + dx)} ${f(petal.y + dy)} Q${f(x - dy * 2)} ${f(petal.y + dx * 0.6)} ${f(x - dx)} ${f(petal.y - dy)}`);
      }

      // Bubbles: rising and popping.
      const bubbly = intensity("bubbles");
      if (chance(bubbly * 0.06) && bubbles.length < 16) {
        bubbles.push({ x: random() * view.width, y: floor, born: now, phase: random() * 6, size: 3 + random() * 4, until: floor * (0.15 + random() * 0.5) });
      }
      bubbles = bubbles.filter((bubble) => bubble.y > (bubble.until ?? 0) - 20);
      for (const bubble of bubbles) {
        bubble.y -= 0.035 * deltaMs;
        const x = bubble.x + Math.sin(now * 0.003 + bubble.phase) * 5;
        if (bubble.y > (bubble.until ?? 0)) strokes.push(circlePath(x, bubble.y, bubble.size));
        else strokes.push(twinkle(x, bubble.y, bubble.size * 0.8));
      }

      // Balloons: drifting up on wavy strings.
      const floaty = intensity("balloons");
      if (chance(floaty * 0.012) && balloons.length < 5) {
        balloons.push({ x: 30 + random() * (view.width - 60), y: floor, born: now, phase: random() * 6, size: 7 + random() * 3 });
      }
      balloons = balloons.filter((balloon) => balloon.y > -40);
      for (const balloon of balloons) {
        balloon.y -= 0.03 * deltaMs;
        const x = balloon.x + Math.sin(now * 0.0015 + balloon.phase) * 8;
        const knot = balloon.y + balloon.size * 1.25;
        strokes.push(
          `M${f(x)} ${f(balloon.y - balloon.size * 1.2)} C${f(x + balloon.size)} ${f(balloon.y - balloon.size * 1.2)} ${f(x + balloon.size)} ${f(knot - 2)} ${f(x)} ${f(knot)} ` +
            `C${f(x - balloon.size)} ${f(knot - 2)} ${f(x - balloon.size)} ${f(balloon.y - balloon.size * 1.2)} ${f(x)} ${f(balloon.y - balloon.size * 1.2)}`,
          `M${f(x)} ${f(knot)} Q${f(x + 4 * Math.sin(now * 0.003))} ${f(knot + 12)} ${f(x - 2)} ${f(knot + 24)}`
        );
      }

      // Waves rolling along the floor.
      const sea = intensity("waves");
      if (sea > 0) {
        for (const [offset, height] of [[0, 4], [1.7, 2.5]] as const) {
          const points: string[] = [];
          for (let x = 0; x <= view.width; x += 12) {
            points.push(`${f(x)} ${f(floor - 2 - (Math.sin(x * 0.05 - now * 0.003 + offset) + 1) * height * sea)}`);
          }
          strokes.push(`M${points.join(" L")}`);
        }
      }

      // Sparkle: little glints popping around him.
      const shine = intensity("sparkle");
      if (view.head && chance(shine * 0.2) && sparkles.length < 14) {
        sparkles.push({
          x: view.head.x + (random() - 0.5) * 90 * unit,
          y: view.head.y + (random() - 0.2) * 100 * unit,
          born: now,
          phase: 0,
          size: 3 + random() * 2.5
        });
      }
      sparkles = sparkles.filter((sparkle) => now - sparkle.born < 600);
      for (const sparkle of sparkles) {
        const t = (now - sparkle.born) / 600;
        strokes.push(twinkle(sparkle.x, sparkle.y, sparkle.size * Math.sin(Math.PI * t)));
      }

      // Clouds drifting across the top, fog banks along the floor.
      const cloudy = intensity("clouds");
      if (cloudy > 0) {
        for (let cloud = 0; cloud < 3; cloud += 1) {
          const x = ((now * 0.008 + cloud * view.width * 0.4) % (view.width + 120)) - 60;
          const y = 18 + cloud * 14;
          const size = (14 + cloud * 4) * (0.6 + 0.4 * cloudy);
          back.push(
            `M${f(x - size)} ${f(y)} A${f(size * 0.5)} ${f(size * 0.45)} 0 0 1 ${f(x - size * 0.2)} ${f(y - size * 0.3)} ` +
            `A${f(size * 0.6)} ${f(size * 0.55)} 0 0 1 ${f(x + size * 0.6)} ${f(y - size * 0.15)} A${f(size * 0.4)} ${f(size * 0.4)} 0 0 1 ${f(x + size)} ${f(y)} Z`
          );
        }
      }
      const foggy = intensity("fog");
      if (foggy > 0) {
        for (let bank = 0; bank < 3; bank += 1) {
          const points: string[] = [];
          for (let x = -20; x <= view.width + 20; x += 24) {
            points.push(`${f(x + Math.sin(now * 0.0006 + bank) * 20)} ${f(floor - 6 - bank * 9 + Math.sin(x * 0.03 + now * 0.001 + bank) * 3)}`);
          }
          back.push(`M${points.join(" L")}`);
        }
      }

      // A UFO hovers over him and beams him up a little.
      const ufo = intensity("ufo");
      let beam = 0;
      if (ufo > 0 && view.head) {
        const x = view.head.x + Math.sin(now * 0.0015) * 12;
        const y = 18 + (1 - ufo) * -40;
        strokes.push(
          `M${f(x - 18)} ${f(y)} Q${f(x)} ${f(y + 8)} ${f(x + 18)} ${f(y)} Q${f(x)} ${f(y - 6)} ${f(x - 18)} ${f(y)}`,
          `M${f(x - 7)} ${f(y - 3)} Q${f(x)} ${f(y - 13)} ${f(x + 7)} ${f(y - 3)}`
        );
        if (ufo > 0.7) {
          beam = (ufo - 0.7) / 0.3;
          back.push(`M${f(x - 6)} ${f(y + 4)} L${f(x - 26)} ${f(floor)} M${f(x + 6)} ${f(y + 4)} L${f(x + 26)} ${f(floor)}`);
        }
      }

      // Now and then a shark fin cruises through the waves.
      if (sea > 0.5) {
        const lap = (now * 0.06) % (view.width * 3);
        if (lap < view.width + 40) {
          const x = view.width + 20 - lap;
          strokes.push(`M${f(x - 7)} ${f(floor - 4)} L${f(x + 2)} ${f(floor - 16)} Q${f(x + 4)} ${f(floor - 8)} ${f(x + 8)} ${f(floor - 4)}`);
        }
      }

      return { strokes: strokes.join(" "), fills: fills.join(" "), back: back.join(" "), wind, beam };
    }
  };
}
