import { createLyricWeather, type Effect } from "./lyricWeather";
import { drawScenery, type SceneryView } from "./scenery";

// Random little things that happen around the dancer: gusts of wind, birds, a butterfly,
// a paper plane, and music notes drifting off the headphones. Everything is drawn into two
// SVG paths (strokes and fills) in stage pixels.

export type AmbienceView = {
  width: number;
  height: number;
  floorY: number;
  /** The dancer's head in stage pixels, and pixels per body unit. */
  head: { x: number; y: number; scale: number } | null;
  /** Notes only drift off the headphones while they are on and the music is playing. */
  notesFromHeadphones: boolean;
  /** Where the dancer is and how fast he is moving (pixels per ms); moving makes wind. */
  motion?: { x: number; top: number; bottom: number; vx: number } | null;
  /** Where the board meets a rail while grinding. */
  sparks?: { x: number; y: number } | null;
  /** The words being sung right now; they can set the weather (see lyricWeather.ts). */
  lyric?: string;
  /** Settings: what's allowed to happen, and how often (chaos 0.6..1.4). */
  passersBy?: boolean;
  lyricWeather?: boolean;
  chaos?: number;
  /** Real weather outside, shown quietly in the background. */
  ambientWeather?: Effect[];
  /** Backdrop, crowd, and sky (null when scenery is off). */
  scenery?: Omit<SceneryView, "width" | "floorY"> | null;
};

export type AmbienceFrame = {
  strokes: string;
  fills: string;
  /** Drawn behind the dancer: things farther away. */
  backStrokes: string;
  /** Something worth watching, so he can turn his head to follow it. */
  lookAt: number | null;
  /** A UFO beam lifting him, 0..1. */
  beam: number;
  /** Signed wind strength along the screen's x axis, -1..1. */
  wind: number;
};

type Random = () => number;

type Gust = {
  kind: "gust";
  start: number;
  duration: number;
  direction: 1 | -1;
  strength: number;
  streaks: Array<{ y: number; delay: number; length: number; curl: boolean }>;
  leaves: Array<{ y: number; delay: number; spin: number; drift: number; size: number }>;
};

type Birds = {
  kind: "birds";
  start: number;
  direction: 1 | -1;
  y: number;
  speed: number;
  size: number;
  flock: Array<{ dx: number; dy: number; phase: number }>;
};

type Butterfly = {
  kind: "butterfly";
  start: number;
  fromLeft: boolean;
  perches: boolean;
  wander: number;
};

type PaperPlane = {
  kind: "plane";
  start: number;
  direction: 1 | -1;
  y: number;
  loops: boolean;
};

type Species = "dog" | "cat" | "pigeon" | "jogger" | "cyclist" | "skater";

type Passer = {
  kind: "passer";
  species: Species;
  start: number;
  direction: 1 | -1;
  /** Farther back: smaller, fainter, and behind the dancer. */
  behind: boolean;
  speed: number;
};

type Event = Gust | Birds | Butterfly | PaperPlane | Passer;

type Note = { born: number; x: number; y: number; sway: number; beamed: boolean };
type Streak = { born: number; x: number; y: number; direction: 1 | -1; length: number; drift: number };
type Spark = { born: number; x: number; y: number; vx: number; vy: number };

const firstEventDelay: [number, number] = [5000, 9000];
const eventGap: [number, number] = [9000, 24000];
const noteGap: [number, number] = [900, 1700];
const noteLifeMs = 2600;
const butterflyArriveMs = 3200;
const butterflyPerchMs = 3800;
const butterflyLeaveMs = 2600;
const streakLifeMs = 460;
const sparkLifeMs = 380;
const movingSpeed = 0.06;

function between(random: Random, [low, high]: [number, number]) {
  return low + (high - low) * random();
}

function smoothStep(value: number) {
  const clamped = Math.min(1, Math.max(0, value));
  return clamped * clamped * (3 - 2 * clamped);
}

const f = (value: number) => value.toFixed(1);

