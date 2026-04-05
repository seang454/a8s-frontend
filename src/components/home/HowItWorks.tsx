"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LocalizedText } from "@/components/LocalizedText";
import { HowItWorksDesktopDiagram } from "./HowItWorksDesktopDiagram";
import { HowItWorksMobileDiagram } from "./HowItWorksMobileDiagram";
import { getMainNodes, getSupportNodes, phaseOrder } from "@/data/home/howItWorksData";
import { useInView } from "../../hooks/useInView";
import { useHomeI18n } from "@/hooks/useHomeI18n";
import { useViewportWidth } from "@/hooks/useViewportWidth";
import {
  brandColors,
  createGlassBorder,
  createGlassShadow,
  createGlassSurface,
  withBrandOpacity,
  withThemeOpacity,
  themeColors,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";

export function HowItWorks() {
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

    const intervalId = window.setInterval(() => {
      setFrame((currentFrame) => (currentFrame + 1) % phaseOrder.length);
    }, 3200);

    return () => window.clearInterval(intervalId);
  }, [inView]);

  const activePhase = phaseOrder[frame];

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      style={{
        padding: isMobile ? "72px 20px" : compactLayout ? "76px 32px" : "80px 80px",
        textAlign: "center",
        scrollMarginTop: 96,
        maxWidth: 1320,
        margin: "0 auto",
      }}
    >
      <p
        style={{
          color: brandColors.primary,
          ...typography.eyebrow,
          marginBottom: 8,
          opacity: inView ? 1 : 0,
          transition: "opacity 0.6s",
        }}
      >
        <LocalizedText text={copy.eyebrow} />
      </p>
      <h2
        style={{
          color: themeColors.text,
          ...typography.title,
          margin: "0 0 14px",
          opacity: inView ? 1 : 0,
          transform: inView ? "translateY(0)" : "translateY(20px)",
          transition: "opacity 0.6s 0.1s, transform 0.6s 0.1s",
        }}
      >
        <LocalizedText text={copy.title} />
      </h2>
      <div
        style={{
          position: "relative",
          background: createGlassSurface({
            angle: 156,
            strongOpacity: 0.96,
            surfaceOpacity: 0.9,
            accentOpacity: 0.08,
          }),
          border: createGlassBorder(0.16),
          borderRadius: "var(--radius-xl)",
          padding: compactLayout ? "22px 14px 18px" : "24px 24px 20px",
          overflow: "hidden",
          opacity: inView ? 1 : 0,
          transform: inView ? "scale(1)" : "scale(0.98)",
          transition: "opacity 0.56s cubic-bezier(.16, 1, .3, 1) 0.14s, transform 0.56s cubic-bezier(.16, 1, .3, 1) 0.14s",
          boxShadow: createGlassShadow(0.12),
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            backgroundImage:
              "radial-gradient(rgb(255 255 255 / 0.1) 1px, transparent 1px)",
            backgroundSize: compactLayout ? "16px 16px" : "18px 18px",
            opacity: 0.18,
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background:
              "linear-gradient(180deg, rgb(255 255 255 / 0.035) 0%, transparent 24%, transparent 100%)",
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: isMobile ? -54 : -86,
            left: isMobile ? -36 : -28,
            width: isMobile ? 180 : 260,
            height: isMobile ? 180 : 260,
            borderRadius: "50%",
            background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.08)} 0%, transparent 72%)`,
            filter: "blur(14px)",
            pointerEvents: "none",
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            right: isMobile ? -48 : -72,
            bottom: isMobile ? -62 : -92,
            width: isMobile ? 220 : 320,
            height: isMobile ? 220 : 320,
            borderRadius: "50%",
            background: `radial-gradient(circle, ${withBrandOpacity("secondary", 0.08)} 0%, transparent 72%)`,
            filter: "blur(16px)",
            pointerEvents: "none",
          }}
        />

        <div
          style={{
            position: "relative",
            zIndex: 1,
            display: "flex",
            justifyContent: "space-between",
            alignItems: compactLayout ? "flex-start" : "center",
            flexDirection: compactLayout ? "column" : "row",
            gap: compactLayout ? 12 : 12,
            marginBottom: compactLayout ? 16 : 18,
          }}
        >
          <div style={{ textAlign: "left", width: compactLayout ? "100%" : "auto" }}>
            <p
              style={{
                color: brandColors.primary,
                ...typography.caption,
                fontWeight: fontWeights.semibold,
                margin: "0 0 4px",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              <LocalizedText text={copy.boardEyebrow} />
            </p>
            <h3
              style={{
                color: themeColors.text,
                ...typography.cardTitle,
                margin: 0,
              }}
            >
              <LocalizedText text={copy.boardTitle} />
            </h3>
          </div>

          <div
            style={{
              width: useStackedStatus ? "100%" : "auto",
              alignSelf: compactLayout ? "stretch" : "center",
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
              ...typography.caption,
              fontWeight: fontWeights.semibold,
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

        <div style={{ position: "relative", zIndex: 1 }}>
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
    </section>
  );
}
