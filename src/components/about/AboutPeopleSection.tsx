"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LocalizedText } from "@/components/LocalizedText";
import { useAboutI18n } from "@/hooks/useAboutI18n";
import { useInView } from "@/hooks/useInView";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import type { AboutPerson } from "@/types/about";
import { CircleAvatar } from "./AboutCircleAvatar";
import { MentorFeatureCard } from "./AboutMentorFeatureCard";
import { AboutMentorSpotlightPanel } from "./AboutMentorSpotlightPanel";
import { TeamMemberCard } from "./AboutTeamMemberCard";
import { getSharedTeamFooterWidth } from "./aboutPeopleUtils";
import { getSectionTitleTypography } from "@/styles/typography";

type AboutPeopleSectionVariant = "mentors" | "team";

function getClampedPerson(
  people: AboutPerson[],
  index: number | null,
): AboutPerson | null {
  if (index === null) {
    return null;
  }

  return people[Math.min(Math.max(index, 0), people.length - 1)] ?? null;
}

function AboutPeopleSectionTitle({
  title,
  inView,
  viewportWidth,
}: {
  title: string;
  inView: boolean;
  viewportWidth: number;
}) {
  return (
    <div
      className={`${inView ? "about-page-reveal is-visible" : "about-page-reveal"} flex justify-center items-center mb-5.5`}
      style={{
        ["--about-reveal-delay" as string]: "60ms",
      }}
    >
      <h2
        className="m-0 text-primary type-title"
        style={{
          ...getSectionTitleTypography(viewportWidth, "compact"),
        }}
      >
        <LocalizedText text={title} />
      </h2>
    </div>
  );
}

