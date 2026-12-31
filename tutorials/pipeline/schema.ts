import { z } from "zod";

import { ICON_NAMES } from "../remotion/icons";

const Icon = z.enum(ICON_NAMES);

const Stat = z.object({ icon: Icon, value: z.string(), label: z.string() });

export const Graphic = z.discriminatedUnion("type", [
  z.object({ type: z.literal("stat"), ...Stat.shape }),
  z.object({ type: z.literal("list"), items: z.array(Stat).min(1) }),
]);

const WordIndex = z.number().int().nonnegative();

const Cue = z.object({ word: WordIndex, shot: z.string().min(1) });

const Zoom = z.object({ focus: z.string().min(1), word: WordIndex.optional(), until: WordIndex.optional() });

const Say = z.object({
  word: WordIndex,
  who: z.string().min(1),
  text: z.string().min(1),
  cards: z.array(z.string().min(1)).optional(),
});

const Popup = z.object({ word: WordIndex, text: z.string().min(1) });

/** Players talking to each other, drawn full screen in place of the footage from `word` to the end of the line. */
export const Talk = z
  .object({
    word: WordIndex.optional(),
    people: z.array(z.object({ name: z.string().min(1), role: z.string().min(1) })).length(2),
    says: z.array(Say).min(1),
    crowd: z.array(z.string().min(1)).optional(),
    murmur: Popup.optional(),
    stamp: Popup.optional(),
  })
  .refine((talk) => talk.says.every((s) => talk.people.some((p) => p.name === s.who)), {
    message: "only the people in a talk can speak in it",
  });

const SlideItem = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("cards"),
    word: WordIndex,
    cards: z.array(z.string().min(1)).min(1),
    note: z.string().optional(),
    thrownAway: z.object({ index: z.number().int().nonnegative(), word: WordIndex }).optional(),
  }),
  z.object({
    kind: z.literal("people"),
    word: WordIndex,
    people: z.array(z.object({ name: z.string().min(1), says: z.string().optional() })).min(1),
    note: z.string().optional(),
  }),
  z.object({ kind: z.literal("row"), word: WordIndex, ...Stat.shape, role: z.string().optional() }),
  z.object({ kind: z.literal("track"), word: WordIndex, role: z.string().min(1), slots: z.number().int().positive(), note: z.string() }),
  z.object({ kind: z.literal("columns"), word: WordIndex, columns: z.array(z.object({ top: z.string(), bottom: z.string() })).min(2) }),
]);

/** A full-screen explainer in place of the footage, from `word` until `until` (default: the next slide or the line's end). */
export const Slide = z.object({
  word: WordIndex,
  until: WordIndex.optional(),
  heading: z.string().min(1),
  items: z.array(SlideItem).min(1),
});

/** A chapter's opening card. The line's voice waits a moment for it, and it leaves as the `until` word is said. */
export const Title = z.object({ kicker: z.string().min(1), text: z.string().min(1), until: WordIndex.optional() });

export const Scene = z.object({
  shot: z.string().min(1),
  cues: z.array(Cue).optional(),
  zooms: z.array(Zoom).optional(),
  callout: z.string().optional(),
  graphic: Graphic.optional(),
  talk: Talk.optional(),
  title: Title.optional(),
  slides: z.array(Slide).optional(),
});

export const scriptWords = (text: string) => text.split(/\s+/).filter(Boolean);

