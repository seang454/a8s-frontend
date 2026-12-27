"use client";

import { LoaderCircle } from "lucide-react";
import type { LiveMicroserviceProjectRecord } from "@/types/live-project";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Field } from "@/components/ui/settings-section";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import {
  InlineCopyIconButton,
  Pill,
  looksLikeDomainHost,
  looksLikePlatformSubdomainLabel,
} from "./MicroserviceDomainShared";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type DomainMode = "custom" | "platform";

type MicroserviceService = LiveMicroserviceProjectRecord["services"][number];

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
  const { t } = useDashboardI18n();
  return (
    <div className="grid grid-cols-1 gap-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <strong
          style={{
            color: "var(--dashboard-text)",
            ...typography.bodyStrong,
          }}
        >
          {t("DNS setup")}
        </strong>
        <Pill accent>{t("Required after save")}</Pill>
      </div>
      <div
        className="grid grid-cols-1 gap-0"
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
              {t(entry.label)}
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
                  label={t("Copy DNS name")}
                  onClick={() => onCopy(domain, copyNameKey)}
                />
              ) : null}
              {entry.label === "Value" ? (
                <InlineCopyIconButton
                  copied={copiedField === copyValueKey}
                  label={t("Copy DNS value")}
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
  const { t } = useDashboardI18n();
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
    <div className="grid gap-5 border-t border-(--app-border) pt-5">
      <SegmentedControl
        label={t("Choose URL type")}
        value={activeMode}
        onChange={onModeChange}
        options={[
          { value: "custom", label: t("Your own domain") },
          { value: "platform", label: t("Shorter platform URL") },
        ]}
        className="justify-self-start"
      />

      {activeMode === "custom" ? (
        <div className="grid grid-cols-1 gap-5">
          <Field
            label={t("Custom domain")}
            htmlFor={`domain-${service.id}`}
            hint={
              canShowInstruction
                ? undefined
                : t("Enter a valid domain and save to get the DNS record you need.")
            }
            className="max-w-lg"
          >
            <input
              id={`domain-${service.id}`}
              className="a8s-form-input"
              value={draftCustomDomain}
              onChange={(event) => onDraftChange("customDomain", event.target.value)}
              placeholder="api.example.com"
            />
          </Field>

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
          ) : null}

          <div className="grid gap-2 sm:flex sm:items-center sm:flex-wrap">
            <button
              type="button"
              onClick={onSave}
              disabled={saving || !isDirty}
              className="a8s-btn-primary h-9 px-4 text-[13px]"
            >
              {saving ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : null}
              {t("Save custom domain")}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="a8s-btn-glass h-9 px-4 text-[13px]"
            >
              {t("Cancel")}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5">
          <Field
            label={t("Short URL label")}
            htmlFor={`label-${service.id}`}
            hint={
              <>
                {t("Preview")}:{" "}
                <span className="font-mono text-content [overflow-wrap:anywhere]">
                  {effectivePlatformSubdomain &&
                  platformDomain &&
                  looksLikePlatformSubdomainLabel(effectivePlatformSubdomain)
                    ? `https://${effectivePlatformSubdomain}.${platformDomain}`
                    : platformPreview || "No platform domain available"}
                </span>
              </>
            }
          >
            <div className="flex max-w-lg items-center gap-2.5">
              <input
                id={`label-${service.id}`}
                className="a8s-form-input min-w-0 flex-1"
                value={draftPlatformSubdomain}
                onChange={(event) => onDraftChange("platformSubdomain", event.target.value)}
                placeholder="gateway"
              />
              {platformDomain ? (
                <span className="shrink-0 text-[13px] text-muted">.{platformDomain}</span>
              ) : null}
            </div>
          </Field>

          <div className="grid gap-2 sm:flex sm:items-center sm:flex-wrap">
            <button
              type="button"
              onClick={onSave}
              disabled={saving || !isDirty}
              className="a8s-btn-primary h-9 px-4 text-[13px]"
            >
              {saving ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : null}
              {t("Save platform URL")}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="a8s-btn-glass h-9 px-4 text-[13px]"
            >
              {t("Cancel")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
