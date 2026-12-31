import { staticFile } from "remotion";
import type { z } from "zod";

import { AudioManifest, Dialogue, type Line, Markers, type Palette, type Screen, scriptWords, type Word } from "../pipeline/schema";
import { lineTimes,titleLeadSec } from "../pipeline/timing";
import { FPS, MIAMI } from "./theme";
import { canPan, scaleFor, zoomedSpan, zoomEnd, zoomStart,type ZoomWindow } from "./zoom";

export type Segment = {
  shot: string;
  startFrame: number;
  frames: number;
  footageStartFrame: number;
  footageFrames: number;
  screen: Screen | null;
  newScreen: boolean;
};

const CUE_SLACK_FRAMES = 5;

export type CaptionPlace = "top" | "bottom";

export type TimedLine = {
  line: Line;
  startFrame: number;
  frames: number;
  audioFile: string | null;
  audioFrom: number;
  words: Word[];
  segments: Segment[];
  zooms: ZoomWindow[];
  captionAt: CaptionPlace;
  tagged: boolean;
};

export type TutorialData = {
  dialogue: Dialogue;
  palette: Palette;
  footageFile: string;
  lines: TimedLine[];
  totalFrames: number;
};

type Span = { top: number; bottom: number };

const BOTTOM_CAPTION: Span = { top: 0.72, bottom: 0.8 };
const TOP_CAPTION: Span = { top: 0.04, bottom: 0.1 };
const TOP_CAPTION_UNDER_TAG: Span = { top: 0.11, bottom: 0.16 };

async function load<T extends z.ZodType>(path: string, schema: T): Promise<z.infer<T>> {
  const res = await fetch(staticFile(path));
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return schema.parse(await res.json());
}

function captionPlace(zooms: ZoomWindow[], hasCallout: boolean, tagged: boolean): CaptionPlace {
  if (hasCallout) return "top";
  const spans = zooms.map(zoomedSpan);
  const clear = (at: Span) => spans.every((s) => s.bottom < at.top || s.top > at.bottom);
  return clear(BOTTOM_CAPTION) || !clear(tagged ? TOP_CAPTION_UNDER_TAG : TOP_CAPTION) ? "bottom" : "top";
}

export async function loadTutorial(): Promise<TutorialData> {
  const [dialogue, manifest, markers] = await Promise.all([
    load("dialogue.json", Dialogue),
    load("audio/manifest.json", AudioManifest),
    load("capture/markers.json", Markers),
  ]);
  const times = Object.values(markers.shots).sort((a, b) => a - b);
  const clipById = new Map(manifest.lines.map((l) => [l.id, l]));

  const footageWindow = (shot: string, lineId: string) => {
    const start = markers.shots[shot];
    if (start === undefined) throw new Error(`no marker for shot "${shot}" (${lineId})`);
    const end = markers.ends?.[shot] ?? times.find((t) => t > start);
    const footageStartFrame = Math.round(start * FPS);
    const footageFrames = end === undefined ? Infinity : Math.max(1, Math.round(end * FPS) - footageStartFrame - 1);
    return { footageStartFrame, footageFrames };
  };

  const clips = dialogue.lines.map((line) => {
    const clip = clipById.get(line.id);
    if (!clip) throw new Error(`audio manifest has no entry for ${line.id}`);
    if (clip.words.length !== scriptWords(line.text).length) {
      throw new Error(`audio manifest words for ${line.id} are stale, rerun voice`);
    }
    const lead = titleLeadSec(line);
    return { ...clip, words: clip.words.map((w) => ({ ...w, startSec: w.startSec + lead, endSec: w.endSec + lead })) };
  });
  const placed = lineTimes(dialogue.lines, (line) => clipById.get(line.id)!.durationSec, FPS);

  let shown: Screen | null = null;
  const lines = dialogue.lines.map((line, i): TimedLine => {
    const clip = clips[i];
    const { startFrame, frames } = placed[i];
    const cuts = [
      { shot: line.scene.shot, at: 0 },
      ...(line.scene.cues ?? []).map((cue) => ({
        shot: cue.shot,
        at: Math.min(frames - 1, Math.round(clip.words[cue.word].startSec * FPS)),
      })),
    ];
    const segments = cuts.map((cut, j): Segment => {
      const screen = markers.screens?.[cut.shot] ?? null;
      const newScreen = screen?.name !== shown?.name || screen?.role !== shown?.role;
      shown = screen;
      return {
        shot: cut.shot,
        startFrame: cut.at,
        frames: (cuts[j + 1]?.at ?? frames) - cut.at,
        ...footageWindow(cut.shot, line.id),
        screen,
        newScreen,
      };
    });
    const tagged = segments.some((s) => s.screen);
    const zooms = (line.scene.zooms ?? []).map((zoom) => {
      const box = markers.focus?.[zoom.focus];
      if (!box) throw new Error(`no focus box "${zoom.focus}" in markers (${line.id})`);
      return {
        box,
        scale: scaleFor(box),
        inFrame: zoom.word === undefined ? 0 : zoomStart(clip.words[zoom.word].startSec, FPS),
        outFrame: zoom.until === undefined ? frames : Math.min(frames, zoomEnd(clip.words[zoom.until].endSec, FPS)),
      };
    }).map((zoom, j, all): ZoomWindow => {
      const last = all[j - 1];
      const cutBetween = last && cuts.some((cut) => cut.at > last.inFrame && cut.at <= zoom.inFrame + CUE_SLACK_FRAMES);
      return { ...zoom, pansFromLast: Boolean(last && !cutBetween && canPan(last, zoom)) };
    });
    return {
      line,
      startFrame,
      frames,
      audioFile: clip.file,
      audioFrom: Math.round(titleLeadSec(line) * FPS),
      words: clip.words,
      segments,
      zooms,
      captionAt: captionPlace(zooms, Boolean(line.scene.callout), tagged),
      tagged,
    };
  });
  const last = placed.at(-1)!;
  return {
    dialogue,
    palette: dialogue.palette ?? MIAMI,
    footageFile: markers.file,
    lines,
    totalFrames: last.startFrame + last.frames,
  };
}
