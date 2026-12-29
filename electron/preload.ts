import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("floatLyrics", {
  toggleOverlay: () => ipcRenderer.invoke("overlay:toggle"),
  closeOverlay: () => ipcRenderer.invoke("overlay:close"),
  startOverlayResize: (screenX: number, screenY: number) =>
    ipcRenderer.send("overlay:resize-start", screenX, screenY),
  resizeOverlay: (screenX: number, screenY: number) =>
    ipcRenderer.send("overlay:resize", screenX, screenY),
  endOverlayResize: () => ipcRenderer.send("overlay:resize-end"),
  getSystemPlayback: () => ipcRenderer.invoke("spotify:get-system-playback"),
  controlSpotify: (action: "previous" | "playPause" | "next") =>
    ipcRenderer.invoke("spotify:system-control", action),
  getSpotifyVolume: () => ipcRenderer.invoke("spotify:get-volume"),
  getCpuUsage: () => ipcRenderer.invoke("app:cpu"),
  setSpotifyVolume: (volume: number) => ipcRenderer.invoke("spotify:set-volume", volume),
  getTrackInfo: (query: { title: string; artist: string; durationMs: number }) =>
    ipcRenderer.invoke("music:get-track-info", query),
  setCaptureMode: (mode: "clip" | "listen") => ipcRenderer.invoke("capture:mode", mode),
  isOnBattery: () => ipcRenderer.invoke("power:is-on-battery"),
  onBatteryChange: (callback: (onBattery: boolean) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, onBattery: boolean) => callback(onBattery);
    ipcRenderer.on("power:on-battery", listener);
    return () => ipcRenderer.removeListener("power:on-battery", listener);
  },
  saveSnapshot: () => ipcRenderer.invoke("overlay:save-snapshot"),
  saveClip: (data: Uint8Array) => ipcRenderer.invoke("overlay:save-clip", data),
  getWeather: (city: string) => ipcRenderer.invoke("weather:get", city),
  openSpotifyAuthWindow: (authUrl: string) =>
    ipcRenderer.invoke("spotify:open-auth-window", authUrl),
  onSpotifyCallback: (callback: (callbackUrl: string) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, callbackUrl: string) => {
      callback(callbackUrl);
    };

    ipcRenderer.on("spotify:callback", listener);
    return () => ipcRenderer.removeListener("spotify:callback", listener);
  }
});
