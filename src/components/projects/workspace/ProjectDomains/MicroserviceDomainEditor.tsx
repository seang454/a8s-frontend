"use client";

import type { ReactNode } from "react";
import { Globe, LoaderCircle, Sparkles } from "lucide-react";
import type { LiveMicroserviceProjectRecord } from "@/types/live-project";
import { actionButtonStyle } from "@/components/projects/workspace/ProjectWorkspaceShared";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import {
  InlineCopyIconButton,
  Pill,
  looksLikeDomainHost,
  looksLikePlatformSubdomainLabel,
  primaryActionButtonStyle,
} from "./MicroserviceDomainShared";

type DomainMode = "custom" | "platform";

type MicroserviceService = LiveMicroserviceProjectRecord["services"][number];

function optionButtonStyle(selected: boolean) {
  return {
    padding: "14px 16px",
    borderRadius: borderRadius.lg,
    border: selected
      ? "1px solid color-mix(in srgb, var(--primary) 40%, var(--dashboard-border) 60%)"
      : "1px solid var(--dashboard-border)",
    background: selected
      ? "color-mix(in srgb, var(--primary) 8%, var(--dashboard-panel) 92%)"
      : "var(--dashboard-panel)",
    textAlign: "left" as const,
    transition:
      "border-color 160ms ease, background-color 160ms ease, transform 160ms ease",
    transform: selected ? "translateY(-1px)" : "translateY(0)",
  };
}

function detailBoxStyle() {
  return {
    padding: "12px 14px",
    borderRadius: borderRadius.lg,
    border: "1px solid var(--dashboard-border)",
    background: "var(--dashboard-panel)",
  };
}

function inputStyle() {
  return {
    minHeight: 42,
    padding: "0 12px",
    borderRadius: borderRadius.lg,
    border: "1px solid var(--dashboard-border)",
    background: "var(--dashboard-panel)",
    color: "var(--dashboard-text)",
    outline: "none",
    width: "100%",
    ...typography.bodySm,
  };
}

function ChoiceCard({
  selected,
  icon,
  title,
  helper,
  activeLabel,
  onClick,
}: {
  selected: boolean;
  icon: ReactNode;
  title: string;
  helper: string;
  activeLabel: string;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} style={optionButtonStyle(selected)}>
      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span style={{ color: "var(--dashboard-text)" }}>{icon}</span>
            <strong
              style={{
                color: "var(--dashboard-text)",
                ...typography.bodyStrong,
              }}
            >
              {title}
            </strong>
          </div>
          {selected ? <Pill accent>{activeLabel}</Pill> : null}
        </div>
        <span
          style={{
            color: "var(--dashboard-muted-strong)",
            ...typography.bodySm,
          }}
        >
          {helper}
        </span>
      </div>
    </button>
  );
}

