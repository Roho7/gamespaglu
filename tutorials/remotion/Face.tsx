import { Avatar, Style } from "@dicebear/core";
import adventurerNeutral from "@dicebear/styles/adventurer-neutral.json";
import { useMemo } from "react";

import { usePalette } from "./theme";

const FACE = new Style(adventurerNeutral);

const ink = (hex: string) => [hex.replace("#", "")];

export const Face = ({ name, size }: { name: string; size: number }) => {
  const palette = usePalette();
  const src = useMemo(
    () =>
      new Avatar(FACE, {
        seed: name,
        backgroundColor: ink(palette.base),
        inkColor: ink(palette.shadow),
        eyesColor: ink(palette.shadow),
        glassesColor: ink(palette.shadow),
        scleraColor: ink(palette.highlight),
        teethColor: ink(palette.highlight),
        lipsColor: ink(palette.secondary),
        tongueColor: ink(palette.secondary),
        throatColor: ink(palette.primary),
        uvulaColor: ink(palette.primary),
      }).toDataUri(),
    [name, palette],
  );
  return <img src={src} style={{ display: "block", width: size, height: size }} />;
};
