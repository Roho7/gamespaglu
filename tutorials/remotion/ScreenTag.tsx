import { Sequence, spring, useCurrentFrame, useVideoConfig } from "remotion";

import type { Screen } from "../pipeline/schema";
import type { Segment } from "./data";
import { DISPLAY } from "./fonts";
import { plate, usePalette } from "./theme";

const Tag = ({ screen, roleColor, pops }: { screen: Screen; roleColor?: string; pops: boolean }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = usePalette();
  const enter = pops ? spring({ frame, fps, config: { damping: 15, stiffness: 190 } }) : 1;
  return (
    <div
      style={{
        position: "absolute",
        left: 24,
        top: 20,
        ...plate(palette, palette.shadow, 7),
        fontFamily: DISPLAY,
        lineHeight: 1,
        letterSpacing: 2,
        textTransform: "uppercase",
        whiteSpace: "nowrap",
        opacity: Math.min(1, enter * 2),
        transform: `translateX(${(1 - enter) * -120}px)`,
      }}
    >
      <div style={{ color: palette.highlight, fontSize: 84, padding: "14px 24px 4px" }}>{screen.name}</div>
      {screen.role ? (
        <div
          style={{
            background: roleColor ?? palette.base,
            color: palette.shadow,
            fontSize: 50,
            padding: "10px 24px 4px",
          }}
        >
          {screen.role}
        </div>
      ) : null}
    </div>
  );
};

export const ScreenTag = ({ segments, roleColors }: { segments: Segment[]; roleColors?: Record<string, string> }) =>
  segments.map((segment) =>
    segment.screen ? (
      <Sequence key={segment.startFrame} from={segment.startFrame} durationInFrames={segment.frames} layout="none">
        <Tag
          screen={segment.screen}
          roleColor={segment.screen.role ? roleColors?.[segment.screen.role] : undefined}
          pops={segment.newScreen}
        />
      </Sequence>
    ) : null,
  );
