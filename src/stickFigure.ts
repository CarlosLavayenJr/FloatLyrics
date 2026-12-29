// Procedural 2.5D stick-figure dancer.
// Body frame: x to the figure's right (screen right when facing the camera), y up, z towards the camera.
// Feet stand on y = 0 and the head sits near y = 118. A slightly raised camera gives the 2.5D look.
// The figure itself lives in ./figure; this file picks what he does each phrase.

import type { DanceProfile } from "./danceStyles";
import type { SectionKind } from "./lib/sections";
import {
  phraseBeats,
  envelopeBeats,
  headphonesOnChance,
  smoothStep,
  lerp,
  blendPoses,
  hashString,
  restPose
} from "./figure/core";
import type { Pose, Travel, MoveContext } from "./figure/core";
import {
  pop,
  tricks,
  doTrick
} from "./figure/skate";
import {
  moves,
  defaultProfile,
  pickMove
} from "./figure/moves";
import {
  getTravelPlan,
  skipAcross,
  barsAcross,
  skateAcross
} from "./figure/travel";
import type { TravelPlan } from "./figure/travel";

export * from "./figure/core";
export * from "./figure/skate";
export * from "./figure/moves";
export * from "./figure/travel";
export * from "./figure/render";

// ---------------------------------------------------------------------------
// Putting it together

function getContext(seed: string, beat: number, room: 1 | -1 = 1): MoveContext {
  const phrase = Math.floor(beat / phraseBeats);
  return {
    seed,
    room,
    phrase,
    beat,
    phraseBeat: beat - phrase * phraseBeats,
    down: 0.5 + 0.5 * Math.cos(2 * Math.PI * beat),
    sway: Math.cos(Math.PI * beat)
  };
}

/** The small groove every move eases out to and the next eases in from. */
function groove({ down }: MoveContext): Pose {
  return { ...restPose, hipDrop: down * 2.5, headNod: down * 0.25 };
}

export function getMovePose(name: string, beat: number, seed = "preview", room: 1 | -1 = 1) {
  const move = moves.find((candidate) => candidate.name === name);
  return move ? move.pose(getContext(seed, beat, room)) : null;
}

/** One trick in isolation; `t` runs 0..1.5 beats (crouch, pop, air, land). */
export function getTrickPose(name: string, t: number) {
  const trick = tricks.find((candidate) => candidate.name === name);
  return trick ? doTrick(trick, t, 0.5 + 0.5 * Math.cos(2 * Math.PI * t)) : null;
}

export function getTravelPose(
  beat: number,
  travel: Travel,
  seed = "preview",
  plan?: TravelPlan,
  profile: DanceProfile = defaultProfile
) {
  const context = getContext(seed, beat);
  const chosen = plan ?? getTravelPlan(seed, context.phrase, travel.distance, profile);
  if (chosen.mode === "skip") return skipAcross(context, travel, chosen);
  if (chosen.mode === "bars") return barsAcross(context, travel, chosen);
  return skateAcross(context, travel, chosen);
}

export function getDancePose(
  seed: string,
  beat: number,
  bpm: number,
  isIdle: boolean,
  travel?: Travel,
  profile: DanceProfile = defaultProfile,
  room: 1 | -1 = 1,
  section?: SectionKind,
  forcedMove?: string
) {
  const context = getContext(seed, beat, room);
  const base = groove(context);
  if (isIdle) return base;

  const move = travel
    ? getTravelPose(beat, travel, seed, undefined, profile)
    : choosePhraseMove(seed, context.phrase, bpm, profile, section, forcedMove).pose(context);
  const envelope =
    smoothStep(context.phraseBeat / envelopeBeats) *
    smoothStep((phraseBeats - context.phraseBeat) / envelopeBeats);
  return blendPoses(base, move, envelope);
}

/**
 * The song's structure picks the move where it matters: instrumental breaks, intros and outros
 * use the style's section moves (a guitar solo, a drop, a breakdance), choruses its signature.
 */
