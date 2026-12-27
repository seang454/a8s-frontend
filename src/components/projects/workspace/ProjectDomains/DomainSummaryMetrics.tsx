"use client";

import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

function MetricCard({
  label,
  value,
  helper,
}: {
  label: string;
  value: string | number;
  helper?: string;
}) {
  const { t } = useDashboardI18n();
  return (
    <div
      className="grid gap-1"
      style={{
        padding: "14px 16px",
        borderRadius: borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel-soft)",
      }}
    >
      <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>{t(label)}</span>
      <strong style={{ color: "var(--dashboard-text)" }}>{value}</strong>
      {helper ? (
        <span style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)" }}>{t(helper)}</span>
      ) : null}
    </div>
  );
}

export function DomainSummaryMetrics({
  endpointCount,
  namespace,
  mode,
  modeHelper,
}: {
  endpointCount: number;
  namespace: string;
  mode: string;
  modeHelper: string;
}) {
  const { t } = useDashboardI18n();
  return (
    <div
      className="grid gap-3"
      style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))" }}
    >
      <MetricCard label={t("Endpoints")} value={endpointCount} helper={t("Public addresses available right now.")} />
      <MetricCard label="Namespace" value={namespace} helper={t("Current project network space.")} />
      <MetricCard label={t("Mode")} value={mode} helper={modeHelper} />
    </div>
  );
}
