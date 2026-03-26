"use client";

import { useEffect, useRef, useState } from "react";
import {
  CursorGlow,
  Features,
  GuideMascot,
  Hero,
  HomeStyles,
  HowItWorks,
  Particles,
  SectionDivider,
  Steps,
  TechStack,
} from "@/components/home";
import { Footer, Navbar } from "@/components/layout";
import { themeColors, withBrandOpacity } from "@/styles/colors";

type GuideStop = {
  docY: number;
  x: number;
  y: number;
};

const guideSectionNames = [
  "hero",
  "tech-stack",
  "features",
  "how-it-works",
  "steps",
] as const;
type GuideSectionName = (typeof guideSectionNames)[number];

const guideSectionMessages: Record<GuideSectionName, string> = {
  hero: "Push your code. I handle the deploy.",
  "tech-stack": "I support modern frameworks and databases.",
  features: "Manage projects, deployments, logs, monitoring, and settings.",
  "how-it-works": "This flow turns your repository into a live app.",
  steps: "These four steps get your app live fast.",
};

const guideSectionTweaks: Record<GuideSectionName, { x: number; y: number }> = {
  hero: { x: 0, y: 0 },
  "tech-stack": { x: -18, y: -88 },
  features: { x: 42, y: -24 },
  "how-it-works": { x: -40, y: -28 },
  steps: { x: 42, y: -20 },
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export default function Home() {
  const guideTrackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sectionAnchorRefs = useRef<(HTMLDivElement | null)[]>([]);
  const guideAnimationRef = useRef<number | null>(null);
  const guideHasMeasuredRef = useRef(false);
  const guideCurrentRef = useRef({ x: 0, y: 0 });
  const guideTargetRef = useRef({ x: 0, y: 0 });
  const guideSectionRef = useRef<GuideSectionName>("hero");
  const [activeGuideSection, setActiveGuideSection] =
    useState<GuideSectionName>("hero");

  useEffect(() => {
    let frameId = 0;

    const renderGuide = (point: { x: number; y: number }) => {
      const track = guideTrackRef.current;

      if (!track || !stageRef.current) {
        return;
      }

      track.style.setProperty("--guide-left-px", `${point.x.toFixed(2)}px`);
      track.style.setProperty("--guide-top-px", `${point.y.toFixed(2)}px`);
      track.dataset.guideSide =
        point.x >= stageRef.current.getBoundingClientRect().width * 0.54
          ? "right"
          : "left";
      track.dataset.guideSection = guideSectionRef.current;
    };

    const animateGuide = () => {
      const currentPoint = guideCurrentRef.current;
      const targetPoint = guideTargetRef.current;
      const deltaX = targetPoint.x - currentPoint.x;
      const deltaY = targetPoint.y - currentPoint.y;

      if (Math.abs(deltaX) < 0.2 && Math.abs(deltaY) < 0.2) {
        guideCurrentRef.current = targetPoint;
        renderGuide(targetPoint);
        guideAnimationRef.current = null;
        return;
      }

      guideCurrentRef.current = {
        x: currentPoint.x + deltaX * 0.045,
        y: currentPoint.y + deltaY * 0.06,
      };

      renderGuide(guideCurrentRef.current);
      guideAnimationRef.current = window.requestAnimationFrame(animateGuide);
    };

    const ensureGuideAnimation = () => {
      if (guideAnimationRef.current !== null) {
        return;
      }

      guideAnimationRef.current = window.requestAnimationFrame(animateGuide);
    };

    const updateGuidePosition = () => {
      frameId = 0;

      const stage = stageRef.current;

      if (!stage) {
        return;
      }

      if (window.innerWidth <= 1100) {
        return;
      }

      const heroAnchor = document.querySelector<HTMLElement>(
        '[data-guide-anchor="hero"]',
      );

      if (!heroAnchor) {
        return;
      }

      const anchors = [
        heroAnchor,
        ...sectionAnchorRefs.current.filter(
          (node): node is HTMLDivElement => Boolean(node),
        ),
      ];

      if (!anchors.length) {
        return;
      }

      const stageRect = stage.getBoundingClientRect();
      const guideWidth =
        guideTrackRef.current?.getBoundingClientRect().width ||
        (guideTrackRef.current?.firstElementChild instanceof HTMLElement
          ? guideTrackRef.current.firstElementChild.getBoundingClientRect().width
          : 200);
      const guideHalfWidth = guideWidth / 2;
      const safeRightInset = guideHalfWidth + 40;
      const viewportProbe = window.scrollY + window.innerHeight * 0.48;
      const stops: GuideStop[] = anchors.map((anchor, index) => {
        const rect = anchor.getBoundingClientRect();
        const sectionName = guideSectionNames[index] ?? "hero";
        const tweak = guideSectionTweaks[sectionName];
        const safeLeftInset =
          index === 0 ? guideHalfWidth + 90 : guideHalfWidth + 28;
        const centerX = clamp(
          rect.left + rect.width / 2 - stageRect.left + tweak.x,
          safeLeftInset,
          stageRect.width - safeRightInset,
        );
        const centerY = rect.top + rect.height / 2 + tweak.y;

        return {
          docY: window.scrollY + centerY,
          x: centerX,
          y: centerY,
        };
      });

      let nextPoint = { x: stops[0].x, y: stops[0].y };
      let nearestStopIndex = 0;

      for (let index = 1; index < stops.length; index += 1) {
        if (
          Math.abs(stops[index].docY - viewportProbe) <
          Math.abs(stops[nearestStopIndex].docY - viewportProbe)
        ) {
          nearestStopIndex = index;
        }
      }

      if (viewportProbe <= stops[0].docY) {
        nextPoint = { x: stops[0].x, y: stops[0].y };
      } else if (viewportProbe >= stops[stops.length - 1].docY) {
        nextPoint = {
          x: stops[stops.length - 1].x,
          y: stops[stops.length - 1].y,
        };
      } else {
        for (let index = 0; index < stops.length - 1; index += 1) {
          const current = stops[index];
          const next = stops[index + 1];

          if (viewportProbe >= current.docY && viewportProbe <= next.docY) {
            const rawProgress =
              (viewportProbe - current.docY) / (next.docY - current.docY || 1);
            const easedProgress =
              rawProgress * rawProgress * (3 - 2 * rawProgress);
            const horizontalWindow = Math.min(
              Math.max((rawProgress - 0.34) / 0.32, 0),
              1,
            );
            const horizontalProgress =
              horizontalWindow *
              horizontalWindow *
              (3 - 2 * horizontalWindow);

            nextPoint = {
              x: current.x + (next.x - current.x) * horizontalProgress,
              y: current.y + (next.y - current.y) * easedProgress,
            };
            break;
          }
        }
      }

      const nextGuideSection = guideSectionNames[nearestStopIndex] ?? "hero";

      if (guideSectionRef.current !== nextGuideSection) {
        guideSectionRef.current = nextGuideSection;
        setActiveGuideSection(nextGuideSection);
      }

      if (!guideHasMeasuredRef.current) {
        guideHasMeasuredRef.current = true;
        guideCurrentRef.current = nextPoint;
        guideTargetRef.current = nextPoint;
        renderGuide(nextPoint);
        return;
      }

      guideTargetRef.current = nextPoint;
      ensureGuideAnimation();
    };

    const scheduleUpdate = () => {
      if (frameId) {
        return;
      }

      frameId = window.requestAnimationFrame(updateGuidePosition);
    };

    scheduleUpdate();

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);

    return () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }

      if (guideAnimationRef.current !== null) {
        window.cancelAnimationFrame(guideAnimationRef.current);
      }

      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, []);

  return (
    <main
      style={{
        background: `linear-gradient(180deg, ${themeColors.background} 0%, ${withBrandOpacity("primary", 0.02)} 26%, ${themeColors.background} 58%, ${withBrandOpacity("secondary", 0.018)} 100%)`,
        minHeight: "100vh",
        color: themeColors.text,
        position: "relative",
        overflowX: "hidden",
        isolation: "isolate",
        transition: "background-color 0.3s ease, color 0.3s ease",
      }}
    >
      <HomeStyles />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 0,
          pointerEvents: "none",
          background: `radial-gradient(circle at 8% 14%, ${withBrandOpacity("primary", 0.08)} 0%, transparent 24%), radial-gradient(circle at 88% 26%, ${withBrandOpacity("secondary", 0.06)} 0%, transparent 22%), radial-gradient(circle at 54% 74%, ${withBrandOpacity("primary", 0.04)} 0%, transparent 26%)`,
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 0,
          pointerEvents: "none",
          background:
            "linear-gradient(180deg, rgb(255 255 255 / 0.018) 0%, transparent 12%, transparent 88%, rgb(255 255 255 / 0.014) 100%)",
        }}
      />
      <CursorGlow />
      <Particles />
      <Navbar />
      <div
        ref={stageRef}
        className="home-guide-stage"
        style={{ position: "relative", zIndex: 1 }}
      >
        <div className="home-guide-float">
          <div ref={guideTrackRef} className="home-guide-float-track">
            <GuideMascot
              autoMessageKey={activeGuideSection}
              autoShowMessage
              autoHideMs={3200}
              greetingText={guideSectionMessages[activeGuideSection]}
            />
          </div>
        </div>

        <div className="home-guide-content">
          <Hero />
          <SectionDivider color={withBrandOpacity("primary", 0.35)} />

          <div className="home-guide-anchor-wrap home-guide-anchor-left home-guide-anchor-tech-stack">
            <div
              ref={(node) => {
                sectionAnchorRefs.current[0] = node;
              }}
              className="home-guide-section-anchor home-guide-section-anchor-tech-stack"
              aria-hidden="true"
            />
            <TechStack />
          </div>

          <SectionDivider color={withBrandOpacity("primary", 0.2)} />

          <div className="home-guide-anchor-wrap home-guide-anchor-right">
            <div
              ref={(node) => {
                sectionAnchorRefs.current[1] = node;
              }}
              className="home-guide-section-anchor"
              aria-hidden="true"
            />
            <Features />
          </div>

          <SectionDivider color={withBrandOpacity("primary", 0.2)} />

          <div className="home-guide-anchor-wrap home-guide-anchor-left">
            <div
              ref={(node) => {
                sectionAnchorRefs.current[2] = node;
              }}
              className="home-guide-section-anchor"
              aria-hidden="true"
            />
            <HowItWorks />
          </div>

          <SectionDivider color={withBrandOpacity("primary", 0.2)} />

          <div className="home-guide-anchor-wrap home-guide-anchor-right">
            <div
              ref={(node) => {
                sectionAnchorRefs.current[3] = node;
              }}
              className="home-guide-section-anchor"
              aria-hidden="true"
            />
            <Steps />
          </div>
        </div>
      </div>
      <div style={{ position: "relative", zIndex: 1 }}>
        <Footer />
      </div>
    </main>
  );
}
