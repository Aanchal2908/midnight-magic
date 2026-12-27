import type { CSSProperties } from "react";

type PartyThemeStyle = CSSProperties & {
  "--party-accent": string;
  "--party-accent-light": string;
  "--party-accent-tint": string;
  "--party-accent-border": string;
  "--party-glow": string;
  "--party-button-gradient": string;
  "--party-card-hover": string;
  "--party-paper-tint": string;
  "--party-seal-gradient": string;
};

type GiftThemeStyle = CSSProperties & {
  "--gift-accent": string;
  "--gift-tint": string;
  "--gift-border": string;
  "--gift-glow": string;
  "--gift-box-gradient": string;
};

interface PartyTheme {
  label: string;
  accent: string;
  style: PartyThemeStyle;
}

interface GiftTheme {
  label: string;
  style: GiftThemeStyle;
}

function definePartyTheme(
  label: string,
  accent: string,
  accentLight: string,
  accentTint: string,
  accentBorder: string,
  glow: string,
  buttonGradient: string
): PartyTheme {
  return {
    label,
    accent,
    style: {
      "--party-accent": accent,
      "--party-accent-light": accentLight,
      "--party-accent-tint": accentTint,
      "--party-accent-border": accentBorder,
      "--party-glow": glow,
      "--party-button-gradient": buttonGradient,
      "--party-card-hover": accentTint,
      "--party-paper-tint": accentTint,
      "--party-seal-gradient": `radial-gradient(circle at 35% 30%, ${accentLight}, ${accent})`,
    },
  };
}

function defineGiftTheme(
  label: string,
  accent: string,
  tint: string,
  border: string
): GiftTheme {
  return {
    label,
    style: {
      "--gift-accent": accent,
      "--gift-tint": tint,
      "--gift-border": border,
      "--gift-glow": tint,
      "--gift-box-gradient": `linear-gradient(145deg, ${tint}, #100e0b)`,
    },
  };
}

const midnightGold = definePartyTheme(
  "Midnight Gold",
  "#c9a45e",
  "#f3d9a6",
  "rgba(201, 164, 94, 0.10)",
  "rgba(201, 164, 94, 0.34)",
  "rgba(91, 61, 29, 0.52)",
  "linear-gradient(120deg, #f0d28f, #c9a45e)"
);

export const partyThemes: Record<string, PartyTheme> = {
  "golden-night": definePartyTheme(
    "Golden Night",
    "#c9a45e",
    "#f3d9a6",
    "rgba(201, 164, 94, 0.10)",
    "rgba(201, 164, 94, 0.34)",
    "rgba(91, 61, 29, 0.52)",
    "linear-gradient(120deg, #f0d28f, #c9a45e)"
  ),
  "midnight-blue": definePartyTheme(
    "Midnight Blue",
    "#7897df",
    "#c1d1ff",
    "rgba(120, 151, 223, 0.12)",
    "rgba(120, 151, 223, 0.38)",
    "rgba(38, 63, 126, 0.52)",
    "linear-gradient(120deg, #a9bef8, #6684cf)"
  ),
  "rose-gold": definePartyTheme(
    "Rose Gold",
    "#c88785",
    "#f2c5c1",
    "rgba(200, 135, 133, 0.12)",
    "rgba(200, 135, 133, 0.38)",
    "rgba(112, 49, 58, 0.48)",
    "linear-gradient(120deg, #f0b5ae, #c88785)"
  ),
  "disco-night": definePartyTheme(
    "Disco Night",
    "#ad8ae2",
    "#d9c5ff",
    "rgba(173, 138, 226, 0.13)",
    "rgba(173, 138, 226, 0.40)",
    "rgba(73, 48, 132, 0.52)",
    "linear-gradient(120deg, #d0b2ff, #9971d7)"
  ),
  "midnight-gold": midnightGold,
  neon: definePartyTheme(
    "Neon",
    "#43e6d0",
    "#a9fff4",
    "rgba(67, 230, 208, 0.12)",
    "rgba(67, 230, 208, 0.40)",
    "rgba(19, 113, 124, 0.48)",
    "linear-gradient(120deg, #8bfff1, #43cdbb)"
  ),
  "starry-night": definePartyTheme(
    "Starry Night",
    "#8da9ef",
    "#cad8ff",
    "rgba(141, 169, 239, 0.12)",
    "rgba(141, 169, 239, 0.38)",
    "rgba(41, 61, 132, 0.54)",
    "linear-gradient(120deg, #c0d0ff, #7892df)"
  ),
};

export const giftThemes: Record<string, GiftTheme> = {
  "golden-box": defineGiftTheme(
    "Golden Night",
    "#d5ad62",
    "rgba(213, 173, 98, 0.13)",
    "rgba(213, 173, 98, 0.42)"
  ),
  "rose-gold-box": defineGiftTheme(
    "Rose Gold",
    "#d58d91",
    "rgba(213, 141, 145, 0.14)",
    "rgba(213, 141, 145, 0.44)"
  ),
  "midnight-blue-box": defineGiftTheme(
    "Midnight Blue",
    "#7897df",
    "rgba(120, 151, 223, 0.14)",
    "rgba(120, 151, 223, 0.44)"
  ),
  "surprise-box": defineGiftTheme(
    "Surprise Box",
    "#bd8ee8",
    "rgba(189, 142, 232, 0.14)",
    "rgba(189, 142, 232, 0.44)"
  ),
};

export function getPartyTheme(theme: string): PartyTheme {
  return partyThemes[theme] ?? midnightGold;
}

export function getGiftTheme(giftType: string): GiftTheme {
  return giftThemes[giftType] ?? giftThemes["golden-box"];
}
