"use client";

import { ViewportPortal } from "@/components/ui/viewport-portal";

import { useState } from "react";
import { AlertTriangle, Check, Minus, ArrowLeft, CheckCircle2, Search, XCircle, X } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import useSWR from "swr";
import { fetchWorkspaceProfile } from "@/lib/workspace-namespace-client";
import { QRCode } from "react-qrcode-logo";
import { EducationRequestModal } from "./EducationRequestModal";
import { PremiumCustomModal } from "./PremiumCustomModal";
import { useWorkspaceEntitlements } from "@/hooks/use-workspace-entitlements";
import type {
  PlanTier,
  PlatformFeature,
  WorkspaceEntitlements,
} from "@/lib/workspace-entitlements-client";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { LanguageToggle } from "@/components/dashboard/LanguageToggle";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";
import { cn } from "@/lib/utils";

const planRank: Record<PlanTier, number> = {
  FREE: 0,
  EDUCATION: 1,
  PLUS: 2,
  PRO: 3,
  PREMIUM: 4,
};

// Module-level helper — keeps Date.now() outside the component render scope
function isSubscriptionActive(currentPlan: string, currentPeriodEnd: string | null | undefined): boolean {
  if (currentPlan === "FREE" || !currentPeriodEnd) return false;
  return new Date(currentPeriodEnd).getTime() > Date.now();
}

const allFeatures: PlatformFeature[] = [
  "MONOLITHIC_DEPLOYMENT",
  "SINGLE_DATABASE_BASIC",
  "AUTOMATED_BACKUP",
  "DATABASE_CLUSTER",
  "MICROSERVICE_ROUTING",
  "ADVANCED_ANALYTICS",
  "MULTI_DOMAIN_ROUTING",
  "AUTOMATED_ALERTING",
  "CUSTOM_STORAGE",
  "PRIORITY_SUPPORT",
  "DEDICATED_ACCOUNT_MANAGER",
];

const proStorageGi = 50;
const fallbackPremiumIncludedStorageGi = 100;

type PlanPaymentStep = "confirm" | "processing" | "qr";

function normalizePlanName(planName: string | null | undefined): PlanTier | null {
  const normalized = planName?.trim().toUpperCase();
  if (
    normalized === "FREE" ||
    normalized === "EDUCATION" ||
    normalized === "PLUS" ||
    normalized === "PRO" ||
    normalized === "PREMIUM"
  ) {
    return normalized;
  }
  return null;
}

function featuresForPlan(planTier: PlanTier): Record<PlatformFeature, boolean> {
  const features = Object.fromEntries(
    allFeatures.map((feature) => [feature, false]),
  ) as Record<PlatformFeature, boolean>;

  features.MONOLITHIC_DEPLOYMENT = true;
  features.SINGLE_DATABASE_BASIC = planRank[planTier] >= planRank.EDUCATION;
  features.AUTOMATED_BACKUP = planRank[planTier] >= planRank.EDUCATION;
  features.DATABASE_CLUSTER = planRank[planTier] >= planRank.PREMIUM;
  features.MICROSERVICE_ROUTING = planRank[planTier] >= planRank.PRO;
  features.ADVANCED_ANALYTICS = planRank[planTier] >= planRank.PRO;
  features.MULTI_DOMAIN_ROUTING = planRank[planTier] >= planRank.EDUCATION;
  features.AUTOMATED_ALERTING = true;
  features.CUSTOM_STORAGE = planRank[planTier] >= planRank.PREMIUM;
  features.PRIORITY_SUPPORT = planRank[planTier] >= planRank.PRO;
  features.DEDICATED_ACCOUNT_MANAGER = planRank[planTier] >= planRank.PREMIUM;

  return features;
}

