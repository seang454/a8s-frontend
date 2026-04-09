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
  Settings,
  Shield,
  SunMedium,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useLocale } from "@/hooks/useLocale";
import { useTheme } from "@/hooks/useTheme";
import { getProjectById } from "@/data/deployments/deployment-data";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { getPublicAssetUrl } from "@/lib/assets";
import { signOutCompletely } from "@/lib/auth-client";
import { selectSidebarCollapsed } from "@/store/selectors/ui-selectors";
import {
  setSidebarCollapsed,
  toggleSidebarCollapsed,
} from "@/store/slices/ui-slice";
import { fontWeights, typography } from "@/styles/typography";

type DashboardShellProps = {
  children: ReactNode;
  user: {
    name: string;
    email: string;
    subtitle: string;
    image?: string | null;
  };
};

type NavigationItem = {
  label: string;
  icon: LucideIcon;
  href?: string;
  match?: "exact" | "prefix";
};

type NavigationGroup = {
  section: string;
  items: NavigationItem[];
};

const dashboardNavigation: NavigationGroup[] = [
  {
    section: "Workspace",
    items: [
      { label: "Projects", icon: LayoutDashboard, href: "/dashboard" },
      { label: "Deployments", icon: FolderKanban, href: "/deployments" },
    ],
  },
  {
    section: "Security",
    items: [{ label: "Image Scanner", icon: Shield }],
  },
  {
    section: "Observability",
    items: [
      { label: "Logs", icon: FileText },
      { label: "Monitoring", icon: Gauge },
    ],
  },
  {
    section: "Support",
    items: [{ label: "Guide", icon: BookOpen }],
  },
  {
    section: "Settings",
    items: [
      { label: "Notification", icon: Bell },
      { label: "Setting", icon: Settings, href: "/settings" },
    ],
  },
];

