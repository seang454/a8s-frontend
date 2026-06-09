"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  AlertTriangle,
  BellRing,
  Check,
  CheckCircle2,
  Database,
  GraduationCap,
  HardDrive,
  Layers3,
  Rocket,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { QRCode } from "react-qrcode-logo";
import { toast } from "sonner";
import useSWR from "swr";
import { EducationRequestModal } from "@/components/upgrade/EducationRequestModal";
import { PremiumCustomModal } from "@/components/upgrade/PremiumCustomModal";
import { useWorkspaceEntitlements } from "@/hooks/use-workspace-entitlements";
import { authClient } from "@/lib/auth-client";
import type {
  PlanTier,
  PlatformFeature,
  WorkspaceEntitlements,
} from "@/lib/workspace-entitlements-client";
import { fetchWorkspaceProfile } from "@/lib/workspace-namespace-client";
import {
  brandColors,
  brandGradients,
  createGlassShadow,
  createGlassSurface,
  themeColors,
  withBrandOpacity,
  withThemeOpacity,
} from "@/styles/colors";

type PlanKey = "free" | "education" | "plus" | "pro" | "premium";

type PricingPlan = {
  key: PlanKey;
  name: string;
  eyebrow: string;
  price: string;
  suffix: string;
  resources: string;
  description: string;
  badge?: string;
  cta: string;
  href: string;
  cpu?: string;
  ram?: string;
  storage?: string;
  included: string[];
  notIncluded: string[];
};

type PlanPaymentStep = "confirm" | "processing" | "qr";

const planRank: Record<PlanTier, number> = {
  FREE: 0,
  EDUCATION: 1,
  PLUS: 2,
  PRO: 3,
  PREMIUM: 4,
};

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
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const pricingPlans: PricingPlan[] = [
  {
    key: "free",
    name: "Free",
    eyebrow: "Start small",
    price: "$0",
    suffix: "/mo",
    resources: "4 CPU, 4 RAM, 15GB storage",
    description:
      "For early projects that need simple deployment and a basic database without paid workspace features.",
    cta: "Start free",
    href: "/sign-in",
    cpu: "4",
    ram: "4Gi",
    storage: "15Gi",
    included: ["Monolithic deployments", "Single Database Basic", "Workspace dashboard"],
    notIncluded: [
      "Database clusters",
      "Automated backups",
      "Microservices routing",
      "Advanced analytics",
      "Automated alerting",
    ],
  },
  {
    key: "education",
    name: "Education",
    eyebrow: "Student tier",
    price: "$0",
    suffix: "/mo",
    resources: "Student access with guided limits",
    description:
      "Free for verified students who need real deployment practice with scheduled backup support.",
    cta: "Contact us",
    href: "/contact",
    included: ["Monolithic deployments", "Single Database Basic", "Automated backups"],
    notIncluded: [
      "Database clusters",
      "Microservices routing",
      "Advanced analytics",
      "Automated alerting",
      "Priority support",
    ],
  },
  {
    key: "plus",
    name: "Plus",
    eyebrow: "For production basics",
    price: "$21",
    suffix: "/mo",
    resources: "6 CPU, 6 RAM, 30GB storage",
    description:
      "Adds managed database clusters and backups for teams moving beyond a single app.",
    cta: "Choose Plus",
    href: "/sign-in",
    cpu: "6",
    ram: "6Gi",
    storage: "30Gi",
    included: [
      "Monolithic deployments",
      "Single Database Basic",
      "Database Clusters (Postgres)",
      "Automated backups",
    ],
    notIncluded: [
      "Microservices routing",
      "Advanced analytics",
      "Automated alerting",
      "Priority support",
    ],
  },
  {
    key: "pro",
    name: "Pro",
    eyebrow: "Most popular",
    price: "$29",
    suffix: "/mo",
    resources: `8 CPU, 8 RAM, ${proStorageGi}GB storage`,
    description:
      "Unlocks the full platform feature set for growing products.",
    badge: "Popular",
    cta: "Choose Pro",
    href: "/sign-in",
    cpu: "8",
    ram: "8Gi",
    storage: `${proStorageGi}Gi`,
    included: [
      "Monolithic deployments",
      "Database Clusters (Postgres)",
      "Automated backups",
      "Microservices routing",
      "Advanced analytics",
      "Automated alerting",
      "Multi-domain routing",
      "Priority support",
      "Dedicated account manager",
    ],
    notIncluded: [],
  },
  {
    key: "premium",
    name: "Premium",
    eyebrow: "Scale freely",
    price: "Usage",
    suffix: "pricing",
    resources: `8 CPU, 8 RAM, ${fallbackPremiumIncludedStorageGi}GB+ storage`,
    description:
      "Same feature access as Pro, with more included storage and room to scale capacity.",
    cta: "Talk to us",
    href: "/contact",
    cpu: "8",
    ram: "8Gi",
    storage: `${fallbackPremiumIncludedStorageGi}Gi`,
    included: [
      "Everything in Pro",
      "More storage than Pro",
      "Custom storage size",
    ],
    notIncluded: [],
  },
];

