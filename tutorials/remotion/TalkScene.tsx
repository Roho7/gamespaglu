import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

import type { Palette, Talk, Word } from "../pipeline/schema";
import { Face } from "./Face";
import { DISPLAY } from "./fonts";
import { usePalette } from "./theme";

type Say = Talk["says"][number];
type Person = Talk["people"][number];
type Side = "left" | "right";
type RoleColors = Record<string, string>;

const FACE_SIZE = 350;
const SPEAKING_FRAMES = 40;
const POP = { damping: 11, stiffness: 190 };

const PANELS: Record<Side, { clip: string; top: number }> = {
  left: { clip: "polygon(0 0, 100% 0, 100% 38%, 0 45%)", top: 130 },
  right: { clip: "polygon(0 45%, 100% 38%, 100% 74%, 0 74%)", top: 880 },
};

const halftone = (ink: string) => ({
  backgroundImage: `radial-gradient(${ink}55 26%, transparent 28%)`,
  backgroundSize: "26px 26px",
});

function usePop(at: number, settled = false) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return settled ? 1 : spring({ frame: frame - at, fps, config: POP });
}

const Bubble = ({ say, at, settled, side, roleColors }: { say: Say; at: number; settled: boolean; side: Side; roleColors: RoleColors }) => {
  const palette = usePalette();
  const pop = usePop(at, settled);
  const left = side === "left";
  return (
    <div
      style={{
        position: "absolute",
        top: 20,
        [left ? "left" : "right"]: FACE_SIZE + 60,
        width: 550,
        transformOrigin: left ? "0 90px" : "100% 90px",
        transform: `scale(${pop}) rotate(${(1 - pop) * (left ? -10 : 10) + (left ? 1.5 : -1.5)}deg)`,
        opacity: Math.min(1, pop * 3),
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 70,
          [left ? "left" : "right"]: -34,
          width: 70,
          height: 60,
          background: palette.shadow,
          clipPath: left ? "polygon(0 60%, 100% 0, 100% 100%)" : "polygon(100% 60%, 0 0, 0 100%)",
        }}
      />
      <div
        style={{
          position: "relative",
          background: palette.highlight,
          border: `9px solid ${palette.shadow}`,
          boxShadow: `12px 12px 0 ${palette.shadow}`,
          color: palette.shadow,
          fontFamily: DISPLAY,
          fontSize: 82,
          lineHeight: 0.98,
          padding: "30px 32px 22px",
          textTransform: "uppercase",
          textWrap: "balance",
        }}
      >
        {say.text}
        {say.cards ? (
          <div style={{ display: "flex", gap: 20, margin: "18px 0 12px" }}>
            {say.cards.map((card, i) => (
              <Card key={i} label={card} color={roleColors[card]} at={at + 8 + i * 5} settled={settled} />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
};

const Card = ({ label, color, at, settled }: { label: string; color?: string; at: number; settled: boolean }) => {
  const palette = usePalette();
  const pop = usePop(at, settled);
  return (
    <div
      style={{
        width: 160,
        height: 196,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: color ?? palette.base,
        border: `6px solid ${palette.shadow}`,
        fontSize: 48,
        transform: `rotateY(${(1 - pop) * 90}deg) translateY(${(1 - pop) * -30}px)`,
      }}
    >
      {label}
    </div>
  );
};

const Speaker = ({
  person,
  side,
  says,
  startOf,
  settledSay,
  settled,
  enterAt,
  roleColors,
}: {
  person: Person;
  side: Side;
  says: Say[];
  startOf: (word: number) => number;
  settledSay?: string;
  settled: boolean;
  enterAt: number;
  roleColors: RoleColors;
}) => {
  const frame = useCurrentFrame();
  const palette = usePalette();
  const enter = usePop(enterAt + (side === "left" ? 2 : 6), settled);
  const say = says.findLast((s) => frame >= startOf(s.word));
  const carried = say !== undefined && say === says[0] && say.text === settledSay;
  const since = say && !carried ? frame - startOf(say.word) : SPEAKING_FRAMES;
  const energy = since < SPEAKING_FRAMES ? 1 - since / SPEAKING_FRAMES : 0;
  const idle = Math.sin((frame + (side === "left" ? 0 : 20)) / 14) * 5;
  const left = side === "left";
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top: PANELS[side].top }}>
      <div
        style={{
          position: "absolute",
          [left ? "left" : "right"]: 0,
          transform: `translate(${(1 - enter) * (left ? -520 : 520)}px, ${idle - Math.abs(Math.sin(since / 3)) * 34 * energy}px) rotate(${Math.sin(since / 2.5) * 6 * energy + (left ? -2 : 2)}deg)`,
        }}
      >
        <div style={{ border: `9px solid ${palette.shadow}`, boxShadow: `12px 12px 0 ${palette.shadow}` }}>
          <Face name={person.name} size={FACE_SIZE - 18} />
        </div>
        <div
          style={{
            position: "relative",
            marginTop: -22,
            display: "flex",
            justifyContent: "center",
            fontFamily: DISPLAY,
            lineHeight: 1,
            textTransform: "uppercase",
            whiteSpace: "nowrap",
          }}
        >
          <span style={{ background: palette.shadow, color: palette.highlight, fontSize: 68, padding: "12px 20px 4px" }}>{person.name}</span>
          <span
            style={{
              background: roleColors[person.role] ?? palette.base,
              border: `6px solid ${palette.shadow}`,
              color: palette.shadow,
              fontSize: 46,
              padding: "14px 16px 2px",
            }}
          >
            {person.role}
          </span>
        </div>
      </div>
      {say ? (
        <Bubble key={say.text} say={say} at={startOf(say.word)} settled={carried} side={side} roleColors={roleColors} />
      ) : null}
    </div>
  );
};

const Crowd = ({ names, murmur, enterAt, settled }: { names: string[]; murmur?: { at: number; text: string }; enterAt: number; settled: boolean }) => {
  const frame = useCurrentFrame();
  const palette = usePalette();
  const enter = usePop(enterAt + 8, settled);
  const looking = Math.sin(frame / 16) * 7;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 1640,
        display: "flex",
        justifyContent: "center",
        gap: 28,
        transform: `translateY(${(1 - enter) * 320}px)`,
      }}
    >
      {names.map((name, i) => (
        <div key={name} style={{ position: "relative", transform: `rotate(${looking * (i % 2 ? 1 : -1)}deg)` }}>
          <div style={{ border: `6px solid ${palette.base}` }}>
            <Face name={name} size={148} />
          </div>
          {murmur ? <Murmur text={murmur.text} at={murmur.at + i * 3} palette={palette} /> : null}
        </div>
      ))}
    </div>
  );
};

