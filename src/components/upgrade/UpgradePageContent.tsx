"use client";

import { useState } from "react";
import { AlertTriangle, Check, GraduationCap, ArrowLeft, CheckCircle2, XCircle, X } from "lucide-react";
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
  features.SINGLE_DATABASE_BASIC = true;
  features.AUTOMATED_BACKUP = planRank[planTier] >= planRank.EDUCATION;
  features.DATABASE_CLUSTER = planRank[planTier] >= planRank.PLUS;
  features.MICROSERVICE_ROUTING = planRank[planTier] >= planRank.PRO;
  features.ADVANCED_ANALYTICS = planRank[planTier] >= planRank.PRO;
  features.MULTI_DOMAIN_ROUTING = planRank[planTier] >= planRank.PRO;
  features.AUTOMATED_ALERTING = planRank[planTier] >= planRank.PRO;
  features.CUSTOM_STORAGE = planRank[planTier] >= planRank.PRO;
  features.PRIORITY_SUPPORT = planRank[planTier] >= planRank.PRO;
  features.DEDICATED_ACCOUNT_MANAGER = planRank[planTier] >= planRank.PRO;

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

export function UpgradePageContent() {
  const { data: profile, mutate: mutateProfile } = useSWR("workspaceProfile", fetchWorkspaceProfile);
  const { data: entitlements, refresh: refreshEntitlements } = useWorkspaceEntitlements();
  const { data: pricingData } = useSWR("/api/workspaces/quota-pricing", (url) => fetch(url).then(res => res.json()));
  const [customStorage, setCustomStorage] = useState(fallbackPremiumIncludedStorageGi);
  const [hasPremiumStorageSelection, setHasPremiumStorageSelection] =
    useState(false);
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
    if (planName === "Plus") priceStr = plusMonthlyPrice;
    if (planName === "Pro") priceStr = proMonthlyPrice;
    if (planName === "Premium") {
      if (isPricingTestMode) {
        priceStr = testModePrice.toFixed(2);
      } else {
        const base = pricingData?.premiumBase || 29;
        const extraPerGb = pricingData?.premiumExtraStoragePerGb || 0.5;
        const extraStorage = Math.max(0, parseInt(storage, 10) - premiumIncludedStorageGi);
        priceStr = (base + extraStorage * extraPerGb).toFixed(0);
      }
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
      toast.error("Error upgrading plan");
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

  const selectButtonClass =
    "w-full py-2.5 rounded-full bg-(--dashboard-accent) text-white font-semibold shadow-[0_4px_14px_0_rgba(var(--dashboard-accent-rgb),0.39)] transition-all hover:scale-105 active:scale-95";
  const currentPlanNoticeClass =
    "w-full py-2.5 rounded-full border border-(--dashboard-accent)/60 bg-(--dashboard-accent)/15 text-(--dashboard-accent) font-bold inline-flex items-center justify-center gap-2 shadow-[0_0_0_1px_rgba(var(--dashboard-accent-rgb),0.08),0_8px_24px_rgba(var(--dashboard-accent-rgb),0.14)]";
  const priceBlockClass = "mb-6 flex h-[72px] flex-col justify-start";
  const priceLineClass = "flex h-12 items-center";
  const priceAmountClass = "text-4xl font-bold leading-none";
  const isPricingTestMode =
    Boolean(pricingData?.testMode) && Number(pricingData?.testPrice) > 0;
  const testModePrice = Number(pricingData?.testPrice || 0.01);
  const plusMonthlyPrice = isPricingTestMode
    ? testModePrice.toFixed(2)
    : (pricingData?.plusPlan || 21).toString();
  const proMonthlyPrice = isPricingTestMode
    ? testModePrice.toFixed(2)
    : (pricingData?.proPlan || 29).toString();
  const premiumMonthlyPrice = (
    isPricingTestMode
      ? testModePrice
      : (pricingData?.premiumBase || 29) +
        Math.max(0, customStorage - premiumIncludedStorageGi) *
          (pricingData?.premiumExtraStoragePerGb || 0.5)
  ).toFixed(isPricingTestMode ? 2 : 0);

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <div className="mb-6">
        <Link 
          href="/dashboard" 
          className="inline-flex items-center gap-2 text-sm font-medium text-(--dashboard-muted) hover:text-(--dashboard-text) transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </Link>
      </div>
      
      <div className="mb-12 text-center">
        <h1 className="text-4xl font-bold text-(--dashboard-text) mb-4">Upgrade now</h1>
        <p className="text-lg text-(--dashboard-muted) mb-8">Choose your resource level and select a plan</p>
        
        <button 
          onClick={() => setIsEduModalOpen(true)}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-(--dashboard-accent) text-(--dashboard-accent) hover:bg-(--dashboard-accent)/10 transition-colors font-semibold cursor-pointer"
        >
          <GraduationCap size={18} />
          Are you a student? Apply for a free Education Plan
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-16">
        {/* Free Plan */}
        <div className="rounded-2xl border border-(--dashboard-border-soft) bg-(--dashboard-panel) p-6 flex flex-col relative shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-(--dashboard-accent)/30 group">
          <h3 className="text-xl font-bold mb-1">Free</h3>
          <p className="text-sm text-(--dashboard-muted) mb-6">4 CPU, 4 RAM, 15GB Storage</p>
          <div className={priceBlockClass}><div className={priceLineClass}><span className={priceAmountClass}>$0</span><span className="ml-1 text-sm text-(--dashboard-muted)">/mo</span></div></div>
          {currentPlan === "FREE" ? (
            <div className={currentPlanNoticeClass} aria-label="Current plan">
              <CheckCircle2 size={18} />
              Current Plan
            </div>
          ) : (
            <button 
              onClick={() => handleSelectPlan("Free", "4", "4Gi", "15Gi")}
              className={selectButtonClass}
            >
              Select
            </button>
          )}
          <ul className="mt-8 space-y-4 text-sm text-(--dashboard-muted)">
            <li className="flex items-center gap-3"><Check size={16} className="text-green-500" /> Monolithic Deployments</li>
            <li className="flex items-center gap-3"><Check size={16} className="text-green-500" /> Single Database</li>
          </ul>
        </div>

        {/* Plus Plan */}
        <div className="rounded-2xl border border-(--dashboard-border-soft) bg-(--dashboard-panel) p-6 flex flex-col relative shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-(--dashboard-accent)/30 group">
          <h3 className="text-xl font-bold mb-1">Plus</h3>
          <p className="text-sm text-(--dashboard-muted) mb-6">6 CPU, 6 RAM, 30GB Storage</p>
          <div className={priceBlockClass}><div className={priceLineClass}><span className={priceAmountClass}>${plusMonthlyPrice}</span><span className="ml-1 text-sm text-(--dashboard-muted)">/mo</span></div></div>
          {currentPlan === "PLUS" ? (
            <div className={currentPlanNoticeClass} aria-label="Current plan">
              <CheckCircle2 size={18} />
              Current Plan
            </div>
          ) : (
            <button 
              onClick={() => handleSelectPlan("Plus", "6", "6Gi", "30Gi")}
              className={selectButtonClass}
            >
              Select
            </button>
          )}
          <ul className="mt-8 space-y-4 text-sm text-(--dashboard-muted)">
            <li className="flex items-center gap-3"><Check size={16} className="text-green-500" /> DB Cluster (Postgres)</li>
            <li className="flex items-center gap-3"><Check size={16} className="text-green-500" /> Automated Backups</li>
          </ul>
        </div>

        {/* Pro Plan */}
        <div className="rounded-2xl border-2 border-(--dashboard-accent) bg-(--dashboard-panel) p-6 flex flex-col relative transform scale-105 shadow-xl transition-all duration-300 hover:scale-[1.07] hover:shadow-[0_0_40px_rgba(255,106,24,0.2)] z-10 group">
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 text-[10px] font-bold text-white bg-(--dashboard-accent) px-3 py-1 rounded-full uppercase">Popular</div>
          <h3 className="text-xl font-bold mb-1">Pro</h3>
          <p className="text-sm text-(--dashboard-muted) mb-6">8 CPU, 8 RAM, {proStorageGi}GB Storage</p>
          <div className={priceBlockClass}><div className={priceLineClass}><span className={priceAmountClass}>${proMonthlyPrice}</span><span className="ml-1 text-sm text-(--dashboard-muted)">/mo</span></div></div>
          {currentPlan === "PRO" ? (
            <div className={currentPlanNoticeClass} aria-label="Current plan">
              <CheckCircle2 size={18} />
              Current Plan
            </div>
          ) : (
            <button 
              onClick={() => handleSelectPlan("Pro", "8", "8Gi", `${proStorageGi}Gi`)}
              className={selectButtonClass}
            >
              Select
            </button>
          )}
          <ul className="mt-8 space-y-4 text-sm text-(--dashboard-muted)">
            <li className="flex items-center gap-3"><Check size={16} className="text-green-500" /> Microservices (All)</li>
            <li className="flex items-center gap-3"><Check size={16} className="text-green-500" /> Advanced Analytics</li>
          </ul>
        </div>

        {/* Premium Plan */}
        <div className="rounded-2xl border border-(--dashboard-border-soft) bg-(--dashboard-panel) p-6 flex flex-col relative shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-(--dashboard-accent)/30 group">
          <h3 className="text-xl font-bold mb-1">Premium</h3>
          <p className="text-sm text-(--dashboard-muted) mb-6">
            8 CPU, 8 RAM, {hasPremiumStorageSelection ? `${customStorage}GB` : `${premiumIncludedStorageGi}GB+ Storage`}
          </p>
          <div className={priceBlockClass}>
            {hasPremiumStorageSelection ? (
              <div className={priceLineClass}>
                <span className={priceAmountClass}>${premiumMonthlyPrice}</span>
                <span className="ml-1 text-sm text-(--dashboard-muted)">/mo</span>
              </div>
            ) : (
              <div>
                <div className={priceLineClass}>
                  <span className="flex h-12 items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-(--dashboard-text)" />
                    <span className="h-2.5 w-2.5 rounded-full bg-(--dashboard-text)" />
                    <span className="h-2.5 w-2.5 rounded-full bg-(--dashboard-text)" />
                  </span>
                  <span className="ml-1 text-sm text-(--dashboard-muted)">/mo</span>
                </div>
                <span className="mt-0.5 block text-xs font-medium text-(--dashboard-muted)">
                  Choose storage
                </span>
              </div>
            )}
          </div>
          {currentPlan === "PREMIUM" ? (
            <div className={currentPlanNoticeClass} aria-label="Current plan">
              <CheckCircle2 size={18} />
              Current Plan
            </div>
          ) : (
            <button 
              onClick={() => setIsPremiumModalOpen(true)}
              className={selectButtonClass}
            >
              Select
            </button>
          )}
          <ul className="mt-8 space-y-4 text-sm text-(--dashboard-muted)">
            <li className="flex items-center gap-3"><Check size={16} className="text-green-500" /> Everything in Pro</li>
            <li className="flex items-center gap-3"><Check size={16} className="text-green-500" /> More storage than Pro</li>
            <li className="flex items-center gap-3"><Check size={16} className="text-green-500" /> Custom storage size</li>
          </ul>
        </div>
      </div>

      <div className="mt-16 bg-(--dashboard-panel) rounded-2xl border border-(--dashboard-border-soft) overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-(--dashboard-panel-soft)">
              <th className="p-4 font-bold text-(--dashboard-text)">Compare features</th>
              <th className="p-4 font-bold text-center">Free</th>
              <th className="p-4 font-bold text-center">Plus</th>
              <th className="p-4 font-bold text-center">Pro</th>
              <th className="p-4 font-bold text-center">Premium</th>
            </tr>
          </thead>
          <tbody className="text-sm text-(--dashboard-muted)">
            <tr className="border-t border-(--dashboard-border-soft)">
              <td className="p-4">Included storage</td>
              <td className="p-4 text-center">15GB</td>
              <td className="p-4 text-center">30GB</td>
              <td className="p-4 text-center">{proStorageGi}GB</td>
              <td className="p-4 text-center">{premiumIncludedStorageGi}GB+</td>
            </tr>
            <tr className="border-t border-(--dashboard-border-soft)">
              <td className="p-4">Monolithic Deployments</td>
              <td className="p-4 text-center"><Check size={16} className="mx-auto" /></td>
              <td className="p-4 text-center"><Check size={16} className="mx-auto" /></td>
              <td className="p-4 text-center"><Check size={16} className="mx-auto" /></td>
              <td className="p-4 text-center"><Check size={16} className="mx-auto" /></td>
            </tr>
            <tr className="border-t border-(--dashboard-border-soft)">
              <td className="p-4">Database Clusters</td>
              <td className="p-4 text-center">-</td>
              <td className="p-4 text-center"><Check size={16} className="mx-auto" /></td>
              <td className="p-4 text-center"><Check size={16} className="mx-auto" /></td>
              <td className="p-4 text-center"><Check size={16} className="mx-auto" /></td>
            </tr>
            <tr className="border-t border-(--dashboard-border-soft)">
              <td className="p-4">Microservices Routing</td>
              <td className="p-4 text-center">-</td>
              <td className="p-4 text-center">-</td>
              <td className="p-4 text-center"><Check size={16} className="mx-auto" /></td>
              <td className="p-4 text-center"><Check size={16} className="mx-auto" /></td>
            </tr>
            <tr className="border-t border-(--dashboard-border-soft)">
              <td className="p-4">Automated Alerting (Telegram/Email)</td>
              <td className="p-4 text-center">-</td>
              <td className="p-4 text-center">-</td>
              <td className="p-4 text-center"><Check size={16} className="mx-auto" /></td>
              <td className="p-4 text-center"><Check size={16} className="mx-auto" /></td>
            </tr>
          </tbody>
        </table>
      </div>

      {planPaymentStep && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 ${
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
                className={`min-h-[444px] rounded-2xl bg-(--dashboard-panel) p-8 shadow-2xl border border-(--dashboard-border-soft) [backface-visibility:hidden] [transform:translateZ(1px)] ${
                  planPaymentStep === "confirm" ? "relative" : "absolute inset-0 pointer-events-none"
                }`}
              >
                <button 
                  onClick={closePlanPaymentModal}
                  className="absolute right-4 top-4 p-1 rounded-md hover:bg-(--dashboard-panel-soft) text-(--dashboard-muted) hover:text-(--dashboard-text) transition-colors border border-(--dashboard-border-soft)"
                  aria-label="Close payment modal"
                >
                  <X size={20} />
                </button>

                {pendingPlanData && (
                  <>
                  <div className="mb-6 pr-8">
                    <h2 className="text-xl font-bold text-(--dashboard-text)">Confirm plan changes</h2>
                    <p className="mt-1 text-sm text-(--dashboard-muted)">
                      Review the workspace resources before payment.
                    </p>
                  </div>

                  <div className="space-y-6">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-semibold text-(--dashboard-text)">
                          {pendingPlanData.name} subscription
                        </div>
                        <div className="text-sm text-(--dashboard-muted)">Billed monthly, starting today</div>
                      </div>
                      <div className="font-semibold text-(--dashboard-text)">
                        ${parseFloat(pendingPlanData.price || "0").toFixed(2)}
                      </div>
                    </div>

                    <div className="border-t border-(--dashboard-border-soft) pt-4">
                      <div className="font-medium text-(--dashboard-text) mb-3">Plan specifications</div>
                      <ul className="space-y-2 text-sm text-(--dashboard-muted)">
                        <li className="flex justify-between">
                          <span>CPU Allocation</span>
                          <span className="font-medium text-(--dashboard-text)">{pendingPlanData.cpu} Cores</span>
                        </li>
                        <li className="flex justify-between">
                          <span>Memory (RAM)</span>
                          <span className="font-medium text-(--dashboard-text)">{pendingPlanData.ram}</span>
                        </li>
                        <li className="flex justify-between">
                          <span>Dedicated Storage</span>
                          <span className="font-medium text-(--dashboard-text)">{pendingPlanData.storage}</span>
                        </li>
                      </ul>
                    </div>

                    <div className="border-t border-(--dashboard-border-soft) pt-4 flex justify-between items-center">
                      <div className="font-medium text-(--dashboard-text)">Payment method</div>
                      <div className="text-sm font-semibold tracking-wide text-(--dashboard-muted-strong)">BAKONG KHQR</div>
                    </div>

                    <div className="flex justify-end gap-3 mt-8">
                      <button
                        onClick={closePlanPaymentModal}
                        className="px-6 py-2.5 rounded-full border border-(--dashboard-border) text-(--dashboard-text) hover:bg-(--dashboard-panel-soft) font-medium transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={executePlanUpgrade}
                        className="px-6 py-2.5 rounded-full bg-(--dashboard-accent) text-white font-semibold shadow-[0_4px_14px_0_rgba(var(--dashboard-accent-rgb),0.39)] hover:scale-105 active:scale-95 transition-all"
                      >
                        Pay now
                      </button>
                    </div>
                  </div>
                  </>
                )}
              </div>

              <div
                className={`min-h-[444px] rounded-2xl bg-(--dashboard-panel) p-8 shadow-2xl border border-(--dashboard-border-soft) [backface-visibility:hidden] [transform:rotateY(180deg)_translateZ(1px)] ${
                  planPaymentStep === "confirm" ? "absolute inset-0 pointer-events-none" : "relative"
                }`}
              >
                <button 
                  onClick={closePlanPaymentModal}
                  className="absolute right-4 top-4 p-1 rounded-md hover:bg-(--dashboard-panel-soft) text-(--dashboard-muted) hover:text-(--dashboard-text) transition-colors border border-(--dashboard-border-soft)"
                  aria-label="Close payment modal"
                >
                  <X size={20} />
                </button>

                <div key={planPaymentStep} className="animate-in fade-in zoom-in-95 duration-300">
                  {planPaymentStep === "processing" && (
                    <div className="flex min-h-[380px] flex-col items-center justify-center text-center">
                      <div className="mb-6 h-14 w-14 animate-spin rounded-full border-4 border-(--dashboard-accent)/20 border-t-(--dashboard-accent)" />
                      <h2 className="text-2xl font-bold text-(--dashboard-text)">Preparing payment</h2>
                      <p className="mt-2 max-w-sm text-sm text-(--dashboard-muted)">
                        Creating your KHQR payment code. This should only take a moment.
                      </p>
                    </div>
                  )}

                  {planPaymentStep === "qr" && (
                    <div className="flex min-h-[380px] flex-col items-center justify-center text-center">
                      <div className="mb-6 flex w-full items-start justify-between gap-4 pr-9 text-left">
                        <div>
                          <h2 className="text-2xl font-bold text-(--dashboard-text)">Scan to Upgrade</h2>
                          <p className="mt-1 text-sm text-(--dashboard-muted)">Scan with your Bakong or ABA app</p>
                        </div>
                        {pendingPlanData && (
                          <div className="shrink-0 text-right">
                            <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-(--dashboard-muted)">
                              Total
                            </div>
                            <div className="text-xl font-bold leading-tight text-(--dashboard-text)">
                              ${parseFloat(pendingPlanData.price || "0").toFixed(2)}
                            </div>
                          </div>
                        )}
                      </div>
                      {qrData && (
                        <div className="mb-6 flex h-[240px] w-[240px] items-center justify-center rounded-3xl bg-white p-3 shadow-[0_18px_44px_rgba(0,0,0,0.24)]">
                          <QRCode 
                            value={qrData.qrString} 
                            size={210} 
                            ecLevel="M"
                            fgColor="#ff6a18"
                            qrStyle="fluid"
                            eyeRadius={[
                              [10, 10, 0, 10],
                              [10, 10, 10, 0],
                              [10, 0, 10, 10],
                            ]}
                            logoImage="/logo/a8s-logo.png"
                            logoWidth={40}
                            logoHeight={40}
                            removeQrCodeBehindLogo={true}
                            logoPadding={2}
                            logoPaddingStyle="circle"
                            quietZone={0}
                          />
                        </div>
                      )}
                      <div className="flex items-center gap-3 rounded-full bg-(--dashboard-accent)/10 px-5 py-2.5 text-(--dashboard-accent)">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"></div>
                        <span className="text-sm font-bold tracking-wide">Waiting for payment...</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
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
          setHasPremiumStorageSelection(true);
          setIsPremiumModalOpen(false);
          handleSelectPlan("Premium", "8", "8Gi", `${storage}Gi`);
        }}
      />

      {isDowngradeWarningOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-(--dashboard-panel) p-6 shadow-2xl border border-(--dashboard-accent)/30">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-(--dashboard-accent)/15 text-(--dashboard-accent)">
              <AlertTriangle size={24} />
            </div>
            <h2 className="text-2xl font-bold text-(--dashboard-text) mb-2">
              Downgrade current plan?
            </h2>
            <p className="text-sm leading-6 text-(--dashboard-muted) mb-5">
              You are currently on the <strong className="text-(--dashboard-text)">{currentPlan}</strong> plan
              {currentPeriodEndLabel ? (
                <> until <strong className="text-(--dashboard-text)">{currentPeriodEndLabel}</strong></>
              ) : null}
              . Downgrading now will switch your workspace to <strong className="text-(--dashboard-text)">{pendingPlanData?.name}</strong> immediately and remove features from the higher plan.
            </p>
            <div className="rounded-xl border border-(--dashboard-accent)/20 bg-(--dashboard-accent)/10 px-4 py-3 text-sm text-(--dashboard-text) mb-6">
              Paid features such as DB clusters, microservices, analytics, domains, or alerting may become unavailable depending on the lower plan.
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setIsDowngradeWarningOpen(false)}
                className="flex-1 py-2.5 rounded-full bg-(--dashboard-panel-soft) text-(--dashboard-text) font-semibold hover:bg-(--dashboard-border-soft) transition-colors"
              >
                Keep current plan
              </button>
              <button
                onClick={() => {
                  setIsDowngradeWarningOpen(false);
                  setIsPlanPaymentClosing(false);
                  setPlanPaymentStep("confirm");
                }}
                className="flex-1 py-2.5 rounded-full bg-(--dashboard-accent) text-white font-semibold shadow-[0_4px_14px_0_rgba(var(--dashboard-accent-rgb),0.39)] transition-all hover:scale-105 active:scale-95"
              >
                Continue downgrade
              </button>
            </div>
          </div>
        </div>
      )}

      {isSuccessModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-(--dashboard-panel) p-8 text-center flex flex-col items-center shadow-2xl relative border border-green-500/30">
            <div className="mb-4 h-16 w-16 rounded-full bg-green-500/20 flex items-center justify-center">
              <CheckCircle2 className="h-10 w-10 text-green-500" />
            </div>
            <h2 className="text-2xl font-bold mb-2 text-(--dashboard-text)">Payment Successful!</h2>
            <p className="text-sm text-(--dashboard-muted) mb-8">
              Your workspace has been successfully upgraded to the <strong className="text-(--dashboard-text)">{selectedPlan}</strong> plan.
            </p>
            <button 
              onClick={() => setIsSuccessModalOpen(false)}
              className="w-full py-2.5 rounded-full bg-(--dashboard-accent) text-white font-semibold shadow-[0_4px_14px_0_rgba(var(--dashboard-accent-rgb),0.39)] transition-all hover:scale-105 active:scale-95"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      )}

      {isFailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-(--dashboard-panel) p-8 text-center flex flex-col items-center shadow-2xl relative border border-red-500/30">
            <div className="mb-4 h-16 w-16 rounded-full bg-red-500/20 flex items-center justify-center">
              <XCircle className="h-10 w-10 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold mb-2 text-(--dashboard-text)">Payment Failed</h2>
            <p className="text-sm text-(--dashboard-muted) mb-8">
              Your payment was rejected or failed. Your workspace plan has not been changed.
            </p>
            <button 
              onClick={() => setIsFailModalOpen(false)}
              className="w-full py-2.5 rounded-full bg-(--dashboard-panel-soft) text-(--dashboard-text) font-semibold hover:bg-(--dashboard-border-soft) transition-all"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
