"use client";

import type { CSSProperties } from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Blocks,
  Check,
  ChevronDown,
  HardDrive,
  Layers3,
  LoaderCircle,
  Server,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { borderRadius } from "@/styles/border";
import { getResponsiveTitleTypography, typography } from "@/styles/typography";

type DatabaseEngineId = "mongodb" | "postgresql" | "mysql";
type DatabaseDeploymentMode = "single-instance" | "cluster";
type DatabaseSetupStage = "database" | "configure" | "review" | "done";

type DatabaseEngineOption = {
  id: DatabaseEngineId;
  label: string;
  shortLabel: string;
  accent: string;
  description: string;
  versions: string[];
  available?: boolean;
};

type DatabaseDeploymentOption = {
  id: DatabaseDeploymentMode;
  label: string;
  description: string;
  helper: string;
  icon: typeof HardDrive;
  available?: boolean;
};

type DatabaseDeployStatus = "idle" | "loading" | "success" | "error";

type DatabaseDeploymentResponse = {
  id: string;
  releaseName: string;
  namespace: string;
  engine: string;
  deploymentMode: string;
  projectName: string;
  databaseName: string;
  username: string;
  version: string;
  storageSize: string;
  storageClassName: string | null;
  environment: string | null;
  status: string;
  statusMessage: string | null;
  serviceName: string | null;
  serviceHost: string | null;
  servicePort: number | null;
  authSecretName: string | null;
  tlsSecretName: string | null;
  tlsEnabled: boolean;
  requireSsl: boolean;
  networkPolicyEnabled: boolean;
  createdAt: string;
  updatedAt: string;
};

const databaseEngineOptions: DatabaseEngineOption[] = [
  {
    id: "mongodb",
    label: "MongoDB",
    shortLabel: "MG",
    accent: "#22c55e",
    description: "Document storage with flexible schema support.",
    versions: ["7.0", "6.0"],
    available: false,
  },
  {
    id: "postgresql",
    label: "PostgreSQL",
    shortLabel: "PG",
    accent: "#60a5fa",
    description: "Relational engine for structured production workloads.",
    versions: ["16", "15"],
  },
  {
    id: "mysql",
    label: "MySQL",
    shortLabel: "MY",
    accent: "#f59e0b",
    description: "Familiar relational option for app-ready deployments.",
    versions: ["8.0", "8.4"],
  },
];

const deploymentModeOptions: DatabaseDeploymentOption[] = [
  {
    id: "single-instance",
    label: "Single instance",
    description: "Dev & staging use. One pod, one PVC.",
    helper: "Simple, lower-cost footprint for smaller environments.",
    icon: HardDrive,
    available: true,
  },
  {
    id: "cluster",
    label: "Cluster",
    description: "HA with primary replicas and auto-failover.",
    helper: "Best for resilient production-grade database setups.",
    icon: Blocks,
    available: false,
  },
];

const stepItems = [
  { number: 1, label: "Type" },
  { number: 2, label: "Database" },
  { number: 3, label: "Configure" },
  { number: 4, label: "Review" },
] as const;

const controlSurfaceStyle: CSSProperties = {
  minHeight: 52,
  width: "100%",
  padding: "0 14px",
  borderRadius: borderRadius.lg,
  border: "1px solid var(--dashboard-border)",
  background:
    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
  color: "var(--dashboard-text)",
  outline: "none",
  boxSizing: "border-box",
  ...typography.body,
};

const fieldLabelStyle: CSSProperties = {
  ...typography.caption,
  color: "var(--dashboard-muted)",
  textTransform: "uppercase",
  letterSpacing: "0.08em",
};

