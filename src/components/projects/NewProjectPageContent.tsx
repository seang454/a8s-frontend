"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Blocks, Check, Cloud, Database, HardDrive, Layers3, Workflow } from "lucide-react";
import { ArchitectureSupportMatrix } from "@/components/projects/ArchitectureSupportMatrix";
import { TargetClusterSelector } from "@/components/projects/TargetClusterSelector";
import type { ArchitectureId } from "@/data/projects/project-architecture";
import { getResponsiveTitleTypography } from "@/styles/typography";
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

type NewProjectChoiceId = "monolith" | "microservice" | "database-single" | "database-cluster";

const PROJECT_CHOICES: Array<{
  id: NewProjectChoiceId;
  architecture: ArchitectureId;
  label: string;
  kicker: string;
  description: string;
  highlights: string[];
  icon: typeof Blocks;
  tone: string;
}> = [
  {
    id: "monolith",
    architecture: "monolith",
    label: "Monolithic",
    kicker: "Unified architecture",
    description: "A fast path for a single app, one repo, and one production target.",
    highlights: ["One deployable service", "Simple release flow", "Great for MVPs"],
    icon: Blocks,
    tone: "#ff8a45",
  },
  {
    id: "microservice",
    architecture: "microservice",
    label: "Microservice",
    kicker: "Recommended pattern",
    description: "Split services cleanly on a visual canvas with independent releases.",
    highlights: ["Visual service canvas", "Multiple services", "Independent releases"],
    icon: Workflow,
    tone: "var(--primary)",
  },
  {
    id: "database-single",
    architecture: "database",
    label: "Single Database",
    kicker: "Managed single instance",
    description: "Provision a standalone PostgreSQL, MySQL, MongoDB, or Redis instance.",
    highlights: ["Fast setup", "TLS & backups", "Ideal for dev & single-node apps"],
    icon: HardDrive,
    tone: "#0ea5e9",
  },
  {
    id: "database-cluster",
    architecture: "database",
    label: "Database Cluster",
    kicker: "High availability HA",
    description: "Deploy a multi-replica HA database cluster with automated failover.",
    highlights: ["Multi-replica HA", "Automated failover", "Production data layer"],
    icon: Layers3,
    tone: "#10b981",
  },
];

export function NewProjectPageContent() {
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

  return (
    <section className="grid gap-5 w-full">
      <div className="a8s-glass-card rounded-[24px] p-6 grid gap-2.5">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <Link
              className="a8s-btn-glass w-9 h-9 shrink-0 no-underline rounded-full"
              href="/dashboard"
              aria-label="Back to projects"
            >
              <ArrowLeft size={16} />
            </Link>
            <h1
              className="type-title m-0"
              style={{
                color: "var(--dashboard-text)",
                fontSize: "var(--type-size-title)",
                lineHeight: 1.18,
                letterSpacing: "-0.025em",
              }}
            >
              New Project
            </h1>
          </div>
        </div>

        <p
          className="type-body m-0 max-w-2xl text-sm"
          style={{ color: "var(--dashboard-muted)" }}
        >
          1. Choose what you want to deploy &nbsp;&middot;&nbsp; 2. Pick your target Kubernetes cluster (A8S Shared Quota, Bought Dedicated, or Imported / BYOC).
        </p>
      </div>

      {/* Step 1: 4 Workload Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {PROJECT_CHOICES.map((option) => {
          const active = option.id === effectiveChoice;
          const locked =
            (option.id === "microservice" && entitlements !== null && !microservicesUnlocked) ||
            (option.id === "database-cluster" && entitlements !== null && !clusterDbUnlocked);
          const Icon = option.icon;

          return (
            <button
              className={`a8s-glass-card grid gap-3.5 rounded-[24px] p-5 text-left transition-all ${
                active
                  ? "a8s-card-selected"
                  : "hover:border-primary/40"
              }`}
              key={option.id}
              type="button"
              disabled={locked}
              onClick={() => {
                if (locked) return;
                setChoice(option.id);
                if (option.id === "database-single") {
                  dispatch(setProjectSetupDatabaseSetup({ deploymentMode: "single-instance" }));
                } else if (option.id === "database-cluster") {
                  dispatch(setProjectSetupDatabaseSetup({ deploymentMode: "cluster" }));
                }
              }}
              style={{
                cursor: locked ? "not-allowed" : "pointer",
                opacity: locked ? 0.58 : 1,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  className={`w-11 h-11 grid rounded-[14px] ${active ? "bg-primary text-white" : "a8s-glass-tray text-primary"}`}
                  style={{
                    placeItems: "center",
                    flexShrink: 0,
                  }}
                >
                  <Icon size={20} />
                </span>

                {locked ? (
                  <span className="a8s-glass-tray inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase text-muted">
                    {option.id === "microservice"
                      ? featureRequiredPlanLabel("MICROSERVICE_ROUTING")
                      : featureRequiredPlanLabel("DATABASE_CLUSTER")}
                  </span>
                ) : active ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold uppercase text-white">
                    <Check size={11} />
                    Selected
                  </span>
                ) : null}
              </div>

              <div className="grid gap-1.5">
                <span className="text-[15px] font-bold text-content">{option.label}</span>
                <span
                  className="text-[11px] font-bold uppercase tracking-[0.08em]"
                  style={{ color: active ? "var(--primary)" : "var(--dashboard-muted)" }}
                >
                  {option.kicker}
                </span>
                <p className="text-[13px] m-0 leading-relaxed text-muted">
                  {option.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Step 2: Unified Multi-Cluster Target Picker */}
      <TargetClusterSelector variant="panel" workloadKind={workloadKind} />

      {/* Sticky Action Bar: Deploying X -> Cluster Y */}
      <div className="a8s-glass-card flex items-center justify-between gap-4 flex-wrap rounded-[24px] px-6 py-4.5">
        <div className="grid gap-1 min-w-0">
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
            Ready to configure
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[15px] font-bold text-content">{selectedChoice.label}</span>
            <ArrowRight size={14} className="text-muted" />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 border border-primary/25 px-3 py-0.5 text-xs font-semibold text-primary">
              <Cloud size={12} />
              {targetSummaryLabel}
              {targetClusterDomain && targetClusterMode !== "PLATFORM_QUOTA"
                ? ` (*.${targetClusterDomain})`
                : ""}
            </span>
          </div>
          <span className="text-[13px] text-muted">
            {selectedChoice.highlights.join(" · ")}
          </span>
        </div>

        <Link
          className="a8s-btn-primary min-h-11 px-5 no-underline text-sm font-semibold"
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
          Continue to Setup
          <ArrowRight size={15} />
        </Link>
      </div>

      <ArchitectureSupportMatrix architecture={selectedChoice.architecture} />
    </section>
  );
}
