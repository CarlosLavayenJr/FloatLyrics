import { net } from "electron";

// Real weather for the overlay, from Open-Meteo (free, no key). Only the city name the user
// typed is sent; results are cached for twenty minutes.

export type LocalWeather = { city: string; code: number; isDay: boolean };

const cache = new Map<string, { at: number; weather: LocalWeather | null }>();
const cacheMs = 20 * 60 * 1000;

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const response = await net.fetch(url, { headers: { Accept: "application/json" } });
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

export async function getLocalWeather(city: string): Promise<LocalWeather | null> {
  const name = city.trim();
  if (name.length < 2) return null;
  const cached = cache.get(name.toLowerCase());
  if (cached && Date.now() - cached.at < cacheMs) return cached.weather;

  const place = await getJson<{ results?: Array<{ name: string; latitude: number; longitude: number }> }>(
    `https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(name)}`
  );
  const found = place?.results?.[0];
  let weather: LocalWeather | null = null;
  if (found) {
    const forecast = await getJson<{ current?: { weather_code?: number; is_day?: number } }>(
      `https://api.open-meteo.com/v1/forecast?latitude=${found.latitude}&longitude=${found.longitude}&current=weather_code,is_day`
    );
    if (typeof forecast?.current?.weather_code === "number") {
      weather = { city: found.name, code: forecast.current.weather_code, isDay: forecast.current.is_day === 1 };
    }
  }
  cache.set(name.toLowerCase(), { at: Date.now(), weather });
  return weather;
}