function TeamPeopleGrid({
  people,
  maxWidth,
  desktopColumns,
  inView,
  viewportWidth,
  isPhone,
  isMobile,
  isTablet,
  isCompactTablet,
  isCompactDesktop,
}: {
  people: AboutPerson[];
  maxWidth: number;
  desktopColumns: number;
  inView: boolean;
  viewportWidth: number;
  isPhone: boolean;
  isMobile: boolean;
  isTablet: boolean;
  isCompactTablet: boolean;
  isCompactDesktop: boolean;
}) {
  const featuredTeamMembers = people.slice(0, 2);
  const remainingTeamMembers = people.slice(2);
  const sharedTeamFooterWidth = getSharedTeamFooterWidth(people, isMobile);

  return (
    <div
      className="mx-auto grid"
      style={{
        maxWidth,
        gap: isPhone ? 16 : isMobile ? 18 : 24,
      }}
    >
      {isMobile ? (
        <div
          className="grid"
          style={{
            gridTemplateColumns: "1fr",
            gap: isPhone ? 16 : 18,
          }}
        >
          {people.map((person, index) => (
            <TeamMemberCard
              key={person.name}
              person={person}
              inView={inView}
              index={index}
              isMobile={isMobile}
              featured
              footerWidth={sharedTeamFooterWidth}
            />
          ))}
        </div>
      ) : (
        <>
          <div
            className="grid"
            style={{
              gridTemplateColumns:
                viewportWidth < 960 ? "1fr" : "repeat(2, minmax(0, 1fr))",
              gap: isPhone ? 16 : isMobile ? 18 : 24,
            }}
          >
            {featuredTeamMembers.map((person, index) => (
              <TeamMemberCard
                key={person.name}
                person={person}
                inView={inView}
                index={index}
                isMobile={isMobile}
                featured
                footerWidth={sharedTeamFooterWidth}
              />
            ))}
          </div>

          <div
            className="grid"
            style={{
              gridTemplateColumns: isCompactTablet
                ? "repeat(2, minmax(0, 1fr))"
                : isTablet
                  ? "repeat(2, minmax(0, 1fr))"
                  : isCompactDesktop
                    ? "repeat(3, minmax(0, 1fr))"
                    : `repeat(${desktopColumns}, minmax(0, 1fr))`,
              gap: isPhone ? 14 : isMobile ? 16 : 20,
            }}
          >
            {remainingTeamMembers.map((person, index) => (
              <TeamMemberCard
                key={person.name}
                person={person}
                inView={inView}
                index={index + featuredTeamMembers.length}
                isMobile={isMobile}
                footerWidth={sharedTeamFooterWidth}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function SupportingPeopleGrid({
  people,
  maxWidth,
  desktopColumns,
  variant,
  inView,
  isPhone,
  isMobile,
  isCompactTablet,
  avatarSize,
  stackMentorCards,
  activeMentor,
  onSelectMentor,
}: {
  people: AboutPerson[];
  maxWidth: number;
  desktopColumns: number;
  variant: AboutPeopleSectionVariant;
  inView: boolean;
  isPhone: boolean;
  isMobile: boolean;
  isCompactTablet: boolean;
  avatarSize: number;
  stackMentorCards: boolean;
  activeMentor: AboutPerson | null;
  onSelectMentor: (index: number) => void;
}) {
  return (
    <div
      className="grid mx-auto"
      style={{
        gridTemplateColumns:
          variant === "mentors"
            ? isCompactTablet
              ? "1fr"
              : "repeat(2, minmax(0, 1fr))"
            : isPhone
              ? "1fr"
              : isMobile
                ? "repeat(2, minmax(0, 1fr))"
                : `repeat(${desktopColumns}, minmax(0, 1fr))`,
        gap:
          variant === "mentors"
            ? isPhone
              ? 16
              : isMobile
                ? 18
                : 24
            : isPhone
              ? 16
              : isMobile
                ? 18
                : 22,
        maxWidth,
        justifyItems: variant === "mentors" ? "stretch" : "center",
      }}
    >
      {variant === "mentors"
        ? people.map((person, index) => (
            <MentorFeatureCard
              key={person.name}
              person={person}
              index={index}
              inView={inView}
              isMobile={isMobile}
              isStackedLayout={stackMentorCards}
              isActive={activeMentor?.name === person.name}
              onSelect={() => onSelectMentor(index)}
            />
          ))
        : people.map((person, index) => (
            <CircleAvatar
              key={person.name}
              person={person}
              size={avatarSize}
              inView={inView}
              index={index}
            />
          ))}
    </div>
  );
}

function MentorSpotlightPortal({
  person,
  index,
  isClosing,
  isPhone,
  isMobile,
  isTablet,
  closeLabel,
  spotlightRef,
  onClose,
}: {
  person: AboutPerson;
  index: number;
  isClosing: boolean;
  isPhone: boolean;
  isMobile: boolean;
  isTablet: boolean;
  closeLabel: string;
  spotlightRef: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
}) {
  return createPortal(
    <>
      <button
        type="button"
        className={`${
          isClosing
            ? "about-mentor-spotlight-backdrop is-exiting"
            : "about-mentor-spotlight-backdrop"
        } fixed inset-0 z-[1000] p-0 m-0 cursor-pointer`}
        aria-label={closeLabel}
        onClick={onClose}
        style={{
          border: 0,
        }}
      />
      <div
        ref={spotlightRef}
        className={`${
          isClosing
            ? "about-mentor-spotlight-wrap is-exiting"
            : "about-mentor-spotlight-wrap"
        } fixed inset-0 z-[1001] flex items-center justify-center overflow-auto`}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            onClose();
          }
        }}
        style={{
          padding: isPhone
            ? "12px 8px"
            : isMobile
              ? "18px 12px"
              : isTablet
                ? "28px 18px"
                : "40px 32px",
        }}
      >
        <div
          style={{
            width: `min(calc(100vw - ${isPhone ? 16 : isMobile ? 24 : isTablet ? 36 : 72}px), ${isTablet ? 960 : 1320}px)`,
            maxHeight: `calc(100vh - ${isPhone ? 24 : 88}px)`,
            paddingInline: isMobile ? 0 : 4,
          }}
        >
          <AboutMentorSpotlightPanel
            key={`${person.name}-${isClosing ? "closing" : "open"}`}
            person={person}
            index={index}
            isMobile={isMobile}
            isTablet={isTablet}
            onClose={onClose}
          />
        </div>
      </div>
    </>,
    document.body,
  );
}

export function AboutPeopleSection({
  title,
  people,
  maxWidth,
  desktopColumns,
  variant = "team",
}: {
  title: string;
  people: AboutPerson[];
  maxWidth: number;
  desktopColumns: number;
  variant?: AboutPeopleSectionVariant;
}) {
  const { about } = useAboutI18n();
  const viewportWidth = useViewportWidth();
  const isPhone = viewportWidth < 520;
  const isCompactTablet = viewportWidth < 880;
  const isCompactDesktop = viewportWidth < 1320;
  const isTablet = viewportWidth < 1100;
  const isMobile = viewportWidth < 640;
  const stackMentorCards = viewportWidth < 960;
  const avatarSize = isPhone ? 70 : isMobile ? 78 : isTablet ? 90 : 98;
  const sectionRef = useRef<HTMLElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const closeTimeoutRef = useRef<number | null>(null);
  const ignoreScrollCloseUntilRef = useRef(0);
  const ignoreCloseUntilRef = useRef(0);
  const lastScrollYRef = useRef(0);
  const inView = useInView(sectionRef, 0.16);
  const [activeMentorIndex, setActiveMentorIndex] = useState<number | null>(
    null,
  );
  const [closingMentorIndex, setClosingMentorIndex] = useState<number | null>(
    null,
  );
  const visibleMentorIndex =
    activeMentorIndex !== null ? activeMentorIndex : closingMentorIndex;
  const activeMentor =
    variant === "mentors" ? getClampedPerson(people, activeMentorIndex) : null;
  const spotlightMentor =
    variant === "mentors" ? getClampedPerson(people, visibleMentorIndex) : null;
  const isMentorSpotlightClosing =
    activeMentorIndex === null && closingMentorIndex !== null;
  const hasVisibleMentorSpotlight = spotlightMentor !== null;

  const clearCloseTimeout = useCallback(() => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  }, []);

  const requestCloseMentorSpotlight = useCallback(() => {
    if (
      variant !== "mentors" ||
      visibleMentorIndex === null ||
      isMentorSpotlightClosing
    ) {
      return;
    }

    if (performance.now() < ignoreCloseUntilRef.current) {
      return;
    }

    clearCloseTimeout();
    setActiveMentorIndex(null);
    setClosingMentorIndex(visibleMentorIndex);
    closeTimeoutRef.current = window.setTimeout(() => {
      setClosingMentorIndex(null);
      closeTimeoutRef.current = null;
    }, 320);
  }, [
    clearCloseTimeout,
    isMentorSpotlightClosing,
    variant,
    visibleMentorIndex,
  ]);

  const handleSelectMentor = useCallback(
    (index: number) => {
      if (variant !== "mentors") {
        return;
      }

      if (activeMentorIndex === index && !isMentorSpotlightClosing) {
        requestCloseMentorSpotlight();
        return;
      }

      clearCloseTimeout();
      ignoreCloseUntilRef.current = performance.now() + 180;
      setClosingMentorIndex(null);
      setActiveMentorIndex(index);
    },
    [
      activeMentorIndex,
      clearCloseTimeout,
      isMentorSpotlightClosing,
      requestCloseMentorSpotlight,
      variant,
    ],
  );

  useEffect(() => {
    return () => {
      clearCloseTimeout();
    };
  }, [clearCloseTimeout]);

  useEffect(() => {
    if (variant !== "mentors" || !activeMentor) {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    lastScrollYRef.current = window.scrollY;
    ignoreScrollCloseUntilRef.current =
      performance.now() + (prefersReducedMotion ? 180 : 950);
  }, [activeMentor, variant]);

  useEffect(() => {
    if (variant !== "mentors" || !activeMentor) {
      return;
    }

    let scrollFrameId = 0;
    const handleScroll = () => {
      if (scrollFrameId) {
        return;
      }

      scrollFrameId = window.requestAnimationFrame(() => {
        scrollFrameId = 0;
        const nextScrollY = window.scrollY;

        if (performance.now() < ignoreScrollCloseUntilRef.current) {
          lastScrollYRef.current = nextScrollY;
          return;
        }

        if (nextScrollY > lastScrollYRef.current + 8) {
          requestCloseMentorSpotlight();
        }

        lastScrollYRef.current = nextScrollY;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      if (scrollFrameId) {
        window.cancelAnimationFrame(scrollFrameId);
      }
      window.removeEventListener("scroll", handleScroll);
    };
  }, [activeMentor, requestCloseMentorSpotlight, variant]);

  return (
    <section
      ref={sectionRef}
      style={{
        marginTop:
          variant === "team"
            ? isPhone
              ? 64
              : isMobile
                ? 72
                : isTablet
                  ? 92
                  : 108
            : isPhone
              ? 48
              : isMobile
                ? 56
                : isCompactTablet
                  ? 72
                  : 80,
        marginBottom:
          variant === "team"
            ? isPhone
              ? 84
              : isMobile
                ? 96
                : isTablet
                  ? 112
                  : 120
            : 0,
      }}
    >
      <AboutPeopleSectionTitle
        title={title}
        inView={inView}
        viewportWidth={viewportWidth}
      />

      <div
        style={{
          filter: hasVisibleMentorSpotlight ? "blur(4px)" : "none",
          opacity: hasVisibleMentorSpotlight ? 0.24 : 1,
          transform: hasVisibleMentorSpotlight ? "scale(0.986)" : "scale(1)",
          transition:
            "filter 0.28s ease, opacity 0.28s ease, transform 0.28s ease",
          pointerEvents: hasVisibleMentorSpotlight ? "none" : "auto",
        }}
      >
        {variant === "team" ? (
          <TeamPeopleGrid
            people={people}
            maxWidth={maxWidth}
            desktopColumns={desktopColumns}
            inView={inView}
            viewportWidth={viewportWidth}
            isPhone={isPhone}
            isMobile={isMobile}
            isTablet={isTablet}
            isCompactTablet={isCompactTablet}
            isCompactDesktop={isCompactDesktop}
          />
        ) : (
          <SupportingPeopleGrid
            people={people}
            maxWidth={maxWidth}
            desktopColumns={desktopColumns}
            variant={variant}
            inView={inView}
            isPhone={isPhone}
            isMobile={isMobile}
            isCompactTablet={isCompactTablet}
            avatarSize={avatarSize}
            stackMentorCards={stackMentorCards}
            activeMentor={spotlightMentor}
            onSelectMentor={handleSelectMentor}
          />
        )}
      </div>

      {variant === "mentors" && spotlightMentor ? (
        <MentorSpotlightPortal
          person={spotlightMentor}
          index={visibleMentorIndex ?? 0}
          isClosing={isMentorSpotlightClosing}
          isPhone={isPhone}
          isMobile={isMobile}
          isTablet={isTablet}
          closeLabel={about.ui.closeMentorSpotlightLabel}
          spotlightRef={spotlightRef}
          onClose={requestCloseMentorSpotlight}
        />
      ) : null}
    </section>
  );
}
