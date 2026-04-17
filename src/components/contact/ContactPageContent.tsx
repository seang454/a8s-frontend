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
import { useLocale } from "@/hooks/useLocale";
import { useTheme } from "@/hooks/useTheme";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import { brandColors, createGlassBorder, createGlassShadow, createGlassSurface, themeColors, withBrandOpacity, withThemeOpacity } from "@/styles/colors";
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
    <svg className="w-27 h-20.5 overflow-visible"
      aria-hidden="true"
      viewBox="0 0 150 112"
      style={{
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
    <svg className="w-29.5 h-23 overflow-visible"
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
    <svg className="w-24.5 h-20.5 overflow-visible"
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
        <div className="type-card-title text-[23px] leading-[1.16] text-content weight-extrabold">
          <LocalizedText text={title} />
        </div>

        <p className="mb-0 mt-3 max-w-80 text-[15px] leading-[1.58] text-muted type-body">
          <LocalizedText text={description} />
        </p>
      </div>

      <div
        className={`contact-info-card-detail relative z-1 mt-auto flex gap-2.5 border-t pt-4 text-sm text-soft type-body weight-semibold ${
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

export function ContactPageContent() {
  const { contact, messages } = useContactI18n();
  const { locale } = useLocale();
  const { theme } = useTheme();
  const viewportWidth = useViewportWidth();
  const isKhmer = locale === "KH";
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
      className="contact-page-shell relative min-h-screen overflow-x-clip text-content"
      style={{
        background: `linear-gradient(180deg, ${themeColors.background} 0%, ${withBrandOpacity("secondary", 0.028)} 16%, ${themeColors.background} 44%, ${withBrandOpacity("primary", 0.026)} 100%)`,
      }}
    >
      <ContactPageStyles />
      <CursorGlow />
      <Particles />
      <Navbar />

      <div
        className="contact-page-grid pointer-events-none absolute inset-0 opacity-7"
        aria-hidden="true"
        style={{
          backgroundImage: `linear-gradient(${withBrandOpacity("primary", 0.04)} 1px, transparent 1px), linear-gradient(90deg, ${withBrandOpacity("primary", 0.04)} 1px, transparent 1px)`,
          backgroundSize: isPhone
            ? "28px 28px"
            : isMobile
              ? "38px 38px"
              : isTablet
                ? "48px 48px"
                : "60px 60px",
        }}
      />
      <div
        className="contact-page-orb contact-page-orb-primary pointer-events-none absolute rounded-full blur-[18px]"
        aria-hidden="true"
        style={{
          top: -160,
          left: isMobile ? -80 : -40,
          width: isPhone ? 220 : isMobile ? 280 : isTablet ? 420 : 540,
          height: isPhone ? 220 : isMobile ? 280 : isTablet ? 420 : 540,
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.24)} 0%, transparent 66%)`,
        }}
      />
      <div
        className="contact-page-orb contact-page-orb-secondary pointer-events-none absolute rounded-full blur-[16px] bottom-45"
        aria-hidden="true"
        style={{
          right: isPhone ? -80 : isMobile ? -60 : -20,
          width: isPhone ? 180 : isMobile ? 220 : isTablet ? 300 : 380,
          height: isPhone ? 180 : isMobile ? 220 : isTablet ? 300 : 380,
          background: `radial-gradient(circle, ${withBrandOpacity("secondary", 0.2)} 0%, transparent 70%)`,
        }}
      />

      <section
        className="contact-page-stage relative z-1 w-full"
        style={{
          padding: stagePadding,
        }}
      >
        <div
          className="relative mx-auto"
          style={{
            maxWidth: heroSectionMaxWidth,
          }}
        >
          <div
            aria-hidden="true"
            className="contact-hero-stars pointer-events-none absolute"
            style={{
              inset: isPhone ? "10px 8px auto" : "18px 26px auto 12px",
              height: isPhone ? 330 : isMobile ? 380 : 450,
            }}
          />

          <div
            ref={heroIntroRef}
            className={`${heroIntroInView ? "contact-page-reveal is-visible" : "contact-page-reveal"} relative z-1 ${
              useSingleColumnForm ? "mx-auto text-center" : "text-left"
            }`}
            style={{
              ["--contact-reveal-delay" as string]: "40ms",
              maxWidth: useSingleColumnForm ? "100%" : 760,
            }}
          >
            <h1
              className="contact-hero-title m-0 max-w-190 text-content weight-black"
              style={{
                minHeight: isKhmer
                  ? isPhone ? 214 : isMobile ? 256 : useSingleColumnForm ? 290 : isTablet ? 316 : 350
                  : isPhone ? 160 : isMobile ? 196 : useSingleColumnForm ? 220 : isTablet ? 242 : 270,
                fontFamily: "var(--font-body), Arial, Helvetica, sans-serif",
                fontSize: isPhone ? 42 : isMobile ? 56 : isTablet ? 66 : 76,
                lineHeight: isKhmer
                  ? isPhone ? 1.3 : isMobile ? 1.26 : 1.22
                  : isPhone ? 1.12 : isMobile ? 1.08 : 1.06,
                letterSpacing: isKhmer
                  ? isPhone ? "-0.015em" : "-0.02em"
                  : isPhone ? "-0.05em" : "-0.055em",
                ["--contact-title-line-height" as string]: isKhmer
                  ? isPhone ? 1.24 : isMobile ? 1.22 : 1.2
                  : 1.02,
                ["--contact-title-line-gap" as string]: isKhmer
                  ? isPhone ? ".18em" : ".16em"
                  : ".06em",
                ["--contact-title-line-padding" as string]: isKhmer
                  ? isPhone ? ".04em 0 .08em" : ".03em 0 .07em"
                  : "0",
              }}
            >
              <span className="contact-hero-title-line block">
                <LocalizedText text={contact.hero.titleLineOne} />
              </span>
              <span className="contact-hero-title-line block">
                <LocalizedText text={contact.hero.titleLineTwo} />
              </span>
              <span
                className="contact-hero-title-line contact-hero-title-accent block bg-brand-gradient"
                style={{
                  color: heroAccentColor,
                }}
              >
                <LocalizedText text={contact.hero.titleAccent} />
              </span>
            </h1>

            <p
              className="max-w-155 text-muted type-body-lg"
              style={{
                margin: useSingleColumnForm ? "18px auto 0" : "18px 0 0",
                fontSize: isPhone ? 15 : 16,
                lineHeight: 1.62,
              }}
            >
              <LocalizedText text={contact.hero.description} />
            </p>
          </div>

          <div
            ref={heroCardsRef}
            className="relative z-1 grid"
            style={{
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
          className={
            formInView
              ? "contact-page-reveal contact-form-shell is-visible mx-auto max-w-330"
              : "contact-page-reveal contact-form-shell mx-auto max-w-330"
          }
          style={{
            ["--contact-reveal-delay" as string]: "320ms",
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
            className="grid items-stretch"
            style={{
              gridTemplateColumns: useSingleColumnForm ? "1fr" : "minmax(300px, 0.82fr) minmax(0, 1.18fr)",
              gap: isPhone ? 18 : isMobile ? 22 : 30,
            }}
          >
            <div
              className={
                formInView
                  ? `contact-page-reveal contact-form-side-panel is-visible relative z-1 grid content-start gap-4.5 ${useSingleColumnForm ? "justify-items-center" : "justify-items-start"}`
                  : `contact-page-reveal contact-form-side-panel relative z-1 grid content-start gap-4.5 ${useSingleColumnForm ? "justify-items-center" : "justify-items-start"}`
              }
              style={{
                ["--contact-reveal-delay" as string]: "400ms",
                gridTemplateRows: "auto auto auto 1fr",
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
                className={`m-0 text-content type-title weight-extrabold ${
                  useSingleColumnForm ? "text-center" : "text-left"
                }`}
                style={{
                  fontSize: isPhone ? 26 : isMobile ? 30 : 34,
                  lineHeight: isPhone ? 1.14 : 1.08,
                }}
              >
                <LocalizedText text={contact.form.title} />
              </h2>

              <p
                className={`m-0 max-w-85 text-muted type-body ${
                  useSingleColumnForm ? "text-center" : "text-left"
                }`}
                style={{
                  fontSize: isPhone ? 14 : 15,
                  lineHeight: 1.68,
                }}
              >
                <LocalizedText text={contact.form.description} />
              </p>

              <div className="mt-1 grid w-full gap-2">
                {formMetaItems.map(({ key, title, value, Icon }, index) => (
                  <div
                    key={key}
                    className="contact-form-meta-chip grid grid-cols-[42px_minmax(0,1fr)] items-center gap-3 rounded-4.5 border border-transparent bg-transparent p-3"
                    style={{
                      borderBottom:
                        index === formMetaItems.length - 1
                          ? "1px solid transparent"
                          : `1px solid ${withThemeOpacity("text", 0.08)}`,
                    }}
                  >
                    <span
                      className="contact-form-meta-chip-icon grid h-10.5 w-10.5 place-items-center rounded-3.5"
                      style={{
                        background: `linear-gradient(145deg, ${withBrandOpacity("primary", 0.12)} 0%, ${withBrandOpacity("secondary", 0.06)} 100%)`,
                        color: heroAccentColor,
                        boxShadow: `inset 0 1px 0 ${withThemeOpacity("text", 0.04)}`,
                      }}
                    >
                      <Icon size={19} strokeWidth={2.1} />
                    </span>

                    <span className="grid min-w-0 gap-0.75">
                      <span className="text-muted type-caption weight-semibold tracking-[0.08em] uppercase">
                        <LocalizedText text={title} />
                      </span>
                      <span className="text-sm leading-[1.45] text-content type-body-strong [overflow-wrap:anywhere]">
                        <LocalizedText text={value} />
                      </span>
                    </span>
                  </div>
                ))}
              </div>

              <div className="self-end"
                style={{
                  justifySelf: useSingleColumnForm ? "center" : "start",
                  marginTop: useSingleColumnForm ? 12 : 22,
                }}
              >
                <ContactMascotMark
                  autoMessageKey={mascotMessage ? `contact-form-message-${mascotMessageKey}` : undefined}
                  autoShowMessage={Boolean(mascotMessage)}
                  greetingText={mascotMessage ?? contact.form.validation.idle}
                />
              </div>
            </div>

            <div
              className={
                formInView
                  ? "contact-page-reveal contact-form-main-panel is-visible relative z-1 grid content-start gap-4.5"
                  : "contact-page-reveal contact-form-main-panel relative z-1 grid content-start gap-4.5"
              }
              style={{
                ["--contact-reveal-delay" as string]: "480ms",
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
                className="h-1 w-15.5 rounded-full bg-brand-gradient"
                style={{
                  boxShadow: `0 0 14px ${withBrandOpacity("primary", 0.16)}`,
                }}
              />

              <form
                noValidate
                onSubmit={handleSubmit}
                className="relative z-1 grid gap-4.5"
              >
                <div className="grid grid-cols-1 gap-3.5 min-[480px]:grid-cols-2">
                  <label className="grid gap-2">
                    <span className="text-muted type-caption weight-semibold tracking-[0.08em] uppercase">
                      <LocalizedText text={contact.form.fields.firstName} />
                    </span>
                    <input
                      aria-invalid={displayedFieldErrors.firstName || undefined}
                      className="contact-form-input min-h-13.5 px-3.5 select-text type-body"
                      name="firstName"
                      type="text"
                      required
                      value={formValues.firstName}
                      placeholder={contact.form.placeholders.firstName}
                      onChange={(event) => {
                        setFormField("firstName", event.target.value);
                      }}
                      style={{
                        borderColor: displayedFieldErrors.firstName
                          ? withBrandOpacity("primary", 0.44)
                          : undefined,
                        boxShadow: displayedFieldErrors.firstName
                          ? `0 0 0 4px ${withBrandOpacity("primary", 0.12)}`
                          : undefined,
                      }}
                    />
                  </label>

                  <label className="grid gap-2">
                    <span className="text-muted type-caption weight-semibold tracking-[0.08em] uppercase">
                      <LocalizedText text={contact.form.fields.lastName} />
                    </span>
                    <input
                      aria-invalid={displayedFieldErrors.lastName || undefined}
                      className="contact-form-input min-h-13.5 px-3.5 select-text type-body"
                      name="lastName"
                      type="text"
                      value={formValues.lastName}
                      placeholder={contact.form.placeholders.lastName}
                      onChange={(event) => {
                        setFormField("lastName", event.target.value);
                      }}
                    />
                  </label>
                </div>

                <label className="grid gap-2">
                  <span className="text-muted type-caption weight-semibold tracking-[0.08em] uppercase">
                    <LocalizedText text={contact.form.fields.email} />
                  </span>
                  <input
                    aria-invalid={displayedFieldErrors.email || undefined}
                    className="contact-form-input min-h-13.5 px-3.5 select-text type-body"
                    name="email"
                    type="email"
                    required
                    value={formValues.email}
                    placeholder={contact.form.placeholders.email}
                    onChange={(event) => {
                      setFormField("email", event.target.value);
                    }}
                    style={{
                      borderColor: displayedFieldErrors.email
                        ? withBrandOpacity("primary", 0.44)
                        : undefined,
                      boxShadow: displayedFieldErrors.email
                        ? `0 0 0 4px ${withBrandOpacity("primary", 0.12)}`
                        : undefined,
                    }}
                  />
                </label>

                <label className="grid gap-2">
                  <span className="text-muted type-caption weight-semibold tracking-[0.08em] uppercase">
                    <LocalizedText text={contact.form.fields.message} />
                  </span>
                  <textarea
                    aria-invalid={displayedFieldErrors.message || undefined}
                    className="contact-form-textarea min-h-35.5 resize-y p-3.5 select-text type-body"
                    name="message"
                    rows={4}
                    required
                    value={formValues.message}
                    placeholder={contact.form.placeholders.message}
                    onChange={(event) => {
                      setFormField("message", event.target.value);
                    }}
                    style={{
                      borderColor: displayedFieldErrors.message
                        ? withBrandOpacity("primary", 0.44)
                        : undefined,
                      boxShadow: displayedFieldErrors.message
                        ? `0 0 0 4px ${withBrandOpacity("primary", 0.12)}`
                        : undefined,
                    }}
                  />
                </label>

                <div className="mt-0.5 flex flex-col gap-3.5 pt-2.5 min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between">
                  <p className="contact-form-note m-0 text-[13px] leading-[1.6] text-muted type-body-sm">
                    <LocalizedText text={contact.form.privacy} />
                  </p>

                  <button
                    className="contact-submit-button inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-3.5 border-0 px-4.5 text-sm tracking-[0.02em] text-white type-button weight-bold min-[480px]:w-auto min-[480px]:min-w-44 bg-brand-gradient"
                    disabled={isSubmitting}
                    type="submit"
                    style={{
                      cursor: isSubmitting ? "wait" : "pointer",
                      opacity: isSubmitting ? 0.74 : 1,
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
          className={faqInView ? "contact-page-reveal is-visible mx-auto max-w-330" : "contact-page-reveal mx-auto max-w-330"}
          style={{
            ["--contact-reveal-delay" as string]: "420ms",
            margin: `${formToFaqGap}px auto ${faqToFooterGap}px`,
          }}
        >
          <h2
            className="m-0 text-content type-title weight-extrabold"
            style={{
              fontSize: isPhone ? 28 : isMobile ? 34 : 42,
              lineHeight: isPhone ? 1.18 : 1.08,
            }}
          >
            <LocalizedText text={contact.faq.title} />
          </h2>

          <div
            className="contact-faq-shell rounded-7.5"
            style={{
              marginTop: faqTitleToPanelGap,
              padding: useFaqAccordion ? (isPhone ? "16px" : "18px") : 0,
              border: useFaqAccordion ? `1px solid ${withThemeOpacity("text", 0.08)}` : "none",
              background: useFaqAccordion ? pagePanelBackground : "transparent",
              boxShadow: useFaqAccordion ? `0 20px 38px ${withThemeOpacity("shadow", 0.1)}` : "none",
            }}
          >
            {useFaqAccordion ? (
              <div className="relative z-1 grid gap-2.5">
                {contact.faq.items.map((item, index) => {
                  const isActive = index === activeFaqIndex;

                  return (
                    <div key={item.question}>
                      <button
                        type="button"
                        className={`contact-faq-trigger flex w-full cursor-pointer items-center justify-between gap-3 rounded-4.5 px-4 py-3.5 text-left text-content${isActive ? " is-active" : ""}`}
                        onClick={() => {
                          setActiveFaqIndex((current) => (current === index ? -1 : index));
                        }}
                        style={{
                          border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                          background: withThemeOpacity("surface", 0.56),
                        }}
                      >
                        <span className="contact-faq-trigger-copy flex min-w-0 flex-1 items-center gap-3.5">
                          <span
                            className="contact-faq-dot"
                            style={{
                              background: isActive ? brandColors.primary : faqMutedAccent,
                            }}
                          />
                          <span className="text-[15px] leading-[1.45] type-body-strong weight-semibold">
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
                          className="contact-faq-answer-panel mt-2.5 rounded-5 p-4 text-muted type-body leading-[1.7]"
                          style={{
                            border: `1px solid ${withBrandOpacity("primary", 0.16)}`,
                            background: answerPanelBackground,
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
                className="contact-faq-desktop-layout relative z-1 mx-auto grid w-[min(100%,1120px)] items-center"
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
                  gridTemplateColumns: useCompactFaqDesktop
                    ? "minmax(0, 0.96fr) minmax(320px, 0.98fr)"
                    : "minmax(0, 560px) minmax(460px, 1fr)",
                  gap: useCompactFaqDesktop ? 6 : 0,
                  minHeight: useCompactFaqDesktop ? 378 : 458,
                }}
              >
                <div
                  className={`${faqInView
                      ? "contact-page-reveal contact-faq-list-panel is-visible grid self-center backdrop-blur-[22px]"
                      : "contact-page-reveal contact-faq-list-panel grid self-center backdrop-blur-[22px]"} gap-2`}
                  style={{
                    ["--contact-reveal-delay" as string]: "500ms",
                    marginTop: useCompactFaqDesktop ? 0 : 8,
                    padding: useCompactFaqDesktop ? "14px" : "18px",
                    paddingRight: useCompactFaqDesktop ? 28 : 72,
                    borderRadius: useCompactFaqDesktop ? "26px" : "30px",
                    border: `1px solid ${withThemeOpacity("text", 0.1)}`,
                    background: faqListPanelBackground,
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
                        className={`contact-faq-trigger flex w-full cursor-pointer items-center justify-between rounded-4.5 text-left text-content${isActive ? " is-active" : ""}`}
                        onClick={() => {
                          setActiveFaqIndex(index);
                        }}
                        style={{
                          gap: 16,
                          padding: isTablet ? "16px 16px" : "18px 18px",
                          border: isActive
                            ? `1px solid ${withBrandOpacity("primary", 0.74)}`
                            : "1px solid transparent",
                          background: isActive
                            ? withThemeOpacity("surfaceStrong", isLightTheme ? 0.22 : 0.14)
                            : "transparent",
                        }}
                      >
                        <span
                          className="contact-faq-trigger-copy flex min-w-0 flex-1 items-center"
                          style={{
                            gap: useCompactFaqDesktop ? 14 : 16,
                          }}
                        >
                          <span
                            className="contact-faq-dot"
                            style={{
                              background: isActive ? brandColors.primary : faqMutedAccent,
                            }}
                          />
                          <span
                            className="leading-[1.45] type-body-strong weight-semibold"
                            style={{
                              fontSize: useCompactFaqDesktop ? 15 : 16,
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
                  className={`${faqInView
                      ? "contact-page-reveal contact-faq-answer-panel is-visible flex items-center self-center backdrop-blur-[24px]"
                      : "contact-page-reveal contact-faq-answer-panel flex items-center self-center backdrop-blur-[24px]"} mt-0`}
                  style={{
                    ["--contact-reveal-delay" as string]: "580ms",
                    minHeight: useCompactFaqDesktop ? 384 : 468,
                    marginLeft: useCompactFaqDesktop ? -4 : -16,
                    padding: useCompactFaqDesktop ? "34px 24px" : "54px 42px",
                    borderRadius: useCompactFaqDesktop ? "26px" : "28px",
                    border: `1px solid ${withThemeOpacity("text", 0.12)}`,
                    background: faqDesktopAnswerBackground,
                    boxShadow: `0 28px 54px ${withThemeOpacity("shadow", 0.12)}`,
                  }}
                >
                  <div
                    key={activeFaqAnimationKey}
                    className="contact-faq-answer-copy relative z-1 grid w-full content-center gap-5.5"
                  >
                    <div
                      className="text-content type-card-title weight-extrabold"
                      style={{
                        fontSize: useCompactFaqDesktop ? 28 : 36,
                        lineHeight: useCompactFaqDesktop ? 1.16 : 1.12,
                        maxWidth: useCompactFaqDesktop ? "100%" : 460,
                      }}
                    >
                      <LocalizedText text={activeFaq.question} />
                    </div>

                    <p
                      className="m-0 text-muted type-body"
                      style={{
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

      <div className="relative z-1">
        <Footer />
      </div>
      <ScrollToTopButton />
    </main>
  );
}