const educationPlan = pricingPlans.find((plan) => plan.key === "education") as PricingPlan;
const mainPricingPlans = pricingPlans.filter((plan) => plan.key !== "education");

const comparisonRows = [
  { label: "Monolithic deployments", free: true, education: true, plus: true, pro: true, premium: true },
  { label: "Single Database Basic", free: true, education: true, plus: true, pro: true, premium: true },
  { label: "Database Clusters (Postgres)", free: false, education: false, plus: true, pro: true, premium: true },
  { label: "Automated backups", free: false, education: true, plus: true, pro: true, premium: true },
  { label: "Microservices routing", free: false, education: false, plus: false, pro: true, premium: true },
  { label: "Advanced analytics", free: false, education: false, plus: false, pro: true, premium: true },
  { label: "Multi-domain routing", free: false, education: false, plus: false, pro: true, premium: true },
  { label: "Automated alerting", free: false, education: false, plus: false, pro: true, premium: true },
  { label: "Priority support", free: false, education: false, plus: false, pro: true, premium: true },
] satisfies Array<{ label: string } & Record<PlanKey, boolean>>;

const platformHighlights = [
  {
    icon: Rocket,
    title: "Deploy from day one",
    description: "Push monoliths and databases through the same workspace experience.",
  },
  {
    icon: Database,
    title: "Managed data paths",
    description: "Move from basic databases to PostgreSQL clusters when your app is ready.",
  },
  {
    icon: ShieldCheck,
    title: "Plan-aware access",
    description: "Frontend and backend gates keep unavailable features clear before users deploy.",
  },
  {
    icon: BellRing,
    title: "Alert when it matters",
    description: "Pro and Premium workspaces can add Telegram and email alerts for operational events.",
  },
] as const;

const guestUpgradeHref = "/sign-in?redirectTo=/pricing";

