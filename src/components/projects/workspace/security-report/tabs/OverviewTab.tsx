"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  Layers,
  Lock,
  PieChart as PieChartIcon,
  Search,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Wrench,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { NumberTicker } from "@/components/ui/number-ticker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SecurityGradeBadge } from "../SecurityBadges";
import type { SecurityOverviewResponse, SecurityPostureResponse } from "../types";
import { ActivePill } from "@/components/ui/active-pill";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

const MONTHLY_CHART_CONFIG = {
  critical: { label: "Critical", color: "#e11d48" },
  high: { label: "High", color: "#f97316" },
  medium: { label: "Medium", color: "#f59e0b" },
  low: { label: "Low", color: "#38bdf8" },
} satisfies ChartConfig;

const SEVERITY_PIE_CONFIG = {
  value: { label: "Findings" },
  Critical: { label: "Critical", color: "#e11d48" },
  High: { label: "High", color: "#f97316" },
  Medium: { label: "Medium", color: "#f59e0b" },
  Low: { label: "Low", color: "#38bdf8" },
} satisfies ChartConfig;

export function OverviewTab({
  overview,
  posture,
  availableClusters,
  selectedClusterId,
  onSelectClusterId,
  hasNoOwnCluster,
  requestingAddon,
  onRequestAddon,
  onSelectSeverity,
  onSelectService,
  onSelectSlaBreached,
}: {
  overview: SecurityOverviewResponse;
  posture?: SecurityPostureResponse | null;
  availableClusters?: Array<{ id: string; name: string; clusterType: string }>;
  selectedClusterId?: string;
  onSelectClusterId?: (clusterId: string) => void;
  /** Security can only be requested for a cluster of one's own. */
  hasNoOwnCluster?: boolean;
  requestingAddon?: boolean;
  onRequestAddon?: () => void;
  onSelectSeverity: (severity: string) => void;
  onSelectService: (serviceName: string) => void;
  onSelectSlaBreached: () => void;
}) {
  const { t } = useDashboardI18n();
  const [serviceSearch, setServiceSearch] = useState("");
  const [serviceGradeFilter, setServiceGradeFilter] = useState<string>("ALL");
  const [serviceRiskFilter, setServiceRiskFilter] = useState<"all" | "critical" | "sla">("all");

  const s = overview.summary;

  const filteredServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    return overview.services.filter((svc) => {
      if (serviceGradeFilter !== "ALL" && svc.grade !== serviceGradeFilter) return false;
      if (serviceRiskFilter === "critical" && svc.critical === 0 && svc.high === 0) return false;
      if (serviceRiskFilter === "sla" && svc.slaBreached === 0) return false;
      if (!q) return true;
      return svc.serviceName.toLowerCase().includes(q);
    });
  }, [overview.services, serviceSearch, serviceGradeFilter, serviceRiskFilter]);

  const pieData = [
    { name: "Critical", value: s.critical, fill: "#e11d48" },
    { name: "High", value: s.high, fill: "#f97316" },
    { name: "Medium", value: s.medium, fill: "#f59e0b" },
    { name: "Low", value: s.low, fill: "#38bdf8" },
  ].filter((d) => d.value > 0);

  const barData = overview.monthlyTrend.map((pt) => ({
    month: pt.month,
    critical: pt.critical,
    high: pt.high,
    medium: pt.medium,
    low: pt.low,
  }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: "easeOut" }}
      className="grid gap-4"
    >
      {/* Top Executive Posture Strip */}
      <div className="a8s-stagger grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
        {/* Security Grade Card */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.02 }}
          className="flex items-center justify-between rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4"
        >
          <div className="grid gap-1">
            <span className="text-xs font-medium text-(--dashboard-muted)">
              {t("Security Grade")}
            </span>
            <div className="text-lg font-semibold text-(--dashboard-text)">
              {s.active === 0 ? (
                t("Clean")
              ) : (
                <>
                  <NumberTicker value={s.active} />{" "}{t("Active")}
                </>
              )}
            </div>
            <span className="text-[11px] text-(--dashboard-muted)">
              {overview.activeEngagements}{" "}{t("monitored service")}{overview.activeEngagements === 1 ? "" : t("s")}
            </span>
          </div>
          <SecurityGradeBadge grade={overview.grade} size="lg" />
        </motion.div>

        {/* Critical KPI */}
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.05 }}
          whileHover={{ y: -2 }}
          onClick={() => onSelectSeverity("Critical")}
          className="group flex flex-col justify-between rounded-2xl border border-rose-500/25 bg-(--dashboard-panel) p-4 text-left transition hover:border-rose-500/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-(--dashboard-muted)">{t("Critical")}</span>
            <AlertOctagon className="h-4 w-4 text-rose-700 dark:text-rose-300" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <NumberTicker
              value={s.critical}
              className="text-2xl font-semibold text-rose-700 dark:text-rose-300"
            />
            <span className="inline-flex items-center gap-0.5 text-[11px] text-(--dashboard-muted) group-hover:text-rose-600">
              {t("Inspect")}{" "}<ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </motion.button>

        {/* High KPI */}
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.08 }}
          whileHover={{ y: -2 }}
          onClick={() => onSelectSeverity("High")}
          className="group flex flex-col justify-between rounded-2xl border border-amber-500/25 bg-(--dashboard-panel) p-4 text-left transition hover:border-amber-500/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-(--dashboard-muted)">{t("High")}</span>
            <AlertTriangle className="h-4 w-4 text-amber-700 dark:text-amber-300" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <NumberTicker
              value={s.high}
              className="text-2xl font-semibold text-amber-700 dark:text-amber-300"
            />
            <span className="inline-flex items-center gap-0.5 text-[11px] text-(--dashboard-muted) group-hover:text-amber-600">
              {t("Inspect")}{" "}<ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </motion.button>

        {/* Medium / Low KPI */}
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.11 }}
          whileHover={{ y: -2 }}
          onClick={() => onSelectSeverity("Medium")}
          className="group flex flex-col justify-between rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4 text-left transition hover:border-amber-500/45"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-(--dashboard-muted)">{t("Medium / Low")}</span>
            <ShieldAlert className="h-4 w-4 text-amber-700 dark:text-amber-300" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-(--dashboard-text)">
              <NumberTicker value={s.medium} />
              <span className="ml-1.5 text-sm font-medium text-(--dashboard-muted)">
                / <NumberTicker value={s.low} />
              </span>
            </span>
            <span className="inline-flex items-center gap-0.5 text-[11px] text-(--dashboard-muted) group-hover:text-amber-600">
              {t("Inspect")}{" "}<ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </motion.button>

        {/* SLA Breached KPI */}
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.14 }}
          whileHover={{ y: -2 }}
          onClick={onSelectSlaBreached}
          className="group flex flex-col justify-between rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4 text-left transition hover:border-(--dashboard-accent)"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-(--dashboard-muted)">{t("SLA Breached")}</span>
            <Clock className="h-4 w-4 text-(--dashboard-muted)" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <NumberTicker
              value={s.slaBreached}
              className={`text-2xl font-semibold ${
                s.slaBreached > 0
                  ? "text-rose-700 dark:text-rose-300"
                  : "text-emerald-700 dark:text-emerald-300"
              }`}
            />
            <span className="text-[11px] text-(--dashboard-muted)">
              {s.fixAvailable}{" "}{t("with fix")}
            </span>
          </div>
        </motion.button>
      </div>

      {/* 7-Day Velocity + Monthly Trend */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="grid gap-3 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-(--dashboard-accent)" />
              <h3 className="text-sm font-semibold text-(--dashboard-text)">
                {t("Last 7 Days Activity")}
              </h3>
            </div>
            <span className="text-[11px] text-(--dashboard-muted)">{t("Real-time delta")}</span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel-soft) p-3">
              <div className="text-[11px] text-(--dashboard-muted)">{t("Opened")}</div>
              <div className="mt-1 text-xl font-semibold text-rose-700 dark:text-rose-300">
                {overview.last7Days.opened}
              </div>
            </div>
            <div className="rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel-soft) p-3">
              <div className="text-[11px] text-(--dashboard-muted)">{t("Mitigated")}</div>
              <div className="mt-1 text-xl font-semibold text-emerald-700 dark:text-emerald-300">
                {overview.last7Days.closed}
              </div>
            </div>
            <div className="rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel-soft) p-3">
              <div className="text-[11px] text-(--dashboard-muted)">{t("Risk Accepted")}</div>
              <div className="mt-1 text-xl font-semibold text-amber-700 dark:text-amber-300">
                {overview.last7Days.riskAccepted}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 border-t border-(--dashboard-border-soft) pt-3 text-xs">
            <div className="flex items-center justify-between rounded-xl bg-(--dashboard-panel-soft) px-3 py-2">
              <span className="inline-flex items-center gap-1.5 text-(--dashboard-muted)">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />{" "}{t("Total Mitigated")}
              </span>
              <span className="font-semibold text-(--dashboard-text)">{s.mitigated}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-(--dashboard-panel-soft) px-3 py-2">
              <span className="inline-flex items-center gap-1.5 text-(--dashboard-muted)">
                <Wrench className="h-3.5 w-3.5 text-sky-700 dark:text-sky-300" />{" "}{t("Fix Available")}
              </span>
              <span className="font-semibold text-(--dashboard-text)">{s.fixAvailable}</span>
            </div>
          </div>
        </div>

        {/* shadcn Bar Chart — Reported Findings by Month */}
        <div className="grid gap-3 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4 lg:col-span-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-(--dashboard-accent)" />
              <h3 className="text-sm font-semibold text-(--dashboard-text)">
                {t("Reported Findings by Month")}
              </h3>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-(--dashboard-muted)">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-rose-500" />{" "}{t("Crit")}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-amber-500" />{" "}{t("High")}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-amber-400" />{" "}{t("Med")}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-sky-400" />{" "}{t("Low")}
              </span>
            </div>
          </div>

          {barData.length === 0 ? (
            <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-(--dashboard-border) text-xs text-(--dashboard-muted)">
              {t("Monthly trend will populate after security scans are ingested.")}
            </div>
          ) : (
            <ChartContainer config={MONTHLY_CHART_CONFIG} className="h-44 w-full aspect-auto">
              <BarChart data={barData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.25} />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  fontSize={11}
                />
                <YAxis tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} />
                <ChartTooltip content={<ChartTooltipContent indicator="dot" />} />
                <Bar dataKey="critical" fill="var(--color-critical)" radius={[6, 6, 0, 0]} maxBarSize={28} />
                <Bar dataKey="high" fill="var(--color-high)" radius={[6, 6, 0, 0]} maxBarSize={28} />
                <Bar dataKey="medium" fill="var(--color-medium)" radius={[6, 6, 0, 0]} maxBarSize={28} />
                <Bar dataKey="low" fill="var(--color-low)" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ChartContainer>
          )}
        </div>

        {/* shadcn Donut / Pie Chart — Severity Distribution */}
        <div className="grid gap-3 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4 lg:col-span-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PieChartIcon className="h-4 w-4 text-(--dashboard-accent)" />
              <h3 className="text-sm font-semibold text-(--dashboard-text)">
                {t("Severity Split")}
              </h3>
            </div>
            <span className="text-[11px] text-(--dashboard-muted)">{s.active}{" "}{t("active")}</span>
          </div>

          {pieData.length === 0 ? (
            <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-(--dashboard-border) text-xs text-(--dashboard-muted)">
              {t("No active findings")}
            </div>
          ) : (
            <ChartContainer config={SEVERITY_PIE_CONFIG} className="mx-auto h-44 w-full aspect-auto">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={44}
                  outerRadius={72}
                  paddingAngle={3}
                  strokeWidth={2}
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
          )}
        </div>
      </div>

      {/* Per-Service Risk Breakdown */}
      <div className="a8s-glass-card rounded-2xl p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-(--dashboard-accent)" />
            <h3 className="text-sm font-semibold text-(--dashboard-text)">
              {t("Service Security Breakdown")}
            </h3>
            <span className="a8s-glass-tray rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold text-muted">
              {filteredServices.length}
            </span>
          </div>
          {overview.services.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[200px] flex-1 sm:flex-initial">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={serviceSearch}
                  onChange={(e) => setServiceSearch(e.target.value)}
                  placeholder={t("Search service...")}
                  className="h-9 w-full rounded-full border border-[var(--form-input-border)] bg-[var(--form-input-bg)] pl-9 pr-8 text-xs text-content placeholder:text-muted outline-none transition focus:border-[var(--form-input-focus-border)]"
                />
                {serviceSearch && (
                  <button
                    type="button"
                    onClick={() => setServiceSearch("")}
                    aria-label={t("Clear service search")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-content cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <Select value={serviceGradeFilter} onValueChange={setServiceGradeFilter}>
                <SelectTrigger size="sm" aria-label={t("Filter services by grade")} className="min-w-[120px]">
                  <SelectValue placeholder={t("All Grades")} />
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectItem value="ALL">{t("All Grades")}</SelectItem>
                  {(["A", "B", "C", "D", "F"] as const).map((g) => (
                    <SelectItem key={g} value={g}>
                      {t("Grade")}{" "}{g}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="a8s-glass-tray inline-flex items-center gap-1 rounded-full p-1">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "critical", label: "Crit / High" },
                    { id: "sla", label: "SLA Breached" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setServiceRiskFilter(opt.id)}
                    className={`relative isolate rounded-full px-2.5 py-1 text-xs font-semibold transition-[color,scale] duration-200 active:scale-[0.98] cursor-pointer ${
                      serviceRiskFilter === opt.id ? "text-white" : "text-muted hover:text-content"
                    }`}
                  >
                    {serviceRiskFilter === opt.id ? <ActivePill layoutId="overview-tab-1" /> : null}
                    {t(opt.label)}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <span className="text-xs text-(--dashboard-muted)">
              {t("Click any service to filter its findings")}
            </span>
          )}
        </div>

        {overview.services.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-(--dashboard-border) py-8 text-center">
            <ShieldCheck className="h-7 w-7 text-emerald-700 dark:text-emerald-300" />
            <p className="text-sm font-medium text-(--dashboard-text)">
              {t("No active service vulnerabilities recorded")}
            </p>
            <p className="text-xs text-(--dashboard-muted)">
              {t("Container & dependency scan results appear here automatically after each deployment.")}
            </p>
          </div>
        ) : (
          <div className="a8s-glass-table-wrap">
            <table className="a8s-table">
              <thead>
                <tr>
                  <th>Service</th>
                  <th>{t("Grade")}</th>
                  <th className="!text-rose-700 dark:!text-rose-700 dark:text-rose-300">{t("Critical")}</th>
                  <th className="!text-amber-700 dark:!text-amber-700 dark:text-amber-300">{t("High")}</th>
                  <th className="!text-amber-700 dark:!text-amber-700 dark:text-amber-300">{t("Medium")}</th>
                  <th className="!text-sky-700 dark:!text-sky-700 dark:text-sky-300">{t("Low")}</th>
                  <th>{t("Mitigated")}</th>
                  <th>{t("SLA Breached")}</th>
                  <th className="!text-right">{t("Action")}</th>
                </tr>
              </thead>
              <tbody>
                {filteredServices.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-xs text-muted">
                      {t("No services match your search or filter.")}
                    </td>
                  </tr>
                ) : (
                  filteredServices.map((svc) => (
                  <tr
                    key={svc.serviceName}
                    onClick={() => onSelectService(svc.serviceName)}
                    className="cursor-pointer"
                  >
                    <td className="font-semibold text-(--dashboard-text)">
                      <div className="flex items-center gap-2">
                        <span>{svc.serviceName}</span>
                        {posture?.signedImages?.services?.[svc.serviceName]?.signed && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                            <BadgeCheck className="h-3 w-3" />
                            {t("Signed")}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <SecurityGradeBadge grade={svc.grade} size="sm" />
                    </td>
                    <td className="font-mono tabular-nums font-semibold text-rose-700 dark:text-rose-300">
                      {svc.critical}
                    </td>
                    <td className="font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-300">
                      {svc.high}
                    </td>
                    <td className="font-mono tabular-nums">{svc.medium}</td>
                    <td className="font-mono tabular-nums">{svc.low}</td>
                    <td className="font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                      {svc.mitigated}
                    </td>
                    <td className="font-mono tabular-nums">
                      {svc.slaBreached > 0 ? (
                        <span className="font-semibold text-rose-700 dark:text-rose-300">
                          {svc.slaBreached}
                        </span>
                      ) : (
                        <span className="text-(--dashboard-muted)">0</span>
                      )}
                    </td>
                    <td className="text-right">
                      <span className="inline-flex items-center gap-1 font-medium text-(--dashboard-accent)">
                        {t("View")}{" "}<ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </td>
                  </tr>
                ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Supply-Chain Image Verification & Pod Policy Compliance */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="grid gap-3 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BadgeCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-300" />
              <h3 className="text-sm font-semibold text-(--dashboard-text)">
                {t("Container Image Signatures")}
              </h3>
            </div>
            <span className="rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-2.5 py-0.5 text-[11px] font-medium text-(--dashboard-muted)">
              {posture?.signedImages?.configured
                ? `${posture.signedImages.signedCount} / ${posture.signedImages.totalServices} verified`
                : t("Ready")}
            </span>
          </div>
          {posture?.signedImages?.configured && posture.signedImages.totalServices > 0 ? (
            <div className="flex flex-wrap gap-2">
              {Object.values(posture.signedImages.services).map((item) => (
                <span
                  key={item.serviceName}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                    item.signed
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "border-(--dashboard-border) bg-(--dashboard-panel-soft) text-(--dashboard-muted)"
                  }`}
                >
                  {item.signed ? (
                    <BadgeCheck className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 opacity-60" />
                  )}
                  <span>{item.serviceName}</span>
                  <span className="text-[11px] opacity-75">
                    {item.signed ? t("Signed") : t("Unsigned")}
                  </span>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-(--dashboard-muted)">
              {t("Cryptographic image signature status appears automatically once builds are signed and registry verification is enabled.")}
            </p>
          )}
        </div>

        <div className="grid gap-3 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-(--dashboard-accent)" />
              <h3 className="text-sm font-semibold text-(--dashboard-text)">
                {t("Workspace Pod Policy Compliance")}
              </h3>
            </div>
            <span className="rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-2.5 py-0.5 text-[11px] font-medium text-(--dashboard-muted)">
              {posture?.addonState?.clientVisible
                ? t("Mode: {0}", [posture.policyCompliance?.enforcementMode || "Audit"])
                : posture?.addonState?.status === "REQUESTED"
                  ? t("Requested")
                  : posture?.addonState?.status === "DECLINED"
                    ? t("Declined")
                    : posture?.addonState?.status === "INSTALLING" ||
                        posture?.addonState?.status === "INSTALLED_HIDDEN"
                      ? t("Pending Activation")
                      : t("Not Active")}
            </span>
          </div>
          {/* Always there, because every cluster has its own state */}
          {availableClusters && availableClusters.length > 0 && onSelectClusterId ? (
            <Select value={selectedClusterId || availableClusters[0].id} onValueChange={onSelectClusterId}>
              <SelectTrigger size="sm" className="justify-self-start" aria-label={t("Select cluster")}>
                <SelectValue placeholder={t("Select cluster")} />
              </SelectTrigger>
              <SelectContent>
                {availableClusters.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name} ({c.clusterType})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
          {posture?.addonState?.clientVisible && posture?.policyCompliance?.configured ? (
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel-soft) p-2.5">
                <div className="text-[11px] text-(--dashboard-muted)">{t("Passed")}</div>
                <div className="mt-0.5 text-lg font-semibold text-emerald-700 dark:text-emerald-300">
                  {posture.policyCompliance.passCount}
                </div>
              </div>
              <div className="rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel-soft) p-2.5">
                <div className="text-[11px] text-(--dashboard-muted)">{t("Advisories")}</div>
                <div className="mt-0.5 text-lg font-semibold text-amber-700 dark:text-amber-300">
                  {posture.policyCompliance.warnCount}
                </div>
              </div>
              <div className="rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel-soft) p-2.5">
                <div className="text-[11px] text-(--dashboard-muted)">{t("Violations")}</div>
                <div className="mt-0.5 text-lg font-semibold text-rose-700 dark:text-rose-300">
                  {posture.policyCompliance.failCount}
                </div>
              </div>
            </div>
          ) : posture?.addonState?.status === "REQUESTED" ? (
            <div className="flex items-center gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-700 dark:text-amber-300">
              <Clock className="h-4 w-4 shrink-0" />
              <span>
                {t("Cluster security monitoring request submitted — awaiting platform admin dispatch.")}
              </span>
            </div>
          ) : posture?.addonState?.status === "INSTALLING" ||
            posture?.addonState?.status === "INSTALLED_HIDDEN" ? (
            <div className="flex items-center gap-2 rounded-xl border border-slate-500/25 bg-slate-500/10 px-3 py-2.5 text-xs text-slate-600 dark:text-slate-300">
              <Lock className="h-4 w-4 shrink-0" />
              <span>
                {t("Security monitoring is being prepared on your cluster — results will unlock once an admin activates access.")}
              </span>
            </div>
          ) : (
            <div className="grid gap-3">
              {posture?.addonState?.status === "DECLINED" && posture.addonState.declinedReason && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="grid gap-0.5">
                    <span className="font-semibold">
                      {t("Previous request was declined")}{posture.addonState.declinedBy ? ` by ${posture.addonState.declinedBy}` : ""}
                    </span>
                    <span>{t("Reason:")}{" "}{t(posture.addonState.declinedReason)}</span>
                    {posture.addonState.requestAgainAt ? (
                      <span>
                        {t("You can ask again after {0}.", [
                          new Date(posture.addonState.requestAgainAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }),
                        ])}
                      </span>
                    ) : null}
                  </div>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="max-w-md text-xs text-(--dashboard-muted)">
                  {hasNoOwnCluster
                    ? t("Security monitoring can be requested for your own clusters. On shared clusters, A8S decides about it.")
                    : t("Request cluster-level pod policy & runtime security monitoring for this workspace. An admin will dispatch installation and activate visibility.")}
                </p>
                {onRequestAddon && !hasNoOwnCluster && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={requestingAddon || Boolean(posture?.addonState?.requestAgainAt)}
                      onClick={onRequestAddon}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-(--dashboard-accent) px-3 py-1.5 text-xs font-medium text-white transition hover:opacity-95 disabled:opacity-50"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {requestingAddon
                        ? t("Requesting...")
                        : posture?.addonState?.status === "DECLINED"
                          ? t("Request Again")
                          : t("Request Cluster Security")}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
