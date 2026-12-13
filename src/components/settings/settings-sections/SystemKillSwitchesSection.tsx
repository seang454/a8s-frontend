"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  Bell,
  Cloud,
  Code2,
  Cpu,
  CreditCard,
  Database,
  GitBranch,
  Globe,
  HardDrive,
  RefreshCw,
  Rocket,
  Server,
  ShieldAlert,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { SettingSection, radius } from "@/components/settings/settings-sections/SettingsShared";
import { useSystemCapabilities } from "@/hooks/useSystemCapabilities";

const MODULE_ICONS: Record<string, { icon: LucideIcon; tint: string; bg: string }> = {
  billing: {
    icon: CreditCard,
    tint: "#2563eb",
    bg: "rgba(37, 99, 235, 0.10)",
  },
  codeQuality: {
    icon: Code2,
    tint: "#059669",
    bg: "rgba(5, 150, 105, 0.10)",
  },
  securityScanner: {
    icon: ShieldAlert,
    tint: "#d97706",
    bg: "rgba(217, 119, 6, 0.10)",
  },
  aiCopilot: {
    icon: Cpu,
    tint: "#7c3aed",
    bg: "rgba(124, 58, 237, 0.10)",
  },
  monitoring: {
    icon: Activity,
    tint: "#0891b2",
    bg: "rgba(8, 145, 178, 0.10)",
  },
  backups: {
    icon: HardDrive,
    tint: "#475569",
    bg: "rgba(71, 85, 105, 0.12)",
  },
  notifications: {
    icon: Bell,
    tint: "#e11d48",
    bg: "rgba(225, 29, 72, 0.10)",
  },
  deployments: {
    icon: Rocket,
    tint: "#4f46e5",
    bg: "rgba(79, 70, 229, 0.10)",
  },
  dbaas: {
    icon: Database,
    tint: "#0284c7",
    bg: "rgba(2, 132, 199, 0.10)",
  },
  gitIntegration: {
    icon: GitBranch,
    tint: "#ea580c",
    bg: "rgba(234, 88, 12, 0.10)",
  },
  clusterProvisioning: {
    icon: Cloud,
    tint: "#0d9488",
    bg: "rgba(13, 148, 136, 0.10)",
  },
  customDomains: {
    icon: Globe,
    tint: "#2563eb",
    bg: "rgba(37, 99, 235, 0.10)",
  },
};

type FilterTab = "all" | "online" | "offline" | "disabled";

