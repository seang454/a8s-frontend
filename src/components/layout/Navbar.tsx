"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Archive,
  BarChart3,
  ChevronDown,
  Languages,
  Menu,
  Rocket,
  SunMoon,
  Terminal,
  X,
} from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import { useSiteI18n } from "@/hooks/useSiteI18n";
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

const featureMenuIconMap = {
  deployment: Rocket,
  monitoring: BarChart3,
  cli: Terminal,
  "artifact-registry": Archive,
} as const;

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileFeaturesOpen, setMobileFeaturesOpen] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(1440);
  const closeDropdownTimerRef = useRef<number | null>(null);
  const { locale, messages, navigation, toggleLocale } = useSiteI18n();
  const { toggleTheme } = useTheme();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 18);
    const handleResize = () => {
      const nextWidth = window.innerWidth;
      setViewportWidth(nextWidth);

      if (nextWidth >= 900) {
        setMobileMenuOpen(false);
        setMobileFeaturesOpen(false);
      }
    };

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

  const useMobileMenu = viewportWidth < 900;
  const useCompactNavbar = viewportWidth < 1160;
  const useTinyNavbar = viewportWidth < 460;
  const showLanguage = viewportWidth >= 360;
  const showSignIn = viewportWidth >= 940 && !useMobileMenu;
  const navbarControlSize = useMobileMenu ? 38 : 40;
  const restingNavbarWidth = useMobileMenu
    ? "calc(100vw - 16px)"
    : useCompactNavbar
      ? "min(92vw, 1080px)"
      : "80%";
  const navGlassBlur = scrolled
    ? "blur(48px) saturate(180%) brightness(0.58)"
    : "blur(44px) saturate(175%) brightness(0.64)";
  const dropdownGlassBlur = "blur(42px) saturate(175%) brightness(0.64)";
  const navHoverBackground =
    `linear-gradient(90deg, ${withBrandOpacity("primary", 0.1)} 0%, rgb(255 255 255 / 0.06) 50%, ${withBrandOpacity("secondary", 0.1)} 100%)`;
  const navHoverBackgroundStrong =
    `linear-gradient(90deg, ${withBrandOpacity("primary", 0.14)} 0%, rgb(255 255 255 / 0.09) 50%, ${withBrandOpacity("secondary", 0.14)} 100%)`;
  const navGlassBorder = "rgb(255 255 255 / 0.08)";
  const navBrandBorder = withBrandOpacity("primary", 0.2);
  const navMenuTextColor = "rgb(255 255 255 / 0.9)";

  const navPillBackground = scrolled
    ? `linear-gradient(135deg, ${withBrandOpacity("primary", 0.12)} 0%, rgb(255 255 255 / 0.08) 48%, ${withBrandOpacity("secondary", 0.12)} 100%), linear-gradient(180deg, ${withThemeOpacity("background", 0.74)} 0%, ${withThemeOpacity("surfaceStrong", 0.7)} 100%)`
    : `linear-gradient(135deg, ${withBrandOpacity("primary", 0.1)} 0%, rgb(255 255 255 / 0.06) 48%, ${withBrandOpacity("secondary", 0.1)} 100%), linear-gradient(180deg, ${withThemeOpacity("background", 0.66)} 0%, ${withThemeOpacity("surfaceStrong", 0.62)} 100%)`;

  const dropdownGlassBackground =
    `linear-gradient(135deg, ${withBrandOpacity("primary", 0.12)} 0%, rgb(255 255 255 / 0.08) 50%, ${withBrandOpacity("secondary", 0.11)} 100%), linear-gradient(180deg, ${withThemeOpacity("background", 0.78)} 0%, ${withThemeOpacity("surfaceStrong", 0.72)} 100%)`;
  const navBackdropLayerBackground = scrolled
    ? `linear-gradient(180deg, ${withThemeOpacity("background", 0.56)} 0%, ${withThemeOpacity("surfaceStrong", 0.5)} 100%)`
    : `linear-gradient(180deg, ${withThemeOpacity("background", 0.48)} 0%, ${withThemeOpacity("surfaceStrong", 0.44)} 100%)`;
  const dropdownBackdropLayerBackground =
    `linear-gradient(180deg, ${withThemeOpacity("background", 0.58)} 0%, ${withThemeOpacity("surfaceStrong", 0.54)} 100%)`;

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
    borderRadius: "var(--radius-md)",
    color: navMenuTextColor,
    textDecoration: "none",
    whiteSpace: "nowrap" as const,
    ...typography.body,
    fontSize: useCompactNavbar ? 14 : 13,
    lineHeight: 1.15,
    fontWeight: fontWeights.semibold,
    transition:
      "color 0.22s ease, background-color 0.22s ease, transform 0.22s ease",
  };

  const baseMobilePanelButtonStyle = {
    width: "100%",
    minHeight: 48,
    padding: "12px 14px",
    borderRadius: "var(--radius-lg)",
    border: `1px solid ${withThemeOpacity("text", 0.08)}`,
    background: withThemeOpacity("surface", 0.18),
    color: "#ffffff",
    textDecoration: "none",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    ...typography.body,
    fontSize: 14,
    lineHeight: 1.2,
    fontWeight: fontWeights.semibold,
  };

  const renderLanguageSwitcher = (mobile = false) => (
    <button
      type="button"
      aria-label={`${messages.locale.switchLabel}. ${messages.locale.currentLabel} ${locale}`}
      onClick={toggleLocale}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        minHeight: navbarControlSize,
        height: navbarControlSize,
        minWidth: mobile ? 50 : 54,
        padding: mobile ? "0 10px" : "0 10px",
        borderRadius: "var(--radius-lg)",
        border: `1px solid ${withThemeOpacity("text", 0.1)}`,
        background: `linear-gradient(135deg, ${withBrandOpacity("primary", 0.08)} 0%, ${withThemeOpacity("surface", 0.18)} 52%, ${withBrandOpacity("secondary", 0.08)} 100%)`,
        color: "#ffffff",
        cursor: "pointer",
        boxShadow: `inset 0 1px 0 rgb(255 255 255 / 0.05)`,
        transition:
          "transform 0.2s ease, background-color 0.2s ease, border-color 0.2s ease",
      }}
      onMouseEnter={(event) => {
        event.currentTarget.style.transform = "translateY(-1px)";
        event.currentTarget.style.borderColor = withBrandOpacity("primary", 0.26);
      }}
      onMouseLeave={(event) => {
        event.currentTarget.style.transform = "translateY(0)";
        event.currentTarget.style.borderColor = withThemeOpacity("text", 0.1);
      }}
    >
      <Languages size={mobile ? 15 : 14} />
      <span
        style={{
          ...typography.caption,
          fontSize: mobile ? 11 : 11,
          fontWeight: fontWeights.bold,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          whiteSpace: "nowrap",
        }}
      >
        {locale}
      </span>
    </button>
  );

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
      {navigation.navbar.map((item, index) => {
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
                  color: isOpen ? "#ffffff" : navMenuTextColor,
                  background: isOpen ? navHoverBackgroundStrong : "transparent",
                  animation: `nav-drop 0.5s ease ${0.08 + index * 0.06}s both`,
                }}
                onMouseEnter={(event) => {
                  openMenu(item.label);
                  event.currentTarget.style.color = "#ffffff";
                  event.currentTarget.style.background =
                    navHoverBackgroundStrong;
                  event.currentTarget.style.transform = "translateY(-1px)";
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.color = isOpen
                    ? "#ffffff"
                    : navMenuTextColor;
                  event.currentTarget.style.background = isOpen
                    ? navHoverBackgroundStrong
                    : "transparent";
                  event.currentTarget.style.transform = "translateY(0)";
                }}
              >
                <LocalizedText text={item.label} />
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
                  left: 0,
                  minWidth: 620,
                  width: 620,
                  transform: isOpen
                    ? "translateY(0) scale(1)"
                    : "translateY(14px) scale(0.97)",
                  opacity: isOpen ? 1 : 0,
                  pointerEvents: isOpen ? "auto" : "none",
                  padding: 8,
                  borderRadius: "var(--radius-2xl)",
                  background: dropdownGlassBackground,
                  backdropFilter: dropdownGlassBlur,
                  WebkitBackdropFilter: dropdownGlassBlur,
                  border: `1px solid ${navBrandBorder}`,
                  boxShadow:
                    `0 16px 34px ${withThemeOpacity("shadow", 0.16)}, 0 0 0 1px ${withBrandOpacity("primary", 0.05)}, inset 0 1px 0 rgb(255 255 255 / 0.08)`,
                  transition:
                    "opacity 0.34s cubic-bezier(.22, 1, .36, 1), transform 0.34s cubic-bezier(.22, 1, .36, 1), box-shadow 0.34s cubic-bezier(.22, 1, .36, 1)",
                  zIndex: 24,
                  overflow: "hidden",
                  isolation: "isolate",
                  transformOrigin: "top left",
                }}
              >
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    inset: 0,
                    borderRadius: "var(--radius-2xl)",
                    pointerEvents: "none",
                    background: dropdownBackdropLayerBackground,
                    backdropFilter: dropdownGlassBlur,
                    WebkitBackdropFilter: dropdownGlassBlur,
                  }}
                />
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    inset: 0,
                    pointerEvents: "none",
                    background:
                      `linear-gradient(135deg, rgb(255 255 255 / 0.04) 0%, transparent 28%), linear-gradient(180deg, ${withThemeOpacity("background", 0.16)} 0%, transparent 60%), radial-gradient(circle at 14% 0%, ${withBrandOpacity("primary", 0.14)} 0%, transparent 38%), radial-gradient(circle at 100% 100%, ${withBrandOpacity("secondary", 0.1)} 0%, transparent 42%)`,
                  }}
                />
                <div
                  style={{
                    position: "relative",
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gap: 0,
                  }}
                >
                  {itemChildren?.map((child, childIndex) => {
                    const DropdownIcon =
                      child.icon && child.icon in featureMenuIconMap
                        ? featureMenuIconMap[
                            child.icon as keyof typeof featureMenuIconMap
                          ]
                        : Rocket;

                    const isTopRow = childIndex < 2;

                    return (
                      <Link
                        key={child.label}
                        href={child.href}
                        style={{
                          display: "grid",
                          gridTemplateColumns: "72px minmax(0, 1fr)",
                          alignItems: "start",
                          gap: 18,
                          padding: "16px 18px 18px",
                          minHeight: 112,
                          textDecoration: "none",
                          borderBottom: isTopRow
                            ? `1px solid ${withThemeOpacity("text", 0.08)}`
                            : "1px solid transparent",
                          transition:
                            "background-color 0.26s ease, transform 0.26s ease",
                        }}
                        onMouseEnter={(event) => {
                          event.currentTarget.style.transform =
                            "translateY(-1px)";
                          event.currentTarget.style.background =
                            withBrandOpacity("primary", 0.08);
                        }}
                        onMouseLeave={(event) => {
                          event.currentTarget.style.transform = "translateY(0)";
                          event.currentTarget.style.background = "transparent";
                        }}
                      >
                        <div
                          style={{
                            width: 52,
                            height: 52,
                            borderRadius: "var(--radius-lg)",
                            border: `1px solid ${withBrandOpacity("primary", 0.72)}`,
                            background: `linear-gradient(180deg, ${withBrandOpacity("primary", 0.08)} 0%, ${withThemeOpacity("surface", 0.14)} 100%)`,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: brandColors.primary,
                            boxShadow: `inset 0 1px 0 rgb(255 255 255 / 0.04)`,
                          }}
                          >
                            <DropdownIcon size={22} strokeWidth={1.9} />
                          </div>

                        <div>
                          <span
                            style={{
                              display: "block",
                              color: brandColors.primary,
                              ...typography.body,
                              fontSize: 13,
                              lineHeight: 1.15,
                              fontWeight: fontWeights.semibold,
                              marginBottom: 10,
                            }}
                          >
                            <LocalizedText text={child.label} />
                          </span>
                          <span
                            style={{
                              display: "block",
                              color: "rgb(255 255 255 / 0.58)",
                              ...typography.body,
                              fontSize: 14,
                              lineHeight: 1.4,
                              maxWidth: 240,
                            }}
                          >
                            {child.description ? (
                              <LocalizedText text={child.description} />
                            ) : null}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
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
              event.currentTarget.style.color = "#ffffff";
              event.currentTarget.style.background = navHoverBackground;
              event.currentTarget.style.transform = "translateY(-1px)";
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.color = navMenuTextColor;
              event.currentTarget.style.background = "transparent";
              event.currentTarget.style.transform = "translateY(0)";
            }}
          >
            <LocalizedText text={item.label} />
          </Link>
        );
      })}
    </div>
  );

  const renderMobileMenu = () => (
    <div
      style={{
        position: "relative",
        marginTop: 12,
        paddingTop: 12,
        borderTop: `1px solid ${withThemeOpacity("text", 0.08)}`,
        display: "grid",
        gap: 10,
      }}
    >
      {navigation.navbar.map((item) => {
        const itemChildren = "children" in item ? item.children : undefined;
        const hasChildren = Boolean(itemChildren?.length);

        if (hasChildren) {
          return (
            <div key={item.label} style={{ display: "grid", gap: 8 }}>
              <button
                type="button"
                onClick={() => setMobileFeaturesOpen((current) => !current)}
                style={{
                  ...baseMobilePanelButtonStyle,
                  cursor: "pointer",
                }}
              >
                <span>
                  <LocalizedText text={item.label} />
                </span>
                <ChevronDown
                  size={16}
                  style={{
                    transform: mobileFeaturesOpen
                      ? "rotate(180deg)"
                      : "rotate(0deg)",
                    transition:
                      "transform 0.28s cubic-bezier(.22, 1, .36, 1)",
                  }}
                />
              </button>

              <div
                style={{
                  display: "grid",
                  gap: 8,
                  paddingLeft: 10,
                  maxHeight: mobileFeaturesOpen ? 420 : 0,
                  opacity: mobileFeaturesOpen ? 1 : 0,
                  overflow: "hidden",
                  transition:
                    "max-height 0.34s cubic-bezier(.22, 1, .36, 1), opacity 0.24s ease",
                }}
              >
                <Link
                  href={item.href}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setMobileFeaturesOpen(false);
                  }}
                  style={{
                    ...baseMobilePanelButtonStyle,
                    minHeight: 44,
                    padding: "10px 12px",
                    fontSize: 13,
                    background: withBrandOpacity("primary", 0.08),
                    border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
                  }}
                >
                  <span>
                    <LocalizedText text={messages.navbar.allFeatures} />
                  </span>
                </Link>

                {itemChildren?.map((child) => (
                  <Link
                    key={child.label}
                    href={child.href}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setMobileFeaturesOpen(false);
                    }}
                    style={{
                      ...baseMobilePanelButtonStyle,
                      minHeight: 44,
                      padding: "10px 12px",
                      fontSize: 13,
                      background: withThemeOpacity("surface", 0.12),
                    }}
                  >
                    <span>
                      <LocalizedText text={child.label} />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          );
        }

        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={() => setMobileMenuOpen(false)}
            style={baseMobilePanelButtonStyle}
          >
            <span>
              <LocalizedText text={item.label} />
            </span>
          </Link>
        );
      })}

          <div
            style={{
              display: "grid",
              gap: 10,
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              marginTop: 4,
            }}
          >
        <button
          style={{
            minHeight: 44,
            padding: "0 14px",
            borderRadius: "var(--radius-lg)",
            border: `1px solid ${withBrandOpacity("primary", 0.5)}`,
            background: withThemeOpacity("surface", 0.18),
            color: brandColors.primary,
            ...typography.button,
            fontSize: 13,
            lineHeight: 1.1,
            cursor: "pointer",
          }}
        >
          <LocalizedText text={messages.navbar.signIn} />
        </button>
        <button
          style={{
            minHeight: 44,
            padding: "0 14px",
            borderRadius: "var(--radius-lg)",
            border: "none",
            background: brandGradients.diagonal,
            color: "#ffffff",
            ...typography.button,
            fontSize: 13,
            lineHeight: 1.1,
            fontWeight: fontWeights.bold,
            cursor: "pointer",
          }}
        >
          <LocalizedText text={messages.navbar.getStarted} />
        </button>
      </div>
    </div>
  );

  return (
    <nav
      style={{
        position: "fixed",
        top: scrolled ? 0 : 18,
        left: 0,
        right: 0,
        width: scrolled ? "100%" : restingNavbarWidth,
        margin: "0 auto",
        zIndex: 200,
        animation: "nav-drop 0.5s ease both",
        transition:
          "top 0.34s cubic-bezier(.22, 1, .36, 1), width 0.34s cubic-bezier(.22, 1, .36, 1)",
      }}
    >
      <div
        style={{
          position: "relative",
          padding: useMobileMenu
            ? "10px 12px 12px"
            : useCompactNavbar
              ? "12px 14px 10px"
              : "8px 14px",
          borderRadius: scrolled ? 0 : "var(--radius-2xl)",
          background: navPillBackground,
          backdropFilter: navGlassBlur,
          WebkitBackdropFilter: navGlassBlur,
          border: `1px solid ${scrolled ? navBrandBorder : navGlassBorder}`,
          boxShadow:
            `0 12px 26px ${withThemeOpacity("shadow", 0.1)}, 0 0 0 1px ${withBrandOpacity("primary", 0.04)}, inset 0 1px 0 rgb(255 255 255 / 0.08)`,
          overflow: "visible",
          isolation: "isolate",
          transition:
            "border-radius 0.34s cubic-bezier(.22, 1, .36, 1), padding 0.34s cubic-bezier(.22, 1, .36, 1), border-color 0.34s ease, box-shadow 0.34s ease",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: scrolled ? 0 : "var(--radius-2xl)",
            pointerEvents: "none",
            background: navBackdropLayerBackground,
            backdropFilter: navGlassBlur,
            WebkitBackdropFilter: navGlassBlur,
            transition: "border-radius 0.34s cubic-bezier(.22, 1, .36, 1)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: scrolled ? 0 : "var(--radius-2xl)",
            pointerEvents: "none",
            background:
              `linear-gradient(120deg, rgb(255 255 255 / 0.04) 0%, transparent 22%), linear-gradient(180deg, ${withThemeOpacity("background", 0.18)} 0%, transparent 62%), radial-gradient(circle at 84% 18%, ${withBrandOpacity("primary", 0.12)} 0%, transparent 26%), radial-gradient(circle at 0% 100%, ${withBrandOpacity("secondary", 0.08)} 0%, transparent 30%)`,
            transition: "border-radius 0.34s cubic-bezier(.22, 1, .36, 1)",
          }}
        />

        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: useMobileMenu ? 10 : useCompactNavbar ? 14 : 12,
          }}
        >
          <Link
            href="/home"
            style={{
              display: "inline-flex",
              alignItems: "center",
              flexShrink: 0,
              padding: useCompactNavbar ? "4px 8px" : "4px 10px",
            }}
          >
            <Image
              src={BRAND_LOGO_SRC}
              alt="A8S logo"
              width={useMobileMenu ? (useTinyNavbar ? 60 : 68) : useCompactNavbar ? 74 : 80}
              height={40}
              sizes={
                useMobileMenu
                  ? useTinyNavbar
                    ? "60px"
                    : "68px"
                  : useCompactNavbar
                    ? "74px"
                    : "80px"
              }
              style={{
                width: useMobileMenu ? (useTinyNavbar ? 60 : 68) : useCompactNavbar ? 74 : 80,
                height: "auto",
                objectFit: "contain",
              }}
            />
          </Link>

          {!useMobileMenu ? renderNavLinks() : null}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: useMobileMenu ? 7 : showLanguage ? 10 : 10,
              marginLeft: "auto",
              flexShrink: 0,
            }}
          >
            <button
              aria-label={messages.theme.toggleLabel}
              onClick={toggleTheme}
              style={{
                width: navbarControlSize,
                height: navbarControlSize,
                borderRadius: "var(--radius-lg)",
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

            {showLanguage ? renderLanguageSwitcher() : null}

            {showSignIn ? (
              <button
                style={{
                  minHeight: 40,
                  padding: useCompactNavbar ? "0 16px" : "0 18px",
                  borderRadius: "var(--radius-lg)",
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
                <LocalizedText text={messages.navbar.signIn} />
              </button>
            ) : null}

            {!useMobileMenu ? (
              <button
                style={{
                  minHeight: 40,
                  padding: useCompactNavbar ? "0 18px" : "0 21px",
                  borderRadius: "var(--radius-lg)",
                  border: "none",
                  background: brandGradients.diagonal,
                  color: "#ffffff",
                  ...typography.button,
                  fontSize: 13,
                  lineHeight: 1.1,
                  fontWeight: fontWeights.bold,
                  cursor: "pointer",
                  boxShadow: `0 6px 14px ${withBrandOpacity("primary", 0.18)}`,
                  transition: "transform 0.2s ease, box-shadow 0.2s ease",
                }}
                onMouseEnter={(event) => {
                  event.currentTarget.style.transform = "translateY(-2px)";
                  event.currentTarget.style.boxShadow =
                    `0 10px 22px ${withBrandOpacity("primary", 0.24)}`;
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.transform = "translateY(0)";
                  event.currentTarget.style.boxShadow =
                    `0 6px 14px ${withBrandOpacity("primary", 0.18)}`;
                }}
              >
                <LocalizedText text={messages.navbar.getStarted} />
              </button>
            ) : (
              <button
                type="button"
                aria-label={
                  mobileMenuOpen
                    ? messages.navbar.closeMenu
                    : messages.navbar.openMenu
                }
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((current) => !current)}
                style={{
                  width: navbarControlSize,
                  height: navbarControlSize,
                  borderRadius: "var(--radius-lg)",
                  border: `1px solid ${withThemeOpacity("text", 0.1)}`,
                  background: withThemeOpacity("surface", 0.2),
                  color: "#ffffff",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            )}
          </div>
        </div>

        {useMobileMenu && mobileMenuOpen ? renderMobileMenu() : null}
      </div>
    </nav>
  );
}