function pickEvent(random: Random, now: number, view: AmbienceView): Event {
  // Wind mostly comes from his own movement now, so natural gusts are the rarest event.
  const roll = random() * 15;
  const direction: 1 | -1 = random() < 0.5 ? 1 : -1;

  if (roll < 1) {
    const usable = Math.max(40, view.floorY - 20);
    return {
      kind: "gust",
      start: now,
      duration: between(random, [3800, 6000]),
      direction,
      strength: between(random, [0.6, 1]),
      streaks: Array.from({ length: 4 + Math.floor(random() * 3) }, () => ({
        y: 20 + random() * usable * 0.85,
        delay: random() * 1800,
        length: between(random, [60, 130]),
        curl: random() < 0.45
      })),
      leaves: Array.from({ length: 3 + Math.floor(random() * 4) }, () => ({
        y: 30 + random() * usable * 0.8,
        delay: random() * 2200,
        spin: between(random, [3, 7]) * (random() < 0.5 ? 1 : -1),
        drift: between(random, [10, 26]),
        size: between(random, [5, 8])
      }))
    };
  }
  if (roll < 6) {
    const flocking = random() < 0.4;
    return {
      kind: "birds",
      start: now,
      direction,
      y: 18 + random() * Math.max(20, view.floorY * 0.3),
      speed: between(random, [0.09, 0.15]),
      size: between(random, [10, 15]),
      flock: flocking
        ? [{ dx: 0, dy: 0, phase: 0 }, { dx: -22, dy: 12, phase: 1.3 }, { dx: -22, dy: -12, phase: 2.1 }]
        : [{ dx: 0, dy: 0, phase: 0 }]
    };
  }
  if (roll < 8) {
    return { kind: "butterfly", start: now, fromLeft: random() < 0.5, perches: random() < 0.65, wander: random() * 10 };
  }
  if (roll < 9) {
    return { kind: "plane", start: now, direction, y: 30 + random() * Math.max(20, view.floorY * 0.35), loops: random() < 0.5 };
  }

  // Someone or something passing by, in front of him or farther back.
  const species: Species = roll < 10.2 ? "dog" : roll < 11.2 ? "jogger" : roll < 12.2 ? "cyclist" : roll < 13.2 ? "cat" : roll < 14.1 ? "skater" : "pigeon";
  const usuallyBehind = species === "jogger" || species === "cyclist" || species === "skater";
  const speeds: Record<Species, number> = { dog: 0.2, jogger: 0.11, cyclist: 0.24, cat: 0.045, skater: 0.19, pigeon: 0.028 };
  return {
    kind: "passer",
    species,
    start: now,
    direction,
    behind: random() < (usuallyBehind ? 0.7 : 0.25),
    speed: speeds[species] * between(random, [0.85, 1.15])
  };
}

// ---------------------------------------------------------------------------
// Passers-by, drawn at ground level in stage pixels; `s` is pixels per body unit.

function limb(from: { x: number; y: number }, angle: number, length: number, direction: 1 | -1) {
  return { x: from.x + Math.sin(angle) * length * direction, y: from.y + Math.cos(angle) * length };
}

function pathOf(points: Array<{ x: number; y: number }>) {
  return `M${points.map((point) => `${f(point.x)} ${f(point.y)}`).join(" L")}`;
}

function circlePath(x: number, y: number, radius: number) {
  return `M${f(x + radius)} ${f(y)} A${f(radius)} ${f(radius)} 0 1 0 ${f(x - radius)} ${f(y)} A${f(radius)} ${f(radius)} 0 1 0 ${f(x + radius)} ${f(y)}`;
}

function drawRunner(x: number, ground: number, s: number, phase: number, direction: 1 | -1) {
  const bob = Math.abs(Math.sin(phase)) * 3 * s;
  const hip = { x, y: ground - 50 * s - bob };
  const neck = { x: x + direction * 6 * s, y: hip.y - 38 * s };
  const parts = [pathOf([hip, neck]), circlePath(neck.x + direction * 3 * s, neck.y - 13 * s, 9 * s)];
  for (const side of [0, Math.PI]) {
    const swing = Math.sin(phase + side);
    const knee = limb(hip, swing * 0.7, 26 * s, direction);
    const foot = limb(knee, swing * 0.7 - (0.4 + Math.max(0, Math.sin(phase + side + 1)) * 1.1), 26 * s, direction);
    parts.push(pathOf([hip, knee, foot]));
    const elbow = limb(neck, -swing * 0.8, 18 * s, direction);
    const hand = limb(elbow, -swing * 0.8 + 1.4, 16 * s, direction);
    parts.push(pathOf([neck, elbow, hand]));
  }
  return parts.join(" ");
}

