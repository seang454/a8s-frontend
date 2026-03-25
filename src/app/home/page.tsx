"use client";

import { useEffect, useRef } from "react";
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
  const guideSectionRef = useRef<(typeof guideSectionNames)[number]>("hero");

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
        const safeLeftInset =
          index === 0 ? guideHalfWidth + 90 : guideHalfWidth + 28;
        const centerX = clamp(
          rect.left + rect.width / 2 - stageRect.left,
          safeLeftInset,
          stageRect.width - safeRightInset,
        );
        const centerY = rect.top + rect.height / 2;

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

      guideSectionRef.current = guideSectionNames[nearestStopIndex] ?? "hero";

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
        background: themeColors.background,
        minHeight: "100vh",
        color: themeColors.text,
        position: "relative",
        overflowX: "hidden",
        transition: "background-color 0.3s ease, color 0.3s ease",
      }}
    >
      <HomeStyles />
      <CursorGlow />
      <Particles />
      <Navbar />
      <div ref={stageRef} className="home-guide-stage">
        <div className="home-guide-float">
          <div ref={guideTrackRef} className="home-guide-float-track">
            <GuideMascot greetingText="Hi!" />
          </div>
        </div>

        <div className="home-guide-content">
          <Hero />
          <SectionDivider color={withBrandOpacity("primary", 0.35)} />

          <div className="home-guide-anchor-wrap home-guide-anchor-left">
            <div
              ref={(node) => {
                sectionAnchorRefs.current[0] = node;
              }}
              className="home-guide-section-anchor"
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
      <Footer />
    </main>
  );
}
