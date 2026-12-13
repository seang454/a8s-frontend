"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocale } from "@/hooks/useLocale";
import {
  createGlassBorder,
  createGlassSurface,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { borderRadius } from "@/styles/border";

const SHOW_SCROLL_OFFSET = 520;

export function ScrollToTopButton() {
  const { locale } = useLocale();
  const [isVisible, setIsVisible] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);

  useEffect(() => {
    let scrollFrameId = 0;
    const handleScroll = () => {
      if (scrollFrameId) {
        return;
      }

      scrollFrameId = window.requestAnimationFrame(() => {
        scrollFrameId = 0;
        setIsVisible(window.scrollY > SHOW_SCROLL_OFFSET);
      });
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      if (scrollFrameId) {
        window.cancelAnimationFrame(scrollFrameId);
      }
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const label = locale === "KH" ? "ត្រឡប់ទៅកំពូល" : "Back to top";
  const visibleScale = isInteracting ? 1.06 : 1;

  return (
    <button
      className="fixed w-[clamp(48px,3.8vw,56px)] h-[clamp(48px,3.8vw,56px)] inline-flex items-center justify-center rounded-full text-content cursor-pointer z-7 overflow-hidden"
      type="button"
      aria-label={label}
      title={label}
      onBlur={() => {
        setIsInteracting(false);
      }}
      onFocus={() => {
        setIsInteracting(true);
      }}
      onMouseEnter={() => {
        setIsInteracting(true);
      }}
      onMouseLeave={() => {
        setIsInteracting(false);
      }}
      onClick={() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
      style={{
        right: "clamp(16px, 3vw, 28px)",
        bottom: "clamp(16px, 3vw, 28px)",
        border: createGlassBorder(isInteracting ? 0.26 : 0.16),
        background: createGlassSurface({
          angle: 145,
          strongOpacity: 0.62,
          surfaceOpacity: 0.42,
          accentOpacity: isInteracting ? 0.24 : 0.14,
          accentStop: 100,
        }),
        boxShadow: isInteracting
          ? `0 24px 48px ${withThemeOpacity("shadow", 0.2)}, 0 0 0 1px ${withThemeOpacity("surfaceStrong", 0.14)} inset, 0 0 34px ${withBrandOpacity("primary", 0.18)}`
          : `0 18px 36px ${withThemeOpacity("shadow", 0.14)}, 0 0 0 1px ${withThemeOpacity("surfaceStrong", 0.12)} inset`,
        backdropFilter: "blur(4px) saturate(1.14)",
        WebkitBackdropFilter: "blur(4px) saturate(1.14)",
        opacity: isVisible ? 1 : 0,
        pointerEvents: isVisible ? "auto" : "none",
        transform: isVisible
          ? `translate3d(0, ${isInteracting ? "-2px" : "0"}, 0) scale(${visibleScale})`
          : "translate3d(0, 18px, 0) scale(0.88)",
        transition:
          "opacity 0.26s ease, transform 0.26s cubic-bezier(.22, 1, .36, 1), box-shadow 0.26s ease, border-color 0.26s ease, background 0.26s ease",
        borderRadius: borderRadius.lg,
      }}
    >
      <span
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          background:
            "linear-gradient(135deg, rgb(255 255 255 / .26) 0%, transparent 42%, rgb(255 255 255 / .08) 100%)",
          opacity: isVisible ? (isInteracting ? 0.72 : 0.52) : 0,
          transition: "opacity 0.26s ease",
        }}
      />
      <span
        className="absolute inset-2.25 rounded-3.5 pointer-events-none"
        aria-hidden="true"
        style={{
          background: `radial-gradient(circle, ${withBrandOpacity("primary", isInteracting ? 0.34 : 0.22)} 0%, transparent 72%)`,
          filter: "blur(4px)",
          opacity: isVisible ? 0.92 : 0,
          transition: "opacity 0.26s ease",
        }}
      />
      <span
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          borderRadius: "inherit",
          boxShadow: `inset 0 1px 0 ${withThemeOpacity("surfaceStrong", 0.34)}, inset 0 -16px 28px ${withThemeOpacity("shadow", 0.08)}`,
        }}
      />
      <ArrowUp
        className="relative z-1"
        size={20}
        strokeWidth={2.35}
        style={{
          color: isInteracting ? "var(--primary)" : "currentColor",
          filter: isInteracting
            ? `drop-shadow(0 0 10px ${withBrandOpacity("primary", 0.34)})`
            : undefined,
          transition: "color 0.26s ease, filter 0.26s ease",
        }}
      />
    </button>
  );
}