function drawDog(x: number, ground: number, s: number, phase: number, direction: 1 | -1) {
  const bob = Math.abs(Math.sin(phase)) * 2 * s;
  const back = { x: x - direction * 14 * s, y: ground - 22 * s - bob };
  const front = { x: x + direction * 12 * s, y: ground - 24 * s - bob };
  const head = { x: x + direction * 20 * s, y: ground - 32 * s - bob };
  const parts = [
    pathOf([back, front, head]),
    circlePath(head.x + direction * 2 * s, head.y - 2 * s, 5 * s),
    pathOf([{ x: head.x + direction * 6 * s, y: head.y }, { x: head.x + direction * 10 * s, y: head.y + 1 * s }]),
    pathOf([{ x: head.x, y: head.y - 5 * s }, { x: head.x - direction * 3 * s, y: head.y - 1 * s }]),
    // Tail wagging.
    pathOf([back, { x: back.x - direction * 7 * s, y: back.y - (8 + 4 * Math.sin(phase * 3)) * s }])
  ];
  for (const [hip, offset] of [[back, 0], [front, Math.PI]] as const) {
    for (const side of [0, Math.PI]) {
      const swing = Math.sin(phase + offset + side) * 0.6;
      parts.push(pathOf([hip, limb(hip, swing, 11 * s, direction), limb(limb(hip, swing, 11 * s, direction), swing * 0.4, 10 * s, direction)]));
    }
  }
  return parts.join(" ");
}

function drawCat(x: number, ground: number, s: number, phase: number, direction: 1 | -1) {
  const back = { x: x - direction * 11 * s, y: ground - 16 * s };
  const front = { x: x + direction * 9 * s, y: ground - 17 * s };
  const head = { x: x + direction * 15 * s, y: ground - 22 * s };
  const parts = [
    `M${f(back.x)} ${f(back.y)} Q${f(x)} ${f(ground - 22 * s)} ${f(front.x)} ${f(front.y)}`,
    circlePath(head.x, head.y, 4.5 * s),
    pathOf([{ x: head.x - direction * 3 * s, y: head.y - 3 * s }, { x: head.x - direction * 2 * s, y: head.y - 8 * s }, { x: head.x, y: head.y - 4 * s }]),
    pathOf([{ x: head.x + direction * 1 * s, y: head.y - 4 * s }, { x: head.x + direction * 3 * s, y: head.y - 8 * s }, { x: head.x + direction * 4 * s, y: head.y - 3 * s }]),
    // Tail up and curling.
    `M${f(back.x)} ${f(back.y)} Q${f(back.x - direction * 10 * s)} ${f(back.y - 6 * s)} ${f(back.x - direction * 7 * s)} ${f(back.y - (18 + 2 * Math.sin(phase)) * s)}`
  ];
  for (const [hip, offset] of [[back, 0], [front, Math.PI]] as const) {
    for (const side of [0, Math.PI]) {
      const swing = Math.sin(phase + offset + side) * 0.35;
      parts.push(pathOf([hip, limb(hip, swing, 16 * s, direction)]));
    }
  }
  return parts.join(" ");
}

function drawPigeon(x: number, ground: number, s: number, phase: number, direction: 1 | -1) {
  // Head bobs with each step; every so often it stops to peck.
  const peck = Math.max(0, Math.sin(phase * 0.23)) ** 8;
  const bob = Math.sin(phase) * 2 * s;
  const body = { x, y: ground - 8 * s };
  const head = { x: x + direction * (6 + bob / s) * s, y: ground - (14 - 9 * peck) * s };
  return [
    `M${f(body.x - direction * 8 * s)} ${f(body.y - 1 * s)} Q${f(body.x)} ${f(body.y - 9 * s)} ${f(body.x + direction * 5 * s)} ${f(body.y - 3 * s)} Q${f(body.x)} ${f(body.y + 3 * s)} ${f(body.x - direction * 8 * s)} ${f(body.y - 1 * s)}`,
    circlePath(head.x, head.y, 2.6 * s),
    pathOf([{ x: head.x + direction * 2.5 * s, y: head.y }, { x: head.x + direction * 5 * s, y: head.y + 1 * s }]),
    pathOf([body, { x: body.x + Math.sin(phase) * 2 * s, y: ground }]),
    pathOf([body, { x: body.x - Math.sin(phase) * 2 * s, y: ground }])
  ].join(" ");
}

