"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, SunMoon } from "lucide-react";
import { siteNavigation } from "@/data/siteNavigation";
import { useTheme } from "@/hooks/useTheme";
import {
  brandColors,
  brandGradients,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";

const BRAND_LOGO_SRC = "/logo/Logo.svg";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [viewportWidth, setViewportWidth] = useState(1440);
  const closeDropdownTimerRef = useRef<number | null>(null);
  const { toggleTheme } = useTheme();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 18);
    const handleResize = () => setViewportWidth(window.innerWidth);

    handleScroll();
    handleResize();

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);

      if (closeDropdownTimerRef.current !== null) {
        window.clearTimeout(closeDropdownTimerRef.current);
      }
    };
  }, []);

  const useCompactNavbar = viewportWidth < 1080;
  const showLanguage = viewportWidth >= 760;
  const showSignIn = viewportWidth >= 940;

  const navPillBackground = scrolled
    ? `linear-gradient(180deg, ${withThemeOpacity("navBackground", 0.9)} 0%, ${withThemeOpacity("surface", 0.82)} 100%)`
    : `linear-gradient(180deg, ${withThemeOpacity("navBackground", 0.72)} 0%, ${withThemeOpacity("surface", 0.58)} 100%)`;

  const openMenu = (label: string) => {
    if (closeDropdownTimerRef.current !== null) {
      window.clearTimeout(closeDropdownTimerRef.current);
      closeDropdownTimerRef.current = null;
    }

    setOpenDropdown(label);
  };

  const closeMenu = () => {
    if (closeDropdownTimerRef.current !== null) {
      window.clearTimeout(closeDropdownTimerRef.current);
    }

    closeDropdownTimerRef.current = window.setTimeout(() => {
      setOpenDropdown(null);
      closeDropdownTimerRef.current = null;
    }, 120);
  };

  const baseNavLinkStyle = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: useCompactNavbar ? 42 : 38,
    padding: useCompactNavbar ? "9px 13px" : "6px 14px",
    borderRadius: 16,
    color: themeColors.textMuted,
    textDecoration: "none",
    whiteSpace: "nowrap" as const,
    ...typography.body,
    fontSize: useCompactNavbar ? 14 : 13,
    lineHeight: 1.15,
    fontWeight: fontWeights.semibold,
    transition:
      "color 0.22s ease, background-color 0.22s ease, transform 0.22s ease",
  };

  const renderNavLinks = () => (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: useCompactNavbar ? 4 : 4,
        overflowX: useCompactNavbar ? "auto" : "visible",
        paddingBottom: useCompactNavbar ? 4 : 0,
        scrollbarWidth: "none",
      }}
    >
      {siteNavigation.navbar.map((item, index) => {
        const itemChildren = "children" in item ? item.children : undefined;
        const hasDropdown = Boolean(itemChildren?.length) && !useCompactNavbar;
        const isOpen = openDropdown === item.label;

        if (hasDropdown) {
          return (
            <div
              key={item.label}
              style={{ position: "relative" }}
              onMouseEnter={() => openMenu(item.label)}
              onMouseLeave={closeMenu}
            >
              <Link
                href={item.href}
                aria-haspopup="menu"
                aria-expanded={isOpen}
                style={{
                  ...baseNavLinkStyle,
                  color: isOpen ? themeColors.text : themeColors.textMuted,
                  background: isOpen
                    ? withThemeOpacity("text", 0.08)
                    : "transparent",
                  animation: `nav-drop 0.5s ease ${0.08 + index * 0.06}s both`,
                }}
                onMouseEnter={(event) => {
                  openMenu(item.label);
                  event.currentTarget.style.color = themeColors.text;
                  event.currentTarget.style.background =
                    withThemeOpacity("text", 0.08);
                  event.currentTarget.style.transform = "translateY(-1px)";
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.color = isOpen
                    ? themeColors.text
                    : themeColors.textMuted;
                  event.currentTarget.style.background = isOpen
                    ? withThemeOpacity("text", 0.08)
                    : "transparent";
                  event.currentTarget.style.transform = "translateY(0)";
                }}
              >
                {item.label}
                <ChevronDown
                  size={14}
                  style={{
                    transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                    transition: "transform 0.32s cubic-bezier(.22, 1, .36, 1)",
                  }}
                />
              </Link>

              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  top: "100%",
                  left: 0,
                  right: 0,
                  height: 18,
                }}
              />

              <div
                style={{
                  position: "absolute",
                  top: "calc(100% + 10px)",
                  left: "50%",
                  minWidth: 420,
                  transform: isOpen
                    ? "translateX(-50%) translateY(0) scale(1)"
                    : "translateX(-50%) translateY(14px) scale(0.97)",
                  opacity: isOpen ? 1 : 0,
                  pointerEvents: isOpen ? "auto" : "none",
                  padding: 14,
                  borderRadius: 28,
                  background: `linear-gradient(180deg, ${withThemeOpacity("surfaceStrong", 0.74)} 0%, ${withThemeOpacity("surface", 0.64)} 100%)`,
                  backdropFilter: "blur(34px) saturate(170%)",
                  border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
                  boxShadow:
                    `0 30px 68px ${withThemeOpacity("shadow", 0.28)}, inset 0 1px 0 ${withThemeOpacity("text", 0.16)}, inset 0 -1px 0 ${withBrandOpacity("primary", 0.08)}`,
                  transition:
                    "opacity 0.34s cubic-bezier(.22, 1, .36, 1), transform 0.34s cubic-bezier(.22, 1, .36, 1), box-shadow 0.34s cubic-bezier(.22, 1, .36, 1)",
                  zIndex: 24,
                  overflow: "hidden",
                  transformOrigin: "top center",
                }}
              >
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    inset: 0,
                    pointerEvents: "none",
                    background:
                      `linear-gradient(135deg, ${withThemeOpacity("text", 0.12)} 0%, transparent 32%), radial-gradient(circle at 18% 0%, ${withBrandOpacity("primary", 0.2)} 0%, transparent 38%), radial-gradient(circle at 100% 100%, ${withBrandOpacity("secondary", 0.12)} 0%, transparent 42%)`,
                  }}
                />
                <div
                  style={{
                    position: "relative",
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gap: 10,
                  }}
                >
                  {itemChildren?.map((child) => (
                    <Link
                      key={child.label}
                      href={child.href}
                      style={{
                        display: "block",
                        padding: "14px 16px",
                        borderRadius: 18,
                        textDecoration: "none",
                        background: `linear-gradient(180deg, ${withThemeOpacity("text", 0.06)} 0%, ${withThemeOpacity("text", 0.03)} 100%)`,
                        border: `1px solid ${withThemeOpacity("text", 0.08)}`,
                        backdropFilter: "blur(20px)",
                        boxShadow:
                          `inset 0 1px 0 ${withThemeOpacity("text", 0.08)}`,
                        transition:
                          "transform 0.28s cubic-bezier(.22, 1, .36, 1), background-color 0.28s cubic-bezier(.22, 1, .36, 1), border-color 0.28s cubic-bezier(.22, 1, .36, 1), box-shadow 0.28s cubic-bezier(.22, 1, .36, 1)",
                      }}
                      onMouseEnter={(event) => {
                        event.currentTarget.style.transform =
                          "translateY(-2px)";
                        event.currentTarget.style.background =
                          `linear-gradient(180deg, ${withBrandOpacity("primary", 0.18)} 0%, ${withThemeOpacity("text", 0.05)} 100%)`;
                        event.currentTarget.style.borderColor =
                          withBrandOpacity("primary", 0.26);
                        event.currentTarget.style.boxShadow =
                          `0 14px 28px ${withThemeOpacity("shadow", 0.18)}, inset 0 1px 0 ${withThemeOpacity("text", 0.12)}`;
                      }}
                      onMouseLeave={(event) => {
                        event.currentTarget.style.transform = "translateY(0)";
                        event.currentTarget.style.background =
                          `linear-gradient(180deg, ${withThemeOpacity("text", 0.06)} 0%, ${withThemeOpacity("text", 0.03)} 100%)`;
                        event.currentTarget.style.borderColor =
                          withThemeOpacity("text", 0.08);
                        event.currentTarget.style.boxShadow =
                          `inset 0 1px 0 ${withThemeOpacity("text", 0.08)}`;
                      }}
                    >
                      <span
                        style={{
                          display: "block",
                          color: themeColors.text,
                          ...typography.body,
                          fontWeight: fontWeights.semibold,
                          marginBottom: 4,
                        }}
                      >
                        {child.label}
                      </span>
                      <span
                        style={{
                          display: "block",
                          color: themeColors.textSoft,
                          ...typography.bodySm,
                        }}
                      >
                        {child.description}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          );
        }

        return (
          <Link
            key={item.label}
            href={item.href}
            style={{
              ...baseNavLinkStyle,
              animation: `nav-drop 0.5s ease ${0.08 + index * 0.06}s both`,
            }}
            onMouseEnter={(event) => {
              event.currentTarget.style.color = themeColors.text;
              event.currentTarget.style.background = withThemeOpacity(
                "text",
                0.08,
              );
              event.currentTarget.style.transform = "translateY(-1px)";
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.color = themeColors.textMuted;
              event.currentTarget.style.background = "transparent";
              event.currentTarget.style.transform = "translateY(0)";
            }}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );

  return (
    <nav
      style={{
        position: "fixed",
        top: 18,
        left: 0,
        right: 0,
        width: useCompactNavbar ? "calc(100vw - 20px)" : "80%",
        margin: "0 auto",
        zIndex: 200,
        animation: "nav-drop 0.5s ease both",
      }}
    >
      <div
        style={{
          position: "relative",
          padding: useCompactNavbar ? "12px 14px 10px" : "8px 14px",
          borderRadius: 999,
          background: navPillBackground,
          backdropFilter: "blur(28px)",
          border: `1px solid ${scrolled ? withBrandOpacity("primary", 0.22) : withThemeOpacity("text", 0.08)}`,
          boxShadow:
            `0 22px 60px ${withThemeOpacity("shadow", 0.16)}, inset 0 1px 0 ${withThemeOpacity("text", 0.1)}`,
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 999,
            pointerEvents: "none",
            background:
              `linear-gradient(120deg, ${withThemeOpacity("text", 0.08)} 0%, transparent 28%), radial-gradient(circle at 82% 20%, ${withBrandOpacity("primary", 0.12)} 0%, transparent 26%)`,
          }}
        />

        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: useCompactNavbar ? 14 : 12,
          }}
        >
          <Link
            href="/home"
            style={{
              display: "inline-flex",
              alignItems: "center",
              flexShrink: 0,
              padding: useCompactNavbar ? "0 4px" : "0 4px",
            }}
          >
            <Image
              src={BRAND_LOGO_SRC}
              alt="A8S logo"
              width={useCompactNavbar ? 88 : 92}
              height={40}
              sizes={useCompactNavbar ? "88px" : "92px"}
              style={{
                width: useCompactNavbar ? 88 : 92,
                height: "auto",
                objectFit: "contain",
              }}
            />
          </Link>

          {!useCompactNavbar ? renderNavLinks() : null}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: showLanguage ? 12 : 10,
              marginLeft: "auto",
              flexShrink: 0,
            }}
          >
            <button
              aria-label="Toggle theme"
              onClick={toggleTheme}
              style={{
                width: 40,
                height: 40,
                borderRadius: "50%",
                border: `1px solid ${withThemeOpacity("text", 0.1)}`,
                background: withThemeOpacity("text", 0.04),
                color: themeColors.text,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                transition:
                  "transform 0.2s ease, background-color 0.2s ease, border-color 0.2s ease",
              }}
              onMouseEnter={(event) => {
                event.currentTarget.style.transform = "translateY(-1px)";
                event.currentTarget.style.background = withBrandOpacity(
                  "primary",
                  0.12,
                );
                event.currentTarget.style.borderColor = withBrandOpacity(
                  "primary",
                  0.24,
                );
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.transform = "translateY(0)";
                event.currentTarget.style.background = withThemeOpacity(
                  "text",
                  0.04,
                );
                event.currentTarget.style.borderColor = withThemeOpacity(
                  "text",
                  0.1,
                );
              }}
            >
              <SunMoon size={18} />
            </button>

            {showLanguage ? (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "0 6px",
                  color: themeColors.text,
                  ...typography.body,
                  fontSize: 13,
                  fontWeight: fontWeights.medium,
                  whiteSpace: "nowrap",
                }}
              >
                <span aria-hidden="true">🇬🇧</span>
                EN
              </span>
            ) : null}

            {showSignIn ? (
              <button
                style={{
                  minHeight: 40,
                  padding: useCompactNavbar ? "0 16px" : "0 18px",
                  borderRadius: 18,
                  border: `1px solid ${withBrandOpacity("primary", 0.5)}`,
                  background: withThemeOpacity("surface", 0.18),
                  color: brandColors.primary,
                  ...typography.button,
                  fontSize: 13,
                  lineHeight: 1.1,
                  cursor: "pointer",
                  transition:
                    "transform 0.2s ease, background-color 0.2s ease, border-color 0.2s ease",
                }}
                onMouseEnter={(event) => {
                  event.currentTarget.style.transform = "translateY(-1px)";
                  event.currentTarget.style.background = withBrandOpacity(
                    "primary",
                    0.08,
                  );
                  event.currentTarget.style.borderColor = withBrandOpacity(
                    "primary",
                    0.7,
                  );
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.transform = "translateY(0)";
                  event.currentTarget.style.background = withThemeOpacity(
                    "surface",
                    0.18,
                  );
                  event.currentTarget.style.borderColor = withBrandOpacity(
                    "primary",
                    0.5,
                  );
                }}
              >
                Sign in
              </button>
            ) : null}

            <button
              style={{
                minHeight: 40,
                padding: useCompactNavbar ? "0 18px" : "0 21px",
                borderRadius: 18,
                border: "none",
                background: brandGradients.diagonal,
                color: "#ffffff",
                ...typography.button,
                fontSize: 13,
                lineHeight: 1.1,
                fontWeight: fontWeights.bold,
                cursor: "pointer",
                boxShadow: `0 12px 30px ${withBrandOpacity("primary", 0.34)}`,
                transition: "transform 0.2s ease, box-shadow 0.2s ease",
              }}
              onMouseEnter={(event) => {
                event.currentTarget.style.transform = "translateY(-2px)";
                event.currentTarget.style.boxShadow =
                  `0 18px 38px ${withBrandOpacity("primary", 0.42)}`;
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.transform = "translateY(0)";
                event.currentTarget.style.boxShadow =
                  `0 12px 30px ${withBrandOpacity("primary", 0.34)}`;
              }}
            >
              Get Started
            </button>
          </div>
        </div>

        {useCompactNavbar ? (
          <div
            style={{
              position: "relative",
              marginTop: 12,
              paddingTop: 10,
              borderTop: `1px solid ${withThemeOpacity("text", 0.08)}`,
            }}
          >
            {renderNavLinks()}
          </div>
        ) : null}
      </div>
    </nav>
  );
}
