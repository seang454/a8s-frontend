"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ArchitectureSupportMatrix } from "@/components/projects/ArchitectureSupportMatrix";
import { RadioDot, TargetClusterSelector } from "@/components/projects/TargetClusterSelector";
import type { ArchitectureId } from "@/data/projects/project-architecture";
import { PageHeader } from "@/components/ui/page-header";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useWorkspaceEntitlements } from "@/hooks/use-workspace-entitlements";
import {
  canUseFeature,
  featureRequiredPlanLabel,
} from "@/lib/workspace-entitlements-client";
import {
  selectProjectSetupTargetClusterDomain,
  selectProjectSetupTargetClusterMode,
  selectProjectSetupTargetClusterName,
} from "@/store/selectors/project-setup-selectors";
import {
  resetProjectSetupState,
  setProjectSetupDatabaseSetup,
} from "@/store/slices/project-setup-slice";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { cn } from "@/lib/utils";

type NewProjectChoiceId = "monolith" | "microservice" | "database-single" | "database-cluster";

const PROJECT_CHOICES: Array<{
  id: NewProjectChoiceId;
  architecture: ArchitectureId;
  label: string;
  description: string;
}> = [
  {
    id: "monolith",
    architecture: "monolith",
    label: "Monolithic",
    description: "A fast path for a single app, one repo, and one production target.",
  },
  {
    id: "microservice",
    architecture: "microservice",
    label: "Microservice",
    description: "Split services cleanly on a visual canvas with independent releases.",
  },
  {
    id: "database-single",
    architecture: "database",
    label: "Single Database",
    description: "Provision a standalone PostgreSQL, MySQL, MongoDB, or Redis instance.",
  },
  {
    id: "database-cluster",
    architecture: "database",
    label: "Database Cluster",
    description: "Deploy a multi-replica HA database cluster with automated failover.",
  },
];

