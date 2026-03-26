import type { CSSProperties } from "react";
import type { FontWeightToken, TypographyToken } from "@/types/styles";

export const fontFamilies = {
  body: "var(--font-body), Arial, Helvetica, sans-serif",
  mono: "var(--font-geist-mono), monospace",
} as const;

export const fontWeights = {
  regular: "var(--font-weight-regular)",
  medium: "var(--font-weight-medium)",
  semibold: "var(--font-weight-semibold)",
  bold: "var(--font-weight-bold)",
  extrabold: "var(--font-weight-extrabold)",
  black: "var(--font-weight-black)",
} as const satisfies Record<FontWeightToken, string>;

export const typography = {
  display: {
    fontFamily: fontFamilies.body,
    fontSize: "var(--type-size-display)",
    lineHeight: "var(--type-line-display)",
    letterSpacing: "var(--type-track-display)",
    fontWeight: "var(--type-weight-display)",
  },
  title: {
    fontFamily: fontFamilies.body,
    fontSize: "var(--type-size-title)",
    lineHeight: "var(--type-line-title)",
    fontWeight: "var(--type-weight-title)",
  },
  cardTitle: {
    fontFamily: fontFamilies.body,
    fontSize: "var(--type-size-card-title)",
    lineHeight: "var(--type-line-card-title)",
    fontWeight: "var(--type-weight-card-title)",
  },
  bodyLg: {
    fontFamily: fontFamilies.body,
    fontSize: "var(--type-size-body-lg)",
    lineHeight: "var(--type-line-body-lg)",
    fontWeight: "var(--type-weight-body-lg)",
  },
  body: {
    fontFamily: fontFamilies.body,
    fontSize: "var(--type-size-body)",
    lineHeight: "var(--type-line-body)",
    fontWeight: "var(--type-weight-body)",
  },
  bodyStrong: {
    fontFamily: fontFamilies.body,
    fontSize: "var(--type-size-body-strong)",
    lineHeight: "var(--type-line-body-strong)",
    fontWeight: "var(--type-weight-body-strong)",
  },
  bodySm: {
    fontFamily: fontFamilies.body,
    fontSize: "var(--type-size-body-sm)",
    lineHeight: "var(--type-line-body-sm)",
    fontWeight: "var(--type-weight-body-sm)",
  },
  caption: {
    fontFamily: fontFamilies.body,
    fontSize: "var(--type-size-caption)",
    lineHeight: "var(--type-line-caption)",
    fontWeight: "var(--type-weight-caption)",
  },
  eyebrow: {
    fontFamily: fontFamilies.body,
    fontSize: "var(--type-size-eyebrow)",
    lineHeight: "var(--type-line-eyebrow)",
    fontWeight: "var(--type-weight-eyebrow)",
    letterSpacing: "var(--type-track-eyebrow)",
    textTransform: "var(--type-transform-eyebrow)",
  },
  button: {
    fontFamily: fontFamilies.body,
    fontSize: "var(--type-size-button)",
    lineHeight: "var(--type-line-button)",
    fontWeight: "var(--type-weight-button)",
  },
} as const satisfies Record<TypographyToken, CSSProperties>;

export type { FontWeightToken, TypographyToken } from "@/types/styles";
