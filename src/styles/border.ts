import type { CSSProperties } from "react";

export const borderRadii = {
  none: 0,
  xs: "8px",
  sm: "var(--radius-sm)",
  md: "var(--radius-md)",
  lg: "var(--radius-lg)",
  xl: "var(--radius-xl)",
  "2xl": "var(--radius-2xl)",
  pill: "var(--radius-pill)",
  circle: "50%",
} as const;

export const featureBorderRadius = {
  badge: borderRadii.pill,
  button: borderRadii.pill,
  commandHint: borderRadii.pill,
  icon: {
    phone: borderRadii.sm,
    default: borderRadii.md,
  },
  panel: {
    phone: borderRadii.xl,
    default: borderRadii["2xl"],
  },
  card: {
    phone: borderRadii.xl,
    default: borderRadii["2xl"],
  },
} as const;

function isPhone(viewportWidth: number) {
  return viewportWidth < 640;
}

export function getFeatureIconRadius(viewportWidth: number) {
  return isPhone(viewportWidth)
    ? featureBorderRadius.icon.phone
    : featureBorderRadius.icon.default;
}

export function getFeaturePanelRadius(viewportWidth: number) {
  return isPhone(viewportWidth)
    ? featureBorderRadius.panel.phone
    : featureBorderRadius.panel.default;
}

export function getFeatureCardRadius(viewportWidth: number) {
  return isPhone(viewportWidth)
    ? featureBorderRadius.card.phone
    : featureBorderRadius.card.default;
}

export function radiusStyle(
  borderRadius: CSSProperties["borderRadius"],
): CSSProperties {
  return { borderRadius };
}
