"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  BookOpen,
  ChevronLeft,
  FileText,
  FolderKanban,
  Gauge,
  LayoutDashboard,
  MoonStar,
  Plus,
  Search,
  Settings,
  Shield,
  SunMedium,
  type LucideIcon,
} from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { getPublicAssetUrl } from "@/lib/assets";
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
};

const dashboardNavigation: Array<{
  section: string;
  items: NavigationItem[];
}> = [
  {
    section: "Workspace",
    items: [
      { label: "Projects", icon: LayoutDashboard, href: "/dashboard" },
      { label: "Deployments", icon: FolderKanban },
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
      { label: "Setting", icon: Settings },
    ],
  },
];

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
  size = "lg",
}: {
  image?: string | null;
  name: string;
  size?: "lg" | "sm";
}) {
  const avatarSize = size === "lg" ? 58 : 46;
  const initials = getInitials(name) || "A8";

  return (
    <div
      style={{
        width: avatarSize,
        height: avatarSize,
        minWidth: avatarSize,
        minHeight: avatarSize,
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
        boxShadow: "0 12px 24px rgb(255 106 24 / 0.16)",
      }}
    >
      {image ? null : (
        <span
          style={{
            ...typography.bodyStrong,
            fontWeight: fontWeights.extrabold,
            letterSpacing: "0.06em",
          }}
        >
          {initials}
        </span>
      )}
    </div>
  );
}

