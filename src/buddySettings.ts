// What the dancing buddy is allowed to do. Saved per machine; everything that needs a system
// permission or talks to another service starts switched off.

export type BuddySettings = {
  /** Sports and other random activities between dances. */
  activities: boolean;
  /** People and animals walking past. */
  passersBy: boolean;
  /** Weather and effects from the words being sung. */
  lyricWeather: boolean;
  /** Acting out words in the lyrics (pointing, waving, phone to ear...). */
  gestures: boolean;
  /** Hats to suit the song. */
  outfits: boolean;
  /** Night sky at night, sunrise in the morning. */
  timeOfDay: boolean;
  /** Props, scenery, and the accent pick up a colour from the album art. */
  albumColors: boolean;
  /** A stage, a skatepark, a beach, or a city behind him, and a crowd for the big moments. */
  scenery: boolean;
  /** 0 is chill (smaller moves, rarer events), 100 is chaotic. */
  chaos: number;
  /** Frames drawn a second, 20 to 60: smoother costs more CPU. Battery caps it at 20. */
  fps: number;
  /** Listen to the system audio for the real beat and loudness (needs Screen Recording access). */
  listen: boolean;
  /** Mirror the real weather where you are. */
  localWeather: boolean;
  city: string;
  /** "auto" picks a hat for the genre and weather; otherwise always wear this one. */
  hat: "auto" | "none" | "cap" | "backwards-cap" | "beanie" | "cowboy" | "bucket";
};

export const hatChoices: Array<BuddySettings["hat"]> = ["auto", "none", "cap", "backwards-cap", "beanie", "cowboy", "bucket"];

export const defaultBuddySettings: BuddySettings = {
  activities: true,
  passersBy: true,
  lyricWeather: true,
  gestures: true,
  outfits: true,
  timeOfDay: true,
  albumColors: true,
  scenery: true,
  chaos: 50,
  fps: 30,
  listen: false,
  localWeather: false,
  city: "",
  hat: "auto"
};

export const buddySettingsStorageKey = "floatlyrics.buddy-settings.v1";

export function sanitizeBuddySettings(value: unknown): BuddySettings {
  const settings = { ...defaultBuddySettings };
  if (!value || typeof value !== "object") return settings;
  const input = value as Record<string, unknown>;
  for (const key of Object.keys(defaultBuddySettings) as Array<keyof BuddySettings>) {
    const candidate = input[key];
    if (typeof candidate === typeof defaultBuddySettings[key]) {
      (settings as Record<string, unknown>)[key] = candidate;
    }
  }
  settings.chaos = Math.min(100, Math.max(0, Math.round(settings.chaos)));
  settings.fps = Math.min(60, Math.max(20, Math.round(settings.fps / 10) * 10));
  settings.city = settings.city.slice(0, 80);
  if (!hatChoices.includes(settings.hat)) settings.hat = "auto";
  return settings;
}

export function getStoredBuddySettings(): BuddySettings {
  try {
    const stored = localStorage.getItem(buddySettingsStorageKey);
    return stored ? sanitizeBuddySettings(JSON.parse(stored)) : { ...defaultBuddySettings };
  } catch {
    return { ...defaultBuddySettings };
  }
}

/** Chaos as a multiplier around 1: 0.6 at chill, 1.4 at chaotic. */
export function chaosFactor(settings: BuddySettings) {
  return 0.6 + (settings.chaos / 100) * 0.8;
}
