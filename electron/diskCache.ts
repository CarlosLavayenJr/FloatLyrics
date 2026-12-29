import { app } from "electron";
import { promises as fs } from "node:fs";
import path from "node:path";

// A small JSON file in the app's data folder that remembers lookups between launches, so
// replays are instant and work offline. Oldest entries drop off past the limit.
export function createDiskCache<T>(fileName: string, maximumEntries: number) {
  let entries: Map<string, T> | null = null;
  let saveTimer: NodeJS.Timeout | null = null;
  const filePath = () => path.join(app.getPath("userData"), fileName);

  async function load() {
    if (entries) return entries;
    try {
      const parsed = JSON.parse(await fs.readFile(filePath(), "utf8")) as Array<[string, T]>;
      entries = new Map(Array.isArray(parsed) ? parsed : []);
    } catch {
      entries = new Map();
    }
    return entries;
  }

  function scheduleSave() {
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
      saveTimer = null;
      if (!entries) return;
      void fs.writeFile(filePath(), JSON.stringify([...entries])).catch(() => {
        // Losing the cache only costs a lookup.
      });
    }, 2000);
  }

  return {
    async get(key: string) {
      return (await load()).get(key);
    },
    async set(key: string, value: T) {
      const map = await load();
      map.delete(key);
      map.set(key, value);
      while (map.size > maximumEntries) map.delete(map.keys().next().value as string);
      scheduleSave();
    }
  };
}
