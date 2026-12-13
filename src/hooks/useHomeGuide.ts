import { useCallback, useEffect, useRef, useState } from "react";
import type { GuideSectionName, GuideStop } from "@/types/homePage";

const guideSectionNames: GuideSectionName[] = [
  "hero",
  "tech-stack",
  "services",
  "features",
  "how-it-works",
  "steps",
];

const guideSectionTweaks: Record<GuideSectionName, { x: number; y: number }> = {
  hero: { x: 0, y: 0 },
  "tech-stack": { x: -104, y: -132 },
  services: { x: 38, y: -26 },
  features: { x: 42, y: -24 },
  "how-it-works": { x: -40, y: -28 },
  steps: { x: 42, y: -20 },
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function useHomeGuide(enabled = true) {
  const guideTrackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sectionAnchorRefs = useRef<(HTMLDivElement | null)[]>([]);
  const guideAnimationRef = useRef<number | null>(null);
  const guideHasMeasuredRef = useRef(false);
  const guideCurrentRef = useRef({ x: 0, y: 0 });
  const guideTargetRef = useRef({ x: 0, y: 0 });
  const guideSectionRef = useRef<GuideSectionName>("hero");
  const stageWidthRef = useRef(0);
  const lastViewportProbeRef = useRef(0);
  const [activeGuideSection, setActiveGuideSection] =
    useState<GuideSectionName>("hero");
  const setTechStackAnchorRef = useCallback((node: HTMLDivElement | null) => {
    sectionAnchorRefs.current[0] = node;
  }, []);

  const setFeaturesAnchorRef = useCallback((node: HTMLDivElement | null) => {
    sectionAnchorRefs.current[2] = node;
  }, []);

  const setServicesAnchorRef = useCallback((node: HTMLDivElement | null) => {
    sectionAnchorRefs.current[1] = node;
  }, []);

  const setHowItWorksAnchorRef = useCallback((node: HTMLDivElement | null) => {
    sectionAnchorRefs.current[3] = node;
  }, []);

  const setStepsAnchorRef = useCallback((node: HTMLDivElement | null) => {
    sectionAnchorRefs.current[4] = node;
  }, []);

  useEffect(() => {
    if (!enabled) {
      guideHasMeasuredRef.current = false;
      guideCurrentRef.current = { x: 0, y: 0 };
      guideTargetRef.current = { x: 0, y: 0 };
      guideSectionRef.current = "hero";
      stageWidthRef.current = 0;
      lastViewportProbeRef.current = 0;
      return;
    }

    let frameId = 0;
    let heroAnchor: HTMLElement | null = null;
    let isPageVisible = document.visibilityState === "visible";
    let lastScrollScheduleAt = 0;

    const renderGuide = (point: { x: number; y: number }, visible: boolean) => {
      const track = guideTrackRef.current;

      if (!track) {
        return;
      }

      track.style.setProperty("--guide-left-px", `${point.x.toFixed(2)}px`);
      track.style.setProperty("--guide-top-px", `${point.y.toFixed(2)}px`);
      track.dataset.guideSide =
        point.x >= stageWidthRef.current * 0.54
          ? "right"
          : "left";
      track.dataset.guideSection = guideSectionRef.current;
      track.dataset.guideVisible = visible ? "true" : "false";
    };

    let guideVisible = false;

    const animateGuide = () => {
      if (!isPageVisible) {
        guideAnimationRef.current = null;
        return;
      }

      const currentPoint = guideCurrentRef.current;
      const targetPoint = guideTargetRef.current;
      const deltaX = targetPoint.x - currentPoint.x;
      const deltaY = targetPoint.y - currentPoint.y;

      if (Math.abs(deltaX) < 0.2 && Math.abs(deltaY) < 0.2) {
        guideCurrentRef.current = targetPoint;
        renderGuide(targetPoint, guideVisible);
        guideAnimationRef.current = null;
        return;
      }

      guideCurrentRef.current = {
        x: currentPoint.x + deltaX * 0.045,
        y: currentPoint.y + deltaY * 0.06,
      };

      renderGuide(guideCurrentRef.current, guideVisible);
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

      if (!isPageVisible) {
        return;
      }

      const stage = stageRef.current;

      if (!stage || window.innerWidth <= 1100) {
        return;
      }

      heroAnchor ??= document.querySelector<HTMLElement>(
        '[data-guide-anchor="hero"]',
      );

      const lowerAnchors = sectionAnchorRefs.current.filter(
        (node): node is HTMLDivElement => Boolean(node),
      );

      const hasHeroAnchor = Boolean(heroAnchor);
      const activeSectionNames: GuideSectionName[] = hasHeroAnchor
        ? guideSectionNames
        : guideSectionNames.slice(1);
      const anchors = hasHeroAnchor
        ? [heroAnchor as HTMLElement, ...lowerAnchors]
        : lowerAnchors;

      if (!anchors.length) {
        return;
      }

      const stageRect = stage.getBoundingClientRect();
      stageWidthRef.current = stageRect.width;
      const guideWidth =
        guideTrackRef.current?.getBoundingClientRect().width ||
        (guideTrackRef.current?.firstElementChild instanceof HTMLElement
          ? guideTrackRef.current.firstElementChild.getBoundingClientRect().width
          : 200);
      const guideHalfWidth = guideWidth / 2;
      const safeRightInset = guideHalfWidth + 40;
      const viewportProbe = window.scrollY + window.innerHeight * 0.48;
      const isScrollingDown = viewportProbe >= lastViewportProbeRef.current;
      let nextGuideSectionName = guideSectionRef.current;
      const stops: GuideStop[] = anchors.map((anchor, index) => {
        const rect = anchor.getBoundingClientRect();
        const sectionName = activeSectionNames[index] ?? "tech-stack";
        const tweak = guideSectionTweaks[sectionName];
        const safeLeftInset =
          sectionName === "hero"
            ? guideHalfWidth + 90
            : sectionName === "tech-stack"
              ? guideHalfWidth + 6
              : guideHalfWidth + 28;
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

      guideVisible =
        hasHeroAnchor || viewportProbe >= stops[0].docY - window.innerHeight * 0.22;

      let nextPoint = { x: stops[0].x, y: stops[0].y };

      if (viewportProbe <= stops[0].docY) {
        nextPoint = { x: stops[0].x, y: stops[0].y };
        nextGuideSectionName = activeSectionNames[0] ?? "tech-stack";
      } else if (viewportProbe >= stops[stops.length - 1].docY) {
        nextPoint = {
          x: stops[stops.length - 1].x,
          y: stops[stops.length - 1].y,
        };
        nextGuideSectionName =
          activeSectionNames[stops.length - 1] ?? activeSectionNames[0] ?? "tech-stack";
      } else {
        for (let index = 0; index < stops.length - 1; index += 1) {
          const current = stops[index];
          const next = stops[index + 1];

          if (viewportProbe >= current.docY && viewportProbe <= next.docY) {
            const rawProgress =
              (viewportProbe - current.docY) / (next.docY - current.docY || 1);
            const easedProgress =
              rawProgress * rawProgress * (3 - 2 * rawProgress);
            const isTechStackBridge =
              activeSectionNames[index] === "tech-stack" &&
              activeSectionNames[index + 1] === "services";
            const currentSectionName = activeSectionNames[index] ?? "tech-stack";
            const nextSectionName =
              activeSectionNames[index + 1] ?? currentSectionName;
            const forwardThreshold = isTechStackBridge ? 0.84 : 0.72;
            const backwardThreshold = isTechStackBridge ? 0.34 : 0.42;
            const horizontalWindow = isTechStackBridge
              ? Math.min(Math.max((rawProgress - 0.08) / 0.18, 0), 1)
              : Math.min(Math.max((rawProgress - 0.34) / 0.32, 0), 1);
            const horizontalProgress =
              horizontalWindow *
              horizontalWindow *
              (3 - 2 * horizontalWindow);

            nextPoint = {
              x: current.x + (next.x - current.x) * horizontalProgress,
              y: current.y + (next.y - current.y) * easedProgress,
            };
            nextGuideSectionName = isScrollingDown
              ? rawProgress >= forwardThreshold
                ? nextSectionName
                : currentSectionName
              : rawProgress <= backwardThreshold
                ? currentSectionName
                : nextSectionName;
            break;
          }
        }
      }

      lastViewportProbeRef.current = viewportProbe;

      if (guideSectionRef.current !== nextGuideSectionName) {
        guideSectionRef.current = nextGuideSectionName;
        setActiveGuideSection(nextGuideSectionName);
      }

      if (!guideHasMeasuredRef.current) {
        guideHasMeasuredRef.current = true;
        guideCurrentRef.current = nextPoint;
        guideTargetRef.current = nextPoint;
        renderGuide(nextPoint, guideVisible);
        return;
      }

      guideTargetRef.current = nextPoint;
      ensureGuideAnimation();
    };

    const scheduleUpdate = () => {
      if (frameId || !isPageVisible) {
        return;
      }

      frameId = window.requestAnimationFrame(updateGuidePosition);
    };

    const scheduleScrollUpdate = () => {
      const now = performance.now();

      if (now - lastScrollScheduleAt < 100) { // Increased from 80ms
        return;
      }

      lastScrollScheduleAt = now;
      scheduleUpdate();
    };

    const handleVisibilityChange = () => {
      isPageVisible = document.visibilityState === "visible";

      if (!isPageVisible) {
        if (frameId) {
          window.cancelAnimationFrame(frameId);
          frameId = 0;
        }

        if (guideAnimationRef.current !== null) {
          window.cancelAnimationFrame(guideAnimationRef.current);
          guideAnimationRef.current = null;
        }
        return;
      }

      scheduleUpdate();
    };

    scheduleUpdate();

    window.addEventListener("scroll", scheduleScrollUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }

      if (guideAnimationRef.current !== null) {
        window.cancelAnimationFrame(guideAnimationRef.current);
      }

      window.removeEventListener("scroll", scheduleScrollUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [enabled]);

  return {
    activeGuideSection: enabled ? activeGuideSection : "hero",
    guideTrackRef,
    setFeaturesAnchorRef,
    setServicesAnchorRef,
    setHowItWorksAnchorRef,
    setStepsAnchorRef,
    setTechStackAnchorRef,
    stageRef,
  };
}
