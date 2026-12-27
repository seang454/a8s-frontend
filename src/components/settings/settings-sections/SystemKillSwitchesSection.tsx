"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { RefreshCw, ServerOff } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SettingsRow, SettingsSection } from "@/components/ui/settings-section";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useSystemCapabilities } from "@/hooks/useSystemCapabilities";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";
import { cn } from "@/lib/utils";

type FilterTab = "all" | "online" | "offline" | "disabled";

const subscribeToNothing = () => () => {};

export function SystemKillSwitchesSection() {
  const { t } = useDashboardI18n();
  const {
    capabilities,
    loading: loadingCapabilities,
    refresh,
    toggleFeature,
  } = useSystemCapabilities();
  // The sidebar may have filled the shared cache before this section hydrates.
  // Show the server's skeleton for that first render so the markup matches.
  const hydrated = useSyncExternalStore(subscribeToNothing, () => true, () => false);
  const loading = loadingCapabilities || !hydrated;
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterTab>("all");

  const items = useMemo(
    () => (hydrated ? Object.values(capabilities) : []),
    [capabilities, hydrated],
  );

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
      toast.error(res.message || translateNow("Admin role required to toggle platform services."));
    }
  };

  return (
    <SettingsSection
      title={t("Platform services")}
      description={t("Turning a module off blocks its API routes and dims its navigation right away. No restart needed.")}
      actions={
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading}
          className="a8s-btn-glass h-9 px-4 text-[13px]"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          {t("Refresh")}
        </button>
      }
    >
      {items.length === 0 ? (
        loading ? (
          <div role="status" aria-label={t("Checking live service registry...")} className="grid grid-cols-1 gap-5">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex items-center justify-between gap-6">
                <div className="grid flex-1 gap-2">
                  <Skeleton className="h-3.5 w-36" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
                <Skeleton className="h-6 w-10 rounded-full" />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            compact
            tone="danger"
            icon={ServerOff}
            title={t("Service status is unavailable")}
            description={t("Gateway capabilities endpoint is unreachable.")}
          />
        )
      ) : (
        <>
          <SegmentedControl
            label={t("Filter services")}
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: t("All"), count: counts.all },
              { value: "online", label: t("Active"), count: counts.online },
              { value: "offline", label: t("Offline"), count: counts.offline },
              { value: "disabled", label: t("Disabled"), count: counts.disabled },
            ]}
            className="mb-5"
          />
          {visibleItems.length === 0 ? (
            <EmptyState compact title={t("No services match this filter.")} />
          ) : (
            visibleItems.map((cap) => (
              <SettingsRow
                key={cap.key}
                title={t(cap.label)}
                description={t(cap.description)}
                control={
                  <div className="flex items-center gap-4">
                    <span
                      className={cn(
                        "hidden items-center gap-1.5 text-[13px] font-medium tabular-nums sm:inline-flex",
                        !cap.enabled
                          ? "text-muted"
                          : cap.healthy
                            ? "text-emerald-700 dark:text-emerald-300"
                            : "text-rose-700 dark:text-rose-300",
                      )}
                      title={cap.serviceId}
                    >
                      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                      {!cap.enabled
                        ? t("Disabled")
                        : cap.healthy
                          ? t("Online ({0})", [cap.instanceCount])
                          : t("Offline")}
                    </span>
                    <Switch
                      aria-label={t("Toggle {0}", [cap.label])}
                      checked={cap.enabled}
                      disabled={busyKey === cap.key}
                      onCheckedChange={() => void handleToggle(cap.key, cap.enabled, cap.label)}
                    />
                  </div>
                }
              />
            ))
          )}
        </>
      )}
    </SettingsSection>
  );
}
