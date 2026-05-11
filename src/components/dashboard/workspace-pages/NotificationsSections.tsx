"use client";

import { Bell, CheckCircle2, ShieldAlert } from "lucide-react";
import { borderRadius } from "@/styles/border";
import { WorkspaceSurface } from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";

export type NotificationPreferenceState = {
  buildFailures: boolean;
  rolloutReady: boolean;
  vulnerabilityFindings: boolean;
  weeklyDigest: boolean;
};

export type NotificationFeedEntry = {
  id: string;
  title: string;
  body: string;
  tone: "alert" | "success";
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
  {
    key: "weeklyDigest",
    title: "Weekly digest",
    description: "Bundle platform activity into a slower summary cadence.",
  },
];

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
      style={{
        background: checked ? "var(--dashboard-accent)" : "rgba(255, 255, 255, 0.1)",
        border: "1px solid var(--dashboard-border-soft)",
      }}
    >
      <span
        className="pointer-events-none block h-3.5 w-3.5 rounded-full bg-white shadow-lg ring-0 transition-transform"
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
  return (
    <div className="grid gap-8">
      <div className="grid gap-1">
        <h3
          className="type-body-strong m-0 uppercase tracking-widest"
          style={{ color: "var(--dashboard-text)", fontSize: 11, opacity: 0.5 }}
        >
          Alert preferences
        </h3>
      </div>

      <div className="grid gap-6">
        {preferenceItems.map((item) => {
          const checked = preferences[item.key];

          return (
            <div
              key={item.key}
              className="flex items-center justify-between gap-6"
            >
              <div className="grid gap-0.5">
                <span
                  className="type-body-strong"
                  style={{ color: "var(--dashboard-text)", fontSize: 13 }}
                >
                  {item.title}
                </span>
                <p
                  className="type-body-sm m-0"
                  style={{ color: "var(--dashboard-muted)", fontSize: 12, opacity: 0.7 }}
                >
                  {item.description}
                </p>
              </div>
              <Toggle checked={checked} onChange={(val) => onToggle(item.key, val)} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function NotificationActivityFeed({
  entries,
}: {
  entries: NotificationFeedEntry[];
}) {
  // Group by date
  const grouped = entries.reduce((acc, entry) => {
    const date = entry.when.split(' · ')[0];
    if (!acc[date]) acc[date] = [];
    acc[date].push(entry);
    return acc;
  }, {} as Record<string, NotificationFeedEntry[]>);

  return (
    <div className="grid gap-10">
      {Object.keys(grouped).length === 0 ? (
        <div 
          className="grid gap-3 py-12 text-center"
          style={{ 
            border: "1px dashed var(--dashboard-border)",
            borderRadius: borderRadius.xl,
            background: "rgba(255, 255, 255, 0.02)"
          }}
        >
          <div className="flex justify-center text-(--dashboard-muted) opacity-40">
            <Bell size={32} />
          </div>
          <div className="grid gap-1">
            <p className="type-body-strong m-0" style={{ color: "var(--dashboard-text)", fontSize: 14 }}>
              No recent activity
            </p>
            <p className="type-body-sm m-0" style={{ color: "var(--dashboard-muted)", fontSize: 12 }}>
              Your platform events and alerts will appear here in real-time.
            </p>
          </div>
        </div>
      ) : (
        Object.entries(grouped).map(([date, items]) => (
          <div key={date} className="grid gap-6">
            <div className="flex items-center gap-4">
              <span
                className="type-caption uppercase tracking-[0.2em] font-black"
                style={{ color: "var(--dashboard-text)", fontSize: 10, opacity: 0.4 }}
              >
                {date}
              </span>
              <div className="h-px flex-1 bg-(--dashboard-border) opacity-20" />
            </div>

            <div className="grid gap-8">
              {items.map((entry) => {
                const isAlert = entry.tone === "alert";
                const [_, type] = entry.when.split(' · ');

                return (
                  <div key={entry.id} className="grid gap-1.5 relative pl-4">
                    <div 
                      className="absolute left-0 top-1.5 w-1 h-1 rounded-full"
                      style={{ background: isAlert ? "#ef4444" : "var(--dashboard-accent)" }}
                    />
                    <div className="flex items-baseline justify-between gap-4">
                      <span
                        className="type-body-strong"
                        style={{ color: "var(--dashboard-text)", fontSize: 14 }}
                      >
                        {entry.title}
                      </span>
                      <span
                        className="type-caption uppercase tracking-wider font-bold"
                        style={{ color: "var(--dashboard-muted)", fontSize: 9, opacity: 0.6 }}
                      >
                        {type}
                      </span>
                    </div>
                    <p
                      className="type-body-sm m-0"
                      style={{ color: "var(--dashboard-muted)", fontSize: 13, lineHeight: 1.5, opacity: 0.8 }}
                    >
                      {entry.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
