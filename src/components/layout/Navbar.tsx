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
  ArrowUpCircle,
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

const BRAND_LOGO_SRC = "/logo/a8s-cloud-logo.png";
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
  const progressBarRef = useRef<HTMLDivElement | null>(null);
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
    let cachedMaxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight,
    );

    const updateMaxScroll = () => {
      cachedMaxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
    };

    const handleScroll = () => {
      if (scrollFrameId) {
        return;
      }

      scrollFrameId = window.requestAnimationFrame(() => {
        scrollFrameId = 0;
        const scrollY = window.scrollY;
        const ratio = Math.min(1, Math.max(0, scrollY / cachedMaxScroll));
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${ratio})`;
        }

        const nextScrolled = scrollY > 18;

        if (scrolledRef.current === nextScrolled) {
          return;
        }

        scrolledRef.current = nextScrolled;
        setScrolled(nextScrolled);
      });
    };
    const handleResize = () => {
      updateMaxScroll();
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

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateMaxScroll)
        : null;
    resizeObserver?.observe(document.documentElement);

    handleScroll();
    handleResize();
    handleHashChange();

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize, { passive: true });
    window.addEventListener("hashchange", handleHashChange);
    window.addEventListener("popstate", handleHashChange);

    return () => {
      if (scrollFrameId) {
        window.cancelAnimationFrame(scrollFrameId);
      }
      resizeObserver?.disconnect();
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
  const isDockedNavbar = scrolled;
  const useDockedVisualStyle = preferDockedStyle || scrolled;
  const navbarControlSize = useMobileMenu ? 36 : 38;
  const brandLogoWidth = useMobileMenu ? (useTinyNavbar ? 36 : 40) : useCompactNavbar ? 42 : 46;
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
  const navGlassBlur = "blur(14px) saturate(150%)";
  const dropdownGlassBlur = "blur(14px) saturate(150%)";
  const navHoverBackgroundStrong = "var(--glass-tray-bg)";
  const navGlassBorder = "var(--glass-card-border)";
  const navBrandBorder = "var(--glass-card-border)";
  const navMenuTextColor = isLightTheme ? "#203d57" : "#eff1f2";
  const navActiveTextColor = navMenuTextColor;
  const navMutedTextColor = isLightTheme ? "#5f7f98" : "#9ca3af";
  const navInsetHighlight = isLightTheme
    ? "inset 0 1px 0 rgb(255 255 255 / 0.92), 0 0 0 1px rgb(32 61 87 / 0.06)"
    : "inset 0 1px 0 rgb(255 255 255 / 0.10)";
  const navLinkIdleBorder = "transparent";
  const navLinkActiveBorder = "transparent";
  const navLinkActiveShadow = "var(--glass-elevated-shadow)";
  const navPillBackground = "var(--glass-card-bg)";

  const dropdownGlassBackground = "var(--glass-panel-bg)";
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
    minHeight: useCompactNavbar ? 40 : 38,
    padding: useCompactNavbar ? "8px 14px" : "8px 18px",
    borderRadius: "9999px",
    border: `1px solid ${navLinkIdleBorder}`,
    color: navMenuTextColor,
    textDecoration: "none",
    whiteSpace: "nowrap" as const,
    ...typography.body,
    fontSize: 15,
    lineHeight: 1.15,
    fontWeight: fontWeights.semibold,
    transition:
      "color 0.22s ease, background-color 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease, transform 0.22s ease",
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

  const handleUpgradeNavigation = () => {
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
    router.push("/upgrade");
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
    fontSize: 16,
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
        padding: mobile ? "0 12px" : "0 12px",
        borderRadius: "9999px",
        border: `1px solid ${navGlassBorder}`,
        background: "var(--glass-elevated-bg)",
        color: isLightTheme ? "#203d57" : "#eff1f2",
        boxShadow: isLightTheme
          ? "0 2px 8px rgb(32 61 87 / 0.06)"
          : "0 2px 8px rgb(0 0 0 / 0.2)",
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
        const navItemBackground = isActive
          ? "var(--glass-elevated-bg)"
          : isHovered
            ? navHoverBackgroundStrong
            : "transparent";
        const navItemColor = isActive ? navActiveTextColor : navMenuTextColor;
        const navItemBorderColor = isActive ? "var(--glass-elevated-border)" : "transparent";
        const navItemShadow = isActive ? navLinkActiveShadow : "none";
        const navItemTransform = isHovered && !isActive ? "translateY(-1px)" : "translateY(0)";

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
                  color: navItemColor,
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
                <span className="relative z-1 inline-flex items-center gap-1.5">
                  <LocalizedText text={item.label} />
                  <ChevronDown
                    size={14}
                    style={{
                      transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                      transition:
                        "transform 0.32s cubic-bezier(.22, 1, .36, 1), opacity 0.26s ease",
                      opacity: isActive || isHovered ? 1 : 0.82,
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
                    "opacity 0.24s cubic-bezier(.22, 1, .36, 1), transform 0.24s cubic-bezier(.22, 1, .36, 1)",
                  transformOrigin: "top left",
                }}
              >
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
                              fontSize: 16,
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
                                  fontSize: 16.5,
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
                              fontSize: 16,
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
            {...('external' in item && item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            style={{
              ...baseNavLinkStyle,
              color: navItemColor,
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
            <span className="relative z-1"
              style={{
                letterSpacing: isActive ? "-0.01em" : "0em",
                transition: "letter-spacing 0.22s ease",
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
            "opacity 0.22s cubic-bezier(.22, 1, .36, 1), transform 0.22s cubic-bezier(.22, 1, .36, 1)",
          transformOrigin: "top right",
        }}
      >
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
                fontSize: 16,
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
                fontSize: 16,
              }}
            >
              <User size={16} color={brandColors.primary} />
              <LocalizedText text={messages.navbar.profile} />
            </button>
            <button className="min-h-11 inline-flex items-center justify-start gap-3 cursor-pointer type-button text-left"
              type="button"
              onClick={handleUpgradeNavigation}
              style={{
                padding: "0 14px",
                borderRadius: "var(--radius-lg)",
                border: `1px solid ${withBrandOpacity("primary", 0.28)}`,
                background: isLightTheme
                  ? `linear-gradient(135deg, ${withThemeOpacity("surface", 0.94)} 0%, ${withThemeOpacity("surfaceStrong", 0.82)} 100%)`
                  : withThemeOpacity("surface", 0.18),
                color: isLightTheme ? themeColors.text : "#ffffff",
                fontSize: 16,
              }}
            >
              <ArrowUpCircle size={16} color={brandColors.primary} />
              <span>Upgrade</span>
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
                fontSize: 16,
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
                fontSize: 16,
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
                  borderRadius: "9999px",
                  background: itemIsActive
                    ? "var(--pill-active-gradient)"
                    : baseMobilePanelButtonStyle.background,
                  color: itemIsActive
                    ? "var(--pill-active-fg)"
                    : baseMobilePanelButtonStyle.color,
                  borderColor: itemIsActive
                    ? "transparent"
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
                      fontSize: 16,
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
                            fontSize: 16.5,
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
            {...('external' in item && item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            style={{
              ...baseMobilePanelButtonStyle,
              borderRadius: "9999px",
              background: itemIsActive
                ? "var(--pill-active-gradient)"
                : baseMobilePanelButtonStyle.background,
              color: itemIsActive
                ? "var(--pill-active-fg)"
                : baseMobilePanelButtonStyle.color,
              borderColor: itemIsActive
                ? "transparent"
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
              onClick={handleUpgradeNavigation}
              style={{
                ...baseMobilePanelButtonStyle,
              }}
            >
              <ArrowUpCircle size={16} />
              <span>Upgrade</span>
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
                borderRadius: 9999,
                border: "none",
                background: brandGradients.diagonal,
                color: "#ffffff",
                fontSize: 16,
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
        <div className="grid mt-1"
          style={{
            gridTemplateColumns: "1fr",
          }}
        >
          <button className="min-h-11 type-button inline-flex items-center justify-center gap-2"
            type="button"
            onClick={() => handleSignIn("/dashboard")}
            disabled={isAuthBusy}
            style={{
              padding: "0 20px",
              borderRadius: "9999px",
              border: "none",
              background: "var(--pill-active-gradient)",
              color: "var(--pill-active-fg)",
              fontSize: 15,
              lineHeight: 1.1,
              cursor: isAuthBusy ? "wait" : "pointer",
              opacity: isAuthBusy ? 0.84 : 1,
              boxShadow: navLinkActiveShadow,
            }}
          >
            {isAuthBusy ? <LoaderCircle size={16} className="animate-spin" /> : null}
            <LocalizedText text={messages.navbar.signIn} />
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
      {/* GPU-composited scroll progress ribbon (zero React re-renders) */}
      <div
        ref={progressBarRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 right-0 z-210 h-[2.5px] origin-left"
        style={{
          transform: "scaleX(0)",
          willChange: "transform",
          background: brandGradients.horizontal,
          boxShadow: `0 0 10px ${withBrandOpacity("primary", 0.6)}`,
        }}
      />
      <div className="relative overflow-visible isolate"
        style={{
          padding: useMobileMenu
            ? "10px 14px"
            : useCompactNavbar
              ? "10px 16px"
              : "8px 18px",
          borderRadius: isDockedNavbar ? 0 : "9999px",
          background: navPillBackground,
          backdropFilter: navGlassBlur,
          WebkitBackdropFilter: navGlassBlur,
          border: `1px solid ${isDockedNavbar ? navBrandBorder : navGlassBorder}`,
          boxShadow:
            "var(--glass-card-shadow)",
          transition:
            "border-radius 0.28s cubic-bezier(.22, 1, .36, 1), padding 0.28s cubic-bezier(.22, 1, .36, 1), border-color 0.28s ease",
        }}
      >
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
              unoptimized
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
                borderRadius: "9999px",
                border: `1px solid ${navGlassBorder}`,
                background: "var(--glass-elevated-bg)",
                transition:
                  "transform 0.2s ease, background-color 0.2s ease, border-color 0.2s ease",
              }}
              onMouseEnter={(event) => {
                event.currentTarget.style.transform = "translateY(-1px)";
                event.currentTarget.style.background = navHoverBackgroundStrong;
                event.currentTarget.style.borderColor = withBrandOpacity(
                  "primary",
                  0.28,
                );
              }}
              onMouseLeave={(event) => {
                event.currentTarget.style.transform = "translateY(0)";
                event.currentTarget.style.background = "var(--glass-elevated-bg)";
                event.currentTarget.style.borderColor = navGlassBorder;
              }}
            >
              <SunMoon size={18} />
            </button>

            {showLanguage ? renderLanguageSwitcher() : null}

            {!useMobileMenu && isAuthenticated ? renderProfileMenu() : null}

            {!useMobileMenu && !isAuthenticated ? (
              <button className="min-h-10 type-button inline-flex items-center justify-center gap-2"
                type="button"
                onClick={() => handleSignIn("/dashboard")}
                disabled={isAuthBusy}
                style={{
                  padding: useCompactNavbar ? "0 18px" : "0 22px",
                  borderRadius: "9999px",
                  border: "none",
                  background: "var(--pill-active-gradient)",
                  color: "var(--pill-active-fg)",
                  fontSize: 15,
                  lineHeight: 1.1,
                  cursor: isAuthBusy ? "wait" : "pointer",
                  opacity: isAuthBusy ? 0.84 : 1,
                  boxShadow: navLinkActiveShadow,
                  transition: "transform 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease",
                }}
                onMouseEnter={(event) => {
                  if (isAuthBusy) {
                    return;
                  }

                  event.currentTarget.style.transform = "translateY(-1px)";
                  event.currentTarget.style.opacity = "0.92";
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.style.transform = "translateY(0)";
                  event.currentTarget.style.opacity = isAuthBusy ? "0.84" : "1";
                }}
              >
                {isAuthBusy ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : null}
                <LocalizedText text={messages.navbar.signIn} />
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
                  borderRadius: "9999px",
                  border: `1px solid ${navGlassBorder}`,
                  background: "var(--glass-elevated-bg)",
                  color: isLightTheme ? "#203d57" : "#eff1f2",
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
