"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type CSSProperties,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  BookOpen,
  ChevronLeft,
  FileText,
  FolderKanban,
  Gauge,
  Globe2,
  Languages,
  LayoutDashboard,
  LogOut,
  MoonStar,
  MoreHorizontal,
  Search,
  Server,
  Settings,
  Shield,
  SunMedium,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { LocalizedText } from "@/components/LocalizedText";
import { useLocale } from "@/hooks/useLocale";
import { useTheme } from "@/hooks/useTheme";
import { getProjectById } from "@/data/deployments/deployment-data";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { getPublicAssetUrl } from "@/lib/assets";
import { signOutCompletely } from "@/lib/auth-client";
import { getSidebarCopy } from "@/lib/i18n/sidebarCopy";
import { readCachedProfileSnapshot } from "@/lib/profile-cache";
import { selectProfileState } from "@/store/selectors/profile-selectors";
import { selectSidebarCollapsed } from "@/store/selectors/ui-selectors";
import {
  hydrateProfileFromCache,
  loadCurrentProfile,
  resetProfileState,
} from "@/store/slices/profile-slice";
import {
  setSidebarCollapsed,
  toggleSidebarCollapsed,
} from "@/store/slices/ui-slice";
import { borderRadius } from "@/styles/border";
import {
  fontWeights,
  getResponsiveTitleTypography,
  typography,
} from "@/styles/typography";
import type { SidebarCopy } from "@/types/i18n";

type DashboardShellProps = {
  children: ReactNode;
  user: {
    id: string;
    name: string;
    email: string;
    subtitle: string;
    image?: string | null;
  };
};

type NavigationItem = {
  key: string;
  label: string;
  icon: LucideIcon;
  href?: string;
  match?: "exact" | "prefix";
};

type NavigationGroup = {
  key: string;
  section: string;
  items: NavigationItem[];
};

const applicationProjectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getDashboardNavigation(
  copy: SidebarCopy["navigation"],
): NavigationGroup[] {
  return [
    {
      key: "workspace",
      section: copy.sections.workspace,
      items: [
        {
          key: "projects",
          label: copy.workspaceItems.projects,
          icon: LayoutDashboard,
          href: "/dashboard",
        },
        {
          key: "deployments",
          label: copy.workspaceItems.deployments,
          icon: FolderKanban,
          href: "/deployments",
        },
      ],
    },
    {
      key: "security",
      section: copy.sections.security,
      items: [
        {
          key: "image-scanner",
          label: copy.workspaceItems.imageScanner,
          icon: Shield,
          href: "/image-scanner",
        },
      ],
    },
    {
      key: "observability",
      section: copy.sections.observability,
      items: [
        {
          key: "logs",
          label: copy.workspaceItems.logs,
          icon: FileText,
          href: "/logs",
        },
        {
          key: "monitoring",
          label: copy.workspaceItems.monitoring,
          icon: Gauge,
          href: "/monitoring",
        },
      ],
    },
    {
      key: "support",
      section: copy.sections.support,
      items: [
        {
          key: "guide",
          label: copy.workspaceItems.guide,
          icon: BookOpen,
          href: "/guide",
        },
      ],
    },
    {
      key: "settings",
      section: copy.sections.settings,
      items: [
        {
          key: "notification",
          label: copy.workspaceItems.notification,
          icon: Bell,
          href: "/notifications",
        },
        {
          key: "settings",
          label: copy.workspaceItems.settings,
          icon: Settings,
          href: "/settings",
        },
      ],
    },
  ];
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
    .slice(0, 2);
}

function getProjectNavigation(
  projectId: string,
  copy: SidebarCopy["navigation"],
): NavigationGroup[] {
  const isApplicationProject = applicationProjectIdPattern.test(projectId.trim());
  const projectItems: NavigationItem[] = [
    {
      key: "overview",
      label: copy.projectItems.overview,
      icon: LayoutDashboard,
      href: `/project/${projectId}`,
      match: "exact",
    },
    {
      key: "deployments",
      label: copy.projectItems.deployments,
      icon: FolderKanban,
      href: `/project/${projectId}/deployments`,
      match: "prefix",
    },
    {
      key: "logs",
      label: copy.projectItems.logs,
      icon: FileText,
      href: `/project/${projectId}/logs`,
      match: "prefix",
    },
    {
      key: "analytics",
      label: copy.projectItems.analytics,
      icon: BarChart3,
      href: `/project/${projectId}/analytics`,
      match: "prefix",
    },
  ];

  if (!isApplicationProject) {
    projectItems.splice(2, 0, {
      key: "console",
      label: copy.projectItems.console,
      icon: Server,
      href: `/project/${projectId}/console`,
      match: "prefix",
    });
  }

  return [
    {
      key: "project",
      section: copy.sections.project,
      items: projectItems,
    },
    {
      key: "platform",
      section: copy.sections.platform,
      items: [
        {
          key: "domains",
          label: copy.projectItems.domains,
          icon: Globe2,
          href: `/project/${projectId}/domains`,
          match: "prefix",
        },
        {
          key: "settings",
          label: copy.projectItems.settings,
          icon: Settings,
          href: `/project/${projectId}/settings`,
          match: "prefix",
        },
      ],
    },
  ];
}

function getDashboardProfileName(
  user: DashboardShellProps["user"],
  hasLoadedProfile: boolean,
  personal: {
    firstName: string;
    lastName: string;
    displayName: string;
    email: string;
  },
  fallbackName: string,
) {
  if (!hasLoadedProfile) {
    return user.name.trim() || user.email.trim() || fallbackName;
  }

  const joinedName = [personal.firstName, personal.lastName]
    .map((value) => value.trim())
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    personal.displayName.trim() ||
    joinedName ||
    user.name.trim() ||
    personal.email.trim() ||
    user.email.trim() ||
    fallbackName
  );
}

function DashboardAvatar({
  image,
  name,
  size = "md",
}: {
  image?: string | null;
  name: string;
  size?: "md" | "sm";
}) {
  const avatarSize = size === "md" ? 42 : 36;
  const initials = getInitials(name) || "A8";

  return (
    <div
      className="relative rounded-full overflow-hidden grid"
      style={{
        width: avatarSize,
        height: avatarSize,
        minWidth: avatarSize,
        minHeight: avatarSize,
        placeItems: "center",
        color: "#fff7ed",
        backgroundImage: image
          ? `url(${image})`
          : "radial-gradient(circle at 30% 30%, #ff8d4c 0%, #ff6a18 64%, #ff4d1f 100%)",
        backgroundSize: "cover",
        backgroundPosition: "center",
        boxShadow: "0 4px 10px rgb(255 106 24 / 0.12)",
      }}
    >
      {image ? null : (
        <span
          className="type-body-strong weight-extrabold"
          style={{
            letterSpacing: "0.06em",
            fontSize: size === "md" ? 14 : 12,
          }}
        >
          <LocalizedText text={initials} />
        </span>
      )}
    </div>
  );
}

