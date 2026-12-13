"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type CSSProperties,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Archive,
  Boxes,
  BarChart3,
  Bell,
  ChevronLeft,
  Code2,
  FileText,
  FolderKanban,
  Gauge,
  Globe2,
  KeyRound,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  MoonStar,
  MoreHorizontal,
  Search,
  Server,
  Settings,
  Shield,
  ShieldCheck,
  SunMedium,
  UserRound,
  Users,
  X,
  Webhook,
  ArrowUpCircle,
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
import {
  resolveDatabaseEngineLogoSrc,
  toProjectSlug,
} from "@/lib/database-deployment-ui";
import { getSidebarCopy } from "@/lib/i18n/sidebarCopy";
import { fetchLiveApplicationProjectDetail } from "@/lib/live-project-client";
import { readCachedProfileSnapshot } from "@/lib/profile-cache";
import { selectClusterDeployments } from "@/store/selectors/cluster-deployments-selectors";
import { selectDatabaseDeployments } from "@/store/selectors/database-deployments-selectors";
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
import { GlobalCommandSearch } from "@/components/dashboard/GlobalCommandSearch";

import { GlobalBackupWatcher } from "@/components/dashboard/GlobalBackupWatcher";
import { WorkspaceProvisioningOverlay } from "@/components/dashboard/WorkspaceProvisioningOverlay";
import { NotificationBellDropdown } from "@/components/dashboard/NotificationBellDropdown";
import {
  type SystemCapabilityKey,
  useSystemCapabilities,
} from "@/hooks/useSystemCapabilities";

import { borderRadius } from "@/styles/border";

import {
  fontWeights,
  getResponsiveTitleTypography,
  typography,
} from "@/styles/typography";
import type { SidebarCopy } from "@/types/i18n";

// ─── Types ────────────────────────────────────────────────────────────────────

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
  activeSearchParam?: {
    key: string;
    values: readonly (string | null)[];
  };
  disabled?: boolean;
  capabilityKey?: SystemCapabilityKey;
};

type NavigationGroup = {
  key: string;
  section: string;
  items: NavigationItem[];
};

type Palette = {
  page: string;
  sidebar: string;
  panel: string;
  panelSoft: string;
  border: string;
  borderSoft: string;
  text: string;
  muted: string;
  mutedStrong: string;
  accent: string;
  accentSoft: string;
  shadow: string;
  overlay: string;
};

// ─── Pure helpers ─────────────────────────────────────────────────────────────

const applicationProjectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const projectDetailTabParam = "tab";
const projectDetailTabs = [
  "overview",
  "versions",
  "architecture",
  "webhook",
  "benchmark",
  "domains",
  "settings",
] as const;
type ProjectDetailTabId = (typeof projectDetailTabs)[number];

function getProjectDetailTab(value: string | null): ProjectDetailTabId {
  if (value === "canvas" || value === "architecture") {
    return "architecture";
  }

  return projectDetailTabs.includes(value as ProjectDetailTabId)
    ? (value as ProjectDetailTabId)
    : "overview";
}

