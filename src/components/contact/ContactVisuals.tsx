import { GuideMascot } from "@/components/home";
import { LocalizedText } from "@/components/LocalizedText";
import {
  createGlassBorder,
  createGlassShadow,
  createGlassSurface,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { getResponsiveCardTitleTypography } from "@/styles/typography";
import type { ContactInfoCardModel } from "./contactPageTypes";

export function ContactMascotMark({
  autoMessageKey,
  autoShowMessage,
  greetingText,
}: {
  autoMessageKey?: string;
  autoShowMessage?: boolean;
  greetingText: string;
}) {
  return (
    <GuideMascot
      autoHideMs={3200}
      autoMessageKey={autoMessageKey}
      autoShowMessage={autoShowMessage}
      className="contact-form-mascot"
      greetingText={greetingText}
      showGreetingOnHover
      style={{
        ["--avatar-shell-size" as string]: "206px",
        ["--avatar-orb-size" as string]: "154px",
        ["--avatar-horn-top" as string]: "-72px",
        ["--avatar-horn-left" as string]: "40px",
        ["--avatar-horn-width" as string]: "90px",
        ["--avatar-eye-top" as string]: "59px",
        ["--avatar-eye-width" as string]: "32px",
        ["--avatar-eye-height" as string]: "42px",
        ["--avatar-eye-side" as string]: "35px",
        ["--avatar-pupil-width" as string]: "13px",
        ["--avatar-pupil-height" as string]: "17px",
      }}
    />
  );
}

export function ContactMessageIllustration() {
  return (
    <svg
      className="w-27 h-20.5 overflow-visible"
      aria-hidden="true"
      viewBox="0 0 150 112"
      style={{
        shapeRendering: "geometricPrecision",
        filter: `drop-shadow(0 8px 16px ${withThemeOpacity("shadow", 0.16)}) drop-shadow(0 0 12px ${withBrandOpacity("primary", 0.1)})`,
      }}
    >
      <defs>
        <linearGradient id="contact-msg-front" x1="26" y1="16" x2="102" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ff7f34" />
          <stop offset="1" stopColor="#ff5b1d" />
        </linearGradient>
        <linearGradient id="contact-msg-back" x1="84" y1="42" x2="134" y2="98" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ff8342" />
          <stop offset="1" stopColor="#ff581c" />
        </linearGradient>
      </defs>

      <ellipse cx="76" cy="93" rx="40" ry="8" fill={withThemeOpacity("shadow", 0.16)} />
      <path
        d="M108 45C125.12 45 139 57.76 139 73.5C139 89.24 125.12 102 108 102C103.76 102 99.71 101.21 96.02 99.76L86.17 106.22C84 107.64 81.18 105.66 81.82 103.13L83.96 94.81C76.25 89.83 71 82.2 71 73.5C71 57.76 84.88 45 102 45H108Z"
        fill="url(#contact-msg-back)"
      />
      <path
        d="M54 18C79.96 18 101 36.8 101 60C101 83.2 79.96 102 54 102C47.72 102 41.72 100.82 36.29 98.63L21.06 104.89C18.49 105.95 15.95 103.4 16.99 100.84L22.73 86.71C15.55 80.12 11 70.63 11 60C11 36.8 32.04 18 58 18H54Z"
        fill="url(#contact-msg-front)"
      />
      <path
        d="M32 28C39 22 48 20 60 21C51 22 42 27 36 34Z"
        fill="rgba(255,255,255,0.14)"
      />
      <circle cx="38" cy="60" r="6.8" fill="#ffb7a4" />
      <circle cx="56" cy="60" r="6.8" fill="#ffd8ca" />
      <circle cx="74" cy="60" r="6.8" fill="#ffffff" />
    </svg>
  );
}

export function ContactPhoneIllustration() {
  return (
    <svg
      className="w-29.5 h-23 overflow-visible"
      aria-hidden="true"
      viewBox="0 0 126 100"
      style={{
        shapeRendering: "geometricPrecision",
        filter: `drop-shadow(0 8px 16px ${withThemeOpacity("shadow", 0.16)})`,
      }}
    >
      <defs>
        <radialGradient id="contact-phone-core" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#ff8743" />
          <stop offset="100%" stopColor="#ff5c1d" />
        </radialGradient>
        <radialGradient id="contact-phone-glow" cx="50%" cy="50%" r="70%">
          <stop offset="0%" stopColor={withBrandOpacity("secondary", 0.36)} />
          <stop offset="54%" stopColor={withBrandOpacity("primary", 0.18)} />
          <stop offset="100%" stopColor={withBrandOpacity("primary", 0)} />
        </radialGradient>
        <linearGradient id="contact-phone-shell" x1="6" y1="4" x2="20" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#6f7178" />
          <stop offset="0.48" stopColor="#ddc5ba" />
          <stop offset="1" stopColor="#958d90" />
        </linearGradient>
      </defs>

      <circle cx="77" cy="42" r="39" fill="url(#contact-phone-glow)" />
      <circle cx="77" cy="42" r="30" fill="url(#contact-phone-core)" />

      <g transform="translate(9.6 6) scale(3.6 3.6)">
        <path
          d="M6.62 10.79C8.06 13.62 10.38 15.94 13.21 17.38L15.41 15.18C15.68 14.91 16.08 14.82 16.43 14.94C17.55 15.31 18.76 15.5 20 15.5C20.55 15.5 21 15.95 21 16.5V20C21 20.55 20.55 21 20 21C10.61 21 3 13.39 3 4C3 3.45 3.45 3 4 3H7.5C8.05 3 8.5 3.45 8.5 4C8.5 5.24 8.69 6.45 9.06 7.57C9.17 7.92 9.09 8.31 8.82 8.59L6.62 10.79Z"
          fill="rgba(255,255,255,0.94)"
        />
        <path
          d="M6.62 10.79C8.06 13.62 10.38 15.94 13.21 17.38L15.41 15.18C15.68 14.91 16.08 14.82 16.43 14.94C17.55 15.31 18.76 15.5 20 15.5C20.55 15.5 21 15.95 21 16.5V20C21 20.55 20.55 21 20 21C10.61 21 3 13.39 3 4C3 3.45 3.45 3 4 3H7.5C8.05 3 8.5 3.45 8.5 4C8.5 5.24 8.69 6.45 9.06 7.57C9.17 7.92 9.09 8.31 8.82 8.59L6.62 10.79Z"
          fill="url(#contact-phone-shell)"
          stroke="rgba(255,255,255,0.8)"
          strokeWidth="0.46"
          strokeLinejoin="round"
        />
      </g>

      <circle cx="95" cy="16" r="3.2" fill="rgba(255,255,255,0.82)" opacity="0.7" />
    </svg>
  );
}

export function ContactPinIllustration() {
  return (
    <svg
      className="w-24.5 h-20.5 overflow-visible"
      aria-hidden="true"
      viewBox="0 0 126 108"
      style={{
        shapeRendering: "geometricPrecision",
        filter: `drop-shadow(0 8px 16px ${withThemeOpacity("shadow", 0.16)}) drop-shadow(0 0 12px ${withBrandOpacity("primary", 0.1)})`,
      }}
    >
      <defs>
        <linearGradient id="contact-pin-base" x1="28" y1="61" x2="82" y2="94" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ff7c31" />
          <stop offset="1" stopColor="#ff581d" />
        </linearGradient>
        <linearGradient id="contact-pin-main" x1="44" y1="12" x2="76" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#d4d4d9" />
          <stop offset="0.45" stopColor="#f1ddd3" />
          <stop offset="1" stopColor="#a1a1a6" />
        </linearGradient>
      </defs>

      <path d="M18 65L61 43L104 65L61 91L18 65Z" fill="url(#contact-pin-base)" />
      <path
        d="M61 12C45.54 12 33 24.12 33 39.07C33 57.6 55.47 73.33 59.7 76.17C60.48 76.69 61.52 76.69 62.3 76.17C66.53 73.33 89 57.6 89 39.07C89 24.12 76.46 12 61 12Z"
        fill="url(#contact-pin-main)"
        stroke="rgba(255,255,255,0.42)"
        strokeWidth="1.5"
      />
      <circle cx="61" cy="38" r="9.4" fill="url(#contact-pin-base)" />
    </svg>
  );
}

export function ContactInfoCard({
  title,
  description,
  detailLines,
  detailIcon,
  visual,
  delay,
  isVisible,
  minHeight,
}: ContactInfoCardModel & {
  isVisible: boolean;
  minHeight: number;
}) {
  const DetailIcon = detailIcon;
  const infoCardTitleTypography = getResponsiveCardTitleTypography(1280, {
    fontSize: {
      desktop: 23,
    },
    lineHeight: {
      default: 1.16,
    },
    letterSpacing: "-0.03em",
  });

  return (
    <div
      className={
        isVisible
          ? "contact-page-reveal contact-info-card is-visible grid gap-3.5 rounded-3xl px-7.5 pb-5.5 pt-7 no-underline text-content"
          : "contact-page-reveal contact-info-card grid gap-3.5 rounded-3xl px-7.5 pb-5.5 pt-7 no-underline text-content"
      }
      style={{
        ["--contact-reveal-delay" as string]: `${delay}ms`,
        minHeight,
        border: createGlassBorder(0.22),
        background: createGlassSurface({
          angle: 154,
          strongOpacity: 0.96,
          surfaceOpacity: 0.9,
          accentOpacity: 0.08,
        }),
        boxShadow: createGlassShadow(0.14),
      }}
    >
      <div className="contact-info-card-visual relative z-1 grid h-20.5 w-26 place-items-center">
        {visual}
      </div>

      <div className="contact-info-card-body relative z-1">
        <div
          className="type-card-title text-content weight-extrabold"
          style={infoCardTitleTypography}
        >
          <LocalizedText text={title} />
        </div>

        <p className="mb-0 mt-3 max-w-80 text-muted type-card-description">
          <LocalizedText text={description} />
        </p>
      </div>

      <div
        className={`contact-info-card-detail relative z-1 mt-auto flex gap-2.5 border-t pt-4 text-base text-soft type-body weight-semibold ${
          detailLines.length > 1 ? "items-start" : "items-center"
        }`}
        style={{
          borderColor: withThemeOpacity("text", 0.08),
        }}
      >
        <DetailIcon size={16} strokeWidth={2.1} />
        <div className="grid gap-0.75">
          {detailLines.map((line) => (
            <span key={line}>
              <LocalizedText text={line} />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
