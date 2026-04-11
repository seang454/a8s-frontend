"use client";

import dynamic from "next/dynamic";
import {
  ChevronRight,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  GuideMascot,
} from "@/components/home";
import { Footer, Navbar } from "@/components/layout";
import { LocalizedText } from "@/components/LocalizedText";
import {
  CONTACT_EMAIL,
  CONTACT_PHONE_DISPLAY,
} from "@/data/contactDetails";
import { useContactI18n } from "@/hooks/useContactI18n";
import { useInView } from "@/hooks/useInView";
import { useTheme } from "@/hooks/useTheme";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import {
  brandColors,
  brandGradients,
  createGlassBorder,
  createGlassShadow,
  createGlassSurface,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";
import { ContactPageStyles } from "./ContactPageStyles";

const CursorGlow = dynamic(
  () => import("../home/CursorGlow").then((mod) => mod.CursorGlow),
  { ssr: false },
);
const Particles = dynamic(
  () => import("../home/Particles").then((mod) => mod.Particles),
  { ssr: false },
);
const ScrollToTopButton = dynamic(
  () => import("../home/ScrollToTopButton").then((mod) => mod.ScrollToTopButton),
  { ssr: false },
);

type ContactFormFieldKey = "firstName" | "lastName" | "email" | "message";

const REQUIRED_CONTACT_FORM_FIELDS: readonly ContactFormFieldKey[] = [
  "firstName",
  "email",
  "message",
];
const EMPTY_CONTACT_FORM_ERRORS: Record<ContactFormFieldKey, boolean> = {
  firstName: false,
  lastName: false,
  email: false,
  message: false,
};

const CONTACT_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatValidationFieldList(labels: string[], andWord: string) {
  if (labels.length <= 1) {
    return labels[0] ?? "";
  }

  if (labels.length === 2) {
    return `${labels[0]} ${andWord} ${labels[1]}`;
  }

  return `${labels.slice(0, -1).join(", ")}, ${andWord} ${labels.at(-1) ?? ""}`;
}

function ContactMascotMark({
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

function ContactMessageIllustration() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 150 112"
      style={{
        width: 108,
        height: 82,
        overflow: "visible",
        shapeRendering: "geometricPrecision",
        filter: `drop-shadow(0 8px 16px ${withThemeOpacity("shadow", 0.16)}) drop-shadow(0 0 12px ${withBrandOpacity("primary", 0.1)})`,
      }}
    >
      <defs>
        <linearGradient
          id="contact-msg-front"
          x1="26"
          y1="16"
          x2="102"
          y2="90"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#ff7f34" />
          <stop offset="1" stopColor="#ff5b1d" />
        </linearGradient>
        <linearGradient
          id="contact-msg-back"
          x1="84"
          y1="42"
          x2="134"
          y2="98"
          gradientUnits="userSpaceOnUse"
        >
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

function ContactPhoneIllustration() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 126 100"
      style={{
        width: 118,
        height: 92,
        overflow: "visible",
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
        <linearGradient
          id="contact-phone-shell"
          x1="6"
          y1="4"
          x2="20"
          y2="21"
          gradientUnits="userSpaceOnUse"
        >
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

      <circle
        cx="95"
        cy="16"
        r="3.2"
        fill="rgba(255,255,255,0.82)"
        opacity="0.7"
      />
    </svg>
  );
}

function ContactPinIllustration() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 126 108"
      style={{
        width: 98,
        height: 82,
        overflow: "visible",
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

function ContactInfoCard({
  title,
  description,
  detailLines,
  detailIcon,
  visual,
  delay,
  isVisible,
  minHeight,
}: {
  title: string;
  description: string;
  detailLines: readonly string[];
  detailIcon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  visual: ReactNode;
  delay: number;
  isVisible: boolean;
  minHeight: number;
}) {
  const DetailIcon = detailIcon;

  return (
    <div
      className={isVisible
        ? "contact-page-reveal contact-info-card is-visible"
        : "contact-page-reveal contact-info-card"}
      style={{
        ["--contact-reveal-delay" as string]: `${delay}ms`,
        display: "grid",
        gap: 14,
        minHeight,
        padding: "28px 30px 22px",
        borderRadius: "24px",
        border: createGlassBorder(0.22),
        background: createGlassSurface({
          angle: 154,
          strongOpacity: 0.96,
          surfaceOpacity: 0.9,
          accentOpacity: 0.08,
        }),
        boxShadow: createGlassShadow(0.14),
        textDecoration: "none",
        color: themeColors.text,
      }}
    >
      <div
        className="contact-info-card-visual"
        style={{
          position: "relative",
          zIndex: 1,
          width: 104,
          height: 82,
          display: "grid",
          placeItems: "center",
        }}
      >
        {visual}
      </div>

      <div
        className="contact-info-card-body"
        style={{ position: "relative", zIndex: 1 }}
      >
        <div
          style={{
            color: themeColors.text,
            ...typography.cardTitle,
            fontSize: 23,
            lineHeight: 1.16,
            fontWeight: fontWeights.extrabold,
          }}
        >
          <LocalizedText text={title} />
        </div>

        <p
          style={{
            margin: "12px 0 0",
            maxWidth: 320,
            color: themeColors.textMuted,
            ...typography.body,
            fontSize: 15,
            lineHeight: 1.58,
          }}
        >
          <LocalizedText text={description} />
        </p>
      </div>

      <div
        className="contact-info-card-detail"
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          alignItems: detailLines.length > 1 ? "flex-start" : "center",
          gap: 10,
          marginTop: "auto",
          paddingTop: 16,
          borderTop: `1px solid ${withThemeOpacity("text", 0.08)}`,
          color: themeColors.textSoft,
          ...typography.body,
          fontSize: 14,
          fontWeight: fontWeights.semibold,
        }}
      >
        <DetailIcon size={16} strokeWidth={2.1} />
        <div style={{ display: "grid", gap: 3 }}>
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

export function ContactPageContent() {
  const { contact, messages } = useContactI18n();
  const { theme } = useTheme();
  const viewportWidth = useViewportWidth();
  const [activeFaqIndex, setActiveFaqIndex] = useState(0);
  const [isFaqAutoPaused, setIsFaqAutoPaused] = useState(false);
  const [formValues, setFormValues] = useState({
    firstName: "",
    lastName: "",
    email: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLiveValidationEnabled, setIsLiveValidationEnabled] = useState(false);
  const [mascotMessage, setMascotMessage] = useState<string | null>(null);
  const [mascotMessageKey, setMascotMessageKey] = useState(0);
  const liveValidationMessageRef = useRef<string | null>(null);
  const mascotMessageResetRef = useRef<number | null>(null);
  const heroIntroRef = useRef<HTMLDivElement>(null);
  const heroCardsRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const faqRef = useRef<HTMLDivElement>(null);

  const isPhone = viewportWidth < 480;
  const isMobile = viewportWidth < 700;
  const isTablet = viewportWidth < 1024;
  const isCompactDesktop = viewportWidth < 1280;
  const useSingleColumnForm = viewportWidth < 1160;
  const useFaqAccordion = viewportWidth < 860;
  const useCompactFaqDesktop = viewportWidth < 1180;
  const isLightTheme = theme === "light";
  const heroIntroInView = useInView(heroIntroRef, 0.2);
  const heroCardsInView = useInView(heroCardsRef, 0.12);
  const formInView = useInView(formRef, 0.14);
  const faqInView = useInView(faqRef, 0.14);
  const heroSectionMaxWidth = isCompactDesktop ? 1140 : 1240;
  const heroCardsColumns =
    viewportWidth < 760
      ? "1fr"
      : viewportWidth < 1180
        ? "repeat(2, minmax(0, 1fr))"
        : "repeat(3, minmax(0, 1fr))";
  const contactInfoCardMinHeight = isPhone
    ? 244
    : isMobile
      ? 262
      : viewportWidth < 1180
        ? 272
        : 284;
  const heroAccentColor = isLightTheme ? brandColors.primary : "#ff9a7a";
  const heroToCardsGap = isPhone ? 38 : isMobile ? 48 : 56;
  const cardsToFormGap = isPhone ? 56 : isMobile ? 72 : isTablet ? 92 : 112;
  const formToFaqGap = isPhone ? 52 : isMobile ? 64 : isTablet ? 78 : 92;
  const faqToFooterGap = isPhone ? 52 : isMobile ? 66 : isTablet ? 80 : 96;
  const faqTitleToPanelGap = isPhone ? 22 : isMobile ? 26 : 30;
  const stagePadding = isPhone
    ? "104px 14px 72px"
    : isMobile
      ? "116px 20px 82px"
      : isTablet
        ? "124px 26px 88px"
        : isCompactDesktop
          ? "134px 40px 102px"
          : "138px 64px 116px";
  const pagePanelBackground = createGlassSurface({
    angle: 148,
    strongOpacity: isLightTheme ? 0.97 : 0.94,
    surfaceOpacity: isLightTheme ? 0.9 : 0.84,
    accentOpacity: 0.08,
  });
  const answerPanelBackground = createGlassSurface({
    angle: 160,
    strongOpacity: isLightTheme ? 0.96 : 0.9,
    surfaceOpacity: isLightTheme ? 0.88 : 0.78,
    accent: "secondary",
    accentOpacity: 0.05,
  });
  const faqListPanelBackground = createGlassSurface({
    angle: 180,
    strongOpacity: isLightTheme ? 0.88 : 0.82,
    surfaceOpacity: isLightTheme ? 0.74 : 0.68,
    accentOpacity: 0.04,
  });
  const faqDesktopAnswerBackground = createGlassSurface({
    angle: 154,
    strongOpacity: isLightTheme ? 0.94 : 0.9,
    surfaceOpacity: isLightTheme ? 0.86 : 0.8,
    accent: "secondary",
    accentOpacity: 0.05,
  });
  const faqMutedAccent = isLightTheme
    ? "color-mix(in srgb, var(--primary) 36%, var(--app-text-muted) 64%)"
    : "color-mix(in srgb, var(--primary) 44%, var(--app-text-muted) 56%)";
  const formShellBackground = createGlassSurface({
    angle: 150,
    strongOpacity: isLightTheme ? 0.98 : 0.92,
    surfaceOpacity: isLightTheme ? 0.93 : 0.84,
    accent: "secondary",
    accentOpacity: 0.06,
  });
  const infoCards = [
    {
      key: "message",
      title: contact.cards.message.title,
      description: contact.cards.message.description,
      detailLines: [CONTACT_EMAIL],
      detailIcon: Mail,
      visual: <ContactMessageIllustration />,
      delay: 120,
    },
    {
      key: "call",
      title: contact.cards.call.title,
      description: contact.cards.call.description,
      detailLines: [CONTACT_PHONE_DISPLAY],
      detailIcon: Phone,
      visual: <ContactPhoneIllustration />,
      delay: 190,
    },
    {
      key: "address",
      title: contact.cards.address.title,
      description: contact.cards.address.description,
      detailLines: [messages.footer.contactAddressLines.join(", ")],
      detailIcon: MapPin,
      visual: <ContactPinIllustration />,
      delay: 260,
    },
  ] as const;
  const formMetaItems = [
    {
      key: "email",
      title: contact.cards.message.title,
      value: CONTACT_EMAIL,
      Icon: Mail,
    },
    {
      key: "phone",
      title: contact.cards.call.title,
      value: CONTACT_PHONE_DISPLAY,
      Icon: Phone,
    },
    {
      key: "address",
      title: contact.cards.address.title,
      value: messages.footer.contactAddressLines.join(", "),
      Icon: MapPin,
    },
  ] as const;
  const activeFaq = contact.faq.items[activeFaqIndex] ?? contact.faq.items[0];
  const activeFaqAnimationKey = `${activeFaqIndex}-${activeFaq.question}`;

  useEffect(() => {
    if (
      useFaqAccordion ||
      !faqInView ||
      isFaqAutoPaused ||
      contact.faq.items.length < 2
    ) {
      return;
    }

    const rotationInterval = window.setInterval(() => {
      setActiveFaqIndex((current) => {
        const safeCurrent = current < 0 ? 0 : current;
        return (safeCurrent + 1) % contact.faq.items.length;
      });
    }, 2200);

    return () => {
      window.clearInterval(rotationInterval);
    };
  }, [contact.faq.items.length, faqInView, isFaqAutoPaused, useFaqAccordion]);

  const getContactFormValidationState = useCallback((
    values: typeof formValues,
  ) => {
    const trimmedValues = {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: values.email.trim(),
      message: values.message.trim(),
    };
    const missingFields = REQUIRED_CONTACT_FORM_FIELDS.filter(
      (field) => !trimmedValues[field],
    );
    const hasInvalidEmail =
      Boolean(trimmedValues.email) &&
      !CONTACT_EMAIL_PATTERN.test(trimmedValues.email);

    return {
      trimmedValues,
      missingFields,
      hasInvalidEmail,
      isValid: missingFields.length === 0 && !hasInvalidEmail,
      message: hasInvalidEmail
        ? contact.form.validation.invalidEmail
        : missingFields.length > 0
          ? `${contact.form.validation.missingPrefix} ${formatValidationFieldList(
              missingFields.map((field) => contact.form.fields[field]),
              contact.form.validation.and,
            )} ${contact.form.validation.missingSuffix}`
          : contact.form.validation.readyToSend,
      nextFieldErrors: {
        firstName: missingFields.includes("firstName"),
        lastName: false,
        email: missingFields.includes("email") || hasInvalidEmail,
        message: missingFields.includes("message"),
      } satisfies Record<ContactFormFieldKey, boolean>,
      firstInvalidField:
        missingFields[0] ?? (hasInvalidEmail ? "email" : null),
    };
  }, [contact.form.fields, contact.form.validation]);
  const liveValidationState = useMemo(
    () => getContactFormValidationState(formValues),
    [formValues, getContactFormValidationState],
  );
  const displayedFieldErrors = isLiveValidationEnabled
    ? liveValidationState.nextFieldErrors
    : EMPTY_CONTACT_FORM_ERRORS;

  const triggerMascotMessage = (message: string) => {
    setMascotMessage(message);
    setMascotMessageKey((current) => current + 1);

    if (mascotMessageResetRef.current !== null) {
      window.clearTimeout(mascotMessageResetRef.current);
    }

    mascotMessageResetRef.current = window.setTimeout(() => {
      setMascotMessage(null);
      mascotMessageResetRef.current = null;
    }, 3200);
  };

  useEffect(() => {
    return () => {
      if (mascotMessageResetRef.current !== null) {
        window.clearTimeout(mascotMessageResetRef.current);
      }
    };
  }, []);

  const setFormField = (
    field: ContactFormFieldKey,
    value: string,
  ) => {
    const nextFormValues = {
      ...formValues,
      [field]: value,
    };

    setIsLiveValidationEnabled(true);
    setFormValues(nextFormValues);

    const nextValidationState = getContactFormValidationState(nextFormValues);

    if (liveValidationMessageRef.current !== nextValidationState.message) {
      triggerMascotMessage(nextValidationState.message);
      liveValidationMessageRef.current = nextValidationState.message;
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationState = liveValidationState;

    if (!validationState.isValid) {
      setIsLiveValidationEnabled(true);

      if (validationState.firstInvalidField) {
        const targetField = event.currentTarget.querySelector<
          HTMLInputElement | HTMLTextAreaElement
        >(`[name="${validationState.firstInvalidField}"]`);

        targetField?.focus();
      }

      if (liveValidationMessageRef.current !== validationState.message) {
        triggerMascotMessage(validationState.message);
        liveValidationMessageRef.current = validationState.message;
      }

      return;
    }

    setIsLiveValidationEnabled(false);
    liveValidationMessageRef.current = null;
    setMascotMessage(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstName: validationState.trimmedValues.firstName,
          lastName: validationState.trimmedValues.lastName,
          email: validationState.trimmedValues.email,
          message: validationState.trimmedValues.message,
        }),
      });
      const payload = await response.json().catch(() => null) as {
        message?: string;
      } | null;

      if (!response.ok) {
        throw new Error(payload?.message || contact.form.validation.sendFailed);
      }

      setFormValues({
        firstName: "",
        lastName: "",
        email: "",
        message: "",
      });
      triggerMascotMessage(contact.form.validation.sent);
    } catch (error) {
      triggerMascotMessage(
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : contact.form.validation.sendFailed,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main
      className="contact-page-shell"
      style={{
        minHeight: "100vh",
        position: "relative",
        overflowX: "clip",
        color: themeColors.text,
        background: `linear-gradient(180deg, ${themeColors.background} 0%, ${withBrandOpacity("secondary", 0.028)} 16%, ${themeColors.background} 44%, ${withBrandOpacity("primary", 0.026)} 100%)`,
      }}
    >
      <ContactPageStyles />
      <CursorGlow />
      <Particles />
      <Navbar />

      <div
        className="contact-page-grid"
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(${withBrandOpacity("primary", 0.04)} 1px, transparent 1px), linear-gradient(90deg, ${withBrandOpacity("primary", 0.04)} 1px, transparent 1px)`,
          backgroundSize: isPhone
            ? "28px 28px"
            : isMobile
              ? "38px 38px"
              : isTablet
                ? "48px 48px"
                : "60px 60px",
          opacity: 0.07,
          pointerEvents: "none",
        }}
      />
      <div
        className="contact-page-orb contact-page-orb-primary"
        aria-hidden="true"
        style={{
          position: "absolute",
          top: -160,
          left: isMobile ? -80 : -40,
          width: isPhone ? 220 : isMobile ? 280 : isTablet ? 420 : 540,
          height: isPhone ? 220 : isMobile ? 280 : isTablet ? 420 : 540,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.24)} 0%, transparent 66%)`,
          filter: "blur(18px)",
          pointerEvents: "none",
        }}
      />
      <div
        className="contact-page-orb contact-page-orb-secondary"
        aria-hidden="true"
        style={{
          position: "absolute",
          bottom: 180,
          right: isPhone ? -80 : isMobile ? -60 : -20,
          width: isPhone ? 180 : isMobile ? 220 : isTablet ? 300 : 380,
          height: isPhone ? 180 : isMobile ? 220 : isTablet ? 300 : 380,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${withBrandOpacity("secondary", 0.2)} 0%, transparent 70%)`,
          filter: "blur(16px)",
          pointerEvents: "none",
        }}
      />

      <section
        className="contact-page-stage"
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          padding: stagePadding,
        }}
      >
        <div
          style={{
            position: "relative",
            maxWidth: heroSectionMaxWidth,
            margin: "0 auto",
          }}
        >
          <div
            aria-hidden="true"
            className="contact-hero-stars"
            style={{
              position: "absolute",
              inset: isPhone ? "10px 8px auto" : "18px 26px auto 12px",
              height: isPhone ? 330 : isMobile ? 380 : 450,
              pointerEvents: "none",
            }}
          />

          <div
            ref={heroIntroRef}
            className={heroIntroInView ? "contact-page-reveal is-visible" : "contact-page-reveal"}
            style={{
              ["--contact-reveal-delay" as string]: "40ms",
              position: "relative",
              zIndex: 1,
              maxWidth: useSingleColumnForm ? "100%" : 760,
              margin: useSingleColumnForm ? "0 auto" : 0,
              textAlign: useSingleColumnForm ? "center" : "left",
            }}
          >
            <h1
              className="contact-hero-title"
              style={{
                margin: 0,
                maxWidth: 760,
                minHeight: isPhone ? 160 : isMobile ? 196 : useSingleColumnForm ? 220 : isTablet ? 242 : 270,
                color: themeColors.text,
                fontFamily: "var(--font-body-latin), Arial, Helvetica, sans-serif",
                fontSize: isPhone ? 42 : isMobile ? 56 : isTablet ? 66 : 76,
                lineHeight: isPhone ? 1.12 : isMobile ? 1.08 : 1.06,
                fontWeight: fontWeights.black,
                letterSpacing: isPhone ? "-0.05em" : "-0.055em",
              }}
            >
              <span
                className="contact-hero-title-line"
                style={{
                  display: "block",
                }}
              >
                <LocalizedText text={contact.hero.titleLineOne} />
              </span>
              <span
                className="contact-hero-title-line"
                style={{
                  display: "block",
                }}
              >
                <LocalizedText text={contact.hero.titleLineTwo} />
              </span>
              <span
                className="contact-hero-title-line contact-hero-title-accent"
                style={{
                  display: "block",
                  background: brandGradients.horizontal,
                  color: heroAccentColor,
                }}
              >
                <LocalizedText text={contact.hero.titleAccent} />
              </span>
            </h1>

            <p
              style={{
                margin: useSingleColumnForm ? "18px auto 0" : "18px 0 0",
                maxWidth: 620,
                color: themeColors.textMuted,
                ...typography.bodyLg,
                fontSize: isPhone ? 15 : 16,
                lineHeight: 1.62,
              }}
            >
              <LocalizedText text={contact.hero.description} />
            </p>
          </div>

          <div
            ref={heroCardsRef}
            style={{
              position: "relative",
              zIndex: 1,
              display: "grid",
              gridTemplateColumns: heroCardsColumns,
              gap: isMobile ? 14 : 24,
              marginTop: heroToCardsGap,
            }}
          >
            {infoCards.map((card) => (
              <ContactInfoCard
                key={card.key}
                title={card.title}
                description={card.description}
                detailLines={card.detailLines}
                detailIcon={card.detailIcon}
                visual={card.visual}
                delay={card.delay}
                isVisible={heroCardsInView}
                minHeight={contactInfoCardMinHeight}
              />
            ))}
          </div>
        </div>

        <div
          ref={formRef}
          className={formInView
            ? "contact-page-reveal contact-form-shell is-visible"
            : "contact-page-reveal contact-form-shell"}
          style={{
            ["--contact-reveal-delay" as string]: "320ms",
            maxWidth: 1320,
            margin: `${cardsToFormGap}px auto 0`,
            padding: isPhone
              ? "18px"
              : isMobile
                ? "22px"
                : useSingleColumnForm
                  ? "24px"
                  : "28px 30px",
            borderRadius: isPhone ? "28px" : isMobile ? "32px" : "36px",
            border: `1px solid ${withThemeOpacity("text", 0.08)}`,
            background: formShellBackground,
            boxShadow: `0 20px 38px ${withThemeOpacity("shadow", 0.09)}`,
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: useSingleColumnForm ? "1fr" : "minmax(300px, 0.82fr) minmax(0, 1.18fr)",
              gap: isPhone ? 18 : isMobile ? 22 : 30,
              alignItems: "stretch",
            }}
          >
            <div
              className={formInView
                ? "contact-page-reveal contact-form-side-panel is-visible"
                : "contact-page-reveal contact-form-side-panel"}
              style={{
                ["--contact-reveal-delay" as string]: "400ms",
                position: "relative",
                zIndex: 1,
                display: "grid",
                gridTemplateRows: "auto auto auto 1fr",
                alignContent: "start",
                justifyItems: useSingleColumnForm ? "center" : "start",
                gap: 18,
                padding: isPhone
                  ? "4px 2px 6px"
                  : isMobile
                    ? "6px 4px 8px"
                    : useSingleColumnForm
                      ? "8px 6px 10px"
                      : "10px 8px 12px 2px",
              }}
            >
              <h2
                style={{
                  margin: 0,
                  color: themeColors.text,
                  ...typography.title,
                  fontSize: isPhone ? 26 : isMobile ? 30 : 34,
                  lineHeight: isPhone ? 1.14 : 1.08,
                  fontWeight: fontWeights.extrabold,
                  textAlign: useSingleColumnForm ? "center" : "left",
                }}
              >
                <LocalizedText text={contact.form.title} />
              </h2>

              <p
                style={{
                  margin: 0,
                  maxWidth: 340,
                  color: themeColors.textMuted,
                  ...typography.body,
                  fontSize: isPhone ? 14 : 15,
                  lineHeight: 1.68,
                  textAlign: useSingleColumnForm ? "center" : "left",
                }}
              >
                <LocalizedText text={contact.form.description} />
              </p>

              <div
                style={{
                  display: "grid",
                  gap: 8,
                  width: "100%",
                  marginTop: 4,
                }}
              >
                {formMetaItems.map(({ key, title, value, Icon }, index) => (
                  <div
                    key={key}
                    className="contact-form-meta-chip"
                    style={{
                      display: "grid",
                      gridTemplateColumns: "42px minmax(0, 1fr)",
                      alignItems: "center",
                      gap: 12,
                      padding: "12px 12px",
                      borderRadius: "18px",
                      border: "1px solid transparent",
                      borderBottom: index === formMetaItems.length - 1 ? "1px solid transparent" : `1px solid ${withThemeOpacity("text", 0.08)}`,
                      background: "transparent",
                    }}
                  >
                    <span
                      className="contact-form-meta-chip-icon"
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: "14px",
                        display: "grid",
                        placeItems: "center",
                        background: `linear-gradient(145deg, ${withBrandOpacity("primary", 0.12)} 0%, ${withBrandOpacity("secondary", 0.06)} 100%)`,
                        color: heroAccentColor,
                        boxShadow: `inset 0 1px 0 ${withThemeOpacity("text", 0.04)}`,
                      }}
                    >
                      <Icon size={19} strokeWidth={2.1} />
                    </span>

                    <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
                      <span
                        style={{
                          color: themeColors.textMuted,
                          ...typography.caption,
                          fontWeight: fontWeights.semibold,
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                        }}
                      >
                        <LocalizedText text={title} />
                      </span>
                      <span
                        style={{
                          color: themeColors.text,
                          ...typography.bodyStrong,
                          fontSize: 14,
                          lineHeight: 1.45,
                          overflowWrap: "anywhere",
                        }}
                      >
                        <LocalizedText text={value} />
                      </span>
                    </span>
                  </div>
                ))}
              </div>

              <div
                style={{
                  justifySelf: useSingleColumnForm ? "center" : "start",
                  alignSelf: "end",
                  marginTop: useSingleColumnForm ? 12 : 22,
                }}
              >
                <ContactMascotMark
                  autoMessageKey={
                    mascotMessage ? `contact-form-message-${mascotMessageKey}` : undefined
                  }
                  autoShowMessage={Boolean(mascotMessage)}
                  greetingText={mascotMessage ?? contact.form.validation.idle}
                />
              </div>
            </div>

            <div
              className={formInView
                ? "contact-page-reveal contact-form-main-panel is-visible"
                : "contact-page-reveal contact-form-main-panel"}
              style={{
                ["--contact-reveal-delay" as string]: "480ms",
                position: "relative",
                zIndex: 1,
                display: "grid",
                alignContent: "start",
                gap: 18,
                padding: isPhone
                  ? "18px 2px 2px"
                  : isMobile
                    ? "22px 4px 4px"
                    : useSingleColumnForm
                      ? "24px 6px 6px"
                      : "4px 2px 4px 28px",
                borderLeft: useSingleColumnForm ? "none" : `1px solid ${withThemeOpacity("text", 0.08)}`,
                borderTop: useSingleColumnForm ? `1px solid ${withThemeOpacity("text", 0.08)}` : "none",
              }}
            >
              <div
                style={{
                  width: 62,
                  height: 4,
                  borderRadius: "999px",
                  background: brandGradients.horizontal,
                  boxShadow: `0 0 14px ${withBrandOpacity("primary", 0.16)}`,
                }}
              />

              <form
                noValidate
                onSubmit={handleSubmit}
                style={{
                  position: "relative",
                  zIndex: 1,
                  display: "grid",
                  gap: 18,
                }}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: isPhone ? "1fr" : "repeat(2, minmax(0, 1fr))",
                    gap: 14,
                  }}
                >
                  <label style={{ display: "grid", gap: 8 }}>
                    <span
                      style={{
                        color: themeColors.textMuted,
                        ...typography.caption,
                        fontWeight: fontWeights.semibold,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                      }}
                    >
                      <LocalizedText text={contact.form.fields.firstName} />
                    </span>
                    <input
                      aria-invalid={displayedFieldErrors.firstName || undefined}
                      className="contact-form-input select-text"
                      name="firstName"
                      type="text"
                      required
                      value={formValues.firstName}
                      placeholder={contact.form.placeholders.firstName}
                      onChange={(event) => {
                        setFormField("firstName", event.target.value);
                      }}
                      style={{
                        minHeight: 54,
                        padding: "0 14px",
                        borderColor: displayedFieldErrors.firstName
                          ? withBrandOpacity("primary", 0.44)
                          : undefined,
                        boxShadow: displayedFieldErrors.firstName
                          ? `0 0 0 4px ${withBrandOpacity("primary", 0.12)}`
                          : undefined,
                        ...typography.body,
                      }}
                    />
                  </label>

                  <label style={{ display: "grid", gap: 8 }}>
                    <span
                      style={{
                        color: themeColors.textMuted,
                        ...typography.caption,
                        fontWeight: fontWeights.semibold,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                      }}
                    >
                      <LocalizedText text={contact.form.fields.lastName} />
                    </span>
                    <input
                      aria-invalid={displayedFieldErrors.lastName || undefined}
                      className="contact-form-input select-text"
                      name="lastName"
                      type="text"
                      value={formValues.lastName}
                      placeholder={contact.form.placeholders.lastName}
                      onChange={(event) => {
                        setFormField("lastName", event.target.value);
                      }}
                      style={{
                        minHeight: 54,
                        padding: "0 14px",
                        ...typography.body,
                      }}
                    />
                  </label>
                </div>

                <label style={{ display: "grid", gap: 8 }}>
                  <span
                    style={{
                      color: themeColors.textMuted,
                      ...typography.caption,
                      fontWeight: fontWeights.semibold,
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                    }}
                  >
                    <LocalizedText text={contact.form.fields.email} />
                  </span>
                    <input
                    aria-invalid={displayedFieldErrors.email || undefined}
                    className="contact-form-input select-text"
                    name="email"
                    type="email"
                    required
                    value={formValues.email}
                    placeholder={contact.form.placeholders.email}
                    onChange={(event) => {
                      setFormField("email", event.target.value);
                    }}
                    style={{
                      minHeight: 54,
                      padding: "0 14px",
                      borderColor: displayedFieldErrors.email
                        ? withBrandOpacity("primary", 0.44)
                        : undefined,
                      boxShadow: displayedFieldErrors.email
                        ? `0 0 0 4px ${withBrandOpacity("primary", 0.12)}`
                        : undefined,
                      ...typography.body,
                    }}
                  />
                </label>

                <label style={{ display: "grid", gap: 8 }}>
                  <span
                    style={{
                      color: themeColors.textMuted,
                      ...typography.caption,
                      fontWeight: fontWeights.semibold,
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                    }}
                  >
                    <LocalizedText text={contact.form.fields.message} />
                  </span>
                  <textarea
                    aria-invalid={displayedFieldErrors.message || undefined}
                    className="contact-form-textarea select-text"
                    name="message"
                    rows={4}
                    required
                    value={formValues.message}
                    placeholder={contact.form.placeholders.message}
                    onChange={(event) => {
                      setFormField("message", event.target.value);
                    }}
                    style={{
                      padding: "14px",
                      resize: "vertical",
                      minHeight: 142,
                      borderColor: displayedFieldErrors.message
                        ? withBrandOpacity("primary", 0.44)
                        : undefined,
                      boxShadow: displayedFieldErrors.message
                        ? `0 0 0 4px ${withBrandOpacity("primary", 0.12)}`
                        : undefined,
                      ...typography.body,
                    }}
                  />
                </label>

                <div
                  style={{
                    display: "flex",
                    flexDirection: isPhone ? "column" : "row",
                    alignItems: isPhone ? "stretch" : "center",
                    justifyContent: "space-between",
                    gap: 14,
                    paddingTop: 10,
                    marginTop: 2,
                  }}
                >
                  <p
                    className="contact-form-note"
                    style={{
                      margin: 0,
                      color: themeColors.textMuted,
                      ...typography.bodySm,
                      fontSize: 13,
                      lineHeight: 1.6,
                    }}
                  >
                    <LocalizedText text={contact.form.privacy} />
                  </p>

                  <button
                    className="contact-submit-button"
                    disabled={isSubmitting}
                    type="submit"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      minWidth: isPhone ? "100%" : 176,
                      minHeight: 52,
                      padding: "0 18px",
                      border: "none",
                      borderRadius: "14px",
                      background: brandGradients.horizontal,
                      color: "#ffffff",
                      cursor: isSubmitting ? "wait" : "pointer",
                      opacity: isSubmitting ? 0.74 : 1,
                      ...typography.button,
                      fontSize: 14,
                      fontWeight: fontWeights.bold,
                      letterSpacing: "0.02em",
                      boxShadow: `0 14px 24px ${withBrandOpacity("primary", 0.2)}`,
                    }}
                  >
                    <LocalizedText text={isSubmitting ? contact.form.sending : contact.form.send} />
                    <ChevronRight size={18} strokeWidth={2.2} />
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <div
          ref={faqRef}
          className={faqInView ? "contact-page-reveal is-visible" : "contact-page-reveal"}
          style={{
            ["--contact-reveal-delay" as string]: "420ms",
            maxWidth: 1320,
            margin: `${formToFaqGap}px auto ${faqToFooterGap}px`,
          }}
        >
          <h2
            style={{
              margin: 0,
              color: themeColors.text,
              ...typography.title,
              fontSize: isPhone ? 28 : isMobile ? 34 : 42,
              lineHeight: isPhone ? 1.18 : 1.08,
              fontWeight: fontWeights.extrabold,
            }}
          >
            <LocalizedText text={contact.faq.title} />
          </h2>

          <div
            className="contact-faq-shell"
            style={{
              marginTop: faqTitleToPanelGap,
              padding: useFaqAccordion ? (isPhone ? "16px" : "18px") : 0,
              borderRadius: "30px",
              border: useFaqAccordion ? `1px solid ${withThemeOpacity("text", 0.08)}` : "none",
              background: useFaqAccordion ? pagePanelBackground : "transparent",
              boxShadow: useFaqAccordion ? `0 20px 38px ${withThemeOpacity("shadow", 0.1)}` : "none",
            }}
          >
            {useFaqAccordion ? (
              <div
                style={{
                  position: "relative",
                  zIndex: 1,
                  display: "grid",
                  gap: 10,
                }}
              >
                {contact.faq.items.map((item, index) => {
                  const isActive = index === activeFaqIndex;

                  return (
                    <div key={item.question}>
                      <button
                        type="button"
                        className={`contact-faq-trigger${isActive ? " is-active" : ""}`}
                        onClick={() => {
                          setActiveFaqIndex((current) =>
                            current === index ? -1 : index,
                          );
                        }}
                        style={{
                          width: "100%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 12,
                          padding: "14px 14px 14px 16px",
                          borderRadius: "18px",
                          border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                          background: withThemeOpacity("surface", 0.56),
                          color: themeColors.text,
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                      >
                        <span
                          className="contact-faq-trigger-copy"
                          style={{
                            minWidth: 0,
                            display: "flex",
                            alignItems: "center",
                            gap: 14,
                            flex: 1,
                          }}
                        >
                          <span
                            className="contact-faq-dot"
                            style={{
                              background: isActive ? brandColors.primary : faqMutedAccent,
                            }}
                          />
                          <span
                            style={{
                              ...typography.bodyStrong,
                              fontSize: 15,
                              lineHeight: 1.45,
                              fontWeight: fontWeights.semibold,
                            }}
                          >
                            <LocalizedText text={item.question} />
                          </span>
                        </span>
                        <ChevronRight
                          className="contact-faq-chevron"
                          size={18}
                          strokeWidth={2.2}
                          style={{
                            transform: isActive ? "rotate(90deg)" : "rotate(0deg)",
                            color: isActive ? brandColors.primary : faqMutedAccent,
                          }}
                        />
                      </button>

                      {isActive ? (
                        <div
                          className="contact-faq-answer-panel"
                          style={{
                            marginTop: 10,
                            padding: "16px",
                            borderRadius: "20px",
                            border: `1px solid ${withBrandOpacity("primary", 0.16)}`,
                            background: answerPanelBackground,
                            color: themeColors.textMuted,
                            ...typography.body,
                            lineHeight: 1.7,
                          }}
                        >
                          <LocalizedText text={item.answer} />
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div
                className="contact-faq-desktop-layout"
                onMouseEnter={() => {
                  setIsFaqAutoPaused(true);
                }}
                onMouseLeave={() => {
                  setIsFaqAutoPaused(false);
                }}
                onFocusCapture={() => {
                  setIsFaqAutoPaused(true);
                }}
                onBlurCapture={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    setIsFaqAutoPaused(false);
                  }
                }}
                style={{
                  position: "relative",
                  zIndex: 1,
                  display: "grid",
                  width: "min(100%, 1120px)",
                  margin: "0 auto",
                  gridTemplateColumns: useCompactFaqDesktop
                    ? "minmax(0, 0.96fr) minmax(320px, 0.98fr)"
                    : "minmax(0, 560px) minmax(460px, 1fr)",
                  gap: useCompactFaqDesktop ? 6 : 0,
                  alignItems: "center",
                  minHeight: useCompactFaqDesktop ? 378 : 458,
                }}
              >
                <div
                  className={faqInView
                    ? "contact-page-reveal contact-faq-list-panel is-visible"
                    : "contact-page-reveal contact-faq-list-panel"}
                  style={{
                    ["--contact-reveal-delay" as string]: "500ms",
                    display: "grid",
                    gap: 8,
                    alignSelf: "center",
                    marginTop: useCompactFaqDesktop ? 0 : 8,
                    padding: useCompactFaqDesktop ? "14px" : "18px",
                    paddingRight: useCompactFaqDesktop ? 28 : 72,
                    borderRadius: useCompactFaqDesktop ? "26px" : "30px",
                    border: `1px solid ${withThemeOpacity("text", 0.1)}`,
                    background: faqListPanelBackground,
                    backdropFilter: "blur(22px)",
                    minHeight: useCompactFaqDesktop ? 288 : 350,
                    boxShadow: `0 20px 42px ${withThemeOpacity("shadow", 0.08)}`,
                  }}
                >
                  {contact.faq.items.map((item, index) => {
                    const isActive = index === activeFaqIndex;

                    return (
                      <button
                        key={item.question}
                        type="button"
                        className={`contact-faq-trigger${isActive ? " is-active" : ""}`}
                        onClick={() => {
                          setActiveFaqIndex(index);
                        }}
                        style={{
                          width: "100%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 16,
                          padding: isTablet ? "16px 16px" : "18px 18px",
                          borderRadius: "18px",
                          border: isActive
                            ? `1px solid ${withBrandOpacity("primary", 0.74)}`
                            : "1px solid transparent",
                          background: isActive
                            ? withThemeOpacity("surfaceStrong", isLightTheme ? 0.22 : 0.14)
                            : "transparent",
                          color: themeColors.text,
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                      >
                        <span
                          className="contact-faq-trigger-copy"
                          style={{
                            minWidth: 0,
                            display: "flex",
                            alignItems: "center",
                            gap: useCompactFaqDesktop ? 14 : 16,
                            flex: 1,
                          }}
                        >
                          <span
                            className="contact-faq-dot"
                            style={{
                              background: isActive ? brandColors.primary : faqMutedAccent,
                            }}
                          />
                          <span
                            style={{
                              ...typography.bodyStrong,
                              fontSize: useCompactFaqDesktop ? 15 : 16,
                              lineHeight: 1.45,
                              fontWeight: fontWeights.semibold,
                            }}
                          >
                            <LocalizedText text={item.question} />
                          </span>
                        </span>
                        <ChevronRight
                          className="contact-faq-chevron"
                          size={18}
                          strokeWidth={2.2}
                          style={{
                            color: isActive ? brandColors.primary : faqMutedAccent,
                          }}
                        />
                      </button>
                    );
                  })}
                </div>

                <div
                  className={faqInView
                    ? "contact-page-reveal contact-faq-answer-panel is-visible"
                    : "contact-page-reveal contact-faq-answer-panel"}
                  style={{
                    ["--contact-reveal-delay" as string]: "580ms",
                    alignSelf: "center",
                    minHeight: useCompactFaqDesktop ? 384 : 468,
                    marginLeft: useCompactFaqDesktop ? -4 : -16,
                    marginTop: 0,
                    padding: useCompactFaqDesktop ? "34px 24px" : "54px 42px",
                    borderRadius: useCompactFaqDesktop ? "26px" : "28px",
                    border: `1px solid ${withThemeOpacity("text", 0.12)}`,
                    background: faqDesktopAnswerBackground,
                    boxShadow: `0 28px 54px ${withThemeOpacity("shadow", 0.12)}`,
                    backdropFilter: "blur(24px)",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <div
                    key={activeFaqAnimationKey}
                    className="contact-faq-answer-copy"
                    style={{
                      position: "relative",
                      zIndex: 1,
                      display: "grid",
                      gap: 22,
                      width: "100%",
                      alignContent: "center",
                    }}
                  >
                    <div
                      style={{
                        color: themeColors.text,
                        ...typography.cardTitle,
                        fontSize: useCompactFaqDesktop ? 28 : 36,
                        lineHeight: useCompactFaqDesktop ? 1.16 : 1.12,
                        fontWeight: fontWeights.extrabold,
                        maxWidth: useCompactFaqDesktop ? "100%" : 460,
                      }}
                    >
                      <LocalizedText text={activeFaq.question} />
                    </div>

                    <p
                      style={{
                        margin: 0,
                        color: themeColors.textMuted,
                        ...typography.body,
                        fontSize: useCompactFaqDesktop ? 15 : 17,
                        lineHeight: useCompactFaqDesktop ? 1.78 : 1.72,
                        maxWidth: useCompactFaqDesktop ? "100%" : 440,
                      }}
                    >
                      <LocalizedText text={activeFaq.answer} />
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <div style={{ position: "relative", zIndex: 1 }}>
        <Footer />
      </div>
      <ScrollToTopButton />
    </main>
  );
}
