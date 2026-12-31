import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

import type { Title, Word } from "../pipeline/schema";
import { halftone, usePop } from "./comic";
import { DISPLAY } from "./fonts";
import { usePalette } from "./theme";

const WIPE_FRAMES = 9;

export const TitleCard = ({ title, words }: { title: Title; words: Word[] }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = usePalette();
  const kicker = usePop(3);
  const text = usePop(8);
  const leaveAt = title.until === undefined ? Infinity : Math.round(words[title.until].startSec * fps);
  if (frame >= leaveAt + WIPE_FRAMES) return null;
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const entered = interpolate(frame, [0, WIPE_FRAMES], [0, 140], clamp);
  const left = leaveAt === Infinity ? 0 : interpolate(frame, [leaveAt, leaveAt + WIPE_FRAMES], [0, 140], clamp);
  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette.base,
        ...halftone(palette.secondary),
        clipPath: `polygon(${left}% 0, ${entered}% 0, ${entered - 40}% 100%, ${left - 40}% 100%)`,
        alignItems: "center",
        justifyContent: "center",
        fontFamily: DISPLAY,
        textTransform: "uppercase",
        lineHeight: 0.9,
        paddingBottom: 260,
      }}
    >
      <div
        style={{
          background: palette.shadow,
          color: palette.base,
          fontSize: 130,
          letterSpacing: 6,
          padding: "26px 44px 8px",
          transform: `rotate(-4deg) scale(${kicker})`,
        }}
      >
        {title.kicker}
      </div>
      <div
        style={{
          marginTop: 26,
          background: palette.highlight,
          border: `10px solid ${palette.shadow}`,
          boxShadow: `18px 18px 0 ${palette.shadow}`,
          color: palette.shadow,
          fontSize: Math.min(250, 2050 / title.text.length),
          padding: "44px 48px 14px",
          whiteSpace: "nowrap",
          transform: `rotate(2deg) scale(${text})`,
        }}
      >
        {title.text}
      </div>
    </AbsoluteFill>
  );
};
