"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocale } from "@/hooks/useLocale";
import {
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";

const SHOW_SCROLL_OFFSET = 520;

export function ScrollToTopButton() {
  const { locale } = useLocale();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsVisible(window.scrollY > SHOW_SCROLL_OFFSET);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const label = locale === "KH" ? "ត្រឡប់ទៅកំពូល" : "Back to top";

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
      style={{
        position: "fixed",
        right: "clamp(16px, 3vw, 28px)",
        bottom: "clamp(16px, 3vw, 28px)",
        width: "clamp(48px, 3.8vw, 56px)",
        height: "clamp(48px, 3.8vw, 56px)",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        border: `1px solid ${withThemeOpacity("text", 0.08)}`,
        borderRadius: "18px",
        background: `linear-gradient(145deg, ${withThemeOpacity("surfaceStrong", 0.94)} 0%, ${withThemeOpacity("surface", 0.9)} 56%, ${withBrandOpacity("primary", 0.16)} 100%)`,
        color: themeColors.text,
        boxShadow: `0 18px 36px ${withThemeOpacity("shadow", 0.16)}`,
        backdropFilter: "blur(18px)",
        WebkitBackdropFilter: "blur(18px)",
        cursor: "pointer",
        zIndex: 7,
        opacity: isVisible ? 1 : 0,
        pointerEvents: isVisible ? "auto" : "none",
        transform: isVisible
          ? "translate3d(0, 0, 0) scale(1)"
          : "translate3d(0, 18px, 0) scale(0.88)",
        transition:
          "opacity 0.26s ease, transform 0.26s cubic-bezier(.22, 1, .36, 1), box-shadow 0.26s ease",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 8,
          borderRadius: "14px",
          background: `radial-gradient(circle, ${withBrandOpacity("primary", 0.24)} 0%, transparent 74%)`,
          filter: "blur(10px)",
          opacity: isVisible ? 1 : 0,
          transition: "opacity 0.26s ease",
          pointerEvents: "none",
        }}
      />
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "inherit",
          boxShadow: `inset 0 1px 0 ${withThemeOpacity("surface", 0.18)}`,
          pointerEvents: "none",
        }}
      />
      <ArrowUp
        size={20}
        strokeWidth={2.2}
        style={{ position: "relative", zIndex: 1 }}
      />
    </button>
  );
}
