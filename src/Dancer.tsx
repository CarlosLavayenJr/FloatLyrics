import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { createAmbience, type AmbienceView } from "./ambience";
import { chaosFactor, type BuddySettings } from "./buddySettings";
import { createStats, getFavourites } from "./buddyStats";
import { hatKinds, type DanceProfile } from "./danceStyles";
import {
  actionSeconds,
  applyMood,
  getActionPose,
  getCallPose,
  getGesturePose,
  getLineDensity,
  getLineMood,
  getRapHandsPose,
  rapDensity,
  getRestingPose,
  pickGesture,
  type ActionName,
  type CallName,
  type GestureName
} from "./figureLayers";
import { startListening, type Listening } from "./lib/capture";
import { getBeatPosition, type BeatGrid } from "./lib/beat";
import { isTalkingSegment } from "./lib/nonMusic";
import { getSectionAt, type SectionKind, type SongSection } from "./lib/sections";
import type { SpotifyPlayback } from "./lib/spotify";
import type { Effect } from "./lyricWeather";
import { createPoseSpring } from "./poseSpring";
import {
  applyWind,
  blendPoses,
  describePhrase,
  getDancePose,
  getPropReveal,
  getStickDrawing,
  getTravelFraction,
  getTravelPlan,
  getTravelProps,
  handsBusy,
  phraseBeats,
  projectPropPoint,
  restPose,
  scaleMotion,
  sectionTakesOver,
  setUnlockedTricks,
  smoothStep
} from "./stickFigure";

export type BuddyKind = "off" | "mono" | "stick";

// Mono's artwork is personal and gitignored; the option only appears when it is present locally.
const privateArt = import.meta.glob<string>("./assets/private/monkey-*-ink.png", {
  eager: true,
  query: "?url",
  import: "default"
});
const monoBodyUrl = privateArt["./assets/private/monkey-body-ink.png"];
const monoArmUrl = privateArt["./assets/private/monkey-arm-ink.png"];
export const hasMonoArt = Boolean(monoBodyUrl && monoArmUrl);

const monoAspect = 1115 / 1297;
const stickUnitHeight = 124;
const sideLayoutAspect = 2.3;
const travelEveryBeats = 32;
const travelBeats = 2;
const idleBpm = 42;
const boilFrameMs = 120;
const travelEveryPhrases = 4;
const headphonesChangeMs = 1100;
const gestureCooldownMs = 3500;
const svgNamespace = "http://www.w3.org/2000/svg";
const activityMoves = ["skate", "shadow-boxing", "basketball", "football", "keepy-uppy"];

/** The genre part of a profile's label ("Rock: headbanging..." is Rock); easter eggs have none. */
function genreOf(profile: DanceProfile) {
  const genre = profile.label.split(":")[0] ?? "";
  return genre === "Easter egg" ? "" : genre;
}

// Styles that count as a banger when you skip to them.
const bangerStyles = /^(Electronic|Metal|Punk|Rock|Hip-hop|K-pop|Disco|Afrobeats|Ska|Rock and roll)\|/;
const clickActions: ActionName[] = ["high-five", "kickflip", "jump"];

type FigurePaths = { group: SVGGElement; shadow: SVGPathElement; thin: SVGPathElement; cover: SVGPathElement; thick: SVGPathElement };

type StickFigure = {
  partner?: FigurePaths;
  props: SVGPathElement;
  group: SVGGElement;
  shadow: SVGPathElement;
  thin: SVGPathElement;
  cover: SVGPathElement;
  thick: SVGPathElement;
};

export type LyricLineInfo = { index: number; text: string; durationMs: number };

type DancerProps = {
  kind: BuddyKind;
  grid: BeatGrid;
  playback: SpotifyPlayback | null;
  playbackUpdatedAt: number;
  syncAdjustmentMs: number;
  profile: DanceProfile;
  sections: SongSection[];
  /** The lyric being sung (and the next line), for lyric-driven weather. */
  lyric: string;
  /** The line being sung right now, for gestures, mood, and singing along. */
  lyricLine: LyricLineInfo | null;
  settings: BuddySettings;
  onStats: (stats: Array<{ label: string; value: string }>) => void;
  onListenStatus: (status: string) => void;
  onWeatherStatus: (status: string) => void;
  controlsRef: RefObject<HTMLElement | null>;
};

function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

// Open-Meteo weather codes to quiet background effects.
function weatherEffects(code: number, isDay: boolean): { effects: Effect[]; label: string } {
  if (code === 0) return { effects: isDay ? ["sun"] : ["stars", "moon"], label: "Clear" };
  if (code <= 2) return { effects: ["clouds", isDay ? "sun" : "moon"], label: "Partly cloudy" };
  if (code === 3) return { effects: ["clouds"], label: "Cloudy" };
  if (code === 45 || code === 48) return { effects: ["fog"], label: "Foggy" };
  if (code >= 51 && code <= 57) return { effects: ["rain"], label: "Drizzle" };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { effects: ["rain", "clouds"], label: "Rain" };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { effects: ["snow", "clouds"], label: "Snow" };
  if (code >= 95) return { effects: ["storm", "clouds"], label: "Thunderstorm" };
  return { effects: [], label: "Mild" };
}