function PlanCard({
  plan,
  index,
  onSelect,
}: {
  plan: PricingPlan;
  index: number;
  onSelect: (plan: PricingPlan) => void;
}) {
  const isPopular = Boolean(plan.badge);

  return (
    <article
      className="pricing-rise relative flex h-full flex-col overflow-hidden rounded-2xl p-6 sm:p-7"
      style={{
        animationDelay: `${0.08 + index * 0.07}s`,
        background: isPopular
          ? `linear-gradient(155deg, ${withBrandOpacity("primary", 0.18)} 0%, ${withThemeOpacity("surfaceStrong", 0.98)} 36%, ${withThemeOpacity("surface", 0.93)} 100%)`
          : createGlassSurface({
              angle: 155,
              strongOpacity: 0.95,
              surfaceOpacity: 0.88,
              accentOpacity: 0.045,
            }),
        border: `1px solid ${isPopular ? withBrandOpacity("primary", 0.7) : themeColors.borderStrong}`,
        boxShadow: isPopular
          ? `0 24px 60px ${withBrandOpacity("primary", 0.12)}, ${createGlassShadow(0.13)}`
          : createGlassShadow(0.08),
      }}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{
          background: isPopular
            ? brandGradients.horizontal
            : `linear-gradient(90deg, transparent, ${withBrandOpacity("primary", 0.3)}, transparent)`,
        }}
      />

      {plan.badge ? (
        <span
          className="absolute right-5 top-5 rounded-full px-3 py-1 text-xs font-bold uppercase text-white"
          style={{
            background: brandGradients.horizontal,
            boxShadow: `0 10px 24px ${withBrandOpacity("primary", 0.22)}`,
          }}
        >
          {plan.badge}
        </span>
      ) : null}

      <div className="flex min-h-[172px] flex-col">
        <p className="mb-3 min-h-10 text-sm font-semibold uppercase tracking-[0.12em] text-primary">
          {plan.eyebrow}
        </p>
        <h2 className="mb-3 text-3xl font-black tracking-tight text-content">
          {plan.name}
        </h2>
        <p className="mt-auto min-h-12 text-sm leading-6 text-muted">
          {plan.resources}
        </p>
      </div>

      <div className="mt-4 flex min-h-[96px] items-end">
        {plan.key === "premium" ? (
          <div className="flex min-h-[82px] flex-col justify-end">
            <div className="flex min-h-[58px] items-end">
              <span className="text-5xl font-black leading-none text-content">
                Usage
              </span>
            </div>
            <p className="mt-2 text-sm font-semibold text-muted">Custom storage pricing</p>
          </div>
        ) : (
          <div className="flex min-h-[82px] items-end gap-1.5">
            <span className="text-6xl font-black leading-none tracking-tight text-content">
              {plan.price}
            </span>
            <span className="text-2xl font-semibold text-muted">{plan.suffix}</span>
          </div>
        )}
      </div>

      <p className="mt-5 min-h-[120px] text-sm leading-6 text-muted">
        {plan.description}
      </p>

      <button
        type="button"
        onClick={() => onSelect(plan)}
        className="mt-2 inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-white no-underline transition duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
        style={{
          background: isPopular ? brandGradients.horizontal : brandColors.primary,
          boxShadow: `0 16px 30px ${withBrandOpacity("primary", 0.18)}`,
        }}
      >
        {plan.cta}
        <ArrowRight size={17} />
      </button>

      <div className="mt-8 grid gap-5">
        <div>
          <h3 className="mb-3 text-sm font-bold uppercase tracking-[0.12em] text-content">
            Included
          </h3>
          <ul className="grid gap-3">
            {plan.included.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm leading-6 text-muted">
                <Check className="mt-1 h-4 w-4 shrink-0 text-green-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {plan.notIncluded.length > 0 ? (
          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-[0.12em] text-content">
              Not included
            </h3>
            <ul className="grid gap-3">
              {plan.notIncluded.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm leading-6 text-muted">
                  <X className="mt-1 h-4 w-4 shrink-0 opacity-55" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </article>
  );
}

function ComparisonMark({ enabled }: { enabled: boolean }) {
  return (
    <span
      className="inline-flex h-8 w-8 items-center justify-center rounded-full"
      style={{
        background: enabled
          ? withBrandOpacity("primary", 0.12)
          : withThemeOpacity("text", 0.045),
        color: enabled ? brandColors.primary : themeColors.textMuted,
        border: `1px solid ${enabled ? withBrandOpacity("primary", 0.22) : themeColors.border}`,
      }}
    >
      {enabled ? <Check size={16} /> : <X size={15} />}
    </span>
  );
}

export function PricingPageContent() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const { data: profile, mutate: mutateProfile } = useSWR(
    session ? "workspaceProfile" : null,
    fetchWorkspaceProfile,
  );
  const { data: entitlements, refresh: refreshEntitlements } =
    useWorkspaceEntitlements();
  const { data: pricingData } = useSWR(
    session ? "/api/workspaces/quota-pricing" : null,
    (url: string) => fetch(url).then((res) => res.json()),
  );
  const [customStorage, setCustomStorage] = useState(fallbackPremiumIncludedStorageGi);
  const [isEduModalOpen, setIsEduModalOpen] = useState(false);
  const [isPremiumModalOpen, setIsPremiumModalOpen] = useState(false);
  const [isDowngradeWarningOpen, setIsDowngradeWarningOpen] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isFailModalOpen, setIsFailModalOpen] = useState(false);
  const [planPaymentStep, setPlanPaymentStep] =
    useState<PlanPaymentStep | null>(null);
  const [isPlanPaymentClosing, setIsPlanPaymentClosing] = useState(false);
  const [qrData, setQrData] = useState<{ qrString: string; md5: string } | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [pendingPlanData, setPendingPlanData] = useState<{
    name: string;
    price: string;
    cpu: string;
    ram: string;
    storage: string;
  } | null>(null);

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
        { revalidate: false },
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
    qrData?.md5 && planPaymentStep === "qr"
      ? `/api/workspaces/quota-requests/payment-status?md5=${qrData.md5}`
      : null,
    (url: string) => fetch(url).then((res) => res.json()),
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
    },
  );

  const redirectGuestToLogin = () => {
    router.push(guestUpgradeHref);
  };

  const openPlanPayment = (
    planName: string,
    cpu: string,
    ram: string,
    storage: string,
  ) => {
    let priceStr = "0";

    if (planName === "Plus") {
      priceStr = pricingData?.testMode
        ? pricingData.testPrice.toString()
        : (pricingData?.plusPlan ? pricingData.plusPlan.toString() : "21");
    }

    if (planName === "Pro") {
      priceStr = pricingData?.testMode
        ? pricingData.testPrice.toString()
        : (pricingData?.proPlan ? pricingData.proPlan.toString() : "29");
    }

    if (planName === "Premium") {
      if (pricingData?.testMode) {
        priceStr = pricingData.testPrice.toString();
      } else {
        const base = pricingData?.premiumBase || 29;
        const extraPerGb = pricingData?.premiumExtraStoragePerGb || 0.5;
        const extraStorage = Math.max(0, parseInt(storage, 10) - premiumIncludedStorageGi);
        priceStr = (base + extraStorage * extraPerGb).toFixed(0);
      }
    }

    const nextPlan = normalizePlanName(planName);
    const hasActivePlanDuration = Boolean(
      currentPlan !== "FREE" &&
        currentPeriodEnd &&
        new Date(currentPeriodEnd).getTime() > Date.now(),
    );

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

  const handleSelectPlan = (plan: PricingPlan) => {
    if (!session) {
      redirectGuestToLogin();
      return;
    }

    if (plan.key === "premium") {
      setIsPremiumModalOpen(true);
      return;
    }

    if (!plan.cpu || !plan.ram || !plan.storage) {
      return;
    }

    openPlanPayment(plan.name, plan.cpu, plan.ram, plan.storage);
  };

  const handleEducationSelect = () => {
    if (!session) {
      redirectGuestToLogin();
      return;
    }

    setIsEduModalOpen(true);
  };

  const executePlanUpgrade = async () => {
    if (!pendingPlanData) {
      return;
    }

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
        { type: "application/json" },
      ),
    );

    try {
      const res = await fetch("/api/workspaces/quota-requests", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        throw new Error("Failed to initialize payment");
      }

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
    if (isPlanPaymentClosing) {
      return;
    }

    setIsPlanPaymentClosing(true);
    window.setTimeout(() => {
      setPlanPaymentStep(null);
      setQrData(null);
      setIsPlanPaymentClosing(false);
    }, 180);
  };

  return (
    <main
      className="relative isolate min-h-screen overflow-hidden px-5 pb-24 pt-32 text-content sm:px-8 lg:px-10 xl:px-12"
      style={{
        background: `linear-gradient(180deg, ${themeColors.background} 0%, ${withBrandOpacity("primary", 0.035)} 34%, ${themeColors.background} 100%)`,
      }}
    >
      <style>
        {`
          @keyframes pricing-rise {
            from {
              opacity: 0;
              transform: translateY(24px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          @keyframes pricing-sheen {
            from {
              transform: translateX(-110%);
            }
            to {
              transform: translateX(110%);
            }
          }

          .pricing-rise {
            opacity: 0;
            animation: pricing-rise 0.72s cubic-bezier(.22, 1, .36, 1) forwards;
          }

          .pricing-plan-card:hover {
            transform: translateY(-6px);
          }

          .pricing-sheen::after {
            content: "";
            position: absolute;
            inset: 0;
            width: 50%;
            background: linear-gradient(90deg, transparent, rgb(255 255 255 / 0.08), transparent);
            animation: pricing-sheen 4.6s ease-in-out infinite;
          }

          @media (prefers-reduced-motion: reduce) {
            .pricing-rise {
              animation: none;
              opacity: 1;
              transform: none;
            }

            .pricing-sheen::after {
              animation: none;
              display: none;
            }
          }
        `}
      </style>

      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-70"
        aria-hidden="true"
        style={{
          background:
            "linear-gradient(90deg, rgb(255 255 255 / 0.035) 1px, transparent 1px), linear-gradient(180deg, rgb(255 255 255 / 0.026) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          maskImage: "linear-gradient(180deg, black 0%, transparent 78%)",
        }}
      />

      <section className="mx-auto max-w-7xl">
        <div className="pricing-rise mx-auto max-w-3xl text-center">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold text-primary"
            style={{
              borderColor: withBrandOpacity("primary", 0.22),
              background: withBrandOpacity("primary", 0.08),
            }}
          >
            <Sparkles size={16} />
            Plan access that matches your workspace
          </p>
          <h1 className="text-balance text-4xl font-black tracking-tight text-content sm:text-5xl lg:text-6xl">
            Choose your <span style={{ background: brandGradients.horizontal, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", color: "transparent" }}>A8S</span> plan.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-8 text-muted sm:text-lg">
            Start with monolithic apps and basic databases, then unlock backups, PostgreSQL
            clusters, microservices routing, analytics, alerts, and custom capacity as your
            product grows.
          </p>
        </div>

        <div
          className="pricing-rise mt-12 grid gap-5 rounded-2xl border p-5 sm:grid-cols-[auto_1fr_auto] sm:items-center sm:p-6"
          style={{
            animationDelay: "0.28s",
            background: `linear-gradient(135deg, ${withBrandOpacity("primary", 0.1)} 0%, ${withThemeOpacity("surfaceStrong", 0.94)} 46%, ${withThemeOpacity("surface", 0.88)} 100%)`,
            borderColor: withBrandOpacity("primary", 0.22),
            boxShadow: createGlassShadow(0.08),
          }}
        >
          <span
            className="flex h-12 w-12 items-center justify-center rounded-xl text-primary"
            style={{
              background: withBrandOpacity("primary", 0.12),
              border: `1px solid ${withBrandOpacity("primary", 0.22)}`,
            }}
          >
            <GraduationCap size={22} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="m-0 text-xl font-black tracking-tight text-content">
                {educationPlan.name}
              </h2>
              <span className="rounded-full border px-3 py-1 text-xs font-bold uppercase text-primary"
                style={{
                  borderColor: withBrandOpacity("primary", 0.24),
                  background: withBrandOpacity("primary", 0.08),
                }}
              >
                {educationPlan.price}{educationPlan.suffix}
              </span>
            </div>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
              Free for verified students. Includes monolithic deployments, basic single databases,
              and automated backups. Database clusters stay locked for this tier.
            </p>
          </div>
          <button
            type="button"
            onClick={handleEducationSelect}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-white no-underline transition duration-300 hover:-translate-y-0.5"
            style={{
              background: brandColors.primary,
              boxShadow: `0 14px 28px ${withBrandOpacity("primary", 0.16)}`,
            }}
          >
            Verify student access
            <ArrowRight size={17} />
          </button>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2 xl:grid-cols-4 xl:gap-7">
          {mainPricingPlans.map((plan, index) => {
            const displayPlan = { ...plan };
            if (pricingData?.testMode && (plan.key === "plus" || plan.key === "pro" || plan.key === "premium")) {
              displayPlan.price = `$${pricingData.testPrice}`;
              displayPlan.suffix = " (Test)";
            } else {
              if (plan.key === "plus" && pricingData?.plusPlan) {
                displayPlan.price = `$${pricingData.plusPlan}`;
              }
              if (plan.key === "pro" && pricingData?.proPlan) {
                displayPlan.price = `$${pricingData.proPlan}`;
              }
            }

            return (
              <div className="pricing-plan-card h-full transition duration-300" key={plan.key}>
                <PlanCard plan={displayPlan} index={index} onSelect={handleSelectPlan} />
              </div>
            );
          })}
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-7xl">
        <div
          className="pricing-rise pricing-sheen relative overflow-hidden rounded-2xl border p-6 sm:p-8"
          style={{
            animationDelay: "0.45s",
            background: createGlassSurface({
              angle: 145,
              strongOpacity: 0.95,
              surfaceOpacity: 0.9,
              accentOpacity: 0.06,
            }),
            borderColor: themeColors.borderStrong,
            boxShadow: createGlassShadow(0.1),
          }}
        >
          <div className="relative grid gap-6 md:grid-cols-[0.9fr_1.1fr] md:items-center">
            <div>
              <p className="mb-3 text-sm font-bold uppercase tracking-[0.12em] text-primary">
                Included platform value
              </p>
              <h2 className="text-3xl font-black tracking-tight text-content sm:text-4xl">
                Every plan keeps the workspace predictable.
              </h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {platformHighlights.map(({ icon: Icon, title, description }) => (
                <div key={title} className="grid grid-cols-[44px_1fr] gap-4">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-primary"
                    style={{
                      background: withBrandOpacity("primary", 0.1),
                      border: `1px solid ${withBrandOpacity("primary", 0.18)}`,
                    }}
                  >
                    <Icon size={20} />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-content">{title}</span>
                    <span className="mt-1 block text-sm leading-6 text-muted">{description}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-7xl">
        <div className="pricing-rise mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
          style={{ animationDelay: "0.52s" }}
        >
          <div>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.12em] text-primary">
              Detailed comparison
            </p>
            <h2 className="text-3xl font-black tracking-tight text-content sm:text-4xl">
              See exactly what each plan unlocks.
            </h2>
          </div>
          <Link
            href="/contact"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-5 text-sm font-bold text-content no-underline transition duration-300 hover:-translate-y-0.5"
            style={{
              borderColor: withBrandOpacity("primary", 0.26),
              background: withBrandOpacity("primary", 0.08),
            }}
          >
            Ask about custom needs
            <ArrowRight size={17} />
          </Link>
        </div>

        <div
          className="pricing-rise overflow-hidden rounded-2xl border"
          style={{
            animationDelay: "0.6s",
            background: createGlassSurface({
              angle: 150,
              strongOpacity: 0.95,
              surfaceOpacity: 0.88,
              accentOpacity: 0.035,
            }),
            borderColor: themeColors.borderStrong,
            boxShadow: createGlassShadow(0.08),
          }}
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] border-collapse text-left">
              <thead>
                <tr style={{ borderBottom: `1px solid ${themeColors.borderStrong}` }}>
                  <th className="px-5 py-5 text-sm font-bold uppercase tracking-[0.12em] text-muted">
                    Feature
                  </th>
                  {pricingPlans.map((plan) => (
                    <th key={plan.key} className="px-5 py-5 text-center text-sm font-black text-content">
                      {plan.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map((row) => (
                  <tr key={row.label} style={{ borderBottom: `1px solid ${themeColors.border}` }}>
                    <td className="px-5 py-4 text-sm font-semibold text-content">{row.label}</td>
                    {pricingPlans.map((plan) => (
                      <td key={plan.key} className="px-5 py-4 text-center">
                        <ComparisonMark enabled={row[plan.key]} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-7xl">
        <div
          className="pricing-rise grid gap-6 rounded-2xl border p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center"
          style={{
            animationDelay: "0.68s",
            background: `linear-gradient(135deg, ${withBrandOpacity("primary", 0.14)} 0%, ${withThemeOpacity("surfaceStrong", 0.96)} 44%, ${withBrandOpacity("secondary", 0.08)} 100%)`,
            borderColor: withBrandOpacity("primary", 0.24),
            boxShadow: createGlassShadow(0.1),
          }}
        >
          <div className="flex items-start gap-4">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-primary"
              style={{
                background: withBrandOpacity("primary", 0.12),
                border: `1px solid ${withBrandOpacity("primary", 0.24)}`,
              }}
            >
              <HardDrive size={22} />
            </span>
            <div>
              <p className="mb-2 text-sm font-bold uppercase tracking-[0.12em] text-primary">
                Premium custom capacity
              </p>
              <h2 className="text-2xl font-black tracking-tight text-content sm:text-3xl">
                Need more storage or an account-guided rollout?
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-muted sm:text-base">
                Premium keeps the base workspace simple, then calculates custom storage needs
                before payment so the total is clear before the team upgrades.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleSelectPlan(pricingPlans.find((plan) => plan.key === "premium") as PricingPlan)}
            className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold text-white no-underline transition duration-300 hover:-translate-y-0.5"
            style={{
              background: brandGradients.horizontal,
              boxShadow: `0 18px 34px ${withBrandOpacity("primary", 0.2)}`,
            }}
          >
            Plan Premium
            <Layers3 size={17} />
          </button>
        </div>
      </section>

      <section className="mx-auto mt-14 max-w-7xl">
        <div className="pricing-rise grid gap-4 md:grid-cols-3" style={{ animationDelay: "0.76s" }}>
          {[
            ["Billing", "Plans are billed monthly and can be upgraded from the workspace dashboard."],
            ["Downgrades", "A8S warns users before moving to a plan that removes active feature access."],
            ["Students", "Education access is reviewed by the team and does not include database clusters."],
          ].map(([title, body]) => (
            <div
              key={title}
              className="rounded-2xl border p-5"
              style={{
                background: withThemeOpacity("surface", 0.68),
                borderColor: themeColors.border,
              }}
            >
              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-content">
                <GraduationCap className="h-4 w-4 text-primary" />
                {title}
              </div>
              <p className="m-0 text-sm leading-6 text-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {planPaymentStep && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm ${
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
                className={`min-h-[444px] rounded-2xl border p-8 shadow-2xl [backface-visibility:hidden] [transform:translateZ(1px)] ${
                  planPaymentStep === "confirm" ? "relative" : "absolute inset-0 pointer-events-none"
                }`}
                style={{
                  background: themeColors.surfaceStrong,
                  borderColor: withBrandOpacity("primary", 0.3),
                }}
              >
                <button
                  type="button"
                  onClick={closePlanPaymentModal}
                  className="absolute right-4 top-4 rounded-full p-2 text-muted transition-colors hover:text-content"
                  aria-label="Close payment modal"
                >
                  <X size={20} />
                </button>

                {pendingPlanData && (
                  <>
                    <div className="mb-6 pr-8">
                      <h2 className="text-xl font-bold text-content">Confirm plan changes</h2>
                      <p className="mt-1 text-sm text-muted">
                        Review the workspace resources before payment.
                      </p>
                    </div>

                    <div className="space-y-6">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-semibold text-content">
                            {pendingPlanData.name} subscription
                          </div>
                          <div className="text-sm text-muted">Billed monthly, starting today</div>
                        </div>
                        <div className="font-semibold text-content">
                          ${parseFloat(pendingPlanData.price || "0").toFixed(2)}
                        </div>
                      </div>

                      <div className="border-t pt-4" style={{ borderColor: themeColors.border }}>
                        <div className="mb-3 font-medium text-content">Plan specifications</div>
                        <ul className="space-y-2 text-sm text-muted">
                          <li className="flex justify-between">
                            <span>CPU Allocation</span>
                            <span className="font-medium text-content">{pendingPlanData.cpu} Cores</span>
                          </li>
                          <li className="flex justify-between">
                            <span>Memory (RAM)</span>
                            <span className="font-medium text-content">{pendingPlanData.ram}</span>
                          </li>
                          <li className="flex justify-between">
                            <span>Dedicated Storage</span>
                            <span className="font-medium text-content">{pendingPlanData.storage}</span>
                          </li>
                        </ul>
                      </div>

                      <div
                        className="flex items-center justify-between border-t pt-4"
                        style={{ borderColor: themeColors.border }}
                      >
                        <div className="font-medium text-content">Payment method</div>
                        <div className="text-sm font-semibold tracking-wide text-muted">BAKONG KHQR</div>
                      </div>

                      <div className="mt-8 flex justify-end gap-3">
                        <button
                          type="button"
                          onClick={closePlanPaymentModal}
                          className="rounded-full border px-6 py-2.5 font-medium text-content transition-colors"
                          style={{
                            borderColor: themeColors.border,
                            background: withThemeOpacity("surface", 0.72),
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={executePlanUpgrade}
                          className="rounded-full px-6 py-2.5 font-semibold text-white shadow-[0_4px_14px_0_rgba(var(--primary-rgb),0.32)] transition-all hover:scale-105 active:scale-95"
                          style={{ background: brandColors.primary }}
                        >
                          Pay now
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div
                className={`min-h-[444px] rounded-2xl border p-8 shadow-2xl [backface-visibility:hidden] [transform:rotateY(180deg)_translateZ(1px)] ${
                  planPaymentStep === "confirm" ? "absolute inset-0 pointer-events-none" : "relative"
                }`}
                style={{
                  background: themeColors.surfaceStrong,
                  borderColor: withBrandOpacity("primary", 0.3),
                }}
              >
                <button
                  type="button"
                  onClick={closePlanPaymentModal}
                  className="absolute right-4 top-4 rounded-full p-2 text-muted transition-colors hover:text-content"
                  aria-label="Close payment modal"
                >
                  <X size={20} />
                </button>

                <div key={planPaymentStep} className="animate-in fade-in zoom-in-95 duration-300">
                  {planPaymentStep === "processing" && (
                    <div className="flex min-h-[380px] flex-col items-center justify-center text-center">
                      <div
                        className="mb-6 h-14 w-14 animate-spin rounded-full border-4"
                        style={{
                          borderColor: withBrandOpacity("primary", 0.2),
                          borderTopColor: brandColors.primary,
                        }}
                      />
                      <h2 className="text-2xl font-bold text-content">Preparing payment</h2>
                      <p className="mt-2 max-w-sm text-sm text-muted">
                        Creating your KHQR payment code. This should only take a moment.
                      </p>
                    </div>
                  )}

                  {planPaymentStep === "qr" && (
                    <div className="flex min-h-[380px] flex-col items-center justify-center text-center">
                      <div className="mb-6 flex w-full items-start justify-between gap-4 pr-9 text-left">
                        <div>
                          <h2 className="text-2xl font-bold text-content">Scan to Upgrade</h2>
                          <p className="mt-1 text-sm text-muted">Scan with your Bakong or ABA app</p>
                        </div>
                        {pendingPlanData && (
                          <div className="shrink-0 text-right">
                            <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
                              Total
                            </div>
                            <div className="text-xl font-bold leading-tight text-content">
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
                            removeQrCodeBehindLogo
                            logoPadding={2}
                            logoPaddingStyle="circle"
                            quietZone={0}
                          />
                        </div>
                      )}
                      <div
                        className="flex items-center gap-3 rounded-full px-5 py-2.5 text-primary"
                        style={{ background: withBrandOpacity("primary", 0.1) }}
                      >
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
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
          setIsPremiumModalOpen(false);
          openPlanPayment("Premium", "8", "8Gi", `${storage}Gi`);
        }}
      />

      {isDowngradeWarningOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
          <div
            className="w-full max-w-md rounded-2xl border p-6 shadow-2xl"
            style={{
              background: themeColors.surfaceStrong,
              borderColor: withBrandOpacity("primary", 0.3),
            }}
          >
            <div
              className="mb-4 flex h-12 w-12 items-center justify-center rounded-full text-primary"
              style={{ background: withBrandOpacity("primary", 0.14) }}
            >
              <AlertTriangle size={24} />
            </div>
            <h2 className="mb-2 text-2xl font-bold text-content">Downgrade current plan?</h2>
            <p className="mb-5 text-sm leading-6 text-muted">
              You are currently on the <strong className="text-content">{currentPlan}</strong> plan
              {currentPeriodEndLabel ? (
                <> until <strong className="text-content">{currentPeriodEndLabel}</strong></>
              ) : null}
              . Downgrading now will switch your workspace to{" "}
              <strong className="text-content">{pendingPlanData?.name}</strong> immediately and remove features from the higher plan.
            </p>
            <div
              className="mb-6 rounded-xl border px-4 py-3 text-sm text-content"
              style={{
                borderColor: withBrandOpacity("primary", 0.2),
                background: withBrandOpacity("primary", 0.08),
              }}
            >
              Paid features such as DB clusters, microservices, analytics, domains, or alerting may become unavailable depending on the lower plan.
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setIsDowngradeWarningOpen(false)}
                className="flex-1 rounded-full px-4 py-2.5 font-semibold text-content transition-colors"
                style={{ background: withThemeOpacity("surface", 0.74) }}
              >
                Keep current plan
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsDowngradeWarningOpen(false);
                  setIsPlanPaymentClosing(false);
                  setPlanPaymentStep("confirm");
                }}
                className="flex-1 rounded-full px-4 py-2.5 font-semibold text-white transition-all hover:scale-105 active:scale-95"
                style={{ background: brandColors.primary }}
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {isSuccessModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
          <div
            className="flex w-full max-w-sm flex-col items-center rounded-2xl border border-green-500/30 p-8 text-center shadow-2xl"
            style={{ background: themeColors.surfaceStrong }}
          >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-500/20">
              <CheckCircle2 className="h-10 w-10 text-green-500" />
            </div>
            <h2 className="mb-2 text-2xl font-bold text-content">Payment Successful!</h2>
            <p className="mb-8 text-sm text-muted">
              Your workspace has been successfully upgraded to the{" "}
              <strong className="text-content">{selectedPlan}</strong> plan.
            </p>
            <button
              type="button"
              onClick={() => setIsSuccessModalOpen(false)}
              className="w-full rounded-full px-5 py-2.5 font-semibold text-white transition-all hover:scale-105 active:scale-95"
              style={{ background: brandColors.primary }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {isFailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
          <div
            className="flex w-full max-w-sm flex-col items-center rounded-2xl border border-red-500/30 p-8 text-center shadow-2xl"
            style={{ background: themeColors.surfaceStrong }}
          >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-500/20">
              <XCircle className="h-10 w-10 text-red-500" />
            </div>
            <h2 className="mb-2 text-2xl font-bold text-content">Payment Failed</h2>
            <p className="mb-8 text-sm text-muted">
              Your payment was rejected or failed. Your workspace plan has not been changed.
            </p>
            <button
              type="button"
              onClick={() => setIsFailModalOpen(false)}
              className="w-full rounded-full px-5 py-2.5 font-semibold text-content transition-colors"
              style={{ background: withThemeOpacity("surface", 0.74) }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
