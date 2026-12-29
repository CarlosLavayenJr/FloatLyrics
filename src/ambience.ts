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
};

export type AmbienceFrame = {
  strokes: string;
  fills: string;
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

type Event = Gust | Birds | Butterfly | PaperPlane;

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
  const roll = random() * 9;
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
  return { kind: "plane", start: now, direction, y: 30 + random() * Math.max(20, view.floorY * 0.35), loops: random() < 0.5 };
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
    }
  }

  return {
    update(now: number, view: AmbienceView): AmbienceFrame {
      if (nextEventAt === null) nextEventAt = now + between(random, firstEventDelay);
      if (!event && now >= nextEventAt) event = pickEvent(random, now, view);
      if (event && isDone(event, now, view)) {
        event = null;
        nextEventAt = now + between(random, eventGap);
      }

      const out = { strokes: [] as string[], fills: [] as string[] };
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

      return { strokes: out.strokes.join(" "), fills: out.fills.join(" "), wind };
    }
  };
}
