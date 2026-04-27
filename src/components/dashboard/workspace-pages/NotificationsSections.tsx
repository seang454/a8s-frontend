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

export function NotificationPreferencesCard({
  preferences,
  onToggle,
}: {
  preferences: NotificationPreferenceState;
  onToggle: (key: keyof NotificationPreferenceState, value: boolean) => void;
}) {
  return (
    <WorkspaceSurface className="grid gap-4 self-start" padding="16px">
      <div className="grid gap-1">
        <span
          className="type-body-strong"
          style={{ color: "var(--dashboard-text)", fontSize: 18 }}
        >
          Alert preferences
        </span>
        <span
          className="type-body-sm"
          style={{ color: "var(--dashboard-muted)" }}
        >
          Saved locally in this browser for now.
        </span>
      </div>

      {preferenceItems.map((item) => {
        const checked = preferences[item.key];

        return (
          <label
            key={item.key}
            className="flex items-start justify-between gap-4 cursor-pointer"
            style={{
              padding: "14px 14px 12px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
            }}
          >
            <div className="grid gap-1">
              <span
                className="type-body-strong"
                style={{ color: "var(--dashboard-text)", fontSize: 15 }}
              >
                {item.title}
              </span>
              <span
                className="type-body-sm"
                style={{ color: "var(--dashboard-muted-strong)" }}
              >
                {item.description}
              </span>
            </div>
            <input
              type="checkbox"
              checked={checked}
              onChange={(event) => onToggle(item.key, event.target.checked)}
              style={{ marginTop: 4 }}
            />
          </label>
        );
      })}
    </WorkspaceSurface>
  );
}

export function NotificationActivityFeed({
  entries,
}: {
  entries: NotificationFeedEntry[];
}) {
  return (
    <WorkspaceSurface className="grid gap-4" padding="16px">
      <div className="flex items-center gap-3">
        <span
          className="inline-flex items-center justify-center"
          style={{
            width: 36,
            height: 36,
            borderRadius: borderRadius.lg,
            background: "var(--dashboard-accent-soft)",
            color: "var(--dashboard-accent)",
          }}
        >
          <Bell size={16} />
        </span>
        <div className="grid gap-1">
          <span
            className="type-body-strong"
            style={{ color: "var(--dashboard-text)", fontSize: 18 }}
          >
            Recent activity
          </span>
          <span
            className="type-body-sm"
            style={{ color: "var(--dashboard-muted)" }}
          >
            A quick feed of the latest deployment-related events.
          </span>
        </div>
      </div>

      <div className="grid gap-3">
        {entries.map((entry) => {
          const isAlert = entry.tone === "alert";

          return (
            <div
              key={entry.id}
              className="flex items-start gap-3"
              style={{
                padding: "14px 14px 12px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
              }}
            >
              <span
                className="inline-flex items-center justify-center"
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: borderRadius.circle,
                  background: isAlert
                    ? "rgba(220, 75, 36, 0.08)"
                    : "rgba(61, 158, 88, 0.08)",
                  color: isAlert ? "#dc4b24" : "#3d9e58",
                  flexShrink: 0,
                }}
              >
                {isAlert ? <ShieldAlert size={14} /> : <CheckCircle2 size={14} />}
              </span>
              <div className="grid gap-1">
                <span
                  className="type-body-strong"
                  style={{ color: "var(--dashboard-text)", fontSize: 15 }}
                >
                  {entry.title}
                </span>
                <span
                  className="type-body-sm"
                  style={{ color: "var(--dashboard-muted-strong)" }}
                >
                  {entry.body}
                </span>
                <span
                  className="type-caption"
                  style={{ color: "var(--dashboard-muted)" }}
                >
                  {entry.when}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </WorkspaceSurface>
  );
}
