import { spring, useCurrentFrame, useVideoConfig } from "remotion";

import { DISPLAY } from "./fonts";
import { usePalette } from "./theme";

export type RoleColors = Record<string, string>;

const POP = { damping: 11, stiffness: 190 };
const NEVER = 1e6;

export const halftone = (ink: string) => ({
  backgroundImage: `radial-gradient(${ink}55 26%, transparent 28%)`,
  backgroundSize: "26px 26px",
});

export function usePop(at: number, settled = false) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return settled ? 1 : spring({ frame: frame - at, fps, config: POP });
}

export const Card = ({
  label,
  color,
  at,
  settled = false,
  width = 160,
  thrownAt,
}: {
  label: string;
  color?: string;
  at: number;
  settled?: boolean;
  width?: number;
  thrownAt?: number;
}) => {
  const palette = usePalette();
  const pop = usePop(at, settled);
  const gone = usePop(thrownAt ?? NEVER);
  return (
    <div
      style={{
        position: "relative",
        width,
        height: width * 1.22,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: color ?? palette.base,
        border: `6px solid ${palette.shadow}`,
        color: palette.shadow,
        fontFamily: DISPLAY,
        fontSize: width * 0.3,
        textTransform: "uppercase",
        opacity: 1 - gone * 0.45,
        transform: `rotateY(${(1 - pop) * 90}deg) translateY(${(1 - pop) * -30 + gone * 26}px) rotate(${gone * -13}deg)`,
      }}
    >
      {label}
      {gone > 0 ? (
        <div
          style={{
            position: "absolute",
            left: "-8%",
            top: "46%",
            width: `${gone * 116}%`,
            height: 16,
            background: palette.shadow,
            transform: "rotate(-42deg)",
            transformOrigin: "50% 50%",
          }}
        />
      ) : null}
    </div>
  );
};