function drawCyclist(x: number, ground: number, s: number, phase: number, direction: 1 | -1) {
  const radius = 10 * s;
  const rear = { x: x - direction * 16 * s, y: ground - radius };
  const front = { x: x + direction * 16 * s, y: ground - radius };
  const crank = { x, y: ground - radius };
  const seat = { x: x - direction * 5 * s, y: ground - 30 * s };
  const bars = { x: x + direction * 12 * s, y: ground - 33 * s };
  const parts = [circlePath(rear.x, rear.y, radius), circlePath(front.x, front.y, radius), pathOf([rear, seat, crank, rear]), pathOf([seat, bars, front])];
  for (const wheel of [rear, front]) {
    for (let spoke = 0; spoke < 2; spoke += 1) {
      const angle = phase * direction + (spoke * Math.PI) / 2;
      parts.push(pathOf([
        { x: wheel.x - Math.cos(angle) * radius, y: wheel.y - Math.sin(angle) * radius },
        { x: wheel.x + Math.cos(angle) * radius, y: wheel.y + Math.sin(angle) * radius }
      ]));
    }
  }
  // Rider pedalling.
  const shoulder = { x: x + direction * 6 * s, y: seat.y - 30 * s };
  parts.push(pathOf([seat, shoulder]), circlePath(shoulder.x + direction * 4 * s, shoulder.y - 11 * s, 7.5 * s), pathOf([shoulder, bars]));
  for (const side of [0, Math.PI]) {
    const pedal = { x: crank.x + Math.cos(phase + side) * 6 * s, y: crank.y + Math.sin(phase + side) * 6 * s };
    const knee = { x: (seat.x + pedal.x) / 2 + direction * 8 * s, y: (seat.y + pedal.y) / 2 - 4 * s };
    parts.push(pathOf([seat, knee, pedal]));
  }
  return parts.join(" ");
}

function drawSkater(x: number, ground: number, s: number, phase: number, direction: 1 | -1) {
  const sway = Math.sin(phase * 0.3) * 0.08;
  const hip = { x, y: ground - 48 * s };
  const neck = { x: x + Math.sin(sway) * 38 * s, y: hip.y - 36 * s };
  return [
    pathOf([{ x: x - 18 * s, y: ground - 5 * s }, { x: x + 18 * s, y: ground - 5 * s }]),
    circlePath(x - 11 * s, ground - 2 * s, 2.2 * s),
    circlePath(x + 11 * s, ground - 2 * s, 2.2 * s),
    pathOf([{ x: x - 9 * s, y: ground - 6 * s }, { x: x - 4 * s, y: hip.y + 20 * s }, hip, { x: x + 4 * s, y: hip.y + 20 * s }, { x: x + 10 * s, y: ground - 6 * s }]),
    pathOf([hip, neck]),
    circlePath(neck.x, neck.y - 12 * s, 9 * s),
    pathOf([{ x: neck.x - 22 * s, y: neck.y + 8 * s }, neck, { x: neck.x + 22 * s, y: neck.y + 6 * s }])
  ].join(" ");
}

const passerDrawers: Record<Species, typeof drawRunner> = {
  dog: drawDog,
  cat: drawCat,
  pigeon: drawPigeon,
  jogger: drawRunner,
  cyclist: drawCyclist,
  skater: drawSkater
};

function getPasserX(event: Passer, now: number, view: AmbienceView) {
  const travelled = (now - event.start) * event.speed;
  return event.direction === 1 ? -60 + travelled : view.width + 60 - travelled;
}

