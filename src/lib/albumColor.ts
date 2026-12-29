// A colour from the album art: the most vivid hue that covers a fair part of the cover, nudged
// lighter or darker until it reads against the overlay's background.

type Rgb = [number, number, number];

function toHsv([r, g, b]: Rgb) {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const delta = max - min;
  let hue = 0;
  if (delta > 0) {
    if (max === r / 255) hue = ((g - b) / 255 / delta) % 6;
    else if (max === g / 255) hue = (b - r) / 255 / delta + 2;
    else hue = (r - g) / 255 / delta + 4;
  }
  return { hue: ((hue * 60) + 360) % 360, saturation: max === 0 ? 0 : delta / max, value: max };
}

function luminance([r, g, b]: Rgb) {
  const channel = (value: number) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a: Rgb, b: Rgb) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

function parseHex(hex: string): Rgb {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean.slice(0, 6);
  const value = Number.parseInt(full, 16);
  return Number.isFinite(value) ? [(value >> 16) & 255, (value >> 8) & 255, value & 255] : [0, 0, 0];
}

const toHex = (rgb: Rgb) => `#${rgb.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("")}`.toUpperCase();

/** The cover's colour from RGBA pixels, or null for a grey or black-and-white cover. */
export function pickAlbumColor(pixels: Uint8ClampedArray | number[], background: string): string | null {
  const bins = Array.from({ length: 12 }, () => ({ weight: 0, count: 0, r: 0, g: 0, b: 0 }));
  let total = 0;
  for (let index = 0; index + 3 < pixels.length; index += 4) {
    if (pixels[index + 3] < 128) continue;
    const rgb: Rgb = [pixels[index], pixels[index + 1], pixels[index + 2]];
    const { hue, saturation, value } = toHsv(rgb);
    total += 1;
    if (saturation < 0.25 || value < 0.2) continue;
    const bin = bins[Math.floor(hue / 30) % 12];
    const weight = saturation * value;
    bin.weight += weight;
    bin.count += 1;
    bin.r += rgb[0] * weight;
    bin.g += rgb[1] * weight;
    bin.b += rgb[2] * weight;
  }
  // The hue must cover at least 4% of the cover, so a speck of colour doesn't win.
  const best = bins.filter((bin) => total > 0 && bin.count / total >= 0.04).sort((a, b) => b.weight - a.weight)[0];
  if (!best) return null;
  let rgb: Rgb = [best.r / best.weight, best.g / best.weight, best.b / best.weight];
  const back = parseHex(background);
  const lighten = luminance(back) < 0.4;
  for (let step = 0; step < 12 && contrast(rgb, back) < 3; step += 1) {
    rgb = lighten
      ? (rgb.map((c) => c + (255 - c) * 0.15) as Rgb)
      : (rgb.map((c) => c * 0.85) as Rgb);
  }
  return toHex(rgb);
}

const cache = new Map<string, string | null>();

/** Loads the cover (Spotify's image server allows it) and picks its colour. */
export async function getAlbumColor(url: string, background: string): Promise<string | null> {
  const key = `${url}|${background}`;
  if (cache.has(key)) return cache.get(key) ?? null;
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = url;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(image, 0, 0, 32, 32);
  const color = pickAlbumColor(context.getImageData(0, 0, 32, 32).data, background);
  if (cache.size > 50) cache.delete(cache.keys().next().value as string);
  cache.set(key, color);
  return color;
}