function StepRail({ currentStep }: { currentStep: number }) {
  return (
    <div
      className="flex w-full flex-wrap items-center justify-center gap-y-3"
      style={{
        columnGap: 0,
      }}
    >
      {stepItems.map((step, index) => {
        const isComplete = step.number < currentStep;
        const isCurrent = step.number === currentStep;
        const isUpcoming = step.number > currentStep;

        return (
          <div
            key={step.number}
            className="flex items-center"
            style={{
              minWidth: "fit-content",
            }}
          >
            <div
              className="grid gap-2 justify-items-center"
              style={{
                minWidth: 74,
              }}
            >
              <span
                className="inline-flex items-center justify-center"
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: borderRadius.circle,
                  border: `1px solid ${
                    isComplete || isCurrent
                      ? "color-mix(in srgb, var(--dashboard-accent) 50%, var(--dashboard-border) 50%)"
                      : "var(--dashboard-border)"
                  }`,
                  background:
                    isComplete || isCurrent
                      ? "var(--dashboard-accent-soft)"
                      : "transparent",
                  color:
                    isComplete || isCurrent
                      ? "var(--dashboard-accent)"
                      : "var(--dashboard-muted)",
                  ...typography.caption,
                  fontWeight: 700,
                }}
              >
                {step.number}
              </span>
              <span
                style={{
                  ...typography.caption,
                  color:
                    isComplete || isCurrent
                      ? "var(--dashboard-accent)"
                      : "var(--dashboard-muted)",
                  opacity: isUpcoming ? 0.82 : 1,
                }}
              >
                {step.label}
              </span>
            </div>

            {index < stepItems.length - 1 ? (
              <span
                aria-hidden="true"
                style={{
                  width: "clamp(30px, 5vw, 56px)",
                  height: 1,
                  background:
                    step.number < currentStep
                      ? "color-mix(in srgb, var(--dashboard-accent) 72%, transparent)"
                      : "var(--dashboard-border)",
                  display: "block",
                  marginInline: 8,
                }}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function EngineBadge({
  engine,
  size = "regular",
}: {
  engine: DatabaseEngineOption;
  size?: "regular" | "large";
}) {
  const dimension = size === "large" ? 44 : 38;

  return (
    <span
      aria-hidden="true"
      className="inline-flex items-center justify-center"
      style={{
        width: dimension,
        height: dimension,
        borderRadius: borderRadius.lg,
        background: `color-mix(in srgb, ${engine.accent} 18%, var(--dashboard-panel) 82%)`,
        border: `1px solid color-mix(in srgb, ${engine.accent} 42%, var(--dashboard-border) 58%)`,
        color: engine.accent,
        ...typography.caption,
        fontWeight: 800,
        letterSpacing: "0.06em",
      }}
    >
      {engine.shortLabel}
    </span>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-2.5">
      <span style={fieldLabelStyle}>{label}</span>
      {children}
    </label>
  );
}

function DatabaseSelectionCard({
  option,
  selected,
  disabled,
  onSelect,
}: {
  option: DatabaseDeploymentOption;
  selected: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  const Icon = option.icon;

  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      className="grid gap-3 text-left"
      style={{
        width: "100%",
        padding: "16px 16px 14px",
        borderRadius: borderRadius.lg,
        border: `1px solid ${
          selected
            ? "color-mix(in srgb, var(--dashboard-accent) 38%, var(--dashboard-border) 62%)"
            : "var(--dashboard-border)"
        }`,
        background: selected
          ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 72%, var(--dashboard-panel) 28%) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)"
          : "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 86%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
        boxShadow: selected
          ? "0 14px 30px color-mix(in srgb, var(--dashboard-shadow) 48%, transparent)"
          : "none",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.58 : 1,
      }}
    >
      <div className="flex items-start gap-3">
        <span
          className="inline-flex items-center justify-center"
          style={{
            width: 40,
            height: 40,
            borderRadius: borderRadius.lg,
            border: `1px solid ${
              selected
                ? "color-mix(in srgb, var(--dashboard-accent) 28%, transparent)"
                : "var(--dashboard-border)"
            }`,
            background: selected
              ? "var(--dashboard-accent-soft)"
              : "var(--dashboard-panel)",
            color: selected
              ? "var(--dashboard-accent)"
              : "var(--dashboard-muted-strong)",
            flexShrink: 0,
          }}
        >
          <Icon size={18} />
        </span>

        <div className="grid gap-1.5">
          <div className="flex items-center gap-2">
            <span
              style={{
                ...typography.bodyStrong,
                color: "var(--dashboard-text)",
                fontSize: 18,
              }}
            >
              {option.label}
            </span>

            {selected ? (
              <span
                className="inline-flex items-center justify-center"
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: borderRadius.circle,
                  background: "var(--dashboard-accent)",
                  color: "#fff7ed",
                  flexShrink: 0,
                }}
              >
                <Check size={12} />
              </span>
            ) : disabled ? (
              <span
                className="inline-flex items-center justify-center"
                style={{
                  minHeight: 20,
                  padding: "0 8px",
                  borderRadius: borderRadius.pill,
                  background: "var(--dashboard-panel)",
                  border: "1px solid var(--dashboard-border)",
                  color: "var(--dashboard-muted)",
                  ...typography.caption,
                }}
              >
                Soon
              </span>
            ) : null}
          </div>

          <span
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-muted-strong)",
            }}
          >
            {option.description}
          </span>
        </div>
      </div>

      <span
        style={{
          ...typography.caption,
          color: "var(--dashboard-muted)",
        }}
      >
        {option.helper}
      </span>
    </button>
  );
}