export const Line = z.object({
  id: z.string().min(1),
  section: z.string().min(1),
  subject: z.string().min(1).optional(),
  text: z.string().min(1),
  scene: Scene,
  estimateSec: z.number().positive(),
}).superRefine((line, ctx) => {
  const count = scriptWords(line.text).length;
  let previous = -1;
  for (const [i, cue] of (line.scene.cues ?? []).entries()) {
    if (cue.word >= count || cue.word <= previous) {
      ctx.addIssue({
        code: "custom",
        path: ["scene", "cues", i, "word"],
        message: `cue word ${cue.word} must be in 0..${count - 1} and after the previous cue`,
      });
    }
    previous = cue.word;
  }
  const talk = line.scene.talk;
  const spoken = talk ? [talk.word ?? 0, ...talk.says.map((s) => s.word), talk.murmur?.word ?? 0, talk.stamp?.word ?? 0] : [];
  if (spoken.some((word) => word >= count)) {
    ctx.addIssue({ code: "custom", path: ["scene", "talk"], message: `talk words must be in 0..${count - 1}` });
  }
  const slideWords = (line.scene.slides ?? []).flatMap((slide) => [
    slide.word,
    slide.until ?? 0,
    ...slide.items.map((item) => item.word),
    ...slide.items.map((item) => (item.kind === "cards" ? (item.thrownAway?.word ?? 0) : 0)),
  ]);
  if ([...slideWords, line.scene.title?.until ?? 0].some((word) => word >= count)) {
    ctx.addIssue({ code: "custom", path: ["scene", "slides"], message: `slide and title words must be in 0..${count - 1}` });
  }
  let zoomEnd = -1;
  for (const [i, zoom] of (line.scene.zooms ?? []).entries()) {
    const from = zoom.word ?? 0;
    const to = zoom.until ?? count - 1;
    if (from <= zoomEnd || to < from || to >= count) {
      ctx.addIssue({
        code: "custom",
        path: ["scene", "zooms", i],
        message: `zoom words ${from}..${to} must be in 0..${count - 1}, in order and not overlap the previous zoom`,
      });
    }
    zoomEnd = to;
  }
});

const Hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

export const Palette = z.object({ base: Hex, highlight: Hex, secondary: Hex, primary: Hex, shadow: Hex });

export const Dialogue = z.object({
  game: z.string(),
  title: z.string(),
  route: z.string(),
  palette: Palette.optional(),
  roleColors: z.record(z.string(), Hex).optional(),
  sectionLabels: z.record(z.string(), z.string().min(1)).optional(),
  lines: z.array(Line).min(1),
});

export const VoiceConfig = z.object({
  provider: z.literal("higgsfield"),
  model: z.string().nullable(),
  voiceType: z.enum(["preset", "element"]).nullable(),
  voiceId: z.string().nullable(),
  voiceName: z.string().nullable(),
});
export type VoiceConfig = z.infer<typeof VoiceConfig>;

const Unit = z.number().min(0).max(1);

export const Box = z.object({ x: Unit, y: Unit, w: Unit, h: Unit });

export const Screen = z.object({ name: z.string().min(1), role: z.string().min(1).optional() });

export const Markers = z.object({
  game: z.string(),
  file: z.literal("footage.mp4"),
  fps: z.number().positive().optional(),
  shots: z.record(z.string(), z.number().nonnegative()),
  ends: z.record(z.string(), z.number().nonnegative()).optional(),
  focus: z.record(z.string(), Box).optional(),
  screens: z.record(z.string(), Screen).optional(),
});

export const Word = z.object({ text: z.string(), startSec: z.number().nonnegative(), endSec: z.number().nonnegative() });

export const AudioManifest = z.object({
  voice: VoiceConfig,
  source: z.enum(["higgsfield", "placeholder"]),
  timing: z.enum(["whisper", "estimate"]),
  lines: z.array(
    z.object({
      id: z.string(),
      file: z.string().nullable(),
      durationSec: z.number().nonnegative(),
      words: z.array(Word),
    }),
  ),
  totalSec: z.number().nonnegative(),
});

export type Graphic = z.infer<typeof Graphic>;
export type Palette = z.infer<typeof Palette>;
export type Box = z.infer<typeof Box>;
export type Screen = z.infer<typeof Screen>;
export type Word = z.infer<typeof Word>;
export type Slide = z.infer<typeof Slide>;
export type Title = z.infer<typeof Title>;
export type Talk = z.infer<typeof Talk>;
export type Scene = z.infer<typeof Scene>;
export type Line = z.infer<typeof Line>;
export type Dialogue = z.infer<typeof Dialogue>;
export type Markers = z.infer<typeof Markers>;
export type AudioManifest = z.infer<typeof AudioManifest>;