function getNavigationPath(href: string) {
  return href.split(/[?#]/)[0] || href;
}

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
        {
          key: "clusters",
          label: "Clusters",
          icon: Server,
          href: "/clusters",
        },
        {
          key: "team",
          label: "Team",
          icon: Users,
          href: "/team",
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
      key: "settings",
      section: copy.sections.settings,
      items: [
        {
          key: "notification",
          label: copy.workspaceItems.notification,
          icon: Bell,
          href: "/notifications",
          capabilityKey: "notifications",
        },
        {
          key: "settings",
          label: copy.workspaceItems.settings,
          icon: Settings,
          href: "/settings",
        },
        {
          key: "upgrade",
          label: "Upgrade Plan",
          icon: ArrowUpCircle,
          href: "/upgrade",
          capabilityKey: "billing",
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
  options?: {
    showArchitecture?: boolean;
    status?: string;
  },
): NavigationGroup[] {
  const isApplicationProject = applicationProjectIdPattern.test(
    projectId.trim(),
  );
  const projectRootHref = `/project/${projectId}`;
  const showArchitecture = options?.showArchitecture ?? false;
  const applicationProjectItems: NavigationItem[] = [
    {
      key: "overview",
      label: copy.projectItems.overview,
      icon: LayoutDashboard,
      href: projectRootHref,
      match: "exact",
      activeSearchParam: {
        key: projectDetailTabParam,
        values: [null, "overview"],
      },
    },
    {
      key: "versions",
      label: copy.projectItems.versions,
      icon: FolderKanban,
      href: `${projectRootHref}?${projectDetailTabParam}=versions`,
      match: "exact",
      activeSearchParam: {
        key: projectDetailTabParam,
        values: ["versions"],
      },
    },
    {
      key: "webhook",
      label: copy.projectItems.webhook,
      icon: Webhook,
      href: `${projectRootHref}?${projectDetailTabParam}=webhook`,
      match: "exact",
      activeSearchParam: {
        key: projectDetailTabParam,
        values: ["webhook"],
      },
    },
    {
      key: "testing-kit",
      label: copy.projectItems.testingKit,
      icon: Gauge,
      href: `${projectRootHref}?${projectDetailTabParam}=benchmark`,
      match: "exact",
      activeSearchParam: {
        key: projectDetailTabParam,
        values: ["benchmark"],
      },
      disabled: options?.status === "FAILED",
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
    {
      key: "code-quality",
      label: "Code Quality",
      icon: Code2,
      href: `/project/${projectId}/code-quality`,
      match: "prefix",
      capabilityKey: "codeQuality",
    },
    {
      key: "security-report",
      label: "Security Report",
      icon: ShieldCheck,
      href: `/project/${projectId}/security-report`,
      match: "prefix",
      capabilityKey: "securityScanner",
    },
  ];
  if (showArchitecture) {
    applicationProjectItems.splice(2, 0, {
      key: "architecture",
      label: copy.projectItems.architecture,
      icon: Boxes,
      href: `${projectRootHref}?${projectDetailTabParam}=architecture`,
      match: "exact",
      activeSearchParam: {
        key: projectDetailTabParam,
        values: ["architecture", "canvas"],
      },
    });
  }
  const projectItems: NavigationItem[] = isApplicationProject
    ? applicationProjectItems
    : [
        {
          key: "overview",
          label: copy.projectItems.overview,
          icon: LayoutDashboard,
          href: projectRootHref,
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
          key: "environment-variables",
          label: copy.projectItems.environmentVariables,
          icon: KeyRound,
          href: `/project/${projectId}/environment-variables`,
          match: "prefix",
        },
        {
          key: "domains",
          label: copy.projectItems.domains,
          icon: Globe2,
          href: isApplicationProject
            ? `${projectRootHref}?${projectDetailTabParam}=domains`
            : `/project/${projectId}/domains`,
          match: isApplicationProject ? "exact" : "prefix",
          activeSearchParam: isApplicationProject
            ? {
                key: projectDetailTabParam,
                values: ["domains"],
              }
            : undefined,
        },
        {
          key: "settings",
          label: copy.projectItems.settings,
          icon: Settings,
          href: isApplicationProject
            ? `${projectRootHref}?${projectDetailTabParam}=settings`
            : `/project/${projectId}/settings`,
          match: isApplicationProject ? "exact" : "prefix",
          activeSearchParam: isApplicationProject
            ? {
                key: projectDetailTabParam,
                values: ["settings"],
              }
            : undefined,
        },
      ],
    },
  ];
}

function getDatabaseProjectNavigation(
  projectId: string,
  copy: SidebarCopy["navigation"],
  isReady: boolean,
  projectKind: "database" | "dbcluster" = "database",
): NavigationGroup[] {
  void isReady;
  const kindQuery = `kind=${encodeURIComponent(projectKind)}`;
  const withKind = (href: string) => `${href}?${kindQuery}`;
  const overviewHref = withKind(`/project/${projectId}`);

  return [
    {
      key: "project",
      section: copy.sections.project,
      items: [
        {
          key: "overview",
          label: copy.projectItems.overview,
          icon: LayoutDashboard,
          href: overviewHref,
          match: "exact",
        },
        {
          key: "backups",
          label: copy.projectItems.backups,
          icon: Archive,
          href: withKind(`/project/${projectId}/backups`),
          match: "prefix",
        },
        {
          key: "operations",
          label: copy.projectItems.operations,
          icon: Settings,
          href: withKind(`/project/${projectId}/operations`),
          match: "prefix",
        },
        {
          key: "analytics",
          label: copy.projectItems.analytics,
          icon: BarChart3,
          href: withKind(`/project/${projectId}/metrics`),
          match: "prefix",
        },
        {
          key: "logs",
          label: copy.projectItems.logs,
          icon: FileText,
          href: withKind(`/project/${projectId}/logs`),
          match: "prefix",
        },
        {
          key: "console",
          label: copy.projectItems.console,
          icon: Server,
          href: withKind(`/project/${projectId}/console`),
          match: "prefix",
        },
      ],
    },
    {
      key: "platform",
      section: copy.sections.platform,
      items: [
        {
          key: "settings",
          label: copy.projectItems.settings,
          icon: Settings,
          href: withKind(`/project/${projectId}/settings`),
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

function getDashboardPageMeta(
  pathname: string,
  copy: SidebarCopy["pages"],
  activeProjectTab: ProjectDetailTabId = "overview",
) {
  if (pathname === "/project/new" || pathname.startsWith("/project/new/")) {
    return copy.newProject;
  }
  if (/^\/project\/[^/]+$/.test(pathname)) {
    switch (activeProjectTab) {
      case "versions":
        return copy.projectVersions;
      case "architecture":
        return copy.projectArchitecture;
      case "webhook":
        return copy.projectWebhook;
      case "benchmark":
        return copy.projectTestingKit;
      case "domains":
        return copy.projectDomains;
      case "settings":
        return copy.projectSettings;
      case "overview":
      default:
        return copy.projectOverview;
    }
  }
  if (pathname.startsWith("/project/") && pathname.endsWith("/deployments")) {
    return copy.projectDeployments;
  }
  if (pathname.startsWith("/project/") && pathname.endsWith("/connection")) {
    return copy.projectConnection;
  }
  if (pathname.startsWith("/project/") && pathname.endsWith("/backups")) {
    return copy.projectBackups;
  }
  if (pathname.startsWith("/project/") && pathname.endsWith("/operations")) {
    return copy.projectOperations;
  }
  if (pathname.startsWith("/project/") && pathname.endsWith("/metrics")) {
    return copy.projectMetrics;
  }
  if (pathname.startsWith("/project/") && pathname.endsWith("/logs")) {
    return copy.projectLogs;
  }
  if (pathname.startsWith("/project/") && pathname.endsWith("/analytics")) {
    return copy.projectAnalytics;
  }
  if (pathname.startsWith("/project/") && pathname.endsWith("/code-quality")) {
    return { title: "Code Quality" };
  }
  if (pathname.startsWith("/project/") && pathname.endsWith("/security-report")) {
    return { title: "Security Report" };
  }
  if (
    pathname.startsWith("/project/") &&
    pathname.endsWith("/environment-variables")
  ) {
    return copy.projectEnvironmentVariables;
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

// ─── Sub-components (declared at module level — never inside render) ──────────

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
        color: "#f8fcff",
        backgroundImage: image
          ? `url(${image})`
          : "var(--brand-gradient)",
        backgroundSize: "cover",
        backgroundPosition: "center",
        boxShadow: "0 4px 14px rgb(var(--secondary-rgb) / 0.30)",
      }}
    >
      {image ? null : (
        <span
          className="type-body-strong weight-extrabold"
          style={{ letterSpacing: "0.06em", fontSize: size === "md" ? 14 : 12 }}
        >
          <LocalizedText text={initials} />
        </span>
      )}
    </div>
  );
}

// Props passed down into the two shared sidebar sections
type SidebarNavContentProps = {
  compact: boolean;
  showLabels: boolean;
  showSearch: boolean;
  palette: Palette;
  theme: "light" | "dark";
  pathname: string;
  searchParams: Pick<URLSearchParams, "get">;
  navigationGroups: NavigationGroup[];
  workspaceName: string;
  sidebarCopy: SidebarCopy;
  searchFocused: boolean;
  hoveredNav: string | null;
  onSearchFocus: () => void;
  onSearchBlur: () => void;
  onNavHover: (key: string | null) => void;
  onNavClick?: () => void;
};

function SidebarNavContent({
  compact,
  showLabels,
  showSearch,
  palette,
  theme,
  pathname,
  searchParams,
  navigationGroups,
  workspaceName,
  sidebarCopy,
  searchFocused,
  hoveredNav,
  onSearchFocus,
  onSearchBlur,
  onNavHover,
  onNavClick,
}: SidebarNavContentProps) {
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const searchKey = searchParams.toString();

  useEffect(() => {
    setPendingHref(null);
  }, [pathname, searchKey]);

  const navItemStyle = (
    active: boolean,
    hovered: boolean,
    muted = false,
  ): CSSProperties => ({
    position: "relative",
    minHeight: compact ? 42 : 40,
    minWidth: compact ? 42 : undefined,
    width: compact ? 44 : "100%",
    padding: compact ? 0 : "0 13px",
    borderRadius: 12,
    display: "flex",
    alignItems: "center",
    justifyContent: compact ? "center" : "flex-start",
    justifySelf: compact ? "center" : "stretch",
    gap: compact ? 0 : 12,
    color: active
      ? theme === "dark"
        ? "#ffffff"
        : "#203d57"
      : hovered && !muted
        ? palette.text
        : palette.mutedStrong,
    textDecoration: "none",
    border: active
      ? theme === "dark"
        ? "1px solid rgb(255 255 255 / 0.14)"
        : "1px solid rgb(255 255 255 / 0.85)"
      : "1px solid transparent",
    background: active
      ? theme === "dark"
        ? "rgb(255 255 255 / 0.11)"
        : "rgb(255 255 255 / 0.82)"
      : hovered && !muted
        ? theme === "dark"
          ? "rgb(255 255 255 / 0.06)"
          : "rgb(255 255 255 / 0.50)"
        : "transparent",
    boxShadow: active
      ? theme === "dark"
        ? "0 6px 18px rgb(0 0 0 / 0.28)"
        : "0 6px 18px rgb(32 61 87 / 0.08), inset 0 1px 0 rgb(255 255 255 / 0.92)"
      : "none",
    cursor: muted ? "default" : "pointer",
    ...typography.body,
    fontSize: 14.5,
    fontWeight: active ? fontWeights.semibold : fontWeights.medium,
    boxSizing: "border-box",
    transform: hovered && !muted && !active ? "translate3d(2px, 0, 0)" : "translate3d(0, 0, 0)",
    transition:
      "background-color 160ms ease, color 160ms ease, transform 180ms cubic-bezier(0.22, 1, 0.36, 1), border-color 160ms ease",
  });

  const { getUnavailableReason, capabilities } = useSystemCapabilities();

  const isNavigationItemActive = (item: NavigationItem) => {
    if (!item.href) {
      return false;
    }

    if (pendingHref !== null) {
      return item.href === pendingHref;
    }

    const itemPath = getNavigationPath(item.href);
    const pathMatches =
      (item.match ?? "prefix") === "exact"
        ? pathname === itemPath
        : pathname === itemPath || pathname.startsWith(`${itemPath}/`);

    if (!pathMatches) {
      return false;
    }

    if (!item.activeSearchParam) {
      return true;
    }

    const currentValue = searchParams.get(item.activeSearchParam.key);
    const normalizedCurrentValue = currentValue ?? null;
    return item.activeSearchParam.values.includes(normalizedCurrentValue);
  };

  return (
    <>
      {showSearch ? (
        <div
          className="grid"
          style={{ paddingBottom: showLabels ? 4 : 2 }}
        >
          <label
            className="flex items-center box-border"
            style={{
              minHeight: compact ? 40 : 38,
              minWidth: compact ? 42 : undefined,
              width: compact ? 44 : "100%",
              padding: compact ? 0 : "0 12px",
              borderRadius: 12,
              border: `1px solid ${
                searchFocused
                  ? palette.accent
                  : theme === "dark"
                    ? "rgb(255 255 255 / 0.10)"
                    : "rgb(32 61 87 / 0.08)"
              }`,
              background:
                theme === "dark"
                  ? "rgb(255 255 255 / 0.07)"
                  : "rgb(255 255 255 / 0.56)",
              justifyContent: compact ? "center" : "flex-start",
              justifySelf: compact ? "center" : "stretch",
              gap: compact ? 0 : 9,
              boxShadow: searchFocused
                ? `0 0 0 3px ${palette.accentSoft}`
                : "inset 0 1px 0 rgb(255 255 255 / 0.25)",
              transition: "border-color 180ms ease, box-shadow 180ms ease",
            }}
          >
            <Search size={15} color={palette.muted} />
            {showLabels ? (
              <input
                className="w-full type-body-sm a8s-bare-input"
                type="text"
                placeholder={sidebarCopy.search.placeholder}
                aria-label={sidebarCopy.search.ariaLabel}
                onFocus={onSearchFocus}
                onBlur={onSearchBlur}
                style={{
                  border: "none",
                  outline: "none",
                  background: "transparent",
                  color: palette.text,
                  fontSize: 13.5,
                }}
              />
            ) : null}
          </label>
        </div>
      ) : null}

      <nav
        className="grid gap-4 content-start no-scrollbar"
        aria-label={sidebarCopy.aria.dashboardSections}
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          overflowX: compact ? "visible" : "hidden",
        }}
      >
        {navigationGroups.map((group, groupIndex) => (
          <div
            className="grid gap-1.5"
            key={group.key}
            style={{
              paddingTop: groupIndex > 0 ? 12 : 0,
              borderTop:
                groupIndex > 0 ? `1px solid ${palette.borderSoft}` : undefined,
            }}
          >
            {showLabels ? (
              <div
                className="grid pl-2.5"
                style={{ gap: group.key === "workspace" ? 2 : 0 }}
              >
                <p
                  className="type-caption m-0"
                  style={{
                    color: palette.muted,
                    letterSpacing: "0.05em",
                    fontSize: 11,
                    fontWeight: 600,
                    lineHeight: 1.2,
                  }}
                >
                  <LocalizedText text={group.section} />
                </p>
              </div>
            ) : null}
            <div className="grid gap-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const itemKey = `${group.key}-${item.key}`;
                const isActive = isNavigationItemActive(item);
                const isHovered = hoveredNav === itemKey;
                const capabilityReason = item.capabilityKey
                  ? getUnavailableReason(item.capabilityKey)
                  : null;
                const capRecord = item.capabilityKey ? capabilities[item.capabilityKey] : undefined;
                const isDisabled = Boolean(item.disabled || capabilityReason);

                if (item.href && !isDisabled) {
                  return (
                    <Link
                      key={item.key}
                      href={item.href}
                      style={navItemStyle(isActive, isHovered)}
                      onMouseEnter={() => onNavHover(itemKey)}
                      onMouseLeave={() => onNavHover(null)}
                      onClick={() => {
                        if (item.href && item.href !== `${pathname}${searchKey ? `?${searchKey}` : ""}`) {
                          setPendingHref(item.href);
                        }
                        onNavClick?.();
                      }}
                    >
                      {isActive ? (
                        <span
                          aria-hidden="true"
                          style={{
                            position: "absolute",
                            left: compact ? -10 : -16,
                            top: "50%",
                            transform: "translateY(-50%)",
                            width: 4,
                            height: 22,
                            borderRadius: "0 9999px 9999px 0",
                            background: "var(--brand-gradient)",
                          }}
                        />
                      ) : null}
                      <Icon size={17} strokeWidth={isActive ? 2.2 : 1.85} />
                      {showLabels ? (
                        <span>
                          <LocalizedText text={item.label} />
                        </span>
                      ) : null}
                      {compact && isHovered ? (
                        <span
                          role="tooltip"
                          style={{
                            position: "absolute",
                            left: "calc(100% + 14px)",
                            top: "50%",
                            transform: "translateY(-50%)",
                            padding: "6px 13px",
                            borderRadius: 9999,
                            background: "var(--pill-active-gradient)",
                            color: "var(--pill-active-fg)",
                            fontSize: 13,
                            fontWeight: 600,
                            whiteSpace: "nowrap",
                            boxShadow: "0 10px 24px rgb(0 0 0 / 0.24)",
                            pointerEvents: "none",
                            zIndex: 80,
                          }}
                        >
                          <LocalizedText text={item.label} />
                        </span>
                      ) : null}
                    </Link>
                  );
                }

                return (
                  <div
                    key={item.key}
                    title={capabilityReason || undefined}
                    aria-disabled={isDisabled}
                    style={{
                      ...navItemStyle(false, isHovered, true),
                      opacity: isDisabled ? 0.48 : 1,
                      cursor: isDisabled ? "not-allowed" : "default",
                    }}
                    onMouseEnter={() =>
                      isDisabled ? null : onNavHover(itemKey)
                    }
                    onMouseLeave={() => onNavHover(null)}
                  >
                    <Icon size={17} strokeWidth={1.85} />
                    {showLabels ? (
                      <span className="flex flex-1 items-center justify-between gap-2">
                        <LocalizedText text={item.label} />
                        {capabilityReason ? (
                          <span className="rounded-md border border-[var(--app-border)] bg-[var(--app-surface-subtle)] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-muted">
                            {capRecord && !capRecord.enabled ? "Off" : "Offline"}
                          </span>
                        ) : null}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </>
  );
}

type SidebarProfileSectionProps = {
  compact: boolean;
  showLabels: boolean;
  palette: Palette;
  theme: "light" | "dark";
  sidebarCopy: SidebarCopy;
  locale: "EN" | "KH";
  dashboardUserName: string;
  dashboardUserEmail: string;
  dashboardUserImage?: string | null;
  accountMenuOpen: boolean;
  profileHover: boolean;
  accountButtonHover: boolean;
  menuHover: string | null;
  signOutHover: boolean;
  isSigningOut: boolean;
  sidebarWidth: number;
  isCompactSidebar: boolean;
  isMobile: boolean;
  accountMenuRef: React.RefObject<HTMLDivElement | null>;
  onAccountMenuToggle: () => void;
  onProfileHover: (v: boolean) => void;
  onAccountButtonHover: (v: boolean) => void;
  onMenuHover: (id: string | null) => void;
  onSignOutHover: (v: boolean) => void;
  onSignOut: () => void;
  onThemeChange: (t: "light" | "dark") => void;
  onLocaleChange: (l: "EN" | "KH") => void;
};

function SidebarProfileSection({
  compact,
  showLabels,
  palette,
  theme,
  sidebarCopy,
  locale,
  dashboardUserName,
  dashboardUserEmail,
  dashboardUserImage,
  accountMenuOpen,
  profileHover,
  accountButtonHover,
  menuHover,
  signOutHover,
  isSigningOut,
  sidebarWidth,
  isCompactSidebar,
  isMobile,
  accountMenuRef,
  onAccountMenuToggle,
  onProfileHover,
  onAccountButtonHover,
  onMenuHover,
  onSignOutHover,
  onSignOut,
  onThemeChange,
  onLocaleChange,
}: SidebarProfileSectionProps) {
  const accountPanelWidth = isCompactSidebar ? 330 : 330;

  const accountActionStyle = (id: string): CSSProperties => {
    const hovered = menuHover === id;
    return {
      minHeight: compact ? 48 : 54,
      width: "100%",
      padding: compact ? "0 12px" : "0 16px",
      borderRadius: borderRadius.lg,
      border: `1px solid ${hovered ? palette.border : palette.borderSoft}`,
      background: hovered
        ? `linear-gradient(180deg, ${palette.panel} 0%, ${palette.panelSoft} 100%)`
        : palette.panel,
      color: palette.text,
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: compact ? 10 : 12,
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
    minHeight: compact ? 34 : 38,
    padding: compact ? "0 8px" : "0 10px",
    borderRadius: 9999,
    border: "1px solid transparent",
    background: active ? "var(--pill-active-gradient)" : "transparent",
    color: active ? "var(--pill-active-fg)" : palette.mutedStrong,
    width: "100%",
    display: "grid",
    gridTemplateColumns: `${compact ? 22 : 24}px minmax(0, 1fr)`,
    alignItems: "center",
    gap: compact ? 6 : 8,
    cursor: "pointer",
    ...typography.bodySm,
    fontWeight: active ? fontWeights.semibold : fontWeights.medium,
    textAlign: "center",
    boxShadow: active ? `0 4px 12px ${palette.shadow}` : "none",
    transition:
      "background-color 180ms ease, color 180ms ease, box-shadow 180ms ease",
  });

  const preferenceIconStyle = (active: boolean): CSSProperties => ({
    width: compact ? 22 : 24,
    height: compact ? 22 : 24,
    borderRadius: 9999,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    background: active
      ? theme === "dark"
        ? "rgb(32 61 87 / 0.12)"
        : "rgb(255 255 255 / 0.16)"
      : palette.panelSoft,
    color: active ? "var(--pill-active-fg)" : palette.mutedStrong,
    border: "1px solid transparent",
  });

  return (
    <div
      className="grid gap-2.5"
      style={{
        marginTop: showLabels ? 10 : 8,
        paddingTop: showLabels ? 12 : 10,
        borderTop: `1px solid ${palette.borderSoft}`,
      }}
    >
      {/* Image 4 Direct Light / Dark Switcher */}
      {showLabels ? (
        <div
          className="grid"
          style={{
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: 4,
            padding: 4,
            borderRadius: 9999,
            background:
              theme === "dark"
                ? "rgb(255 255 255 / 0.06)"
                : "rgb(32 61 87 / 0.06)",
            border: `1px solid ${palette.borderSoft}`,
          }}
        >
          <button
            type="button"
            onClick={() => onThemeChange("light")}
            className="inline-flex items-center justify-center gap-1.5 cursor-pointer"
            style={{
              height: 32,
              borderRadius: 9999,
              border: "none",
              background:
                theme === "light"
                  ? "rgb(255 255 255 / 0.88)"
                  : "transparent",
              color: theme === "light" ? "#203d57" : palette.muted,
              fontSize: 12.5,
              fontWeight: theme === "light" ? 600 : 500,
              boxShadow:
                theme === "light"
                  ? "0 2px 8px rgb(32 61 87 / 0.08)"
                  : "none",
              transition: "all 180ms ease",
            }}
          >
            <SunMedium size={14} />
            <LocalizedText text={sidebarCopy.account.light} />
          </button>
          <button
            type="button"
            onClick={() => onThemeChange("dark")}
            className="inline-flex items-center justify-center gap-1.5 cursor-pointer"
            style={{
              height: 32,
              borderRadius: 9999,
              border: "none",
              background:
                theme === "dark"
                  ? "rgb(255 255 255 / 0.14)"
                  : "transparent",
              color: theme === "dark" ? "#ffffff" : palette.muted,
              fontSize: 12.5,
              fontWeight: theme === "dark" ? 600 : 500,
              boxShadow:
                theme === "dark" ? "0 2px 8px rgb(0 0 0 / 0.28)" : "none",
              transition: "all 180ms ease",
            }}
          >
            <MoonStar size={14} />
            <LocalizedText text={sidebarCopy.account.dark} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onThemeChange(theme === "dark" ? "light" : "dark")}
          aria-label={sidebarCopy.account.theme}
          className="mx-auto inline-flex items-center justify-center cursor-pointer"
          style={{
            width: 40,
            height: 36,
            borderRadius: 11,
            border: `1px solid ${palette.borderSoft}`,
            background:
              theme === "dark"
                ? "rgb(255 255 255 / 0.08)"
                : "rgb(255 255 255 / 0.65)",
            color: palette.text,
            transition: "all 180ms ease",
          }}
        >
          {theme === "dark" ? <MoonStar size={15} /> : <SunMedium size={15} />}
        </button>
      )}

      <div className="relative" ref={accountMenuRef}>
        {/* Profile Row (Image 4 footer style — avatar + info + sign out) */}
        <div
          className="grid items-center"
          style={{
            borderRadius: 14,
            gridTemplateColumns: compact ? "1fr" : "auto minmax(0, 1fr) auto",
            justifyItems: compact ? "center" : "stretch",
            gap: compact ? 8 : 10,
            padding: compact ? "8px 0" : "8px 10px",
            width: compact ? 48 : "100%",
            marginInline: compact ? "auto" : undefined,
            border: `1px solid ${
              profileHover || accountMenuOpen
                ? palette.border
                : "transparent"
            }`,
            background:
              profileHover || accountMenuOpen
                ? theme === "dark"
                  ? "rgb(255 255 255 / 0.08)"
                  : "rgb(255 255 255 / 0.65)"
                : "transparent",
            transition:
              "border-color 180ms ease, background 180ms ease, box-shadow 180ms ease",
          }}
          onMouseEnter={() => onProfileHover(true)}
          onMouseLeave={() => onProfileHover(false)}
        >
          <button
            type="button"
            onClick={onAccountMenuToggle}
            aria-label={sidebarCopy.aria.openAccountMenu}
            aria-expanded={accountMenuOpen}
            className="p-0 border-0 bg-transparent inline-flex items-center cursor-pointer"
          >
            <DashboardAvatar
              image={dashboardUserImage}
              name={dashboardUserName}
              size={compact ? "sm" : "md"}
            />
          </button>

          {showLabels ? (
            <button
              type="button"
              onClick={onAccountMenuToggle}
              className="min-w-0 grid gap-0.5 p-0 border-0 bg-transparent text-left cursor-pointer"
            >
              <p
                className="type-body-strong m-0 overflow-hidden"
                style={{
                  color: palette.text,
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  fontSize: 13.5,
                  lineHeight: 1.25,
                }}
              >
                <LocalizedText text={dashboardUserName} />
              </p>
              <p
                className="type-caption m-0 overflow-hidden normal-case"
                style={{
                  color: palette.muted,
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  letterSpacing: 0,
                  fontSize: 11.5,
                  lineHeight: 1.2,
                }}
              >
                <LocalizedText text={dashboardUserEmail} />
              </p>
            </button>
          ) : null}

          {showLabels ? (
            <button
              className="w-8 h-8 p-0 rounded-full inline-flex items-center justify-center cursor-pointer"
              type="button"
              aria-label={sidebarCopy.account.signOut}
              title={sidebarCopy.account.signOut}
              disabled={isSigningOut}
              onClick={onSignOut}
              onMouseEnter={() => onAccountButtonHover(true)}
              onMouseLeave={() => onAccountButtonHover(false)}
              style={{
                border: "1px solid transparent",
                background: accountButtonHover
                  ? theme === "dark"
                    ? "rgb(255 255 255 / 0.10)"
                    : "rgb(32 61 87 / 0.08)"
                  : "transparent",
                color: accountButtonHover ? palette.text : palette.mutedStrong,
                justifySelf: "end",
                transition: "background-color 180ms ease, color 180ms ease",
              }}
            >
              <LogOut size={16} />
            </button>
          ) : null}
        </div>

        {/* Account popup */}
        {accountMenuOpen ? (
          <div
            className="max-w-[calc(100vw-32px)] grid z-10 box-border overflow-x-hidden overflow-y-auto no-scrollbar"
            style={{
              position: isCompactSidebar ? "fixed" : "absolute",
              bottom: isMobile
                ? "calc(100% + 14px)"
                : isCompactSidebar
                  ? 20
                  : 0,
              left: isMobile
                ? "auto"
                : isCompactSidebar
                  ? sidebarWidth + 14
                  : `calc(100% + ${isCompactSidebar ? 14 : 18}px)`,
              right: isMobile ? 0 : "auto",
              width: accountPanelWidth,
              maxHeight: isCompactSidebar
                ? "calc(100dvh - 40px)"
                : "calc(100dvh - 32px)",
              padding: compact ? 16 : 20,
              gap: compact ? 16 : 20,
              borderRadius: compact ? borderRadius.xl : borderRadius.xxl,
              border: `1px solid var(--glass-panel-border)`,
              background: "var(--glass-panel-bg)",
              boxShadow: "var(--glass-panel-shadow)",
            }}
          >
            <div className="grid" style={{ gap: compact ? 14 : 16 }}>
              {/* User card */}
              <div
                className="grid items-center min-w-0"
                style={{
                  borderRadius: borderRadius.lg,
                  gap: 12,
                  gridTemplateColumns: "auto minmax(0, 1fr)",
                  padding: compact ? 12 : 16,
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
                      fontSize: compact ? 14 : 15,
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
                      fontSize: compact ? 12 : 13,
                    }}
                  >
                    <LocalizedText text={dashboardUserEmail} />
                  </p>
                </div>
              </div>

              <div className="grid" style={{ gap: compact ? 12 : 14 }}>
                <div
                  className="grid"
                  style={{
                    borderRadius: borderRadius.lg,
                    gap: compact ? 10 : 12,
                    padding: compact ? 10 : 12,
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
                      letterSpacing: compact ? "0.12em" : "0.08em",
                      fontSize: compact ? 9 : 10,
                      padding: compact ? "0 2px" : "0 4px",
                    }}
                  >
                    <LocalizedText text={sidebarCopy.account.account} />
                  </p>

                  <Link
                    href="/profile"
                    onClick={onAccountMenuToggle}
                    onMouseEnter={() => onMenuHover("profile")}
                    onMouseLeave={() => onMenuHover(null)}
                    style={accountActionStyle("profile")}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <span
                        style={{
                          ...preferenceIconStyle(menuHover === "profile"),
                          flexShrink: 0,
                        }}
                      >
                        <UserRound size={14} />
                      </span>
                      <span
                        className="type-body-strong"
                        style={{
                          color: palette.text,
                          fontSize: compact ? 13 : 14,
                          lineHeight: 1,
                        }}
                      >
                        <LocalizedText text={sidebarCopy.account.profile} />
                      </span>
                    </span>
                    <UserRound size={14} color={palette.muted} />
                  </Link>

                  <Link
                    href="/settings"
                    onClick={onAccountMenuToggle}
                    onMouseEnter={() => onMenuHover("settings")}
                    onMouseLeave={() => onMenuHover(null)}
                    style={accountActionStyle("settings")}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <span
                        style={{
                          ...preferenceIconStyle(menuHover === "settings"),
                          flexShrink: 0,
                        }}
                      >
                        <Settings size={14} />
                      </span>
                      <span
                        className="type-body-strong"
                        style={{
                          color: palette.text,
                          fontSize: compact ? 13 : 14,
                          lineHeight: 1,
                        }}
                      >
                        <LocalizedText text={sidebarCopy.account.settings} />
                      </span>
                    </span>
                    <Settings size={14} color={palette.muted} />
                  </Link>

                  <div
                    className="h-px"
                    style={{ background: palette.borderSoft, margin: "0 4px" }}
                  />

                  {/* Theme + language prefs */}
                  <div
                    className="grid gap-2.5"
                    style={{ padding: compact ? "0 1px 1px" : "2px 2px 2px" }}
                  >
                    {/* Theme */}
                    <div className="grid gap-2">
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className="type-body-sm weight-semibold"
                          style={{
                            color: palette.mutedStrong,
                            letterSpacing: "0.01em",
                            fontSize: compact ? 11 : 12,
                          }}
                        >
                          <LocalizedText text={sidebarCopy.account.theme} />
                        </span>
                        <span
                          className="type-caption normal-case"
                          style={{
                            color: palette.muted,
                            letterSpacing: 0,
                            fontSize: compact ? 10 : 11,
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
                          borderRadius: 9999,
                          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                          gap: compact ? 4 : 6,
                          padding: compact ? 3 : 4,
                          background: "var(--pill-tray-bg)",
                          border: `1px solid ${palette.borderSoft}`,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => onThemeChange("light")}
                          style={preferenceChipStyle(theme === "light")}
                        >
                          <span style={preferenceIconStyle(theme === "light")}>
                            <SunMedium size={13} />
                          </span>
                          <span
                            className="justify-self-center text-center"
                            style={{
                              color:
                                theme === "light"
                                  ? "var(--pill-active-fg)"
                                  : palette.text,
                            }}
                          >
                            <LocalizedText text={sidebarCopy.account.light} />
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onThemeChange("dark")}
                          style={preferenceChipStyle(theme === "dark")}
                        >
                          <span style={preferenceIconStyle(theme === "dark")}>
                            <MoonStar size={13} />
                          </span>
                          <span
                            className="justify-self-center text-center"
                            style={{
                              color:
                                theme === "dark"
                                  ? "var(--pill-active-fg)"
                                  : palette.text,
                            }}
                          >
                            <LocalizedText text={sidebarCopy.account.dark} />
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Language */}
                    <div className="grid gap-2">
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className="type-body-sm weight-semibold"
                          style={{
                            color: palette.mutedStrong,
                            letterSpacing: "0.01em",
                            fontSize: compact ? 11 : 12,
                          }}
                        >
                          <LocalizedText text={sidebarCopy.account.language} />
                        </span>
                        <span
                          className="type-caption normal-case"
                          style={{
                            color: palette.muted,
                            letterSpacing: 0,
                            fontSize: compact ? 10 : 11,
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
                          borderRadius: 9999,
                          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                          gap: compact ? 4 : 6,
                          padding: compact ? 3 : 4,
                          background: "var(--pill-tray-bg)",
                          border: `1px solid ${palette.borderSoft}`,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => onLocaleChange("EN")}
                          style={preferenceChipStyle(locale === "EN")}
                        >
                          <span style={preferenceIconStyle(locale === "EN")}>
                            <Languages size={13} />
                          </span>
                          <span
                            className="justify-self-center text-center"
                            style={{
                              color:
                                locale === "EN"
                                  ? "var(--pill-active-fg)"
                                  : palette.text,
                            }}
                          >
                            <LocalizedText text={sidebarCopy.account.english} />
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onLocaleChange("KH")}
                          style={preferenceChipStyle(locale === "KH")}
                        >
                          <span style={preferenceIconStyle(locale === "KH")}>
                            <Languages size={13} />
                          </span>
                          <span
                            className="justify-self-center text-center"
                            style={{
                              color:
                                locale === "KH"
                                  ? "var(--pill-active-fg)"
                                  : palette.text,
                            }}
                          >
                            <LocalizedText text={sidebarCopy.account.khmer} />
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sign out */}
                <button
                  className="w-full inline-flex items-center type-body-strong justify-between"
                  type="button"
                  onClick={onSignOut}
                  disabled={isSigningOut}
                  onMouseEnter={() => onSignOutHover(true)}
                  onMouseLeave={() => onSignOutHover(false)}
                  style={{
                    minHeight: compact ? 44 : 50,
                    borderRadius: borderRadius.lg,
                    padding: compact ? "0 10px" : "0 12px",
                    gap: compact ? 10 : 12,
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
                    fontSize: compact ? 13 : 14,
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
  );
}

// ─── Main shell ───────────────────────────────────────────────────────────────

export function DashboardShell({ children, user }: DashboardShellProps) {
  const pathname = usePathname() ?? "";
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const { theme, setTheme } = useTheme();
  const { locale, setLocale } = useLocale();
  const sidebarCopy = getSidebarCopy(locale);
  const {
    cacheUserId: cachedProfileUserId,
    hasLoadedProfile,
    image: profileImage,
    avatarPreviewImage,
    loadedFromCache,
    loadingProfile,
    personal: profilePersonal,
  } = useAppSelector(selectProfileState);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const mainScrollRef = useRef<HTMLElement | null>(null);
  const sidebarCollapsed = useAppSelector(selectSidebarCollapsed);
  const [viewportWidth, setViewportWidth] = useState(0);

  useEffect(() => {
    if (mainScrollRef.current && mainScrollRef.current.scrollTop > 0) {
      mainScrollRef.current.scrollTop = 0;
    }
  }, [pathname]);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [brandHovered, setBrandHovered] = useState(false);
  const [toggleHovered, setToggleHovered] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [accountMenuState, setAccountMenuState] = useState(() => ({
    open: false,
    pathname,
  }));
  const [drawerState, setDrawerState] = useState(() => ({
    open: false,
    pathname,
  }));
  const [profileHover, setProfileHover] = useState(false);
  const [accountButtonHover, setAccountButtonHover] = useState(false);
  const [menuHover, setMenuHover] = useState<string | null>(null);
  const [signOutHover, setSignOutHover] = useState(false);
  const [hamburgerHovered, setHamburgerHovered] = useState(false);
  const [currentApplicationProjectKind, setCurrentApplicationProjectKind] =
    useState<"monolith" | "microservices" | null>(null);
  const [currentApplicationProjectName, setCurrentApplicationProjectName] =
    useState<string | null>(null);
  const [currentApplicationProjectStatus, setCurrentApplicationProjectStatus] =
    useState<string | null>(null);
  const [isSigningOut, startSignOutTransition] = useTransition();
  const accountMenuOpen =
    accountMenuState.open && accountMenuState.pathname === pathname;
  const drawerOpen = drawerState.open && drawerState.pathname === pathname;

  const closeAccountMenu = useCallback(
    () =>
      setAccountMenuState({
        open: false,
        pathname,
      }),
    [pathname],
  );
  const toggleAccountMenu = useCallback(
    () =>
      setAccountMenuState((current) => {
        const isCurrentlyOpen = current.open && current.pathname === pathname;

        return {
          open: !isCurrentlyOpen,
          pathname,
        };
      }),
    [pathname],
  );
  const closeDrawer = useCallback(
    () =>
      setDrawerState({
        open: false,
        pathname,
      }),
    [pathname],
  );
  const openDrawer = useCallback(
    () =>
      setDrawerState({
        open: true,
        pathname,
      }),
    [pathname],
  );

  const networkFetchAttemptedRef = useRef<string | null>(null);
  useEffect(() => {
    const sessionUserId = user.id.trim();

    if (!sessionUserId || loadingProfile) {
      return;
    }

    const hasAttemptedNetwork =
      networkFetchAttemptedRef.current === sessionUserId;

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
    return () => window.removeEventListener("resize", syncViewport);
  }, [dispatch, sidebarCollapsed]);

  useEffect(() => {
    if (!accountMenuOpen && !drawerOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!accountMenuRef.current?.contains(event.target as Node)) {
        closeAccountMenu();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeAccountMenu();
        closeDrawer();
      }
    };

    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [accountMenuOpen, closeAccountMenu, closeDrawer, drawerOpen]);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  const palette: Palette =
    theme === "dark"
      ? {
          page: "#1e2021",
          sidebar:
            "linear-gradient(160deg, rgb(42 46 53 / 0.72) 0%, rgb(28 31 36 / 0.64) 100%)",
          panel: "rgb(38 42 48 / 0.58)",
          panelSoft: "rgb(48 53 60 / 0.62)",
          border: "rgb(255 255 255 / 0.12)",
          borderSoft: "rgb(255 255 255 / 0.08)",
          text: "#eff1f2",
          muted: "#9ca3af",
          mutedStrong: "#a9bdc9",
          accent: "var(--primary)",
          accentSoft: "rgb(48 53 60 / 0.72)",
          shadow: "rgb(0 0 0 / 0.42)",
          overlay: "rgb(0 0 0 / 0.65)",
        }
      : {
          page: "#f8fafc",
          sidebar:
            "linear-gradient(160deg, rgb(255 255 255 / 0.68) 0%, rgb(244 248 252 / 0.54) 100%)",
          panel: "rgb(255 255 255 / 0.58)",
          panelSoft: "rgb(232 239 243 / 0.62)",
          border: "rgb(255 255 255 / 0.78)",
          borderSoft: "rgb(32 61 87 / 0.08)",
          text: "#203d57",
          muted: "#5f7f98",
          mutedStrong: "#2e4f6b",
          accent: "var(--primary)",
          accentSoft: "rgb(232 239 243 / 0.72)",
          shadow: "rgb(32 61 87 / 0.09)",
          overlay: "rgb(32 61 87 / 0.42)",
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
  const currentProjectKind = searchParams.get("kind")?.trim().toLowerCase();
  const databaseDeployments = useAppSelector(selectDatabaseDeployments);
  const clusterDeployments = useAppSelector(selectClusterDeployments);
  const currentProjectContext = useMemo(
    () =>
      currentProjectId && !isProjectCreationFlow
        ? {
            id: currentProjectId,
            name:
              currentApplicationProjectName ??
              currentProject?.name ??
              // Only use the formatted ID for slug-based (non-UUID) projects.
              // For UUID projects, name is fetched async — show a neutral placeholder
              // instead of exposing the raw UUID to the user.
              (applicationProjectIdPattern.test(currentProjectId.trim())
                ? "Project"
                : formatProjectRouteLabel(currentProjectId)),
          }
        : null,
    [
      currentApplicationProjectName,
      currentProject?.name,
      currentProjectId,
      isProjectCreationFlow,
    ],
  );
  const currentDatabaseProjectId = currentProjectContext?.id ?? null;
  const currentClusterProject =
    currentDatabaseProjectId
      ? clusterDeployments.find(
          (cluster) =>
            cluster.clusterId === currentDatabaseProjectId ||
            toProjectSlug(cluster.name) === currentDatabaseProjectId,
        )
      : null;
  const currentProjectDatabase =
    currentDatabaseProjectId
      ? databaseDeployments.find(
          (d) =>
            d.id === currentDatabaseProjectId ||
            toProjectSlug(d.projectName) === currentDatabaseProjectId,
        )
      : null;
  const currentProjectSidebarName =
    currentClusterProject?.name ||
    currentProjectDatabase?.projectName ||
    currentProjectContext?.name ||
    "";
  const currentProjectSidebarLogoSrc =
    resolveDatabaseEngineLogoSrc(
      currentClusterProject?.engine || currentProjectDatabase?.engine,
    ) || "/logo/a8s-cloud-logo.png";
  const isDatabaseLikeProject =
    currentProjectId != null &&
    (currentProjectKind === "database" ||
      currentProjectKind === "dbcluster" ||
      Boolean(currentClusterProject) ||
      Boolean(currentProjectDatabase) ||
      !applicationProjectIdPattern.test(currentProjectId.trim()));
  const databaseNavigationKind =
    currentProjectKind === "dbcluster" || currentClusterProject
      ? "dbcluster"
      : "database";
  const currentApplicationProjectId =
    currentProjectContext &&
    !isDatabaseLikeProject &&
    applicationProjectIdPattern.test(currentProjectContext.id.trim())
      ? currentProjectContext.id
      : null;
  useEffect(() => {
    let cancelled = false;

    const loadCurrentApplicationProjectKind = async () => {
      if (!currentApplicationProjectId) {
        if (cancelled) {
          return;
        }

        setCurrentApplicationProjectKind(null);
        setCurrentApplicationProjectName(null);
        setCurrentApplicationProjectStatus(null);
        return;
      }

      const result = await fetchLiveApplicationProjectDetail(
        currentApplicationProjectId,
      );

      if (cancelled) {
        return;
      }

      if (!result.ok || !result.data) {
        setCurrentApplicationProjectKind(null);
        setCurrentApplicationProjectName(null);
        setCurrentApplicationProjectStatus(null);
        return;
      }

      setCurrentApplicationProjectKind(result.data.kind);
      setCurrentApplicationProjectName(result.data.project.name);
      setCurrentApplicationProjectStatus(result.data.project.status);
    };

    void loadCurrentApplicationProjectKind();

    return () => {
      cancelled = true;
    };
  }, [currentApplicationProjectId]);

  const isProjectScoped = Boolean(currentProjectContext);
  const activeProjectTab = getProjectDetailTab(
    searchParams.get(projectDetailTabParam),
  );
  const pageMeta = getDashboardPageMeta(
    pathname,
    sidebarCopy.pages,
    activeProjectTab,
  );
  const hideDashboardHeader = false;
  const isCompactSidebar = !isMobile && sidebarCollapsed;
  const showSidebarLabels = !isCompactSidebar;
  const showBrandText = !isCompactSidebar;
  const showSidebarSearch = !isProjectScoped;
  const sidebarWidth = isCompactSidebar ? 84 : isTablet ? 242 : 258;
  const mobileDrawerWidth = Math.min(280, (viewportWidth || 375) - 48);
  const contentShellSpacing = isMobile
    ? { top: 14, right: 16, bottom: 20, left: 16 }
    : { top: 16, right: 20, bottom: 24, left: 20 };

  const databaseReady =
    currentProjectDatabase?.status === "DEPLOYED" ||
    currentClusterProject?.status === "DEPLOYED" ||
    currentClusterProject?.status === "READY";

  const navigationGroups =
    isProjectScoped && currentProjectContext
      ? isDatabaseLikeProject
        ? getDatabaseProjectNavigation(
            currentProjectContext.id,
            sidebarCopy.navigation,
            databaseReady,
            databaseNavigationKind,
          )
        : getProjectNavigation(
            currentProjectContext.id,
            sidebarCopy.navigation,
            {
              showArchitecture:
                currentApplicationProjectId != null &&
                currentApplicationProjectKind === "microservices",
              status: currentApplicationProjectStatus ?? undefined,
            },
          )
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
  const dashboardUserImage =
    avatarPreviewImage || (hasLoadedProfile ? profileImage : user.image);
  const workspaceName = dashboardUserName.trim()
    ? `${dashboardUserName.trim()} ${sidebarCopy.common.workspaceSuffix}`
    : `A8S ${sidebarCopy.common.workspaceSuffix}`;

  const handleSignOut = () => {
    closeAccountMenu();
    closeDrawer();
    startSignOutTransition(async () => {
      dispatch(resetProfileState());
      await signOutCompletely("/home");
    });
  };

  // Shared props for both SidebarNavContent instances
  const navContentProps = {
    palette,
    theme,
    pathname,
    searchParams,
    navigationGroups,
    workspaceName,
    sidebarCopy,
    searchFocused,
    hoveredNav,
    onSearchFocus: () => setSearchFocused(true),
    onSearchBlur: () => setSearchFocused(false),
    onNavHover: (key: string | null) => setHoveredNav(key),
  } as const;

  // Shared props for both SidebarProfileSection instances
  const profileSectionProps = {
    palette,
    theme,
    sidebarCopy,
    locale,
    dashboardUserName,
    dashboardUserEmail,
    dashboardUserImage,
    accountMenuOpen,
    profileHover,
    accountButtonHover,
    menuHover,
    signOutHover,
    isSigningOut,
    sidebarWidth,
    isCompactSidebar,
    isMobile,
    accountMenuRef,
    onAccountMenuToggle: toggleAccountMenu,

    onProfileHover: (v: boolean) => setProfileHover(v),
    onAccountButtonHover: (v: boolean) => setAccountButtonHover(v),
    onMenuHover: (id: string | null) => setMenuHover(id),
    onSignOutHover: (v: boolean) => setSignOutHover(v),
    onSignOut: handleSignOut,
    onThemeChange: (t: "light" | "dark") => setTheme(t),
    onLocaleChange: (l: "EN" | "KH") => setLocale(l),
  } as const;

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
      className="relative grid w-full overflow-hidden"
      style={{
        ...shellVars,
        height: "100dvh",
        gridTemplateColumns:
          isProjectCreationFlow || isMobile
            ? "minmax(0, 1fr)"
            : `${sidebarWidth + 12}px minmax(0, 1fr)`,
        gridTemplateRows:
          !isMobile && !isProjectCreationFlow && !hideDashboardHeader
            ? "auto minmax(0, 1fr)"
            : "minmax(0, 1fr)",
        background: "transparent",
        color: palette.text,
        colorScheme: theme,
        transition:
          "grid-template-columns 240ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {/* Full-width page header (desktop / tablet) */}
      {!isMobile && !isProjectCreationFlow && !hideDashboardHeader ? (
        <header
          className="relative z-30 flex items-center justify-between gap-4 w-full box-border"
          style={{
            gridColumn: "1 / -1",
            padding: `14px ${contentShellSpacing.right}px 14px 24px`,
            borderBottom: `1px solid ${palette.borderSoft}`,
            background: "var(--app-nav-background)",
            backdropFilter: "blur(14px) saturate(150%)",
            WebkitBackdropFilter: "blur(14px) saturate(150%)",
          }}
        >
          <div className="flex items-center gap-3 min-w-0 flex-wrap">
            <h1
              className="type-title m-0"
              style={{
                color: palette.text,
                ...getResponsiveTitleTypography(1280, {
                  fontSize: { mobile: 22, desktop: 26 },
                  lineHeight: { default: 1.1 },
                  letterSpacing: "-0.03em",
                }),
              }}
            >
              <LocalizedText text={pageMeta.title} />
            </h1>
            {isProjectScoped && currentProjectContext ? (
              <nav
                aria-label="Project breadcrumb"
                className="a8s-glass-subcard inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs"
              >
                <Link
                  href="/project"
                  className="font-medium no-underline transition-opacity hover:opacity-80"
                  style={{ color: palette.muted }}
                >
                  Projects
                </Link>
                <span style={{ color: palette.muted, opacity: 0.5 }}>/</span>
                <span
                  className="font-semibold truncate max-w-[220px]"
                  style={{ color: palette.text }}
                >
                  <LocalizedText text={currentProjectSidebarName} />
                </span>
              </nav>
            ) : null}
          </div>
          <div className="flex items-center">
            <NotificationBellDropdown />
          </div>
        </header>
      ) : null}

      {/* ─── Desktop / Tablet sidebar ─── */}
      {!isProjectCreationFlow && !isMobile ? (
        <aside
          className="relative z-20 self-stretch grid box-border"
          style={{
            position: "sticky",
            top: 12,
            margin: "12px 0 12px 12px",
            height: "calc(100% - 24px)",
            minHeight: 0,
            borderRadius: 24,
            overflow: "visible",
            padding: isCompactSidebar ? "14px 10px 14px" : "16px 16px 14px",
            gridTemplateRows: "auto auto minmax(0, 1fr) auto",
            gap: isCompactSidebar ? 12 : 14,
            background: palette.sidebar,
            backdropFilter: "blur(14px) saturate(150%)",
            WebkitBackdropFilter: "blur(14px) saturate(150%)",
            border: `1px solid ${palette.border}`,
            boxShadow:
              theme === "dark"
                ? "0 18px 46px rgb(0 0 0 / 0.44), inset 0 1px 0 rgb(255 255 255 / 0.09)"
                : "0 16px 42px rgb(32 61 87 / 0.09), 0 0 0 1px rgb(32 61 87 / 0.05), inset 0 1px 0 rgb(255 255 255 / 0.92)",
            transition:
              "padding 240ms cubic-bezier(0.22, 1, 0.36, 1), gap 240ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {/* Brand / back */}
          <div
            className="relative flex items-center gap-2.5"
            style={{
              justifyContent: isCompactSidebar ? "center" : "flex-start",
              minHeight: isCompactSidebar ? 40 : 48,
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
                      fontSize: 16,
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
                  src={getPublicAssetUrl("/logo/a8s-cloud-logo.png")}
                  alt="A8S logo"
                  width={isCompactSidebar ? 36 : 44}
                  height={isCompactSidebar ? 36 : 44}
                  sizes={isCompactSidebar ? "36px" : "44px"}
                  priority
                  unoptimized
                />
              </Link>
            )}

            {/* Collapse toggle (Image 4 circular accent pill) */}
            <button
              className="absolute rounded-full inline-flex items-center justify-center cursor-pointer"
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
                top: isCompactSidebar ? 8 : 11,
                right: isCompactSidebar ? -24 : -30,
                width: 26,
                height: 26,
                border: `2px solid ${theme === "dark" ? "#1e2021" : "#f8fafc"}`,
                background: "var(--brand-gradient)",
                color: "#ffffff",
                boxShadow: "0 6px 16px rgb(32 61 87 / 0.28)",
                transform: toggleHovered ? "scale(1.08)" : "scale(1)",
                transition:
                  "right 220ms ease, top 220ms ease, transform 180ms ease, opacity 180ms ease",
                zIndex: 30,
              }}
            >
              <ChevronLeft
                size={14}
                strokeWidth={2.5}
                style={{
                  transform: sidebarCollapsed
                    ? "rotate(180deg)"
                    : "rotate(0deg)",
                  transition: "transform 220ms ease",
                }}
              />
            </button>
          </div>

          {/* Project context card */}
          {isProjectScoped && currentProjectContext ? (
            <div
              className="grid gap-2"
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
                  className="w-6 h-6 grid"
                  style={{ placeItems: "center", flexShrink: 0 }}
                >
                  <Image
                    className="object-contain"
                    src={getPublicAssetUrl(currentProjectSidebarLogoSrc)}
                    alt="Project logo"
                    width={24}
                    height={24}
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
                        fontSize: 16,
                      }}
                    >
                      <LocalizedText text={currentProjectSidebarName} />
                    </span>
                    <span
                      className="type-body-sm"
                      style={{ color: palette.muted }}
                    >
                      <LocalizedText text={pageMeta.title} />
                    </span>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Nav */}
          <SidebarNavContent
            {...navContentProps}
            compact={isCompactSidebar}
            showLabels={showSidebarLabels}
            showSearch={showSidebarSearch}
          />

          {/* Profile */}
          <SidebarProfileSection
            {...profileSectionProps}
            compact={isCompactSidebar}
            showLabels={showSidebarLabels}
          />
        </aside>
      ) : null}

      {/* ─── Mobile backdrop ─── */}
      {isMobile && drawerOpen ? (
        <div
          aria-hidden="true"
          onClick={closeDrawer}
          style={{
            position: "fixed",
            inset: 0,
            background: palette.overlay,
            zIndex: 40,
          }}
        />
      ) : null}

      {/* ─── Mobile right drawer ─── */}
      {isMobile && !isProjectCreationFlow ? (
        <aside
          aria-label={sidebarCopy.aria.dashboardSections}
          style={{
            position: "fixed",
            top: 0,
            right: 0,
            bottom: 0,
            width: mobileDrawerWidth,
            background: palette.sidebar,
            backdropFilter: "blur(14px) saturate(150%)",
            WebkitBackdropFilter: "blur(14px) saturate(150%)",
            borderLeft: `1px solid ${palette.border}`,
            boxShadow: drawerOpen ? `0 0 40px ${palette.shadow}` : "none",
            zIndex: 50,
            display: "flex",
            flexDirection: "column",
            overflowY: "auto",
            overflowX: "hidden",
            transform: drawerOpen ? "translateX(0)" : "translateX(100%)",
            transition:
              "transform 280ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 280ms ease",
            willChange: "transform",
          }}
        >
          {/* Drawer header */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "14px 16px 12px",
              borderBottom: `1px solid ${palette.borderSoft}`,
              flexShrink: 0,
            }}
          >
            {isProjectScoped ? (
              <Link
                className="inline-flex items-center no-underline"
                href="/dashboard"
                style={{ gap: 8, color: palette.text }}
                onClick={closeDrawer}
              >
                <ChevronLeft size={18} strokeWidth={2.2} />
                <span
                  className="type-body-strong weight-semibold"
                  style={{ fontSize: 16, lineHeight: 1 }}
                >
                  {sidebarCopy.common.back}
                </span>
              </Link>
            ) : (
              <Link
                className="inline-flex items-center no-underline"
                href="/home"
                style={{ gap: 10 }}
                onClick={closeDrawer}
              >
                <Image
                  className="block h-auto object-contain"
                  src={getPublicAssetUrl("/logo/a8s-cloud-logo.png")}
                  alt="A8S logo"
                  width={42}
                  height={42}
                  sizes="42px"
                  priority
                  unoptimized
                />
              </Link>
            )}

            <button
              type="button"
              aria-label={sidebarCopy.aria.closeSidebar}
              onClick={closeDrawer}
              style={{
                width: 30,
                height: 30,
                borderRadius: 9999,
                border: `1px solid ${palette.border}`,
                background: palette.panel,
                color: palette.mutedStrong,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <X size={15} strokeWidth={2.2} />
            </button>
          </div>

          {/* Project card in drawer */}
          {isProjectScoped && currentProjectContext ? (
            <div
              style={{
                margin: "12px 14px 0",
                padding: "10px 12px",
                borderRadius: borderRadius.xl,
                border: `1px solid ${palette.borderSoft}`,
                background:
                  theme === "dark"
                    ? `linear-gradient(180deg, ${palette.panel} 0%, ${palette.panelSoft} 100%)`
                    : `linear-gradient(180deg, ${palette.panelSoft} 0%, ${palette.panel} 100%)`,
                display: "flex",
                alignItems: "center",
                gap: 10,
                flexShrink: 0,
              }}
            >
              <Image
                className="object-contain"
                src={getPublicAssetUrl(currentProjectSidebarLogoSrc)}
                alt="Project logo"
                width={20}
                height={20}
                sizes="20px"
                style={{ flexShrink: 0 }}
              />
              <div style={{ minWidth: 0 }}>
                <span
                  className="type-body-strong overflow-hidden"
                  style={{
                    color: palette.text,
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                    fontSize: 16,
                    display: "block",
                  }}
                >
                  <LocalizedText text={currentProjectSidebarName} />
                </span>
                <span
                  className="type-body-sm"
                  style={{ color: palette.muted, fontSize: 16 }}
                >
                  <LocalizedText text={pageMeta.title} />
                </span>
              </div>
            </div>
          ) : null}

          {/* Nav */}
          <div
            style={{
              flex: 1,
              padding: "14px 14px 0",
              display: "flex",
              flexDirection: "column",
              gap: 14,
              minHeight: 0,
            }}
          >
            <SidebarNavContent
              {...navContentProps}
              compact={false}
              showLabels
              showSearch={showSidebarSearch}
              onNavClick={closeDrawer}
            />
          </div>

          {/* Profile */}
          <div style={{ padding: "0 14px 16px" }}>
            <SidebarProfileSection
              {...profileSectionProps}
              compact={false}
              showLabels
            />
          </div>
        </aside>
      ) : null}

      {/* ─── Main content column ─── */}
      <div
        className="relative z-10 min-w-0 min-h-0 w-full max-w-full grid box-border overflow-hidden"
        style={{
          gridTemplateRows:
            isMobile
              ? isProjectCreationFlow || hideDashboardHeader
                ? "auto minmax(0, 1fr)"
                : "auto auto minmax(0, 1fr)"
              : "minmax(0, 1fr)",
          gap: 0,
          padding: 0,
          transition: "grid-template-rows 240ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {/* Mobile top bar */}
        {isMobile && !isProjectCreationFlow ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "10px 16px",
              background: "var(--app-nav-background)",
              backdropFilter: "blur(14px) saturate(150%)",
              WebkitBackdropFilter: "blur(14px) saturate(150%)",
              borderBottom: `1px solid ${palette.borderSoft}`,
              boxShadow: `0 2px 8px ${palette.shadow}`,
              position: "sticky",
              top: 0,
              zIndex: 10,
              flexShrink: 0,
            }}
          >
            {isProjectScoped ? (
              <Link
                className="inline-flex items-center no-underline"
                href="/dashboard"
                style={{ gap: 6, color: palette.text }}
              >
                <ChevronLeft size={18} strokeWidth={2.2} />
                <span
                  className="type-body-strong weight-semibold"
                  style={{ fontSize: 16, lineHeight: 1, color: palette.text }}
                >
                  {sidebarCopy.common.back}
                </span>
              </Link>
            ) : (
              <Link
                className="inline-flex items-center no-underline"
                href="/home"
                style={{ gap: 8 }}
              >
                <Image
                  className="block h-auto object-contain"
                  src={getPublicAssetUrl("/logo/a8s-cloud-logo.png")}
                  alt="A8S logo"
                  width={36}
                  height={36}
                  sizes="36px"
                  priority
                  unoptimized
                />
              </Link>
            )}

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <DashboardAvatar
                image={dashboardUserImage}
                name={dashboardUserName}
                size="sm"
              />
              <button
                type="button"
                aria-label={sidebarCopy.aria.openSidebar}
                aria-expanded={drawerOpen}
                onClick={openDrawer}
                onMouseEnter={() => setHamburgerHovered(true)}
                onMouseLeave={() => setHamburgerHovered(false)}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: borderRadius.sm,
                  border: `1px solid ${hamburgerHovered ? palette.accent : palette.border}`,
                  background: hamburgerHovered
                    ? palette.accentSoft
                    : palette.panel,
                  color: hamburgerHovered
                    ? palette.accent
                    : palette.mutedStrong,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  transition:
                    "background-color 180ms ease, border-color 180ms ease, color 180ms ease",
                }}
              >
                <Menu size={18} strokeWidth={2} />
              </button>
            </div>
          </div>
        ) : null}

        {/* Page header */}
        {isMobile && !isProjectCreationFlow && !hideDashboardHeader ? (
          <header
            className="flex items-center justify-between"
            style={{
              padding: `${contentShellSpacing.top}px ${contentShellSpacing.right}px ${
                isMobile ? 16 : 18
              }px ${contentShellSpacing.left}px`,
              borderBottom: `1px solid ${palette.borderSoft}`,
              background: "var(--app-nav-background)",
              backdropFilter: "blur(14px) saturate(150%)",
              WebkitBackdropFilter: "blur(14px) saturate(150%)",
            }}
          >
            <h1
              className="type-title m-0"
              style={{
                color: palette.text,
                ...getResponsiveTitleTypography(isMobile ? 640 : 1280, {
                  fontSize: { mobile: 24, desktop: 28 },
                  lineHeight: { default: 1.1 },
                  letterSpacing: "-0.03em",
                }),
              }}
            >
              <LocalizedText text={pageMeta.title} />
            </h1>
            <div className="flex items-center">
              <NotificationBellDropdown />
            </div>
          </header>
        ) : null}

        {/* Main scrollable area */}
        <main
          ref={mainScrollRef}
          className="min-w-0 min-h-0 w-full max-w-full overflow-y-auto overflow-x-hidden select-text no-scrollbar"
          style={{
            WebkitUserSelect: "text",
            background: "transparent",
            overscrollBehaviorY: "contain",
          }}
        >
          <div
            key={pathname}
            className="min-w-0 min-h-full box-border animate-page-enter"
            style={{
              padding: `${
                isProjectCreationFlow ? contentShellSpacing.top : isMobile ? 0 : 18
              }px ${contentShellSpacing.right}px ${contentShellSpacing.bottom}px ${contentShellSpacing.left}px`,
            }}
          >
            {children}
          </div>
        </main>
      </div>
      <GlobalCommandSearch />
      <GlobalBackupWatcher />
      <WorkspaceProvisioningOverlay />

    </div>
  );
}