function DatabaseStagePanel({
  engine,
  onEngineChange,
  deploymentMode,
  onDeploymentModeChange,
  onContinue,
}: {
  engine: DatabaseEngineId;
  onEngineChange: (value: DatabaseEngineId) => void;
  deploymentMode: DatabaseDeploymentMode;
  onDeploymentModeChange: (value: DatabaseDeploymentMode) => void;
  onContinue: () => void;
}) {
  const selectedEngine =
    databaseEngineOptions.find((option) => option.id === engine) ??
    databaseEngineOptions[0];

  return (
    <div className="grid gap-5">
      <div className="grid gap-1.5">
        <h2
          style={{
            ...typography.subtitle,
            margin: 0,
            color: "var(--dashboard-text)",
            fontSize: "clamp(24px, 2.5vw, 30px)",
            lineHeight: 1.14,
            fontWeight: 800,
          }}
        >
          Choose your database
        </h2>
        <p
          style={{
            ...typography.bodySm,
            margin: 0,
            color: "var(--dashboard-muted)",
          }}
        >
          Select a database engine and deployment mode.
        </p>
      </div>

      <div
        className="grid gap-4 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
        style={{
          padding: "20px",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
        }}
      >
        <div
          className="grid gap-x-5 gap-y-4"
          style={{
            gridTemplateColumns: "minmax(96px, 126px) minmax(0, 1fr)",
          }}
        >
          <div
            className="flex items-center"
            style={{
              minHeight: 52,
            }}
          >
            <span
              style={{
                ...typography.bodyStrong,
                color: "var(--dashboard-text)",
              }}
            >
              Engine
            </span>
          </div>

          <div
            className="relative flex items-center gap-3"
            style={{
              ...controlSurfaceStyle,
              paddingRight: 44,
            }}
          >
            <EngineBadge engine={selectedEngine} size="regular" />
            <select
              aria-label="Database engine"
              value={engine}
              onChange={(event) =>
                onEngineChange(event.target.value as DatabaseEngineId)
              }
              style={{
                appearance: "none",
                background: "transparent",
                border: "none",
                color: "var(--dashboard-text)",
                width: "100%",
                paddingRight: 16,
                outline: "none",
                ...typography.bodyStrong,
                fontSize: 17,
              }}
            >
              {databaseEngineOptions.map((option) => (
                <option
                  key={option.id}
                  value={option.id}
                  disabled={option.available === false}
                >
                  {option.label}
                </option>
              ))}
            </select>

            <ChevronDown
              aria-hidden="true"
              size={18}
              style={{
                position: "absolute",
                right: 14,
                color: "var(--dashboard-muted)",
                pointerEvents: "none",
              }}
            />
          </div>
        </div>

        <div className="grid gap-3.5">
          <span style={fieldLabelStyle}>Deployment mode</span>

          <div
            className="grid gap-4"
            style={{
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
            }}
          >
            {deploymentModeOptions.map((option) => (
              <DatabaseSelectionCard
                key={option.id}
                option={option}
                selected={option.id === deploymentMode}
                disabled={option.available === false}
                onSelect={() => onDeploymentModeChange(option.id)}
              />
            ))}
          </div>
        </div>

        <div
          className="grid gap-3 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
          style={{
            padding: "16px 18px",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 48%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
          }}
        >
          <div className="flex items-start gap-3">
            <EngineBadge engine={selectedEngine} size="regular" />
            <div className="grid gap-1">
              <span
                style={{
                  ...typography.bodyStrong,
                  color: "var(--dashboard-text)",
                  fontSize: 17,
                }}
              >
                {selectedEngine.label}
              </span>
              <span
                style={{
                  ...typography.bodySm,
                  color: "var(--dashboard-muted)",
                }}
              >
                {selectedEngine.description}
              </span>
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onContinue}
        className="inline-flex min-h-13 items-center justify-center gap-2 border-0"
        style={{
          width: "100%",
          minHeight: 48,
          borderRadius: borderRadius.lg,
          color: "#fff7ed",
          backgroundImage:
            "linear-gradient(135deg, var(--primary), var(--secondary))",
          boxShadow: "0 12px 24px rgb(255 106 24 / 0.18)",
          cursor: "pointer",
          ...typography.button,
          fontWeight: 700,
        }}
      >
        Continue
      </button>
    </div>
  );
}