export function DashboardShell({ children, user }: DashboardShellProps) {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [hoveredTheme, setHoveredTheme] = useState<"light" | "dark" | null>(null);
  const [brandHovered, setBrandHovered] = useState(false);
  const [toggleHovered, setToggleHovered] = useState(false);
  const [createHovered, setCreateHovered] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    const syncViewport = () => {
      const nextWidth = window.innerWidth;
      setViewportWidth(nextWidth);

      if (nextWidth < 860) {
        setSidebarCollapsed(true);
      }
    };

    syncViewport();
    window.addEventListener("resize", syncViewport);

    return () => {
      window.removeEventListener("resize", syncViewport);
    };
  }, []);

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
  const isCompactSidebar = !isMobile && sidebarCollapsed;
  const showSidebarSections = !isMobile || !sidebarCollapsed;
  const showSidebarLabels = !isCompactSidebar && showSidebarSections;
  const showBrandText = !isCompactSidebar;
  const sidebarWidth = isCompactSidebar ? 96 : isTablet ? 236 : 250;
  const themeButtonStyle = (mode: "light" | "dark"): CSSProperties => {
    const isActive = theme === mode;
    const isHovered = hoveredTheme === mode;

    return {
      minHeight: isCompactSidebar ? 34 : 38,
      padding: showSidebarLabels ? "0 12px" : 0,
      border: "none",
      borderRadius: 10,
      background: isActive ? palette.panel : isHovered ? palette.panel : "transparent",
      color: isActive ? palette.text : isHovered ? palette.text : palette.mutedStrong,
      cursor: "pointer",
      boxShadow: isActive ? `0 10px 18px ${palette.shadow}` : "none",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: showSidebarLabels ? "flex-start" : "center",
      gap: showSidebarLabels ? 8 : 0,
      width: "100%",
      ...typography.button,
      fontSize: 12,
      transition:
        "background-color 180ms ease, color 180ms ease, box-shadow 180ms ease, transform 180ms ease",
      transform: isHovered ? "translateY(-1px)" : "translateY(0)",
    };
  };
  const navItemStyle = (active: boolean, hovered: boolean, muted = false): CSSProperties => ({
    minHeight: 40,
    padding: isCompactSidebar ? "0 10px" : "0 14px",
    borderRadius: 11,
    display: "flex",
    alignItems: "center",
    justifyContent: isCompactSidebar ? "center" : "flex-start",
    gap: isCompactSidebar ? 0 : 12,
    color: active ? palette.accent : hovered && !muted ? palette.text : palette.mutedStrong,
    textDecoration: "none",
    border: `1px solid ${active ? (theme === "dark" ? "rgb(255 122 47 / 0.3)" : "#ffd4bd") : "transparent"}`,
    background: active ? palette.accentSoft : hovered && !muted ? palette.panelSoft : "transparent",
    cursor: muted ? "default" : "pointer",
    ...typography.body,
    fontSize: 14,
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
        minHeight: "100vh",
        display: "grid",
        gridTemplateColumns: isMobile ? "minmax(0, 1fr)" : `${sidebarWidth}px minmax(0, 1fr)`,
        width: "100%",
        background: palette.page,
        color: palette.text,
        colorScheme: theme,
        transition: "grid-template-columns 240ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      <aside
        style={{
          position: isMobile ? "relative" : "sticky",
          top: isMobile ? "auto" : 0,
          alignSelf: "start",
          minHeight: isMobile ? "auto" : "100vh",
          padding: isCompactSidebar ? "14px 12px 18px" : isMobile ? "18px 18px 16px" : "16px 20px 20px",
          display: "grid",
          gridTemplateRows: showSidebarSections ? "auto auto 1fr auto" : "auto",
          gap: isCompactSidebar ? 16 : isMobile ? 18 : 24,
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
            gap: 12,
            minHeight: isCompactSidebar ? 44 : isMobile ? 48 : 58,
            paddingRight: isMobile ? 40 : 0,
            transition: "min-height 240ms ease, justify-content 240ms ease",
          }}
        >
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
          <button
            type="button"
            aria-label={sidebarCollapsed ? "Open dashboard sidebar" : "Close dashboard sidebar"}
            onClick={() => setSidebarCollapsed((current) => !current)}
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

        {showSidebarSections ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: isCompactSidebar ? "1fr" : "auto minmax(0, 1fr)",
              justifyItems: isCompactSidebar ? "center" : "stretch",
              gap: isCompactSidebar ? 0 : 12,
              padding: "2px",
              alignItems: "center",
              transition: "grid-template-columns 220ms ease, gap 220ms ease",
            }}
          >
            <DashboardAvatar image={user.image} name={user.name} size={isCompactSidebar ? "sm" : "lg"} />
            {showSidebarLabels ? (
              <div
                style={{
                  minWidth: 0,
                  display: "grid",
                  gap: 2,
                  alignContent: "center",
                }}
              >
                <p
                  style={{
                    ...typography.caption,
                    margin: 0,
                    color: palette.muted,
                    letterSpacing: 0,
                    textTransform: "none",
                    fontSize: 11,
                    lineHeight: 1.2,
                  }}
                >
                  {user.subtitle}
                </p>
                <h2
                  style={{
                    ...typography.bodyStrong,
                    margin: 0,
                    color: palette.text,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    fontSize: 18,
                    lineHeight: 1.15,
                  }}
                >
                  {user.name}
                </h2>
                <p
                  style={{
                    ...typography.bodySm,
                    margin: 0,
                    color: palette.mutedStrong,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {user.email}
                </p>
              </div>
            ) : null}
          </div>
        ) : null}

        {showSidebarSections ? (
          <nav
            aria-label="Dashboard sections"
            style={{
              display: "grid",
              gap: 12,
              alignContent: "start",
              overflow: "auto",
              paddingRight: 4,
            }}
          >
            {dashboardNavigation.map((group) => (
              <div
                key={group.section}
                style={{
                  display: "grid",
                  gap: 6,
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
                    {group.section}
                  </p>
                ) : null}
                <div
                  style={{
                    display: "grid",
                    gap: 1,
                  }}
                >
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const itemKey = `${group.section}-${item.label}`;
                    const isActive =
                      item.href != null
                      && (pathname === item.href || pathname.startsWith(`${item.href}/`));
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
              gap: 10,
              paddingTop: 16,
              borderTop: `1px solid ${palette.borderSoft}`,
            }}
          >
            <div
              role="group"
              aria-label="Theme switcher"
              style={{
                padding: 4,
                borderRadius: 12,
                background: palette.panelSoft,
                border: `1px solid ${palette.borderSoft}`,
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: 4,
              }}
            >
              <button
                type="button"
                data-active={theme === "light"}
                onClick={() => setTheme("light")}
                onMouseEnter={() => setHoveredTheme("light")}
                onMouseLeave={() => setHoveredTheme(null)}
                style={themeButtonStyle("light")}
              >
                <SunMedium size={15} />
                {showSidebarLabels ? <span>Light</span> : null}
              </button>
              <button
                type="button"
                data-active={theme === "dark"}
                onClick={() => setTheme("dark")}
                onMouseEnter={() => setHoveredTheme("dark")}
                onMouseLeave={() => setHoveredTheme(null)}
                style={themeButtonStyle("dark")}
              >
                <MoonStar size={15} />
                {showSidebarLabels ? <span>Dark</span> : null}
              </button>
            </div>
          </div>
        ) : null}
      </aside>

      <div
        style={{
          minWidth: 0,
          padding: isMobile
            ? "18px 18px 28px"
            : isTablet
              ? isCompactSidebar
                ? "24px 28px 32px 24px"
                : "24px 32px 34px 28px"
              : isCompactSidebar
                ? "24px 36px 34px 30px"
                : "28px 52px 38px 46px",
          display: "grid",
          gridTemplateRows: "auto 1fr",
          gap: isMobile ? 22 : 30,
          boxSizing: "border-box",
          transition: "padding 240ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <header
          style={{
            display: "flex",
            flexDirection: isTablet ? "column" : "row",
            alignItems: isTablet ? "stretch" : "center",
            justifyContent: "space-between",
            gap: isTablet ? 16 : 24,
          }}
        >
          <label
            style={{
              flex: isTablet ? "1 1 auto" : "1 1 420px",
              minWidth: 0,
              minHeight: isMobile ? 44 : 40,
              width: isTablet ? "100%" : "auto",
              maxWidth: isTablet ? "100%" : 600,
              padding: "0 16px",
              borderRadius: 999,
              border: `1px solid ${searchFocused ? palette.accent : palette.border}`,
              background: palette.panel,
              display: "flex",
              alignItems: "center",
              gap: 12,
              boxShadow: searchFocused ? `0 0 0 4px ${palette.accentSoft}` : "none",
              transition: "border-color 180ms ease, box-shadow 180ms ease",
            }}
          >
            <Search size={18} color={palette.text} />
            <input
              type="text"
              placeholder="Search projects"
              aria-label="Search projects"
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              style={{
                width: "100%",
                border: "none",
                outline: "none",
                background: "transparent",
                color: palette.text,
                ...typography.body,
                fontSize: 14,
              }}
            />
          </label>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: isTablet ? "stretch" : "flex-end",
              gap: 14,
              width: isTablet ? "100%" : "auto",
            }}
          >
            <button
              type="button"
              onMouseEnter={() => setCreateHovered(true)}
              onMouseLeave={() => setCreateHovered(false)}
              style={{
                minHeight: isMobile ? 44 : 40,
                padding: "0 18px",
                border: "none",
                borderRadius: 13,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
                width: isMobile ? "100%" : "auto",
                color: "#ffffff",
                backgroundImage: "linear-gradient(135deg, var(--primary), var(--secondary))",
                boxShadow: "0 10px 24px rgb(255 106 24 / 0.18)",
                ...typography.button,
                fontSize: 14,
                cursor: "pointer",
                transform: createHovered ? "translateY(-1px)" : "translateY(0)",
                boxSizing: "border-box",
                transition: "transform 180ms ease, box-shadow 180ms ease, filter 180ms ease",
                filter: createHovered ? "brightness(1.03)" : "none",
              }}
            >
              <Plus size={18} />
              <span>Create Project</span>
            </button>
          </div>
        </header>

        <main
          style={{
            minWidth: 0,
            maxWidth: isTablet ? "100%" : 1040,
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
