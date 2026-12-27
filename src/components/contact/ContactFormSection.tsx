import { ChevronRight } from "lucide-react";
import type { FormEvent, RefObject } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { FormGridBackdrop } from "@/components/ui/form-grid-backdrop";
import { borderRadius } from "@/styles/border";
import { withBrandOpacity, withThemeOpacity } from "@/styles/colors";
import {
  getSectionSubtitleTypography,
  getSectionTitleTypography,
} from "@/styles/typography";
import type { ContactPageFormCopy } from "@/types/contact";
import { ContactMascotMark } from "./ContactVisuals";
import type {
  ContactFieldErrors,
  ContactFormFieldKey,
  ContactFormMetaItem,
  ContactFormValues,
} from "./contactPageTypes";

export function ContactFormSection({
  formRef,
  form,
  formValues,
  formMetaItems,
  fieldErrors,
  formInView,
  isSubmitting,
  mascotMessage,
  mascotMessageKey,
  formShellBackground,
  heroAccentColor,
  cardsToFormGap,
  isPhone,
  isMobile,
  useSingleColumnForm,
  onSubmit,
  onFieldChange,
}: {
  formRef: RefObject<HTMLDivElement | null>;
  form: ContactPageFormCopy;
  formValues: ContactFormValues;
  formMetaItems: readonly ContactFormMetaItem[];
  fieldErrors: ContactFieldErrors;
  formInView: boolean;
  isSubmitting: boolean;
  mascotMessage: string | null;
  mascotMessageKey: number;
  formShellBackground: string;
  heroAccentColor: string;
  cardsToFormGap: number;
  isPhone: boolean;
  isMobile: boolean;
  useSingleColumnForm: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onFieldChange: (field: ContactFormFieldKey, value: string) => void;
}) {
  return (
    <div
      ref={formRef}
      className={
        formInView
          ? "relative overflow-hidden contact-page-reveal contact-form-shell is-visible mx-auto max-w-330"
          : "relative overflow-hidden contact-page-reveal contact-form-shell mx-auto max-w-330"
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
        borderRadius: borderRadius.xxl,
        border: `1px solid ${withThemeOpacity("text", 0.08)}`,
        background: formShellBackground,
        boxShadow: `0 20px 38px ${withThemeOpacity("shadow", 0.09)}`,
      }}
    >
      <FormGridBackdrop className="bg-[var(--glass-panel-bg)]" />
      <div
        className="relative z-10 grid items-stretch"
        style={{
          gridTemplateColumns: useSingleColumnForm
            ? "1fr"
            : "minmax(300px, 0.82fr) minmax(0, 1.18fr)",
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
              ...getSectionTitleTypography(
                isPhone ? 479 : isMobile ? 767 : 1024,
                "compact",
              ),
            }}
          >
            <LocalizedText text={form.title} />
          </h2>

          <p
            className={`m-0 max-w-85 text-muted type-subtitle ${
              useSingleColumnForm ? "text-center" : "text-left"
            }`}
            style={{
              ...getSectionSubtitleTypography(
                isPhone ? 479 : isMobile ? 767 : 1024,
                "compact",
              ),
            }}
          >
            <LocalizedText text={form.description} />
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
                  className="contact-form-meta-chip-icon grid h-10.5 w-10.5 place-items-center"
                  style={{
                    borderRadius: borderRadius.xl,
                    border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                    background: `linear-gradient(145deg, ${withBrandOpacity("primary", 0.12)} 0%, ${withBrandOpacity("secondary", 0.06)} 100%)`,
                    color: heroAccentColor,
                    boxShadow: `inset 0 1px 0 ${withThemeOpacity("text", 0.04)}, 0 8px 18px ${withThemeOpacity("shadow", 0.05)}`,
                  }}
                >
                  <Icon size={19} strokeWidth={2.1} />
                </span>

                <span className="grid min-w-0 gap-0.75">
                  <span className="text-muted type-caption weight-semibold tracking-[0.08em] uppercase">
                    <LocalizedText text={title} />
                  </span>
                  <span className="text-base leading-[1.45] text-content type-body-strong wrap-anywhere">
                    <LocalizedText text={value} />
                  </span>
                </span>
              </div>
            ))}
          </div>

          <div
            className="self-end"
            style={{
              justifySelf: useSingleColumnForm ? "center" : "start",
              marginTop: useSingleColumnForm ? 12 : 22,
            }}
          >
            <ContactMascotMark
              autoMessageKey={
                mascotMessage
                  ? `contact-form-message-${mascotMessageKey}`
                  : undefined
              }
              autoShowMessage={Boolean(mascotMessage)}
              greetingText={mascotMessage ?? form.validation.idle}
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
            borderLeft: useSingleColumnForm
              ? "none"
              : `1px solid ${withThemeOpacity("text", 0.08)}`,
            borderTop: useSingleColumnForm
              ? `1px solid ${withThemeOpacity("text", 0.08)}`
              : "none",
          }}
        >
          <div
            className="h-1 w-15.5 rounded-full bg-brand-gradient"
            style={{
              boxShadow: `0 0 14px ${withBrandOpacity("primary", 0.16)}`,
            }}
          />

          <form noValidate onSubmit={onSubmit} className="relative z-1 grid gap-4.5">
            <div className="grid grid-cols-1 gap-3.5 min-[480px]:grid-cols-2">
              <label className="grid gap-2">
                <span className="text-muted type-caption weight-semibold tracking-[0.08em] uppercase">
                  <LocalizedText text={form.fields.firstName} />
                </span>
                <input
                  aria-invalid={fieldErrors.firstName || undefined}
                  className="contact-form-input min-h-13.5 px-3.5 select-text type-body"
                  name="firstName"
                  type="text"
                  required
                  value={formValues.firstName}
                  placeholder={form.placeholders.firstName}
                  onChange={(event) => {
                    onFieldChange("firstName", event.target.value);
                  }}
                  style={{
                    borderColor: fieldErrors.firstName
                      ? withBrandOpacity("primary", 0.44)
                      : undefined,
                    boxShadow: fieldErrors.firstName
                      ? `0 0 0 4px ${withBrandOpacity("primary", 0.12)}`
                      : undefined,
                  }}
                />
              </label>

              <label className="grid gap-2">
                <span className="text-muted type-caption weight-semibold tracking-[0.08em] uppercase">
                  <LocalizedText text={form.fields.lastName} />
                </span>
                <input
                  aria-invalid={fieldErrors.lastName || undefined}
                  className="contact-form-input min-h-13.5 px-3.5 select-text type-body"
                  name="lastName"
                  type="text"
                  value={formValues.lastName}
                  placeholder={form.placeholders.lastName}
                  onChange={(event) => {
                    onFieldChange("lastName", event.target.value);
                  }}
                />
              </label>
            </div>

            <label className="grid gap-2">
              <span className="text-muted type-caption weight-semibold tracking-[0.08em] uppercase">
                <LocalizedText text={form.fields.email} />
              </span>
              <input
                aria-invalid={fieldErrors.email || undefined}
                className="contact-form-input min-h-13.5 px-3.5 select-text type-body"
                name="email"
                type="email"
                required
                value={formValues.email}
                placeholder={form.placeholders.email}
                onChange={(event) => {
                  onFieldChange("email", event.target.value);
                }}
                style={{
                  borderColor: fieldErrors.email
                    ? withBrandOpacity("primary", 0.44)
                    : undefined,
                  boxShadow: fieldErrors.email
                    ? `0 0 0 4px ${withBrandOpacity("primary", 0.12)}`
                    : undefined,
                }}
              />
            </label>

            <label className="grid gap-2">
              <span className="text-muted type-caption weight-semibold tracking-[0.08em] uppercase">
                <LocalizedText text={form.fields.message} />
              </span>
              <textarea
                aria-invalid={fieldErrors.message || undefined}
                className="contact-form-textarea min-h-35.5 resize-y p-3.5 select-text type-body"
                name="message"
                rows={4}
                required
                value={formValues.message}
                placeholder={form.placeholders.message}
                onChange={(event) => {
                  onFieldChange("message", event.target.value);
                }}
                style={{
                  borderColor: fieldErrors.message
                    ? withBrandOpacity("primary", 0.44)
                    : undefined,
                  boxShadow: fieldErrors.message
                    ? `0 0 0 4px ${withBrandOpacity("primary", 0.12)}`
                    : undefined,
                }}
              />
            </label>

            <div className="mt-0.5 flex flex-col gap-3.5 pt-2.5 min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between">
              <p className="contact-form-note m-0 text-base leading-[1.6] text-muted type-body-sm">
                <LocalizedText text={form.privacy} />
              </p>

              <button
                className="contact-submit-button inline-flex min-h-13 w-full items-center justify-center px-4.5 text-base tracking-[0.02em] text-white type-button weight-bold min-[480px]:w-auto min-[480px]:min-w-44 bg-brand-gradient"
                disabled={isSubmitting}
                type="submit"
                style={{
                  cursor: isSubmitting ? "wait" : "pointer",
                  opacity: isSubmitting ? 0.74 : 1,
                  borderRadius: 9999,
                  boxShadow: `0 14px 24px ${withBrandOpacity("primary", 0.2)}`,
                }}
              >
                <LocalizedText text={isSubmitting ? form.sending : form.send} />
                <ChevronRight size={18} strokeWidth={2.2} />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
