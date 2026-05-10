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
import { useAppSelector } from "@/hooks/useAppSelector";
import { useSiteI18n } from "@/hooks/useSiteI18n";
import { authClient, signInWithKeycloak, signOutCompletely } from "@/lib/auth-client";
import { announceAppTransition } from "@/lib/app-transition-events";
import { getPublicAssetUrl } from "@/lib/assets";
import { getSidebarCopy } from "@/lib/i18n/sidebarCopy";
import { readCachedProfileSnapshot } from "@/lib/profile-cache";
import { selectProfileState } from "@/store/selectors/profile-selectors";
import {
  resetAuthUiState,
  setAuthUiErrorBanner,
  setAuthUiFlowStatus,
  setAuthUiPostLoginSyncStatus,
  setAuthUiRedirectTo,
} from "@/store/slices/auth-ui-slice";
import {
  loadCurrentProfile,
  hydrateProfileFromCache,
  resetProfileState,
} from "@/store/slices/profile-slice";
import { useTheme } from "@/hooks/useTheme";
import {
  brandColors,
  brandGradients,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";
import { fontWeights, typography } from "@/styles/typography";

const BRAND_LOGO_SRC = "/logo/a8s-logo.png";
const BRAND_LOGO_RATIO = 1;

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

export function Navbar({
  preferDockedStyle = false,
}: {
  preferDockedStyle?: boolean;
} = {}) {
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
  const scrolledRef = useRef(false);
  const pathname = usePathname();
  const router = useRouter();
  const [isAuthActionPending, startAuthTransition] = useTransition();
  const { locale, messages, navigation, toggleLocale } = useSiteI18n();
  const { theme, toggleTheme } = useTheme();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const {
    cacheUserId: cachedProfileUserId,
    avatarPreviewImage,
    hasLoadedProfile,
    image: savedProfileImage,
    loadedFromCache,
    loadingProfile,
    personal: savedProfilePersonal,
  } = useAppSelector(selectProfileState);

  useEffect(() => {
    let scrollFrameId = 0;
    const handleScroll = () => {
      if (scrollFrameId) {
        return;
      }

      scrollFrameId = window.requestAnimationFrame(() => {
        scrollFrameId = 0;
        const nextScrolled = window.scrollY > 18;

        if (scrolledRef.current === nextScrolled) {
          return;
        }

        scrolledRef.current = nextScrolled;
        setScrolled(nextScrolled);
      });
    };
    const handleResize = () => {
      const nextWidth = window.innerWidth;
      setViewportWidth((currentWidth) => (
        currentWidth === nextWidth ? currentWidth : nextWidth
      ));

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
      if (scrollFrameId) {
        window.cancelAnimationFrame(scrollFrameId);
      }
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

  const networkFetchAttemptedRef = useRef<string | null>(null);
  useEffect(() => {
    const sessionUserId = session?.user?.id?.trim();

    if (!sessionUserId || loadingProfile) {
      return;
    }

    const hasAttemptedNetwork = networkFetchAttemptedRef.current === sessionUserId;

    if (!hasLoadedProfile || cachedProfileUserId !== sessionUserId) {
      const cachedProfile = readCachedProfileSnapshot(sessionUserId);

      if (cachedProfile) {
        dispatch(
          hydrateProfileFromCache({
            cacheUserId: sessionUserId,
            snapshot: cachedProfile,
          }),
        );
        return;
      }
    }

    if (hasLoadedProfile && cachedProfileUserId === sessionUserId) {
      if (!loadedFromCache || hasAttemptedNetwork) {
        return;
      }
    }

    networkFetchAttemptedRef.current = sessionUserId;
    void dispatch(loadCurrentProfile(sessionUserId));
  }, [
    cachedProfileUserId,
    dispatch,
    hasLoadedProfile,
    loadedFromCache,
    loadingProfile,
    session?.user?.id,
  ]);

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

  const useMobileMenu = viewportWidth < 1040;
  const useCompactNavbar = viewportWidth < 1160;
  const useTinyNavbar = viewportWidth < 460;
  const showLanguage = viewportWidth >= 360;
  const showSecondaryAuthAction = viewportWidth >= 1280 && !useMobileMenu;
  const isDockedNavbar = scrolled;
  const useDockedVisualStyle = preferDockedStyle || scrolled;
  const navbarControlSize = useMobileMenu ? 36 : 38;
  const brandLogoWidth = useMobileMenu ? (useTinyNavbar ? 34 : 38) : useCompactNavbar ? 40 : 42;
  const brandLogoHeight = Math.round(brandLogoWidth / BRAND_LOGO_RATIO);
  const sidebarCopy = getSidebarCopy(locale);
  const isLightTheme = theme === "light";
  const isAuthenticated = Boolean(session);
  const isAuthBusy = sessionPending || isAuthActionPending;
  const restingNavbarWidth = useMobileMenu
    ? "calc(100vw - 16px)"
    : useCompactNavbar
      ? "min(88vw, 1020px)"
      : "min(80vw, 1460px)";
  const navGlassBlur = isLightTheme
    ? useDockedVisualStyle
      ? "blur(10px) saturate(140%)"
      : "blur(8px) saturate(135%)"
    : useDockedVisualStyle
      ? "blur(12px) saturate(150%) brightness(0.6)"
      : "blur(10px) saturate(145%) brightness(0.66)";
  const dropdownGlassBlur = isLightTheme
    ? "blur(8px) saturate(130%)"
    : "blur(10px) saturate(140%) brightness(0.66)";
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
    ? `0 8px 16px ${withThemeOpacity("shadow", 0.08)}, 0 0 0 1px ${withBrandOpacity("primary", 0.08)}, inset 0 1px 0 ${withThemeOpacity("surface", 0.98)}`
    : `0 10px 20px ${withThemeOpacity("shadow", 0.16)}, 0 0 0 1px ${withBrandOpacity("primary", 0.08)}, inset 0 1px 0 rgb(255 255 255 / 0.08)`;
  const navIndicatorWidth = useCompactNavbar ? 26 : 30;
  const navIndicatorHeight = 2;
  const navSurfaceOpacity = useDockedVisualStyle ? 0.82 : 0.88;
  const navSecondarySurfaceOpacity = useDockedVisualStyle ? 0.76 : 0.82;
  const navAccentPrimaryOpacity = useDockedVisualStyle ? 0.1 : 0.12;
  const navAccentSecondaryOpacity = useDockedVisualStyle ? 0.08 : 0.1;
  const navPillBackground = isLightTheme
    ? `linear-gradient(135deg, ${withBrandOpacity("primary", navAccentPrimaryOpacity)} 0%, rgb(255 255 255 / ${useDockedVisualStyle ? "0.88" : "0.94"}) 48%, ${withBrandOpacity("secondary", navAccentSecondaryOpacity)} 100%), linear-gradient(180deg, ${withThemeOpacity("surface", navSurfaceOpacity)} 0%, ${withThemeOpacity("surfaceStrong", navSecondarySurfaceOpacity)} 100%)`
    : `linear-gradient(135deg, ${withBrandOpacity("primary", navAccentPrimaryOpacity)} 0%, rgb(255 255 255 / ${useDockedVisualStyle ? "0.04" : "0.06"}) 48%, ${withBrandOpacity("secondary", navAccentSecondaryOpacity)} 100%), linear-gradient(180deg, ${withThemeOpacity("background", navSurfaceOpacity)} 0%, ${withThemeOpacity("surfaceStrong", navSecondarySurfaceOpacity)} 100%)`;

  const dropdownGlassBackground = isLightTheme
    ? `linear-gradient(135deg, ${withBrandOpacity("primary", 0.12)} 0%, ${withThemeOpacity("surface", 0.96)} 50%, ${withBrandOpacity("secondary", 0.11)} 100%), linear-gradient(180deg, ${withThemeOpacity("surface", 0.95)} 0%, ${withThemeOpacity("surfaceStrong", 0.88)} 100%)`
    : `linear-gradient(135deg, ${withBrandOpacity("primary", 0.12)} 0%, rgb(255 255 255 / 0.08) 50%, ${withBrandOpacity("secondary", 0.11)} 100%), linear-gradient(180deg, ${withThemeOpacity("background", 0.78)} 0%, ${withThemeOpacity("surfaceStrong", 0.72)} 100%)`;
  const navBackdropLayerBackground = isLightTheme
    ? `linear-gradient(180deg, rgb(255 255 255 / ${useDockedVisualStyle ? "0.72" : "0.8"}) 0%, rgb(244 247 252 / ${useDockedVisualStyle ? "0.66" : "0.74"}) 100%)`
    : `linear-gradient(180deg, rgb(6 10 18 / ${useDockedVisualStyle ? "0.22" : "0.28"}) 0%, rgb(18 24 38 / ${useDockedVisualStyle ? "0.16" : "0.22"}) 100%)`;
  const dropdownBackdropLayerBackground = isLightTheme
    ? `linear-gradient(180deg, ${withThemeOpacity("surface", 0.78)} 0%, ${withThemeOpacity("surfaceStrong", 0.7)} 100%)`
    : `linear-gradient(180deg, ${withThemeOpacity("background", 0.58)} 0%, ${withThemeOpacity("surfaceStrong", 0.54)} 100%)`;
  const profileMenuWidth = useCompactNavbar ? 272 : 296;
  const sessionProfileDisplayName =
    session?.user.name
    || session?.user.email?.split("@")[0]
    || sidebarCopy.common.a8sUser;
  const savedProfileFullName = [
    savedProfilePersonal.firstName,
    savedProfilePersonal.lastName,
  ]
    .map((value) => value.trim())
    .filter(Boolean)
    .join(" ");
  const canUseSavedProfile = isAuthenticated && hasLoadedProfile;
  const profileDisplayName = canUseSavedProfile
    ? savedProfilePersonal.displayName.trim()
      || savedProfileFullName
      || sessionProfileDisplayName
    : sessionProfileDisplayName;
  const profileEmail = canUseSavedProfile
    ? savedProfilePersonal.email.trim() || session?.user.email || sidebarCopy.common.signedInUser
    : session?.user.email || sidebarCopy.common.signedInUser;
  const profileImage = canUseSavedProfile
    ? avatarPreviewImage || savedProfileImage || session?.user.image || null
    : session?.user.image || null;
  const profileInitials = getUserInitials(profileDisplayName) || "A8";
  const profileChipBackground = isLightTheme
    ? `linear-gradient(135deg, ${withBrandOpacity("primary", 0.1)} 0%, ${withThemeOpacity("surface", 0.94)} 52%, ${withBrandOpacity("secondary", 0.08)} 100%)`
    : `linear-gradient(135deg, ${withBrandOpacity("primary", 0.12)} 0%, ${withThemeOpacity("surface", 0.18)} 52%, ${withBrandOpacity("secondary", 0.12)} 100%)`;
  const profileChipBorder = withBrandOpacity("primary", isLightTheme ? 0.28 : 0.22);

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
    announceAppTransition("dashboard");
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
      dispatch(resetProfileState());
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
    <button className="inline-flex items-center justify-center gap-1.5 cursor-pointer"
      type="button"
      aria-label={`${messages.locale.switchLabel}. ${messages.locale.currentLabel} ${locale}`}
      onClick={toggleLocale}
      style={{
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
      <span className="type-caption weight-bold uppercase"
        style={{
          fontSize: mobile ? 11 : 11,
          letterSpacing: "0.06em",
          whiteSpace: "nowrap",
        }}
      >
        {locale}
      </span>
    </button>
  );

  const renderNavLinks = () => (
    <div className="pointer-events-auto absolute flex items-center"
      style={{
        left: "50%",
        top: "50%",
        transform: "translate(-50%, -50%)",
        gap: useCompactNavbar ? 4 : 4,
        overflowX: "visible",
        paddingBottom: 0,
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
            <div className="relative"
              key={item.label}
              onMouseEnter={() => {
                setHoveredNavItem(item.label);
                if (closeDropdownTimerRef.current !== null) {
                  window.clearTimeout(closeDropdownTimerRef.current);
                  closeDropdownTimerRef.current = null;
                }
                setOpenDropdown(item.label);
              }}
              onMouseLeave={() => {
                setHoveredNavItem(null);
                if (closeDropdownTimerRef.current !== null) {
                  window.clearTimeout(closeDropdownTimerRef.current);
                }
                closeDropdownTimerRef.current = window.setTimeout(() => {
                  setOpenDropdown(null);
                  closeDropdownTimerRef.current = null;
                }, 120);
              }}
            >
              <button className="cursor-default"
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
                }}
                onMouseEnter={() => {
                  setHoveredNavItem(item.label);
                  if (closeDropdownTimerRef.current !== null) {
                    window.clearTimeout(closeDropdownTimerRef.current);
                    closeDropdownTimerRef.current = null;
                  }
                  setOpenDropdown(item.label);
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
                  if (closeDropdownTimerRef.current !== null) {
                    window.clearTimeout(closeDropdownTimerRef.current);
                    closeDropdownTimerRef.current = null;
                  }
                  setOpenDropdown(item.label);
                }}
                onBlur={() => {
                  setHoveredNavItem((current) =>
                    current === item.label ? null : current,
                  );
                  if (closeDropdownTimerRef.current !== null) {
                    window.clearTimeout(closeDropdownTimerRef.current);
                  }
                  closeDropdownTimerRef.current = window.setTimeout(() => {
                    setOpenDropdown(null);
                    closeDropdownTimerRef.current = null;
                  }, 120);
                }}
              >
                <span className="absolute bottom-1.25 rounded-full bg-brand-gradient"
                  aria-hidden="true"
                  style={{
                    left: "50%",
                    width: navIndicatorWidth,
                    height: navIndicatorHeight,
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
                <span className="relative z-1 inline-flex items-center gap-1.5"
                  style={{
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

              <div className="absolute left-0 right-0 h-4.5"
                aria-hidden="true"
                style={{
                  top: "100%",
                }}
              />

              <div className="absolute left-0 z-24 overflow-hidden isolate"
                style={{
                  width: 620,
                  top: "calc(100% + 10px)",
                  transform: isOpen
                    ? "translateY(0) scale(1)"
                    : "translateY(14px) scale(0.97)",
                  opacity: isOpen ? 1 : 0,
                  pointerEvents: isOpen ? "auto" : "none",
                  borderRadius: "var(--radius-2xl)",
                  background: dropdownGlassBackground,
                  backdropFilter: dropdownGlassBlur,
                  WebkitBackdropFilter: dropdownGlassBlur,
                  border: `1px solid ${navBrandBorder}`,
                  boxShadow:
                    `0 16px 34px ${withThemeOpacity("shadow", isLightTheme ? 0.12 : 0.16)}, 0 0 0 1px ${withBrandOpacity("primary", 0.05)}, ${navInsetHighlight}`,
                  transition:
                    "opacity 0.34s cubic-bezier(.22, 1, .36, 1), transform 0.34s cubic-bezier(.22, 1, .36, 1), box-shadow 0.34s cubic-bezier(.22, 1, .36, 1)",
                  transformOrigin: "top left",
                }}
              >
                <div className="absolute inset-0 pointer-events-none"
                  aria-hidden="true"
                  style={{
                    borderRadius: "var(--radius-2xl)",
                    background: dropdownBackdropLayerBackground,
                    backdropFilter: dropdownGlassBlur,
                    WebkitBackdropFilter: dropdownGlassBlur,
                  }}
                />
                <div className="absolute inset-0 pointer-events-none"
                  aria-hidden="true"
                  style={{
                    background:
                      isLightTheme
                        ? `linear-gradient(135deg, ${withThemeOpacity("surface", 0.74)} 0%, transparent 28%), linear-gradient(180deg, ${withThemeOpacity("surface", 0.2)} 0%, transparent 60%), radial-gradient(circle at 14% 0%, ${withBrandOpacity("primary", 0.16)} 0%, transparent 38%), radial-gradient(circle at 100% 100%, ${withBrandOpacity("secondary", 0.12)} 0%, transparent 42%)`
                        : `linear-gradient(135deg, rgb(255 255 255 / 0.04) 0%, transparent 28%), linear-gradient(180deg, ${withThemeOpacity("background", 0.16)} 0%, transparent 60%), radial-gradient(circle at 14% 0%, ${withBrandOpacity("primary", 0.14)} 0%, transparent 38%), radial-gradient(circle at 100% 100%, ${withBrandOpacity("secondary", 0.1)} 0%, transparent 42%)`,
                  }}
                />
                <div className="relative grid gap-0"
                  style={{
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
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
                    const isBottomRow = childIndex >= 2;
                    const isLeftColumn = childIndex % 2 === 0;
                    const childIsActive = matchesHref(child.href);
                    const childBackground = childIsActive
                      ? navHoverBackgroundStrong
                      : isLightTheme
                        ? withThemeOpacity("surface", 0.56)
                        : withThemeOpacity("surface", 0.12);
                    const childBorderColor = childIsActive
                      ? navLinkActiveBorder
                      : withThemeOpacity("text", isLightTheme ? 0.08 : 0.06);
                    const childShadow = childIsActive ? navLinkActiveShadow : "none";
                    const outerItemRadius = "20px";
                    const innerItemRadius = "12px";
                    const childBorderRadius = [
                      isTopRow && isLeftColumn ? outerItemRadius : innerItemRadius,
                      isTopRow && !isLeftColumn ? outerItemRadius : innerItemRadius,
                      isBottomRow && !isLeftColumn ? outerItemRadius : innerItemRadius,
                      isBottomRow && isLeftColumn ? outerItemRadius : innerItemRadius,
                    ].join(" ");

                    return (
                      <Link className="grid items-start gap-4 no-underline"
                        key={`${child.label}-${childIndex}`}
                        href={child.href}
                        onClick={() => syncHashFromHref(child.href)}
                        style={{
                          gridTemplateColumns: "56px minmax(0, 1fr)",
                          minHeight: 118,
                          padding: "16px 18px 18px",
                          borderRadius: childBorderRadius,
                          borderWidth: 1,
                          borderStyle: "solid",
                          borderTopColor: childBorderColor,
                          borderRightColor: childBorderColor,
                          borderLeftColor: childBorderColor,
                          borderBottomColor: isTopRow
                            ? withThemeOpacity("text", 0.08)
                            : childBorderColor,
                          background: childBackground,
                          transition:
                            "background-color 0.26s ease, transform 0.26s ease, box-shadow 0.26s ease, border-color 0.26s ease",
                          boxShadow: childShadow,
                          overflow: "hidden",
                        }}
                        onMouseEnter={(event) => {
                          event.currentTarget.style.transform =
                            "translateY(-1px)";
                          event.currentTarget.style.background =
                            navHoverBackgroundStrong;
                          event.currentTarget.style.borderTopColor =
                            navLinkActiveBorder;
                          event.currentTarget.style.borderRightColor =
                            navLinkActiveBorder;
                          event.currentTarget.style.borderLeftColor =
                            navLinkActiveBorder;
                          event.currentTarget.style.borderBottomColor = isTopRow
                            ? withThemeOpacity("text", 0.08)
                            : navLinkActiveBorder;
                        }}
                        onMouseLeave={(event) => {
                          event.currentTarget.style.transform = "translateY(0)";
                          event.currentTarget.style.background = childBackground;
                          event.currentTarget.style.borderTopColor =
                            childBorderColor;
                          event.currentTarget.style.borderRightColor =
                            childBorderColor;
                          event.currentTarget.style.borderLeftColor =
                            childBorderColor;
                          event.currentTarget.style.borderBottomColor = isTopRow
                            ? withThemeOpacity("text", 0.08)
                            : childBorderColor;
                        }}
                      >
                        <div className="w-14 h-14 flex items-center justify-center text-primary"
                          style={{
                            borderRadius: "var(--radius-lg)",
                            border: `1px solid ${withBrandOpacity("primary", childIsActive ? 0.56 : 0.32)}`,
                            background: isLightTheme
                              ? `linear-gradient(180deg, ${withBrandOpacity("primary", 0.08)} 0%, ${withThemeOpacity("surface", 0.94)} 100%)`
                              : `linear-gradient(180deg, ${withBrandOpacity("primary", 0.08)} 0%, ${withThemeOpacity("surface", 0.14)} 100%)`,
                            boxShadow: isLightTheme
                              ? `0 8px 16px ${withThemeOpacity("shadow", 0.06)}, inset 0 1px 0 ${withThemeOpacity("surface", 0.96)}`
                              : `inset 0 1px 0 rgb(255 255 255 / 0.04)`,
                            transform: childIsActive ? "translateY(-1px)" : "translateY(0)",
                            transition: "transform 0.26s ease, box-shadow 0.26s ease, border-color 0.26s ease",
                          }}
                          >
                            <DropdownIcon size={22} strokeWidth={1.9} />
                          </div>

                        <div className="min-w-0">
                          <span className="inline-flex items-center gap-2 flex-wrap type-body weight-semibold mb-2.5"
                            style={{
                              color: childIsActive ? navActiveTextColor : navMenuTextColor,
                              fontSize: 15,
                              lineHeight: 1.18,
                            }}
                          >
                            <LocalizedText text={child.label} />
                            {child.badge ? (
                              <span className="inline-flex items-center justify-center rounded-full text-primary type-caption weight-bold uppercase"
                                style={{
                                  padding: "3px 8px",
                                  border: `1px solid ${withBrandOpacity("primary", 0.2)}`,
                                  background: withBrandOpacity("primary", 0.08),
                                  fontSize: 10.5,
                                  letterSpacing: "0.08em",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {child.badge}
                              </span>
                            ) : null}
                          </span>
                          <span className="block type-body max-w-60"
                            style={{
                              color: navMutedTextColor,
                              fontSize: 13,
                              lineHeight: 1.4,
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
            <span className="absolute bottom-1.25 rounded-full bg-brand-gradient"
              aria-hidden="true"
              style={{
                left: "50%",
                width: navIndicatorWidth,
                height: navIndicatorHeight,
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
            <span className="relative z-1"
              style={{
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
    <div className="relative"
      ref={profileMenuRef}
    >
      <button className="w-10.5 h-10.5 p-0 rounded-full inline-flex items-center justify-center"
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
          border: `1px solid ${profileChipBorder}`,
          background: profileChipBackground,
          color: isLightTheme ? themeColors.text : "#ffffff",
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
        <span className="w-8.5 h-8.5 rounded-full grid overflow-hidden type-caption weight-bold uppercase"
          style={{
            placeItems: "center",
            flexShrink: 0,
            backgroundImage: profileImage
              ? `url(${profileImage})`
              : `linear-gradient(135deg, ${brandColors.primary}, ${brandColors.secondary})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            color: "#ffffff",
            letterSpacing: "0.08em",
          }}
        >
          {profileImage ? null : <LocalizedText text={profileInitials} />}
        </span>
      </button>

      <div className="absolute right-0 p-2 z-30 overflow-hidden isolate"
        style={{
          top: "calc(100% + 12px)",
          width: profileMenuWidth,
          transform: profileMenuOpen
            ? "translateY(0) scale(1)"
            : "translateY(10px) scale(0.97)",
          opacity: profileMenuOpen ? 1 : 0,
          pointerEvents: profileMenuOpen ? "auto" : "none",
          borderRadius: "var(--radius-2xl)",
          background: dropdownGlassBackground,
          backdropFilter: dropdownGlassBlur,
          WebkitBackdropFilter: dropdownGlassBlur,
          border: `1px solid ${navBrandBorder}`,
          boxShadow:
            `0 16px 34px ${withThemeOpacity("shadow", isLightTheme ? 0.12 : 0.16)}, 0 0 0 1px ${withBrandOpacity("primary", 0.05)}, ${navInsetHighlight}`,
          transition:
            "opacity 0.24s cubic-bezier(.22, 1, .36, 1), transform 0.24s cubic-bezier(.22, 1, .36, 1)",
          transformOrigin: "top right",
        }}
      >
        <div className="absolute inset-0 pointer-events-none"
          aria-hidden="true"
          style={{
            borderRadius: "var(--radius-2xl)",
            background: dropdownBackdropLayerBackground,
            backdropFilter: dropdownGlassBlur,
            WebkitBackdropFilter: dropdownGlassBlur,
          }}
        />
        <div className="relative grid gap-3.5"
          style={{
            padding: "14px 14px 16px",
          }}
        >
          <div className="grid items-center gap-3"
            style={{
              gridTemplateColumns: "auto minmax(0, 1fr)",
            }}
          >
            <span className="w-11 h-11 rounded-full grid overflow-hidden type-body-strong weight-bold uppercase"
              style={{
                placeItems: "center",
                flexShrink: 0,
                backgroundImage: profileImage
                  ? `url(${profileImage})`
                  : `linear-gradient(135deg, ${brandColors.primary}, ${brandColors.secondary})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                color: "#ffffff",
                letterSpacing: "0.08em",
                boxShadow: `0 10px 20px ${withBrandOpacity("primary", 0.16)}`,
              }}
            >
              {profileImage ? null : <LocalizedText text={profileInitials} />}
            </span>
            <div className="min-w-0 grid gap-0.75">
              <p className="type-body-strong m-0 overflow-hidden"
                style={{
                  color: isLightTheme ? themeColors.text : "#ffffff",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                <LocalizedText text={profileDisplayName} />
              </p>
              <p className="type-caption m-0 overflow-hidden"
                style={{
                  color: navMutedTextColor,
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                <LocalizedText text={profileEmail} />
              </p>
            </div>
          </div>

          <div className="grid gap-2.5"
          >
            <button className="min-h-11 inline-flex items-center justify-start gap-3 cursor-pointer type-button text-left"
              type="button"
              onClick={handleProjectNavigation}
              style={{
                padding: "0 14px",
                borderRadius: "var(--radius-lg)",
                border: `1px solid ${withBrandOpacity("primary", 0.28)}`,
                background: isLightTheme
                  ? `linear-gradient(135deg, ${withThemeOpacity("surface", 0.94)} 0%, ${withThemeOpacity("surfaceStrong", 0.82)} 100%)`
                  : withThemeOpacity("surface", 0.18),
                color: isLightTheme ? themeColors.text : "#ffffff",
                fontSize: 13,
              }}
            >
              <LayoutDashboard size={16} color={brandColors.primary} />
              <LocalizedText text={messages.navbar.project} />
            </button>
            <button className="min-h-11 inline-flex items-center justify-start gap-3 cursor-pointer type-button text-left"
              type="button"
              onClick={handleProfileNavigation}
              style={{
                padding: "0 14px",
                borderRadius: "var(--radius-lg)",
                border: `1px solid ${withBrandOpacity("primary", 0.28)}`,
                background: isLightTheme
                  ? `linear-gradient(135deg, ${withThemeOpacity("surface", 0.94)} 0%, ${withThemeOpacity("surfaceStrong", 0.82)} 100%)`
                  : withThemeOpacity("surface", 0.18),
                color: isLightTheme ? themeColors.text : "#ffffff",
                fontSize: 13,
              }}
            >
              <User size={16} color={brandColors.primary} />
              <LocalizedText text={messages.navbar.profile} />
            </button>
            <button className="min-h-11 inline-flex items-center justify-start gap-3 cursor-pointer type-button text-left"
              type="button"
              onClick={handleSettingsNavigation}
              style={{
                padding: "0 14px",
                borderRadius: "var(--radius-lg)",
                border: `1px solid ${withBrandOpacity("primary", 0.28)}`,
                background: isLightTheme
                  ? `linear-gradient(135deg, ${withThemeOpacity("surface", 0.94)} 0%, ${withThemeOpacity("surfaceStrong", 0.82)} 100%)`
                  : withThemeOpacity("surface", 0.18),
                color: isLightTheme ? themeColors.text : "#ffffff",
                fontSize: 13,
              }}
            >
              <Settings size={16} color={brandColors.primary} />
              <LocalizedText text={messages.navbar.settings} />
            </button>
            <button className="min-h-11 inline-flex items-center justify-start gap-3 type-button"
              type="button"
              onClick={handleSignOut}
              disabled={isAuthBusy}
              style={{
                padding: "0 14px",
                borderRadius: "var(--radius-lg)",
                border: "none",
                background: brandGradients.diagonal,
                color: "#ffffff",
                cursor: isAuthBusy ? "wait" : "pointer",
                opacity: isAuthBusy ? 0.84 : 1,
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
    <div className="relative mt-3 pt-3 grid gap-2.5"
      style={{
        borderTop: `1px solid ${withThemeOpacity("text", 0.08)}`,
      }}
    >
      {navigation.navbar.map((item) => {
        const itemChildren = "children" in item ? item.children : undefined;
        const hasChildren = Boolean(itemChildren?.length);
        const itemIsActive = getNavItemActiveState(item.href, itemChildren);

        if (hasChildren) {
          return (
            <div className="grid gap-2" key={item.label}>
              <button className="cursor-pointer"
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

              <div className="grid gap-2 pl-2.5 overflow-hidden"
                style={{
                  maxHeight: mobileFeaturesOpen ? 420 : 0,
                  opacity: mobileFeaturesOpen ? 1 : 0,
                  transition:
                    "max-height 0.34s cubic-bezier(.22, 1, .36, 1), opacity 0.24s ease",
                }}
              >
                {itemChildren?.map((child) => (
                  <Link className="min-h-11"
                    key={child.label}
                    href={child.href}
                    onClick={() => {
                      syncHashFromHref(child.href);
                      setMobileMenuOpen(false);
                      setMobileFeaturesOpen(false);
                    }}
                    style={{
                      ...baseMobilePanelButtonStyle,
                      padding: "10px 12px",
                      fontSize: 14,
                      background: matchesHref(child.href)
                        ? navHoverBackgroundStrong
                        : withThemeOpacity("surface", 0.12),
                      borderColor: matchesHref(child.href)
                        ? navLinkActiveBorder
                        : withThemeOpacity("text", 0.08),
                      boxShadow: matchesHref(child.href) ? navLinkActiveShadow : "none",
                    }}
                  >
                    <span className="inline-flex items-center gap-2 flex-wrap"
                    >
                      <span>
                        <LocalizedText text={child.label} />
                      </span>
                      {child.badge ? (
                        <span className="inline-flex items-center justify-center rounded-full text-primary type-caption weight-bold uppercase"
                          style={{
                            padding: "3px 8px",
                            border: `1px solid ${withBrandOpacity("primary", 0.2)}`,
                            background: withBrandOpacity("primary", 0.08),
                            fontSize: 10.5,
                            letterSpacing: "0.08em",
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
        <div className="grid gap-3 mt-1 p-3.5"
          style={{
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
          <div className="grid gap-3 items-center"
            style={{
              gridTemplateColumns: "auto minmax(0, 1fr)",
            }}
          >
            <span className="w-10.5 h-10.5 rounded-full grid overflow-hidden type-body-strong weight-bold uppercase"
              style={{
                placeItems: "center",
                backgroundImage: profileImage
                  ? `url(${profileImage})`
                  : `linear-gradient(135deg, ${brandColors.primary}, ${brandColors.secondary})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                color: "#ffffff",
                letterSpacing: "0.08em",
              }}
            >
              {profileImage ? null : <LocalizedText text={profileInitials} />}
            </span>
            <div className="min-w-0 grid gap-0.5">
              <p className="type-body-strong m-0 overflow-hidden"
                style={{
                  color: isLightTheme ? themeColors.text : "#ffffff",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                <LocalizedText text={profileDisplayName} />
              </p>
              <p className="type-caption m-0 overflow-hidden"
                style={{
                  color: navMutedTextColor,
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                <LocalizedText text={profileEmail} />
              </p>
            </div>
          </div>

          <div className="grid gap-2.5"
          >
            <button className="min-h-11 justify-center gap-2 text-primary"
              type="button"
              onClick={handleProjectNavigation}
              style={{
                ...baseMobilePanelButtonStyle,
              }}
            >
              <LayoutDashboard size={16} />
              <LocalizedText text={messages.navbar.project} />
            </button>
            <button className="min-h-11 justify-center gap-2 text-primary"
              type="button"
              onClick={handleProfileNavigation}
              style={{
                ...baseMobilePanelButtonStyle,
              }}
            >
              <User size={16} />
              <LocalizedText text={messages.navbar.profile} />
            </button>
            <button className="min-h-11 justify-center gap-2 text-primary"
              type="button"
              onClick={handleSettingsNavigation}
              style={{
                ...baseMobilePanelButtonStyle,
              }}
            >
              <Settings size={16} />
              <LocalizedText text={messages.navbar.settings} />
            </button>
            <button className="min-h-11 type-button weight-bold inline-flex items-center justify-center gap-2"
              type="button"
              onClick={handleSignOut}
              disabled={isAuthBusy}
              style={{
                padding: "0 14px",
                borderRadius: "var(--radius-lg)",
                border: "none",
                background: brandGradients.diagonal,
                color: "#ffffff",
                fontSize: 13,
                lineHeight: 1.1,
                cursor: isAuthBusy ? "wait" : "pointer",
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
        <div className="grid gap-2.5 mt-1"
          style={{
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          }}
        >
          <button className="min-h-11 text-primary type-button inline-flex items-center justify-center gap-2"
            type="button"
            onClick={() => handleSignIn("/dashboard")}
            disabled={isAuthBusy}
            style={{
              padding: "0 14px",
              borderRadius: "var(--radius-lg)",
              border: `1px solid ${withBrandOpacity("primary", 0.5)}`,
              background: isLightTheme
                ? `linear-gradient(135deg, ${withThemeOpacity("surface", 0.92)} 0%, ${withThemeOpacity("surfaceStrong", 0.78)} 100%)`
                : withThemeOpacity("surface", 0.18),
              fontSize: 13,
              lineHeight: 1.1,
              cursor: isAuthBusy ? "wait" : "pointer",
              opacity: isAuthBusy ? 0.84 : 1,
            }}
          >
            {isAuthBusy ? <LoaderCircle size={16} className="animate-spin" /> : null}
            <LocalizedText text={messages.navbar.signIn} />
          </button>
          <button className="min-h-11 type-button weight-bold inline-flex items-center justify-center gap-2"
            type="button"
            onClick={() => handleSignIn("/dashboard")}
            disabled={isAuthBusy}
            style={{
              padding: "0 14px",
              borderRadius: "var(--radius-lg)",
              border: "none",
              background: brandGradients.diagonal,
              color: "#ffffff",
              fontSize: 13,
              lineHeight: 1.1,
              cursor: isAuthBusy ? "wait" : "pointer",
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
    <nav className="fixed z-200"
      style={{
        top: isDockedNavbar ? 0 : 24,
        left: "50%",
        width: isDockedNavbar ? "100%" : restingNavbarWidth,
        translate: "-50% 0",
        animation: "nav-drop 0.5s ease both",
        transition:
          "top 0.34s cubic-bezier(.22, 1, .36, 1), width 0.34s cubic-bezier(.22, 1, .36, 1)",
      }}
    >
      <div className="relative overflow-visible isolate"
        style={{
          padding: useMobileMenu
            ? "10px 12px"
            : useCompactNavbar
              ? "10px 14px"
              : "8px 16px",
          borderRadius: isDockedNavbar ? 0 : "var(--radius-2xl)",
          background: navPillBackground,
          backdropFilter: navGlassBlur,
          WebkitBackdropFilter: navGlassBlur,
          border: `1px solid ${isDockedNavbar ? navBrandBorder : navGlassBorder}`,
          boxShadow:
            `0 10px 24px ${withThemeOpacity("shadow", isLightTheme ? 0.08 : 0.1)}, 0 0 0 1px ${withBrandOpacity("primary", 0.03)}, ${navInsetHighlight}`,
          transition:
            "border-radius 0.34s cubic-bezier(.22, 1, .36, 1), padding 0.34s cubic-bezier(.22, 1, .36, 1), border-color 0.34s ease, box-shadow 0.34s ease",
        }}
      >
        <div className="absolute inset-0 pointer-events-none"
          aria-hidden="true"
          style={{
            borderRadius: isDockedNavbar ? 0 : "var(--radius-2xl)",
            background: navBackdropLayerBackground,
            backdropFilter: navGlassBlur,
            WebkitBackdropFilter: navGlassBlur,
            transition: "border-radius 0.34s cubic-bezier(.22, 1, .36, 1)",
          }}
        />
        <div className="absolute inset-0 pointer-events-none"
          style={{
            borderRadius: isDockedNavbar ? 0 : "var(--radius-2xl)",
            background:
              isLightTheme
                ? `linear-gradient(120deg, ${withThemeOpacity("surface", 0.76)} 0%, transparent 22%), linear-gradient(180deg, ${withThemeOpacity("surface", 0.24)} 0%, transparent 62%), radial-gradient(circle at 84% 18%, ${withBrandOpacity("primary", 0.16)} 0%, transparent 26%), radial-gradient(circle at 0% 100%, ${withBrandOpacity("secondary", 0.1)} 0%, transparent 30%)`
                : `linear-gradient(120deg, rgb(255 255 255 / 0.04) 0%, transparent 22%), linear-gradient(180deg, ${withThemeOpacity("background", 0.18)} 0%, transparent 62%), radial-gradient(circle at 84% 18%, ${withBrandOpacity("primary", 0.12)} 0%, transparent 26%), radial-gradient(circle at 0% 100%, ${withBrandOpacity("secondary", 0.08)} 0%, transparent 30%)`,
            transition: "border-radius 0.34s cubic-bezier(.22, 1, .36, 1)",
          }}
        />

        <div className="relative flex items-center justify-between"
          style={{
            gap: useMobileMenu ? 10 : useCompactNavbar ? 14 : 12,
          }}
        >
          <Link className="inline-flex items-center"
            href="/home"
            onClick={() => syncHashFromHref("/home")}
            style={{
              flexShrink: 0,
              padding: useCompactNavbar ? "4px 8px" : "4px 10px",
            }}
          >
            <Image className="object-contain"
              src={getPublicAssetUrl(BRAND_LOGO_SRC)}
              alt="A8S logo"
              width={brandLogoWidth}
              height={brandLogoHeight}
              sizes={`${brandLogoWidth}px`}
              loading="eager"
            />
          </Link>

          {!useMobileMenu ? renderNavLinks() : null}

          <div className="ml-auto flex items-center justify-end"
            style={{
              gap: useMobileMenu ? 7 : showLanguage ? 10 : 10,
              flexShrink: 0,
            }}
          >
            <button className="text-content cursor-pointer inline-flex items-center justify-center"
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
              <button className="min-h-10 text-primary type-button inline-flex items-center justify-center gap-2"
                type="button"
                onClick={() => handleSignIn("/dashboard")}
                disabled={isAuthBusy}
                style={{
                  padding: useCompactNavbar ? "0 16px" : "0 18px",
                  borderRadius: "var(--radius-lg)",
                  border: `1px solid ${withBrandOpacity("primary", 0.5)}`,
                  background: isLightTheme
                    ? `linear-gradient(135deg, ${withThemeOpacity("surface", 0.92)} 0%, ${withThemeOpacity("surfaceStrong", 0.8)} 100%)`
                    : withThemeOpacity("surface", 0.18),
                  fontSize: 13,
                  lineHeight: 1.1,
                  cursor: isAuthBusy ? "wait" : "pointer",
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
              <button className="min-h-10 type-button weight-bold inline-flex items-center justify-center gap-2"
                type="button"
                onClick={() => handleSignIn("/dashboard")}
                disabled={isAuthBusy}
                style={{
                  padding: useCompactNavbar ? "0 18px" : "0 21px",
                  borderRadius: "var(--radius-lg)",
                  border: "none",
                  background: brandGradients.diagonal,
                  color: "#ffffff",
                  fontSize: 13,
                  lineHeight: 1.1,
                  cursor: isAuthBusy ? "wait" : "pointer",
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
              <button className="cursor-pointer inline-flex items-center justify-center"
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
