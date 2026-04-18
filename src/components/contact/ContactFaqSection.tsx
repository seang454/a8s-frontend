import { ChevronRight } from "lucide-react";
import type {
  CSSProperties,
  Dispatch,
  RefObject,
  SetStateAction,
} from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { borderRadius } from "@/styles/border";
import {
  brandColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import {
  getResponsiveCardTitleTypography,
  getSectionTitleTypography,
} from "@/styles/typography";
import type { ContactPageFaqCopy } from "@/types/contact";

const twoLineQuestionStyle: CSSProperties = {
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 2,
  overflow: "hidden",
  width: "100%",
  maxWidth: "100%",
};

export function ContactFaqSection({
  faqRef,
  faq,
  faqInView,
  activeFaqIndex,
  setActiveFaqIndex,
  setIsFaqAutoPaused,
  formToFaqGap,
  faqToFooterGap,
  faqTitleToPanelGap,
  pagePanelBackground,
  answerPanelBackground,
  faqListPanelBackground,
  faqDesktopAnswerBackground,
  faqMutedAccent,
  isPhone,
  isMobile,
  useFaqAccordion,
  useCompactFaqDesktop,
  isLightTheme,
}: {
  faqRef: RefObject<HTMLDivElement | null>;
  faq: ContactPageFaqCopy;
  faqInView: boolean;
  activeFaqIndex: number;
  setActiveFaqIndex: Dispatch<SetStateAction<number>>;
  setIsFaqAutoPaused: Dispatch<SetStateAction<boolean>>;
  formToFaqGap: number;
  faqToFooterGap: number;
  faqTitleToPanelGap: number;
  pagePanelBackground: string;
  answerPanelBackground: string;
  faqListPanelBackground: string;
  faqDesktopAnswerBackground: string;
  faqMutedAccent: string;
  isPhone: boolean;
  isMobile: boolean;
  useFaqAccordion: boolean;
  useCompactFaqDesktop: boolean;
  isLightTheme: boolean;
}) {
  const activeFaq = faq.items[activeFaqIndex] ?? faq.items[0];
  const activeFaqAnimationKey = `${activeFaqIndex}-${activeFaq.question}`;

  return (
    <div
      ref={faqRef}
      className={
        faqInView
          ? "contact-page-reveal is-visible mx-auto max-w-330"
          : "contact-page-reveal mx-auto max-w-330"
      }
      style={{
        ["--contact-reveal-delay" as string]: "420ms",
        margin: `${formToFaqGap}px auto ${faqToFooterGap}px`,
      }}
    >
      <h2
        className="m-0 text-content type-title weight-extrabold"
        style={{
          ...getSectionTitleTypography(
            isPhone ? 479 : isMobile ? 767 : 1280,
          ),
        }}
      >
        <LocalizedText text={faq.title} />
      </h2>

      <div
        className="contact-faq-shell rounded-7.5"
        style={{
          marginTop: faqTitleToPanelGap,
          padding: useFaqAccordion ? (isPhone ? "16px" : "18px") : 0,
          border: useFaqAccordion
            ? `1px solid ${withThemeOpacity("text", 0.12)}`
            : "none",
          background: useFaqAccordion ? pagePanelBackground : "transparent",
          boxShadow: useFaqAccordion
            ? `0 30px 64px ${withThemeOpacity("shadow", 0.2)}, 0 0 0 1px ${withBrandOpacity("primary", 0.08)} inset`
            : "none",
        }}
      >
        {useFaqAccordion ? (
          <div className="relative z-1 grid gap-2.5">
            {faq.items.map((item, index) => {
              const isActive = index === activeFaqIndex;

              return (
                <div key={item.question}>
                  <button
                    type="button"
                    className={`contact-faq-trigger flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left text-content outline-none${isActive ? " is-active" : ""}`}
                    onClick={() => {
                      setActiveFaqIndex((current) =>
                        current === index ? -1 : index,
                      );
                    }}
                    style={{
                      boxSizing: "border-box",
                      height: isPhone ? 58 : 62,
                      padding: isPhone ? "8px 14px" : "10px 16px",
                      borderRadius: borderRadius.lg,
                      border: isActive
                        ? `1.5px solid ${withBrandOpacity("primary", 0.82)}`
                        : "1px solid transparent",
                      background: isActive
                        ? `linear-gradient(145deg, ${withBrandOpacity("primary", isLightTheme ? 0.18 : 0.24)} 0%, ${withThemeOpacity("surfaceStrong", isLightTheme ? 0.72 : 0.42)} 100%)`
                        : "transparent",
                      boxShadow: isActive
                        ? `0 20px 42px ${withBrandOpacity("primary", 0.22)}, 0 0 0 4px ${withBrandOpacity("primary", 0.1)}, 0 1px 0 ${withThemeOpacity("surfaceStrong", 0.3)} inset`
                        : "none",
                    }}
                  >
                    <span
                      className="contact-faq-trigger-copy flex min-w-0 items-center gap-3.5"
                      style={{
                        flex: isPhone
                          ? "0 1 min(calc(100% - 2.25rem), 18rem)"
                          : "0 1 min(calc(100% - 2.25rem), 28rem)",
                        width: isPhone
                          ? "min(calc(100% - 2.25rem), 18rem)"
                          : "min(calc(100% - 2.25rem), 28rem)",
                        maxWidth: isPhone
                          ? "min(calc(100% - 2.25rem), 18rem)"
                          : "min(calc(100% - 2.25rem), 28rem)",
                      }}
                    >
                      <span
                        className="contact-faq-dot"
                        style={{
                          background: isActive
                            ? brandColors.primary
                            : faqMutedAccent,
                        }}
                      />
                      <span
                        className={isActive ? "text-[15px] leading-[1.24] type-body-strong weight-extrabold" : "text-[15px] leading-[1.24] type-body-strong weight-semibold"}
                        style={twoLineQuestionStyle}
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
                      className="contact-faq-answer-panel mt-2.5 p-4 text-muted type-body leading-[1.7]"
                      style={{
                        borderRadius: borderRadius.lg,
                        border: `1.5px solid ${withBrandOpacity("primary", 0.3)}`,
                        background: answerPanelBackground,
                        boxShadow: `0 18px 38px ${withThemeOpacity("shadow", 0.16)}, 0 0 0 1px ${withBrandOpacity("primary", 0.06)} inset`,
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
              className={`${
                faqInView
                  ? "contact-page-reveal contact-faq-list-panel is-visible grid self-center backdrop-blur-[22px]"
                  : "contact-page-reveal contact-faq-list-panel grid self-center backdrop-blur-[22px]"
              } gap-2`}
              style={{
                ["--contact-reveal-delay" as string]: "500ms",
                marginTop: useCompactFaqDesktop ? 0 : 8,
                padding: useCompactFaqDesktop ? "14px" : "18px",
                paddingRight: useCompactFaqDesktop ? 28 : 72,
                borderRadius: borderRadius.xl,
                border: `1.5px solid ${withThemeOpacity("text", 0.18)}`,
                background: faqListPanelBackground,
                minHeight: useCompactFaqDesktop ? 288 : 350,
                boxShadow: `0 34px 72px ${withThemeOpacity("shadow", 0.18)}, 0 0 0 1px ${withBrandOpacity("primary", 0.06)} inset`,
              }}
            >
              {faq.items.map((item, index) => {
                const isActive = index === activeFaqIndex;

                return (
                  <button
                    key={item.question}
                    type="button"
                    className={`contact-faq-trigger flex w-full cursor-pointer items-center justify-between text-left text-content outline-none${isActive ? " is-active" : ""}`}
                    onClick={() => {
                      setActiveFaqIndex(index);
                    }}
                    style={{
                      boxSizing: "border-box",
                      gap: 16,
                      height: useCompactFaqDesktop ? 58 : 62,
                      padding: useCompactFaqDesktop ? "8px 14px" : "10px 16px",
                      borderRadius: borderRadius.lg,
                      border: isActive
                        ? `1.5px solid ${withBrandOpacity("primary", 0.86)}`
                        : "1px solid transparent",
                      background: isActive
                        ? `linear-gradient(145deg, ${withBrandOpacity("primary", isLightTheme ? 0.16 : 0.22)} 0%, ${withThemeOpacity("surfaceStrong", isLightTheme ? 0.7 : 0.36)} 100%)`
                        : "transparent",
                      boxShadow: isActive
                        ? `0 22px 46px ${withBrandOpacity("primary", 0.22)}, 0 0 0 4px ${withBrandOpacity("primary", 0.1)}, 0 1px 0 ${withThemeOpacity("surfaceStrong", 0.28)} inset`
                        : "none",
                    }}
                  >
                    <span
                      className="contact-faq-trigger-copy flex min-w-0 items-center"
                      style={{
                        flex: useCompactFaqDesktop
                          ? "0 1 min(calc(100% - 2.5rem), 23rem)"
                          : "0 1 min(calc(100% - 2.5rem), 26rem)",
                        gap: useCompactFaqDesktop ? 14 : 16,
                        width: useCompactFaqDesktop
                          ? "min(calc(100% - 2.5rem), 23rem)"
                          : "min(calc(100% - 2.5rem), 26rem)",
                        maxWidth: useCompactFaqDesktop
                          ? "min(calc(100% - 2.5rem), 23rem)"
                          : "min(calc(100% - 2.5rem), 26rem)",
                      }}
                    >
                      <span
                        className="contact-faq-dot"
                        style={{
                          background: isActive
                            ? brandColors.primary
                            : faqMutedAccent,
                        }}
                      />
                      <span
                        className={isActive ? "leading-[1.24] type-body-strong weight-extrabold" : "leading-[1.24] type-body-strong weight-semibold"}
                        style={{
                          ...twoLineQuestionStyle,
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
              className={`${
                faqInView
                  ? "contact-page-reveal contact-faq-answer-panel is-visible flex items-center self-center backdrop-blur-xl"
                  : "contact-page-reveal contact-faq-answer-panel flex items-center self-center backdrop-blur-xl"
              } mt-0`}
              style={{
                ["--contact-reveal-delay" as string]: "580ms",
                minHeight: useCompactFaqDesktop ? 384 : 468,
                marginLeft: useCompactFaqDesktop ? -4 : -16,
                padding: useCompactFaqDesktop ? "34px 24px" : "54px 42px",
                borderRadius: borderRadius.xxl,
                border: `1.5px solid ${withThemeOpacity("text", 0.22)}`,
                background: faqDesktopAnswerBackground,
                boxShadow: `0 42px 84px ${withThemeOpacity("shadow", 0.22)}, 0 0 0 1px ${withBrandOpacity("primary", 0.1)} inset`,
              }}
            >
              <div
                key={activeFaqAnimationKey}
                className="contact-faq-answer-copy relative z-1 grid w-full content-center gap-5.5"
              >
                <div
                  className="text-content type-card-title weight-extrabold"
                  style={{
                    ...getResponsiveCardTitleTypography(
                      useCompactFaqDesktop ? 960 : 1280,
                      {
                        fontSize: {
                          mobile: 28,
                          desktop: 36,
                        },
                        lineHeight: {
                          default: useCompactFaqDesktop ? 1.16 : 1.12,
                        },
                        letterSpacing: "-0.03em",
                      },
                    ),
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
  );
}