function getProjectNavigation(projectId: string): NavigationGroup[] {
  return [
    {
      section: "Project",
      items: [
        {
          label: "Overview",
          icon: LayoutDashboard,
          href: `/project/${projectId}`,
          match: "exact",
        },
        {
          label: "Deployments",
          icon: FolderKanban,
          href: `/project/${projectId}/deployments`,
          match: "prefix",
        },
        { label: "Logs", icon: FileText },
        { label: "Analytics", icon: BarChart3 },
      ],
    },
    {
      section: "Platform",
      items: [
        { label: "Domains", icon: Globe2, href: `/project/${projectId}#project-domains` },
        { label: "Settings", icon: Settings, href: "/settings" },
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
      style={{
        width: avatarSize,
        height: avatarSize,
        minWidth: avatarSize,
        minHeight: avatarSize,
        position: "relative",
        borderRadius: 999,
        overflow: "hidden",
        display: "grid",
        placeItems: "center",
        color: "#fff7ed",
        backgroundImage: image
          ? `url(${image})`
          : "radial-gradient(circle at 30% 30%, #ff8d4c 0%, #ff6a18 64%, #ff4d1f 100%)",
        backgroundSize: "cover",
        backgroundPosition: "center",
        boxShadow: "0 10px 20px rgb(255 106 24 / 0.14)",
      }}
    >
      {image ? null : (
        <span
          style={{
            ...typography.bodyStrong,
            fontWeight: fontWeights.extrabold,
            letterSpacing: "0.06em",
            fontSize: size === "md" ? 14 : 12,
          }}
        >
          {initials}
        </span>
      )}
    </div>
  );
}

function getDashboardPageMeta(pathname: string) {
  if (pathname === "/project/new" || pathname.startsWith("/project/new/")) {
    return {
      eyebrow: "Workspace",
      title: "New Project",
      description: "Choose an architecture and continue shaping your next deployment flow.",
    };
  }

  if (pathname.startsWith("/project/") && pathname.endsWith("/deployments")) {
    return {
      eyebrow: "Project",
      title: "Deployments",
      description: "All deployment versions and release history for this project.",
    };
  }

  if (pathname === "/profile" || pathname.startsWith("/profile/")) {
    return {
      eyebrow: "Account",
      title: "Profile",
      description: "Identity, personal details, and access overview.",
    };
  }

  if (pathname === "/settings" || pathname.startsWith("/settings/")) {
    return {
      eyebrow: "Preferences",
      title: "Settings",
      description: "Alerts, interface mood, and workspace preferences.",
    };
  }

  if (pathname === "/deployments" || pathname.startsWith("/deployments/")) {
    return {
      eyebrow: "Projects",
      title: "Deployments",
      description: "Each project owns its deployment history, previews, and production rollouts.",
    };
  }

  if (pathname === "/project" || pathname.startsWith("/project/")) {
    return {
      eyebrow: "Project",
      title: "Overview",
      description: "Deployment, domains, checks, observability, and analytics for the current project.",
    };
  }

  return {
    eyebrow: "Workspace",
    title: "Projects",
    description: "Project navigation, search, and quick creation tools.",
  };
}

export function DashboardShell({ children, user }: DashboardShellProps) {
  const livePathname = usePathname();
  const dispatch = useAppDispatch();
  const { theme, setTheme } = useTheme();
  const { locale, setLocale } = useLocale();
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const sidebarCollapsed = useAppSelector(selectSidebarCollapsed);
  const [pathname, setPathname] = useState("");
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
    setPathname(livePathname);
  }, [livePathname]);

  useEffect(() => {
    const syncViewport = () => {
      const nextWidth = window.innerWidth;
      setViewportWidth(nextWidth);

      if (nextWidth < 860) {
        dispatch(setSidebarCollapsed(true));
      }
    };

    syncViewport();
    window.addEventListener("resize", syncViewport);

    return () => {
      window.removeEventListener("resize", syncViewport);
    };
  }, [dispatch]);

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
  const projectMatch = pathname.match(/^\/project\/([^/]+)(?:\/([^/]+))?/);
  const currentProjectId = projectMatch?.[1] ? decodeURIComponent(projectMatch[1]) : null;
  const currentProject = currentProjectId ? getProjectById(currentProjectId) : undefined;
  const isProjectScoped = Boolean(currentProject);
  const isProjectCreationFlow =
    pathname === "/project/new" || pathname.startsWith("/project/new/");
  const pageMeta = getDashboardPageMeta(pathname);
  const isCompactSidebar = !isMobile && sidebarCollapsed;
  const showSidebarSections = !isMobile || !sidebarCollapsed;
  const showSidebarLabels = !isCompactSidebar && showSidebarSections;
  const showBrandText = !isCompactSidebar;
  const showSidebarSearch = showSidebarSections && !isProjectScoped;
  const sidebarWidth = isCompactSidebar ? 96 : isTablet ? 236 : 250;
  const accountPanelWidth = isCompactSidebar ? 238 : 268;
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
  const navigationGroups = isProjectScoped && currentProject
    ? getProjectNavigation(currentProject.id)
    : dashboardNavigation;
  const workspaceName = user.name?.trim()
    ? `${user.name.trim()} Workspace`
    : "A8S Workspace";

  const handleSignOut = () => {
    setAccountMenuOpen(false);
    startSignOutTransition(async () => {
      await signOutCompletely("/home");
    });
  };

  const accountActionStyle = (id: string): CSSProperties => {
    const hovered = menuHover === id;

    return {
      minHeight: 50,
      width: "100%",
      padding: "0 12px",
      borderRadius: 14,
      border: `1px solid ${hovered ? palette.border : palette.borderSoft}`,
      background: hovered
        ? `linear-gradient(180deg, ${palette.panel} 0%, ${palette.panelSoft} 100%)`
        : palette.panel,
      color: palette.text,
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      textDecoration: "none",
      cursor: "pointer",
      boxShadow: hovered ? `0 10px 18px ${palette.shadow}` : "0 1px 0 rgb(255 255 255 / 0.03)",
      transition:
        "background-color 180ms ease, border-color 180ms ease, box-shadow 180ms ease, transform 180ms ease, color 180ms ease",
      transform: hovered ? "translateY(-1px)" : "translateY(0)",
      boxSizing: "border-box",
    };
  };

  const preferenceChipStyle = (active: boolean): CSSProperties => ({
    minHeight: 42,
    padding: "0 10px",
    borderRadius: 12,
    border: `1px solid ${
      active ? "color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)" : "transparent"
    }`,
    background: active
      ? `linear-gradient(180deg, ${palette.accentSoft} 0%, color-mix(in srgb, ${palette.accentSoft} 78%, ${palette.panel} 22%) 100%)`
      : palette.panel,
    color: active ? palette.accent : palette.mutedStrong,
    width: "100%",
    display: "grid",
    gridTemplateColumns: "24px minmax(0, 1fr)",
    alignItems: "center",
    gap: 8,
    cursor: "pointer",
    ...typography.bodySm,
    fontWeight: active ? fontWeights.semibold : fontWeights.medium,
    textAlign: "center",
    boxShadow: active ? `0 8px 14px ${palette.shadow}` : "none",
    transition:
      "background-color 180ms ease, color 180ms ease, border-color 180ms ease, box-shadow 180ms ease, transform 180ms ease",
    transform: active ? "translateY(-1px)" : "translateY(0)",
  });

  const preferenceIconStyle = (active: boolean): CSSProperties => ({
    width: 24,
    height: 24,
    borderRadius: 8,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    background: active ? "#ffffff" : palette.panelSoft,
    color: active ? palette.accent : palette.mutedStrong,
    border: `1px solid ${active ? "rgb(255 255 255 / 0.82)" : palette.borderSoft}`,
  });
  const navItemStyle = (active: boolean, hovered: boolean, muted = false): CSSProperties => ({
    minHeight: isCompactSidebar ? 42 : 36,
    minWidth: isCompactSidebar ? 42 : undefined,
    width: isCompactSidebar ? 46 : "100%",
    padding: isCompactSidebar ? 0 : "0 12px",
    borderRadius: 10,
    display: "flex",
    alignItems: "center",
    justifyContent: isCompactSidebar ? "center" : "flex-start",
    justifySelf: isCompactSidebar ? "center" : "stretch",
    gap: isCompactSidebar ? 0 : 12,
    color: active ? palette.accent : hovered && !muted ? palette.text : palette.mutedStrong,
    textDecoration: "none",
    border: `1px solid ${active ? (theme === "dark" ? "rgb(255 122 47 / 0.3)" : "#ffd4bd") : "transparent"}`,
    background: active ? palette.accentSoft : hovered && !muted ? palette.panelSoft : "transparent",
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
      style={{
        ...shellVars,
        height: "100dvh",
        display: "grid",
        gridTemplateColumns:
          isProjectCreationFlow || isMobile
            ? "minmax(0, 1fr)"
            : `${sidebarWidth}px minmax(0, 1fr)`,
        width: "100%",
        background: palette.page,
        color: palette.text,
        colorScheme: theme,
        overflow: "hidden",
        transition: "grid-template-columns 240ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {!isProjectCreationFlow ? (
        <aside
          style={{
            position: isMobile ? "relative" : "sticky",
            top: isMobile ? "auto" : 0,
            alignSelf: "start",
            height: isMobile ? "auto" : "100dvh",
            padding: isCompactSidebar ? "12px 10px 14px" : isMobile ? "16px 16px 14px" : "12px 16px 14px",
            display: "grid",
            gridTemplateRows: showSidebarSections ? "auto auto minmax(0, 1fr) auto" : "auto",
            gap: isCompactSidebar ? 12 : isMobile ? 14 : 16,
            background: palette.sidebar,
            borderRight: isMobile ? "none" : `1px solid ${palette.borderSoft}`,
            borderBottom: isMobile ? `1px solid ${palette.borderSoft}` : "none",
            boxSizing: "border-box",
            boxShadow: isMobile ? `0 10px 24px ${palette.shadow}` : "none",
            zIndex: 2,
            transition:
              "padding 240ms cubic-bezier(0.22, 1, 0.36, 1), gap 240ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 180ms ease",
          }}
        >
        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: isCompactSidebar ? "center" : "flex-start",
            gap: 10,
            minHeight: isCompactSidebar ? 40 : isMobile ? 44 : 48,
            paddingRight: isMobile ? 40 : 0,
            transition: "min-height 240ms ease, justify-content 240ms ease",
          }}
        >
          {isProjectScoped ? (
            <Link
              href="/dashboard"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: isCompactSidebar ? "center" : "flex-start",
                gap: showBrandText ? 10 : 0,
                textDecoration: "none",
                transform: brandHovered ? "translateY(-1px)" : "translateY(0)",
                opacity: brandHovered ? 0.92 : 1,
                transition: "transform 180ms ease, opacity 180ms ease, gap 220ms ease",
                color: palette.text,
                minHeight: isCompactSidebar ? 40 : 42,
                padding: isCompactSidebar ? 0 : "0 10px 0 2px",
                borderRadius: 12,
              }}
              onMouseEnter={() => setBrandHovered(true)}
              onMouseLeave={() => setBrandHovered(false)}
            >
              <ChevronLeft size={showBrandText ? 20 : 18} strokeWidth={2.2} />
              {showBrandText ? (
                <span
                  style={{
                    ...typography.bodyStrong,
                    color: palette.text,
                    fontWeight: fontWeights.semibold,
                    fontSize: isMobile ? 18 : 16,
                    lineHeight: 1,
                    whiteSpace: "nowrap",
                  }}
                >
                  Back
                </span>
              ) : null}
            </Link>
          ) : (
            <Link
              href="/home"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: isCompactSidebar ? "center" : "flex-start",
                gap: showBrandText ? 12 : 0,
                textDecoration: "none",
                transform: brandHovered ? "translateY(-1px)" : "translateY(0)",
                opacity: brandHovered ? 0.92 : 1,
                transition: "transform 180ms ease, opacity 180ms ease, gap 220ms ease",
              }}
              onMouseEnter={() => setBrandHovered(true)}
              onMouseLeave={() => setBrandHovered(false)}
            >
              <Image
                src={getPublicAssetUrl("/logo/Logo.svg")}
                alt="A8S logo"
                width={isCompactSidebar ? 52 : 76}
                height={isCompactSidebar ? 24 : 34}
                unoptimized
                style={{
                  display: "block",
                  width: isCompactSidebar ? 52 : 76,
                  height: "auto",
                  objectFit: "contain",
                  transition: "width 220ms ease",
                }}
              />
              {showBrandText ? (
                <span
                  style={{
                    ...typography.bodyStrong,
                    color: palette.accent,
                    fontWeight: fontWeights.bold,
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
              type="button"
              aria-label={sidebarCollapsed ? "Open dashboard sidebar" : "Close dashboard sidebar"}
              onClick={() => dispatch(toggleSidebarCollapsed())}
              onMouseEnter={() => setToggleHovered(true)}
              onMouseLeave={() => setToggleHovered(false)}
            style={{
              position: "absolute",
              top: isMobile ? 12 : isCompactSidebar ? 11 : 18,
              right: isMobile ? 0 : isCompactSidebar ? -22 : -31,
              width: isMobile ? 28 : 22,
              height: isMobile ? 28 : 22,
              border: `1px solid ${palette.border}`,
              borderRadius: 8,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              background: toggleHovered ? palette.panelSoft : palette.panel,
              color: toggleHovered ? palette.text : palette.mutedStrong,
              cursor: "pointer",
              boxShadow: `0 6px 14px ${palette.shadow}`,
              transform: toggleHovered ? "scale(1.05)" : "scale(1)",
              transition:
                "right 220ms ease, top 220ms ease, background-color 180ms ease, color 180ms ease, transform 180ms ease",
            }}
          >
            <ChevronLeft
              size={13}
              strokeWidth={2.2}
              style={{
                transform: sidebarCollapsed ? "rotate(180deg)" : "rotate(0deg)",
                transition: "transform 220ms ease",
              }}
            />
          </button>
        </div>

        {isProjectScoped && currentProject ? (
          <div
            style={{
              display: "grid",
              gap: 8,
              padding: showSidebarLabels ? "10px 12px" : "10px 0",
              borderRadius: 18,
              border: `1px solid ${palette.borderSoft}`,
              background:
                theme === "dark"
                  ? `linear-gradient(180deg, ${palette.panel} 0%, ${palette.panelSoft} 100%)`
                  : `linear-gradient(180deg, ${palette.panelSoft} 0%, ${palette.panel} 100%)`,
              justifyItems: showSidebarLabels ? "stretch" : "center",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: showSidebarLabels ? "flex-start" : "center",
                gap: showSidebarLabels ? 10 : 0,
                minWidth: 0,
              }}
            >
              <span
                style={{
                  width: 24,
                  height: 16,
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                }}
              >
                <Image
                  src={getPublicAssetUrl("/logo/Logo.svg")}
                  alt="Project logo"
                  width={24}
                  height={16}
                  sizes="24px"
                  style={{ width: "24px", height: "16px", objectFit: "contain" }}
                />
              </span>
              {showSidebarLabels ? (
                <div style={{ display: "grid", gap: 2, minWidth: 0 }}>
                  <span
                    style={{
                      ...typography.bodyStrong,
                      color: palette.text,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      fontSize: 14,
                    }}
                  >
                    {currentProject.name}
                  </span>
                  <span
                    style={{
                      ...typography.bodySm,
                      color: palette.muted,
                    }}
                  >
                    {pageMeta.title}
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {showSidebarSearch ? (
          <div
            style={{
              display: "grid",
              gap: 6,
              paddingBottom: showSidebarLabels ? 8 : 4,
            }}
          >
            {showSidebarLabels ? (
              <p
                style={{
                  ...typography.caption,
                  margin: 0,
                  color: palette.muted,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  fontSize: 10,
                  lineHeight: 1.2,
                  paddingLeft: 10,
                }}
              >
                Search
              </p>
            ) : null}
            <label
              style={{
                minHeight: isCompactSidebar ? 40 : 42,
                minWidth: isCompactSidebar ? 42 : undefined,
                width: isCompactSidebar ? 46 : "100%",
                padding: isCompactSidebar ? 0 : "0 12px",
                borderRadius: 12,
                border: `1px solid ${searchFocused ? palette.accent : palette.border}`,
                background: palette.panel,
                display: "flex",
                alignItems: "center",
                justifyContent: isCompactSidebar ? "center" : "flex-start",
                justifySelf: isCompactSidebar ? "center" : "stretch",
                gap: isCompactSidebar ? 0 : 10,
                boxShadow: searchFocused ? `0 0 0 4px ${palette.accentSoft}` : "none",
                transition: "border-color 180ms ease, box-shadow 180ms ease",
                boxSizing: "border-box",
              }}
            >
              <Search size={16} color={palette.text} />
              {showSidebarLabels ? (
                <input
                  type="text"
                  placeholder="Search workspace"
                  aria-label="Search workspace"
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  style={{
                    width: "100%",
                    border: "none",
                    outline: "none",
                    background: "transparent",
                    color: palette.text,
                    ...typography.bodySm,
                    fontSize: 13,
                  }}
                />
              ) : null}
            </label>
          </div>
        ) : null}

        {showSidebarSections ? (
          <nav
            aria-label="Dashboard sections"
            style={{
              display: "grid",
              gap: 12,
              alignContent: "start",
              minHeight: 0,
              overflow: "hidden",
            }}
          >
            {navigationGroups.map((group) => (
              <div
                key={group.section}
                style={{
                  display: "grid",
                  gap: 6,
                }}
              >
                {showSidebarLabels ? (
                  <div
                    style={{
                      display: "grid",
                      gap: group.section === "Workspace" ? 4 : 0,
                      paddingLeft: 10,
                    }}
                  >
                    <p
                      style={{
                        ...typography.caption,
                        margin: 0,
                        color: palette.muted,
                        textTransform: "uppercase",
                        letterSpacing: "0.08em",
                        fontSize: 10,
                        lineHeight: 1.2,
                      }}
                    >
                      {group.section}
                    </p>
                    {group.section === "Workspace" ? (
                      <p
                        style={{
                          ...typography.bodySm,
                          margin: 0,
                      color: palette.mutedStrong,
                      fontSize: 12,
                      lineHeight: 1.35,
                      letterSpacing: 0,
                      paddingLeft: 1,
                    }}
                  >
                    {workspaceName}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                <div
                  style={{
                    display: "grid",
                    gap: 2,
                  }}
                >
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const itemKey = `${group.section}-${item.label}`;
                    const isActive =
                      item.href != null
                      && ((item.match ?? "prefix") === "exact"
                        ? pathname === item.href
                        : pathname === item.href || pathname.startsWith(`${item.href}/`));
                    const isHovered = hoveredNav === itemKey;

                    if (item.href) {
                      return (
                        <Link
                          key={item.label}
                          href={item.href}
                          style={navItemStyle(isActive, isHovered)}
                          onMouseEnter={() => setHoveredNav(itemKey)}
                          onMouseLeave={() => setHoveredNav(null)}
                        >
                          <Icon size={16} strokeWidth={2} />
                          {showSidebarLabels ? <span>{item.label}</span> : null}
                        </Link>
                      );
                    }

                    return (
                      <div
                        key={item.label}
                        style={navItemStyle(false, isHovered, true)}
                        onMouseEnter={() => setHoveredNav(itemKey)}
                        onMouseLeave={() => setHoveredNav(null)}
                      >
                        <Icon size={16} strokeWidth={2} />
                        {showSidebarLabels ? <span>{item.label}</span> : null}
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
            style={{
              display: "grid",
              gap: 8,
              marginTop: showSidebarLabels ? 18 : 12,
              paddingTop: showSidebarLabels ? 16 : 12,
              borderTop: `1px solid ${palette.borderSoft}`,
            }}
          >
            <div
              ref={accountMenuRef}
              style={{
                position: "relative",
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: isCompactSidebar ? "1fr" : "auto minmax(0, 1fr) auto",
                  alignItems: "center",
                  justifyItems: isCompactSidebar ? "center" : "stretch",
                  gap: isCompactSidebar ? 10 : 12,
                  padding: isCompactSidebar ? "12px 0 12px" : "12px 12px",
                  width: isCompactSidebar ? 56 : "100%",
                  marginInline: isCompactSidebar ? "auto" : undefined,
                  borderRadius: 18,
                  border: `1px solid ${
                    profileHover || accountMenuOpen ? palette.accent : palette.borderSoft
                  }`,
                  background:
                    profileHover || accountMenuOpen
                      ? `linear-gradient(180deg, ${palette.panelSoft} 0%, ${palette.panel} 100%)`
                      : `linear-gradient(180deg, ${palette.panel} 0%, ${palette.panelSoft} 100%)`,
                  transition:
                    "border-color 180ms ease, background 180ms ease, box-shadow 180ms ease, transform 180ms ease",
                  boxShadow:
                    profileHover || accountMenuOpen
                      ? `0 12px 24px ${palette.shadow}`
                      : "0 8px 18px transparent",
                  transform: profileHover ? "translateY(-1px)" : "translateY(0)",
                }}
                onMouseEnter={() => setProfileHover(true)}
                onMouseLeave={() => setProfileHover(false)}
              >
                <DashboardAvatar
                  image={user.image}
                  name={user.name}
                  size={isCompactSidebar ? "sm" : "md"}
                />

                {showSidebarLabels ? (
                  <div
                    style={{
                      minWidth: 0,
                      display: "grid",
                      gap: 5,
                    }}
                  >
                    <p
                      style={{
                        ...typography.bodyStrong,
                        margin: 0,
                        color: palette.text,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        fontSize: 14,
                      }}
                    >
                      {user.name}
                    </p>
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 0,
                        minWidth: 0,
                      }}
                    >
                      <p
                        style={{
                          ...typography.caption,
                          margin: 0,
                          color: palette.muted,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          textTransform: "none",
                          letterSpacing: 0,
                        }}
                      >
                        {user.email}
                      </p>
                    </div>
                  </div>
                ) : null}

                <button
                  type="button"
                  aria-label="Open account menu"
                  aria-expanded={accountMenuOpen}
                  onClick={() => setAccountMenuOpen((current) => !current)}
                  onMouseEnter={() => setAccountButtonHover(true)}
                  onMouseLeave={() => setAccountButtonHover(false)}
                  style={{
                    width: 34,
                    height: 34,
                    padding: 0,
                    borderRadius: 999,
                    border: `1px solid ${
                      accountButtonHover || accountMenuOpen ? palette.accent : "transparent"
                    }`,
                    background:
                      accountButtonHover || accountMenuOpen ? palette.accentSoft : "transparent",
                    color:
                      accountButtonHover || accountMenuOpen
                        ? palette.accent
                        : palette.mutedStrong,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    justifySelf: isCompactSidebar ? "center" : "end",
                    transition: "background-color 180ms ease, color 180ms ease, border-color 180ms ease, transform 180ms ease",
                    transform: accountButtonHover ? "translateY(-1px)" : "translateY(0)",
                  }}
                >
                  <MoreHorizontal size={18} />
                </button>
              </div>

              {accountMenuOpen ? (
                <div
                  style={{
                    position: "absolute",
                    bottom: isMobile ? "calc(100% + 14px)" : 0,
                    left: isMobile ? "auto" : `calc(100% + ${isCompactSidebar ? 14 : 18}px)`,
                    right: isMobile ? 0 : "auto",
                    width: accountPanelWidth,
                    maxWidth: "calc(100vw - 32px)",
                    padding: 16,
                    borderRadius: 28,
                    border: `1px solid ${palette.border}`,
                    background:
                      theme === "dark"
                        ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 88%, #090909 12%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 78%, #101010 22%) 100%)"
                        : "linear-gradient(180deg, #ffffff 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, #ffffff 18%) 100%)",
                    boxShadow: `0 30px 56px ${palette.shadow}`,
                    backdropFilter: "blur(18px)",
                    display: "grid",
                    gap: 16,
                    zIndex: 10,
                    boxSizing: "border-box",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      display: "grid",
                      gap: 12,
                    }}
                  >
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "auto minmax(0, 1fr)",
                        gap: 10,
                        alignItems: "center",
                        minWidth: 0,
                        padding: "12px",
                        borderRadius: 18,
                        border: `1px solid ${palette.borderSoft}`,
                        background:
                          theme === "dark"
                            ? `linear-gradient(180deg, ${palette.panelSoft} 0%, color-mix(in srgb, ${palette.panel} 88%, #111111 12%) 100%)`
                            : `linear-gradient(180deg, ${palette.panelSoft} 0%, ${palette.panel} 100%)`,
                        boxShadow: `inset 0 1px 0 rgb(255 255 255 / ${theme === "dark" ? "0.04" : "0.75"})`,
                      }}
                    >
                      <DashboardAvatar image={user.image} name={user.name} size="md" />
                      <div
                        style={{
                          minWidth: 0,
                          display: "grid",
                          gap: 2,
                        }}
                      >
                        <p
                          style={{
                            ...typography.bodyStrong,
                            margin: 0,
                            color: palette.text,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            fontSize: 15,
                          }}
                        >
                          {user.name}
                        </p>
                        <p
                          style={{
                            ...typography.body,
                            margin: 0,
                            color: palette.muted,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            fontSize: 13,
                          }}
                        >
                          {user.email}
                        </p>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gap: 10,
                      }}
                    >
                      <div
                        style={{
                          display: "grid",
                          gap: 8,
                          padding: "10px",
                          borderRadius: 18,
                          background:
                            theme === "dark"
                              ? `linear-gradient(180deg, ${palette.panelSoft} 0%, color-mix(in srgb, ${palette.panel} 90%, #111111 10%) 100%)`
                              : `linear-gradient(180deg, ${palette.panelSoft} 0%, ${palette.panel} 100%)`,
                          border: `1px solid ${palette.borderSoft}`,
                        }}
                      >
                        <p
                          style={{
                            ...typography.caption,
                            margin: 0,
                            color: palette.muted,
                            textTransform: "uppercase",
                            letterSpacing: "0.08em",
                            fontSize: 10,
                            padding: "0 4px",
                          }}
                        >
                          Account
                        </p>
                        <Link
                          href="/profile"
                          onClick={() => setAccountMenuOpen(false)}
                          onMouseEnter={() => setMenuHover("profile")}
                          onMouseLeave={() => setMenuHover(null)}
                          style={accountActionStyle("profile")}
                        >
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 10,
                            }}
                          >
                            <span
                              style={{
                                ...preferenceIconStyle(menuHover === "profile"),
                                flexShrink: 0,
                              }}
                            >
                              <UserRound size={14} />
                            </span>
                            <span
                              style={{
                                ...typography.bodyStrong,
                                color: palette.text,
                                fontSize: 14,
                                lineHeight: 1,
                              }}
                            >
                              Profile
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
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 10,
                            }}
                          >
                            <span
                              style={{
                                ...preferenceIconStyle(menuHover === "settings"),
                                flexShrink: 0,
                              }}
                            >
                              <Settings size={14} />
                            </span>
                            <span
                              style={{
                                ...typography.bodyStrong,
                                color: palette.text,
                                fontSize: 14,
                                lineHeight: 1,
                              }}
                            >
                              Settings
                            </span>
                          </span>
                          <Settings size={14} color={palette.muted} />
                        </Link>

                        <div
                          style={{
                            height: 1,
                            background: palette.borderSoft,
                            margin: "0 4px",
                          }}
                        />

                        <div
                          style={{
                            display: "grid",
                            gap: 10,
                            padding: "2px 2px 2px",
                          }}
                        >
                          <div style={{ display: "grid", gap: 8 }}>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: 12,
                              }}
                            >
                              <span
                                style={{
                                  ...typography.bodySm,
                                  color: palette.mutedStrong,
                                  fontWeight: fontWeights.semibold,
                                  letterSpacing: "0.01em",
                                  fontSize: 12,
                                }}
                              >
                                Theme
                              </span>
                              <span
                                style={{
                                  ...typography.caption,
                                  color: palette.muted,
                                  textTransform: "none",
                                  letterSpacing: 0,
                                  fontSize: 11,
                                }}
                              >
                                {theme === "dark" ? "Dark mode" : "Light mode"}
                              </span>
                            </div>
                            <div
                              style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                                gap: 8,
                                padding: 4,
                                borderRadius: 16,
                                background: "color-mix(in srgb, var(--dashboard-panel) 92%, transparent)",
                                border: `1px solid ${palette.border}`,
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => setTheme("light")}
                                style={preferenceChipStyle(theme === "light")}
                              >
                                <span style={preferenceIconStyle(theme === "light")}>
                                  <SunMedium size={13} />
                                </span>
                                <span
                                  style={{
                                    color: theme === "light" ? palette.accent : palette.text,
                                    justifySelf: "center",
                                    textAlign: "center",
                                  }}
                                >
                                  Light
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setTheme("dark")}
                                style={preferenceChipStyle(theme === "dark")}
                              >
                                <span style={preferenceIconStyle(theme === "dark")}>
                                  <MoonStar size={13} />
                                </span>
                                <span
                                  style={{
                                    color: theme === "dark" ? palette.accent : palette.text,
                                    justifySelf: "center",
                                    textAlign: "center",
                                  }}
                                >
                                  Dark
                                </span>
                              </button>
                            </div>
                          </div>

                          <div style={{ display: "grid", gap: 8 }}>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: 12,
                              }}
                            >
                              <span
                                style={{
                                  ...typography.bodySm,
                                  color: palette.mutedStrong,
                                  fontWeight: fontWeights.semibold,
                                  letterSpacing: "0.01em",
                                  fontSize: 12,
                                }}
                              >
                                Language
                              </span>
                              <span
                                style={{
                                  ...typography.caption,
                                  color: palette.muted,
                                  textTransform: "none",
                                  letterSpacing: 0,
                                  fontSize: 11,
                                }}
                              >
                                {locale === "EN" ? "English" : "Khmer"}
                              </span>
                            </div>
                            <div
                              style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                                gap: 8,
                                padding: 4,
                                borderRadius: 16,
                                background: "color-mix(in srgb, var(--dashboard-panel) 92%, transparent)",
                                border: `1px solid ${palette.border}`,
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => setLocale("EN")}
                                style={preferenceChipStyle(locale === "EN")}
                              >
                                <span style={preferenceIconStyle(locale === "EN")}>
                                  <Languages size={13} />
                                </span>
                                <span
                                  style={{
                                    color: locale === "EN" ? palette.accent : palette.text,
                                    justifySelf: "center",
                                    textAlign: "center",
                                  }}
                                >
                                  English
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setLocale("KH")}
                                style={preferenceChipStyle(locale === "KH")}
                              >
                                <span style={preferenceIconStyle(locale === "KH")}>
                                  <Languages size={13} />
                                </span>
                                <span
                                  style={{
                                    color: locale === "KH" ? palette.accent : palette.text,
                                    justifySelf: "center",
                                    textAlign: "center",
                                  }}
                                >
                                  Khmer
                                </span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                    <button
                      type="button"
                      onClick={handleSignOut}
                      disabled={isSigningOut}
                      onMouseEnter={() => setSignOutHover(true)}
                      onMouseLeave={() => setSignOutHover(false)}
                      style={{
                        minHeight: 50,
                        width: "100%",
                        padding: "0 12px",
                        borderRadius: 14,
                        border: `1px solid ${
                          signOutHover
                            ? "color-mix(in srgb, var(--dashboard-accent) 22%, var(--dashboard-border) 78%)"
                            : palette.borderSoft
                        }`,
                        background: signOutHover
                          ? `linear-gradient(180deg, ${palette.panel} 0%, ${palette.panelSoft} 100%)`
                          : palette.panel,
                        color: palette.text,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 12,
                        cursor: isSigningOut ? "wait" : "pointer",
                        boxShadow: signOutHover ? `0 14px 24px ${palette.shadow}` : "none",
                        ...typography.bodyStrong,
                        fontSize: 14,
                        justifyContent: "space-between",
                        transition:
                          "background-color 180ms ease, border-color 180ms ease, box-shadow 180ms ease, transform 180ms ease",
                        transform: signOutHover ? "translateY(-1px)" : "translateY(0)",
                      }}
                    >
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 10,
                        }}
                      >
                        <span
                          style={{
                            ...preferenceIconStyle(signOutHover),
                            flexShrink: 0,
                            color: signOutHover ? palette.accent : palette.mutedStrong,
                          }}
                        >
                          <LogOut size={14} />
                        </span>
                        <span>{isSigningOut ? "Signing out..." : "Sign out"}</span>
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
        style={{
          minWidth: 0,
          minHeight: 0,
          width: "100%",
          maxWidth: "100%",
          display: "grid",
          gridTemplateRows: isProjectCreationFlow ? "1fr" : "auto 1fr",
          gap: isProjectCreationFlow ? 0 : isMobile ? 20 : 28,
          boxSizing: "border-box",
          overflow: "hidden",
          transition: "grid-template-rows 240ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {!isProjectCreationFlow ? (
          <header
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: `${contentShellSpacing.top}px ${contentShellSpacing.right}px ${
                isMobile ? 16 : 18
              }px ${contentShellSpacing.left}px`,
              borderBottom: `1px solid ${palette.borderSoft}`,
            }}
          >
            <h1
              style={{
                ...typography.title,
                margin: 0,
                color: palette.text,
                fontSize: isMobile ? 24 : 28,
                lineHeight: 1.1,
              }}
            >
              {pageMeta.title}
            </h1>
          </header>
        ) : null}

        <main
          style={{
            minWidth: 0,
            minHeight: 0,
            width: "100%",
            maxWidth: "100%",
            overflowY: "auto",
            overflowX: "hidden",
            userSelect: "text",
            WebkitUserSelect: "text",
          }}
        >
          <div
            style={{
              minWidth: 0,
              minHeight: "100%",
              padding: `${
                isProjectCreationFlow ? contentShellSpacing.top : 0
              }px ${contentShellSpacing.right}px ${contentShellSpacing.bottom}px ${contentShellSpacing.left}px`,
              boxSizing: "border-box",
            }}
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
