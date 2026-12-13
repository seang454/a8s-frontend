import type { BrandColor, ThemeTone } from "@/types/styles";

const brandColorRgbVars: Record<BrandColor, string> = {
  primary: "var(--primary-rgb)",
  secondary: "var(--secondary-rgb)",
  tertiary: "var(--tertiary-rgb)",
};

const themeColorRgbVars: Record<ThemeTone, string> = {
  background: "var(--app-background-rgb)",
  surface: "var(--app-surface-rgb)",
  surfaceStrong: "var(--app-surface-strong-rgb)",
  navBackground: "var(--app-nav-background-rgb)",
  text: "var(--app-text-rgb)",
  textMuted: "var(--app-text-muted-rgb)",
  textSoft: "var(--app-text-soft-rgb)",
  shadow: "var(--app-shadow-rgb)",
};

export const brandColors = {
  primary: "var(--primary)",
  secondary: "var(--secondary)",
  tertiary: "var(--tertiary)",
} as const;

export const themeColors = {
  background: "var(--app-background)",
  surface: "var(--app-surface)",
  surfaceStrong: "var(--app-surface-strong)",
  navBackground: "var(--app-nav-background)",
  text: "var(--app-text)",
  textMuted: "var(--app-text-muted)",
  textSoft: "var(--app-text-soft)",
  border: "var(--app-border)",
  borderStrong: "var(--app-border-strong)",
} as const;

export const brandGradients = {
  diagonal: `linear-gradient(135deg, ${brandColors.primary} 0%, ${brandColors.secondary} 100%)`,
  horizontal: `linear-gradient(90deg, ${brandColors.primary} 0%, ${brandColors.secondary} 100%)`,
  footer: "linear-gradient(135deg, #1b3751 0%, #203d57 52%, #294964 100%)",
} as const;

export function createGlassSurface({
  angle = 160,
  surfaceOpacity = 0.72,
  accent = "primary",
  accentOpacity = 0.04,
}: {
  angle?: number;
  strongOpacity?: number;
  surfaceOpacity?: number;
  accent?: BrandColor;
  accentOpacity?: number;
  accentStop?: number;
} = {}) {
  if (accentOpacity <= 0.05 && angle === 160 && surfaceOpacity >= 0.62) {
    return "var(--glass-card-bg)";
  }
  const clamped = Math.min(0.78, Math.max(0.54, surfaceOpacity * 0.74));
  if (accentOpacity <= 0.05) {
    return `linear-gradient(${angle}deg, ${withThemeOpacity("surface", clamped + 0.06)} 0%, ${withThemeOpacity("surface", clamped - 0.06)} 100%)`;
  }
  return `linear-gradient(${angle}deg, ${withThemeOpacity("surface", clamped + 0.06)} 0%, color-mix(in srgb, ${withBrandOpacity(accent, Math.min(accentOpacity, 0.09))} 28%, ${withThemeOpacity("surface", clamped - 0.06)}) 100%)`;
}

export function createGlassBorder(opacity = 0.14) {
  return `1px solid ${opacity > 0.25 ? "var(--app-border-strong)" : "var(--glass-card-border)"}`;
}

export function createGlassShadow(opacity = 0.14) {
  return opacity <= 0.16
    ? "var(--glass-card-shadow)"
    : `0 16px 40px ${withThemeOpacity("shadow", Math.min(opacity, 0.22))}, 0 0 0 1px var(--app-border), inset 0 1px 0 rgb(255 255 255 / 0.45)`;
}

export function withBrandOpacity(color: BrandColor, opacity: number) {
  return `rgb(${brandColorRgbVars[color]} / ${opacity})`;
}

export function withThemeOpacity(color: ThemeTone, opacity: number) {
  return `rgb(${themeColorRgbVars[color]} / ${opacity})`;
}

export function mixWithTransparent(color: string, opacity: number) {
  return `color-mix(in srgb, ${color} ${opacity * 100}%, transparent)`;
}