export function SystemKillSwitchesSection() {
  const { capabilities, loading, refresh, toggleFeature } = useSystemCapabilities();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterTab>("all");

  const items = useMemo(() => Object.values(capabilities), [capabilities]);

  const counts = useMemo(
    () => ({
      all: items.length,
      online: items.filter((c) => c.healthy && c.enabled).length,
      offline: items.filter((c) => !c.healthy).length,
      disabled: items.filter((c) => !c.enabled).length,
    }),
    [items],
  );

  const visibleItems = useMemo(() => {
    if (filter === "online") return items.filter((c) => c.healthy && c.enabled);
    if (filter === "offline") return items.filter((c) => !c.healthy);
    if (filter === "disabled") return items.filter((c) => !c.enabled);
    return items;
  }, [items, filter]);

  const handleToggle = async (key: string, currentEnabled: boolean, label: string) => {
    setBusyKey(key);
    const nextEnabled = !currentEnabled;
    const res = await toggleFeature(
      key,
      nextEnabled,
      nextEnabled ? "" : `${label} is temporarily disabled by administrator.`,
    );
    setBusyKey(null);
    if (res.ok) {
      toast.success(`${label} ${nextEnabled ? "enabled" : "disabled"}.`);
    } else {
      toast.error(res.message || "Admin role required to toggle platform services.");
    }
  };

  return (
    <SettingSection
      title="Platform Services & Feature Controls"
      description="Live discovery status and instant ON/OFF switches for platform modules. Disabling a module blocks its API routes and grays out its navigation immediately without restarting services."
    >
      <div className="grid gap-4 w-full">
        {/* Compact Filter + Refresh Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex flex-wrap items-center gap-1 p-1"
            style={{
              borderRadius: radius.control,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel-soft)",
            }}
          >
            {(
              [
                { id: "all", label: "All", count: counts.all },
                { id: "online", label: "Active", count: counts.online },
                { id: "offline", label: "Offline", count: counts.offline },
                { id: "disabled", label: "Disabled", count: counts.disabled },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition"
                  style={{
                    background: active ? "var(--dashboard-panel)" : "transparent",
                    color: active ? "var(--dashboard-text)" : "var(--dashboard-muted)",
                    boxShadow: active ? "0 1px 2px rgba(15, 23, 42, 0.08)" : "none",
                  }}
                >
                  <span>{tab.label}</span>
                  <span className="tabular-nums opacity-70">{tab.count}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="inline-flex h-8.5 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition"
            style={{
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-text)",
            }}
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* Clean Structured Service Table/List */}
        {items.length === 0 ? (
          <div
            className="flex items-center justify-center gap-2 py-8 text-xs"
            style={{
              borderRadius: radius.panel,
              border: "1px dashed var(--dashboard-border)",
              color: "var(--dashboard-muted)",
            }}
          >
            <Server size={15} />
            <span>
              {loading
                ? "Checking live service registry..."
                : "Gateway capabilities endpoint is unreachable."}
            </span>
          </div>
        ) : visibleItems.length === 0 ? (
          <div
            className="py-6 text-center text-xs"
            style={{
              borderRadius: radius.panel,
              border: "1px solid var(--dashboard-border)",
              color: "var(--dashboard-muted)",
            }}
          >
            No services match this filter.
          </div>
        ) : (
          <div
            className="divide-y overflow-hidden"
            style={{
              borderRadius: radius.panel,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              borderColor: "var(--dashboard-border)",
            }}
          >
            {visibleItems.map((cap) => {
              const meta = MODULE_ICONS[cap.key] || {
                icon: Server,
                tint: "#64748b",
                bg: "rgba(100, 116, 139, 0.10)",
              };
              const Icon = meta.icon;
              const isBusy = busyKey === cap.key;

              return (
                <div
                  key={cap.key}
                  className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5 transition hover:bg-[var(--dashboard-panel-soft)]/50"
                  style={{ borderColor: "var(--dashboard-border)" }}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3.5">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                      style={{ background: meta.bg, color: meta.tint }}
                    >
                      <Icon size={17} strokeWidth={2} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="text-sm font-semibold"
                          style={{ color: "var(--dashboard-text)" }}
                        >
                          {cap.label}
                        </span>
                        <span
                          className="font-mono text-[11px]"
                          style={{ color: "var(--dashboard-muted)" }}
                        >
                          {cap.serviceId}
                        </span>
                      </div>
                      <p
                        className="mt-0.5 truncate text-xs"
                        style={{ color: "var(--dashboard-muted)" }}
                      >
                        {cap.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {/* Crisp Status Dot + Label */}
                    <div className="flex items-center gap-1.5 text-xs font-medium">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          background: !cap.enabled
                            ? "#f59e0b"
                            : cap.healthy
                              ? "#10b981"
                              : "#ef4444",
                        }}
                      />
                      <span
                        style={{
                          color: !cap.enabled
                            ? "#d97706"
                            : cap.healthy
                              ? "#059669"
                              : "#dc2626",
                        }}
                      >
                        {!cap.enabled
                          ? "Disabled"
                          : cap.healthy
                            ? `Online (${cap.instanceCount})`
                            : "Offline"}
                      </span>
                    </div>

                    {/* Real Accessible Switch */}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={cap.enabled}
                      aria-label={`Toggle ${cap.label}`}
                      disabled={isBusy}
                      onClick={() => void handleToggle(cap.key, cap.enabled, cap.label)}
                      className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 disabled:cursor-wait disabled:opacity-50"
                      style={{
                        background: cap.enabled ? "#10b981" : "var(--dashboard-border)",
                      }}
                    >
                      <span
                        className="inline-block h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform duration-200"
                        style={{
                          transform: cap.enabled ? "translateX(22px)" : "translateX(3px)",
                        }}
                      />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </SettingSection>
  );
}
