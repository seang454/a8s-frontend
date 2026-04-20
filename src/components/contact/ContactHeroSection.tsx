import type { RefObject } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import {
  getResponsiveTitleTypography,
  getSectionSubtitleTypography,
} from "@/styles/typography";
import type { ContactPageHeroCopy } from "@/types/contact";
import { ContactInfoCard } from "./ContactVisuals";
import type { ContactInfoCardModel } from "./contactPageTypes";

export function ContactHeroSection({
  hero,
  infoCards,
  heroIntroRef,
  heroCardsRef,
  heroIntroInView,
  heroCardsInView,
  heroSectionMaxWidth,
  heroCardsColumns,
  contactInfoCardMinHeight,
  heroAccentColor,
  heroToCardsGap,
  isPhone,
  isMobile,
  isTablet,
}: {
  hero: ContactPageHeroCopy;
  infoCards: readonly ContactInfoCardModel[];
  heroIntroRef: RefObject<HTMLDivElement | null>;
  heroCardsRef: RefObject<HTMLDivElement | null>;
  heroIntroInView: boolean;
  heroCardsInView: boolean;
  heroSectionMaxWidth: number;
  heroCardsColumns: string;
  contactInfoCardMinHeight: number;
  heroAccentColor: string;
  heroToCardsGap: number;
  isPhone: boolean;
  isMobile: boolean;
  isTablet: boolean;
}) {
  return (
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
        className={`${heroIntroInView ? "contact-page-reveal is-visible" : "contact-page-reveal"} relative z-1 mx-auto text-center`}
        style={{
          ["--contact-reveal-delay" as string]: "40ms",
          maxWidth: isPhone ? "100%" : isMobile ? 560 : isTablet ? 700 : 860,
        }}
      >
        <h1
          className="contact-hero-title m-0 mx-auto max-w-190 text-content flex justify-center flex-col weight-black "
          style={{
            ...getResponsiveTitleTypography(
              isPhone ? 479 : isMobile ? 767 : isTablet ? 1199 : 1440,
              {
                fontSize: {
                  phone: 42,
                  mobile: 56,
                  tablet: 66,
                  desktop: 76,
                },
                lineHeight: {
                  phone: 1.3,
                  mobile: 1.26,
                  desktop: 1.22,
                },
                letterSpacing: isPhone ? "-0.02em" : "-0.03em",
              },
            ),
            ["--contact-title-line-height" as string]: isPhone
              ? 1.24
              : isMobile
                ? 1.22
                : 1.2,
            ["--contact-title-line-gap" as string]: isPhone ? ".18em" : ".16em",
            ["--contact-title-line-padding" as string]: isPhone
              ? ".04em 0 .08em"
              : ".03em 0 .07em",
          }}
        >
          <span className="contact-hero-title-line block">
            <LocalizedText text={hero.titleLineOne} />
          </span>
          <span className="contact-hero-title-line block">
            <LocalizedText text={hero.titleLineTwo} />
          </span>
          <span
            className="contact-hero-title-line contact-hero-title-accent block bg-brand-gradient"
            style={{
              color: heroAccentColor,
            }}
          >
            <LocalizedText text={hero.titleAccent} />
          </span>
        </h1>

        <p
          className="mx-auto max-w-120 text-muted type-subtitle text-center"
          style={{
            ...getSectionSubtitleTypography(
              isPhone ? 479 : isMobile ? 767 : isTablet ? 1199 : 1440,
            ),
            margin: "18px auto 0",
          }}
        >
          <LocalizedText text={hero.description} />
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
  );
}