function getDashboardPageMeta(pathname: string, copy: SidebarCopy["pages"]) {
  if (pathname === "/project/new" || pathname.startsWith("/project/new/")) {
    return copy.newProject;
  }

  if (pathname.startsWith("/project/") && pathname.endsWith("/deployments")) {
    return copy.projectDeployments;
  }

  if (pathname.startsWith("/project/") && pathname.endsWith("/logs")) {
    return copy.projectLogs;
  }

  if (pathname.startsWith("/project/") && pathname.endsWith("/analytics")) {
    return copy.projectAnalytics;
  }

  if (pathname.startsWith("/project/") && pathname.endsWith("/domains")) {
    return copy.projectDomains;
  }

  if (pathname.startsWith("/project/") && pathname.endsWith("/settings")) {
    return copy.projectSettings;
  }

  if (pathname === "/profile" || pathname.startsWith("/profile/")) {
    return copy.profile;
  }

  if (pathname === "/settings" || pathname.startsWith("/settings/")) {
    return copy.settings;
  }

  if (pathname === "/deployments" || pathname.startsWith("/deployments/")) {
    return copy.deployments;
  }

  if (pathname === "/logs" || pathname.startsWith("/logs/")) {
    return copy.logs;
  }

  if (pathname === "/monitoring" || pathname.startsWith("/monitoring/")) {
    return copy.monitoring;
  }

  if (pathname === "/guide" || pathname.startsWith("/guide/")) {
    return copy.guide;
  }

  if (pathname === "/notifications" || pathname.startsWith("/notifications/")) {
    return copy.notifications;
  }

  if (pathname === "/image-scanner" || pathname.startsWith("/image-scanner/")) {
    return copy.imageScanner;
  }

  if (pathname === "/project" || pathname.startsWith("/project/")) {
    return copy.projectOverview;
  }

  return copy.default;
}

function formatProjectRouteLabel(projectId: string) {
  return decodeURIComponent(projectId)
    .trim()
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ");
}

