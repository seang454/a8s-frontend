type BrandColor = "primary" | "secondary";
type ThemeTone =
  | "background"
  | "surface"
  | "surfaceStrong"
  | "navBackground"
  | "text"
  | "textMuted"
  | "textSoft"
  | "shadow";

const brandColorRgbVars: Record<BrandColor, string> = {
  primary: "var(--primary-rgb)",
  secondary: "var(--secondary-rgb)",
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
  diagonal: `linear-gradient(135deg, ${brandColors.primary}, ${brandColors.secondary})`,
  horizontal: `linear-gradient(90deg, ${brandColors.primary}, ${brandColors.secondary})`,
  footer: `linear-gradient(135deg, ${brandColors.secondary} 0%, ${brandColors.primary} 50%, ${brandColors.secondary} 100%)`,
} as const;

export function withBrandOpacity(color: BrandColor, opacity: number) {
  return `rgb(${brandColorRgbVars[color]} / ${opacity})`;
}

export function withThemeOpacity(color: ThemeTone, opacity: number) {
  return `rgb(${themeColorRgbVars[color]} / ${opacity})`;
}

export function mixWithTransparent(color: string, opacity: number) {
  return `color-mix(in srgb, ${color} ${opacity * 100}%, transparent)`;
}
