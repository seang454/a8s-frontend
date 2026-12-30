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
  Activity,
  AlertTriangle,
  Archive,
  Boxes,
  BarChart3,
  Bell,
  Box,
  ChevronLeft,
  Clock,
  Code2,
  Database,
  FileCode2,
  FileText,
  FolderKanban,
  FolderTree,
  Gauge,
  Globe2,
  HardDrive,
  KeyRound,
  Languages,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MoonStar,
  MoreHorizontal,
  Network,
  Search,
  Server,
  Settings,
  Shield,
  ShieldCheck,
  SunMedium,
  UserCheck,
  UserRound,
  Users,
  X,
  Webhook,
  ArrowUpCircle,
  type LucideIcon,
} from "lucide-react";
import {
  exitClusterDashboard,
  setK8sDashboardKind,
  useK8sSidebarStore,
} from "@/lib/k8sSidebarStore";
import { LocalizedText } from "@/components/LocalizedText";
import { LanguageToggle } from "@/components/dashboard/LanguageToggle";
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
import { SINGLE_DATABASE_TOOLS_READY } from "@/lib/single-database";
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
import { ActivePill } from "@/components/ui/active-pill";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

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
  onClick?: () => void;
  active?: boolean;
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
        // Single-app projects cannot use an own domain yet
        ...(!isApplicationProject || showArchitecture
          ? [
              {
                key: "domains",
                label: copy.projectItems.domains,
                icon: Globe2,
                href: isApplicationProject
                  ? `${projectRootHref}?${projectDetailTabParam}=domains`
                  : `/project/${projectId}/domains`,
                match: isApplicationProject ? ("exact" as const) : ("prefix" as const),
                activeSearchParam: isApplicationProject
                  ? {
                      key: projectDetailTabParam,
                      values: ["domains"],
                    }
                  : undefined,
              },
            ]
          : []),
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
  const hasTools = projectKind === "dbcluster" || SINGLE_DATABASE_TOOLS_READY;
  const needsTools = ["backups", "operations", "console"];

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
      ].filter((item) => hasTools || !needsTools.includes(item.key)) as NavigationItem[],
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
  if (pathname === "/clusters" || pathname.startsWith("/clusters/")) {
    return { title: "Clusters" };
  }
  if (pathname === "/team" || pathname.startsWith("/team/")) {
    return { title: "Team" };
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
  const avatarSize = size === "md" ? 34 : 30;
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
      }}
    >
      {image ? null : (
        <span
          className="type-body-strong weight-extrabold"
          style={{ fontSize: 12 }}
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
  const { t: translate } = useDashboardI18n();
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
    minHeight: 34,
    width: compact ? 36 : "100%",
    padding: compact ? 0 : "0 12px",
    borderRadius: 9999,
    display: "flex",
    alignItems: "center",
    justifyContent: compact ? "center" : "flex-start",
    justifySelf: compact ? "center" : "stretch",
    gap: compact ? 0 : 10,
    color: active || (hovered && !muted) ? palette.text : palette.mutedStrong,
    textDecoration: "none",
    border: "none",
    isolation: "isolate",
    background:
      hovered && !muted && !active ? "var(--app-surface-subtle)" : "transparent",
    cursor: muted ? "default" : "pointer",
    ...typography.body,
    fontSize: 13.5,
    lineHeight: 1.3,
    fontWeight: active ? fontWeights.semibold : fontWeights.medium,
    boxSizing: "border-box",
    transition: "background-color 180ms ease-out, color 180ms ease-out",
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
              minHeight: 34,
              width: compact ? 36 : "100%",
              padding: compact ? 0 : "0 10px",
              borderRadius: 9999,
              border: `1px solid ${searchFocused ? palette.accent : palette.border}`,
              background: "var(--app-surface-subtle)",
              justifyContent: compact ? "center" : "flex-start",
              justifySelf: compact ? "center" : "stretch",
              gap: compact ? 0 : 8,
              boxShadow: searchFocused ? "var(--form-input-focus-ring)" : "none",
              transition: "border-color 180ms ease-out, box-shadow 180ms ease-out",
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
                  fontSize: 13,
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
              paddingTop:
                compact && groupIndex > 0 ? 12 : groupIndex > 0 ? 4 : 0,
              borderTop:
                compact && groupIndex > 0
                  ? `1px solid ${palette.borderSoft}`
                  : undefined,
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
                    letterSpacing: 0,
                    fontSize: 12,
                    fontWeight: 500,
                    lineHeight: 1.2,
                  }}
                >
                  <LocalizedText text={group.section} />
                </p>
              </div>
            ) : null}
            <div className="grid gap-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const itemKey = `${group.key}-${item.key}`;
                const isActive = item.active ?? isNavigationItemActive(item);
                const isHovered = hoveredNav === itemKey;
                const capabilityReason = item.capabilityKey
                  ? getUnavailableReason(item.capabilityKey)
                  : null;
                const capRecord = item.capabilityKey ? capabilities[item.capabilityKey] : undefined;
                const isDisabled = Boolean(item.disabled || capabilityReason);

                if (item.onClick && !isDisabled) {
                  return (
                    <button
                      key={item.key}
                      type="button"
                      style={{
                        ...navItemStyle(isActive, isHovered),
                        width: "100%",
                        textAlign: "left",
                        border: "none",
                        cursor: "pointer",
                      }}
                      onMouseEnter={() => onNavHover(itemKey)}
                      onMouseLeave={() => onNavHover(null)}
                      onClick={() => {
                        item.onClick?.();
                        onNavClick?.();
                      }}
                    >
                      {isActive ? (
                        <ActivePill
                          layoutId="sidebar-active"
                          className="bg-[var(--sidebar-accent)]"
                        />
                      ) : null}
                      <Icon size={16} strokeWidth={isActive ? 2.1 : 1.8} />
                      {showLabels ? (
                        <span>
                          <LocalizedText text={translate(item.label)} />
                        </span>
                      ) : null}
                    </button>
                  );
                }

                if (item.href && !isDisabled) {
                  return (
                    <Link
                      key={item.key}
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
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
                        <ActivePill
                          layoutId="sidebar-active"
                          className="bg-[var(--sidebar-accent)]"
                        />
                      ) : null}
                      <Icon size={16} strokeWidth={isActive ? 2.1 : 1.8} />
                      {showLabels ? (
                        <span>
                          <LocalizedText text={translate(item.label)} />
                        </span>
                      ) : null}
                      {compact && isHovered ? (
                        <span
                          role="tooltip"
                          className="a8s-pop"
                          style={{
                            position: "absolute",
                            left: "calc(100% + 14px)",
                            top: "50%",
                            transform: "translateY(-50%)",
                            padding: "5px 10px",
                            borderRadius: 9999,
                            background: "var(--pill-active-bg)",
                            color: "var(--pill-active-fg)",
                            fontSize: 12,
                            fontWeight: 600,
                            whiteSpace: "nowrap",
                            boxShadow: "var(--glass-panel-shadow)",
                            pointerEvents: "none",
                            zIndex: 80,
                          }}
                        >
                          <LocalizedText text={translate(item.label)} />
                        </span>
                      ) : null}
                    </Link>
                  );
                }

                return (
                  <div
                    key={item.key}
                    title={translate(capabilityReason) || undefined}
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
                    <Icon size={16} strokeWidth={1.8} />
                    {showLabels ? (
                      <span className="flex flex-1 items-center justify-between gap-2">
                        <LocalizedText text={translate(item.label)} />
                        {capabilityReason ? (
                          <span className="rounded-full bg-[var(--app-surface-strong)] px-1.5 py-0.5 text-[11px] font-medium text-muted">
                            {capRecord && !capRecord.enabled ? translate("Off") : translate("Offline")}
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
  const accountPanelWidth = 288;

  const accountActionStyle = (id: string): CSSProperties => {
    const hovered = menuHover === id;
    return {
      minHeight: 36,
      width: "100%",
      padding: "0 8px",
      borderRadius: 9999,
      border: "none",
      background: hovered ? "var(--app-surface-strong)" : "transparent",
      color: palette.text,
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      textDecoration: "none",
      cursor: "pointer",
      transition: "background-color 180ms ease-out",
      boxSizing: "border-box",
    };
  };

  const preferenceChipStyle = (active: boolean): CSSProperties => ({
    minHeight: 30,
    padding: "0 8px",
    borderRadius: 9999,
    border: "none",
    background: active ? "var(--pill-active-bg)" : "transparent",
    color: active ? "var(--pill-active-fg)" : palette.mutedStrong,
    width: "100%",
    display: "grid",
    gridTemplateColumns: "20px minmax(0, 1fr)",
    alignItems: "center",
    gap: compact ? 6 : 8,
    cursor: "pointer",
    ...typography.bodySm,
    fontWeight: active ? fontWeights.semibold : fontWeights.medium,
    textAlign: "center",
    transition: "background-color 180ms ease-out, color 180ms ease-out",
  });

  const preferenceIconStyle = (active: boolean): CSSProperties => ({
    width: 20,
    height: 20,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    color: active ? "currentColor" : palette.mutedStrong,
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
      {/* Light / dark switch */}
      {showLabels ? (
        <div
          className="grid"
          style={{
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: 4,
            padding: 3,
            borderRadius: 9999,
            background: "var(--pill-tray-bg)",
          }}
        >
          <button
            type="button"
            onClick={() => onThemeChange("light")}
            className="inline-flex items-center justify-center gap-1.5 cursor-pointer"
            style={{
              height: 28,
              borderRadius: 9999,
              border: "none",
              background: theme === "light" ? "var(--app-surface-solid)" : "transparent",
              color: theme === "light" ? palette.text : palette.muted,
              fontSize: 12.5,
              fontWeight: theme === "light" ? 600 : 500,
              boxShadow: theme === "light" ? "var(--glass-card-shadow)" : "none",
              transition: "background-color 180ms ease-out, color 180ms ease-out",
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
              height: 28,
              borderRadius: 9999,
              border: "none",
              background: theme === "dark" ? "var(--app-border-strong)" : "transparent",
              color: theme === "dark" ? palette.text : palette.muted,
              fontSize: 12.5,
              fontWeight: theme === "dark" ? 600 : 500,
              transition: "background-color 180ms ease-out, color 180ms ease-out",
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
            width: 36,
            height: 34,
            borderRadius: 9999,
            border: "none",
            background: "transparent",
            color: palette.mutedStrong,
          }}
        >
          {theme === "dark" ? <MoonStar size={15} /> : <SunMedium size={15} />}
        </button>
      )}

      {/* EN / ខ្មែរ switch */}
      <LanguageToggle
        id="sidebar"
        compact={!showLabels}
        className={showLabels ? undefined : "mx-auto"}
      />

      <div className="relative" ref={accountMenuRef}>
        {/* Profile row: avatar, identity, sign out */}
        <div
          className="grid items-center"
          style={{
            borderRadius: 12,
            gridTemplateColumns: compact ? "1fr" : "auto minmax(0, 1fr) auto",
            justifyItems: compact ? "center" : "stretch",
            gap: compact ? 8 : 10,
            padding: compact ? "6px 0" : "6px 8px",
            width: compact ? 44 : "100%",
            marginInline: compact ? "auto" : undefined,
            background:
              profileHover || accountMenuOpen
                ? "var(--app-surface-subtle)"
                : "transparent",
            transition: "background-color 180ms ease-out",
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
                  fontSize: 12,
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
                  ? "var(--app-surface-strong)"
                  : "transparent",
                color: accountButtonHover ? palette.text : palette.mutedStrong,
                justifySelf: "end",
                transition: "background-color 180ms ease-out, color 180ms ease-out",
              }}
            >
              <LogOut size={16} />
            </button>
          ) : null}
        </div>

        {/* Account popup */}
        {accountMenuOpen ? (
          <div
            className="a8s-pop max-w-[calc(100vw-32px)] grid z-10 box-border overflow-x-hidden overflow-y-auto no-scrollbar"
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
              padding: 8,
              gap: 8,
              borderRadius: borderRadius.xl,
              border: "1px solid var(--frost-border)",
              background: "var(--frost-panel-bg)",
              backdropFilter: "var(--frost-panel-blur)",
              WebkitBackdropFilter: "var(--frost-panel-blur)",
              boxShadow: "var(--glass-panel-shadow)",
            }}
          >
            <div className="grid gap-2">
              {/* User card */}
              <div
                className="grid items-center min-w-0"
                style={{
                  gap: 10,
                  gridTemplateColumns: "auto minmax(0, 1fr)",
                  padding: "8px 8px 10px",
                  borderBottom: `1px solid ${palette.borderSoft}`,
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

              <div className="grid gap-1">
                <div
                  className="grid"
                  style={{
                    gap: 2,
                  }}
                >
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
                          fontSize: 13.5,
                          lineHeight: 1,
                        }}
                      >
                        <LocalizedText text={sidebarCopy.account.profile} />
                      </span>
                    </span>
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
                          fontSize: 13.5,
                          lineHeight: 1,
                        }}
                      >
                        <LocalizedText text={sidebarCopy.account.settings} />
                      </span>
                    </span>
                  </Link>

                  <div
                    className="h-px"
                    style={{ background: palette.borderSoft, margin: "6px 0" }}
                  />

                  {/* Theme + language prefs */}
                  <div
                    className="grid gap-3"
                    style={{ padding: "4px 8px 8px" }}
                  >
                    {/* Theme */}
                    <div className="grid gap-2">
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className="type-body-sm weight-semibold"
                          style={{
                            color: palette.mutedStrong,
                            letterSpacing: 0,
                            fontSize: 12,
                          }}
                        >
                          <LocalizedText text={sidebarCopy.account.theme} />
                        </span>
                        <span
                          className="type-caption normal-case"
                          style={{
                            color: palette.muted,
                            letterSpacing: 0,
                            fontSize: 12,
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
                          gap: 2,
                          padding: 3,
                          background: "var(--pill-tray-bg)",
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
                            letterSpacing: 0,
                            fontSize: 12,
                          }}
                        >
                          <LocalizedText text={sidebarCopy.account.language} />
                        </span>
                        <span
                          className="type-caption normal-case"
                          style={{
                            color: palette.muted,
                            letterSpacing: 0,
                            fontSize: 12,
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
                          gap: 2,
                          padding: 3,
                          background: "var(--pill-tray-bg)",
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
                    minHeight: 36,
                    borderRadius: 9999,
                    padding: "0 8px",
                    border: "none",
                    background: signOutHover
                      ? "var(--app-surface-strong)"
                      : "transparent",
                    color: palette.text,
                    cursor: isSigningOut ? "wait" : "pointer",
                    fontSize: 13.5,
                    transition: "background-color 180ms ease-out",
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
  const { t: translate } = useDashboardI18n();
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
  const sectionRef = useRef<HTMLDivElement | null>(null);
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
    {
    page: "var(--app-background)",
    sidebar: "var(--sidebar)",
    panel: "var(--glass-card-bg)",
    panelSoft: "var(--glass-subcard-bg)",
    border: "var(--app-border)",
    borderSoft: "var(--glass-subcard-border)",
    text: "var(--app-text)",
    muted: "var(--app-text-muted)",
    mutedStrong: "var(--app-text-soft)",
    accent: "var(--primary)",
    accentSoft: "var(--pill-tray-bg)",
    shadow: "rgb(var(--app-shadow-rgb) / 0.08)",
    overlay: "rgb(15 23 42 / 0.3)",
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
  // Project sections switch through ?tab= without a route change, so the page
  // transition is replayed here instead of remounting (and refetching) the page.
  const previousTabRef = useRef(activeProjectTab);
  useEffect(() => {
    if (previousTabRef.current === activeProjectTab) return;
    previousTabRef.current = activeProjectTab;
    const section = sectionRef.current;
    if (!section || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    // Native animation on purpose: it leaves no inline transform behind, which
    // would trap position: fixed overlays rendered inside the page.
    const animation = section.animate(
      [
        { opacity: 0, transform: "translateY(8px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 200, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
    return () => animation.cancel();
  }, [activeProjectTab]);
  const pageMeta = getDashboardPageMeta(
    pathname,
    sidebarCopy.pages,
    activeProjectTab,
  );
  const hideDashboardHeader = false;
  // The frosted bars overlay the page, so it scrolls underneath them.
  const headerOverlaysPage =
    !isMobile && !isProjectCreationFlow && !hideDashboardHeader;
  const mobileTopBarHeight = isMobile && !isProjectCreationFlow ? 56 : 0;
  const mobileHeaderHeight = mobileTopBarHeight && !hideDashboardHeader ? 64 : 0;
  const headerHeight = headerOverlaysPage
    ? 56
    : mobileTopBarHeight + mobileHeaderHeight;
  const isCompactSidebar = !isMobile && sidebarCollapsed;
  const showSidebarLabels = !isCompactSidebar;
  const showBrandText = !isCompactSidebar;
  const showSidebarSearch = !isProjectScoped;
  const sidebarWidth = isCompactSidebar ? 60 : isTablet ? 224 : 236;
  const mobileDrawerWidth = Math.min(280, (viewportWidth || 375) - 48);
  const contentShellSpacing = isMobile
    ? { top: 14, right: 16, bottom: 20, left: 16 }
    : { top: 24, right: 32, bottom: 48, left: 32 };

  const k8sSidebar = useK8sSidebarStore();
  const isK8sClusterScoped = Boolean(k8sSidebar.clusterId && pathname === "/clusters");

  useEffect(() => {
    if (pathname !== "/clusters" && k8sSidebar.clusterId) {
      exitClusterDashboard(false);
    }
  }, [pathname, k8sSidebar.clusterId]);

  const databaseReady =
    currentProjectDatabase?.status === "DEPLOYED" ||
    currentClusterProject?.status === "DEPLOYED" ||
    currentClusterProject?.status === "READY";

  const k8sNavigationGroups: NavigationGroup[] = useMemo(() => {
    const active = k8sSidebar.activeKind;
    const item = (key: string, label: string, icon: LucideIcon): NavigationItem => ({
      key,
      label,
      icon,
      active: active === key,
      onClick: () => setK8sDashboardKind(key),
    });
    return [
      {
        key: "k8s-dashboard",
        section: "DASHBOARD",
        items: [item("overview", "Overview", Activity)],
      },
      {
        key: "k8s-workloads",
        section: "WORKLOADS",
        items: [
          item("cronjobs", "Cron Jobs", Clock),
          item("daemonsets", "Daemon Sets", Layers),
          item("deployments", "Deployments", Box),
          item("jobs", "Jobs", Activity),
          item("pods", "Pods", Box),
          item("replicasets", "Replica Sets", Layers),
          item("replicationcontrollers", "Replication Controllers", Layers),
          item("statefulsets", "Stateful Sets", Database),
        ],
      },
      {
        key: "k8s-service",
        section: "Service",
        items: [
          item("ingresses", "Ingresses", Globe2),
          item("ingressclasses", "Ingress Classes", Globe2),
          item("services", "Services", Network),
        ],
      },
      {
        key: "k8s-config-storage",
        section: "Config and storage",
        items: [
          item("configmaps", "Config Maps", FileCode2),
          item("persistentvolumeclaims", "Persistent Volume Claims", HardDrive),
          item("secrets", "Secrets", KeyRound),
          item("storageclasses", "Storage Classes", Database),
        ],
      },
      {
        key: "k8s-cluster",
        section: "Cluster",
        items: [
          item("events", "Events", AlertTriangle),
          item("namespaces", "Namespaces", FolderTree),
          item("networkpolicies", "Network Policies", Shield),
          item("nodes", "Nodes", Server),
          item("persistentvolumes", "Persistent Volumes", HardDrive),
          item("rolebindings", "Role Bindings", UserCheck),
          item("roles", "Roles", Shield),
          item("serviceaccounts", "Service Accounts", UserCheck),
        ],
      },
      {
        key: "k8s-definitions",
        section: "Definitions",
        items: [item("crds", "Custom Resource Definitions", FileCode2)],
      },
    ];
  }, [k8sSidebar.activeKind]);

  const navigationGroups = isK8sClusterScoped
    ? k8sNavigationGroups
    : isProjectScoped && currentProjectContext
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
    "--a8s-bar-h": `${headerHeight}px`,
  } as CSSProperties;

  return (
    <div
      className="a8s-app relative grid w-full overflow-hidden"
      style={{
        ...shellVars,
        height: "100dvh",
        gridTemplateColumns:
          isProjectCreationFlow || isMobile
            ? "minmax(0, 1fr)"
            : `${sidebarWidth}px minmax(0, 1fr)`,
        gridTemplateRows:
          !isMobile && !isProjectCreationFlow && !hideDashboardHeader
            ? "auto minmax(0, 1fr)"
            : "minmax(0, 1fr)",
        background: "transparent",
        color: palette.text,
        colorScheme: theme,
      }}
    >
      {/* Full-width page header (desktop / tablet) */}
      {!isMobile && !isProjectCreationFlow && !hideDashboardHeader ? (
        <header
          className="a8s-frost-bar relative z-30 flex items-center justify-between gap-4 w-full box-border"
          style={{
            gridColumn: 2,
            gridRow: 1,
            minHeight: 56,
            padding: `8px ${contentShellSpacing.right}px 8px ${contentShellSpacing.left}px`,
            borderBottom: "1px solid var(--frost-border)",
          }}
        >
          <div className="flex items-center gap-3 min-w-0 flex-wrap">
            <h1
              className="type-title m-0"
              style={{
                color: palette.text,
                ...getResponsiveTitleTypography(1280, {
                  fontSize: { mobile: 18, desktop: 18 },
                  lineHeight: { default: 1.3 },
                  letterSpacing: "-0.01em",
                }),
              }}
            >
              <LocalizedText text={translate(pageMeta.title)} />
            </h1>
            {isProjectScoped && currentProjectContext ? (
              <nav
                aria-label={translate("Project breadcrumb")}
                className="inline-flex items-center gap-1.5 text-[13px]"
              >
                <Link
                  href="/project"
                  className="font-medium no-underline transition-opacity hover:opacity-80"
                  style={{ color: palette.mutedStrong }}
                >
                  {translate("Projects")}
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
          className="a8s-frost-bar relative z-40 self-stretch grid box-border"
          style={{
            gridColumn: 1,
            gridRow: "1 / -1",
            minHeight: 0,
            overflow: "visible",
            padding: isCompactSidebar ? "10px 8px 12px" : "10px 12px 12px",
            gridTemplateRows: "auto auto minmax(0, 1fr) auto",
            gap: isCompactSidebar ? 12 : 14,
            borderRight: "1px solid var(--frost-border)",
          }}
        >
          {/* Brand / back */}
          <div
            className="relative flex items-center gap-2.5"
            style={{
              justifyContent: isCompactSidebar ? "center" : "flex-start",
              minHeight: 40,
            }}
          >
            {isK8sClusterScoped ? (
              <button
                type="button"
                onClick={() => exitClusterDashboard(true)}
                className="inline-flex items-center rounded-full border-0 bg-transparent cursor-pointer"
                style={{
                  justifyContent: isCompactSidebar ? "center" : "flex-start",
                  gap: showBrandText ? 10 : 0,
                                    opacity: brandHovered ? 0.92 : 1,
                  transition:
                    "opacity 180ms ease-out",
                  color: palette.text,
                  minHeight: isCompactSidebar ? 40 : 42,
                  padding: isCompactSidebar ? 0 : "0 10px 0 2px",
                }}
                onMouseEnter={() => setBrandHovered(true)}
                onMouseLeave={() => setBrandHovered(false)}
              >
                <ChevronLeft size={showBrandText ? 20 : 18} strokeWidth={2.2} />
                {showBrandText ? (
                  <div className="text-left min-w-0">
                    <span
                      className="type-body-strong weight-semibold block"
                      style={{
                        color: palette.text,
                        fontSize: 14,
                        lineHeight: 1.1,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {translate("Back to Clusters")}
                    </span>
                    {k8sSidebar.clusterName ? (
                      <span
                        className="block truncate text-[11px]"
                        style={{ color: palette.muted, maxWidth: 165 }}
                      >
                        {k8sSidebar.clusterName}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </button>
            ) : isProjectScoped ? (
              <Link
                className="inline-flex items-center no-underline rounded-full"
                href="/dashboard"
                style={{
                  justifyContent: isCompactSidebar ? "center" : "flex-start",
                  gap: showBrandText ? 10 : 0,
                                    opacity: brandHovered ? 0.92 : 1,
                  transition:
                    "opacity 180ms ease-out",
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
                      fontSize: 14,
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
                className="inline-flex items-center no-underline rounded-full"
                href="/home"
                style={{
                  justifyContent: isCompactSidebar ? "center" : "flex-start",
                  gap: showBrandText ? 12 : 0,
                                    opacity: brandHovered ? 0.92 : 1,
                  transition:
                    "opacity 180ms ease-out",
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

            {/* Collapse toggle */}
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
                top: 8,
                right: isCompactSidebar ? -20 : 0,
                width: 24,
                height: 24,
                border: `1px solid ${palette.border}`,
                background: toggleHovered
                  ? "var(--app-surface-strong)"
                  : "var(--app-surface-solid)",
                color: palette.mutedStrong,
                transition: "background-color 180ms ease-out",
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
                padding: showSidebarLabels ? "2px 10px 10px" : "2px 0 10px",
                borderBottom: `1px solid ${palette.borderSoft}`,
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
                        fontSize: 14,
                      }}
                    >
                      <LocalizedText text={currentProjectSidebarName} />
                    </span>
                    <span
                      className="type-body-sm"
                      style={{ color: palette.muted }}
                    >
                      <LocalizedText text={translate(pageMeta.title)} />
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
            background: "var(--frost-panel-bg)",
            backdropFilter: "var(--frost-panel-blur)",
            WebkitBackdropFilter: "var(--frost-panel-blur)",
            borderLeft: "1px solid var(--frost-border)",
            boxShadow: drawerOpen ? "var(--glass-panel-shadow)" : "none",
            zIndex: 50,
            display: "flex",
            flexDirection: "column",
            overflowY: "auto",
            overflowX: "hidden",
            transform: drawerOpen ? "translateX(0)" : "translateX(100%)",
            transition:
              "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)",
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
            {isK8sClusterScoped ? (
              <button
                type="button"
                onClick={() => exitClusterDashboard(true)}
                className="inline-flex items-center rounded-full border-0 bg-transparent cursor-pointer"
                style={{
                  justifyContent: isCompactSidebar ? "center" : "flex-start",
                  gap: showBrandText ? 10 : 0,
                                    opacity: brandHovered ? 0.92 : 1,
                  transition:
                    "opacity 180ms ease-out",
                  color: palette.text,
                  minHeight: isCompactSidebar ? 40 : 42,
                  padding: isCompactSidebar ? 0 : "0 10px 0 2px",
                }}
                onMouseEnter={() => setBrandHovered(true)}
                onMouseLeave={() => setBrandHovered(false)}
              >
                <ChevronLeft size={showBrandText ? 20 : 18} strokeWidth={2.2} />
                {showBrandText ? (
                  <div className="text-left min-w-0">
                    <span
                      className="type-body-strong weight-semibold block"
                      style={{
                        color: palette.text,
                        fontSize: 14,
                        lineHeight: 1.1,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {translate("Back to Clusters")}
                    </span>
                    {k8sSidebar.clusterName ? (
                      <span
                        className="block truncate text-[11px]"
                        style={{ color: palette.muted, maxWidth: 165 }}
                      >
                        {k8sSidebar.clusterName}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </button>
            ) : isProjectScoped ? (
              <Link
                className="inline-flex items-center no-underline"
                href="/dashboard"
                style={{ gap: 8, color: palette.text }}
                onClick={closeDrawer}
              >
                <ChevronLeft size={18} strokeWidth={2.2} />
                <span
                  className="type-body-strong weight-semibold"
                  style={{ fontSize: 14, lineHeight: 1 }}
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
                width: 32,
                height: 32,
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
                margin: "0 14px",
                padding: "12px 0",
                borderBottom: `1px solid ${palette.borderSoft}`,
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
                    fontSize: 14,
                    display: "block",
                  }}
                >
                  <LocalizedText text={currentProjectSidebarName} />
                </span>
                <span
                  className="type-body-sm"
                  style={{ color: palette.muted, fontSize: 13 }}
                >
                  <LocalizedText text={translate(pageMeta.title)} />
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
          gridColumn: "-2 / -1",
          gridRow: headerOverlaysPage ? "1 / -1" : "-2 / -1",
          gridTemplateRows:
            isMobile
              ? isProjectCreationFlow || hideDashboardHeader
                ? "auto minmax(0, 1fr)"
                : "auto auto minmax(0, 1fr)"
              : "minmax(0, 1fr)",
          gap: 0,
          padding: 0,
        }}
      >
        {/* Mobile top bar */}
        {isMobile && !isProjectCreationFlow ? (
          <div
            className="a8s-frost-bar box-border"
            style={{
              gridArea: "1 / 1",
              height: mobileTopBarHeight,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0 16px",
              borderBottom: "1px solid var(--frost-border)",
              position: "sticky",
              top: 0,
              zIndex: 10,
              flexShrink: 0,
            }}
          >
            {isK8sClusterScoped ? (
              <button
                type="button"
                onClick={() => exitClusterDashboard(true)}
                className="inline-flex items-center rounded-full border-0 bg-transparent cursor-pointer"
                style={{
                  justifyContent: isCompactSidebar ? "center" : "flex-start",
                  gap: showBrandText ? 10 : 0,
                                    opacity: brandHovered ? 0.92 : 1,
                  transition:
                    "opacity 180ms ease-out",
                  color: palette.text,
                  minHeight: isCompactSidebar ? 40 : 42,
                  padding: isCompactSidebar ? 0 : "0 10px 0 2px",
                }}
                onMouseEnter={() => setBrandHovered(true)}
                onMouseLeave={() => setBrandHovered(false)}
              >
                <ChevronLeft size={showBrandText ? 20 : 18} strokeWidth={2.2} />
                {showBrandText ? (
                  <div className="text-left min-w-0">
                    <span
                      className="type-body-strong weight-semibold block"
                      style={{
                        color: palette.text,
                        fontSize: 14,
                        lineHeight: 1.1,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {translate("Back to Clusters")}
                    </span>
                    {k8sSidebar.clusterName ? (
                      <span
                        className="block truncate text-[11px]"
                        style={{ color: palette.muted, maxWidth: 165 }}
                      >
                        {k8sSidebar.clusterName}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </button>
            ) : isProjectScoped ? (
              <Link
                className="inline-flex items-center no-underline"
                href="/dashboard"
                style={{ gap: 6, color: palette.text }}
              >
                <ChevronLeft size={18} strokeWidth={2.2} />
                <span
                  className="type-body-strong weight-semibold"
                  style={{ fontSize: 14, lineHeight: 1, color: palette.text }}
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
                  borderRadius: 9999,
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
                    "background-color 180ms ease-out, border-color 180ms ease-out, color 180ms ease-out",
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
            className="a8s-frost-bar relative z-10 flex items-center justify-between box-border"
            style={{
              gridArea: "2 / 1",
              height: mobileHeaderHeight,
              padding: `0 ${contentShellSpacing.right}px 0 ${contentShellSpacing.left}px`,
              borderBottom: "1px solid var(--frost-border)",
            }}
          >
            <h1
              className="type-title m-0"
              style={{
                color: palette.text,
                ...getResponsiveTitleTypography(isMobile ? 640 : 1280, {
                  fontSize: { mobile: 20, desktop: 20 },
                  lineHeight: { default: 1.25 },
                  letterSpacing: "-0.01em",
                }),
              }}
            >
              <LocalizedText text={translate(pageMeta.title)} />
            </h1>
            <div className="flex items-center">
              <NotificationBellDropdown />
            </div>
          </header>
        ) : null}

        {/* Main scrollable area */}
        <main
          ref={mainScrollRef}
          className="min-w-0 min-h-0 w-full max-w-full overflow-y-auto overflow-x-hidden select-text"
          style={{
            gridArea: "1 / 1 / -1",
            WebkitUserSelect: "text",
            background: "transparent",
            overscrollBehaviorY: "contain",
            scrollPaddingTop: headerHeight + 16,
          }}
        >
          <div
            key={pathname}
            ref={sectionRef}
            className="w-full min-w-0 max-w-full min-h-full overflow-x-clip box-border animate-page-enter"
            style={{
              padding: `${
                headerHeight +
                (isProjectCreationFlow ? contentShellSpacing.top : isMobile ? 20 : 28)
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
