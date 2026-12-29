// Screen capture for two jobs: recording a short clip of the overlay, and listening to the
// system audio so the dancer can follow the real beat. Both need macOS Screen Recording access.

export async function recordOverlayClip(durationMs: number) {
  await window.floatLyrics?.setCaptureMode?.("clip");
  const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false });
  try {
    const type = MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm";
    const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 4_000_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    const stopped = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });
    recorder.start(500);
    await new Promise((resolve) => window.setTimeout(resolve, durationMs));
    recorder.stop();
    await stopped;
    const data = new Uint8Array(await new Blob(chunks, { type }).arrayBuffer());
    await window.floatLyrics?.saveClip?.(data);
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}

export type Listening = {
  /** Loudness right now, 0..1 relative to the recent loudest. */
  energy: () => number;
  /** Times (performance.now) of recent kick/bass hits. */
  onsets: () => number[];
  /** How drum-heavy the last couple of seconds were, 0..1: lots of sharp kick and snare hits. */
  drums: () => number;
  /** Tempo heard in the hits, or null while unsure. */
  tempo: () => number | null;
  stop: () => void;
};

/** Starts hearing the system audio. Throws if access is refused or unavailable. */
export async function startListening(): Promise<Listening> {
  await window.floatLyrics?.setCaptureMode?.("listen");
  const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
  stream.getVideoTracks().forEach((track) => track.stop());
  if (stream.getAudioTracks().length === 0) {
    stream.getTracks().forEach((track) => track.stop());
    throw new Error("No system audio");
  }

  const context = new AudioContext();
  const source = context.createMediaStreamSource(stream);
  const analyser = context.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.2;
  source.connect(analyser);
  const bins = new Uint8Array(analyser.frequencyBinCount);
  const bassBins = Math.max(2, Math.round((160 / (context.sampleRate / 2)) * bins.length));
  // The snare's crack lives roughly between 1.5 and 5 kHz.
  const snareFrom = Math.round((1500 / (context.sampleRate / 2)) * bins.length);
  const snareTo = Math.round((5000 / (context.sampleRate / 2)) * bins.length);
  let previousSnare = 0;
  const snareFlux: number[] = [];
  const snareHits: number[] = [];
  let sharpness = 0;

  let level = 0;
  let loudest = 1;
  let previousBass = 0;
  const flux: number[] = [];
  const hits: number[] = [];
  let timer = 0;

  // Sample about 90 times a second: overall loudness, and spectral flux in the bass for hits.
  function sample() {
    analyser.getByteFrequencyData(bins);
    let total = 0;
    let bass = 0;
    let snare = 0;
    for (let index = 0; index < bins.length; index += 1) {
      total += bins[index];
      if (index < bassBins) bass += bins[index];
      if (index >= snareFrom && index < snareTo) snare += bins[index];
    }
    const loudness = total / bins.length;
    loudest = Math.max(loudness, loudest * 0.9995);
    level += (loudness / Math.max(1, loudest) - level) * 0.15;

    const rise = Math.max(0, bass - previousBass);
    previousBass = bass;
    flux.push(rise);
    if (flux.length > 90) flux.shift();
    const mean = flux.reduce((sum, value) => sum + value, 0) / flux.length;
    const spread = Math.sqrt(flux.reduce((sum, value) => sum + (value - mean) ** 2, 0) / flux.length);
    const now = performance.now();
    if (rise > mean + spread * 1.6 && rise > 30 && now - (hits[hits.length - 1] ?? 0) > 220) {
      hits.push(now);
      if (hits.length > 40) hits.shift();
    }

    // Snare cracks: sudden jumps in the upper mids, well above their recent average.
    const snareRise = Math.max(0, snare - previousSnare);
    previousSnare = snare;
    snareFlux.push(snareRise);
    if (snareFlux.length > 90) snareFlux.shift();
    const snareMean = snareFlux.reduce((sum, value) => sum + value, 0) / snareFlux.length;
    const snareSpread = Math.sqrt(snareFlux.reduce((sum, value) => sum + (value - snareMean) ** 2, 0) / snareFlux.length);
    if (snareRise > snareMean + snareSpread * 1.8 && snareRise > 40 && now - (snareHits[snareHits.length - 1] ?? 0) > 90) {
      snareHits.push(now);
      if (snareHits.length > 60) snareHits.shift();
    }
    // How spiky the sound is: drums are all attack, pads and vocals are smooth.
    const spike = (rise + snareRise) / Math.max(1, (bass + snare) * 0.15);
    sharpness += (Math.min(1, spike) - sharpness) * 0.05;
  }
  timer = window.setInterval(sample, 11);

  return {
    energy: () => Math.min(1, Math.max(0, level)),
    onsets: () => hits.slice(),
    drums: () => {
      const now = performance.now();
      const window = 2000;
      const kicks = hits.filter((hit) => now - hit < window).length;
      const cracks = snareHits.filter((hit) => now - hit < window).length;
      // Busy (lots of hits a second) and spiky (sharp attacks) reads as heavy drums.
      const busy = Math.min(1, (kicks + cracks) / 14);
      return Math.min(1, busy * (0.6 + 0.8 * sharpness));
    },
    tempo: () => {
      // Most common gap between hits (folded into 70-150 BPM), if enough of them agree.
      const recent = hits.filter((hit) => performance.now() - hit < 8000);
      if (recent.length < 8) return null;
      const votes = new Map<number, number>();
      for (let index = 1; index < recent.length; index += 1) {
        let bpm = 60000 / (recent[index] - recent[index - 1]);
        while (bpm > 150) bpm /= 2;
        while (bpm < 70) bpm *= 2;
        const bucket = Math.round(bpm);
        for (const near of [bucket - 1, bucket, bucket + 1]) votes.set(near, (votes.get(near) ?? 0) + (near === bucket ? 2 : 1));
      }
      const [best, count] = [...votes.entries()].sort((a, b) => b[1] - a[1])[0] ?? [0, 0];
      return count >= recent.length * 0.9 ? best : null;
    },
    stop: () => {
      window.clearInterval(timer);
      stream.getTracks().forEach((track) => track.stop());
      void context.close();
    }
  };
}