export function DashboardShell({ children, user }: DashboardShellProps) {
  const pathname = usePathname() ?? "";
  const dispatch = useAppDispatch();
  const { theme, setTheme } = useTheme();
  const { locale, setLocale } = useLocale();
  const sidebarCopy = getSidebarCopy(locale);
  const {
    cacheUserId: cachedProfileUserId,
    hasLoadedProfile,
    image: profileImage,
    loadedFromCache,
    loadingProfile,
    personal: profilePersonal,
  } = useAppSelector(selectProfileState);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const sidebarCollapsed = useAppSelector(selectSidebarCollapsed);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [brandHovered, setBrandHovered] = useState(false);
  const [toggleHovered, setToggleHovered] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [profileHover, setProfileHover] = useState(false);
  const [accountButtonHover, setAccountButtonHover] = useState(false);
  const [menuHover, setMenuHover] = useState<string | null>(null);
  const [signOutHover, setSignOutHover] = useState(false);
  const [isSigningOut, startSignOutTransition] = useTransition();

  useEffect(() => {
    const sessionUserId = user.id.trim();

    if (!sessionUserId || loadingProfile) {
      return;
    }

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

    if (
      hasLoadedProfile &&
      !loadedFromCache &&
      cachedProfileUserId === sessionUserId
    ) {
      return;
    }

    void dispatch(loadCurrentProfile(sessionUserId));
  }, [
    cachedProfileUserId,
    dispatch,
    hasLoadedProfile,
    loadedFromCache,
    loadingProfile,
    user.id,
  ]);

  useEffect(() => {
    const syncViewport = () => {
      const nextWidth = window.innerWidth;
      setViewportWidth((currentWidth) =>
        currentWidth === nextWidth ? currentWidth : nextWidth,
      );

      if (nextWidth < 860 && !sidebarCollapsed) {
        dispatch(setSidebarCollapsed(true));
      }
    };

    syncViewport();
    window.addEventListener("resize", syncViewport);

    return () => {
      window.removeEventListener("resize", syncViewport);
    };
  }, [dispatch, sidebarCollapsed]);

  useEffect(() => {
    if (!accountMenuOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!accountMenuRef.current?.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAccountMenuOpen(false);
      }
    };

    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [accountMenuOpen]);

  const palette =
    theme === "dark"
      ? {
          page: "#18120e",
          sidebar: "#1f1712",
          panel: "#241c16",
          panelSoft: "#2b221c",
          border: "#3a2f27",
          borderSoft: "#31271f",
          text: "#f6efe8",
          muted: "#b9a99a",
          mutedStrong: "#d8c8bb",
          accent: "#ff7a2f",
          accentSoft: "rgb(255 122 47 / 0.14)",
          shadow: "rgb(0 0 0 / 0.28)",
        }
      : {
          page: "#fbf8f3",
          sidebar: "#ffffff",
          panel: "#fffdf9",
          panelSoft: "#f7f2ea",
          border: "#e8dfd2",
          borderSoft: "#f1e9de",
          text: "#231f1a",
          muted: "#9f978b",
          mutedStrong: "#6f675e",
          accent: "#ff6a18",
          accentSoft: "#fff0e7",
          shadow: "rgb(45 27 12 / 0.06)",
        };

  const isMobile = viewportWidth > 0 && viewportWidth < 860;
  const isTablet = viewportWidth > 0 && viewportWidth < 1180;
  const isProjectCreationFlow =
    pathname === "/project/new" || pathname.startsWith("/project/new/");
  const projectMatch = pathname.match(/^\/project\/([^/]+)(?:\/([^/]+))?/);
  const currentProjectId = projectMatch?.[1]
    ? decodeURIComponent(projectMatch[1])
    : null;
  const currentProject = currentProjectId
    ? getProjectById(currentProjectId)
    : undefined;
  const currentProjectContext =
    currentProjectId && !isProjectCreationFlow
      ? {
          id: currentProjectId,
          name: currentProject?.name ?? formatProjectRouteLabel(currentProjectId),
        }
      : null;
  const isProjectScoped = Boolean(currentProjectContext);
  const pageMeta = getDashboardPageMeta(pathname, sidebarCopy.pages);
  const hideDashboardHeader = pathname === "/image-scanner";
  const isCompactSidebar = !isMobile && sidebarCollapsed;
  const useCompactAccountMenu = isCompactSidebar;
  const showSidebarSections = !isMobile || !sidebarCollapsed;
  const showSidebarLabels = !isCompactSidebar && showSidebarSections;
  const showBrandText = !isCompactSidebar;
  const showSidebarSearch = showSidebarSections && !isProjectScoped;
  const sidebarWidth = isCompactSidebar ? 96 : isTablet ? 236 : 250;
  const accountPanelWidth = useCompactAccountMenu ? 316 : 268;
  const contentShellSpacing = isMobile
    ? isProjectCreationFlow
      ? { top: 18, right: 26, bottom: 32, left: 26 }
      : { top: 18, right: 26, bottom: 28, left: 26 }
    : isTablet
      ? isProjectCreationFlow
        ? { top: 24, right: 34, bottom: 32, left: 34 }
        : isCompactSidebar
          ? { top: 22, right: 30, bottom: 30, left: 30 }
          : { top: 22, right: 38, bottom: 32, left: 36 }
      : isProjectCreationFlow
        ? { top: 28, right: 42, bottom: 34, left: 42 }
        : isCompactSidebar
          ? { top: 22, right: 34, bottom: 30, left: 32 }
          : { top: 24, right: 48, bottom: 34, left: 44 };
  const navigationGroups =
    isProjectScoped && currentProjectContext
      ? getProjectNavigation(currentProjectContext.id, sidebarCopy.navigation)
      : getDashboardNavigation(sidebarCopy.navigation);
  const dashboardUserName = getDashboardProfileName(
    user,
    hasLoadedProfile,
    profilePersonal,
    sidebarCopy.common.a8sUser,
  );
  const dashboardUserEmail = hasLoadedProfile
    ? profilePersonal.email.trim() ||
      user.email.trim() ||
      sidebarCopy.common.signedInUser
    : user.email || sidebarCopy.common.signedInUser;
  const dashboardUserImage = hasLoadedProfile ? profileImage : user.image;
  const workspaceName = dashboardUserName.trim()
    ? `${dashboardUserName.trim()} ${sidebarCopy.common.workspaceSuffix}`
    : `A8S ${sidebarCopy.common.workspaceSuffix}`;

  const handleSignOut = () => {
    setAccountMenuOpen(false);
    startSignOutTransition(async () => {
      dispatch(resetProfileState());
      await signOutCompletely("/home");
    });
  };

  const accountActionStyle = (id: string): CSSProperties => {
    const hovered = menuHover === id;

    return {
      minHeight: useCompactAccountMenu ? 44 : 50,
      width: "100%",
      padding: useCompactAccountMenu ? "0 10px" : "0 12px",
      borderRadius: borderRadius.lg,
      border: `1px solid ${hovered ? palette.border : palette.borderSoft}`,
      background: hovered
        ? `linear-gradient(180deg, ${palette.panel} 0%, ${palette.panelSoft} 100%)`
        : palette.panel,
      color: palette.text,
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: useCompactAccountMenu ? 10 : 12,
      textDecoration: "none",
      cursor: "pointer",
      boxShadow: hovered
        ? `0 4px 10px ${palette.shadow}`
        : "0 1px 0 rgb(255 255 255 / 0.03)",
      transition:
        "background-color 180ms ease, border-color 180ms ease, box-shadow 180ms ease, transform 180ms ease, color 180ms ease",
      transform: hovered ? "translateY(-1px)" : "translateY(0)",
      boxSizing: "border-box",
    };
  };

  const preferenceChipStyle = (active: boolean): CSSProperties => ({
    minHeight: useCompactAccountMenu ? 36 : 42,
    padding: useCompactAccountMenu ? "0 8px" : "0 10px",
    borderRadius: useCompactAccountMenu ? borderRadius.sm : borderRadius.md,
    border: `1px solid ${
      active
        ? "color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)"
        : "transparent"
    }`,
    background: active
      ? `linear-gradient(180deg, ${palette.accentSoft} 0%, color-mix(in srgb, ${palette.accentSoft} 78%, ${palette.panel} 22%) 100%)`
      : palette.panel,
    color: active ? palette.accent : palette.mutedStrong,
    width: "100%",
    display: "grid",
    gridTemplateColumns: `${useCompactAccountMenu ? 22 : 24}px minmax(0, 1fr)`,
    alignItems: "center",
    gap: useCompactAccountMenu ? 6 : 8,
    cursor: "pointer",
    ...typography.bodySm,
    fontWeight: active ? fontWeights.semibold : fontWeights.medium,
    textAlign: "center",
    boxShadow: active ? `0 3px 8px ${palette.shadow}` : "none",
    transition:
      "background-color 180ms ease, color 180ms ease, border-color 180ms ease, box-shadow 180ms ease, transform 180ms ease",
    transform: active ? "translateY(-1px)" : "translateY(0)",
  });

  const preferenceIconStyle = (active: boolean): CSSProperties => ({
    width: useCompactAccountMenu ? 22 : 24,
    height: useCompactAccountMenu ? 22 : 24,
    borderRadius: borderRadius.xs,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    background: active ? "#ffffff" : palette.panelSoft,
    color: active ? palette.accent : palette.mutedStrong,
    border: `1px solid ${active ? "rgb(255 255 255 / 0.82)" : palette.borderSoft}`,
  });
  const navItemStyle = (
    active: boolean,
    hovered: boolean,
    muted = false,
  ): CSSProperties => ({
    minHeight: isCompactSidebar ? 42 : 36,
    minWidth: isCompactSidebar ? 42 : undefined,
    width: isCompactSidebar ? 46 : "100%",
    padding: isCompactSidebar ? 0 : "0 12px",
    borderRadius: borderRadius.sm,
    display: "flex",
    alignItems: "center",
    justifyContent: isCompactSidebar ? "center" : "flex-start",
    justifySelf: isCompactSidebar ? "center" : "stretch",
    gap: isCompactSidebar ? 0 : 12,
    color: active
      ? palette.accent
      : hovered && !muted
        ? palette.text
        : palette.mutedStrong,
    textDecoration: "none",
    border: `1px solid ${active ? (theme === "dark" ? "rgb(255 122 47 / 0.3)" : "#ffd4bd") : "transparent"}`,
    background: active
      ? palette.accentSoft
      : hovered && !muted
        ? palette.panelSoft
        : "transparent",
    cursor: muted ? "default" : "pointer",
    ...typography.body,
    fontSize: 13,
    fontWeight: active ? fontWeights.semibold : fontWeights.medium,
    boxSizing: "border-box",
    transform: hovered && !muted ? "translateX(2px)" : "translateX(0)",
    transition:
      "background-color 180ms ease, color 180ms ease, border-color 180ms ease, transform 180ms ease, padding 220ms ease, gap 220ms ease",
  });
  const shellVars = {
    "--dashboard-page": palette.page,
    "--dashboard-sidebar": palette.sidebar,
    "--dashboard-panel": palette.panel,
    "--dashboard-panel-soft": palette.panelSoft,
    "--dashboard-border": palette.border,
    "--dashboard-border-soft": palette.borderSoft,
    "--dashboard-text": palette.text,
    "--dashboard-muted": palette.muted,
    "--dashboard-muted-strong": palette.mutedStrong,
    "--dashboard-accent": palette.accent,
    "--dashboard-accent-soft": palette.accentSoft,
    "--dashboard-shadow": palette.shadow,
  } as CSSProperties;

  return (
    <div
      className="grid w-full overflow-hidden"
      style={{
        ...shellVars,
        height: "100dvh",
        gridTemplateColumns:
          isProjectCreationFlow || isMobile
            ? "minmax(0, 1fr)"
            : `${sidebarWidth}px minmax(0, 1fr)`,
        background: palette.page,
        color: palette.text,
        colorScheme: theme,
        transition:
          "grid-template-columns 240ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {!isProjectCreationFlow ? (
        <aside
          className="self-start grid box-border z-2"
          style={{
            position: isMobile ? "relative" : "sticky",
            top: isMobile ? "auto" : 0,
            height: isMobile ? "auto" : "100dvh",
            padding: isCompactSidebar
              ? "12px 10px 14px"
              : isMobile
                ? "16px 16px 14px"
                : "12px 16px 14px",
            gridTemplateRows: showSidebarSections
              ? "auto auto minmax(0, 1fr) auto"
              : "auto",
            gap: isCompactSidebar ? 12 : isMobile ? 14 : 16,
            background: palette.sidebar,
            borderRadius: borderRadius.none,
            borderRight: isMobile ? "none" : `1px solid ${palette.borderSoft}`,
            borderBottom: isMobile ? `1px solid ${palette.borderSoft}` : "none",
            boxShadow: isMobile ? `0 6px 16px ${palette.shadow}` : "none",
            transition:
              "padding 240ms cubic-bezier(0.22, 1, 0.36, 1), gap 240ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 180ms ease",
          }}
        >
          <div
            className="relative flex items-center gap-2.5"
            style={{
              justifyContent: isCompactSidebar ? "center" : "flex-start",
              minHeight: isCompactSidebar ? 40 : isMobile ? 44 : 48,
              paddingRight: isMobile ? 40 : 0,
              transition: "min-height 240ms ease, justify-content 240ms ease",
            }}
          >
            {isProjectScoped ? (
              <Link
                className="inline-flex items-center no-underline rounded-xl"
                href="/dashboard"
                style={{
                  justifyContent: isCompactSidebar ? "center" : "flex-start",
                  gap: showBrandText ? 10 : 0,
                  transform: brandHovered
                    ? "translateY(-1px)"
                    : "translateY(0)",
                  opacity: brandHovered ? 0.92 : 1,
                  transition:
                    "transform 180ms ease, opacity 180ms ease, gap 220ms ease",
                  color: palette.text,
                  minHeight: isCompactSidebar ? 40 : 42,
                  padding: isCompactSidebar ? 0 : "0 10px 0 2px",
                }}
                onMouseEnter={() => setBrandHovered(true)}
                onMouseLeave={() => setBrandHovered(false)}
              >
                <ChevronLeft size={showBrandText ? 20 : 18} strokeWidth={2.2} />
                {showBrandText ? (
                  <span
                    className="type-body-strong weight-semibold"
                    style={{
                      color: palette.text,
                      fontSize: isMobile ? 18 : 16,
                      lineHeight: 1,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {sidebarCopy.common.back}
                  </span>
                ) : null}
              </Link>
            ) : (
              <Link
                className="inline-flex items-center no-underline rounded-xl"
                href="/home"
                style={{
                  justifyContent: isCompactSidebar ? "center" : "flex-start",
                  gap: showBrandText ? 12 : 0,
                  transform: brandHovered
                    ? "translateY(-1px)"
                    : "translateY(0)",
                  opacity: brandHovered ? 0.92 : 1,
                  transition:
                    "transform 180ms ease, opacity 180ms ease, gap 220ms ease",
                  minHeight: isCompactSidebar ? 40 : 42,
                  padding: isCompactSidebar ? 0 : "0 10px 0 2px",
                }}
                onMouseEnter={() => setBrandHovered(true)}
                onMouseLeave={() => setBrandHovered(false)}
              >
                <Image
                  className="block h-auto object-contain"
                  src={getPublicAssetUrl("/logo/Logo.svg")}
                  alt="A8S logo"
                  width={isCompactSidebar ? 52 : 76}
                  height={isCompactSidebar ? 24 : 34}
                  sizes={isCompactSidebar ? "52px" : "76px"}
                  priority
                  unoptimized
                />
                {showBrandText ? (
                  <span
                    className="type-body-strong weight-bold"
                    style={{
                      color: palette.accent,
                      fontSize: isMobile ? 23 : 19,
                      lineHeight: 1,
                      letterSpacing: "0.01em",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Autonomous
                  </span>
                ) : null}
              </Link>
            )}
            <button
              className="absolute rounded-lg inline-flex items-center justify-center cursor-pointer"
              type="button"
              aria-label={
                sidebarCollapsed
                  ? sidebarCopy.aria.openSidebar
                  : sidebarCopy.aria.closeSidebar
              }
              onClick={() => dispatch(toggleSidebarCollapsed())}
              onMouseEnter={() => setToggleHovered(true)}
              onMouseLeave={() => setToggleHovered(false)}
              style={{
                top: isMobile ? 12 : isCompactSidebar ? 11 : 18,
                right: isMobile ? 0 : isCompactSidebar ? -22 : -31,
                width: isMobile ? 28 : 22,
                height: isMobile ? 28 : 22,
                border: `1px solid ${palette.border}`,
                background: toggleHovered ? palette.panelSoft : palette.panel,
                color: toggleHovered ? palette.text : palette.mutedStrong,
                boxShadow: `0 3px 8px ${palette.shadow}`,
                transform: toggleHovered ? "scale(1.05)" : "scale(1)",
                transition:
                  "right 220ms ease, top 220ms ease, background-color 180ms ease, color 180ms ease, transform 180ms ease",
              }}
            >
              <ChevronLeft
                size={13}
                strokeWidth={2.2}
                style={{
                  transform: sidebarCollapsed
                    ? "rotate(180deg)"
                    : "rotate(0deg)",
                  transition: "transform 220ms ease",
                }}
              />
            </button>
          </div>

          {isProjectScoped && currentProjectContext ? (
            <div
              className="grid gap-2 rounded-4.5"
              style={{
                padding: showSidebarLabels ? "10px 12px" : "10px 0",
                borderRadius: borderRadius.xl,
                border: `1px solid ${palette.borderSoft}`,
                background:
                  theme === "dark"
                    ? `linear-gradient(180deg, ${palette.panel} 0%, ${palette.panelSoft} 100%)`
                    : `linear-gradient(180deg, ${palette.panelSoft} 0%, ${palette.panel} 100%)`,
                justifyItems: showSidebarLabels ? "stretch" : "center",
              }}
            >
              <div
                className="inline-flex items-center min-w-0"
                style={{
                  justifyContent: showSidebarLabels ? "flex-start" : "center",
                  gap: showSidebarLabels ? 10 : 0,
                }}
              >
                <span
                  className="w-6 h-4 grid"
                  style={{
                    placeItems: "center",
                    flexShrink: 0,
                  }}
                >
                  <Image
                    className="object-contain"
                    src={getPublicAssetUrl("/logo/Logo.svg")}
                    alt="Project logo"
                    width={24}
                    height={16}
                    sizes="24px"
                  />
                </span>
                {showSidebarLabels ? (
                  <div className="grid gap-0.5 min-w-0">
                    <span
                      className="type-body-strong overflow-hidden"
                      style={{
                        color: palette.text,
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                        fontSize: 14,
                      }}
                    >
                      <LocalizedText text={currentProjectContext.name} />
                    </span>
                    <span
                      className="type-body-sm"
                      style={{
                        color: palette.muted,
                      }}
                    >
                      <LocalizedText text={pageMeta.title} />
                    </span>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {showSidebarSearch ? (
            <div
              className="grid gap-1.5"
              style={{
                paddingBottom: showSidebarLabels ? 8 : 4,
              }}
            >
              {showSidebarLabels ? (
                <p
                  className="type-caption m-0 uppercase pl-2.5"
                  style={{
                    color: palette.muted,
                    letterSpacing: "0.08em",
                    fontSize: 10,
                    lineHeight: 1.2,
                  }}
                >
                  <LocalizedText text={sidebarCopy.search.title} />
                </p>
              ) : null}
              <label
                className="rounded-xl flex items-center box-border"
                style={{
                  minHeight: isCompactSidebar ? 40 : 42,
                  minWidth: isCompactSidebar ? 42 : undefined,
                  width: isCompactSidebar ? 46 : "100%",
                  padding: isCompactSidebar ? 0 : "0 12px",
                  border: `1px solid ${searchFocused ? palette.accent : palette.border}`,
                  background: palette.panel,
                  justifyContent: isCompactSidebar ? "center" : "flex-start",
                  justifySelf: isCompactSidebar ? "center" : "stretch",
                  gap: isCompactSidebar ? 0 : 10,
                  boxShadow: searchFocused
                    ? `0 0 0 4px ${palette.accentSoft}`
                    : "none",
                  transition: "border-color 180ms ease, box-shadow 180ms ease",
                }}
              >
                <Search size={16} color={palette.text} />
                {showSidebarLabels ? (
                  <input
                    className="w-full type-body-sm"
                    type="text"
                    placeholder={sidebarCopy.search.placeholder}
                    aria-label={sidebarCopy.search.ariaLabel}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setSearchFocused(false)}
                    style={{
                      border: "none",
                      outline: "none",
                      background: "transparent",
                      color: palette.text,
                      fontSize: 13,
                    }}
                  />
                ) : null}
              </label>
            </div>
          ) : null}

          {showSidebarSections ? (
            <nav
              className="grid gap-3 content-start min-h-0 overflow-hidden"
              aria-label={sidebarCopy.aria.dashboardSections}
            >
              {navigationGroups.map((group) => (
                <div className="grid gap-1.5" key={group.key}>
                  {showSidebarLabels ? (
                    <div
                      className="grid pl-2.5"
                      style={{
                        gap: group.key === "workspace" ? 4 : 0,
                      }}
                    >
                      <p
                        className="type-caption m-0 uppercase"
                        style={{
                          color: palette.muted,
                          letterSpacing: "0.08em",
                          fontSize: 10,
                          lineHeight: 1.2,
                        }}
                      >
                        <LocalizedText text={group.section} />
                      </p>
                      {group.key === "workspace" ? (
                        <p
                          className="type-body-sm m-0 pl-px"
                          style={{
                            color: palette.mutedStrong,
                            fontSize: 12,
                            lineHeight: 1.35,
                            letterSpacing: 0,
                          }}
                        >
                          <LocalizedText text={workspaceName} />
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                  <div className="grid gap-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const itemKey = `${group.key}-${item.key}`;
                      const isActive =
                        item.href != null &&
                        ((item.match ?? "prefix") === "exact"
                          ? pathname === item.href
                          : pathname === item.href ||
                            pathname.startsWith(`${item.href}/`));
                      const isHovered = hoveredNav === itemKey;

                      if (item.href) {
                        return (
                          <Link
                            key={item.key}
                            href={item.href}
                            style={navItemStyle(isActive, isHovered)}
                            onMouseEnter={() => setHoveredNav(itemKey)}
                            onMouseLeave={() => setHoveredNav(null)}
                          >
                            <Icon size={16} strokeWidth={2} />
                            {showSidebarLabels ? (
                              <span>
                                <LocalizedText text={item.label} />
                              </span>
                            ) : null}
                          </Link>
                        );
                      }

                      return (
                        <div
                          key={item.key}
                          style={navItemStyle(false, isHovered, true)}
                          onMouseEnter={() => setHoveredNav(itemKey)}
                          onMouseLeave={() => setHoveredNav(null)}
                        >
                          <Icon size={16} strokeWidth={2} />
                          {showSidebarLabels ? (
                            <span>
                              <LocalizedText text={item.label} />
                            </span>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          ) : null}

          {showSidebarSections ? (
            <div
              className="grid gap-2"
              style={{
                marginTop: showSidebarLabels ? 18 : 12,
                paddingTop: showSidebarLabels ? 16 : 12,
                borderTop: `1px solid ${palette.borderSoft}`,
              }}
            >
              <div className="relative" ref={accountMenuRef}>
                <div
                  className="grid items-center"
                  style={{
                    borderRadius: borderRadius.lg,
                    gridTemplateColumns: isCompactSidebar
                      ? "1fr"
                      : "auto minmax(0, 1fr) auto",
                    justifyItems: isCompactSidebar ? "center" : "stretch",
                    gap: isCompactSidebar ? 10 : 12,
                    padding: isCompactSidebar ? "12px 0 12px" : "12px 12px",
                    width: isCompactSidebar ? 56 : "100%",
                    marginInline: isCompactSidebar ? "auto" : undefined,
                    border: `1px solid ${
                      profileHover || accountMenuOpen
                        ? palette.accent
                        : palette.borderSoft
                    }`,
                    background:
                      profileHover || accountMenuOpen
                        ? `linear-gradient(180deg, ${palette.panelSoft} 0%, ${palette.panel} 100%)`
                        : `linear-gradient(180deg, ${palette.panel} 0%, ${palette.panelSoft} 100%)`,
                    transition:
                      "border-color 180ms ease, background 180ms ease, box-shadow 180ms ease, transform 180ms ease",
                    boxShadow:
                      profileHover || accountMenuOpen
                        ? `0 5px 12px ${palette.shadow}`
                        : "0 8px 18px transparent",
                    transform: profileHover
                      ? "translateY(-1px)"
                      : "translateY(0)",
                  }}
                  onMouseEnter={() => setProfileHover(true)}
                  onMouseLeave={() => setProfileHover(false)}
                >
                  <DashboardAvatar
                    image={dashboardUserImage}
                    name={dashboardUserName}
                    size={isCompactSidebar ? "sm" : "md"}
                  />

                  {showSidebarLabels ? (
                    <div className="min-w-0 grid gap-1.25">
                      <p
                        className="type-body-strong m-0 overflow-hidden"
                        style={{
                          color: palette.text,
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          fontSize: 14,
                        }}
                      >
                        <LocalizedText text={dashboardUserName} />
                      </p>
                      <div className="inline-flex items-center gap-0 min-w-0">
                        <p
                          className="type-caption m-0 overflow-hidden normal-case"
                          style={{
                            color: palette.muted,
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            letterSpacing: 0,
                          }}
                        >
                          <LocalizedText text={dashboardUserEmail} />
                        </p>
                      </div>
                    </div>
                  ) : null}

                  <button
                    className="w-8.5 h-8.5 p-0 rounded-full inline-flex items-center justify-center cursor-pointer"
                    type="button"
                    aria-label={sidebarCopy.aria.openAccountMenu}
                    aria-expanded={accountMenuOpen}
                    onClick={() => setAccountMenuOpen((current) => !current)}
                    onMouseEnter={() => setAccountButtonHover(true)}
                    onMouseLeave={() => setAccountButtonHover(false)}
                    style={{
                      border: `1px solid ${
                        accountButtonHover || accountMenuOpen
                          ? palette.accent
                          : "transparent"
                      }`,
                      background:
                        accountButtonHover || accountMenuOpen
                          ? palette.accentSoft
                          : "transparent",
                      color:
                        accountButtonHover || accountMenuOpen
                          ? palette.accent
                          : palette.mutedStrong,
                      justifySelf: isCompactSidebar ? "center" : "end",
                      transition:
                        "background-color 180ms ease, color 180ms ease, border-color 180ms ease, transform 180ms ease",
                      transform: accountButtonHover
                        ? "translateY(-1px)"
                        : "translateY(0)",
                    }}
                  >
                    <MoreHorizontal size={18} />
                  </button>
                </div>

                {accountMenuOpen ? (
                  <div
                    className="max-w-[calc(100vw-32px)] grid z-10 box-border overflow-x-hidden overflow-y-auto"
                    style={{
                      position: useCompactAccountMenu ? "fixed" : "absolute",
                      bottom: isMobile
                        ? "calc(100% + 14px)"
                        : useCompactAccountMenu
                          ? 20
                          : 0,
                      left: isMobile
                        ? "auto"
                        : useCompactAccountMenu
                          ? sidebarWidth + 14
                          : `calc(100% + ${isCompactSidebar ? 14 : 18}px)`,
                      right: isMobile ? 0 : "auto",
                      width: accountPanelWidth,
                      maxHeight: useCompactAccountMenu
                        ? "calc(100dvh - 40px)"
                        : "calc(100dvh - 32px)",
                      padding: useCompactAccountMenu ? 12 : 16,
                      gap: useCompactAccountMenu ? 12 : 16,
                      borderRadius: useCompactAccountMenu
                        ? borderRadius.xl
                        : borderRadius.xxl,
                      border: `1px solid ${palette.border}`,
                      background:
                        theme === "dark"
                          ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 88%, #090909 12%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 78%, #101010 22%) 100%)"
                          : "linear-gradient(180deg, #ffffff 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, #ffffff 18%) 100%)",
                      boxShadow: `0 6px 14px ${palette.shadow}`,
                      backdropFilter: "blur(8px)",
                    }}
                  >
                    <div
                      className="grid"
                      style={{
                        gap: useCompactAccountMenu ? 10 : 12,
                      }}
                    >
                      <div
                        className="grid items-center min-w-0"
                        style={{
                          borderRadius: borderRadius.lg,
                          gap: useCompactAccountMenu ? 10 : 10,
                          gridTemplateColumns: "auto minmax(0, 1fr)",
                          padding: useCompactAccountMenu ? 10 : 12,
                          border: `1px solid ${palette.borderSoft}`,
                          background:
                            theme === "dark"
                              ? `linear-gradient(180deg, ${palette.panelSoft} 0%, color-mix(in srgb, ${palette.panel} 88%, #111111 12%) 100%)`
                              : `linear-gradient(180deg, ${palette.panelSoft} 0%, ${palette.panel} 100%)`,
                          boxShadow: `inset 0 1px 0 rgb(255 255 255 / ${theme === "dark" ? "0.04" : "0.75"})`,
                        }}
                      >
                        <DashboardAvatar
                          image={dashboardUserImage}
                          name={dashboardUserName}
                          size="md"
                        />
                        <div className="min-w-0 grid gap-0.5">
                          <p
                            className="type-body-strong m-0 overflow-hidden"
                            style={{
                              color: palette.text,
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              fontSize: useCompactAccountMenu ? 14 : 15,
                            }}
                          >
                            <LocalizedText text={dashboardUserName} />
                          </p>
                          <p
                            className="type-body m-0 overflow-hidden"
                            style={{
                              color: palette.muted,
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              fontSize: useCompactAccountMenu ? 12 : 13,
                            }}
                          >
                            <LocalizedText text={dashboardUserEmail} />
                          </p>
                        </div>
                      </div>

                      <div
                        className="grid"
                        style={{
                          gap: useCompactAccountMenu ? 9 : 10,
                        }}
                      >
                        <div
                          className="grid"
                          style={{
                            borderRadius: borderRadius.lg,
                            gap: useCompactAccountMenu ? 8 : 8,
                            padding: useCompactAccountMenu ? 8 : 10,
                            background:
                              theme === "dark"
                                ? `linear-gradient(180deg, ${palette.panelSoft} 0%, color-mix(in srgb, ${palette.panel} 90%, #111111 10%) 100%)`
                                : `linear-gradient(180deg, ${palette.panelSoft} 0%, ${palette.panel} 100%)`,
                            border: `1px solid ${palette.borderSoft}`,
                          }}
                        >
                          <p
                            className="type-caption m-0 uppercase"
                            style={{
                              color: palette.muted,
                              letterSpacing: useCompactAccountMenu
                                ? "0.12em"
                                : "0.08em",
                              fontSize: useCompactAccountMenu ? 9 : 10,
                              padding: useCompactAccountMenu
                                ? "0 2px"
                                : "0 4px",
                            }}
                          >
                            <LocalizedText text={sidebarCopy.account.account} />
                          </p>
                          <Link
                            href="/profile"
                            onClick={() => setAccountMenuOpen(false)}
                            onMouseEnter={() => setMenuHover("profile")}
                            onMouseLeave={() => setMenuHover(null)}
                            style={accountActionStyle("profile")}
                          >
                            <span className="inline-flex items-center gap-2.5">
                              <span
                                style={{
                                  ...preferenceIconStyle(
                                    menuHover === "profile",
                                  ),
                                  flexShrink: 0,
                                }}
                              >
                                <UserRound size={14} />
                              </span>
                              <span
                                className="type-body-strong"
                                style={{
                                  color: palette.text,
                                  fontSize: useCompactAccountMenu ? 13 : 14,
                                  lineHeight: 1,
                                }}
                              >
                                <LocalizedText
                                  text={sidebarCopy.account.profile}
                                />
                              </span>
                            </span>
                            <UserRound size={14} color={palette.muted} />
                          </Link>

                          <Link
                            href="/settings"
                            onClick={() => setAccountMenuOpen(false)}
                            onMouseEnter={() => setMenuHover("settings")}
                            onMouseLeave={() => setMenuHover(null)}
                            style={accountActionStyle("settings")}
                          >
                            <span className="inline-flex items-center gap-2.5">
                              <span
                                style={{
                                  ...preferenceIconStyle(
                                    menuHover === "settings",
                                  ),
                                  flexShrink: 0,
                                }}
                              >
                                <Settings size={14} />
                              </span>
                              <span
                                className="type-body-strong"
                                style={{
                                  color: palette.text,
                                  fontSize: useCompactAccountMenu ? 13 : 14,
                                  lineHeight: 1,
                                }}
                              >
                                <LocalizedText
                                  text={sidebarCopy.account.settings}
                                />
                              </span>
                            </span>
                            <Settings size={14} color={palette.muted} />
                          </Link>

                          <div
                            className="h-px"
                            style={{
                              background: palette.borderSoft,
                              margin: "0 4px",
                            }}
                          />

                          <div
                            className="grid gap-2.5"
                            style={{
                              padding: useCompactAccountMenu
                                ? "0 1px 1px"
                                : "2px 2px 2px",
                            }}
                          >
                            <div className="grid gap-2">
                              <div className="flex items-center justify-between gap-3">
                                <span
                                  className="type-body-sm weight-semibold"
                                  style={{
                                    color: palette.mutedStrong,
                                    letterSpacing: "0.01em",
                                    fontSize: useCompactAccountMenu ? 11 : 12,
                                  }}
                                >
                                  <LocalizedText
                                    text={sidebarCopy.account.theme}
                                  />
                                </span>
                                <span
                                  className="type-caption normal-case"
                                  style={{
                                    color: palette.muted,
                                    letterSpacing: 0,
                                    fontSize: useCompactAccountMenu ? 10 : 11,
                                  }}
                                >
                                  <LocalizedText
                                    text={
                                      theme === "dark"
                                        ? sidebarCopy.account.darkMode
                                        : sidebarCopy.account.lightMode
                                    }
                                  />
                                </span>
                              </div>
                              <div
                                className="grid"
                                style={{
                                  borderRadius: borderRadius.lg,
                                  gridTemplateColumns:
                                    "repeat(2, minmax(0, 1fr))",
                                  gap: useCompactAccountMenu ? 6 : 8,
                                  padding: useCompactAccountMenu ? 3 : 4,
                                  background:
                                    "color-mix(in srgb, var(--dashboard-panel) 92%, transparent)",
                                  border: `1px solid ${palette.border}`,
                                }}
                              >
                                <button
                                  type="button"
                                  onClick={() => setTheme("light")}
                                  style={preferenceChipStyle(theme === "light")}
                                >
                                  <span
                                    style={preferenceIconStyle(
                                      theme === "light",
                                    )}
                                  >
                                    <SunMedium size={13} />
                                  </span>
                                  <span
                                    className="justify-self-center text-center"
                                    style={{
                                      color:
                                        theme === "light"
                                          ? palette.accent
                                          : palette.text,
                                    }}
                                  >
                                    <LocalizedText
                                      text={sidebarCopy.account.light}
                                    />
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setTheme("dark")}
                                  style={preferenceChipStyle(theme === "dark")}
                                >
                                  <span
                                    style={preferenceIconStyle(
                                      theme === "dark",
                                    )}
                                  >
                                    <MoonStar size={13} />
                                  </span>
                                  <span
                                    className="justify-self-center text-center"
                                    style={{
                                      color:
                                        theme === "dark"
                                          ? palette.accent
                                          : palette.text,
                                    }}
                                  >
                                    <LocalizedText
                                      text={sidebarCopy.account.dark}
                                    />
                                  </span>
                                </button>
                              </div>
                            </div>

                            <div className="grid gap-2">
                              <div className="flex items-center justify-between gap-3">
                                <span
                                  className="type-body-sm weight-semibold"
                                  style={{
                                    color: palette.mutedStrong,
                                    letterSpacing: "0.01em",
                                    fontSize: useCompactAccountMenu ? 11 : 12,
                                  }}
                                >
                                  <LocalizedText
                                    text={sidebarCopy.account.language}
                                  />
                                </span>
                                <span
                                  className="type-caption normal-case"
                                  style={{
                                    color: palette.muted,
                                    letterSpacing: 0,
                                    fontSize: useCompactAccountMenu ? 10 : 11,
                                  }}
                                >
                                  <LocalizedText
                                    text={
                                      locale === "EN"
                                        ? sidebarCopy.account.english
                                        : sidebarCopy.account.khmer
                                    }
                                  />
                                </span>
                              </div>
                              <div
                                className="grid"
                                style={{
                                  borderRadius: borderRadius.lg,
                                  gridTemplateColumns:
                                    "repeat(2, minmax(0, 1fr))",
                                  gap: useCompactAccountMenu ? 6 : 8,
                                  padding: useCompactAccountMenu ? 3 : 4,
                                  background:
                                    "color-mix(in srgb, var(--dashboard-panel) 92%, transparent)",
                                  border: `1px solid ${palette.border}`,
                                }}
                              >
                                <button
                                  type="button"
                                  onClick={() => setLocale("EN")}
                                  style={preferenceChipStyle(locale === "EN")}
                                >
                                  <span
                                    style={preferenceIconStyle(locale === "EN")}
                                  >
                                    <Languages size={13} />
                                  </span>
                                  <span
                                    className="justify-self-center text-center"
                                    style={{
                                      color:
                                        locale === "EN"
                                          ? palette.accent
                                          : palette.text,
                                    }}
                                  >
                                    <LocalizedText
                                      text={sidebarCopy.account.english}
                                    />
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setLocale("KH")}
                                  style={preferenceChipStyle(locale === "KH")}
                                >
                                  <span
                                    style={preferenceIconStyle(locale === "KH")}
                                  >
                                    <Languages size={13} />
                                  </span>
                                  <span
                                    className="justify-self-center text-center"
                                    style={{
                                      color:
                                        locale === "KH"
                                          ? palette.accent
                                          : palette.text,
                                    }}
                                  >
                                    <LocalizedText
                                      text={sidebarCopy.account.khmer}
                                    />
                                  </span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        <button
                          className="w-full inline-flex items-center type-body-strong justify-between"
                          type="button"
                          onClick={handleSignOut}
                          disabled={isSigningOut}
                          onMouseEnter={() => setSignOutHover(true)}
                          onMouseLeave={() => setSignOutHover(false)}
                          style={{
                            minHeight: useCompactAccountMenu ? 44 : 50,
                            borderRadius: borderRadius.lg,
                            padding: useCompactAccountMenu
                              ? "0 10px"
                              : "0 12px",
                            gap: useCompactAccountMenu ? 10 : 12,
                            border: `1px solid ${
                              signOutHover
                                ? "color-mix(in srgb, var(--dashboard-accent) 22%, var(--dashboard-border) 78%)"
                                : palette.borderSoft
                            }`,
                            background: signOutHover
                              ? `linear-gradient(180deg, ${palette.panel} 0%, ${palette.panelSoft} 100%)`
                              : palette.panel,
                            color: palette.text,
                            cursor: isSigningOut ? "wait" : "pointer",
                            boxShadow: signOutHover
                              ? `0 5px 12px ${palette.shadow}`
                              : "none",
                            fontSize: useCompactAccountMenu ? 13 : 14,
                            transition:
                              "background-color 180ms ease, border-color 180ms ease, box-shadow 180ms ease, transform 180ms ease",
                            transform: signOutHover
                              ? "translateY(-1px)"
                              : "translateY(0)",
                          }}
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <span
                              style={{
                                ...preferenceIconStyle(signOutHover),
                                flexShrink: 0,
                                color: signOutHover
                                  ? palette.accent
                                  : palette.mutedStrong,
                              }}
                            >
                              <LogOut size={14} />
                            </span>
                            <span>
                              <LocalizedText
                                text={
                                  isSigningOut
                                    ? sidebarCopy.account.signingOut
                                    : sidebarCopy.account.signOut
                                }
                              />
                            </span>
                          </span>
                          <LogOut size={14} color={palette.muted} />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </aside>
      ) : null}

      <div
        className="min-w-0 min-h-0 w-full max-w-full grid box-border overflow-hidden"
        style={{
          gridTemplateRows:
            isProjectCreationFlow || hideDashboardHeader ? "1fr" : "auto 1fr",
          gap:
            isProjectCreationFlow || hideDashboardHeader
              ? 0
              : isMobile
                ? 20
                : 28,
          padding: 0,
          transition: "grid-template-rows 240ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {!isProjectCreationFlow && !hideDashboardHeader ? (
          <header
            className="flex items-center justify-between"
            style={{
              padding: `${contentShellSpacing.top}px ${contentShellSpacing.right}px ${
                isMobile ? 16 : 18
              }px ${contentShellSpacing.left}px`,
              borderBottom: `1px solid ${palette.borderSoft}`,
              background: "transparent",
              boxShadow: "none",
            }}
          >
            <h1
              className="type-title m-0"
              style={{
                color: palette.text,
                ...getResponsiveTitleTypography(isMobile ? 640 : 1280, {
                  fontSize: {
                    mobile: 24,
                    desktop: 28,
                  },
                  lineHeight: {
                    default: 1.1,
                  },
                  letterSpacing: "-0.03em",
                }),
              }}
            >
              <LocalizedText text={pageMeta.title} />
            </h1>
          </header>
        ) : null}

        <main
          className="min-w-0 min-h-0 w-full max-w-full overflow-y-auto overflow-x-hidden select-text"
          style={{
            WebkitUserSelect: "text",
            background: "transparent",
          }}
        >
          <div
            className="min-w-0 min-h-full box-border"
            style={{
              padding: `${
                isProjectCreationFlow ? contentShellSpacing.top : 0
              }px ${contentShellSpacing.right}px ${contentShellSpacing.bottom}px ${contentShellSpacing.left}px`,
            }}
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
