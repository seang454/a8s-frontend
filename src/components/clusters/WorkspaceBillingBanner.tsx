"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowUpRight, CreditCard } from "lucide-react";

type EntitlementsData = {
  planTier?: string;
  billingStatus?: string;
  maxProjects?: number;
  usedProjects?: number;
  usagePercent?: number;
  canCreateResources?: boolean;
  warningMessage?: string | null;
  currentPeriodEnd?: string | null;
};

export function WorkspaceBillingBanner() {
  const [data, setData] = useState<EntitlementsData | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/workspaces/entitlements", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active && json) setData(json as EntitlementsData);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!data) return null;
  const status = (data.billingStatus || "ACTIVE").toUpperCase();
  const usagePct = data.usagePercent ?? 0;
  const showAlert = status !== "ACTIVE" || usagePct >= 80 || Boolean(data.warningMessage);
  if (!showAlert) return null;

  const isCritical = status === "PAST_DUE" || status === "SUSPENDED" || usagePct >= 100;

  return (
    <div
      className={`rounded-[20px] border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs ${
        isCritical
          ? "border-rose-500/40 bg-rose-500/[0.08] text-rose-700 dark:text-rose-200"
          : "border-amber-500/35 bg-amber-500/[0.08] text-amber-800 dark:text-amber-200"
      }`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <AlertTriangle
          size={16}
          className={isCritical ? "text-rose-500 shrink-0 mt-0.5" : "text-amber-500 shrink-0 mt-0.5"}
        />
        <div className="space-y-0.5">
          <div className="font-bold flex items-center gap-2 flex-wrap">
            <span>
              {data.planTier || "FREE"} Plan · {status}
            </span>
            {typeof data.usedProjects === "number" && typeof data.maxProjects === "number" && (
              <span className="font-mono text-[11px] opacity-85">
                {data.maxProjects < 0
                  ? `(${data.usedProjects} projects · Unlimited)`
                  : `(${data.usedProjects}/${data.maxProjects} projects · ${usagePct}%)`}
              </span>
            )}
          </div>
          {data.warningMessage && <p className="m-0 leading-relaxed opacity-90">{data.warningMessage}</p>}
        </div>
      </div>

      <Link
        href="/upgrade"
        className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold bg-primary text-white hover:opacity-90 transition shrink-0"
      >
        {status === "PAST_DUE" || status === "SUSPENDED" ? (
          <>
            <CreditCard size={13} /> Pay Renewal
          </>
        ) : (
          <>
            <ArrowUpRight size={13} /> Upgrade Plan
          </>
        )}
      </Link>
    </div>
  );
}