function drawPasser(event: Passer, now: number, view: AmbienceView, out: { strokes: string[]; back: string[] }) {
  const unit = view.head?.scale ?? 1.4;
  const scale = unit * (event.behind ? 0.55 : 0.9);
  const ground = event.behind ? view.floorY - 18 : view.floorY + 2;
  const x = getPasserX(event, now, view);
  const stepRate = { dog: 0.02, cat: 0.008, pigeon: 0.012, jogger: 0.011, cyclist: 0.012, skater: 0.01 }[event.species];
  const drawing = passerDrawers[event.species](x, ground, scale, (now - event.start) * stepRate, event.direction);
  (event.behind ? out.back : out.strokes).push(drawing);
  return x;
}

function wavyLine(x: number, y: number, length: number, direction: 1 | -1, time: number, curl: boolean) {
  const points: string[] = [];
  for (let step = 0; step <= 8; step += 1) {
    const along = (step / 8) * length;
    points.push(`${f(x - direction * along)} ${f(y + Math.sin(along * 0.07 + time * 0.006) * 3)}`);
  }
  let path = `M${points.join(" L")}`;
  if (curl) {
    // A little hand-drawn swirl at the head of the streak.
    const radius = 6;
    const cx = x + direction * radius * 0.2;
    const cy = y - radius;
    path += ` M${f(x)} ${f(y)} A${radius} ${radius} 0 1 ${direction === 1 ? 0 : 1} ${f(cx)} ${f(cy - radius * 0.9)}`;
  }
  return path;
}

function leafPath(x: number, y: number, size: number, angle: number) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const at = (px: number, py: number) => `${f(x + px * cos - py * sin)} ${f(y + px * sin + py * cos)}`;
  return `M${at(-size, 0)} Q${at(0, -size * 0.7)} ${at(size, 0)} Q${at(0, size * 0.7)} ${at(-size, 0)} ` +
    `M${at(-size * 1.3, 0)} L${at(size * 0.6, 0)}`;
}

function drawGust(event: Gust, now: number, view: AmbienceView, out: { strokes: string[] }) {
  const elapsed = now - event.start;
  const travel = view.width + 300;
  for (const streak of event.streaks) {
    const t = (elapsed - streak.delay) / 1300;
    if (t < 0 || t > 1) continue;
    const head = event.direction === 1 ? -150 + travel * t : view.width + 150 - travel * t;
    out.strokes.push(wavyLine(head, streak.y, streak.length, event.direction, now, streak.curl));
  }
  for (const leaf of event.leaves) {
    const t = (elapsed - leaf.delay) / 2600;
    if (t < 0 || t > 1) continue;
    const x = event.direction === 1 ? -20 + (view.width + 40) * t : view.width + 20 - (view.width + 40) * t;
    const y = leaf.y + Math.sin(t * 9) * leaf.drift + t * 18;
    out.strokes.push(leafPath(x, y, leaf.size, t * leaf.spin * Math.PI));
  }
}

function getGustWind(event: Gust, now: number) {
  const t = (now - event.start) / event.duration;
  if (t <= 0 || t >= 1) return 0;
  const envelope = smoothStep(t / 0.2) * (1 - smoothStep((t - 0.65) / 0.35));
  const flutter = 0.8 + 0.2 * Math.sin(now * 0.011) * Math.sin(now * 0.0047);
  return event.direction * event.strength * envelope * flutter;
}

function birdPath(x: number, y: number, size: number, flap: number) {
  const tip = -Math.sin(flap) * size * 0.6;
  const shoulder = -size * 0.3 + tip * 0.25;
  return `M${f(x - size)} ${f(y + tip)} Q${f(x - size * 0.45)} ${f(y + shoulder)} ${f(x)} ${f(y)} ` +
    `Q${f(x + size * 0.45)} ${f(y + shoulder)} ${f(x + size)} ${f(y + tip)}`;
}

function drawBirds(event: Birds, now: number, view: AmbienceView, out: { strokes: string[] }) {
  const elapsed = now - event.start;
  const lead = event.direction === 1 ? -40 + elapsed * event.speed : view.width + 40 - elapsed * event.speed;
  for (const bird of event.flock) {
    // Flap for a while, glide for a moment, repeat.
    const cycle = (elapsed / 1000 + bird.phase) % 3;
    const gliding = cycle > 2.2;
    const flap = gliding ? 0.35 : elapsed * 0.022 + bird.phase * 4;
    const x = lead + event.direction * bird.dx;
    const y = event.y + bird.dy + Math.sin(elapsed * 0.003 + bird.phase) * 4 + (gliding ? 0 : Math.sin(flap) * 1.2);
    out.strokes.push(birdPath(x, y, event.size, flap));
  }
}

