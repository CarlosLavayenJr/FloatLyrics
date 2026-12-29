// What's behind him: a backdrop that suits the genre, a crowd for the big moments, and the sky
// for the time of day. Drawn in stage pixels into the back ambience layer.

export type SceneName = "none" | "stage" | "city" | "beach" | "skatepark";

export type SceneryView = {
  width: number;
  floorY: number;
  scene: SceneName;
  /** A chorus or solo: bring out the crowd and the spotlights. */
  bigMoment: boolean;
  /** Slow song: the crowd holds up lighters instead of jumping. */
  slow: boolean;
  beat: number;
  /** Where he stands, so the spotlights find him. */
  dancerX: number;
  /** Local hour 0-23 for the sky, or null to leave the sky alone. */
  hour: number | null;
  /** The dancer's pixels per body unit. */
  unit: number;
};

const f = (value: number) => value.toFixed(1);

function seededPositions(count: number, seed: number) {
  let state = seed;
  return Array.from({ length: count }, () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  });
}

const skyline = seededPositions(40, 11);
const crowdSpots = seededPositions(30, 23);
const skyStars = seededPositions(30, 37);

export function drawScenery(view: SceneryView, now: number) {
  const back: string[] = [];
  const ground = view.floorY - 14;
  const { width } = view;

  // Sky for the time of day.
  if (view.hour !== null) {
    const hour = view.hour;
    if (hour >= 21 || hour < 5) {
      for (let star = 0; star < 9; star += 1) {
        const x = skyStars[star * 2] * width;
        const y = 8 + skyStars[star * 2 + 1] * view.floorY * 0.35;
        const size = 1 + 0.8 * (0.5 + 0.5 * Math.sin(now * 0.002 + star));
        back.push(`M${f(x - size)} ${f(y)} L${f(x + size)} ${f(y)} M${f(x)} ${f(y - size)} L${f(x)} ${f(y + size)}`);
      }
    } else if ((hour >= 5 && hour < 8) || (hour >= 18 && hour < 21)) {
      // Sunrise on the left in the morning, sunset on the right in the evening.
      const x = hour < 12 ? width * 0.12 : width * 0.88;
      const radius = 16;
      back.push(`M${f(x - radius)} ${f(ground)} A${radius} ${radius} 0 0 1 ${f(x + radius)} ${f(ground)}`);
      for (let ray = 0; ray < 5; ray += 1) {
        const angle = Math.PI + (Math.PI * (ray + 0.5)) / 5;
        back.push(`M${f(x + Math.cos(angle) * (radius + 3))} ${f(ground + Math.sin(angle) * (radius + 3))} L${f(x + Math.cos(angle) * (radius + 9))} ${f(ground + Math.sin(angle) * (radius + 9))}`);
      }
    }
  }

  if (view.scene === "city") {
    // Skyline along the back, a few lit windows.
    let x = -10;
    let index = 0;
    while (x < width + 10) {
      const buildingWidth = 26 + skyline[index % skyline.length] * 34;
      const height = 30 + skyline[(index + 7) % skyline.length] * (view.floorY * 0.4);
      back.push(`M${f(x)} ${f(ground)} L${f(x)} ${f(ground - height)} L${f(x + buildingWidth)} ${f(ground - height)} L${f(x + buildingWidth)} ${f(ground)}`);
      for (let window = 0; window < 3; window += 1) {
        const wx = x + 6 + window * (buildingWidth - 12) / 2;
        const wy = ground - height + 10 + ((index + window) % 3) * 12;
        if ((index + window) % 2 === 0 && wy < ground - 8) back.push(`M${f(wx - 2)} ${f(wy)} L${f(wx + 2)} ${f(wy)}`);
      }
      x += buildingWidth + 4;
      index += 1;
    }
  } else if (view.scene === "beach") {
    // Horizon, a palm tree, a couple of gulls' worth of sky.
    back.push(`M0 ${f(ground - 26)} L${f(width)} ${f(ground - 26)}`);
    const palm = width * 0.86;
    const sway = Math.sin(now * 0.0008) * 3;
    back.push(`M${f(palm)} ${f(ground)} Q${f(palm - 6)} ${f(ground - 40)} ${f(palm + sway)} ${f(ground - 78)}`);
    for (const angle of [-2.6, -2.1, -1.0, -0.5]) {
      const tipX = palm + sway + Math.cos(angle) * 28;
      const tipY = ground - 78 - Math.sin(-angle) * 10 + 14;
      back.push(`M${f(palm + sway)} ${f(ground - 78)} Q${f((palm + sway + tipX) / 2)} ${f(ground - 92)} ${f(tipX)} ${f(tipY)}`);
    }
  } else if (view.scene === "skatepark") {
    // Quarter pipes at either end of the floor.
    const pipe = Math.min(70, view.floorY * 0.35);
    back.push(`M0 ${f(ground - pipe)} Q${f(pipe * 0.2)} ${f(ground)} ${f(pipe)} ${f(ground)}`);
    back.push(`M${f(width)} ${f(ground - pipe)} Q${f(width - pipe * 0.2)} ${f(ground)} ${f(width - pipe)} ${f(ground)}`);
    back.push(`M0 ${f(ground - pipe)} L${f(8)} ${f(ground - pipe)} M${f(width)} ${f(ground - pipe)} L${f(width - 8)} ${f(ground - pipe)}`);
  } else if (view.scene === "stage") {
    // Stage edge and speaker stacks; spotlights and smoke for the big moments.
    back.push(`M0 ${f(ground + 4)} L${f(width)} ${f(ground + 4)}`);
    for (const x of [14, width - 44]) {
      back.push(`M${f(x)} ${f(ground)} L${f(x)} ${f(ground - 44)} L${f(x + 30)} ${f(ground - 44)} L${f(x + 30)} ${f(ground)}`);
      for (const y of [ground - 32, ground - 12]) {
        back.push(`M${f(x + 15 + 7)} ${f(y)} A7 7 0 1 0 ${f(x + 15 - 7)} ${f(y)} A7 7 0 1 0 ${f(x + 15 + 7)} ${f(y)}`);
      }
    }
    if (view.bigMoment) {
      for (const from of [width * 0.25, width * 0.75]) {
        const sweep = Math.sin(now * 0.0012 + from) * 30;
        const target = view.dancerX + sweep;
        back.push(`M${f(from - 4)} 0 L${f(target - 28)} ${f(view.floorY)} M${f(from + 4)} 0 L${f(target + 28)} ${f(view.floorY)}`);
      }
      for (let puff = 0; puff < 5; puff += 1) {
        const x = ((puff + 0.5) / 5) * width + Math.sin(now * 0.0007 + puff) * 20;
        const radius = 10 + 4 * Math.sin(now * 0.001 + puff * 2);
        back.push(`M${f(x - radius)} ${f(view.floorY)} A${f(radius)} ${f(radius * 0.6)} 0 0 1 ${f(x + radius)} ${f(view.floorY)}`);
      }
    }
  }

  // The crowd: little figures along the back for choruses and solos.
  if (view.bigMoment && view.scene !== "none") {
    const count = Math.max(5, Math.round(width / 60));
    const s = view.unit * 0.34;
    for (let person = 0; person < count; person += 1) {
      const x = ((person + 0.3 + crowdSpots[person % crowdSpots.length] * 0.4) / count) * width;
      if (Math.abs(x - view.dancerX) < 40 * view.unit) continue;
      const hop = view.slow ? 0 : Math.max(0, Math.cos(2 * Math.PI * (view.beat + crowdSpots[(person + 5) % crowdSpots.length] * 0.2))) * 5 * s;
      const sway = view.slow ? Math.sin(now * 0.0015 + person) * 6 * s : 0;
      const hip = { x: x + sway * 0.3, y: ground + 6 - 50 * s - hop };
      const neck = { x: hip.x + sway * 0.4, y: hip.y - 36 * s };
      back.push(
        `M${f(hip.x - 8 * s)} ${f(ground + 6 - hop)} L${f(hip.x)} ${f(hip.y)} L${f(hip.x + 8 * s)} ${f(ground + 6 - hop)}`,
        `M${f(hip.x)} ${f(hip.y)} L${f(neck.x)} ${f(neck.y)}`,
        `M${f(neck.x + 8 * s)} ${f(neck.y - 10 * s)} A${f(8 * s)} ${f(8 * s)} 0 1 0 ${f(neck.x - 8 * s)} ${f(neck.y - 10 * s)} A${f(8 * s)} ${f(8 * s)} 0 1 0 ${f(neck.x + 8 * s)} ${f(neck.y - 10 * s)}`
      );
      // Arms up; slow songs hold up a lighter.
      const handY = neck.y - 30 * s;
      back.push(`M${f(neck.x - 18 * s + sway)} ${f(handY)} L${f(neck.x)} ${f(neck.y + 4 * s)} L${f(neck.x + 18 * s + sway)} ${f(handY)}`);
      if (view.slow && person % 2 === 0) {
        const fx = neck.x + 18 * s + sway;
        const flicker = 3 + Math.sin(now * 0.02 + person) * 1;
        back.push(`M${f(fx - 2)} ${f(handY)} Q${f(fx)} ${f(handY - flicker * 2)} ${f(fx + 2)} ${f(handY)}`);
      }
    }
  }

  return back.join(" ");
}
