"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  Archive,
  BarChart3,
  ChevronDown,
  LayoutDashboard,
  Languages,
  LoaderCircle,
  LogOut,
  Menu,
  Rocket,
  Settings,
  SunMoon,
  Terminal,
  User,
  X,
} from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useSiteI18n } from "@/hooks/useSiteI18n";
import { authClient, signInWithKeycloak, signOutCompletely } from "@/lib/auth-client";
import { getPublicAssetUrl } from "@/lib/assets";
import {
  resetAuthUiState,
  setAuthUiErrorBanner,
  setAuthUiFlowStatus,
  setAuthUiPostLoginSyncStatus,
  setAuthUiRedirectTo,
} from "@/store/slices/auth-ui-slice";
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
const BRAND_LOGO_RATIO = 1375 / 654;

const featureMenuIconMap = {
  deployment: Rocket,
  monitoring: BarChart3,
  cli: Terminal,
  "artifact-registry": Archive,
} as const;

const featureMenuHashes = new Set([
  "#features",
  "#feature-deployment",
  "#feature-monitoring",
  "#how-it-works",
]);

function getUserInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
    .slice(0, 2);
}

export function Navbar() {
  const dispatch = useAppDispatch();
  const [scrolled, setScrolled] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileFeaturesOpen, setMobileFeaturesOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [hoveredNavItem, setHoveredNavItem] = useState<string | null>(null);
  const [currentHash, setCurrentHash] = useState("");
  const [viewportWidth, setViewportWidth] = useState(1440);
  const closeDropdownTimerRef = useRef<number | null>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname();
  const router = useRouter();
  const [isAuthActionPending, startAuthTransition] = useTransition();
  const { locale, messages, navigation, toggleLocale } = useSiteI18n();
  const { theme, toggleTheme } = useTheme();
  const { data: session, isPending: sessionPending } = authClient.useSession();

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
    const handleHashChange = () => setCurrentHash(window.location.hash);

    handleScroll();
    handleResize();
    handleHashChange();

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);
    window.addEventListener("hashchange", handleHashChange);
    window.addEventListener("popstate", handleHashChange);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("hashchange", handleHashChange);
      window.removeEventListener("popstate", handleHashChange);

      if (closeDropdownTimerRef.current !== null) {
        window.clearTimeout(closeDropdownTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!session?.user?.id) {
      return;
    }

    router.prefetch("/dashboard");
    router.prefetch("/profile");
    router.prefetch("/settings");
  }, [router, session?.user?.id]);

  useEffect(() => {
    if (!profileMenuOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (
        profileMenuRef.current
        && !profileMenuRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setProfileMenuOpen(false);
      }
    };

    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [profileMenuOpen]);

  const useMobileMenu = viewportWidth < 900;
  const useCompactNavbar = viewportWidth < 1160;
  const useTinyNavbar = viewportWidth < 460;
  const showLanguage = viewportWidth >= 360;
  const showSecondaryAuthAction = viewportWidth >= 940 && !useMobileMenu;
  const navbarControlSize = useMobileMenu ? 38 : 40;
  const brandLogoWidth = useMobileMenu ? (useTinyNavbar ? 60 : 68) : useCompactNavbar ? 74 : 80;
  const brandLogoHeight = Math.round(brandLogoWidth / BRAND_LOGO_RATIO);
  const isLightTheme = theme === "light";
  const isAuthenticated = Boolean(session);
  const isAuthBusy = sessionPending || isAuthActionPending;
  const restingNavbarWidth = useMobileMenu
    ? "calc(100vw - 16px)"
    : useCompactNavbar
      ? "min(92vw, 1080px)"
      : "80%";
  const navGlassBlur = isLightTheme
    ? scrolled
      ? "blur(42px) saturate(165%)"
      : "blur(38px) saturate(160%)"
    : scrolled
      ? "blur(48px) saturate(180%) brightness(0.58)"
      : "blur(44px) saturate(175%) brightness(0.64)";
  const dropdownGlassBlur = isLightTheme
    ? "blur(38px) saturate(160%)"
    : "blur(42px) saturate(175%) brightness(0.64)";
  const navHoverBackgroundStrong = isLightTheme
    ? `linear-gradient(90deg, ${withBrandOpacity("primary", 0.16)} 0%, ${withThemeOpacity("surface", 0.96)} 50%, ${withBrandOpacity("secondary", 0.15)} 100%)`
    : `linear-gradient(90deg, ${withBrandOpacity("primary", 0.14)} 0%, rgb(255 255 255 / 0.09) 50%, ${withBrandOpacity("secondary", 0.14)} 100%)`;
  const navGlassBorder = isLightTheme
    ? withThemeOpacity("text", 0.08)
    : "rgb(255 255 255 / 0.08)";
  const navBrandBorder = withBrandOpacity("primary", isLightTheme ? 0.24 : 0.2);
  const navMenuTextColor = isLightTheme
    ? themeColors.text
    : "rgb(255 255 255 / 0.9)";
  const navActiveTextColor = isLightTheme ? themeColors.text : "#ffffff";
  const navMutedTextColor = isLightTheme
    ? withThemeOpacity("text", 0.62)
    : "rgb(255 255 255 / 0.58)";
  const navInsetHighlight = isLightTheme
    ? `inset 0 1px 0 ${withThemeOpacity("surface", 0.92)}`
    : "inset 0 1px 0 rgb(255 255 255 / 0.08)";
  const navLinkIdleBorder = "transparent";
  const navLinkActiveBorder = withBrandOpacity("primary", isLightTheme ? 0.28 : 0.22);
  const navLinkActiveShadow = isLightTheme
    ? `0 14px 28px ${withThemeOpacity("shadow", 0.1)}, 0 0 0 1px ${withBrandOpacity("primary", 0.08)}, inset 0 1px 0 ${withThemeOpacity("surface", 0.98)}`
    : `0 14px 30px ${withThemeOpacity("shadow", 0.18)}, 0 0 0 1px ${withBrandOpacity("primary", 0.08)}, inset 0 1px 0 rgb(255 255 255 / 0.08)`;
  const navIndicatorWidth = useCompactNavbar ? 26 : 30;
  const navIndicatorHeight = 2;
  const navPillBackground = scrolled
    ? isLightTheme
      ? `linear-gradient(135deg, ${withBrandOpacity("primary", 0.12)} 0%, ${withThemeOpacity("surface", 0.96)} 48%, ${withBrandOpacity("secondary", 0.1)} 100%), linear-gradient(180deg, ${withThemeOpacity("surface", 0.94)} 0%, ${withThemeOpacity("surfaceStrong", 0.88)} 100%)`
      : `linear-gradient(135deg, ${withBrandOpacity("primary", 0.12)} 0%, rgb(255 255 255 / 0.08) 48%, ${withBrandOpacity("secondary", 0.12)} 100%), linear-gradient(180deg, ${withThemeOpacity("background", 0.74)} 0%, ${withThemeOpacity("surfaceStrong", 0.7)} 100%)`
    : isLightTheme
      ? `linear-gradient(135deg, ${withBrandOpacity("primary", 0.1)} 0%, ${withThemeOpacity("surface", 0.94)} 48%, ${withBrandOpacity("secondary", 0.08)} 100%), linear-gradient(180deg, ${withThemeOpacity("surface", 0.9)} 0%, ${withThemeOpacity("surfaceStrong", 0.82)} 100%)`
      : `linear-gradient(135deg, ${withBrandOpacity("primary", 0.1)} 0%, rgb(255 255 255 / 0.06) 48%, ${withBrandOpacity("secondary", 0.1)} 100%), linear-gradient(180deg, ${withThemeOpacity("background", 0.66)} 0%, ${withThemeOpacity("surfaceStrong", 0.62)} 100%)`;

  const dropdownGlassBackground = isLightTheme
    ? `linear-gradient(135deg, ${withBrandOpacity("primary", 0.12)} 0%, ${withThemeOpacity("surface", 0.96)} 50%, ${withBrandOpacity("secondary", 0.11)} 100%), linear-gradient(180deg, ${withThemeOpacity("surface", 0.95)} 0%, ${withThemeOpacity("surfaceStrong", 0.88)} 100%)`
    : `linear-gradient(135deg, ${withBrandOpacity("primary", 0.12)} 0%, rgb(255 255 255 / 0.08) 50%, ${withBrandOpacity("secondary", 0.11)} 100%), linear-gradient(180deg, ${withThemeOpacity("background", 0.78)} 0%, ${withThemeOpacity("surfaceStrong", 0.72)} 100%)`;
  const navBackdropLayerBackground = scrolled
    ? isLightTheme
      ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.76)} 0%, ${withThemeOpacity("surfaceStrong", 0.68)} 100%)`
      : `linear-gradient(180deg, ${withThemeOpacity("background", 0.56)} 0%, ${withThemeOpacity("surfaceStrong", 0.5)} 100%)`
    : isLightTheme
      ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.7)} 0%, ${withThemeOpacity("surfaceStrong", 0.62)} 100%)`
      : `linear-gradient(180deg, ${withThemeOpacity("background", 0.48)} 0%, ${withThemeOpacity("surfaceStrong", 0.44)} 100%)`;
  const dropdownBackdropLayerBackground = isLightTheme
    ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.78)} 0%, ${withThemeOpacity("surfaceStrong", 0.7)} 100%)`
    : `linear-gradient(180deg, ${withThemeOpacity("background", 0.58)} 0%, ${withThemeOpacity("surfaceStrong", 0.54)} 100%)`;
  const profileMenuWidth = useCompactNavbar ? 272 : 296;
  const profileDisplayName = session?.user.name || session?.user.email?.split("@")[0] || "A8S User";
  const profileEmail = session?.user.email || "Signed in with Keycloak";
  const profileImage = session?.user.image || null;
  const profileInitials = getUserInitials(profileDisplayName) || "A8";
  const profileChipBackground = isLightTheme
    ? `linear-gradient(135deg, ${withBrandOpacity("primary", 0.1)} 0%, ${withThemeOpacity("surface", 0.94)} 52%, ${withBrandOpacity("secondary", 0.08)} 100%)`
    : `linear-gradient(135deg, ${withBrandOpacity("primary", 0.12)} 0%, ${withThemeOpacity("surface", 0.18)} 52%, ${withBrandOpacity("secondary", 0.12)} 100%)`;
  const profileChipBorder = withBrandOpacity("primary", isLightTheme ? 0.28 : 0.22);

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
    position: "relative" as const,
    overflow: "hidden" as const,
    isolation: "isolate" as const,
    minHeight: useCompactNavbar ? 42 : 38,
    padding: useCompactNavbar ? "9px 13px" : "6px 14px",
    borderRadius: "var(--radius-md)",
    border: `1px solid ${navLinkIdleBorder}`,
    color: navMenuTextColor,
    textDecoration: "none",
    whiteSpace: "nowrap" as const,
    ...typography.body,
    fontSize: 14,
    lineHeight: 1.15,
    fontWeight: fontWeights.semibold,
    transition:
      "color 0.26s ease, background 0.26s ease, border-color 0.26s ease, box-shadow 0.26s ease, transform 0.26s ease",
  };

  const matchesHref = (href: string) => {
    const [hrefPath, hrefHash] = href.split("#");
    const normalizedPath = hrefPath || "/home";
    const samePath = pathname === normalizedPath;

    if (!samePath) {
      return false;
    }

    if (!hrefHash) {
      return true;
    }

    if (hrefHash === "features") {
      return currentHash === "#features" || currentHash.startsWith("#feature-");
    }

    return currentHash === `#${hrefHash}`;
  };

  const getNavItemActiveState = (
    href: string,
    children?: { href: string }[],
  ) => {
    const [hrefPath, hrefHash] = href.split("#");

    if (
      pathname === "/home" &&
      ((hrefPath === "/home" && hrefHash === "features")
        || Boolean(children?.some((child) => child.href.startsWith("/home#")))) &&
      featureMenuHashes.has(currentHash)
    ) {
      return true;
    }

    return matchesHref(href) || Boolean(children?.some((child) => matchesHref(child.href)));
  };
  const syncHashFromHref = (href: string) => {
    const [, hrefHash] = href.split("#");
    setCurrentHash(hrefHash ? `#${hrefHash}` : "");
  };

  const handleProjectNavigation = () => {
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
    router.push("/dashboard");
  };

  const handleProfileNavigation = () => {
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
    router.push("/profile");
  };

  const handleSettingsNavigation = () => {
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
    router.push("/settings");
  };

  const handleSignIn = (callbackURL = "/dashboard") => {
    setProfileMenuOpen(false);
    startAuthTransition(async () => {
      dispatch(setAuthUiRedirectTo(callbackURL));
      dispatch(setAuthUiErrorBanner(null));
      dispatch(setAuthUiPostLoginSyncStatus("idle"));
      dispatch(setAuthUiFlowStatus("signing-in"));
      await signInWithKeycloak(callbackURL);
    });
  };

  const handleSignOut = () => {
    setProfileMenuOpen(false);
    startAuthTransition(async () => {
      setMobileMenuOpen(false);
      dispatch(resetAuthUiState());
      dispatch(setAuthUiPostLoginSyncStatus("idle"));
      dispatch(setAuthUiFlowStatus("signing-out"));
      await signOutCompletely("/home");
    });
  };

  const baseMobilePanelButtonStyle = {
    width: "100%",
    minHeight: 48,
    padding: "12px 14px",
    borderRadius: "var(--radius-lg)",
    border: `1px solid ${withThemeOpacity("text", 0.08)}`,
    background: isLightTheme
      ? `linear-gradient(135deg, ${withThemeOpacity("surface", 0.92)} 0%, ${withThemeOpacity("surfaceStrong", 0.78)} 100%)`
      : withThemeOpacity("surface", 0.18),
    color: isLightTheme ? themeColors.text : "#ffffff",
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
        background: isLightTheme
          ? `linear-gradient(135deg, ${withBrandOpacity("primary", 0.12)} 0%, ${withThemeOpacity("surface", 0.94)} 52%, ${withBrandOpacity("secondary", 0.1)} 100%)`
          : `linear-gradient(135deg, ${withBrandOpacity("primary", 0.08)} 0%, ${withThemeOpacity("surface", 0.18)} 52%, ${withBrandOpacity("secondary", 0.08)} 100%)`,
        color: isLightTheme ? themeColors.text : "#ffffff",
        cursor: "pointer",
        boxShadow: isLightTheme
          ? `0 8px 18px ${withThemeOpacity("shadow", 0.08)}, inset 0 1px 0 ${withThemeOpacity("surface", 0.96)}`
          : `inset 0 1px 0 rgb(255 255 255 / 0.05)`,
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
        const isActive = getNavItemActiveState(item.href, itemChildren);
        const isOpen = openDropdown === item.label;
        const isHovered = hoveredNavItem === item.label || isOpen;
        const isHighlighted = isActive || isHovered;
        const navItemBackground = "transparent";
        const navItemBorderColor = "transparent";
        const navItemShadow = "none";
        const navItemTransform = isHighlighted
          ? isActive
            ? "translateY(-2px)"
            : "translateY(-1px)"
          : "translateY(0)";

        if (hasDropdown) {
          return (
            <div
              key={item.label}
              style={{ position: "relative" }}
              onMouseEnter={() => {
                setHoveredNavItem(item.label);
                openMenu(item.label);
              }}
              onMouseLeave={() => {
                setHoveredNavItem(null);
                closeMenu();
              }}
            >
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={isOpen}
                style={{
                  ...baseNavLinkStyle,
                  appearance: "none",
                  color: isHighlighted ? navActiveTextColor : navMenuTextColor,
                  background: navItemBackground,
                  borderColor: navItemBorderColor,
                  boxShadow: navItemShadow,
                  transform: navItemTransform,
                  animation: `nav-drop 0.5s ease ${0.08 + index * 0.06}s both`,
                  cursor: "default",
                }}
                onMouseEnter={() => {
                  setHoveredNavItem(item.label);
                  openMenu(item.label);
                }}
                onMouseLeave={() => {
                  if (!isOpen) {
                    setHoveredNavItem((current) =>
                      current === item.label ? null : current,
                    );
                  }
                }}
                onFocus={() => {
                  setHoveredNavItem(item.label);
                  openMenu(item.label);
                }}
                onBlur={() => {
                  setHoveredNavItem((current) =>
                    current === item.label ? null : current,
                  );
                  closeMenu();
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: "50%",
                    bottom: 5,
                    width: navIndicatorWidth,
                    height: navIndicatorHeight,
                    borderRadius: 999,
                    background: brandGradients.horizontal,
                    opacity: isHighlighted ? 0.95 : 0,
                    transform: isActive
                      ? "translateX(-50%) scaleX(1)"
                      : isHovered
                        ? "translateX(-50%) scaleX(0.82)"
                        : "translateX(-50%) scaleX(0.2)",
                    transformOrigin: "center",
                    transition:
                      "opacity 0.24s ease, transform 0.42s cubic-bezier(.19, 1, .22, 1)",
                  }}
                />
                <span
                  style={{
                    position: "relative",
                    zIndex: 1,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    letterSpacing: isActive ? "-0.02em" : "0em",
                    transition: "letter-spacing 0.26s ease",
                  }}
                >
                  <LocalizedText text={item.label} />
                  <ChevronDown
                    size={14}
                    style={{
                      transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                      transition:
                        "transform 0.32s cubic-bezier(.22, 1, .36, 1), opacity 0.26s ease",
                      opacity: isHighlighted ? 1 : 0.82,
                    }}
                  />
                </span>
              </button>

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
                    `0 16px 34px ${withThemeOpacity("shadow", isLightTheme ? 0.12 : 0.16)}, 0 0 0 1px ${withBrandOpacity("primary", 0.05)}, ${navInsetHighlight}`,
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
                      isLightTheme
                        ? `linear-gradient(135deg, ${withThemeOpacity("surface", 0.74)} 0%, transparent 28%), linear-gradient(180deg, ${withThemeOpacity("surface", 0.2)} 0%, transparent 60%), radial-gradient(circle at 14% 0%, ${withBrandOpacity("primary", 0.16)} 0%, transparent 38%), radial-gradient(circle at 100% 100%, ${withBrandOpacity("secondary", 0.12)} 0%, transparent 42%)`
                        : `linear-gradient(135deg, rgb(255 255 255 / 0.04) 0%, transparent 28%), linear-gradient(180deg, ${withThemeOpacity("background", 0.16)} 0%, transparent 60%), radial-gradient(circle at 14% 0%, ${withBrandOpacity("primary", 0.14)} 0%, transparent 38%), radial-gradient(circle at 100% 100%, ${withBrandOpacity("secondary", 0.1)} 0%, transparent 42%)`,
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
                    const childIsActive = matchesHref(child.href);

                    return (
                      <Link
                        key={child.label}
                        href={child.href}
                        onClick={() => syncHashFromHref(child.href)}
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
                          background: childIsActive
                            ? withBrandOpacity("primary", isLightTheme ? 0.12 : 0.1)
                            : "transparent",
                          transition:
                            "background-color 0.26s ease, transform 0.26s ease, box-shadow 0.26s ease",
                          boxShadow: childIsActive
                            ? `inset 0 0 0 1px ${withBrandOpacity("primary", 0.14)}`
                            : "none",
                        }}
                        onMouseEnter={(event) => {
                          event.currentTarget.style.transform =
                            "translateY(-1px)";
                          event.currentTarget.style.background =
                            withBrandOpacity("primary", 0.08);
                        }}
                        onMouseLeave={(event) => {
                          event.currentTarget.style.transform = "translateY(0)";
                          event.currentTarget.style.background = childIsActive
                            ? withBrandOpacity("primary", isLightTheme ? 0.12 : 0.1)
                            : "transparent";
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
                            boxShadow: isLightTheme
                              ? `0 8px 16px ${withThemeOpacity("shadow", 0.08)}, inset 0 1px 0 ${withThemeOpacity("surface", 0.96)}`
                              : `inset 0 1px 0 rgb(255 255 255 / 0.04)`,
                            transform: childIsActive ? "translateY(-1px)" : "translateY(0)",
                            transition: "transform 0.26s ease, box-shadow 0.26s ease, border-color 0.26s ease",
                          }}
                          >
                            <DropdownIcon size={22} strokeWidth={1.9} />
                          </div>

                        <div>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 8,
                              flexWrap: "wrap",
                              color: childIsActive ? themeColors.text : brandColors.primary,
                              ...typography.body,
                              fontSize: 13,
                              lineHeight: 1.15,
                              fontWeight: fontWeights.semibold,
                              marginBottom: 10,
                            }}
                          >
                            <LocalizedText text={child.label} />
                            {child.badge ? (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  padding: "3px 8px",
                                  borderRadius: 999,
                                  border: `1px solid ${withBrandOpacity("primary", 0.2)}`,
                                  background: withBrandOpacity("primary", 0.08),
                                  color: brandColors.primary,
                                  ...typography.caption,
                                  fontSize: 10.5,
                                  fontWeight: fontWeights.bold,
                                  letterSpacing: "0.08em",
                                  textTransform: "uppercase",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {child.badge}
                              </span>
                            ) : null}
                          </span>
                          <span
                            style={{
                              display: "block",
                              color: navMutedTextColor,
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
            onClick={() => syncHashFromHref(item.href)}
            style={{
              ...baseNavLinkStyle,
              color: isHighlighted ? navActiveTextColor : navMenuTextColor,
              background: navItemBackground,
              borderColor: navItemBorderColor,
              boxShadow: navItemShadow,
              transform: navItemTransform,
              animation: `nav-drop 0.5s ease ${0.08 + index * 0.06}s both`,
            }}
            onMouseEnter={() => {
              setHoveredNavItem(item.label);
            }}
            onMouseLeave={() => {
              setHoveredNavItem((current) =>
                current === item.label ? null : current,
              );
            }}
          >
            <span
              aria-hidden="true"
              style={{
                position: "absolute",
                left: "50%",
                bottom: 5,
                width: navIndicatorWidth,
                height: navIndicatorHeight,
                borderRadius: 999,
                background: brandGradients.horizontal,
                opacity: isHighlighted ? 0.95 : 0,
                transform: isActive
                  ? "translateX(-50%) scaleX(1)"
                  : isHovered
                    ? "translateX(-50%) scaleX(0.82)"
                    : "translateX(-50%) scaleX(0.2)",
                transformOrigin: "center",
                transition:
                  "opacity 0.24s ease, transform 0.42s cubic-bezier(.19, 1, .22, 1)",
              }}
            />
            <span
              style={{
                position: "relative",
                zIndex: 1,
                letterSpacing: isActive ? "-0.02em" : "0em",
                transition: "letter-spacing 0.26s ease",
              }}
            >
              <LocalizedText text={item.label} />
            </span>
          </Link>
        );
      })}
    </div>
  );

  const renderProfileMenu = () => (
    <div
      ref={profileMenuRef}
      style={{
        position: "relative",
      }}
    >
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={profileMenuOpen}
        aria-label={`${profileDisplayName} account menu`}
        onClick={() => {
          setOpenDropdown(null);
          setProfileMenuOpen((current) => !current);
        }}
        disabled={isAuthBusy}
        style={{
          width: 42,
          height: 42,
          padding: 0,
          borderRadius: 999,
          border: `1px solid ${profileChipBorder}`,
          background: profileChipBackground,
          color: isLightTheme ? themeColors.text : "#ffffff",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: isAuthBusy ? "wait" : "pointer",
          boxShadow: isLightTheme
            ? `0 10px 22px ${withThemeOpacity("shadow", 0.08)}, inset 0 1px 0 ${withThemeOpacity("surface", 0.98)}`
            : `0 10px 24px ${withThemeOpacity("shadow", 0.16)}, inset 0 1px 0 rgb(255 255 255 / 0.06)`,
          transition:
            "transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease",
          opacity: isAuthBusy ? 0.84 : 1,
        }}
        onMouseEnter={(event) => {
          if (isAuthBusy) {
            return;
          }

          event.currentTarget.style.transform = "translateY(-1px)";
          event.currentTarget.style.borderColor = withBrandOpacity("primary", 0.42);
          event.currentTarget.style.boxShadow = isLightTheme
            ? `0 12px 24px ${withThemeOpacity("shadow", 0.1)}, inset 0 1px 0 ${withThemeOpacity("surface", 0.98)}`
            : `0 12px 26px ${withThemeOpacity("shadow", 0.18)}, inset 0 1px 0 rgb(255 255 255 / 0.06)`;
        }}
        onMouseLeave={(event) => {
          event.currentTarget.style.transform = "translateY(0)";
          event.currentTarget.style.borderColor = profileChipBorder;
          event.currentTarget.style.boxShadow = isLightTheme
            ? `0 10px 22px ${withThemeOpacity("shadow", 0.08)}, inset 0 1px 0 ${withThemeOpacity("surface", 0.98)}`
            : `0 10px 24px ${withThemeOpacity("shadow", 0.16)}, inset 0 1px 0 rgb(255 255 255 / 0.06)`;
        }}
      >
        <span
          style={{
            width: 34,
            height: 34,
            borderRadius: 999,
            display: "grid",
            placeItems: "center",
            overflow: "hidden",
            flexShrink: 0,
            backgroundImage: profileImage
              ? `url(${profileImage})`
              : `linear-gradient(135deg, ${brandColors.primary}, ${brandColors.secondary})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            color: "#ffffff",
            ...typography.caption,
            fontWeight: fontWeights.bold,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          {profileImage ? null : profileInitials}
        </span>
      </button>

      <div
        style={{
          position: "absolute",
          top: "calc(100% + 12px)",
          right: 0,
          width: profileMenuWidth,
          transform: profileMenuOpen
            ? "translateY(0) scale(1)"
            : "translateY(10px) scale(0.97)",
          opacity: profileMenuOpen ? 1 : 0,
          pointerEvents: profileMenuOpen ? "auto" : "none",
          padding: 8,
          borderRadius: "var(--radius-2xl)",
          background: dropdownGlassBackground,
          backdropFilter: dropdownGlassBlur,
          WebkitBackdropFilter: dropdownGlassBlur,
          border: `1px solid ${navBrandBorder}`,
          boxShadow:
            `0 16px 34px ${withThemeOpacity("shadow", isLightTheme ? 0.12 : 0.16)}, 0 0 0 1px ${withBrandOpacity("primary", 0.05)}, ${navInsetHighlight}`,
          transition:
            "opacity 0.24s cubic-bezier(.22, 1, .36, 1), transform 0.24s cubic-bezier(.22, 1, .36, 1)",
          zIndex: 30,
          overflow: "hidden",
          isolation: "isolate",
          transformOrigin: "top right",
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
          style={{
            position: "relative",
            display: "grid",
            gap: 14,
            padding: "14px 14px 16px",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "auto minmax(0, 1fr)",
              alignItems: "center",
              gap: 12,
            }}
          >
            <span
              style={{
                width: 44,
                height: 44,
                borderRadius: 999,
                display: "grid",
                placeItems: "center",
                overflow: "hidden",
                flexShrink: 0,
                backgroundImage: profileImage
                  ? `url(${profileImage})`
                  : `linear-gradient(135deg, ${brandColors.primary}, ${brandColors.secondary})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                color: "#ffffff",
                ...typography.bodyStrong,
                fontWeight: fontWeights.bold,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                boxShadow: `0 10px 20px ${withBrandOpacity("primary", 0.16)}`,
              }}
            >
              {profileImage ? null : profileInitials}
            </span>
            <div style={{ minWidth: 0, display: "grid", gap: 3 }}>
              <p
                style={{
                  ...typography.bodyStrong,
                  margin: 0,
                  color: isLightTheme ? themeColors.text : "#ffffff",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {profileDisplayName}
              </p>
              <p
                style={{
                  ...typography.caption,
                  margin: 0,
                  color: navMutedTextColor,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {profileEmail}
              </p>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gap: 10,
            }}
          >
            <button
              type="button"
              onClick={handleProjectNavigation}
              style={{
                minHeight: 44,
                padding: "0 14px",
                borderRadius: "var(--radius-lg)",
                border: `1px solid ${withBrandOpacity("primary", 0.28)}`,
                background: isLightTheme
                  ? `linear-gradient(135deg, ${withThemeOpacity("surface", 0.94)} 0%, ${withThemeOpacity("surfaceStrong", 0.82)} 100%)`
                  : withThemeOpacity("surface", 0.18),
                color: isLightTheme ? themeColors.text : "#ffffff",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "flex-start",
                gap: 12,
                cursor: "pointer",
                ...typography.button,
                fontSize: 13,
                textAlign: "left",
              }}
            >
              <LayoutDashboard size={16} color={brandColors.primary} />
              <LocalizedText text={messages.navbar.project} />
            </button>
            <button
              type="button"
              onClick={handleProfileNavigation}
              style={{
                minHeight: 44,
                padding: "0 14px",
                borderRadius: "var(--radius-lg)",
                border: `1px solid ${withBrandOpacity("primary", 0.28)}`,
                background: isLightTheme
                  ? `linear-gradient(135deg, ${withThemeOpacity("surface", 0.94)} 0%, ${withThemeOpacity("surfaceStrong", 0.82)} 100%)`
                  : withThemeOpacity("surface", 0.18),
                color: isLightTheme ? themeColors.text : "#ffffff",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "flex-start",
                gap: 12,
                cursor: "pointer",
                ...typography.button,
                fontSize: 13,
                textAlign: "left",
              }}
            >
              <User size={16} color={brandColors.primary} />
              <LocalizedText text={messages.navbar.profile} />
            </button>
            <button
              type="button"
              onClick={handleSettingsNavigation}
              style={{
                minHeight: 44,
                padding: "0 14px",
                borderRadius: "var(--radius-lg)",
                border: `1px solid ${withBrandOpacity("primary", 0.28)}`,
                background: isLightTheme
                  ? `linear-gradient(135deg, ${withThemeOpacity("surface", 0.94)} 0%, ${withThemeOpacity("surfaceStrong", 0.82)} 100%)`
                  : withThemeOpacity("surface", 0.18),
                color: isLightTheme ? themeColors.text : "#ffffff",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "flex-start",
                gap: 12,
                cursor: "pointer",
                ...typography.button,
                fontSize: 13,
                textAlign: "left",
              }}
            >
              <Settings size={16} color={brandColors.primary} />
              <LocalizedText text={messages.navbar.settings} />
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isAuthBusy}
              style={{
                minHeight: 44,
                padding: "0 14px",
                borderRadius: "var(--radius-lg)",
                border: "none",
                background: brandGradients.diagonal,
                color: "#ffffff",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "flex-start",
                gap: 12,
                cursor: isAuthBusy ? "wait" : "pointer",
                opacity: isAuthBusy ? 0.84 : 1,
                ...typography.button,
                fontSize: 13,
                boxShadow: `0 10px 22px ${withBrandOpacity("primary", 0.18)}`,
              }}
            >
              {isAuthBusy ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <LogOut size={16} />
              )}
              <LocalizedText text={messages.navbar.signOut} />
            </button>
          </div>
        </div>
      </div>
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
        const itemIsActive = getNavItemActiveState(item.href, itemChildren);

        if (hasChildren) {
          return (
            <div key={item.label} style={{ display: "grid", gap: 8 }}>
              <button
                type="button"
                onClick={() => setMobileFeaturesOpen((current) => !current)}
                style={{
                  ...baseMobilePanelButtonStyle,
                  background: itemIsActive
                    ? navHoverBackgroundStrong
                    : baseMobilePanelButtonStyle.background,
                  borderColor: itemIsActive
                    ? navLinkActiveBorder
                    : withThemeOpacity("text", 0.08),
                  boxShadow: itemIsActive ? navLinkActiveShadow : "none",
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
                {itemChildren?.map((child) => (
                  <Link
                    key={child.label}
                    href={child.href}
                    onClick={() => {
                      syncHashFromHref(child.href);
                      setMobileMenuOpen(false);
                      setMobileFeaturesOpen(false);
                    }}
                    style={{
                      ...baseMobilePanelButtonStyle,
                      minHeight: 44,
                      padding: "10px 12px",
                      fontSize: 13,
                      background: matchesHref(child.href)
                        ? navHoverBackgroundStrong
                        : withThemeOpacity("surface", 0.12),
                      borderColor: matchesHref(child.href)
                        ? navLinkActiveBorder
                        : withThemeOpacity("text", 0.08),
                      boxShadow: matchesHref(child.href) ? navLinkActiveShadow : "none",
                    }}
                  >
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        flexWrap: "wrap",
                      }}
                    >
                      <span>
                        <LocalizedText text={child.label} />
                      </span>
                      {child.badge ? (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: "3px 8px",
                            borderRadius: 999,
                            border: `1px solid ${withBrandOpacity("primary", 0.2)}`,
                            background: withBrandOpacity("primary", 0.08),
                            color: brandColors.primary,
                            ...typography.caption,
                            fontSize: 10.5,
                            fontWeight: fontWeights.bold,
                            letterSpacing: "0.08em",
                            textTransform: "uppercase",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {child.badge}
                        </span>
                      ) : null}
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
            onClick={() => {
              syncHashFromHref(item.href);
              setMobileMenuOpen(false);
            }}
            style={{
              ...baseMobilePanelButtonStyle,
              background: itemIsActive
                ? navHoverBackgroundStrong
                : baseMobilePanelButtonStyle.background,
              borderColor: itemIsActive
                ? navLinkActiveBorder
                : withThemeOpacity("text", 0.08),
              boxShadow: itemIsActive ? navLinkActiveShadow : "none",
            }}
          >
            <span>
              <LocalizedText text={item.label} />
            </span>
          </Link>
        );
      })}

      {isAuthenticated ? (
        <div
          style={{
            display: "grid",
            gap: 12,
            marginTop: 4,
            padding: "14px",
            borderRadius: "var(--radius-xl)",
            border: `1px solid ${withBrandOpacity("primary", 0.24)}`,
            background: isLightTheme
              ? `linear-gradient(135deg, ${withBrandOpacity("primary", 0.08)} 0%, ${withThemeOpacity("surface", 0.94)} 100%)`
              : `linear-gradient(135deg, ${withBrandOpacity("primary", 0.1)} 0%, ${withThemeOpacity("surface", 0.18)} 100%)`,
            boxShadow: isLightTheme
              ? `0 12px 24px ${withThemeOpacity("shadow", 0.08)}`
              : `0 12px 26px ${withThemeOpacity("shadow", 0.16)}`,
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "auto minmax(0, 1fr)",
              gap: 12,
              alignItems: "center",
            }}
          >
            <span
              style={{
                width: 42,
                height: 42,
                borderRadius: 999,
                display: "grid",
                placeItems: "center",
                overflow: "hidden",
                backgroundImage: profileImage
                  ? `url(${profileImage})`
                  : `linear-gradient(135deg, ${brandColors.primary}, ${brandColors.secondary})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                color: "#ffffff",
                ...typography.bodyStrong,
                fontWeight: fontWeights.bold,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              {profileImage ? null : profileInitials}
            </span>
            <div style={{ minWidth: 0, display: "grid", gap: 2 }}>
              <p
                style={{
                  ...typography.bodyStrong,
                  margin: 0,
                  color: isLightTheme ? themeColors.text : "#ffffff",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {profileDisplayName}
              </p>
              <p
                style={{
                  ...typography.caption,
                  margin: 0,
                  color: navMutedTextColor,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {profileEmail}
              </p>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gap: 10,
            }}
          >
            <button
              type="button"
              onClick={handleProjectNavigation}
              style={{
                ...baseMobilePanelButtonStyle,
                minHeight: 44,
                justifyContent: "center",
                gap: 8,
                color: brandColors.primary,
              }}
            >
              <LayoutDashboard size={16} />
              <LocalizedText text={messages.navbar.project} />
            </button>
            <button
              type="button"
              onClick={handleProfileNavigation}
              style={{
                ...baseMobilePanelButtonStyle,
                minHeight: 44,
                justifyContent: "center",
                gap: 8,
                color: brandColors.primary,
              }}
            >
              <User size={16} />
              <LocalizedText text={messages.navbar.profile} />
            </button>
            <button
              type="button"
              onClick={handleSettingsNavigation}
              style={{
                ...baseMobilePanelButtonStyle,
                minHeight: 44,
                justifyContent: "center",
                gap: 8,
                color: brandColors.primary,
              }}
            >
              <Settings size={16} />
              <LocalizedText text={messages.navbar.settings} />
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isAuthBusy}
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
                cursor: isAuthBusy ? "wait" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                opacity: isAuthBusy ? 0.84 : 1,
              }}
            >
              {isAuthBusy ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <LogOut size={16} />
              )}
              <LocalizedText text={messages.navbar.signOut} />
            </button>
          </div>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gap: 10,
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            marginTop: 4,
          }}
        >
          <button
            type="button"
            onClick={() => handleSignIn("/dashboard")}
            disabled={isAuthBusy}
            style={{
              minHeight: 44,
              padding: "0 14px",
              borderRadius: "var(--radius-lg)",
              border: `1px solid ${withBrandOpacity("primary", 0.5)}`,
              background: isLightTheme
                ? `linear-gradient(135deg, ${withThemeOpacity("surface", 0.92)} 0%, ${withThemeOpacity("surfaceStrong", 0.78)} 100%)`
                : withThemeOpacity("surface", 0.18),
              color: brandColors.primary,
              ...typography.button,
              fontSize: 13,
              lineHeight: 1.1,
              cursor: isAuthBusy ? "wait" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              opacity: isAuthBusy ? 0.84 : 1,
            }}
          >
            {isAuthBusy ? <LoaderCircle size={16} className="animate-spin" /> : null}
            <LocalizedText text={messages.navbar.signIn} />
          </button>
          <button
            type="button"
            onClick={() => handleSignIn("/dashboard")}
            disabled={isAuthBusy}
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
              cursor: isAuthBusy ? "wait" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              opacity: isAuthBusy ? 0.84 : 1,
            }}
          >
            {isAuthBusy ? <LoaderCircle size={16} className="animate-spin" /> : null}
            <LocalizedText text={messages.navbar.getStarted} />
          </button>
        </div>
      )}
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
            `0 12px 26px ${withThemeOpacity("shadow", isLightTheme ? 0.08 : 0.1)}, 0 0 0 1px ${withBrandOpacity("primary", 0.04)}, ${navInsetHighlight}`,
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
              isLightTheme
                ? `linear-gradient(120deg, ${withThemeOpacity("surface", 0.76)} 0%, transparent 22%), linear-gradient(180deg, ${withThemeOpacity("surface", 0.24)} 0%, transparent 62%), radial-gradient(circle at 84% 18%, ${withBrandOpacity("primary", 0.16)} 0%, transparent 26%), radial-gradient(circle at 0% 100%, ${withBrandOpacity("secondary", 0.1)} 0%, transparent 30%)`
                : `linear-gradient(120deg, rgb(255 255 255 / 0.04) 0%, transparent 22%), linear-gradient(180deg, ${withThemeOpacity("background", 0.18)} 0%, transparent 62%), radial-gradient(circle at 84% 18%, ${withBrandOpacity("primary", 0.12)} 0%, transparent 26%), radial-gradient(circle at 0% 100%, ${withBrandOpacity("secondary", 0.08)} 0%, transparent 30%)`,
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
            onClick={() => syncHashFromHref("/home")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              flexShrink: 0,
              padding: useCompactNavbar ? "4px 8px" : "4px 10px",
            }}
          >
            <Image
              src={getPublicAssetUrl(BRAND_LOGO_SRC)}
              alt="A8S logo"
              width={brandLogoWidth}
              height={brandLogoHeight}
              sizes={`${brandLogoWidth}px`}
              loading="eager"
              style={{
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
                background: isLightTheme
                  ? withThemeOpacity("surface", 0.88)
                  : withThemeOpacity("text", 0.04),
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
                  isLightTheme ? "surface" : "text",
                  isLightTheme ? 0.88 : 0.04,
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

            {!useMobileMenu && isAuthenticated ? renderProfileMenu() : null}

            {showSecondaryAuthAction && !isAuthenticated ? (
              <button
                type="button"
                onClick={() => handleSignIn("/dashboard")}
                disabled={isAuthBusy}
                style={{
                  minHeight: 40,
                  padding: useCompactNavbar ? "0 16px" : "0 18px",
                  borderRadius: "var(--radius-lg)",
                  border: `1px solid ${withBrandOpacity("primary", 0.5)}`,
                  background: isLightTheme
                    ? `linear-gradient(135deg, ${withThemeOpacity("surface", 0.92)} 0%, ${withThemeOpacity("surfaceStrong", 0.8)} 100%)`
                    : withThemeOpacity("surface", 0.18),
                  color: brandColors.primary,
                  ...typography.button,
                  fontSize: 13,
                  lineHeight: 1.1,
                  cursor: isAuthBusy ? "wait" : "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  opacity: isAuthBusy ? 0.84 : 1,
                  transition:
                    "transform 0.2s ease, background-color 0.2s ease, border-color 0.2s ease",
                }}
                onMouseEnter={(event) => {
                  if (isAuthBusy) {
                    return;
                  }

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
                    isLightTheme ? "surfaceStrong" : "surface",
                    isLightTheme ? 0.8 : 0.18,
                  );
                  event.currentTarget.style.borderColor = withBrandOpacity(
                    "primary",
                    0.5,
                  );
                }}
              >
                {isAuthBusy ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : null}
                <LocalizedText text={messages.navbar.signIn} />
              </button>
            ) : null}

            {!useMobileMenu && !isAuthenticated ? (
              <button
                type="button"
                onClick={() => handleSignIn("/dashboard")}
                disabled={isAuthBusy}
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
                  cursor: isAuthBusy ? "wait" : "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  opacity: isAuthBusy ? 0.84 : 1,
                  boxShadow: `0 6px 14px ${withBrandOpacity("primary", 0.18)}`,
                  transition: "transform 0.2s ease, box-shadow 0.2s ease",
                }}
                onMouseEnter={(event) => {
                  if (isAuthBusy) {
                    return;
                  }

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
                {isAuthBusy ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : null}
                <LocalizedText text={messages.navbar.getStarted} />
              </button>
            ) : null}

            {useMobileMenu ? (
              <button
                type="button"
                aria-label={
                  mobileMenuOpen
                    ? messages.navbar.closeMenu
                    : messages.navbar.openMenu
                }
                aria-expanded={mobileMenuOpen}
                onClick={() => {
                  setProfileMenuOpen(false);
                  setMobileMenuOpen((current) => !current);
                }}
                style={{
                  width: navbarControlSize,
                  height: navbarControlSize,
                  borderRadius: "var(--radius-lg)",
                  border: `1px solid ${withThemeOpacity("text", 0.1)}`,
                  background: isLightTheme
                    ? withThemeOpacity("surface", 0.9)
                    : withThemeOpacity("surface", 0.2),
                  color: isLightTheme ? themeColors.text : "#ffffff",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            ) : null}
          </div>
        </div>

        {useMobileMenu && mobileMenuOpen ? renderMobileMenu() : null}
      </div>
    </nav>
  );
}
