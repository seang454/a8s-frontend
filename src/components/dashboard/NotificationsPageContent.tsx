"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import {
  NotificationActivityFeed,
  NotificationPreferencesCard,
  type NotificationFeedEntry,
} from "@/components/dashboard/workspace-pages/NotificationsSections";
import { WorkspacePageHeader } from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";
import { useNotificationCenter } from "@/components/providers/NotificationProvider";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type ToneFilter = "all" | "success" | "info" | "alert";

export function NotificationsPageContent() {
  const { t } = useDashboardI18n();
  const {
    notifications: liveNotifications,
    preferences,
    updatePreference,
  } = useNotificationCenter();

  const [toneFilter, setToneFilter] = useState<ToneFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showPreferences, setShowPreferences] = useState(false);
  const [readIds, setReadIds] = useState<Record<string, boolean>>({});

  const notificationFeed = useMemo<NotificationFeedEntry[]>(() => {
    return liveNotifications;
  }, [liveNotifications]);

  const counts = useMemo(() => {
    let success = 0;
    let info = 0;
    let alert = 0;
    for (const item of notificationFeed) {
      if (item.tone === "success") success++;
      else if (item.tone === "alert") alert++;
      else info++;
    }
    return {
      all: notificationFeed.length,
      success,
      info,
      alert,
    };
  }, [notificationFeed]);

  const unreadCount = useMemo(
    () => notificationFeed.filter((item) => !readIds[item.id]).length,
    [notificationFeed, readIds],
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notificationFeed.filter((item) => {
      if (toneFilter !== "all" && item.tone !== toneFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q) ||
        item.when.toLowerCase().includes(q)
      );
    });
  }, [notificationFeed, toneFilter, searchQuery]);

  const handleMarkAllRead = () => {
    const next: Record<string, boolean> = {};
    for (const item of notificationFeed) {
      next[item.id] = true;
    }
    setReadIds(next);
  };

  const handleMarkOneRead = (id: string) => {
    setReadIds((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <section className="grid w-full grid-cols-1 gap-6">
      <WorkspacePageHeader
        title={t("Activity feed")}
        description={
          unreadCount > 0
            ? t("You have {0} unread notification{1} across system events, builds, and alerts.", [unreadCount, unreadCount === 1 ? "" : "s"])
            : t("Monitor automated system events, build logs, and project health alerts.")
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => setShowPreferences((v) => !v)}
              title={t("Alert preferences")}
              aria-expanded={showPreferences}
              className="a8s-btn-glass h-9 px-4 text-[13px]"
            >
              {t("Preferences")}
            </button>
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
              title={t("Mark all as read")}
              className="a8s-btn-glass h-9 px-4 text-[13px]"
            >
              {t("Mark all read")}
            </button>
          </>
        }
      />

      {/* Collapsible Alert Preferences Glass Card */}
      {showPreferences && (
        <NotificationPreferencesCard
          preferences={preferences}
          onToggle={updatePreference}
        />
      )}

      {/* Filter Tabs + Search Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          label={t("Filter notifications")}
          value={toneFilter}
          onChange={setToneFilter}
          options={[
            { value: "all", label: t("All"), count: counts.all },
            { value: "success", label: t("Success"), count: counts.success },
            { value: "info", label: t("Info"), count: counts.info },
            { value: "alert", label: t("Alerts"), count: counts.alert },
          ]}
        />

        <label className="relative w-full sm:w-72">
          <span className="sr-only">{t("Search notifications...")}</span>
          <Search
            size={14}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t("Search notifications...")}
            className="a8s-form-input pl-9"
          />
        </label>
      </div>

      {/* Date-Grouped Notification Cards */}
      <NotificationActivityFeed
        entries={filteredEntries}
        readIds={readIds}
        onMarkRead={handleMarkOneRead}
      />
    </section>
  );
}