function getSectionMove(profile: DanceProfile, section: SectionKind, phrase: number) {
  const named = profile.sections[section];
  if (named) return moves.find((move) => move.name === named);
  if (section !== "chorus") return undefined;

  if (profile.signature) return moves.find((move) => move.name === profile.signature);
  const favourites = Object.entries(profile.weights)
    .filter(([, weight]) => weight > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([name]) => name);
  if (favourites.length === 0) return undefined;
  return moves.find((move) => move.name === favourites[((phrase % favourites.length) + favourites.length) % favourites.length]);
}

function choosePhraseMove(
  seed: string,
  phrase: number,
  bpm: number,
  profile: DanceProfile,
  section: SectionKind | undefined,
  forcedMove: string | undefined
) {
  const forced = forcedMove ? moves.find((move) => move.name === forcedMove) : undefined;
  const sectionMove = section ? getSectionMove(profile, section, phrase) : undefined;
  return forced ?? sectionMove ?? pickMove(seed, phrase, bpm, profile);
}

/** The name of what he will do this phrase, for listening stats. */
export function describePhrase(
  seed: string,
  beat: number,
  bpm: number,
  profile: DanceProfile = defaultProfile,
  section?: SectionKind,
  forcedMove?: string,
  travel?: Travel
) {
  const phrase = Math.floor(beat / phraseBeats);
  if (travel) return `travel:${getTravelPlan(seed, phrase, travel.distance, profile).mode}`;
  return choosePhraseMove(seed, phrase, bpm, profile, section, forcedMove).name;
}

/** Whether the song's structure takes over this phrase (so he stays put instead of travelling). */
export function sectionTakesOver(profile: DanceProfile, section: SectionKind | undefined) {
  return Boolean(section && section !== "verse" && section !== "chorus" && profile.sections[section]);
}

function wantsHeadphones(seed: string, phrase: number, bpm: number, travels: boolean, profile: DanceProfile) {
  if (!travels && pickMove(seed, phrase, bpm, profile).needsHeadphones) return true;
  return (hashString(`${seed}:headphones:${phrase}`) % 100) / 100 < headphonesOnChance;
}

/** Headphones come on and off between moves; the swap happens in the first beat of a phrase. */
export function getPhraseHeadphones(
  seed: string,
  beat: number,
  bpm: number,
  isTravelPhrase: (phrase: number) => boolean,
  profile: DanceProfile = defaultProfile
) {
  const { phrase, phraseBeat } = getContext(seed, beat);
  const previous = wantsHeadphones(seed, phrase - 1, bpm, isTravelPhrase(phrase - 1), profile) ? 1 : 0;
  const current = wantsHeadphones(seed, phrase, bpm, isTravelPhrase(phrase), profile) ? 1 : 0;
  if (previous === current) return { worn: current, reach: 0 };

  const progress = smoothStep((phraseBeat - 0.15) / 1.1);
  const reach = progress > 0 && progress < 1 ? Math.min(1, Math.min(progress, 1 - progress) * 5) : 0;
  return { worn: lerp(previous, current, progress), reach };
}

/**
 * Wind along the screen's x axis (-1..1) pushes him downwind: he leans and his arms and head
 * get blown over. Works whichever way he is facing by splitting the wind into his own frame.
 */
export function applyWind(pose: Pose, wind: number): Pose {
  if (wind === 0) return pose;
  const sideways = wind * Math.cos(pose.yaw);
  const forwards = wind * Math.sin(pose.yaw);
  const flutter = Math.sin(pose.hipDrop * 0.7 + wind * 9) * 0.06 * Math.abs(wind);
  return {
    ...pose,
    lean: pose.lean + sideways * 0.16,
    pitch: pose.pitch + forwards * 0.12,
    hipX: pose.hipX + sideways * 2.5,
    headTilt: pose.headTilt + sideways * 0.12,
    leftArm: pose.leftArm - sideways * 0.35 + flutter,
    rightArm: pose.rightArm + sideways * 0.35 - flutter,
    leftSwing: pose.leftSwing + forwards * 0.4,
    rightSwing: pose.rightSwing + forwards * 0.4
  };
}