function DnsSetupTable({
  domain,
  recordType,
  recordValue,
  copiedField,
  copyNameKey,
  copyValueKey,
  onCopy,
}: {
  domain: string;
  recordType: string;
  recordValue: string;
  copiedField: string | null;
  copyNameKey: string;
  copyValueKey: string;
  onCopy: (value: string, key: string) => void;
}) {
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <strong
          style={{
            color: "var(--dashboard-text)",
            ...typography.bodyStrong,
          }}
        >
          DNS setup
        </strong>
        <Pill accent>Required after save</Pill>
      </div>
      <div
        className="grid gap-0"
        style={{
          borderRadius: borderRadius.lg,
          border: "1px solid var(--dashboard-border)",
          overflow: "hidden",
        }}
      >
        {[
          { label: "Type", value: recordType },
          { label: "Name", value: domain },
          { label: "Value", value: recordValue },
        ].map((entry, index) => (
          <div
            key={entry.label}
            className="grid"
            style={{
              gridTemplateColumns: "minmax(84px, 110px) minmax(0, 1fr)",
              background:
                index % 2 === 0
                  ? "var(--dashboard-panel)"
                  : "var(--dashboard-panel-soft)",
              borderTop:
                index === 0 ? "none" : "1px solid var(--dashboard-border)",
            }}
          >
            <div
              style={{
                padding: "12px 14px",
                color: "var(--dashboard-muted)",
                ...typography.caption,
                borderRight: "1px solid var(--dashboard-border)",
              }}
            >
              {entry.label}
            </div>
            <div
              style={{
                padding: "12px 14px",
                color: "var(--dashboard-text)",
                ...typography.bodySm,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                minWidth: 0,
                flexWrap: "wrap",
              }}
            >
              <code
                style={{
                  flex: "1 1 220px",
                  minWidth: 0,
                  overflowWrap: "anywhere",
                  wordBreak: "break-word",
                }}
              >
                {entry.value}
              </code>
              {entry.label === "Name" ? (
                <InlineCopyIconButton
                  copied={copiedField === copyNameKey}
                  label="Copy DNS name"
                  onClick={() => onCopy(domain, copyNameKey)}
                />
              ) : null}
              {entry.label === "Value" ? (
                <InlineCopyIconButton
                  copied={copiedField === copyValueKey}
                  label="Copy DNS value"
                  onClick={() => onCopy(recordValue, copyValueKey)}
                />
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MicroserviceDomainEditor({
  service,
  project,
  platformDomain,
  activeMode,
  draftCustomDomain,
  draftPlatformSubdomain,
  effectiveCustomDomain,
  effectivePlatformSubdomain,
  copiedField,
  dnsCopyNameKey,
  dnsCopyValueKey,
  saving,
  isDirty,
  onModeChange,
  onDraftChange,
  onSave,
  onCancel,
  onCopy,
}: {
  service: MicroserviceService;
  project: LiveMicroserviceProjectRecord;
  platformDomain: string | null;
  activeMode: DomainMode;
  draftCustomDomain: string;
  draftPlatformSubdomain: string;
  effectiveCustomDomain: string | null;
  effectivePlatformSubdomain: string | null;
  copiedField: string | null;
  dnsCopyNameKey: string;
  dnsCopyValueKey: string;
  saving: boolean;
  isDirty: boolean;
  onModeChange: (mode: DomainMode) => void;
  onDraftChange: (
    field: "customDomain" | "platformSubdomain",
    value: string,
  ) => void;
  onSave: () => void;
  onCancel: () => void;
  onCopy: (value: string, key: string) => void;
}) {
  const instructionValue = project.domainRecordTarget?.recordValue || null;
  const canShowInstruction = Boolean(
    effectiveCustomDomain &&
      looksLikeDomainHost(effectiveCustomDomain) &&
      project.domainRecordTarget?.recordType &&
      instructionValue,
  );
  const platformPreview =
    effectivePlatformSubdomain && platformDomain
      ? `https://${effectivePlatformSubdomain}.${platformDomain}`
      : platformDomain
        ? `https://your-name.${platformDomain}`
        : null;

  return (
    <div
      className="grid gap-4"
      style={{
        padding: "16px",
        borderRadius: borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel-soft)",
      }}
    >
      <div className="grid gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <strong
            style={{
              color: "var(--dashboard-text)",
              ...typography.bodyStrong,
            }}
          >
            Choose URL type
          </strong>
          <Pill>Pick one</Pill>
        </div>
        <span
          style={{
            color: "var(--dashboard-muted-strong)",
            ...typography.bodySm,
          }}
        >
          Save either your own domain or a shorter platform URL for{" "}
          {service.name}.
        </span>
      </div>

      <div className="grid gap-2 lg:grid-cols-2">
        <ChoiceCard
          selected={activeMode === "custom"}
          icon={<Globe size={16} />}
          title="Your own domain"
          helper="Use a domain you already control and point it at this service."
          activeLabel="Selected"
          onClick={() => onModeChange("custom")}
        />
        <ChoiceCard
          selected={activeMode === "platform"}
          icon={<Sparkles size={16} />}
          title="Shorter platform URL"
          helper="Keep the platform domain and replace the long generated name."
          activeLabel="Selected"
          onClick={() => onModeChange("platform")}
        />
      </div>

      {activeMode === "custom" ? (
        <div className="grid gap-4" style={detailBoxStyle()}>
          <label className="grid gap-1.5">
            <span
              style={{
                color: "var(--dashboard-muted)",
                ...typography.caption,
              }}
            >
              Custom domain
            </span>
            <input
              value={draftCustomDomain}
              onChange={(event) =>
                onDraftChange("customDomain", event.target.value)
              }
              placeholder="api.example.com"
              style={inputStyle()}
            />
          </label>

          {canShowInstruction ? (
            <DnsSetupTable
              domain={effectiveCustomDomain!}
              recordType={project.domainRecordTarget?.recordType || "CNAME"}
              recordValue={instructionValue || ""}
              copiedField={copiedField}
              copyNameKey={dnsCopyNameKey}
              copyValueKey={dnsCopyValueKey}
              onCopy={onCopy}
            />
          ) : (
            <div style={detailBoxStyle()}>
              <span
                style={{
                  color: "var(--dashboard-muted-strong)",
                  ...typography.bodySm,
                }}
              >
                Enter a valid domain and save to get the DNS record you need.
              </span>
            </div>
          )}

          <div className="grid gap-2 sm:flex sm:items-center sm:flex-wrap">
            <button
              type="button"
              onClick={onSave}
              disabled={saving || !isDirty}
              className="w-full sm:w-auto"
              style={primaryActionButtonStyle()}
            >
              {saving ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : null}
              Save custom domain
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="w-full sm:w-auto"
              style={actionButtonStyle()}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-4" style={detailBoxStyle()}>
          <label className="grid gap-1.5">
            <span
              style={{
                color: "var(--dashboard-muted)",
                ...typography.caption,
              }}
            >
              Short URL label
            </span>
            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <input
                value={draftPlatformSubdomain}
                onChange={(event) =>
                  onDraftChange("platformSubdomain", event.target.value)
                }
                placeholder="gateway"
                style={inputStyle()}
              />
              {platformDomain ? (
                <span
                  style={{
                    padding: "8px 10px",
                    borderRadius: borderRadius.md,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-muted-strong)",
                    ...typography.caption,
                    overflowWrap: "anywhere",
                    wordBreak: "break-word",
                  }}
                >
                  .{platformDomain}
                </span>
              ) : null}
            </div>
          </label>

          <div className="grid gap-2" style={detailBoxStyle()}>
            <div className="flex items-center gap-2 flex-wrap">
              <strong
                style={{
                  color: "var(--dashboard-text)",
                  ...typography.bodyStrong,
                }}
              >
                Preview
              </strong>
              <Pill>Managed by platform</Pill>
            </div>
            <code
              style={{
                color: "var(--dashboard-text)",
                ...typography.bodySm,
                overflowWrap: "anywhere",
                wordBreak: "break-word",
              }}
            >
              {effectivePlatformSubdomain &&
              platformDomain &&
              looksLikePlatformSubdomainLabel(effectivePlatformSubdomain)
                ? `https://${effectivePlatformSubdomain}.${platformDomain}`
                : platformPreview || "No platform domain available"}
            </code>
            <span
              style={{
                color: "var(--dashboard-muted-strong)",
                ...typography.bodySm,
              }}
            >
              The platform will publish this shorter URL automatically after
              save.
            </span>
          </div>

          <div className="grid gap-2 sm:flex sm:items-center sm:flex-wrap">
            <button
              type="button"
              onClick={onSave}
              disabled={saving || !isDirty}
              className="w-full sm:w-auto"
              style={primaryActionButtonStyle()}
            >
              {saving ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : null}
              Save platform URL
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="w-full sm:w-auto"
              style={actionButtonStyle()}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
