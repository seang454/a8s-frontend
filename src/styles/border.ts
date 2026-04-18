import type { CSSProperties } from "react";

export const borderRadius = {
  none: 0,
  xs: "8px",
  sm: "var(--radius-sm)",
  md: "var(--radius-md)",
  lg: "var(--radius-lg)",
  xl: "var(--radius-xl)",
  xxl: "var(--radius-2xl)",
  pill: "var(--radius-pill)",
  circle: "50%",
} as const;

export const featureBorderRadius = {
  badge: borderRadius.pill,
  button: borderRadius.pill,
  commandHint: borderRadius.pill,
  icon: {
    phone: borderRadius.sm,
    default: borderRadius.md,
  },
  panel: {
    phone: borderRadius.xl,
    default: borderRadius.xxl,
  },
  card: {
    phone: borderRadius.xl,
    default: borderRadius.xxl,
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
