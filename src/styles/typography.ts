import type { CSSProperties } from "react";

export const fontWeights = {
  regular: "var(--font-weight-regular)",
  medium: "var(--font-weight-medium)",
  semibold: "var(--font-weight-semibold)",
  bold: "var(--font-weight-bold)",
  extrabold: "var(--font-weight-extrabold)",
  black: "var(--font-weight-black)",
} as const;

export const typography = {
  display: {
    fontSize: "var(--type-size-display)",
    lineHeight: "var(--type-line-display)",
    letterSpacing: "var(--type-track-display)",
    fontWeight: "var(--type-weight-display)",
  },
  title: {
    fontSize: "var(--type-size-title)",
    lineHeight: "var(--type-line-title)",
    fontWeight: "var(--type-weight-title)",
  },
  cardTitle: {
    fontSize: "var(--type-size-card-title)",
    lineHeight: "var(--type-line-card-title)",
    fontWeight: "var(--type-weight-card-title)",
  },
  bodyLg: {
    fontSize: "var(--type-size-body-lg)",
    lineHeight: "var(--type-line-body-lg)",
    fontWeight: "var(--type-weight-body-lg)",
  },
  body: {
    fontSize: "var(--type-size-body)",
    lineHeight: "var(--type-line-body)",
    fontWeight: "var(--type-weight-body)",
  },
  bodyStrong: {
    fontSize: "var(--type-size-body-strong)",
    lineHeight: "var(--type-line-body-strong)",
    fontWeight: "var(--type-weight-body-strong)",
  },
  bodySm: {
    fontSize: "var(--type-size-body-sm)",
    lineHeight: "var(--type-line-body-sm)",
    fontWeight: "var(--type-weight-body-sm)",
  },
  caption: {
    fontSize: "var(--type-size-caption)",
    lineHeight: "var(--type-line-caption)",
    fontWeight: "var(--type-weight-caption)",
  },
  eyebrow: {
    fontSize: "var(--type-size-eyebrow)",
    lineHeight: "var(--type-line-eyebrow)",
    fontWeight: "var(--type-weight-eyebrow)",
    letterSpacing: "var(--type-track-eyebrow)",
    textTransform: "uppercase",
  },
  button: {
    fontSize: "var(--type-size-button)",
    lineHeight: "var(--type-line-button)",
    fontWeight: "var(--type-weight-button)",
  },
} as const satisfies Record<string, CSSProperties>;

export type TypographyToken = keyof typeof typography;
export type FontWeightToken = keyof typeof fontWeights;
