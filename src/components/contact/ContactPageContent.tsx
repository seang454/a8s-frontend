"use client";

import dynamic from "next/dynamic";
import { Mail, MapPin, Phone } from "lucide-react";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { AppStatusToast } from "@/components/feedback/AppStatusToast";
import { CONTACT_EMAIL, CONTACT_PHONE_DISPLAY } from "@/data/contactDetails";
import { useContactI18n } from "@/hooks/useContactI18n";
import { useInView } from "@/hooks/useInView";
import { useTheme } from "@/hooks/useTheme";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import {
  brandColors,
  createGlassSurface,
  themeColors,
  withBrandOpacity,
} from "@/styles/colors";
import { ContactFaqSection } from "./ContactFaqSection";
import { ContactFormSection } from "./ContactFormSection";
import { ContactHeroSection } from "./ContactHeroSection";
import { ContactPageBackground } from "./ContactPageBackground";
import { ContactPageStyles } from "./ContactPageStyles";
import {
  ContactMessageIllustration,
  ContactPhoneIllustration,
  ContactPinIllustration,
} from "./ContactVisuals";
import type {
  ContactFieldErrors,
  ContactFormFieldKey,
  ContactFormValues,
} from "./contactPageTypes";

const CursorGlow = dynamic(
  () => import("../home/CursorGlow").then((mod) => mod.CursorGlow),
  { ssr: false },
);
const Particles = dynamic(
  () => import("../home/Particles").then((mod) => mod.Particles),
  { ssr: false },
);

const REQUIRED_CONTACT_FORM_FIELDS: readonly ContactFormFieldKey[] = [
  "firstName",
  "email",
  "message",
];
const EMPTY_CONTACT_FORM_ERRORS: ContactFieldErrors = {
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

export function ContactPageContent() {
  const { contact, messages } = useContactI18n();
  const { theme } = useTheme();
  const viewportWidth = useViewportWidth();
  const [activeFaqIndex, setActiveFaqIndex] = useState(0);
  const [isFaqAutoPaused, setIsFaqAutoPaused] = useState(false);
  const [formValues, setFormValues] = useState<ContactFormValues>({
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
  const feedbackToastIdRef = useRef<string | number | null>(null);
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

  const getContactFormValidationState = useCallback(
    (values: ContactFormValues) => {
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
        } satisfies ContactFieldErrors,
        firstInvalidField:
          missingFields[0] ?? (hasInvalidEmail ? "email" : null),
      };
    },
    [contact.form.fields, contact.form.validation],
  );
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

      if (feedbackToastIdRef.current !== null) {
        toast.dismiss(feedbackToastIdRef.current);
        feedbackToastIdRef.current = null;
      }
    };
  }, []);

  const showSubmitToast = useCallback((tone: "success" | "error") => {
    if (feedbackToastIdRef.current !== null) {
      toast.dismiss(feedbackToastIdRef.current);
      feedbackToastIdRef.current = null;
    }

    feedbackToastIdRef.current = toast.custom(
      (toastId) => (
        <AppStatusToast
          tone={tone}
          title={tone === "success" ? "Success" : "Failed"}
          onDismiss={() => {
            toast.dismiss(toastId);
            feedbackToastIdRef.current = null;
          }}
        />
      ),
      {
        duration: tone === "success" ? 2600 : 3400,
      },
    );
  }, []);

  const setFormField = (field: ContactFormFieldKey, value: string) => {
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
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
      const payload = (await response.json().catch(() => null)) as {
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
      setMascotMessage(null);
      showSubmitToast("success");
    } catch (error) {
      setMascotMessage(null);
      showSubmitToast("error");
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

      <ContactPageBackground
        isPhone={isPhone}
        isMobile={isMobile}
        isTablet={isTablet}
      />

      <section
        className="contact-page-stage relative z-1 w-full"
        style={{
          padding: stagePadding,
        }}
      >
        <ContactHeroSection
          hero={contact.hero}
          infoCards={infoCards}
          heroIntroRef={heroIntroRef}
          heroCardsRef={heroCardsRef}
          heroIntroInView={heroIntroInView}
          heroCardsInView={heroCardsInView}
          heroSectionMaxWidth={heroSectionMaxWidth}
          heroCardsColumns={heroCardsColumns}
          contactInfoCardMinHeight={contactInfoCardMinHeight}
          heroAccentColor={heroAccentColor}
          heroToCardsGap={heroToCardsGap}
          isPhone={isPhone}
          isMobile={isMobile}
          isTablet={isTablet}
        />

        <ContactFormSection
          formRef={formRef}
          form={contact.form}
          formValues={formValues}
          formMetaItems={formMetaItems}
          fieldErrors={displayedFieldErrors}
          formInView={formInView}
          isSubmitting={isSubmitting}
          mascotMessage={mascotMessage}
          mascotMessageKey={mascotMessageKey}
          formShellBackground={formShellBackground}
          heroAccentColor={heroAccentColor}
          cardsToFormGap={cardsToFormGap}
          isPhone={isPhone}
          isMobile={isMobile}
          useSingleColumnForm={useSingleColumnForm}
          onSubmit={handleSubmit}
          onFieldChange={setFormField}
        />

        <ContactFaqSection
          faqRef={faqRef}
          faq={contact.faq}
          faqInView={faqInView}
          activeFaqIndex={activeFaqIndex}
          setActiveFaqIndex={setActiveFaqIndex}
          setIsFaqAutoPaused={setIsFaqAutoPaused}
          formToFaqGap={formToFaqGap}
          faqToFooterGap={faqToFooterGap}
          faqTitleToPanelGap={faqTitleToPanelGap}
          pagePanelBackground={pagePanelBackground}
          answerPanelBackground={answerPanelBackground}
          faqListPanelBackground={faqListPanelBackground}
          faqDesktopAnswerBackground={faqDesktopAnswerBackground}
          faqMutedAccent={faqMutedAccent}
          isPhone={isPhone}
          isMobile={isMobile}
          useFaqAccordion={useFaqAccordion}
          useCompactFaqDesktop={useCompactFaqDesktop}
          isLightTheme={isLightTheme}
        />
      </section>
    </main>
  );
}
