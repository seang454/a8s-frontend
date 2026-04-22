"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { HowItWorksDesktopDiagram } from "./HowItWorksDesktopDiagram";
import { HowItWorksMobileDiagram } from "./HowItWorksMobileDiagram";
import { getMainNodes, getSupportNodes, phaseOrder } from "@/data/home/howItWorksData";
import { useInView } from "../../hooks/useInView";
import { useHomeI18n } from "@/hooks/useHomeI18n";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import { brandColors, createGlassBorder, createGlassShadow, createGlassSurface, withBrandOpacity, withThemeOpacity } from "@/styles/colors";
import { getSectionTitleTypography } from "@/styles/typography";

export function HowItWorks() {
  const lightweightDevMode = process.env.NODE_ENV === "development";
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, 0.2);
  const [frame, setFrame] = useState(0);
  const { messages } = useHomeI18n();
  const viewportWidth = useViewportWidth();
  const compactLayout = viewportWidth < 1040;
  const isMobile = viewportWidth < 640;
  const useStackedStatus = viewportWidth < 760;
  const copy = messages.howItWorks;
  const mainNodes = useMemo(() => getMainNodes(copy.nodes), [copy.nodes]);
  const supportNodes = useMemo(
    () => getSupportNodes(copy.supportNodes),
    [copy.supportNodes],
  );

  useEffect(() => {
    if (!inView) {
      return;
    }

    const intervalMs = lightweightDevMode ? 5200 : 3200;
    let intervalId: number | null = null;

    const startFrameLoop = () => {
      if (document.visibilityState !== "visible" || intervalId !== null) {
        return;
      }

      intervalId = window.setInterval(() => {
        setFrame((currentFrame) => (currentFrame + 1) % phaseOrder.length);
      }, intervalMs);
    };

    const stopFrameLoop = () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        startFrameLoop();
        return;
      }

      stopFrameLoop();
    };

    startFrameLoop();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      stopFrameLoop();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [inView, lightweightDevMode]);

  const activePhase = phaseOrder[frame];

  return (
    <section className="w-full"
      id="how-it-works"
      ref={sectionRef}
      style={{
        padding: isMobile ? "72px 20px" : compactLayout ? "76px 28px" : "80px 40px",
        scrollMarginTop: 96,
      }}
    >
      <div className="mx-auto text-center"
        style={{
          maxWidth: "1480px",
        }}
      >
        <p className="text-primary type-eyebrow mb-2"
          style={{
            opacity: inView ? 1 : 0,
            transition: "opacity 0.6s",
          }}
        >
          <LocalizedText text={copy.eyebrow} />
        </p>
        <h2 className="text-content type-title"
          style={{
            ...getSectionTitleTypography(viewportWidth),
            margin: "0 0 14px",
            opacity: inView ? 1 : 0,
            transform: inView ? "translateY(0)" : "translateY(20px)",
            transition: "opacity 0.6s 0.1s, transform 0.6s 0.1s",
          }}
        >
          <LocalizedText text={copy.title} />
        </h2>
        <div className="relative overflow-hidden"
          style={{
            background: createGlassSurface({
              angle: 156,
              strongOpacity: 0.96,
              surfaceOpacity: 0.9,
              accentOpacity: 0.08,
            }),
            border: createGlassBorder(0.16),
            borderRadius: "var(--radius-xl)",
            padding: compactLayout ? "22px 14px 18px" : "24px 24px 20px",
            opacity: inView ? 1 : 0,
            transform: inView ? "scale(1)" : "scale(0.98)",
            transition: "opacity 0.56s cubic-bezier(.16, 1, .3, 1) 0.14s, transform 0.56s cubic-bezier(.16, 1, .3, 1) 0.14s",
            boxShadow: createGlassShadow(0.12),
          }}
        >
          <div className="absolute inset-0 pointer-events-none opacity-18"
            aria-hidden="true"
            style={{
              backgroundImage:
                "radial-gradient(rgb(255 255 255 / 0.1) 1px, transparent 1px)",
              backgroundSize: compactLayout ? "16px 16px" : "18px 18px",
            }}
          />
          <div className="absolute inset-0 pointer-events-none"
            aria-hidden="true"
            style={{
              background:
                "linear-gradient(180deg, rgb(255 255 255 / 0.035) 0%, transparent 24%, transparent 100%)",
            }}
          />
          <div className="absolute rounded-full pointer-events-none"
            aria-hidden="true"
            style={{
              top: isMobile ? -54 : -86,
              left: isMobile ? -36 : -28,
              width: isMobile ? 180 : 260,
              height: isMobile ? 180 : 260,
              background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.08)} 0%, transparent 72%)`,
              filter: "blur(14px)",
            }}
          />
          <div className="absolute rounded-full pointer-events-none"
            aria-hidden="true"
            style={{
              right: isMobile ? -48 : -72,
              bottom: isMobile ? -62 : -92,
              width: isMobile ? 220 : 320,
              height: isMobile ? 220 : 320,
              background: `radial-gradient(circle, ${withBrandOpacity("secondary", 0.08)} 0%, transparent 72%)`,
              filter: "blur(16px)",
            }}
          />

          <div className="relative z-1"
            style={{
              alignItems: compactLayout ? "flex-start" : "center",
              display: "grid",
              gridTemplateColumns: compactLayout ? "1fr" : "minmax(0, 1fr) auto minmax(0, 1fr)",
              gap: compactLayout ? 12 : 12,
              marginBottom: compactLayout ? 16 : 18,
            }}
          >
            <div style={{
              gridColumn: compactLayout ? "1" : "2",
              justifySelf: "center",
              textAlign: "center",
              width: "100%",
            }}>
              <p className="text-primary type-caption weight-semibold uppercase"
                style={{
                  margin: "0 0 4px",
                  letterSpacing: "0.08em",
                }}
              >
                <LocalizedText text={copy.boardEyebrow} />
              </p>
              <h3 className="text-content type-card-title m-0"
              >
                <LocalizedText text={copy.boardTitle} />
              </h3>
            </div>

            <div className="type-caption weight-semibold"
              style={{
                gridColumn: compactLayout ? "1" : "3",
                width: useStackedStatus ? "100%" : "auto",
                justifySelf: compactLayout ? "stretch" : "end",
                alignSelf: "center",
                padding: "8px 12px",
                borderRadius: "var(--radius-pill)",
                background:
                  activePhase === "rollback"
                    ? `linear-gradient(135deg, ${withBrandOpacity("secondary", 0.18)} 0%, ${withThemeOpacity("surfaceStrong", 0.46)} 100%)`
                    : `linear-gradient(135deg, ${withBrandOpacity("primary", 0.18)} 0%, ${withThemeOpacity("surfaceStrong", 0.46)} 100%)`,
                border: `1px solid ${
                  activePhase === "rollback"
                    ? withBrandOpacity("secondary", 0.36)
                    : withBrandOpacity("primary", 0.28)
                }`,
                color:
                  activePhase === "rollback"
                    ? brandColors.secondary
                    : brandColors.primary,
              }}
            >
              {activePhase === "rollback" ? (
                <LocalizedText text={copy.rollbackPreview} />
              ) : (
                <>
                  <LocalizedText text={copy.activePrefix} />:{" "}
                  <LocalizedText
                    text={
                      mainNodes.find((node) => node.id === activePhase)?.title ??
                      copy.flowFallback
                    }
                  />
                </>
              )}
            </div>
          </div>

          <div className="relative z-1">
            {compactLayout ? (
              <HowItWorksMobileDiagram
                activePhase={activePhase}
                inView={inView}
                singleColumnSupport={viewportWidth < 560}
                copy={copy}
                mainNodes={mainNodes}
                supportNodes={supportNodes}
              />
            ) : (
              <HowItWorksDesktopDiagram
                activePhase={activePhase}
                inView={inView}
                copy={copy}
                mainNodes={mainNodes}
                supportNodes={supportNodes}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