function formatPeriodEnd(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function Included() {
  const { t } = useDashboardI18n();
  return (
    <>
      <Check size={16} aria-hidden="true" className="mx-auto text-emerald-700 dark:text-emerald-300" />
      <span className="sr-only">{t("Included")}</span>
    </>
  );
}

function NotIncluded() {
  const { t } = useDashboardI18n();
  return (
    <>
      <Minus size={14} aria-hidden="true" className="mx-auto text-muted opacity-60" />
      <span className="sr-only">{t("Not included")}</span>
    </>
  );
}

export function UpgradePageContent() {
  const { t } = useDashboardI18n();
  const { data: profile, mutate: mutateProfile } = useSWR("workspaceProfile", fetchWorkspaceProfile);
  const { data: entitlements, refresh: refreshEntitlements } = useWorkspaceEntitlements();
  const { data: pricingData } = useSWR("/api/workspaces/quota-pricing", (url) => fetch(url).then(res => res.json()));
  const [customStorage, setCustomStorage] = useState(fallbackPremiumIncludedStorageGi);
  const [planPaymentStep, setPlanPaymentStep] =
    useState<PlanPaymentStep | null>(null);
  const [isPlanPaymentClosing, setIsPlanPaymentClosing] = useState(false);
  const [isEduModalOpen, setIsEduModalOpen] = useState(false);
  const [isPremiumModalOpen, setIsPremiumModalOpen] = useState(false);
  const [isDowngradeWarningOpen, setIsDowngradeWarningOpen] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isFailModalOpen, setIsFailModalOpen] = useState(false);
  const [qrData, setQrData] = useState<{ qrString: string; md5: string } | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [pendingPlanData, setPendingPlanData] = useState<{name: string, price: string, cpu: string, ram: string, storage: string} | null>(null);
  const [featureSearch, setFeatureSearch] = useState("");
  const [featureCategory, setFeatureCategory] = useState<
    "all" | "quotas" | "deployments" | "ops"
  >("all");

  const currentPlan =
    normalizePlanName(entitlements?.planTier) ??
    normalizePlanName(typeof profile?.planTier === "string" ? profile.planTier : null) ??
    "FREE";
  const currentPeriodEnd = entitlements?.currentPeriodEnd ?? null;
  const currentPeriodEndLabel = formatPeriodEnd(currentPeriodEnd);
  const premiumIncludedStorageGi =
    typeof pricingData?.premiumIncludedStorageGi === "number" &&
    pricingData.premiumIncludedStorageGi > proStorageGi
      ? Math.round(pricingData.premiumIncludedStorageGi)
      : fallbackPremiumIncludedStorageGi;

  const refreshPlanState = async (planName?: string | null) => {
    const normalizedPlan = normalizePlanName(planName);
    if (normalizedPlan) {
      await mutateProfile(
        (current) => current && typeof current === "object"
          ? { ...current, planTier: normalizedPlan }
          : current,
        { revalidate: false }
      );
      await refreshEntitlements(
        (current): WorkspaceEntitlements | undefined => current
          ? {
              ...current,
              planTier: normalizedPlan,
              subscriptionStatus: normalizedPlan === "FREE" ? "FREE" : "ACTIVE",
              currentPeriodEnd: normalizedPlan === "FREE" ? null : current.currentPeriodEnd,
              features: featuresForPlan(normalizedPlan),
            }
          : current,
        { revalidate: false },
      );
    }
    await Promise.all([mutateProfile(), refreshEntitlements()]);
  };

  useSWR(
    qrData?.md5 && planPaymentStep === "qr" ? `/api/workspaces/quota-requests/payment-status?md5=${qrData.md5}` : null,
    (url) => fetch(url).then(res => res.json()),
    {
      refreshInterval: 2000,
      onSuccess: (paymentStatus) => {
        if (paymentStatus?.status === "PAID") {
          setPlanPaymentStep(null);
          setQrData(null);
          setIsSuccessModalOpen(true);
          void refreshPlanState(selectedPlan);
        } else if (
          paymentStatus?.status === "FAILED" ||
          paymentStatus?.status === "REJECTED" ||
          paymentStatus?.status === "CANCELLED"
        ) {
          setPlanPaymentStep(null);
          setQrData(null);
          setIsFailModalOpen(true);
        }
      },
    }
  );

  const handleSelectPlan = (planName: string, cpu: string, ram: string, storage: string) => {
    let priceStr = "0";
    if (planName === "Plus") {
      priceStr = plusMonthlyPrice;
    }
    if (planName === "Pro") {
      priceStr = proMonthlyPrice;
    }
    if (planName === "Premium") {
      priceStr = premiumMonthlyPrice;
    }
    
    const nextPlan = normalizePlanName(planName);
    const hasActivePlanDuration = isSubscriptionActive(currentPlan, currentPeriodEnd);

    setPendingPlanData({ name: planName, price: priceStr, cpu, ram, storage });
    if (
      nextPlan &&
      planRank[nextPlan] < planRank[currentPlan] &&
      hasActivePlanDuration
    ) {
      setIsDowngradeWarningOpen(true);
      return;
    }
    setIsPlanPaymentClosing(false);
    setPlanPaymentStep("confirm");
  };

  const executePlanUpgrade = async () => {
    if (!pendingPlanData) return;
    setPlanPaymentStep("processing");
    setSelectedPlan(pendingPlanData.name);
    
    const formData = new FormData();
    formData.append(
      "request",
      new Blob(
        [
          JSON.stringify({
            requestedCpu: pendingPlanData.cpu,
            requestedMemory: pendingPlanData.ram,
            requestedStorage: pendingPlanData.storage,
            reason: `Upgrade to ${pendingPlanData.name} Plan`,
            isPaid: pendingPlanData.name !== "Free",
            paymentProvider: "BAKONG",
            planName: pendingPlanData.name,
          }),
        ],
        { type: "application/json" }
      )
    );

    try {
      const res = await fetch("/api/workspaces/quota-requests", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("Failed to initialize payment");
      
      const data = await res.json();
      if (data.qrString && data.md5) {
        setQrData(data);
        setPlanPaymentStep("qr");
      } else if (pendingPlanData.name === "Free") {
        setPlanPaymentStep(null);
        setIsSuccessModalOpen(true);
        void refreshPlanState(pendingPlanData.name);
      }
    } catch {
      setPlanPaymentStep("confirm");
      toast.error(translateNow("Error upgrading plan"));
    }
  };

  const closePlanPaymentModal = () => {
    if (isPlanPaymentClosing) return;
    setIsPlanPaymentClosing(true);
    window.setTimeout(() => {
      setPlanPaymentStep(null);
      setQrData(null);
      setIsPlanPaymentClosing(false);
    }, 180);
  };

  const isPricingTestMode =
    Boolean(pricingData?.testMode) && Number(pricingData?.testPrice) > 0;
  const testModePrice = Number(pricingData?.testPrice || 0.01);
  const plusMonthlyPrice = (pricingData?.plusPrice || pricingData?.plusPlan || 21).toString();
  const proMonthlyPrice = (pricingData?.proPrice || pricingData?.proPlan || 29).toString();
  const premiumMonthlyPrice = (
      (pricingData?.premiumBasePrice || pricingData?.premiumBase || 49) +
      Math.max(0, customStorage - premiumIncludedStorageGi) *
        (pricingData?.storagePricePerGi || pricingData?.premiumExtraStoragePerGb || 0.2)
  ).toFixed(0);

  const plans: Array<{
    tier: PlanTier;
    name: string;
    price: string;
    from?: boolean;
    specs: string;
    features: string[];
    onSelect: () => void;
  }> = [
    {
      tier: "FREE",
      name: t("Free"),
      price: "0",
      specs: t("4 CPU, 4 RAM, 15GB Storage"),
      features: [
        t("Monolithic deployments only"),
        t("Up to 3 projects · 1 BYOC cluster"),
        t("1 member (Owner) · Subdomain only"),
        t("24h logs · 1 alert · 10 AI prompts/day"),
      ],
      onSelect: () => handleSelectPlan("Free", "4", "4Gi", "15Gi"),
    },
    {
      tier: "PLUS",
      name: "Plus",
      price: plusMonthlyPrice,
      specs: t("6 CPU, 6 RAM, 30GB Storage"),
      features: [
        t("Monolithic + Single Database"),
        t("Up to 15 projects · 3 BYOC clusters"),
        t("5 team members · 3 custom domains"),
        t("7d backups & logs · Auto-scan · 50 AI/day"),
      ],
      onSelect: () => handleSelectPlan("Plus", "6", "6Gi", "30Gi"),
    },
    {
      tier: "PRO",
      name: "Pro",
      price: proMonthlyPrice,
      specs: `8 CPU, 8 RAM, ${proStorageGi}${t("GB Storage")}`,
      features: [
        t("Monolithic + Database + Microservice"),
        t("Unlimited projects · 10 BYOC clusters"),
        t("20 team members · 10 custom domains"),
        t("30d backups & logs · 25 alerts · 200 AI/day"),
      ],
      onSelect: () => handleSelectPlan("Pro", "8", "8Gi", `${proStorageGi}Gi`),
    },
    {
      tier: "PREMIUM",
      name: "Premium",
      price: premiumMonthlyPrice,
      from: currentPlan !== "PREMIUM",
      specs: `8 CPU, 8 RAM, ${currentPlan === "PREMIUM" ? `${customStorage}GB` : `${premiumIncludedStorageGi}GB+`} ${t("Storage")}`,
      features: [
        t("Monolithic + DB + Microservice + HA DB Cluster"),
        t("Unlimited projects, clusters & team members"),
        t("Unlimited custom domains & alerts"),
        t("90d backups & logs · Unlimited AI Copilot"),
      ],
      onSelect: () => setIsPremiumModalOpen(true),
    },
  ];

  return (
    <div className="mx-auto grid w-full max-w-[1240px] gap-8 px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-[13.5px] font-medium text-muted no-underline transition-colors hover:text-content"
        >
          <ArrowLeft size={16} />
          {t("Back to Dashboard")}
        </Link>
        <LanguageToggle id="upgrade" className="w-[116px]" />
      </div>

      <PageHeader
        title={t("Choose your plan")}
        description={
          currentPeriodEndLabel && currentPlan !== "FREE"
            ? t("You are on {0}, paid until {1}.", [currentPlan, currentPeriodEndLabel])
            : t("Choose your resource level and select a plan")
        }
        actions={
          <button
            type="button"
            onClick={() => setIsEduModalOpen(true)}
            className="a8s-btn-glass h-9 px-4 text-[13px]"
          >
            {t("Apply for the free student plan")}
          </button>
        }
      />

      <div className="a8s-glass-card grid overflow-hidden rounded-2xl sm:grid-cols-2 xl:grid-cols-4">
        {plans.map((plan) => {
          const isCurrent = plan.tier === currentPlan;
          const isUpgrade = planRank[plan.tier] > planRank[currentPlan];
          return (
            <section
              key={plan.tier}
              aria-label={plan.name}
              className={cn(
                "-ml-px -mt-px flex flex-col border-l border-t border-(--app-border) p-6",
                isCurrent && "bg-(--app-surface-strong)",
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="m-0 text-base font-semibold text-content">{plan.name}</h3>
                {isCurrent || plan.tier === "PRO" ? (
                  <span className="text-xs font-medium text-primary">
                    {isCurrent ? t("Current Plan") : t("Popular")}
                  </span>
                ) : null}
              </div>
              <p className="m-0 mt-4 flex items-baseline gap-1.5">
                {plan.from ? <span className="text-[13px] text-muted">{t("from")}</span> : null}
                <span className="text-[32px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-content">
                  ${plan.price}
                </span>
                <span className="text-[13px] text-muted">{t("/mo")}</span>
              </p>
              <p className="m-0 mt-2.5 text-[13px] text-soft">{plan.specs}</p>
              <button
                type="button"
                onClick={plan.onSelect}
                disabled={isCurrent}
                className={cn(
                  "mt-6 h-9 w-full px-4 text-[13px]",
                  isUpgrade ? "a8s-btn-primary" : "a8s-btn-glass",
                )}
              >
                {isCurrent
                  ? t("Current Plan")
                  : isUpgrade
                    ? t("Upgrade to {0}", [plan.name])
                    : t("Switch to {0}", [plan.name])}
              </button>
              <ul className="m-0 mt-6 grid list-none gap-2.5 p-0 text-[13px] leading-relaxed text-soft">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <Check size={15} className="mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-300" />
                    {feature}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      {(() => {
        const comparisonRows: Array<{
          label: string;
          category: "quotas" | "deployments" | "ops";
          cells: React.ReactNode[];
        }> = [
          {
            label: "Managed Cluster Quota",
            category: "quotas",
            cells: [
              <span key="f" className="tabular-nums">4 vCPU / 4 Gi / 15 Gi</span>,
              <span key="e" className="tabular-nums">6 vCPU / 6 Gi / 30 Gi</span>,
              <span key="pl" className="tabular-nums">6 vCPU / 6 Gi / 30 Gi</span>,
              <span key="pr" className="tabular-nums">8 vCPU / 8 Gi / {proStorageGi} Gi</span>,
              <span key="pm" className="tabular-nums">8 vCPU / 8 Gi / {premiumIncludedStorageGi} Gi+</span>,
            ],
          },
          {
            label: "Max BYOC Clusters",
            category: "quotas",
            cells: [
              <span key="f" className="tabular-nums">1</span>,
              <span key="e" className="tabular-nums">2</span>,
              <span key="pl" className="tabular-nums">3</span>,
              <span key="pr" className="tabular-nums">10</span>,
              <span key="pm">{t("Unlimited")}</span>,
            ],
          },
          {
            label: "Max Projects",
            category: "quotas",
            cells: [
              <span key="f" className="tabular-nums">3</span>,
              <span key="e" className="tabular-nums">5</span>,
              <span key="pl" className="tabular-nums">15</span>,
              <span key="pr">{t("Unlimited")}</span>,
              <span key="pm">{t("Unlimited")}</span>,
            ],
          },
          {
            label: "Team Members",
            category: "quotas",
            cells: [
              <span key="f" className="tabular-nums">1</span>,
              <span key="e" className="tabular-nums">3</span>,
              <span key="pl" className="tabular-nums">5</span>,
              <span key="pr" className="tabular-nums">20</span>,
              <span key="pm">{t("Unlimited")}</span>,
            ],
          },
          {
            label: "Monolithic Deployments",
            category: "deployments",
            cells: [
              <Included key="f" />,
              <Included key="e" />,
              <Included key="pl" />,
              <Included key="pr" />,
              <Included key="pm" />,
            ],
          },
          {
            label: "Single Database Deployments",
            category: "deployments",
            cells: [
              <NotIncluded key="f" />,
              <Included key="e" />,
              <Included key="pl" />,
              <Included key="pr" />,
              <Included key="pm" />,
            ],
          },
          {
            label: "Microservice Deployments",
            category: "deployments",
            cells: [
              <NotIncluded key="f" />,
              <NotIncluded key="e" />,
              <NotIncluded key="pl" />,
              <Included key="pr" />,
              <Included key="pm" />,
            ],
          },
          {
            label: "HA Database Clusters",
            category: "deployments",
            cells: [
              <NotIncluded key="f" />,
              <NotIncluded key="e" />,
              <NotIncluded key="pl" />,
              <NotIncluded key="pr" />,
              <Included key="pm" />,
            ],
          },
          {
            label: "Custom Domains",
            category: "ops",
            cells: [
              <span key="f">{t("Subdomain only (0)")}</span>,
              <span key="e" className="tabular-nums">1</span>,
              <span key="pl" className="tabular-nums">3</span>,
              <span key="pr" className="tabular-nums">10</span>,
              <span key="pm">{t("Unlimited")}</span>,
            ],
          },
          {
            label: "Database Backups",
            category: "ops",
            cells: [
              <span key="f">{t("Manual only")}</span>,
              <span key="e">{t("7-day retention")}</span>,
              <span key="pl">{t("7-day retention")}</span>,
              <span key="pr">{t("30-day retention")}</span>,
              <span key="pm">{t("90-day retention + HA")}</span>,
            ],
          },
          {
            label: "Security Scans",
            category: "ops",
            cells: [
              <span key="f">{t("5 scans / mo")}</span>,
              <span key="e">{t("Auto-scan on deploy")}</span>,
              <span key="pl">{t("Auto-scan on deploy")}</span>,
              <span key="pr">{t("Unlimited + CVE")}</span>,
              <span key="pm">{t("Unlimited + CVE")}</span>,
            ],
          },
          {
            label: "Metrics & Alert Rules",
            category: "ops",
            cells: [
              <span key="f">{t("24h logs · 1 alert")}</span>,
              <span key="e">{t("7d logs · 5 alerts")}</span>,
              <span key="pl">{t("7d logs · 5 alerts")}</span>,
              <span key="pr">{t("30d logs · 25 alerts")}</span>,
              <span key="pm">{t("90d logs · Unlimited")}</span>,
            ],
          },
          {
            label: "AI Copilot",
            category: "ops",
            cells: [
              <span key="f">{t("10 / day")}</span>,
              <span key="e">{t("50 / day")}</span>,
              <span key="pl">{t("50 / day")}</span>,
              <span key="pr">{t("200 / day")}</span>,
              <span key="pm">{t("Unlimited")}</span>,
            ],
          },
        ];

        const q = featureSearch.trim().toLowerCase();
        const visibleRows = comparisonRows.filter((row) => {
          if (featureCategory !== "all" && row.category !== featureCategory) return false;
          if (!q) return true;
          return row.label.toLowerCase().includes(q);
        });

        return (
          <div className="a8s-table-card">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--app-border) px-5 py-3.5">
              <SegmentedControl
                label={t("Compare features")}
                value={featureCategory}
                onChange={setFeatureCategory}
                options={[
                  { value: "all", label: t("All Features") },
                  { value: "quotas", label: t("Quotas & Limits") },
                  { value: "deployments", label: t("Deployments") },
                  { value: "ops", label: t("Security & Ops") },
                ]}
              />
              <label className="relative w-full sm:w-64">
                <span className="sr-only">{t("Search plan features...")}</span>
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  type="search"
                  value={featureSearch}
                  onChange={(e) => setFeatureSearch(e.target.value)}
                  placeholder={t("Search plan features...")}
                  className="a8s-form-input pl-9"
                />
              </label>
            </div>
            <div className="relative overflow-x-auto">
              <table className="a8s-table min-w-[760px]">
                <thead>
                  <tr>
                    <th>{t("Compare features")}</th>
                    <th className="!text-center">{t("Free ($0)")}</th>
                    <th className="!text-center">{t("Education ($0)")}</th>
                    <th className="!text-center">Plus (${plusMonthlyPrice})</th>
                    <th className="!text-center">Pro (${proMonthlyPrice})</th>
                    <th className="!text-center">Premium ($49+)</th>
                  </tr>
                </thead>
                <tbody className="text-sm text-(--dashboard-muted)">
                  {visibleRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-muted">
                        {t("No features match your filter.")}
                      </td>
                    </tr>
                  ) : (
                    visibleRows.map((row) => (
                      <tr key={row.label}>
                        <td className="font-medium text-(--dashboard-text)">{t(row.label)}</td>
                        {row.cells.map((cell, idx) => (
                          <td key={idx} className="text-center">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {planPaymentStep && (
        <ViewportPortal>
        <div
          className={`fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 dark:bg-black/55 p-4 ${
            isPlanPaymentClosing
              ? "animate-out fade-out duration-200"
              : "animate-in fade-in duration-200"
          }`}
        >
          <div
            className={`w-full max-w-lg [perspective:1800px] transition-all duration-200 ease-out ${
              isPlanPaymentClosing ? "scale-95 opacity-0" : "scale-100 opacity-100"
            }`}
          >
            <div
              className={`relative will-change-transform transition-transform duration-700 [transform-style:preserve-3d] [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${
                planPaymentStep === "confirm"
                  ? "[transform:rotateY(0deg)_scale(1)]"
                  : "[transform:rotateY(180deg)_scale(1.01)]"
              }`}
            >
              <div
                className={`min-h-[444px] rounded-2xl a8s-glass-panel p-8 [backface-visibility:hidden] [transform:translateZ(1px)] ${
                  planPaymentStep === "confirm" ? "relative" : "absolute inset-0 pointer-events-none"
                }`}
              >
                <button
                  onClick={closePlanPaymentModal}
                  className="a8s-form-close-btn absolute right-5 top-5"
                  aria-label={t("Close payment modal")}
                >
                  <X size={18} />
                </button>

                {pendingPlanData && (
                  <>
                  <div className="mb-6 pr-8">
                    <h2 className="text-xl font-semibold text-(--dashboard-text)">{t("Confirm plan changes")}</h2>
                    <p className="mt-1 text-base text-(--dashboard-muted)">
                      {t("Review the workspace resources before payment.")}
                    </p>
                  </div>

                  <div className="space-y-6">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-semibold text-(--dashboard-text)">
                          {pendingPlanData.name}{" "}{t("subscription")}
                        </div>
                        <div className="text-base text-(--dashboard-muted)">{t("Billed monthly, starting today")}</div>
                      </div>
                      <div className="font-semibold text-(--dashboard-text)">
                        ${parseFloat(pendingPlanData.price || "0").toFixed(2)}
                      </div>
                    </div>

                    <div className="border-t border-(--dashboard-border-soft) pt-4">
                      <div className="font-medium text-(--dashboard-text) mb-3">{t("Plan specifications")}</div>
                      <ul className="space-y-2 text-base text-(--dashboard-muted)">
                        <li className="flex justify-between">
                          <span>{t("CPU Allocation")}</span>
                          <span className="font-medium text-(--dashboard-text)">{pendingPlanData.cpu} Cores</span>
                        </li>
                        <li className="flex justify-between">
                          <span>Memory (RAM)</span>
                          <span className="font-medium text-(--dashboard-text)">{pendingPlanData.ram}</span>
                        </li>
                        <li className="flex justify-between">
                          <span>{t("Dedicated Storage")}</span>
                          <span className="font-medium text-(--dashboard-text)">{t(pendingPlanData.storage)}</span>
                        </li>
                      </ul>
                    </div>

                    <div className="border-t border-(--dashboard-border-soft) pt-4 flex justify-between items-center">
                      <div className="font-medium text-(--dashboard-text)">{t("Payment method")}</div>
                      <div className="text-base font-semibold text-(--dashboard-muted-strong)">BAKONG KHQR</div>
                    </div>

                    <div className="flex justify-end gap-3 mt-8">
                      <button
                        onClick={closePlanPaymentModal}
                        className="a8s-form-cancel-btn"
                      >
                        {t("Cancel")}
                      </button>
                      <button
                        onClick={executePlanUpgrade}
                        className="a8s-form-submit-btn"
                      >
                        {t("Pay now")}
                      </button>
                    </div>
                  </div>
                  </>
                )}
              </div>

              <div
                className={`min-h-[444px] rounded-2xl a8s-glass-panel p-8 [backface-visibility:hidden] [transform:rotateY(180deg)_translateZ(1px)] ${
                  planPaymentStep === "confirm" ? "absolute inset-0 pointer-events-none" : "relative"
                }`}
              >
                <button
                  onClick={closePlanPaymentModal}
                  className="a8s-form-close-btn absolute right-5 top-5"
                  aria-label={t("Close payment modal")}
                >
                  <X size={18} />
                </button>

                <div key={planPaymentStep} className="animate-in fade-in zoom-in-95 duration-200">
                  {planPaymentStep === "processing" && (
                    <div className="flex min-h-[380px] flex-col items-center justify-center text-center">
                      <div className="mb-6 h-14 w-14 animate-spin rounded-full border-4 border-(--dashboard-accent)/20 border-t-(--dashboard-accent)" />
                      <h2 className="text-2xl font-semibold text-(--dashboard-text)">{t("Preparing payment")}</h2>
                      <p className="mt-2 max-w-sm text-base text-(--dashboard-muted)">
                        {t("Creating your KHQR payment code. This should only take a moment.")}
                      </p>
                    </div>
                  )}

                  {planPaymentStep === "qr" && (
                    <div className="flex min-h-[380px] flex-col items-center justify-center text-center">
                      <div className="mb-6 flex w-full items-start justify-between gap-4 pr-9 text-left">
                        <div>
                          <h2 className="text-2xl font-semibold text-(--dashboard-text)">{t("Scan to Upgrade")}</h2>
                          <p className="mt-1 text-base text-(--dashboard-muted)">{t("Scan with your Bakong or ABA app")}</p>
                        </div>
                        {pendingPlanData && (
                          <div className="shrink-0 text-right">
                            <div className="text-base font-semibold text-(--dashboard-muted)">
                              {t("Total")}
                            </div>
                            <div className="text-xl font-semibold leading-tight text-(--dashboard-text)">
                              ${parseFloat(pendingPlanData.price || "0").toFixed(2)}
                            </div>
                          </div>
                        )}
                      </div>
                      {qrData && (
                        <div className="mb-6 flex h-[240px] w-[240px] items-center justify-center rounded-xl bg-white p-3">
                          <QRCode 
                            value={qrData.qrString} 
                            size={210} 
                            ecLevel="M"
                            fgColor="#16314a"
                            qrStyle="fluid"
                            eyeRadius={[
                              [10, 10, 0, 10],
                              [10, 10, 10, 0],
                              [10, 0, 10, 10],
                            ]}
                            logoImage="/logo/a8s-cloud-logo.png"
                            logoWidth={40}
                            logoHeight={40}
                            removeQrCodeBehindLogo={true}
                            logoPadding={2}
                            logoPaddingStyle="circle"
                            quietZone={0}
                          />
                        </div>
                      )}
                      <div className="flex items-center gap-3 rounded-xl bg-(--dashboard-accent)/10 px-5 py-2.5 text-(--dashboard-accent)">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"></div>
                        <span className="text-base font-semibold">{t("Waiting for payment...")}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
        </ViewportPortal>
      )}

      <EducationRequestModal 
        isOpen={isEduModalOpen} 
        onClose={() => setIsEduModalOpen(false)} 
      />

      <PremiumCustomModal 
        isOpen={isPremiumModalOpen}
        onClose={() => setIsPremiumModalOpen(false)}
        baseStorage={customStorage}
        minimumStorage={premiumIncludedStorageGi}
        pricingData={pricingData}
        onConfirm={(storage) => {
          setCustomStorage(storage);
          setIsPremiumModalOpen(false);
          handleSelectPlan("Premium", "8", "8Gi", `${storage}Gi`);
        }}
      />

      {isDowngradeWarningOpen && (
        <ViewportPortal>
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 dark:bg-black/55 p-4">
          <div className="w-full max-w-md rounded-2xl a8s-glass-panel p-6 sm:p-7">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-(--dashboard-accent)/15 text-(--dashboard-accent)">
              <AlertTriangle size={24} />
            </div>
            <h2 className="text-xl font-semibold text-content mb-2">
              {t("Downgrade current plan?")}
            </h2>
            <p className="text-sm leading-6 text-muted mb-5">
              {t("You are currently on the")}{" "}<strong className="text-content">{currentPlan}</strong>{" "}{t("plan")}
              {currentPeriodEndLabel ? (
                <>{" "}{t("until")}{" "}<strong className="text-content">{t(currentPeriodEndLabel)}</strong></>
              ) : null}
              {t(". Downgrading now will switch your workspace to")}{" "}<strong className="text-content">{pendingPlanData?.name}</strong>{" "}{t("immediately and remove features from the higher plan.")}
            </p>
            <div className="a8s-glass-subcard rounded-xl px-4 py-3 text-sm text-content mb-6">
              {t("Paid features such as DB clusters, microservices, analytics, domains, or alerting may become unavailable depending on the lower plan.")}
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setIsDowngradeWarningOpen(false)}
                className="a8s-form-cancel-btn flex-1"
              >
                {t("Keep current plan")}
              </button>
              <button
                onClick={() => {
                  setIsDowngradeWarningOpen(false);
                  setIsPlanPaymentClosing(false);
                  setPlanPaymentStep("confirm");
                }}
                className="a8s-form-submit-btn flex-1"
              >
                {t("Continue downgrade")}
              </button>
            </div>
          </div>
        </div>
        </ViewportPortal>
      )}

      {isSuccessModalOpen && (
        <ViewportPortal>
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 dark:bg-black/55 p-4">
          <div className="w-full max-w-sm rounded-2xl a8s-glass-panel p-8 text-center flex flex-col items-center relative">
            <div className="mb-4 h-16 w-16 rounded-full bg-emerald-500/10 flex items-center justify-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-700 dark:text-emerald-300" />
            </div>
            <h2 className="text-2xl font-semibold mb-2 text-content">{t("Payment Successful!")}</h2>
            <p className="text-sm text-muted mb-8">
              {t("Your workspace has been successfully upgraded to the")}{" "}<strong className="text-content">{selectedPlan}</strong>{" "}{t("plan.")}
            </p>
            <button
              onClick={() => setIsSuccessModalOpen(false)}
              className="a8s-form-submit-btn w-full"
            >
              {t("Back to Dashboard")}
            </button>
          </div>
        </div>
        </ViewportPortal>
      )}

      {isFailModalOpen && (
        <ViewportPortal>
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 dark:bg-black/55 p-4">
          <div className="w-full max-w-sm rounded-2xl a8s-glass-panel p-8 text-center flex flex-col items-center relative">
            <div className="mb-4 h-16 w-16 rounded-full bg-rose-500/10 flex items-center justify-center">
              <XCircle className="h-10 w-10 text-rose-700 dark:text-rose-300" />
            </div>
            <h2 className="text-2xl font-semibold mb-2 text-content">{t("Payment Failed")}</h2>
            <p className="text-sm text-muted mb-8">
              {t("Your payment was rejected or failed. Your workspace plan has not been changed.")}
            </p>
            <button
              onClick={() => setIsFailModalOpen(false)}
              className="a8s-form-cancel-btn w-full"
            >
              {t("Close")}
            </button>
          </div>
        </div>
        </ViewportPortal>
      )}
    </div>
  );
}