function birdsDone(event: Birds, now: number, view: AmbienceView) {
  return (now - event.start) * event.speed > view.width + 140;
}

function drawWings(x: number, y: number, size: number, flap: number, out: { strokes: string[] }) {
  const open = 0.25 + 0.75 * Math.abs(Math.sin(flap));
  const wing = (side: -1 | 1) => {
    const w = size * open * side;
    return `M${f(x)} ${f(y)} C${f(x + w * 1.4)} ${f(y - size * 1.3)} ${f(x + w * 1.6)} ${f(y + size * 0.1)} ${f(x)} ${f(y)} ` +
      `M${f(x)} ${f(y + 1)} C${f(x + w)} ${f(y + size * 0.4)} ${f(x + w * 0.9)} ${f(y + size * 1.1)} ${f(x)} ${f(y + 1)}`;
  };
  out.strokes.push(wing(-1), wing(1), `M${f(x)} ${f(y - size * 0.5)} L${f(x)} ${f(y + size * 0.7)}`);
}

function drawButterfly(event: Butterfly, now: number, view: AmbienceView, out: { strokes: string[] }) {
  const elapsed = now - event.start;
  const edgeX = event.fromLeft ? -20 : view.width + 20;
  const restY = view.floorY * 0.35;
  const head = view.head;
  const perchX = head ? head.x : view.width / 2;
  const perchY = head ? head.y - 13 * head.scale - 4 : restY;
  const flutter = (time: number) => ({
    x: Math.sin(time * 0.0031 + event.wander) * 26 + Math.sin(time * 0.0071) * 9,
    y: Math.sin(time * 0.0043 + event.wander) * 18 + Math.cos(time * 0.0093) * 7
  });
  let x: number;
  let y: number;
  let size = 5;
  let flapSpeed = 0.045;

  if (elapsed < butterflyArriveMs) {
    const t = smoothStep(elapsed / butterflyArriveMs);
    const wobble = flutter(now);
    const settle = event.perches ? 1 - t : 1;
    x = edgeX + (perchX - edgeX) * t + wobble.x * settle;
    y = restY + (perchY - restY) * (event.perches ? t : 0.3 * t) + wobble.y * settle;
  } else if (event.perches && elapsed < butterflyArriveMs + butterflyPerchMs) {
    // Resting on his head: wings fold slowly, it rides along with him.
    x = perchX;
    y = perchY;
    flapSpeed = 0.006;
  } else {
    const leaveStart = butterflyArriveMs + (event.perches ? butterflyPerchMs : 0);
    const t = (elapsed - leaveStart) / butterflyLeaveMs;
    const wobble = flutter(now);
    const exitX = event.fromLeft ? view.width + 30 : -30;
    x = perchX + (exitX - perchX) * smoothStep(t) + wobble.x * Math.min(1, t * 3);
    y = perchY - t * view.floorY * 0.5 + wobble.y * Math.min(1, t * 3);
  }
  size = Math.max(4, (head?.scale ?? 1.4) * 3.6);
  drawWings(x, y, size, now * flapSpeed, out);
}

function butterflyDone(event: Butterfly, now: number) {
  const total = butterflyArriveMs + (event.perches ? butterflyPerchMs : 0) + butterflyLeaveMs;
  return now - event.start > total;
}

