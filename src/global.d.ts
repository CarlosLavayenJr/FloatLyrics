import type { SpotifyPlayback } from "./lib/spotify";

export {};

declare global {
  interface Window {
    floatLyrics?: {
      toggleOverlay: () => Promise<void>;
      closeOverlay: () => Promise<void>;
      startOverlayResize: (screenX: number, screenY: number) => void;
      resizeOverlay: (screenX: number, screenY: number) => void;
      endOverlayResize: () => void;
      getSystemPlayback: () => Promise<SpotifyPlayback | null>;
      controlSpotify: (action: "previous" | "playPause" | "next") => Promise<boolean>;
      getSpotifyVolume: () => Promise<number | null>;
      getCpuUsage?: () => Promise<number>;
      setSpotifyVolume: (volume: number) => Promise<boolean>;
      getTrackInfo: (query: { title: string; artist: string; durationMs: number }) => Promise<{
        bpm: number | null;
        genres: string[];
      } | null>;
      setCaptureMode?: (mode: "clip" | "listen") => Promise<void>;
      isOnBattery?: () => Promise<boolean>;
      onBatteryChange?: (callback: (onBattery: boolean) => void) => () => void;
      saveSnapshot?: () => Promise<boolean>;
      saveClip?: (data: Uint8Array) => Promise<boolean>;
      getWeather?: (city: string) => Promise<{ city: string; code: number; isDay: boolean } | null>;
      openSpotifyAuthWindow: (authUrl: string) => Promise<void>;
      onSpotifyCallback: (callback: (callbackUrl: string) => void) => () => void;
    };
  }
}