export default function Dancer({
  kind,
  grid,
  playback,
  playbackUpdatedAt,
  syncAdjustmentMs,
  profile,
  sections,
  lyric,
  lyricLine,
  settings,
  onStats,
  onListenStatus,
  onWeatherStatus,
  controlsRef
}: DancerProps) {
  const stage = useRef<HTMLDivElement | null>(null);
  const hitbox = useRef<HTMLDivElement | null>(null);
  const monoRig = useRef<HTMLDivElement | null>(null);
  const monoArm = useRef<HTMLDivElement | null>(null);
  const monoHeadphones = useRef<SVGSVGElement | null>(null);
  const stickSvg = useRef<SVGSVGElement | null>(null);
  const ambienceSvg = useRef<SVGSVGElement | null>(null);
  const ambienceStrokes = useRef<SVGPathElement | null>(null);
  const ambienceFills = useRef<SVGPathElement | null>(null);
  const ambienceBackSvg = useRef<SVGSVGElement | null>(null);
  const ambienceBackStrokes = useRef<SVGPathElement | null>(null);
  const boilNoise = useRef<SVGFETurbulenceElement | null>(null);
  const listening = useRef<Listening | null>(null);
  const outside = useRef<{ effects: Effect[]; snowy: boolean } | null>(null);
  const onBattery = useRef(false);
  const callbacks = useRef({ onStats, onListenStatus, onWeatherStatus });
  callbacks.current = { onStats, onListenStatus, onWeatherStatus };

  // His favourite move for each of the genres he dances to most, from past sessions.
  const [favourites] = useState(getFavourites);

  // Activities off: zero their weights (and give the pool its own cache key). His favourite for
  // the genre comes up more often.
  const effectiveProfile = useMemo<DanceProfile>(() => {
    const favourite = profile.signature ? undefined : favourites[genreOf(profile)];
    if (settings.activities && !favourite) return profile;
    const weights = { ...profile.weights };
    if (!settings.activities) for (const name of activityMoves) weights[name] = 0;
    if (favourite && weights[favourite] !== 0) weights[favourite] = Math.max(2, Math.round((weights[favourite] ?? 1) * 1.8));
    return {
      ...profile,
      key: `${profile.key}|${settings.activities ? "" : "no-activities"}|${favourite ?? ""}`,
      weights,
      travel: settings.activities ? profile.travel : { ...profile.travel, skate: 0 }
    };
  }, [profile, settings.activities, favourites]);

  const live = useRef({ grid, playback, playbackUpdatedAt, syncAdjustmentMs, profile: effectiveProfile, sections, lyric, lyricLine, settings });
  live.current = { grid, playback, playbackUpdatedAt, syncAdjustmentMs, profile: effectiveProfile, sections, lyric, lyricLine, settings };

  // Hearing the system audio, when allowed.
  useEffect(() => {
    if (!settings.listen || kind === "off") {
      listening.current?.stop();
      listening.current = null;
      callbacks.current.onListenStatus(settings.listen ? "Paused while the buddy is off" : "Off");
      return;
    }
    let cancelled = false;
    callbacks.current.onListenStatus("Asking for access…");
    startListening()
      .then((controller) => {
        if (cancelled) {
          controller.stop();
          return;
        }
        listening.current = controller;
        callbacks.current.onListenStatus("Listening: following the real beat");
      })
      .catch(() => {
        if (!cancelled) {
          callbacks.current.onListenStatus("Couldn't hear the music. Allow FloatLyrics in System Settings → Privacy → Screen Recording.");
        }
      });
    return () => {
      cancelled = true;
      listening.current?.stop();
      listening.current = null;
    };
  }, [settings.listen, kind]);

  // Real weather where you are, refreshed every twenty minutes.
  useEffect(() => {
    if (!settings.localWeather || settings.city.trim().length < 2) {
      outside.current = null;
      callbacks.current.onWeatherStatus(settings.localWeather ? "Type your city" : "Off");
      return;
    }
    let cancelled = false;
    async function refresh() {
      const weather = await window.floatLyrics?.getWeather?.(settings.city);
      if (cancelled) return;
      if (!weather) {
        outside.current = null;
        callbacks.current.onWeatherStatus("Couldn't find that city");
        return;
      }
      const mapped = weatherEffects(weather.code, weather.isDay);
      outside.current = { effects: mapped.effects, snowy: mapped.effects.includes("snow") };
      callbacks.current.onWeatherStatus(`${mapped.label} in ${weather.city}`);
    }
    const debounce = window.setTimeout(() => void refresh(), 800);
    const timer = window.setInterval(() => void refresh(), 20 * 60 * 1000);
    return () => {
      cancelled = true;
      window.clearTimeout(debounce);
      window.clearInterval(timer);
    };
  }, [settings.localWeather, settings.city]);

  // Ease off on battery.
  useEffect(() => {
    void window.floatLyrics?.isOnBattery?.().then((value) => {
      onBattery.current = value;
    });
    return window.floatLyrics?.onBatteryChange?.((value) => {
      onBattery.current = value;
    });
  }, []);

  useEffect(() => {
    const stageElement = stage.current;
    if (kind === "off" || !stageElement) return;
    const measuredStage = stageElement;
    // Captured up front: StrictMode detaches refs before effect cleanup runs.
    const stickSvgElement = stickSvg.current;
    const hitboxElement = hitbox.current;
    const ambienceLayer = ambienceSvg.current;
    const ambienceStrokePath = ambienceStrokes.current;
    const ambienceFillPath = ambienceFills.current;
    const ambienceBackLayer = ambienceBackSvg.current;
    const ambienceBackPath = ambienceBackStrokes.current;

    const reducedMotion = prefersReducedMotion();
    const stats = createStats();
    let width = 0;
    let height = 0;
    let floorY = 0;
    // Bottom of the window's top bar (its drag area), which the grab handle stays below.
    let topBarBottom = 0;
    let hitboxStyle = "";
    let figure: StickFigure | null = null;
    // Which side the stick figure is standing on (-1 left, 1 right) and the trip in progress.
    let side: -1 | 1 = -1;
    let trip: { phrase: number; from: -1 | 1; startX: number | null } | null = null;
    let animationFrame = 0;
    let lastFrameAt = performance.now();
    let pendingDelta = 0;
    let lastBoilAt = 0;
    let boilSeed = 0;
    let idleBeat = 0;
    let smoothedProgress = -1;
    let energy = 0;
    let frameCount = 0;
    let headphones = 0;
    let reachForCups = 0;
    const ambience = createAmbience();
    const poseSpring = createPoseSpring();
    let wind = 0;
    let beam = 0;
    let head: AmbienceView["head"] = null;
    let notesFromHeadphones = false;
    let layerOpacity = 0.5;
    let motion: AmbienceView["motion"] = null;
    let sparks: AmbienceView["sparks"] = null;
    let lastFigureX: number | null = null;
    let velocityX = 0;
    let lookAt: number | null = null;

    // Life between and around songs.
    let pausedSince = performance.now();
    let wasDancing = false;
    let wasPaused = true;
    let isTalking = false;
    let lastSeed = "";
    let bowedFor = "";
    let lastPhrase = Number.NaN;
    let phaseCorrection = 0;
    let lastOnsetSeen = 0;
    // Acting out the lyrics.
    let gesture: { name: GestureName; start: number } | null = null;
    let lastGestureAt = -Infinity;
    let lastLineIndex = -1;
    let lineStartedAt = 0;
    let mood = 0;
    let moodTarget = 0;
    // Things you make him do.
    let action: { name: ActionName; start: number } | null = null;
    let forcedMove: { name: string; phrase: number } | null = null;
    let boostUntil = 0;
    let customX: number | null = null;
    let drag: { x: number; y: number; pointerId: number; moved: boolean; startX: number; startY: number } | null = null;
    let fall: { lift: number; speed: number } | null = null;
    let lastWaveAt = 0;
    let lastYawnAt = performance.now();
    let drumsHeavySince: number | null = null;
    // Personality: tired late in a long session, hyped when you skip to a banger.
    let sessionStartedAt = performance.now();
    let fatigue = 0;
    let lastFraction = 0;
    let hypeCheckAt: number | null = null;
    let countedGenre = "";
    // Phrases start where song sections (or lyric cues) start; a short crossfade covers the shift.
    let anchor = 0;
    let previousAnchor = 0;
    let anchorChangedAt = -Infinity;
    let cue: { name: string; startBeat: number } | null = null;
    let call: { name: CallName; start: number } | null = null;
    let rap: { start: number; seconds: number } | null = null;
    let lastRawBeat = 0;
    let figureBox = { x: 0, top: 0, width: 0, height: 0 };

    function startAction(name: ActionName, now = performance.now()) {
      action = { name, start: now };
    }

    function measure() {
      width = measuredStage.clientWidth;
      height = measuredStage.clientHeight;
      const stageTop = measuredStage.getBoundingClientRect().top;
      const topBar = measuredStage.parentElement?.querySelector(".top-bar");
      topBarBottom = topBar ? topBar.getBoundingClientRect().bottom - stageTop : 0;
      const controls = controlsRef.current;
      floorY = controls
        ? Math.min(height - 4, controls.getBoundingClientRect().top - stageTop + 2)
        : height - 8;
      if (kind === "stick") buildStickFigure();
      ambienceLayer?.setAttribute("viewBox", `0 0 ${Math.max(1, width)} ${Math.max(1, height)}`);
      ambienceBackLayer?.setAttribute("viewBox", `0 0 ${Math.max(1, width)} ${Math.max(1, height)}`);
    }

    function buildStickFigure() {
      const svg = stickSvgElement;
      if (!svg) return;
      svg.setAttribute("viewBox", `0 0 ${Math.max(1, width)} ${Math.max(1, height)}`);
      if (figure) return;

      // The line boil goes on a group rather than the whole stage, so the filter only works over
      // the area he (and his props) actually cover instead of the full window every frame.
      const boil = document.createElementNS(svgNamespace, "g");
      boil.setAttribute("filter", "url(#dancer-boil)");
      svg.appendChild(boil);
      const props = document.createElementNS(svgNamespace, "path");
      props.classList.add("stick-props");
      boil.appendChild(props);
      const group = document.createElementNS(svgNamespace, "g");
      const shadow = document.createElementNS(svgNamespace, "path");
      const thin = document.createElementNS(svgNamespace, "path");
      const cover = document.createElementNS(svgNamespace, "path");
      const thick = document.createElementNS(svgNamespace, "path");
      shadow.classList.add("stick-shadow");
      cover.classList.add("stick-cover");
      thick.classList.add("stick-thick");
      group.append(shadow, thin, cover, thick);
      // A duet partner, drawn behind him and only while they're on.
      const partnerGroup = document.createElementNS(svgNamespace, "g");
      const partnerParts = ["stick-shadow", "", "stick-cover", "stick-thick"].map((name) => {
        const path = document.createElementNS(svgNamespace, "path");
        if (name) path.classList.add(name);
        partnerGroup.appendChild(path);
        return path;
      });
      boil.appendChild(partnerGroup);
      boil.appendChild(group);
      figure = {
        props, group, shadow, thin, cover, thick,
        partner: { group: partnerGroup, shadow: partnerParts[0], thin: partnerParts[1], cover: partnerParts[2], thick: partnerParts[3] }
      };
    }

    function getProgressMs(deltaMs: number) {
      const { playback: currentPlayback, playbackUpdatedAt: updatedAt, syncAdjustmentMs: adjustment } = live.current;
      if (!currentPlayback) return null;

      const rawProgress = currentPlayback.is_playing
        ? currentPlayback.progress_ms + Math.max(0, Date.now() - updatedAt)
        : currentPlayback.progress_ms;
      const target = rawProgress - adjustment;

      // Polls land every second with a little jitter; glide towards them instead of jumping.
      if (smoothedProgress < 0 || Math.abs(target - smoothedProgress) > 400) {
        smoothedProgress = target;
      } else {
        if (currentPlayback.is_playing) smoothedProgress += deltaMs;
        smoothedProgress += (target - smoothedProgress) * 0.08;
      }
      return smoothedProgress;
    }

    function getSoloPlacement(beat: number, figureWidth: number) {
      const isSide = width / Math.max(1, height) >= sideLayoutAspect;
      if (!isSide) {
        return { x: width / 2, opacity: 0.16, facing: 1 };
      }

      const leftX = 20 + figureWidth * 0.6;
      const rightX = width - 36 - figureWidth * 0.6;
      if (reducedMotion) return { x: leftX, opacity: 0.5, facing: 1 };

      const lap = Math.floor(beat / travelEveryBeats);
      const intoLap = beat - lap * travelEveryBeats;
      const fromRight = lap % 2 === 1;
      const travel = smoothStep((intoLap - (travelEveryBeats - travelBeats)) / travelBeats);
      const start = fromRight ? rightX : leftX;
      const end = fromRight ? leftX : rightX;
      const isTravelling = travel > 0 && travel < 1;
      const facing = isTravelling ? (end > start ? 1 : -1) : fromRight ? -1 : 1;
      return { x: start + (end - start) * travel, opacity: 0.5, facing };
    }

    function renderMono(beat: number, down: number, sway: number, deltaMs: number) {
      const rig = monoRig.current;
      const arm = monoArm.current;
      if (!rig || !arm) return;

      const isSide = width / Math.max(1, height) >= sideLayoutAspect;
      const figureHeight = Math.max(40, (floorY - 30) * (isSide ? 0.9 : 0.95));
      const figureWidth = figureHeight * monoAspect;
      const placement = getSoloPlacement(beat, figureWidth);
      const up = 1 - down;
      const impact = down ** 4;
      const lift = up * figureHeight * 0.06 * energy;
      const tilt = sway * 6 * energy + wind * 9;
      const squashX = 1 + impact * 0.05 * energy;
      const squashY = 1 - impact * 0.06 * energy;

      // A quick paper-flip turn every 16 beats while dancing in place.
      const intoTurn = beat - Math.floor(beat / 16) * 16;
      const turn = intoTurn > 15 && energy > 0.6 ? Math.cos(Math.PI * (intoTurn - 15)) : 1;
      const turns = Math.floor(beat / 16) % 2 === 1 ? -1 : 1;
      const facing = placement.facing * turns * (Math.abs(turn) < 0.08 ? 0.08 * Math.sign(turn || 1) : turn);

      rig.style.width = `${figureWidth}px`;
      rig.style.height = `${figureHeight}px`;
      rig.style.opacity = String(placement.opacity);
      layerOpacity = placement.opacity;
      const facingSign = facing < 0 ? -1 : 1;
      head = {
        x: placement.x - facingSign * figureWidth * 0.05,
        y: floorY - figureHeight - lift + figureHeight * 0.1,
        scale: figureHeight / 150
      };
      notesFromHeadphones = headphones > 0.8 && energy > 0.6;
      trackMotion(placement.x, head.y, deltaMs);
      rig.style.transform =
        `translate(${placement.x - figureWidth / 2}px, ${floorY - figureHeight - lift}px) ` +
        `rotate(${tilt}deg) scale(${facing * squashX}, ${squashY})`;

      const gear = monoHeadphones.current;
      if (gear) {
        gear.style.opacity = String(Math.min(1, headphones * 4));
        gear.style.transform = `translateY(${((1 - smoothStep(headphones)) * 15).toFixed(2)}%)`;
      }

      const raised = Math.floor(beat / 16) % 2 === 1;
      arm.style.transform = raised
        ? `translate(0, -5%) rotate(${-14 + Math.sin(Math.PI * beat) * 12 * energy}deg) scale(1.05, -1.3)`
        : `rotate(${-up * 34 * energy}deg)`;
    }

    // Sketches the trip's props in stage pixels, revealing the lines in order as if drawn by hand.
    function drawProps(
      lines: ReturnType<typeof getTravelProps>,
      reveal: number,
      startX: number,
      direction: 1 | -1,
      scale: number
    ) {
      if (lines.length === 0 || reveal <= 0) return "";
      const projected = lines.map((line) =>
        line.map((point) => {
          const { along, up } = projectPropPoint(point);
          return { x: startX + direction * along * scale, y: floorY - up * scale };
        })
      );
      const total = projected.reduce(
        (sum, line) => sum + line.slice(1).reduce((length, point, index) =>
          length + Math.hypot(point.x - line[index].x, point.y - line[index].y), 0),
        0
      );
      let budget = total * reveal;
      const parts: string[] = [];
      for (const line of projected) {
        if (budget <= 0) break;
        let part = `M${line[0].x.toFixed(1)} ${line[0].y.toFixed(1)}`;
        for (let index = 1; index < line.length && budget > 0; index += 1) {
          const from = line[index - 1];
          const to = line[index];
          const length = Math.hypot(to.x - from.x, to.y - from.y);
          const amount = Math.min(1, budget / (length || 1));
          budget -= length;
          part += ` L${(from.x + (to.x - from.x) * amount).toFixed(1)} ${(from.y + (to.y - from.y) * amount).toFixed(1)}`;
        }
        parts.push(part);
      }
      return parts.join(" ");
    }

    // Speed of the dancer across the screen drives the wind streaks behind him.
    function trackMotion(x: number, top: number, deltaMs: number) {
      if (lastFigureX !== null && deltaMs > 0) {
        const instant = (x - lastFigureX) / deltaMs;
        velocityX += (instant - velocityX) * Math.min(1, deltaMs / 120);
      }
      lastFigureX = x;
      motion = { x, top, bottom: floorY, vx: velocityX };
    }

    // The dance pose, blended from the old phrase grid for a moment after the grid shifts.
    function crossfadedDance(
      seed: string,
      beat: number,
      bpm: number,
      travel: Parameters<typeof getDancePose>[4],
      danceProfile: DanceProfile,
      room: 1 | -1,
      section: SectionKind | undefined,
      forced: string | undefined
    ) {
      const dance = getDancePose(seed, beat, bpm, false, travel, danceProfile, room, section, forced);
      const since = lastRawBeat - anchorChangedAt;
      if (since >= 0.6 || travel) return dance;
      const before = getDancePose(seed, beat + (anchor - previousAnchor), bpm, false, undefined, danceProfile, room, section);
      return blendPoses(before, dance, smoothStep(since / 0.6));
    }

    // Duets: the featured artist's stand-in comes on for the second verse, then heads off.
    function drawPartner(
      seed: string,
      beat: number,
      bpm: number,
      danceProfile: DanceProfile,
      section: SectionKind | undefined,
      isSide: boolean,
      sideX: (at: -1 | 1) => number,
      x: number,
      scale: number,
      room: 1 | -1,
      now: number,
      isIdle: boolean
    ) {
      const partner = figure?.partner;
      if (!partner) return;
      const { playback: current, sections: songSections } = live.current;
      const clear = () => {
        partner.thin.setAttribute("d", "");
        partner.thick.setAttribute("d", "");
        partner.cover.setAttribute("d", "");
        partner.shadow.setAttribute("d", "");
      };
      const isDuet = Boolean(current && /,|&| feat\.?\s| ft\.?\s| with /i.test(current.artist));
      const verses = songSections.filter((part) => part.kind === "verse" && part.endMs - part.startMs > 8000);
      const window = verses[1];
      const progress = smoothedProgress;
      if (!isDuet || !window || isIdle || progress < window.startMs || progress > window.endMs) return clear();

      const entering = smoothStep((progress - window.startMs) / 1200);
      const leaving = 1 - smoothStep((progress - (window.endMs - 1200)) / 1200);
      const presence = Math.min(entering, leaving);
      const spot = isSide ? sideX(x < width / 2 ? 1 : -1) : x + 95 * scale * room;
      const offstage = spot < width / 2 ? -40 : width + 40;
      const partnerX = offstage + (spot - offstage) * presence;
      const hop = Math.sin(Math.PI * presence) * (presence < 1 ? 12 : 0);
      const pose = scaleMotion(getDancePose(`${seed}:partner`, beat, bpm, false, undefined, danceProfile, (room === 1 ? -1 : 1) as 1 | -1, section), energy);
      const drawing = getStickDrawing({ ...pose, airY: pose.airY + hop }, 1, 0);
      partner.shadow.setAttribute("d", drawing.shadow);
      partner.thin.setAttribute("d", drawing.thin);
      partner.cover.setAttribute("d", drawing.cover);
      partner.thick.setAttribute("d", drawing.thick);
      partner.group.setAttribute("transform", `translate(${(partnerX + pose.shiftX * scale).toFixed(1)} ${floorY.toFixed(1)}) scale(${(scale * 0.94).toFixed(3)})`);
      partner.group.style.opacity = String(layerOpacity * 0.85);
    }

    function renderStick(
      now: number,
      beat: number,
      bpm: number,
      seed: string,
      isIdle: boolean,
      deltaMs: number,
      section: SectionKind | undefined,
      danceEnergy: number
    ) {
      if (!figure) return;
      const { profile: danceProfile, settings: current } = live.current;

      const isSide = width / Math.max(1, height) >= sideLayoutAspect;
      const figureHeight = Math.max(40, (floorY - 24) * (isSide ? 0.88 : 0.92));
      const scale = figureHeight / stickUnitHeight;
      const sideX = (at: -1 | 1) => (at === -1 ? 20 + 36 * scale : width - 36 - 36 * scale);
      // Easter eggs come first: a signature song keeps him on the spot doing its dance.
      const canTravel = isSide && !reducedMotion && !isIdle && !drag && !fall && !danceProfile.signature && sideX(1) - sideX(-1) > 40 * scale;
      // A solo, drop, or other section move keeps him on the spot for that phrase.
      const sectionHoldsHim = sectionTakesOver(danceProfile, section);
      const phrase = Math.floor(beat / phraseBeats);
      const forced = forcedMove && forcedMove.phrase === phrase ? forcedMove.name : undefined;
      const isTravelPhrase = (atPhrase: number) =>
        canTravel &&
        !(atPhrase === phrase && (sectionHoldsHim || forced)) &&
        ((atPhrase % travelEveryPhrases) + travelEveryPhrases) % travelEveryPhrases === travelEveryPhrases - 1;

      if (trip && trip.phrase !== phrase) {
        side = trip.from === -1 ? 1 : -1;
        trip = null;
        customX = null;
      }
      if (!trip && isTravelPhrase(phrase)) trip = { phrase, from: side, startX: customX };

      let x = isSide ? customX ?? sideX(side) : customX ?? width / 2;
      let travel: { direction: 1 | -1; distance: number } | undefined;
      let propsPath = "";
      if (trip && isSide) {
        const to: -1 | 1 = trip.from === -1 ? 1 : -1;
        const start = trip.startX ?? sideX(trip.from);
        const end = sideX(to);
        const phraseBeat = beat - phrase * phraseBeats;
        travel = { direction: end >= start ? 1 : -1, distance: Math.max(1, Math.abs(end - start) / scale) };
        const plan = getTravelPlan(seed, phrase, travel.distance, danceProfile);
        x = start + (end - start) * getTravelFraction(phraseBeat, plan);
        propsPath = drawProps(getTravelProps(plan, travel.distance), getPropReveal(phraseBeat), start, travel.direction, scale);
      }
      figure.props.setAttribute("d", propsPath);
      const room: 1 | -1 = isSide ? (x > width / 2 ? -1 : 1) : 1;

      // Count what he does, phrase by phrase.
      if (!isIdle && phrase !== lastPhrase) {
        lastPhrase = phrase;
        stats.addMove(describePhrase(seed, beat, bpm, danceProfile, section, forced, travel));
        if (forcedMove && forcedMove.phrase < phrase) forcedMove = null;
      }

      // Headphones on while music plays (and while the DJ talks), off when paused.
      const worn = headphones;
      const reach = reachForCups;

      // The dance, or resting between songs.
      const pausedSeconds = (now - pausedSince) / 1000;
      const breath = Math.sin(now / 625);
      let target = isTalking
        ? {
            // Hand on the headphones, head tilted, nodding along to the DJ.
            ...restPose,
            rightHandOnCup: 1,
            headTilt: 0.18,
            headYaw: -0.25,
            headNod: 0.15 + 0.08 * Math.sin(now / 450),
            hipDrop: 1 + breath * 0.8
          }
        : isIdle
        ? getRestingPose(pausedSeconds, now / 1000)
        : scaleMotion(crossfadedDance(seed, beat, bpm, travel, danceProfile, room, section, forced), Math.min(1.2, energy * danceEnergy));
      // Worn out: shoulders round and his head hangs a little.
      if (fatigue > 0 && !isIdle && !travel) target = { ...target, pitch: target.pitch + 0.08 * fatigue, headTilt: target.headTilt + 0.06 * fatigue, hipDrop: target.hipDrop + 2 * fatigue };

      // Acting out the lyrics: mood always, gestures when the arms are free.
      // Called steps ("to the left", "criss cross") take over the whole body for their line.
      if (call && !isIdle) {
        const called = getCallPose(call.name, (now - call.start) / 1000, beat, target);
        if (called) target = called;
        else call = null;
      }
      // Rap verses: chopping, pointing hands while the dense line is delivered.
      if (rap && !isIdle) {
        const seconds = (now - rap.start) / 1000;
        const busy = handsBusy(target);
        if (seconds > rap.seconds) rap = null;
        else if (!busy.left && !busy.right && target.boardShow < 0.5 && !travel) target = getRapHandsPose(target, beat, seconds, rap.seconds);
      }
      if (current.gestures && !isIdle && !danceProfile.signature && !rap) {
        target = applyMood(target, mood);
        const armsBusy = travel || target.guitarShow > 0.5 || target.boardShow > 0.5 || target.ballShow > 0.5 || target.drumsShow > 0.5 || target.leftGrip > 0.5;
        if (gesture && !armsBusy) {
          const acted = getGesturePose(gesture.name, (now - gesture.start) / 1000, target);
          if (acted) target = acted;
          else gesture = null;
        }
      }

      // One-off actions: reactions, clicks, keys, being dragged.
      if (drag) {
        if (!action || action.name !== "flail") startAction("flail", now);
      }
      // Reactions he does on his own wait while his hands are busy with a guitar, a ball, drums...
      const automatic = action && (action.name === "new-song" || action.name === "shrug" || action.name === "bow" || action.name === "yawn" || action.name === "wave");
      const busy = handsBusy(target);
      if (automatic && (busy.left || busy.right || target.boardShow > 0.5)) action = null;
      if (action) {
        const acted = getActionPose(action.name, (now - action.start) / 1000, target, room);
        if (acted) target = acted;
        else action = null;
      }

      // Outfit for the song (and the weather outside).
      if (current.outfits) {
        const outfit = danceProfile.outfit;
        let hat = hatKinds[outfit.hat] ?? 0;
        if (outside.current?.snowy) hat = hatKinds.beanie;
        if (current.hat !== "auto") hat = hatKinds[current.hat];
        target.hatKind = hat;
      }

      if (beam > 0) target.airY += beam * 18;
      target = applyWind(target, wind);

      // Something going by catches his eye: the head turns to follow it.
      if (lookAt !== null && !isIdle) {
        const towards = Math.max(-1, Math.min(1, (lookAt - x) / (140 * scale))) * 1.1;
        const relative = Math.max(-1.3, Math.min(1.3, towards - target.yaw));
        target.headYaw += (relative - target.headYaw) * 0.75;
      }

      // Dragged: he hangs from the cursor. Dropped: he falls back to the floor.
      let lift = 0;
      if (drag) {
        x = drag.x;
        lift = Math.max(0, floorY - (drag.y + figureHeight * 0.8));
      } else if (fall) {
        fall.speed += 0.0025 * deltaMs;
        fall.lift = Math.max(0, fall.lift - fall.speed * deltaMs);
        lift = fall.lift;
        if (fall.lift <= 0) {
          fall = null;
          startAction("land", now);
        }
      }

      const pose = reducedMotion ? target : poseSpring.update(target, deltaMs);
      const drawing = getStickDrawing(pose, worn, reach);
      figure.shadow.setAttribute("d", drawing.shadow);
      figure.shadow.style.opacity = String(drawing.shadowOpacity);
      figure.thin.setAttribute("d", drawing.thin);
      figure.cover.setAttribute("d", drawing.cover);
      figure.thick.setAttribute("d", drawing.thick);
      const originX = x + pose.shiftX * scale;
      figure.group.setAttribute(
        "transform",
        `translate(${originX.toFixed(1)} ${(floorY - lift).toFixed(1)}) scale(${scale.toFixed(3)})`
      );
      layerOpacity = isSide ? 0.55 : 0.18;
      figure.group.style.opacity = String(layerOpacity);
      figure.props.style.opacity = String(layerOpacity);
      head = { x: originX + drawing.head.x * scale, y: floorY - lift + drawing.head.y * scale, scale };
      notesFromHeadphones = worn > 0.8 && !isIdle;
      trackMotion(originX, head.y, deltaMs);
      sparks = pose.grind > 0.5
        ? { x: originX + pose.boardX * scale, y: floorY - (pose.boardLift - 4) * scale }
        : null;

      drawPartner(seed, beat, bpm, danceProfile, section, isSide, sideX, x, scale, room, now, isIdle);

      // Keep the grab handle over him. It's a hole in the window's drag area, and on Windows
      // every change to that area is costly and can turn a click on the top bar into a window
      // drag (the window flashes and the button doesn't work). So it stays below the top bar,
      // and snaps to an 8 px grid so it only moves when he has really moved.
      figureBox = { x: originX - 30 * scale, top: floorY - lift - 128 * scale, width: 60 * scale, height: 128 * scale };
      if (hitboxElement) {
        const left = Math.floor(figureBox.x / 8) * 8;
        const top = Math.max(Math.ceil(topBarBottom), Math.floor(figureBox.top / 8) * 8);
        const right = Math.ceil((figureBox.x + figureBox.width) / 8) * 8;
        const bottom = Math.ceil((figureBox.top + figureBox.height) / 8) * 8;
        const style = `${left} ${top} ${right - left} ${Math.max(0, bottom - top)}`;
        if (style !== hitboxStyle) {
          hitboxStyle = style;
          hitboxElement.style.transform = `translate(${left}px, ${top}px)`;
          hitboxElement.style.width = `${right - left}px`;
          hitboxElement.style.height = `${Math.max(0, bottom - top)}px`;
        }
      }
      return { x, scale, room };
    }

    function frame(now: number) {
      animationFrame = window.requestAnimationFrame(frame);
      const rawDelta = Math.min(100, now - lastFrameAt);
      lastFrameAt = now;
      // Drawn at the smoothness setting (30 frames a second by default, 20 on battery): plenty
      // for a hand-drawn look, and far less work than every frame of a 60 or 120 Hz screen.
      pendingDelta += rawDelta;
      const fps = onBattery.current ? Math.min(20, live.current.settings.fps) : live.current.settings.fps;
      if (pendingDelta < 1000 / fps - 2) return;
      frameCount += 1;
      const deltaMs = Math.min(100, pendingDelta);
      pendingDelta = 0;
      if (frameCount % 30 === 0) measure();

      const { grid: songGrid, playback: currentPlayback, settings: current, lyricLine: line } = live.current;
      const progressMs = getProgressMs(deltaMs);
      // Spotify's DJ talking between songs: he listens along instead of dancing or reacting.
      isTalking = Boolean(currentPlayback?.is_playing) && isTalkingSegment(currentPlayback);
      const isDancing = Boolean(currentPlayback?.is_playing) && progressMs !== null && !isTalking;
      const isPaused = !currentPlayback?.is_playing;
      const sectionNowForEnergy = progressMs === null || live.current.sections.length === 0
        ? undefined
        : getSectionAt(live.current.sections, progressMs);
      const seed = currentPlayback ? `${currentPlayback.title}|${currentPlayback.artist}` : "idle";

      // Hearing the music: real loudness, and the tempo when Deezer didn't have one.
      const heard = listening.current;
      const heardTempo = heard?.tempo() ?? null;
      const currentGrid = heardTempo && songGrid.source === "default" ? { ...songGrid, bpm: heardTempo, offsetMs: 0 } : songGrid;
      const loudness = heard ? heard.energy() : null;
      const chaos = chaosFactor(current);
      const boosted = now < boostUntil ? 1.25 : 1;
      // Without hearing the music, the song's structure stands in for loudness.
      const sectionLoudness: Record<SectionKind, number> = { intro: 0.82, verse: 0.95, chorus: 1.1, instrumental: 1.15, outro: 0.85 };
      const structureEnergy = sectionNowForEnergy ? sectionLoudness[sectionNowForEnergy] : 1;
      // A long session wears him out: after an hour he slows down, over the next ninety minutes
      // more so. A break of ten minutes or more and he's fresh again.
      if (!isDancing && now - pausedSince > 10 * 60000) sessionStartedAt = now;
      fatigue = Math.min(1, Math.max(0, ((now - sessionStartedAt) / 60000 - 60) / 90));
      const danceEnergy = (loudness === null ? structureEnergy : 0.6 + 0.6 * loudness) * (0.75 + 0.25 * chaos) * boosted * (1 - 0.3 * fatigue * (boosted > 1 ? 0 : 1));

      const targetEnergy = (isDancing ? 1 : 0.22) * (reducedMotion ? 0.3 : 1);
      energy += (targetEnergy - energy) * Math.min(1, deltaMs / 400);

      // Headphones go on when the music starts and back around the neck when it stops.
      const headphonesTarget = isDancing || isTalking ? 1 : 0;
      const headphonesStep = deltaMs / (reducedMotion ? headphonesChangeMs / 4 : headphonesChangeMs);
      const isMovingHeadphones = headphones !== headphonesTarget;
      headphones = headphonesTarget > headphones
        ? Math.min(1, headphones + headphonesStep)
        : Math.max(0, headphones - headphonesStep);
      reachForCups = isMovingHeadphones ? Math.min(1, Math.min(headphones, 1 - headphones) * 5) : 0;

      let beat: number;
      if (isDancing && progressMs !== null) {
        beat = getBeatPosition(currentGrid, progressMs);
        // Nudge the beat grid towards the kicks we actually hear.
        if (heard) {
          const msPerBeat = 60000 / currentGrid.bpm;
          for (const onset of heard.onsets()) {
            if (onset <= lastOnsetSeen) continue;
            lastOnsetSeen = onset;
            const atOnset = beat + phaseCorrection - (now - onset) / msPerBeat;
            const error = atOnset - Math.round(atOnset);
            if (Math.abs(error) < 0.3) phaseCorrection = Math.max(-0.45, Math.min(0.45, phaseCorrection - error * 0.12));
          }
        }
        beat += phaseCorrection;
        idleBeat = beat;
      } else {
        idleBeat += (deltaMs / 60000) * idleBpm;
        beat = idleBeat;
      }

      // Around songs: waking up, new songs, the end of a song.
      if (isDancing && !wasDancing && wasPaused && (now - pausedSince) / 1000 > 7) startAction("wake", now);
      if (isPaused && !wasPaused) pausedSince = now;
      if (!isDancing && !isPaused) pausedSince = now;
      wasPaused = isPaused;
      if (isDancing && seed !== lastSeed) {
        // Skipped well before the end: if the new song turns out to be a banger, he gets hyped.
        const skipped = Boolean(lastSeed && lastSeed !== "idle" && lastFraction > 0.03 && lastFraction < 0.6);
        if (lastSeed && lastSeed !== "idle" && !action && !skipped) startAction(currentGrid.bpm < 90 ? "shrug" : "new-song", now);
        hypeCheckAt = skipped ? now + 2500 : null;
        lastSeed = seed;
        countedGenre = "";
      }
      // The genre arrives a moment after the song does; count it once it's known.
      const genreNow = genreOf(live.current.profile);
      if (isDancing && genreNow && genreNow !== countedGenre) {
        countedGenre = genreNow;
        stats.addGenre(genreNow);
      }
      if (hypeCheckAt !== null && now >= hypeCheckAt) {
        hypeCheckAt = null;
        const fast = songGrid.source !== "default" && songGrid.songBpm >= 118;
        if (isDancing && (fast || bangerStyles.test(live.current.profile.key))) {
          if (!action) startAction("jump", now);
          boostUntil = now + 12000;
        } else if (isDancing && !action) startAction("new-song", now);
      }
      if (currentPlayback && progressMs !== null && currentPlayback.duration_ms > 0) lastFraction = progressMs / currentPlayback.duration_ms;
      if (isDancing && currentPlayback && progressMs !== null && currentPlayback.duration_ms - progressMs < 3200 && bowedFor !== seed) {
        bowedFor = seed;
        startAction("bow", now);
      }
      // Heavy drums heard while nobody is singing: whip out the kit for the next phrase.
      if (heard && isDancing && kind === "stick") {
        const heavy = heard.drums() > 0.6;
        drumsHeavySince = heavy ? drumsHeavySince ?? now : null;
        const lineInfo = live.current.lyricLine;
        const singing = lineInfo !== null && now - lineStartedAt < Math.min(4000, lineInfo.durationMs * 0.85);
        const profile = live.current.profile;
        const kitSuitsStyle = !profile.signature && (
          Object.values(profile.sections).flat().includes("drum-solo") ||
          !/^(Electronic|Hip-hop|K-pop|Latin|Reggae|Afrobeats)/.test(profile.label));
        if (drumsHeavySince !== null && now - drumsHeavySince > 1500 && !singing && kitSuitsStyle) {
          const anchored = beat - anchor;
          const phrase = Math.floor(anchored / phraseBeats);
          const intoPhrase = anchored - phrase * phraseBeats;
          const start = intoPhrase < 1 ? phrase : phrase + 1;
          if (!forcedMove || forcedMove.phrase < start) forcedMove = { name: "drum-solo", phrase: start };
        }
      }

      // Late-night sessions: the odd yawn mid-dance.
      const hour = new Date().getHours();
      if (isDancing && current.timeOfDay && hour < 5 && !action && now - lastYawnAt > 90000 && Math.random() < 0.002) {
        lastYawnAt = now;
        startAction("yawn", now);
      }
      wasDancing = isDancing;
      if (isDancing) stats.addListen(deltaMs);
      if (frameCount % 300 === 0) {
        stats.save();
        setUnlockedTricks(stats.unlockedTricks());
        callbacks.current.onStats(stats.summary());
      }

      // A new lyric line: maybe act it out, and let its words colour his mood.
      if (line && line.index !== lastLineIndex) {
        lastLineIndex = line.index;
        lineStartedAt = now;
        // Easter egg cues: a dance that starts on this beat, or a called step.
        const matchedCue = live.current.profile.cues.find((candidate) => candidate.words.test(line.text));
        if (matchedCue?.move && isDancing) cue = { name: matchedCue.move, startBeat: Math.round(beat) };
        if (matchedCue?.call && isDancing) call = { name: matchedCue.call, start: now };
        // Dense lines are rap: chopping, pointing hands for as long as the line lasts.
        if (!live.current.profile.signature && line.durationMs >= 1000 && getLineDensity(line.text, line.durationMs) >= rapDensity) {
          rap = { start: now, seconds: Math.min(6, line.durationMs / 1000) };
        }
        moodTarget = getLineMood(line.text);
        const wanted = pickGesture(line.text);
        if (wanted && now - lastGestureAt > gestureCooldownMs / chaos) {
          gesture = { name: wanted, start: now + 150 };
          lastGestureAt = now;
        }
      }
      moodTarget *= Math.exp(-deltaMs / 8000);
      mood += (moodTarget - mood) * Math.min(1, deltaMs / 1500);

      if (now - lastBoilAt > boilFrameMs && boilNoise.current && !reducedMotion) {
        lastBoilAt = now;
        boilSeed = (boilSeed + 1) % 5;
        boilNoise.current.setAttribute("seed", String(boilSeed + 1));
      }

      // Phrases start where the current lyric cue or song section starts, so a chorus dance
      // begins exactly as the chorus does.
      if (cue && beat >= cue.startBeat + phraseBeats) cue = null;
      let wantedAnchor = 0;
      if (cue) {
        wantedAnchor = ((cue.startBeat % phraseBeats) + phraseBeats) % phraseBeats;
        forcedMove = { name: cue.name, phrase: Math.floor((cue.startBeat - wantedAnchor) / phraseBeats) };
      } else if (isDancing && progressMs !== null && live.current.sections.length > 0) {
        const part = live.current.sections.find((candidate) => progressMs >= candidate.startMs && progressMs < candidate.endMs);
        if (part) {
          const startBeat = Math.round(getBeatPosition(currentGrid, part.startMs) + phaseCorrection);
          wantedAnchor = ((startBeat % phraseBeats) + phraseBeats) % phraseBeats;
        }
      }
      // Never shift the grid mid-trip, or he'd jump to the other side.
      if (wantedAnchor !== anchor && !trip) {
        previousAnchor = anchor;
        anchor = wantedAnchor;
        anchorChangedAt = beat;
      }
      lastRawBeat = beat;
      const danceBeat = beat - anchor;

      // The section a phrase belongs to is read a beat and a half in, so a solo that starts
      // just after the phrase boundary still claims it.
      const msPerBeat = 60000 / currentGrid.bpm;
      const phraseStartMs = progressMs === null
        ? null
        : progressMs - (danceBeat - Math.floor(danceBeat / phraseBeats) * phraseBeats) * msPerBeat;
      const section = phraseStartMs === null || live.current.sections.length === 0
        ? undefined
        : getSectionAt(live.current.sections, phraseStartMs + msPerBeat * 1.5);
      const sectionNow = progressMs === null || live.current.sections.length === 0
        ? undefined
        : getSectionAt(live.current.sections, progressMs);

      // Ambient events use last frame's head position; their wind pushes this frame's pose.
      if (!reducedMotion && ambienceStrokePath && ambienceFillPath && ambienceLayer) {
        const showSky = current.scenery || current.timeOfDay;
        const scene = ambience.update(now, {
          width,
          height,
          floorY,
          head,
          notesFromHeadphones,
          motion,
          sparks,
          lyric: currentPlayback?.is_playing ? live.current.lyric : "",
          passersBy: current.passersBy,
          lyricWeather: current.lyricWeather,
          chaos,
          ambientWeather: outside.current?.effects,
          scenery: showSky && kind === "stick"
            ? {
                scene: current.scenery ? live.current.profile.scene : "none",
                bigMoment: isDancing && (sectionNow === "chorus" || sectionNow === "instrumental"),
                slow: currentGrid.bpm < 95,
                beat,
                dancerX: lastFigureX ?? width / 2,
                hour: current.timeOfDay ? new Date().getHours() : null,
                unit: head?.scale ?? 1.4
              }
            : null
        });
        wind = scene.wind;
        beam = scene.beam;
        ambienceStrokePath.setAttribute("d", scene.strokes);
        ambienceFillPath.setAttribute("d", scene.fills);
        ambienceLayer.style.opacity = String(layerOpacity);
        ambienceBackPath?.setAttribute("d", scene.backStrokes);
        if (ambienceBackLayer) ambienceBackLayer.style.opacity = String(layerOpacity * 0.42);
        lookAt = scene.lookAt;
      }

      const down = 0.5 + 0.5 * Math.cos(2 * Math.PI * beat);
      const sway = Math.cos(Math.PI * beat);
      if (kind === "mono") renderMono(beat, down, sway, deltaMs);
      else renderStick(now, danceBeat, currentGrid.bpm, seed, !isDancing, deltaMs, section, danceEnergy);
    }

    // ---- Poking, dragging, hovering, and keys ----
    function stagePoint(event: PointerEvent) {
      const bounds = measuredStage.getBoundingClientRect();
      return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    }

    function handlePointerDown(event: PointerEvent) {
      if (event.button !== 0 || kind !== "stick") return;
      event.preventDefault();
      const point = stagePoint(event);
      drag = { ...point, pointerId: event.pointerId, moved: false, startX: point.x, startY: point.y };
      hitboxElement?.setPointerCapture(event.pointerId);
    }

    function handlePointerMove(event: PointerEvent) {
      if (!drag || drag.pointerId !== event.pointerId) return;
      const point = stagePoint(event);
      if (!drag.moved && Math.hypot(point.x - drag.startX, point.y - drag.startY) < 6) return;
      drag.moved = true;
      drag.x = Math.max(20, Math.min(width - 20, point.x));
      drag.y = Math.min(floorY, point.y);
      customX = drag.x;
    }

    function handlePointerUp(event: PointerEvent) {
      if (!drag || drag.pointerId !== event.pointerId) return;
      const wasDragged = drag.moved;
      const point = stagePoint(event);
      const figureHeight = figureBox.height;
      drag = null;
      if (hitboxElement?.hasPointerCapture(event.pointerId)) hitboxElement.releasePointerCapture(event.pointerId);
      stats.addPoke();
      if (wasDragged) {
        action = null;
        const lift = Math.max(0, floorY - (Math.min(floorY, point.y) + figureHeight * 0.8));
        fall = lift > 2 ? { lift, speed: 0 } : null;
        if (!fall) startAction("land");
      } else {
        startAction(clickActions[Math.floor(Math.random() * clickActions.length)]);
      }
    }

    function handlePointerEnter() {
      const now = performance.now();
      if (!drag && !action && now - lastWaveAt > 5000) {
        lastWaveAt = now;
        startAction("wave", now);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (kind !== "stick" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const key = event.key.toLowerCase();
      const now = performance.now();
      const keyActions: Record<string, ActionName> = { k: "kickflip", j: "jump", w: "wave", h: "high-five" };
      if (keyActions[key]) startAction(keyActions[key], now);
      else if (key === "d") boostUntil = now + 8000;
      else return;
      stats.addPoke();
    }

    hitboxElement?.addEventListener("pointerdown", handlePointerDown);
    hitboxElement?.addEventListener("pointermove", handlePointerMove);
    hitboxElement?.addEventListener("pointerup", handlePointerUp);
    hitboxElement?.addEventListener("pointercancel", handlePointerUp);
    hitboxElement?.addEventListener("pointerenter", handlePointerEnter);
    window.addEventListener("keydown", handleKeyDown);

    setUnlockedTricks(stats.unlockedTricks());
    callbacks.current.onStats(stats.summary());
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(measuredStage);
    measure();
    animationFrame = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      stats.save();
      hitboxElement?.removeEventListener("pointerdown", handlePointerDown);
      hitboxElement?.removeEventListener("pointermove", handlePointerMove);
      hitboxElement?.removeEventListener("pointerup", handlePointerUp);
      hitboxElement?.removeEventListener("pointercancel", handlePointerUp);
      hitboxElement?.removeEventListener("pointerenter", handlePointerEnter);
      window.removeEventListener("keydown", handleKeyDown);
      stickSvgElement?.replaceChildren();
      figure = null;
    };
  }, [kind, controlsRef]);

  if (kind === "off" || (kind === "mono" && !hasMonoArt)) return null;

  return (
    <>
      <div className={`dancer-stage dancer-${kind}`} ref={stage} aria-hidden="true">
        <svg className="dancer-defs" width="0" height="0" focusable="false">
          <filter id="dancer-boil" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence ref={boilNoise} type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="1" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="3.2" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
        <svg className="ambience-stage ambience-back" ref={ambienceBackSvg} focusable="false">
          <g filter="url(#dancer-boil)">
            <path ref={ambienceBackStrokes} />
          </g>
        </svg>
        {kind === "mono" ? (
          <div className="mono-rig" ref={monoRig}>
            <div className="mono-part" style={{ "--mono-art": `url("${monoBodyUrl}")` } as CSSProperties} />
            <div
              className="mono-part mono-arm"
              ref={monoArm}
              style={{ "--mono-art": `url("${monoArmUrl}")` } as CSSProperties}
            />
            <svg className="mono-headphones" ref={monoHeadphones} viewBox="0 0 1115 1297" focusable="false">
              <path className="mono-headphones-band" d="M324 150 Q492 -250 676 140" />
              <rect className="mono-headphones-cup" x="292" y="118" width="62" height="114" rx="28" />
              <rect className="mono-headphones-cup" x="648" y="108" width="62" height="114" rx="28" />
            </svg>
          </div>
        ) : (
          <svg className="stick-stage" ref={stickSvg} />
        )}
        <svg className="ambience-stage" ref={ambienceSvg} focusable="false">
          <g filter="url(#dancer-boil)">
            <path ref={ambienceStrokes} />
            <path className="ambience-fills" ref={ambienceFills} />
          </g>
        </svg>
      </div>
      {kind === "stick" && (
        <div className="dancer-hitbox" ref={hitbox} title="Click him for a trick, or drag him around" />
      )}
    </>
  );
}