function drawPlane(event: PaperPlane, now: number, view: AmbienceView, out: { strokes: string[] }) {
  const elapsed = now - event.start;
  const speed = 0.16;
  let x = event.direction === 1 ? -30 + elapsed * speed : view.width + 30 - elapsed * speed;
  let y = event.y + Math.sin(elapsed * 0.0017) * 14 + elapsed * 0.004;
  let heading = event.direction === 1 ? 0 : Math.PI;
  heading += Math.cos(elapsed * 0.0017) * 0.18 * event.direction;

  // Optional loop-the-loop through the middle of the window.
  const loopStart = (view.width / 2 + 30) / speed;
  const loopMs = 1400;
  if (event.loops && elapsed > loopStart && elapsed < loopStart + loopMs) {
    const t = (elapsed - loopStart) / loopMs;
    const angle = t * Math.PI * 2;
    const radius = 28;
    x += -event.direction * (elapsed - loopStart) * speed + event.direction * Math.sin(angle) * radius;
    y += -(1 - Math.cos(angle)) * radius;
    heading = event.direction === 1 ? -angle : Math.PI + angle;
  } else if (event.loops && elapsed >= loopStart + loopMs) {
    x -= event.direction * loopMs * speed;
  }

  const cos = Math.cos(heading);
  const sin = Math.sin(heading);
  const at = (px: number, py: number) => `${f(x + px * cos - py * sin)} ${f(y + px * sin + py * cos)}`;
  out.strokes.push(
    `M${at(12, 0)} L${at(-9, -7)} L${at(-5, 0)} L${at(-9, 3)} Z M${at(12, 0)} L${at(-5, 0)}`
  );
}

function planeDone(event: PaperPlane, now: number, view: AmbienceView) {
  return (now - event.start) * 0.16 > view.width + 60 + (event.loops ? 230 : 0);
}

function drawNote(note: Note, now: number, out: { strokes: string[]; fills: string[] }) {
  const t = (now - note.born) / noteLifeMs;
  const shrink = 1 - smoothStep((t - 0.6) / 0.4);
  const size = 4.2 * shrink;
  if (size < 0.4) return;
  const x = note.x + Math.sin(t * 6 + note.sway) * 8 + note.sway * t * 6;
  const y = note.y - t * 46;
  const headAt = (hx: number, hy: number) =>
    `M${f(hx - size)} ${f(hy)} a${f(size)} ${f(size * 0.72)} -20 1 0 ${f(size * 2)} 0 a${f(size)} ${f(size * 0.72)} -20 1 0 ${f(-size * 2)} 0`;

  if (note.beamed) {
    const gap = size * 3;
    out.fills.push(headAt(x, y), headAt(x + gap, y - size * 0.6));
    out.strokes.push(
      `M${f(x + size)} ${f(y)} L${f(x + size)} ${f(y - size * 3.4)} L${f(x + gap + size)} ${f(y - size * 4)} L${f(x + gap + size)} ${f(y - size * 0.6)}`
    );
  } else {
    out.fills.push(headAt(x, y));
    out.strokes.push(
      `M${f(x + size)} ${f(y)} L${f(x + size)} ${f(y - size * 3.6)} Q${f(x + size * 2.6)} ${f(y - size * 2.6)} ${f(x + size * 2.2)} ${f(y - size * 1.4)}`
    );
  }
}

