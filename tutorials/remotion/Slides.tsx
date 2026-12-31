import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

import type { Slide, Word } from "../pipeline/schema";
import { Card, halftone, type RoleColors, usePop } from "./comic";
import { Face } from "./Face";
import { DISPLAY } from "./fonts";
import { ICONS } from "./icons";
import { usePalette } from "./theme";

type Item = Slide["items"][number];
type Of<K extends Item["kind"]> = Extract<Item, { kind: K }>;
type StartOf = (word: number) => number;

const Note = ({ text }: { text: string }) => {
  const palette = usePalette();
  return <div style={{ color: palette.highlight, fontSize: 62, lineHeight: 1, textAlign: "center" }}>{text}</div>;
};

const Cards = ({ item, startOf, roleColors }: { item: Of<"cards">; startOf: StartOf; roleColors: RoleColors }) => {
  const width = Math.min(230, (920 - (item.cards.length - 1) * 22) / item.cards.length);
  return (
    <>
      <div style={{ display: "flex", justifyContent: "center", gap: 22 }}>
        {item.cards.map((card, i) => (
          <Card
            key={i}
            label={card}
            color={roleColors[card]}
            at={startOf(item.word) + i * 4}
            width={width}
            thrownAt={item.thrownAway?.index === i ? startOf(item.thrownAway.word) : undefined}
          />
        ))}
      </div>
      {item.note ? <Note text={item.note} /> : null}
    </>
  );
};

const People = ({ item }: { item: Of<"people"> }) => {
  const palette = usePalette();
  const size = item.people.length > 4 ? 190 : 220;
  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 28 }}>
        {item.people.map((person) => (
          <div key={person.name} style={{ display: "flex", alignItems: "center", gap: 26 }}>
            <div style={{ border: `8px solid ${palette.shadow}`, boxShadow: `9px 9px 0 ${palette.shadow}` }}>
              <Face name={person.name} size={size} />
            </div>
            {person.says ? (
              <div style={{ lineHeight: 0.95 }}>
                <div style={{ color: palette.highlight, fontSize: 104 }}>{person.name}</div>
                <div style={{ color: palette.base, fontSize: 68 }}>{person.says}</div>
              </div>
            ) : null}
          </div>
        ))}
      </div>
      {item.note ? <Note text={item.note} /> : null}
    </>
  );
};

const Row = ({ item, roleColors }: { item: Of<"row">; roleColors: RoleColors }) => {
  const palette = usePalette();
  const Icon = ICONS[item.icon];
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 34,
        width: 920,
        boxSizing: "border-box",
        background: item.role ? roleColors[item.role] : palette.highlight,
        border: `9px solid ${palette.shadow}`,
        boxShadow: `12px 12px 0 ${palette.shadow}`,
        color: palette.shadow,
        padding: "26px 32px",
      }}
    >
      <Icon size={118} style={{ flexShrink: 0 }} />
      <div style={{ lineHeight: 0.95, paddingTop: 10 }}>
        <div style={{ fontSize: 96 }}>{item.value}</div>
        <div style={{ fontSize: 58 }}>{item.label}</div>
      </div>
    </div>
  );
};

const Track = ({ item, startOf, roleColors }: { item: Of<"track">; startOf: StartOf; roleColors: RoleColors }) => {
  const palette = usePalette();
  return (
    <div
      style={{
        width: 920,
        boxSizing: "border-box",
        background: roleColors[item.role] ?? palette.base,
        border: `9px solid ${palette.shadow}`,
        boxShadow: `12px 12px 0 ${palette.shadow}`,
        color: palette.shadow,
        padding: "32px 32px 30px",
      }}
    >
      <div style={{ fontSize: 92, lineHeight: 0.95 }}>{item.note}</div>
      <div style={{ display: "flex", gap: 16, marginTop: 14 }}>
        {Array.from({ length: item.slots }, (_, i) => (
          <Slot key={i} number={i + 1} at={startOf(item.word) + 10 + i * 5} />
        ))}
      </div>
    </div>
  );
};

const Slot = ({ number, at }: { number: number; at: number }) => {
  const palette = usePalette();
  const pop = usePop(at);
  return (
    <div style={{ flex: 1, height: 150, border: `6px dashed ${palette.shadow}` }}>
      <div
        style={{
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: palette.shadow,
          color: palette.highlight,
          fontSize: 92,
          transform: `scale(${pop})`,
        }}
      >
        {number}
      </div>
    </div>
  );
};

const Columns = ({ item }: { item: Of<"columns"> }) => {
  const palette = usePalette();
  return (
    <div style={{ display: "flex", gap: 20, width: 920 }}>
      {item.columns.map((column) => (
        <div key={column.top} style={{ flex: 1, border: `6px solid ${palette.base}`, textAlign: "center", lineHeight: 1 }}>
          <div style={{ background: palette.base, color: palette.shadow, fontSize: 56, padding: "14px 0 4px" }}>{column.top}</div>
          <div style={{ background: palette.shadow, color: palette.highlight, fontSize: 56, padding: "18px 0 10px" }}>{column.bottom}</div>
        </div>
      ))}
    </div>
  );
};

const Entry = ({ item, startOf, roleColors }: { item: Item; startOf: StartOf; roleColors: RoleColors }) => {
  const pop = usePop(startOf(item.word));
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 24,
        opacity: Math.min(1, pop * 2),
        transform: `translateY(${(1 - pop) * 70}px) scale(${0.85 + pop * 0.15})`,
      }}
    >
      {item.kind === "cards" ? <Cards item={item} startOf={startOf} roleColors={roleColors} /> : null}
      {item.kind === "people" ? <People item={item} /> : null}
      {item.kind === "row" ? <Row item={item} roleColors={roleColors} /> : null}
      {item.kind === "track" ? <Track item={item} startOf={startOf} roleColors={roleColors} /> : null}
      {item.kind === "columns" ? <Columns item={item} /> : null}
    </div>
  );
};

export const Slides = ({ slides, words, roleColors = {} }: { slides: Slide[]; words: Word[]; roleColors?: RoleColors }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = usePalette();
  const startOf = (word: number) => (word === 0 ? 0 : Math.round(words[word].startSec * fps));
  const slide = slides.findLast((s) => frame >= startOf(s.word));
  if (!slide || (slide.until !== undefined && frame >= startOf(slide.until))) return null;
  const open = interpolate(frame - startOf(slide.word), [0, 7], [0, 140], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill
      key={slide.word}
      style={{
        backgroundColor: palette.primary,
        ...halftone(palette.secondary),
        clipPath: `polygon(0 0, ${open}% 0, ${open - 40}% 100%, 0 100%)`,
        fontFamily: DISPLAY,
        textTransform: "uppercase",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 110,
          bottom: 520,
          left: 60,
          right: 60,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 46,
        }}
      >
        <div
          style={{
            background: palette.base,
            color: palette.shadow,
            fontSize: 104,
            lineHeight: 0.95,
            padding: "22px 34px 6px",
            transform: "rotate(-2deg)",
            textAlign: "center",
          }}
        >
          {slide.heading}
        </div>
        {slide.items.map((item, i) => (
          <Entry key={i} item={item} startOf={startOf} roleColors={roleColors} />
        ))}
      </div>
    </AbsoluteFill>
  );
};