const Murmur = ({ text, at, palette }: { text: string; at: number; palette: Palette }) => {
  const pop = usePop(at);
  return (
    <div
      style={{
        position: "absolute",
        top: -62,
        right: -22,
        background: palette.highlight,
        border: `5px solid ${palette.shadow}`,
        color: palette.shadow,
        fontFamily: DISPLAY,
        fontSize: 64,
        lineHeight: 1,
        padding: "8px 18px 0",
        transform: `scale(${pop})`,
        transformOrigin: "0 100%",
      }}
    >
      {text}
    </div>
  );
};

const Stamp = ({ text, at }: { text: string; at: number }) => {
  const palette = usePalette();
  const pop = usePop(at);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 715, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          background: palette.base,
          border: `10px solid ${palette.shadow}`,
          boxShadow: `14px 14px 0 ${palette.shadow}`,
          color: palette.shadow,
          fontFamily: DISPLAY,
          fontSize: 126,
          lineHeight: 0.9,
          padding: "20px 34px 4px",
          textTransform: "uppercase",
          whiteSpace: "nowrap",
          opacity: Math.min(1, pop * 3),
          transform: `rotate(-5deg) scale(${interpolate(pop, [0, 1], [2.4, 1])})`,
        }}
      >
        {text}
      </div>
    </div>
  );
};

export const TalkScene = ({
  talk,
  words,
  before,
  roleColors = {},
}: {
  talk: Talk;
  words: Word[];
  before?: Talk;
  roleColors?: RoleColors;
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = usePalette();
  const startOf = (word: number) => (word === 0 ? 0 : Math.round(words[word].startSec * fps));
  const enterAt = startOf(talk.word ?? 0);
  if (frame < enterAt) return null;
  const carriesOn = before !== undefined && enterAt === 0 && talk.people.every((p, i) => before.people[i].name === p.name);
  const open = carriesOn ? 1 : interpolate(frame - enterAt, [0, 7], [0, 1], { extrapolateRight: "clamp" });
  const lastSaid = (name: string) => (carriesOn ? before.says.findLast((s) => s.who === name)?.text : undefined);
  return (
    <AbsoluteFill style={{ background: palette.shadow, clipPath: `polygon(0 0, ${open * 140}% 0, ${open * 140 - 40}% 100%, 0 100%)` }}>
      {talk.people.map((person, i) => (
        <AbsoluteFill
          key={person.name}
          style={{ backgroundColor: roleColors[person.role] ?? palette.secondary, ...halftone(palette.shadow), clipPath: PANELS[i === 0 ? "left" : "right"].clip }}
        />
      ))}
      <AbsoluteFill style={{ background: palette.shadow, clipPath: "polygon(0 44.4%, 100% 37.4%, 100% 38.6%, 0 45.6%)" }} />
      {talk.people.map((person, i) => (
        <Speaker
          key={person.name}
          person={person}
          side={i === 0 ? "left" : "right"}
          says={talk.says.filter((s) => s.who === person.name)}
          startOf={startOf}
          settledSay={lastSaid(person.name)}
          settled={carriesOn}
          enterAt={enterAt}
          roleColors={roleColors}
        />
      ))}
      {talk.crowd ? (
        <Crowd
          names={talk.crowd}
          murmur={talk.murmur && { at: startOf(talk.murmur.word), text: talk.murmur.text }}
          enterAt={enterAt}
          settled={carriesOn}
        />
      ) : null}
      {talk.stamp && frame >= startOf(talk.stamp.word) ? <Stamp text={talk.stamp.text} at={startOf(talk.stamp.word)} /> : null}
    </AbsoluteFill>
  );
};