export function createAmbience(random: Random = Math.random) {
  const weather = createLyricWeather(random);
  let event: Event | null = null;
  let nextEventAt: number | null = null;
  let nextNoteAt = 0;
  let notes: Note[] = [];
  let streaks: Streak[] = [];
  let sparks: Spark[] = [];
  let nextStreakAt = 0;
  let nextSparkAt = 0;

  function isDone(current: Event, now: number, view: AmbienceView) {
    switch (current.kind) {
      case "gust":
        return now - current.start > current.duration + 2600;
      case "birds":
        return birdsDone(current, now, view);
      case "butterfly":
        return butterflyDone(current, now);
      case "plane":
        return planeDone(current, now, view);
      case "passer":
        return (now - current.start) * current.speed > view.width + 140;
    }
  }

  return {
    update(now: number, view: AmbienceView): AmbienceFrame {
      if (nextEventAt === null) nextEventAt = now + between(random, firstEventDelay);
      if (!event && now >= nextEventAt) {
        event = pickEvent(random, now, view);
        if (event.kind === "passer" && view.passersBy === false) event = null;
        if (!event) nextEventAt = now + between(random, eventGap) / (view.chaos ?? 1);
      }
      if (event && isDone(event, now, view)) {
        event = null;
        nextEventAt = now + between(random, eventGap) / (view.chaos ?? 1);
      }

      const out = { strokes: [] as string[], fills: [] as string[], back: [] as string[] };
      let lookAt: number | null = null;
      let wind = 0;
      if (event?.kind === "gust") {
        drawGust(event, now, view, out);
        wind = getGustWind(event, now);
      } else if (event?.kind === "birds") {
        drawBirds(event, now, view, out);
      } else if (event?.kind === "butterfly") {
        drawButterfly(event, now, view, out);
      } else if (event?.kind === "plane") {
        drawPlane(event, now, view, out);
      } else if (event?.kind === "passer") {
        const x = drawPasser(event, now, view, out);
        if (x > -20 && x < view.width + 20) lookAt = x;
      }

      if (view.notesFromHeadphones && view.head && now >= nextNoteAt && notes.length < 4) {
        const side = random() < 0.5 ? -1 : 1;
        notes.push({
          born: now,
          x: view.head.x + side * 13 * view.head.scale,
          y: view.head.y,
          sway: side * between(random, [0.5, 1.5]),
          beamed: random() < 0.35
        });
        nextNoteAt = now + between(random, noteGap);
      }
      notes = notes.filter((note) => now - note.born < noteLifeMs);
      for (const note of notes) drawNote(note, now, out);

      // Moving through the air: streaks peel off behind him, more and longer the faster he goes.
      const motion = view.motion;
      const speed = motion ? Math.abs(motion.vx) : 0;
      if (motion && speed > movingSpeed && now >= nextStreakAt) {
        const direction: 1 | -1 = motion.vx > 0 ? 1 : -1;
        const span = Math.max(20, motion.bottom - motion.top);
        streaks.push({
          born: now,
          x: motion.x - direction * (8 + random() * 14),
          y: motion.top + random() * span * 0.95,
          direction,
          length: Math.min(90, 18 + speed * 160) * between(random, [0.6, 1.2]),
          drift: speed * 0.35
        });
        nextStreakAt = now + Math.max(35, 120 - speed * 260);
      }
      streaks = streaks.filter((streak) => now - streak.born < streakLifeMs);
      for (const streak of streaks) {
        const t = (now - streak.born) / streakLifeMs;
        const length = streak.length * (1 - t);
        const tail = streak.x - streak.direction * (streak.drift * (now - streak.born));
        const wave = Math.sin(t * 7 + streak.y) * 2;
        out.strokes.push(
          `M${f(tail)} ${f(streak.y + wave)} Q${f(tail - streak.direction * length * 0.5)} ${f(streak.y - wave)} ` +
            `${f(tail - streak.direction * length)} ${f(streak.y + wave * 0.5)}`
        );
      }

      // Grinding a rail throws sparks off the trucks.
      if (view.sparks && now >= nextSparkAt) {
        const trailing = motion && motion.vx < 0 ? 1 : -1;
        for (let count = 0; count < 2; count += 1) {
          sparks.push({
            born: now,
            x: view.sparks.x,
            y: view.sparks.y,
            vx: trailing * between(random, [0.05, 0.16]),
            vy: -between(random, [0.04, 0.14])
          });
        }
        nextSparkAt = now + 45;
      }
      sparks = sparks.filter((spark) => now - spark.born < sparkLifeMs).slice(-24);
      for (const spark of sparks) {
        const age = now - spark.born;
        const x = spark.x + spark.vx * age;
        const y = spark.y + spark.vy * age + 0.0004 * age * age;
        out.strokes.push(`M${f(x)} ${f(y)} L${f(x - spark.vx * 28)} ${f(y - (spark.vy + 0.0008 * age) * 28)}`);
      }

      if (view.scenery) out.back.push(drawScenery({ ...view.scenery, width: view.width, floorY: view.floorY }, now));
      const scene = weather.update(now, {
        width: view.width,
        height: view.height,
        floorY: view.floorY,
        head: view.head,
        lyric: view.lyric ?? "",
        lyricsOff: view.lyricWeather === false,
        ambient: view.ambientWeather,
        wind
      });
      out.strokes.push(scene.strokes);
      out.fills.push(scene.fills);
      out.back.push(scene.back);
      wind = Math.max(-1, Math.min(1, wind + scene.wind));

      return {
        strokes: out.strokes.join(" "),
        fills: out.fills.join(" "),
        backStrokes: out.back.join(" "),
        lookAt,
        wind,
        beam: scene.beam
      };
    }
  };
}