function ConfigureStagePanel({
  engine,
  deploymentMode,
  projectName,
  onProjectNameChange,
  databaseName,
  onDatabaseNameChange,
  version,
  onVersionChange,
  storageSize,
  onStorageSizeChange,
  onBack,
  onContinue,
}: {
  engine: DatabaseEngineId;
  deploymentMode: DatabaseDeploymentMode;
  projectName: string;
  onProjectNameChange: (value: string) => void;
  databaseName: string;
  onDatabaseNameChange: (value: string) => void;
  version: string;
  onVersionChange: (value: string) => void;
  storageSize: string;
  onStorageSizeChange: (value: string) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const selectedEngine =
    databaseEngineOptions.find((option) => option.id === engine) ??
    databaseEngineOptions[0];

  const selectedMode =
    deploymentModeOptions.find((option) => option.id === deploymentMode) ??
    deploymentModeOptions[1];

  const canContinue =
    projectName.trim().length > 0 &&
    databaseName.trim().length > 0 &&
    storageSize.trim().length > 0;

  return (
    <div className="grid gap-5">
      <div className="grid gap-1.5">
        <h2
          style={{
            ...typography.subtitle,
            margin: 0,
            color: "var(--dashboard-text)",
            fontSize: "clamp(24px, 2.5vw, 30px)",
            lineHeight: 1.14,
            fontWeight: 800,
          }}
        >
          Configure your database
        </h2>
        <p
          style={{
            ...typography.bodySm,
            margin: 0,
            color: "var(--dashboard-muted)",
          }}
        >
          Set the project name, database name, version, and storage plan.
        </p>
      </div>

      <div
        className="grid gap-4 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
        style={{
          padding: "16px 18px",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
        }}
      >
        <div className="flex flex-wrap items-center gap-3">
          <EngineBadge engine={selectedEngine} size="regular" />
          <span
            className="inline-flex items-center justify-center"
            style={{
              minHeight: 32,
              padding: "0 12px",
              borderRadius: borderRadius.pill,
              background: "var(--dashboard-panel)",
              border: "1px solid var(--dashboard-border)",
              color: "var(--dashboard-text)",
              ...typography.caption,
            }}
          >
            {selectedEngine.label}
          </span>
          <span
            className="inline-flex items-center justify-center"
            style={{
              minHeight: 32,
              padding: "0 12px",
              borderRadius: borderRadius.pill,
              background: "var(--dashboard-panel)",
              border: "1px solid var(--dashboard-border)",
              color: "var(--dashboard-text)",
              ...typography.caption,
            }}
          >
            {selectedMode.label}
          </span>
        </div>
      </div>

      <div
        className="grid gap-4"
        style={{
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
        }}
      >
        <Field label="Project name">
          <input
            type="text"
            value={projectName}
            onChange={(event) => onProjectNameChange(event.target.value)}
            placeholder="data-platform"
            style={controlSurfaceStyle}
          />
        </Field>

        <Field label="Database name">
          <input
            type="text"
            value={databaseName}
            onChange={(event) => onDatabaseNameChange(event.target.value)}
            placeholder="app_primary"
            style={controlSurfaceStyle}
          />
        </Field>

        <Field label="Version">
          <select
            value={version}
            onChange={(event) => onVersionChange(event.target.value)}
            style={controlSurfaceStyle}
          >
            {selectedEngine.versions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Storage">
          <input
            type="text"
            value={storageSize}
            onChange={(event) => onStorageSizeChange(event.target.value)}
            placeholder="100Gi"
            style={controlSurfaceStyle}
          />
        </Field>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-12 items-center justify-center gap-2"
          style={{
            padding: "0 16px",
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
            color: "var(--dashboard-text)",
            cursor: "pointer",
            ...typography.button,
          }}
        >
          <ArrowLeft size={16} />
          Back
        </button>

        <button
          type="button"
          onClick={onContinue}
          disabled={!canContinue}
          className="inline-flex min-h-12 items-center justify-center gap-2 border-0"
          style={{
            padding: "0 18px",
            borderRadius: borderRadius.lg,
            color: "#fff7ed",
            backgroundImage: canContinue
              ? "linear-gradient(135deg, var(--primary), var(--secondary))"
              : "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-muted) 42%, var(--dashboard-border) 58%), color-mix(in srgb, var(--dashboard-muted) 36%, var(--dashboard-border) 64%))",
            boxShadow: canContinue
              ? "0 12px 24px rgb(255 106 24 / 0.18)"
              : "none",
            cursor: canContinue ? "pointer" : "not-allowed",
            ...typography.button,
            fontWeight: 700,
          }}
        >
          Continue
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}

function ReviewStagePanel({
  engine,
  deploymentMode,
  projectName,
  databaseName,
  version,
  storageSize,
  isDeploying,
  onBack,
  onDeploy,
}: {
  engine: DatabaseEngineId;
  deploymentMode: DatabaseDeploymentMode;
  projectName: string;
  databaseName: string;
  version: string;
  storageSize: string;
  isDeploying: boolean;
  onBack: () => void;
  onDeploy: () => void;
}) {
  const selectedEngine =
    databaseEngineOptions.find((option) => option.id === engine) ??
    databaseEngineOptions[0];

  const selectedMode =
    deploymentModeOptions.find((option) => option.id === deploymentMode) ??
    deploymentModeOptions[1];

  const summaryItems = [
    ["Engine", selectedEngine.label],
    ["Deployment mode", selectedMode.label],
    ["Project name", projectName],
    ["Database name", databaseName],
    ["Version", version],
    ["Storage", storageSize],
  ];

  return (
    <div className="grid gap-5">
      <div className="grid gap-1.5">
        <h2
          style={{
            ...typography.subtitle,
            margin: 0,
            color: "var(--dashboard-text)",
            fontSize: "clamp(24px, 2.5vw, 30px)",
            lineHeight: 1.14,
            fontWeight: 800,
          }}
        >
          Review your setup
        </h2>
        <p
          style={{
            ...typography.bodySm,
            margin: 0,
            color: "var(--dashboard-muted)",
          }}
        >
          Double-check the database engine, topology, and starter configuration.
        </p>
      </div>

      <div
        className="grid gap-4"
        style={{
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 250px), 1fr))",
        }}
      >
        <div
          className="grid gap-4 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
          style={{
            padding: "18px",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 42%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
          }}
        >
          <div className="flex items-start gap-3">
            <EngineBadge engine={selectedEngine} size="large" />
            <div className="grid gap-1">
              <span
                style={{
                  ...typography.bodyStrong,
                  color: "var(--dashboard-text)",
                  fontSize: 18,
                }}
              >
                {projectName}
              </span>
              <span
                style={{
                  ...typography.bodySm,
                  color: "var(--dashboard-muted-strong)",
                }}
              >
                {databaseName}
              </span>
            </div>
          </div>

          <p
            style={{
              ...typography.bodySm,
              margin: 0,
              color: "var(--dashboard-muted)",
            }}
          >
            {selectedEngine.description}
          </p>
        </div>

        <div
          className="grid gap-3 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
          style={{
            padding: "18px",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
          }}
        >
          {summaryItems.map(([label, value]) => (
            <div
              key={label}
              className="flex items-center justify-between gap-4"
              style={{
                paddingBottom: 12,
                borderBottom: "1px solid var(--dashboard-border-soft)",
              }}
            >
              <span style={fieldLabelStyle}>{label}</span>
              <span
                style={{
                  ...typography.bodySm,
                  color: "var(--dashboard-text)",
                  textAlign: "right",
                }}
              >
                {value}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div
        className="grid gap-2 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
          style={{
            padding: "16px 18px",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
          }}
      >
        <span
          style={{
            ...typography.bodyStrong,
            color: "var(--dashboard-text)",
            fontSize: 18,
          }}
        >
          Ready to deploy
        </span>
        <p
          style={{
            ...typography.bodySm,
            margin: 0,
            color: "var(--dashboard-muted)",
          }}
        >
          This will send the selected single-instance database setup to the backend, deploy it into your workspace namespace, and wait for a success or failure result.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-12 items-center justify-center gap-2"
          style={{
            padding: "0 16px",
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
            color: "var(--dashboard-text)",
            cursor: "pointer",
            ...typography.button,
          }}
        >
          <ArrowLeft size={16} />
          Back
        </button>

        <button
          type="button"
          onClick={onDeploy}
          disabled={isDeploying}
          className="inline-flex min-h-12 items-center justify-center gap-2 border-0"
          style={{
            padding: "0 18px",
            borderRadius: borderRadius.lg,
            color: "#fff7ed",
            backgroundImage: isDeploying
              ? "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-muted) 42%, var(--dashboard-border) 58%), color-mix(in srgb, var(--dashboard-muted) 36%, var(--dashboard-border) 64%))"
              :
              "linear-gradient(135deg, var(--primary), var(--secondary))",
            boxShadow: isDeploying ? "none" : "0 12px 24px rgb(255 106 24 / 0.18)",
            cursor: isDeploying ? "wait" : "pointer",
            ...typography.button,
            fontWeight: 700,
          }}
        >
          {isDeploying ? (
            <>
              <LoaderCircle size={16} className="animate-spin" />
              Deploying...
            </>
          ) : (
            <>
              <Layers3 size={16} />
              Deploy Database
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function DeploymentStatusPanel({
  deployStatus,
  deployResponse,
  deployErrorMessage,
  onReviewAgain,
  onStartOver,
}: {
  deployStatus: DatabaseDeployStatus;
  deployResponse: DatabaseDeploymentResponse | null;
  deployErrorMessage: string | null;
  onReviewAgain: () => void;
  onStartOver: () => void;
}) {
  const isLoading = deployStatus === "loading";
  const isSuccess = deployStatus === "success" && deployResponse;
  const statusItems = deployResponse
    ? [
        ["Release", deployResponse.releaseName],
        ["Namespace", deployResponse.namespace],
        ["Service", deployResponse.serviceName || "Pending"],
        ["Host", deployResponse.serviceHost || "Pending"],
        ["Port", deployResponse.servicePort?.toString() || "Pending"],
        ["Auth secret", deployResponse.authSecretName || "Pending"],
        ["TLS", deployResponse.tlsEnabled ? "Enabled" : "Disabled"],
      ]
    : [];

  return (
    <div className="grid gap-5">
      <div
        className="inline-flex items-center justify-center"
        style={{
          width: 60,
          height: 60,
          borderRadius: borderRadius.circle,
          background: isSuccess
            ? "var(--dashboard-accent-soft)"
            : isLoading
              ? "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)"
              : "color-mix(in srgb, #ef4444 16%, var(--dashboard-panel) 84%)",
          color: isSuccess
            ? "var(--dashboard-accent)"
            : isLoading
              ? "var(--dashboard-text)"
              : "#ef4444",
        }}
      >
        {isSuccess ? (
          <Check size={26} />
        ) : isLoading ? (
          <LoaderCircle size={26} className="animate-spin" />
        ) : (
          <AlertCircle size={26} />
        )}
      </div>

      <div className="grid gap-1.5">
        <h2
          style={{
            ...typography.subtitle,
            margin: 0,
            color: "var(--dashboard-text)",
            fontSize: "clamp(24px, 2.5vw, 30px)",
            lineHeight: 1.14,
            fontWeight: 800,
          }}
        >
          {isSuccess
            ? "Database deployed"
            : isLoading
              ? "Deploying database"
              : "Database deployment failed"}
        </h2>
        <p
          style={{
            ...typography.body,
            margin: 0,
            color: "var(--dashboard-muted)",
          }}
        >
          {isSuccess
            ? "The backend accepted the request, finished the Helm release, and returned the deployment details below."
            : isLoading
              ? "The backend is cloning the chart repo, rendering Helm values, and waiting for Kubernetes readiness."
              : deployErrorMessage || "The database deployment did not complete successfully."}
        </p>
      </div>

      {isLoading && deployResponse?.statusMessage ? (
        <div
          className="grid gap-2 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
          style={{
            padding: "16px 18px",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
          }}
        >
          <div className="flex items-center gap-2">
            <LoaderCircle size={16} className="animate-spin" style={{ color: "var(--dashboard-accent)" }} />
            <span
              style={{
                ...typography.bodyStrong,
                color: "var(--dashboard-text)",
              }}
            >
              Live deployment progress
            </span>
          </div>
          <p
            style={{
              ...typography.bodySm,
              margin: 0,
              color: "var(--dashboard-muted)",
              whiteSpace: "pre-wrap",
            }}
          >
            {deployResponse.statusMessage}
          </p>
        </div>
      ) : null}

      {isSuccess && deployResponse ? (
        <>
          <div
            className="grid gap-4"
            style={{
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 250px), 1fr))",
            }}
          >
            <div
              className="grid gap-3 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
              style={{
                padding: "18px",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 42%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
              }}
            >
              <div className="flex items-start gap-3">
                <span
                  className="inline-flex items-center justify-center"
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: borderRadius.lg,
                    background: "var(--dashboard-accent-soft)",
                    color: "var(--dashboard-accent)",
                    flexShrink: 0,
                  }}
                >
                  <Server size={20} />
                </span>
                <div className="grid gap-1">
                  <span
                    style={{
                      ...typography.bodyStrong,
                      color: "var(--dashboard-text)",
                      fontSize: 18,
                    }}
                  >
                    {deployResponse.projectName}
                  </span>
                  <span
                    style={{
                      ...typography.bodySm,
                      color: "var(--dashboard-muted-strong)",
                    }}
                  >
                    {deployResponse.databaseName}
                  </span>
                </div>
              </div>

              <p
                style={{
                  ...typography.bodySm,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                }}
              >
                {deployResponse.statusMessage || "Release installed and readiness checks passed."}
              </p>
            </div>

            <div
              className="grid gap-3 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
              style={{
                padding: "18px",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
              }}
            >
              {statusItems.map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-4"
                  style={{
                    paddingBottom: 12,
                    borderBottom: "1px solid var(--dashboard-border-soft)",
                  }}
                >
                  <span style={fieldLabelStyle}>{label}</span>
                  <span
                    style={{
                      ...typography.bodySm,
                      color: "var(--dashboard-text)",
                      textAlign: "right",
                    }}
                  >
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div
            className="grid gap-2 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
            style={{
              padding: "16px 18px",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
            }}
          >
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} style={{ color: "var(--dashboard-accent)" }} />
              <span
                style={{
                  ...typography.bodyStrong,
                  color: "var(--dashboard-text)",
                }}
              >
                Deployment status: {deployResponse.status}
              </span>
            </div>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              The database is reachable inside your cluster at{" "}
              <strong>{deployResponse.serviceHost}:{deployResponse.servicePort}</strong>.
            </p>
          </div>
        </>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        {!isLoading ? (
          <button
            type="button"
            onClick={onReviewAgain}
            className="inline-flex min-h-12 items-center justify-center gap-2"
            style={{
              padding: "0 16px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
              color: "var(--dashboard-text)",
              cursor: "pointer",
              ...typography.button,
            }}
          >
            {isSuccess ? "Review Again" : "Back to Review"}
          </button>
        ) : null}

        <Link
          href="/project/new"
          className="inline-flex min-h-12 items-center justify-center gap-2 no-underline"
          onClick={onStartOver}
          style={{
            padding: "0 18px",
            borderRadius: borderRadius.lg,
            color: "#fff7ed",
            backgroundImage:
              "linear-gradient(135deg, var(--primary), var(--secondary))",
            boxShadow: "0 12px 24px rgb(255 106 24 / 0.18)",
            ...typography.button,
            fontWeight: 700,
          }}
        >
          Start Another
          <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}

export function DatabaseProjectSetupContent() {
  const [stage, setStage] = useState<DatabaseSetupStage>("database");
  const [engine, setEngine] = useState<DatabaseEngineId>("postgresql");
  const [deploymentMode, setDeploymentMode] =
    useState<DatabaseDeploymentMode>("single-instance");
  const [projectName, setProjectName] = useState("data-platform");
  const [databaseName, setDatabaseName] = useState("app_primary");
  const [version, setVersion] = useState("16");
  const [storageSize, setStorageSize] = useState("10Gi");
  const [deployStatus, setDeployStatus] = useState<DatabaseDeployStatus>("idle");
  const [deployResponse, setDeployResponse] =
    useState<DatabaseDeploymentResponse | null>(null);
  const [deployErrorMessage, setDeployErrorMessage] = useState<string | null>(null);

  const handleEngineChange = (value: DatabaseEngineId) => {
    const nextEngine =
      databaseEngineOptions.find((option) => option.id === value) ??
      databaseEngineOptions[0];

    setEngine(value);

    if (!nextEngine.versions.includes(version)) {
      setVersion(nextEngine.versions[0]);
    }
  };

  const handleDeploy = async () => {
    setStage("done");
    setDeployStatus("loading");
    setDeployResponse(null);
    setDeployErrorMessage(null);

    try {
      const response = await fetch("/api/database-deployments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          projectName: projectName.trim(),
          engine,
          deploymentMode,
          databaseName: databaseName.trim(),
          version,
          storageSize: storageSize.trim(),
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | DatabaseDeploymentResponse
        | { message?: string }
        | null;

      if (
        !response.ok ||
        !payload ||
        !("id" in payload) ||
        typeof payload.id !== "string"
      ) {
        setDeployStatus("error");
        setDeployErrorMessage(
          payload && "message" in payload && typeof payload.message === "string"
            ? payload.message
            : "The database deployment could not be completed.",
        );
        return;
      }

      setDeployResponse(payload);
      if (payload.status === "FAILED") {
        setDeployStatus("error");
        setDeployErrorMessage(
          payload.statusMessage || "The database deployment failed.",
        );
        return;
      }

      setDeployStatus(payload.status === "DEPLOYED" ? "success" : "loading");
    } catch {
      setDeployStatus("error");
      setDeployErrorMessage(
        "The deployment request could not reach the frontend API route.",
      );
    }
  };

  const handleReviewAgain = () => {
    setStage("review");
    setDeployStatus("idle");
    setDeployErrorMessage(null);
  };

  const handleStartOver = () => {
    setDeployStatus("idle");
    setDeployResponse(null);
    setDeployErrorMessage(null);
  };

  const currentStep =
    stage === "database" ? 2 : stage === "configure" ? 3 : 4;

  useEffect(() => {
    if (
      stage !== "done" ||
      deployStatus !== "loading" ||
      !deployResponse?.id
    ) {
      return;
    }

    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const pollDeploymentStatus = async () => {
      try {
        const response = await fetch(
          `/api/database-deployments/${encodeURIComponent(deployResponse.id)}`,
          {
            cache: "no-store",
          },
        );
        const payload = (await response.json().catch(() => null)) as
          | DatabaseDeploymentResponse
          | { message?: string }
          | null;

        if (
          !response.ok ||
          !payload ||
          !("id" in payload) ||
          typeof payload.id !== "string"
        ) {
          if (!cancelled) {
            setDeployStatus("error");
            setDeployErrorMessage(
              payload && "message" in payload && typeof payload.message === "string"
                ? payload.message
                : "Could not load the latest database deployment status.",
            );
          }
          return;
        }

        if (cancelled) {
          return;
        }

        setDeployResponse(payload);

        if (payload.status === "DEPLOYED") {
          setDeployStatus("success");
          setDeployErrorMessage(null);
          return;
        }

        if (payload.status === "FAILED") {
          setDeployStatus("error");
          setDeployErrorMessage(
            payload.statusMessage || "The database deployment failed.",
          );
          return;
        }

        timeoutId = setTimeout(pollDeploymentStatus, 1500);
      } catch (error) {
        if (!cancelled) {
          setDeployStatus("error");
          setDeployErrorMessage(
            error instanceof Error && error.message.trim().length > 0
              ? error.message.trim()
              : "Could not load the latest database deployment status.",
          );
        }
      }
    };

    timeoutId = setTimeout(pollDeploymentStatus, 500);

    return () => {
      cancelled = true;
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [deployResponse?.id, deployStatus, stage]);

  return (
    <section className="grid w-full gap-2.5">
      <article className="grid w-full gap-4">
        <div className="grid gap-4 border-b border-(--dashboard-border-soft) pb-1.5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link
                href="/project/new"
                className="inline-flex h-9 w-9 items-center justify-center no-underline"
                aria-label="Back to project type"
                style={{
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 80%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
                  color: "var(--dashboard-muted-strong)",
                  flexShrink: 0,
                }}
              >
                <ArrowLeft size={16} />
              </Link>

              <div className="grid gap-1">
                <h1
                  className="type-title m-0"
                  style={{
                    color: "var(--dashboard-text)",
                    ...getResponsiveTitleTypography(1280, {
                      fontSize: {
                        desktop: "clamp(28px, 4vw, 40px)",
                      },
                      lineHeight: {
                        default: 1.05,
                      },
                      letterSpacing: "-0.04em",
                    }),
                  }}
                >
                  New Project
                </h1>
                <p
                  className="m-0 text-[14px] leading-6 text-(--dashboard-muted)"
                >
                  Set up the database engine, topology, and starter configuration.
                </p>
              </div>
            </div>

            <span
              className="inline-flex min-h-8.5 w-fit items-center justify-center gap-2"
              style={{
                padding: "0 12px",
                borderRadius: borderRadius.lg,
                border:
                  "1px solid color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)",
                background: "var(--dashboard-accent-soft)",
                color: "var(--dashboard-accent)",
                ...typography.caption,
                fontWeight: 700,
                lineHeight: 1,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              <Sparkles size={14} />
              Step {currentStep} of 4
            </span>
          </div>

          <StepRail currentStep={currentStep} />
        </div>

        <div
          className="grid w-full gap-5 justify-self-center"
          style={{
            maxWidth: 760,
          }}
        >
            {stage === "database" ? (
              <DatabaseStagePanel
                engine={engine}
                onEngineChange={handleEngineChange}
                deploymentMode={deploymentMode}
                onDeploymentModeChange={(value) => {
                  if (value === "cluster") {
                    return;
                  }
                  setDeploymentMode(value);
                }}
                onContinue={() => setStage("configure")}
              />
            ) : null}

            {stage === "configure" ? (
              <ConfigureStagePanel
                engine={engine}
                deploymentMode={deploymentMode}
                projectName={projectName}
                onProjectNameChange={setProjectName}
                databaseName={databaseName}
                onDatabaseNameChange={setDatabaseName}
                version={version}
                onVersionChange={setVersion}
                storageSize={storageSize}
                onStorageSizeChange={setStorageSize}
                onBack={() => setStage("database")}
                onContinue={() => setStage("review")}
              />
            ) : null}

            {stage === "review" ? (
              <ReviewStagePanel
                engine={engine}
                deploymentMode={deploymentMode}
                projectName={projectName}
                databaseName={databaseName}
                version={version}
                storageSize={storageSize}
                isDeploying={deployStatus === "loading"}
                onBack={() => setStage("configure")}
                onDeploy={handleDeploy}
              />
            ) : null}

            {stage === "done" ? (
              <DeploymentStatusPanel
                deployStatus={deployStatus}
                deployResponse={deployResponse}
                deployErrorMessage={deployErrorMessage}
                onReviewAgain={handleReviewAgain}
                onStartOver={handleStartOver}
              />
            ) : null}
        </div>
      </article>
    </section>
  );
}
