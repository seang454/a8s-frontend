type BrandColor = "primary" | "secondary" | "tertiary";

type ThemeTone =
  | "background"
  | "surface"
  | "surfaceStrong"
  | "navBackground"
  | "text"
  | "textMuted"
  | "textSoft"
  | "shadow";

type TypographyToken =
  | "display"
  | "title"
  | "subtitle"
  | "cardTitle"
  | "cardDescription"
  | "bodyLg"
  | "body"
  | "bodyStrong"
  | "bodySm"
  | "caption"
  | "eyebrow"
  | "button";

type FontWeightToken =
  | "regular"
  | "medium"
  | "semibold"
  | "bold"
  | "extrabold"
  | "black";

export type {
  BrandColor,
  FontWeightToken,
  ThemeTone,
  TypographyToken,
};
