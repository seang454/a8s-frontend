type BrandColor = "primary" | "secondary";

const brandColorRgbVars: Record<BrandColor, string> = {
  primary: "var(--primary-rgb)",
  secondary: "var(--secondary-rgb)",
};

export const brandColors = {
  primary: "var(--primary)",
  secondary: "var(--secondary)",
} as const;

export const brandGradients = {
  diagonal: `linear-gradient(135deg, ${brandColors.primary}, ${brandColors.secondary})`,
  horizontal: `linear-gradient(90deg, ${brandColors.primary}, ${brandColors.secondary})`,
  footer: `linear-gradient(135deg, ${brandColors.secondary} 0%, ${brandColors.primary} 50%, ${brandColors.secondary} 100%)`,
} as const;

export function withBrandOpacity(color: BrandColor, opacity: number) {
  return `rgb(${brandColorRgbVars[color]} / ${opacity})`;
}

export function mixWithTransparent(color: string, opacity: number) {
  return `color-mix(in srgb, ${color} ${opacity * 100}%, transparent)`;
}