export function NewProjectPageContent() {
  const { t } = useDashboardI18n();
  const dispatch = useAppDispatch();
  const { data: entitlements } = useWorkspaceEntitlements();
  const targetClusterName = useAppSelector(selectProjectSetupTargetClusterName);
  const targetClusterMode = useAppSelector(selectProjectSetupTargetClusterMode);
  const targetClusterDomain = useAppSelector(selectProjectSetupTargetClusterDomain);

  const [choice, setChoice] = useState<NewProjectChoiceId>("microservice");
  const microservicesUnlocked = canUseFeature(entitlements, "MICROSERVICE_ROUTING");
  const clusterDbUnlocked = canUseFeature(entitlements, "DATABASE_CLUSTER");

  useEffect(() => {
    dispatch(resetProjectSetupState());
  }, [dispatch]);

  const effectiveChoice: NewProjectChoiceId = useMemo(() => {
    if (entitlements && choice === "microservice" && !microservicesUnlocked) {
      return "monolith";
    }
    if (entitlements && choice === "database-cluster" && !clusterDbUnlocked) {
      return "database-single";
    }
    return choice;
  }, [entitlements, choice, microservicesUnlocked, clusterDbUnlocked]);

  const selectedChoice = useMemo(
    () => PROJECT_CHOICES.find((item) => item.id === effectiveChoice) ?? PROJECT_CHOICES[1],
    [effectiveChoice],
  );

  const nextStepHref = useMemo(() => {
    if (effectiveChoice === "monolith") {
      return "/project/new/import?architecture=monolith";
    }
    if (effectiveChoice === "database-single") {
      return "/project/new/setup?architecture=database&mode=single";
    }
    if (effectiveChoice === "database-cluster") {
      return "/project/new/setup?architecture=database&mode=cluster";
    }
    return "/project/new/setup?architecture=microservice";
  }, [effectiveChoice]);

  const targetSummaryLabel =
    targetClusterMode === "PLATFORM_QUOTA" || !targetClusterName
      ? "A8S Shared Platform Cluster (Quota)"
      : targetClusterName;

  const workloadKind =
    effectiveChoice === "database-single"
      ? "database"
      : effectiveChoice === "database-cluster"
        ? "database-cluster"
        : effectiveChoice;

  const selectChoice = (id: NewProjectChoiceId) => {
    setChoice(id);
    if (id === "database-single") {
      dispatch(setProjectSetupDatabaseSetup({ deploymentMode: "single-instance" }));
    } else if (id === "database-cluster") {
      dispatch(setProjectSetupDatabaseSetup({ deploymentMode: "cluster" }));
    }
  };

  return (
    <section className="mx-auto grid w-full max-w-[1180px] gap-7">
      <div className="flex items-start gap-4">
        <Link
          className="a8s-btn-glass size-9 shrink-0 p-0 no-underline"
          href="/dashboard"
          aria-label={t("Back to projects")}
        >
          <ArrowLeft size={16} />
        </Link>
        <PageHeader
          className="flex-1"
          title={t("New Project")}
          description={t("Choose what to deploy and where it should run. You configure the details next.")}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid min-w-0 grid-cols-1 gap-7">
          <section className="grid grid-cols-1 gap-3.5">
            <h3 className="m-0 text-[15px] font-semibold text-content">
              {t("What are you deploying?")}
            </h3>
            <div
              role="radiogroup"
              aria-label={t("What are you deploying?")}
              className="a8s-glass-card overflow-hidden rounded-2xl"
            >
              {PROJECT_CHOICES.map((option) => {
                const active = option.id === effectiveChoice;
                const locked =
                  (option.id === "microservice" && entitlements !== null && !microservicesUnlocked) ||
                  (option.id === "database-cluster" && entitlements !== null && !clusterDbUnlocked);

                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={locked}
                    onClick={() => selectChoice(option.id)}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-4 border-0 border-b border-solid border-(--app-border) bg-transparent px-5 py-4 text-left transition-colors last:border-b-0 disabled:cursor-not-allowed",
                      active ? "bg-(--app-surface-strong)" : "enabled:hover:bg-(--glass-tray-bg)",
                    )}
                  >
                    <RadioDot checked={active} />
                    <span className={cn("grid min-w-0 flex-1 gap-0.5", locked && "opacity-60")}>
                      <span className="text-[13.5px] font-medium text-content">{t(option.label)}</span>
                      <span className="text-[13px] leading-relaxed text-muted">{t(option.description)}</span>
                    </span>
                    {locked ? (
                      <span className="shrink-0 rounded-full bg-(--app-surface-strong) px-2.5 py-1 text-xs font-medium text-soft">
                        {option.id === "microservice"
                          ? t(featureRequiredPlanLabel("MICROSERVICE_ROUTING"))
                          : t(featureRequiredPlanLabel("DATABASE_CLUSTER"))}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="grid grid-cols-1 gap-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="m-0 text-[15px] font-semibold text-content">
                {t("Where should it run?")}
              </h3>
              <Link
                href="/clusters"
                className="text-[13px] font-medium text-primary no-underline hover:underline"
              >
                {t("Buy / Connect Cluster")}
              </Link>
            </div>
            <TargetClusterSelector variant="panel" workloadKind={workloadKind} />
          </section>
        </div>

        <aside className="a8s-glass-card grid gap-5 rounded-2xl p-5 lg:sticky lg:top-[calc(var(--a8s-bar-h,0px)+16px)] lg:max-h-[calc(100dvh-var(--a8s-bar-h,0px)-32px)] lg:overflow-y-auto">
          <dl className="m-0 grid gap-4">
            <div>
              <dt className="text-xs text-muted">{t("Workload")}</dt>
              <dd className="m-0 mt-0.5 text-[15px] font-semibold text-content">{t(selectedChoice.label)}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted">{t("Target cluster")}</dt>
              <dd className="m-0 mt-0.5 text-[13.5px] font-medium text-content [overflow-wrap:anywhere]">
                {t(targetSummaryLabel)}
                {targetClusterDomain && targetClusterMode !== "PLATFORM_QUOTA" ? (
                  <span className="block font-normal text-muted">*.{targetClusterDomain}</span>
                ) : null}
              </dd>
            </div>
          </dl>
          <div className="border-t border-(--app-border) pt-5">
            <ArchitectureSupportMatrix
              architecture={selectedChoice.architecture}
              groupIndex={effectiveChoice === "database-cluster" ? 1 : 0}
            />
          </div>
          <Link
            className="a8s-btn-primary h-10 w-full px-4 text-[13.5px] no-underline"
            href={nextStepHref}
            prefetch={false}
            onClick={() => {
              if (effectiveChoice === "database-single") {
                dispatch(setProjectSetupDatabaseSetup({ deploymentMode: "single-instance" }));
              } else if (effectiveChoice === "database-cluster") {
                dispatch(setProjectSetupDatabaseSetup({ deploymentMode: "cluster" }));
              }
            }}
          >
            {t("Continue to Setup")}
          </Link>
        </aside>
      </div>
    </section>
  );
}
