"use client";

import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Info,
  SlidersHorizontal,
} from "lucide-react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export type NotificationPreferenceState = {
  buildFailures: boolean;
  rolloutReady: boolean;
  vulnerabilityFindings: boolean;
};

export type NotificationFeedEntry = {
  id: string;
  title: string;
  body: string;
  tone: "alert" | "success" | "info";
  when: string;
};

const preferenceItems: Array<{
  key: keyof NotificationPreferenceState;
  title: string;
  description: string;
}> = [
  {
    key: "buildFailures",
    title: "Build failures",
    description: "Raise attention when a deployment run fails.",
  },
  {
    key: "rolloutReady",
    title: "Deployment ready",
    description: "Notify when a production or preview rollout becomes ready.",
  },
  {
    key: "vulnerabilityFindings",
    title: "Scanner findings",
    description: "Surface image scanner results that contain high-risk issues.",
  },
];

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
      style={{
        background: checked ? "var(--primary)" : "var(--glass-tray-bg)",
        border: "1px solid var(--glass-tray-border)",
      }}
    >
      <span
        className="pointer-events-none block h-3.5 w-3.5 rounded-full bg-white ring-0 transition-transform"
        style={{
          transform: checked ? "translateX(18px)" : "translateX(2px)",
        }}
      />
    </button>
  );
}

export function NotificationPreferencesCard({
  preferences,
  onToggle,
}: {
  preferences: NotificationPreferenceState;
  onToggle: (key: keyof NotificationPreferenceState, value: boolean) => void;
}) {
  const { t } = useDashboardI18n();
  return (
    <div className="a8s-glass-card rounded-2xl p-5 sm:p-6 grid gap-4">
      <div className="flex items-center gap-2.5">
        <span className="a8s-glass-elevated w-8 h-8 rounded-xl inline-flex items-center justify-center text-primary">
          <SlidersHorizontal className="w-4 h-4" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-content m-0">
            {t("Alert Preferences")}
          </h3>
          <p className="text-xs text-muted m-0">
            {t("Choose which platform events trigger notifications.")}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {preferenceItems.map((item) => {
          const checked = preferences[item.key];
          return (
            <div
              key={item.key}
              className="a8s-glass-subcard rounded-xl p-4 flex items-start justify-between gap-4"
            >
              <div className="grid gap-1 min-w-0">
                <span className="text-sm font-semibold text-content">
                  {t(item.title)}
                </span>
                <p className="text-xs text-muted m-0 leading-relaxed">
                  {t(item.description)}
                </p>
              </div>
              <Toggle
                checked={checked}
                onChange={(val) => onToggle(item.key, val)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function getToneMeta(tone: NotificationFeedEntry["tone"]) {
  if (tone === "alert") {
    return {
      label: "Alert",
      badgeClass:
        "bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20",
      iconClass: "text-rose-700 dark:text-rose-300",
      Icon: AlertTriangle,
    };
  }
  if (tone === "success") {
    return {
      label: "Success",
      badgeClass:
        "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20",
      iconClass: "text-emerald-700 dark:text-emerald-300",
      Icon: CheckCircle2,
    };
  }
  return {
    label: "Info",
    badgeClass:
      "bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/20",
    iconClass: "text-sky-700 dark:text-sky-300",
    Icon: Info,
  };
}

export function NotificationActivityFeed({
  entries,
  readIds = {},
  onMarkRead,
}: {
  entries: NotificationFeedEntry[];
  readIds?: Record<string, boolean>;
  onMarkRead?: (id: string) => void;
}) {
  const { t } = useDashboardI18n();
  const grouped = entries.reduce(
    (acc, entry) => {
      const [datePart] = entry.when.split(" · ");
      const date = datePart || "Recent";
      if (!acc[date]) acc[date] = [];
      acc[date].push(entry);
      return acc;
    },
    {} as Record<string, NotificationFeedEntry[]>,
  );

  if (Object.keys(grouped).length === 0) {
    return (
      <div className="a8s-glass-card rounded-2xl py-14 px-6 text-center grid gap-3">
        <div className="flex justify-center text-muted opacity-45">
          <Bell size={32} />
        </div>
        <div className="grid gap-1">
          <p className="text-sm font-semibold text-content m-0">
            {t("No matching notifications")}
          </p>
          <p className="text-xs text-muted m-0">
            {t("Platform events, build updates, and alerts will appear here in real time.")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {Object.entries(grouped).map(([date, items]) => (
        <div
          key={date}
          className="a8s-glass-card rounded-2xl p-5 sm:p-6 grid gap-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-content m-0">
              {date}
            </h2>
            <span className="text-xs font-mono text-muted">
              {items.length} {items.length === 1 ? t("event") : t("events")}
            </span>
          </div>

          <div className="grid gap-2.5">
            {items.map((entry) => {
              const { label, badgeClass, iconClass, Icon } = getToneMeta(entry.tone);
              const sourceLabel = entry.when.split(" · ")[1] || "SYSTEM";
              const isRead = Boolean(readIds[entry.id]);

              return (
                <div
                  key={entry.id}
                  className="a8s-glass-subcard rounded-xl p-4 flex items-start justify-between gap-4 transition-all hover:border-primary/30"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <span
                      className={`a8s-glass-elevated w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 mt-0.5 ${iconClass}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>

                    <div className="grid gap-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-content">
                          {entry.title}
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${badgeClass}`}
                        >
                          {t(label)}
                        </span>
                      </div>

                      <p
                        className="text-xs text-muted m-0 leading-relaxed"
                        style={{ overflowWrap: "anywhere" }}
                      >
                        {entry.body}
                      </p>

                      {!isRead && onMarkRead && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => onMarkRead(entry.id)}
                            className="a8s-btn-glass inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                          >
                            <Check className="w-3 h-3 text-primary" />
                            {t("Mark read")}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <div className="flex items-center gap-2">
                      {!isRead && (
                        <span
                          title={t("Unread")}
                          className="w-2 h-2 rounded-full bg-primary"
                        />
                      )}
                      <span className="text-[11px] font-mono uppercase text-muted">
                        {t(sourceLabel)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
