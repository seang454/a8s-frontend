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
  subtitle: {
    fontFamily: fontFamilies.body,
    fontSize: "var(--type-size-subtitle)",
    lineHeight: "var(--type-line-subtitle)",
    fontWeight: "var(--type-weight-subtitle)",
  },
  cardTitle: {
    fontFamily: fontFamilies.body,
    fontSize: "var(--type-size-card-title)",
    lineHeight: "var(--type-line-card-title)",
    fontWeight: "var(--type-weight-card-title)",
  },
  cardDescription: {
    fontFamily: fontFamilies.body,
    fontSize: "var(--type-size-card-description)",
    lineHeight: "var(--type-line-card-description)",
    fontWeight: "var(--type-weight-card-description)",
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

const sectionTypography = {
  title: {
    default: {
      fontSize: {
        phone: 30,
        mobile: 36,
        tablet: 40,
        desktop: 44,
      },
      lineHeight: {
        phone: 1.34,
        default: 1.26,
      },
      letterSpacing: "-0.03em",
    },
    compact: {
      fontSize: {
        phone: 26,
        mobile: 30,
        tablet: 34,
        desktop: 36,
      },
      lineHeight: {
        phone: 1.3,
        default: 1.24,
      },
      letterSpacing: "-0.03em",
    },
  },
  subtitle: {
    default: {
      fontSize: {
        phone: 15,
        mobile: 16,
        tablet: 17,
        desktop: 17,
      },
      lineHeight: {
        phone: 1.88,
        default: 1.92,
      },
    },
    compact: {
      fontSize: {
        phone: 14,
        mobile: 15,
        tablet: 16,
        desktop: 16,
      },
      lineHeight: {
        phone: 1.84,
        default: 1.88,
      },
    },
  },
} as const;

export const featureHeroTypography = {
  breakpoints: {
    phone: 640,
    mobile: 960,
    tablet: 1200,
  },
  title: {
    fontFamily: fontFamilies.body,
    fontWeight: fontWeights.black,
    fontSize: {
      phone: 42,
      mobile: 58,
      tablet: 68,
      desktop: 78,
    },
    lineHeight: {
      phone: 1.58,
      mobile: 1.54,
      default: 1.5,
    },
    letterSpacing: {
      phone: "-0.025em",
      default: "-0.035em",
    },
    minHeight: {
      phone: 170,
      mobile: 198,
      tablet: 228,
      desktop: 246,
    },
  },
  badge: {
    fontSize: {
      phone: 12,
      default: 13,
    },
  },
  subtitle: {
    fontSize: {
      phone: 13,
      default: 14,
    },
  },
  description: {
    fontSize: {
      phone: 16,
      default: 18,
    },
    lineHeight: 1.72,
  },
} as const;

function isFeatureHeroPhone(viewportWidth: number) {
  return viewportWidth < featureHeroTypography.breakpoints.phone;
}

type SectionTypographyVariant = "default" | "compact";
type ResponsiveTypographyValue = CSSProperties["fontSize"];
type ResponsiveLineHeightValue = CSSProperties["lineHeight"];
type ResponsiveTypographyScale = {
  fontSize: {
    phone?: ResponsiveTypographyValue;
    mobile?: ResponsiveTypographyValue;
    tablet?: ResponsiveTypographyValue;
    desktop: ResponsiveTypographyValue;
  };
  lineHeight?: {
    phone?: ResponsiveLineHeightValue;
    mobile?: ResponsiveLineHeightValue;
    tablet?: ResponsiveLineHeightValue;
    desktop?: ResponsiveLineHeightValue;
    default?: ResponsiveLineHeightValue;
  };
  letterSpacing?: CSSProperties["letterSpacing"];
};

function getSectionViewportKey(viewportWidth: number) {
  if (viewportWidth < 480) {
    return "phone";
  }

  if (viewportWidth < 768) {
    return "mobile";
  }

  if (viewportWidth < 1200) {
    return "tablet";
  }

  return "desktop";
}

function getResponsiveFontSize(
  viewportKey: ReturnType<typeof getSectionViewportKey>,
  values: ResponsiveTypographyScale["fontSize"],
) {
  if (viewportKey === "phone") {
    return values.phone ?? values.mobile ?? values.tablet ?? values.desktop;
  }

  if (viewportKey === "mobile") {
    return values.mobile ?? values.tablet ?? values.desktop;
  }

  if (viewportKey === "tablet") {
    return values.tablet ?? values.desktop;
  }

  return values.desktop;
}

function getResponsiveLineHeight(
  viewportKey: ReturnType<typeof getSectionViewportKey>,
  values?: ResponsiveTypographyScale["lineHeight"],
) {
  if (!values) {
    return undefined;
  }

  if (viewportKey === "phone") {
    return values.phone ?? values.mobile ?? values.tablet ?? values.desktop ?? values.default;
  }

  if (viewportKey === "mobile") {
    return values.mobile ?? values.tablet ?? values.desktop ?? values.default;
  }

  if (viewportKey === "tablet") {
    return values.tablet ?? values.desktop ?? values.default;
  }

  return values.desktop ?? values.default;
}

function getResponsiveTypographyStyle(
  base: CSSProperties,
  viewportWidth: number,
  scale: ResponsiveTypographyScale,
): CSSProperties {
  const viewportKey = getSectionViewportKey(viewportWidth);
  const lineHeight = getResponsiveLineHeight(viewportKey, scale.lineHeight);

  return {
    ...base,
    fontSize: getResponsiveFontSize(viewportKey, scale.fontSize),
    ...(lineHeight === undefined ? {} : { lineHeight }),
    ...(scale.letterSpacing === undefined
      ? {}
      : { letterSpacing: scale.letterSpacing }),
  };
}

export function getSectionTitleTypography(
  viewportWidth: number,
  variant: SectionTypographyVariant = "default",
): CSSProperties {
  const scale = sectionTypography.title[variant];
  const viewportKey = getSectionViewportKey(viewportWidth);

  return {
    ...typography.title,
    fontSize: scale.fontSize[viewportKey],
    lineHeight:
      viewportKey === "phone"
        ? scale.lineHeight.phone
        : scale.lineHeight.default,
    letterSpacing: scale.letterSpacing,
  };
}

export function getSectionSubtitleTypography(
  viewportWidth: number,
  variant: SectionTypographyVariant = "default",
): CSSProperties {
  const scale = sectionTypography.subtitle[variant];
  const viewportKey = getSectionViewportKey(viewportWidth);

  return {
    ...typography.subtitle,
    fontSize: scale.fontSize[viewportKey],
    lineHeight:
      viewportKey === "phone"
        ? scale.lineHeight.phone
        : scale.lineHeight.default,
  };
}

export function getResponsiveTitleTypography(
  viewportWidth: number,
  scale: ResponsiveTypographyScale,
): CSSProperties {
  return getResponsiveTypographyStyle(typography.title, viewportWidth, scale);
}

export function getResponsiveCardTitleTypography(
  viewportWidth: number,
  scale: ResponsiveTypographyScale,
): CSSProperties {
  return getResponsiveTypographyStyle(
    typography.cardTitle,
    viewportWidth,
    scale,
  );
}

export function getResponsiveSubtitleTypography(
  viewportWidth: number,
  scale: ResponsiveTypographyScale,
): CSSProperties {
  return getResponsiveTypographyStyle(
    typography.subtitle,
    viewportWidth,
    scale,
  );
}

export function getFeatureHeroTitleFontSize(viewportWidth: number) {
  if (isFeatureHeroPhone(viewportWidth)) {
    return featureHeroTypography.title.fontSize.phone;
  }

  if (viewportWidth < featureHeroTypography.breakpoints.mobile) {
    return featureHeroTypography.title.fontSize.mobile;
  }

  if (viewportWidth < featureHeroTypography.breakpoints.tablet) {
    return featureHeroTypography.title.fontSize.tablet;
  }

  return featureHeroTypography.title.fontSize.desktop;
}

export function getFeatureHeroTitleLineHeight(
  viewportWidth: number,
) {
  if (isFeatureHeroPhone(viewportWidth)) {
    return featureHeroTypography.title.lineHeight.phone;
  }

  if (viewportWidth < featureHeroTypography.breakpoints.mobile) {
    return featureHeroTypography.title.lineHeight.mobile;
  }

  return featureHeroTypography.title.lineHeight.default;
}

export function getFeatureHeroTitleLetterSpacing(viewportWidth: number) {
  return isFeatureHeroPhone(viewportWidth)
    ? featureHeroTypography.title.letterSpacing.phone
    : featureHeroTypography.title.letterSpacing.default;
}

export function getFeatureHeroTitleMinHeight(viewportWidth: number) {
  if (isFeatureHeroPhone(viewportWidth)) {
    return featureHeroTypography.title.minHeight.phone;
  }

  if (viewportWidth < featureHeroTypography.breakpoints.mobile) {
    return featureHeroTypography.title.minHeight.mobile;
  }

  if (viewportWidth < featureHeroTypography.breakpoints.tablet) {
    return featureHeroTypography.title.minHeight.tablet;
  }

  return featureHeroTypography.title.minHeight.desktop;
}

export function getFeatureHeroBadgeTypography(viewportWidth: number): CSSProperties {
  return {
    fontSize: isFeatureHeroPhone(viewportWidth)
      ? featureHeroTypography.badge.fontSize.phone
      : featureHeroTypography.badge.fontSize.default,
  };
}

export function getFeatureHeroSubtitleTypography(viewportWidth: number): CSSProperties {
  return {
    fontSize: isFeatureHeroPhone(viewportWidth)
      ? featureHeroTypography.subtitle.fontSize.phone
      : featureHeroTypography.subtitle.fontSize.default,
  };
}

export function getFeatureHeroDescriptionTypography(viewportWidth: number): CSSProperties {
  return {
    fontSize: isFeatureHeroPhone(viewportWidth)
      ? featureHeroTypography.description.fontSize.phone
      : featureHeroTypography.description.fontSize.default,
    lineHeight: featureHeroTypography.description.lineHeight,
  };
}

export type { FontWeightToken, TypographyToken } from "@/types/styles";
