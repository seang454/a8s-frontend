"use client";

import type { CSSProperties, ReactNode } from "react";
import { useMemo, useState } from "react";
import {
  Check,
  ChevronUp,
  Copy,
  ExternalLink,
  LoaderCircle,
  Pencil,
  Plus,
} from "lucide-react";
import type { LiveMicroserviceProjectRecord } from "@/types/live-project";
import { actionButtonStyle } from "@/components/projects/workspace/ProjectWorkspaceShared";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

function normalizeDomainHost(value: string) {
  return value
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .replace(/\.+$/, "")
    .toLowerCase();
}

function looksLikeDomainHost(value: string) {
  return /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(
    value,
  );
}

function Pill({
  children,
  accent = false,
}: {
  children: ReactNode;
  accent?: boolean;
}) {
  return (
    <span
      className="inline-flex items-center"
      style={{
        minHeight: 24,
        padding: "0 10px",
        borderRadius: 999,
        border: accent
          ? "1px solid color-mix(in srgb, var(--dashboard-accent) 32%, var(--dashboard-border) 68%)"
          : "1px solid var(--dashboard-border)",
        background: accent
          ? "color-mix(in srgb, var(--dashboard-accent) 10%, var(--dashboard-panel) 90%)"
          : "var(--dashboard-panel-soft)",
        color: accent
          ? "var(--dashboard-accent)"
          : "var(--dashboard-muted-strong)",
        ...typography.caption,
      }}
    >
      {children}
    </span>
  );
}

function primaryActionButtonStyle() {
  return {
    ...actionButtonStyle("accent" as const),
    background:
      "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)",
    color: "#ffffff",
    border:
      "1px solid color-mix(in srgb, var(--primary) 42%, var(--dashboard-border) 58%)",
    boxShadow: "0 14px 30px rgb(var(--primary-rgb) / 0.18)",
  };
}

function brandIconButtonStyle(copied = false): CSSProperties {
  return {
    ...actionButtonStyle(),
    width: 30,
    height: 30,
    minHeight: 30,
    padding: 0,
    borderRadius: 999,
    transition:
      "transform 160ms ease, border-color 160ms ease, background-color 160ms ease, color 160ms ease",
    transform: copied
      ? "translateY(-1px) scale(1.05)"
      : "translateY(0) scale(1)",
    border: copied
      ? "1px solid color-mix(in srgb, var(--primary) 38%, var(--dashboard-border) 62%)"
      : "1px solid var(--dashboard-border)",
    background: copied
      ? "color-mix(in srgb, var(--primary) 10%, var(--dashboard-panel) 90%)"
      : "var(--dashboard-panel)",
    color: copied ? "var(--primary)" : "var(--dashboard-text)",
  };
}

function InlineCopyIconButton({
  copied,
  label,
  onClick,
}: {
  copied: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={copied ? "Copied" : label}
      title={copied ? "Copied" : label}
      style={brandIconButtonStyle(copied)}
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
    </button>
  );
}

function InlineLinkIconButton({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      title={label}
      className="no-underline"
      style={brandIconButtonStyle()}
    >
      <ExternalLink size={14} />
    </a>
  );
}

function DomainUrlSurface({
  href,
  label,
  copyKey,
  copiedField,
  onCopy,
}: {
  href: string;
  label: string;
  copyKey: string;
  copiedField: string | null;
  onCopy: (value: string, key: string) => void;
}) {
  return (
    <div
      className="flex items-center justify-between gap-3 flex-wrap"
      style={{
        width: "100%",
        padding: "12px 14px",
        borderRadius: borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel-soft)",
      }}
    >
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-2 no-underline min-w-0 flex-1"
        style={{
          color: "var(--dashboard-muted-strong)",
          ...typography.caption,
          overflowWrap: "anywhere",
          wordBreak: "break-word",
          minWidth: 0,
        }}
      >
        <span
          style={{
            display: "inline-block",
            maxWidth: "100%",
            overflowWrap: "anywhere",
            wordBreak: "break-word",
          }}
        >
          {label}
        </span>
      </a>
      <div className="flex items-center gap-2 flex-shrink-0">
        <InlineCopyIconButton
          copied={copiedField === copyKey}
          label={`Copy ${label}`}
          onClick={() => onCopy(href, copyKey)}
        />
        <InlineLinkIconButton href={href} label={`Open ${label}`} />
      </div>
    </div>
  );
}

export function MicroserviceDomainTable({
  project,
  drafts,
  onDraftChange,
  onSave,
  saving,
  copiedField,
  onCopy,
}: {
  project: LiveMicroserviceProjectRecord;
  drafts: Record<string, string>;
  onDraftChange: (serviceId: string, value: string) => void;
  onSave: () => void;
  saving: boolean;
  copiedField: string | null;
  onCopy: (value: string, key: string) => void;
}) {
  const exposedServices = useMemo(
    () => project.services.filter((service) => service.exposePublic),
    [project.services],
  );
  const publicUrlByServiceName = useMemo(
    () =>
      new Map(
        project.publicUrls.map((entry) => [
          entry.serviceName,
          entry.url || null,
        ]),
      ),
    [project.publicUrls],
  );
  const [editingServiceIds, setEditingServiceIds] = useState<string[]>([]);
  const exposedServiceIds = useMemo(
    () => new Set(exposedServices.map((service) => service.id)),
    [exposedServices],
  );
  const activeEditingServiceIds = useMemo(
    () =>
      editingServiceIds.filter((serviceId) => exposedServiceIds.has(serviceId)),
    [editingServiceIds, exposedServiceIds],
  );

  function closeEditor(serviceId: string, fallbackValue: string | null) {
    onDraftChange(serviceId, fallbackValue || "");
    setEditingServiceIds((current) => current.filter((id) => id !== serviceId));
  }

  if (exposedServices.length === 0) {
    return (
      <div
        style={{
          padding: "14px 16px",
          borderRadius: borderRadius.lg,
          border: "1px solid var(--dashboard-border)",
          background: "var(--dashboard-panel)",
          color: "var(--dashboard-muted-strong)",
          ...typography.bodySm,
        }}
      >
        No services are publicly exposed yet. Turn on public exposure for a
        service before adding a custom domain.
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {exposedServices.map((service) => {
        const currentUrl = publicUrlByServiceName.get(service.name) || null;
        const isDirty =
          (drafts[service.id] || "").trim() !==
          (service.customDomain || "").trim();
        const isEditing =
          activeEditingServiceIds.includes(service.id) || isDirty;
        const draftValue = drafts[service.id] || "";
        const normalizedDraft = normalizeDomainHost(draftValue);
        const instructionValue =
          project.domainRecordTarget?.recordValue || null;
        const canShowInstruction = Boolean(
          looksLikeDomainHost(normalizedDraft) &&
          project.domainRecordTarget?.recordType &&
          instructionValue,
        );
        const effectiveDomain = normalizedDraft || service.customDomain || null;
        const statusLabel =
          !service.customDomain && !draftValue
            ? "No custom domain"
            : isEditing && draftValue
              ? "Unsaved changes"
              : effectiveDomain && canShowInstruction
                ? "Ready for DNS"
                : service.customDomain
                  ? "Configured"
                  : "Draft";
        const statusTone: "neutral" | "accent" =
          statusLabel === "Configured" || statusLabel === "Ready for DNS"
            ? "accent"
            : "neutral";
        const dnsCopyNameKey = `dns-name:${service.id}`;
        const dnsCopyValueKey = `dns-value:${service.id}`;
        const domainCopyKey = `domain:${service.id}`;
        const currentUrlCopyKey = `current-url:${service.id}`;
        const visibleUrl = service.customDomain
          ? `https://${service.customDomain}`
          : currentUrl;
        const visibleUrlCopyKey = service.customDomain
          ? domainCopyKey
          : currentUrlCopyKey;

        return (
          <div
            key={service.id}
            className="grid gap-3"
            style={{
              padding: "14px 16px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
            }}
          >
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="grid gap-2 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <strong
                    style={{
                      color: "var(--dashboard-text)",
                      ...typography.bodyStrong,
                    }}
                  >
                    {service.name}
                  </strong>
                  <Pill accent={service.primaryPublic}>
                    {service.primaryPublic
                      ? "Primary"
                      : service.serviceType || "Public"}
                  </Pill>
                  {service.customDomain ? <Pill>Connected</Pill> : null}
                </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Pill accent={statusTone === "accent"}>{statusLabel}</Pill>
                    <span
                    style={{
                      ...typography.caption,
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    {statusLabel === "No custom domain"
                      ? "Start by adding a domain."
                      : statusLabel === "Unsaved changes"
                        ? "Save before DNS setup becomes live."
                        : statusLabel === "Ready for DNS"
                          ? "Then create the DNS record."
                            : "This service already has a saved custom domain."}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (isEditing) {
                      closeEditor(service.id, service.customDomain);
                      return;
                    }
                    setEditingServiceIds((current) =>
                      current.includes(service.id)
                        ? current
                        : [...current, service.id],
                    );
                  }}
                  className="w-full sm:w-auto"
                  style={primaryActionButtonStyle()}
                >
                  {isEditing ? (
                    <ChevronUp size={14} />
                  ) : service.customDomain ? (
                    <Pencil size={14} />
                  ) : (
                    <Plus size={14} />
                  )}
                  {service.customDomain
                    ? isEditing
                      ? "Close"
                      : "Manage"
                    : isEditing
                      ? "Close"
                      : "Add domain"}
                  </button>
                </div>
              </div>

              {visibleUrl ? (
                <DomainUrlSurface
                  href={visibleUrl}
                  label={visibleUrl}
                  copyKey={visibleUrlCopyKey}
                  copiedField={copiedField}
                  onCopy={onCopy}
                />
              ) : null}

              {isEditing ? (
                <div
                className="grid gap-3 grid-cols-1 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
                style={{
                  padding: "16px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background: "var(--dashboard-panel-soft)",
                }}
              >
                <div className="grid gap-3 min-w-0">
                  <label className="grid gap-1.5">
                    <span
                      style={{
                        ...typography.caption,
                        color: "var(--dashboard-muted)",
                      }}
                    >
                      Custom domain
                    </span>
                    <input
                      value={draftValue}
                      onChange={(event) =>
                        onDraftChange(service.id, event.target.value)
                      }
                      placeholder="api.example.com"
                      style={{
                        minHeight: 40,
                        padding: "0 12px",
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background: "var(--dashboard-panel)",
                        color: "var(--dashboard-text)",
                        outline: "none",
                        ...typography.bodySm,
                      }}
                    />
                  </label>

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
                      Save changes
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        closeEditor(service.id, service.customDomain)
                      }
                      className="w-full sm:w-auto"
                      style={actionButtonStyle()}
                    >
                      Cancel
                    </button>
                  </div>
                </div>

                <div
                  className="grid gap-3 min-w-0"
                  style={{
                    padding: "14px 16px",
                    borderRadius: borderRadius.lg,
                    border:
                      "1px solid color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)",
                    background:
                      "color-mix(in srgb, var(--dashboard-accent) 6%, var(--dashboard-panel) 94%)",
                  }}
                >
                  <div className="grid gap-1">
                    <strong
                      style={{
                        color: "var(--dashboard-text)",
                        ...typography.bodyStrong,
                      }}
                    >
                      DNS setup
                    </strong>
                    <span
                      style={{
                        ...typography.bodySm,
                        color: "var(--dashboard-muted-strong)",
                      }}
                    >
                      Create this record after saving the domain.
                    </span>
                  </div>

                  {effectiveDomain && project.domainRecordTarget ? (
                    <>
                      <div
                        className="grid gap-0"
                        style={{
                          borderRadius: borderRadius.lg,
                          border: "1px solid var(--dashboard-border)",
                          overflow: "hidden",
                        }}
                      >
                        {[
                          {
                            label: "Type",
                            value:
                              project.domainRecordTarget.recordType || "DNS",
                          },
                          { label: "Name", value: effectiveDomain },
                          {
                            label: "Value",
                            value: instructionValue || "Pending",
                          },
                        ].map((entry, index) => (
                          <div
                            key={entry.label}
                            className="grid"
                            style={{
                              gridTemplateColumns:
                                "minmax(84px, 104px) minmax(0, 1fr)",
                              background:
                                index % 2 === 0
                                  ? "var(--dashboard-panel)"
                                  : "var(--dashboard-panel-soft)",
                              borderTop:
                                index === 0
                                  ? "none"
                                  : "1px solid var(--dashboard-border)",
                            }}
                          >
                            <div
                              style={{
                                padding: "12px 14px",
                                color: "var(--dashboard-muted)",
                                ...typography.caption,
                                borderRight:
                                  "1px solid var(--dashboard-border)",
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
                                flexWrap: "wrap",
                                gap: 12,
                                minWidth: 0,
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
                                  copied={copiedField === dnsCopyNameKey}
                                  label="Copy DNS name"
                                  onClick={() =>
                                    onCopy(effectiveDomain, dnsCopyNameKey)
                                  }
                                />
                              ) : null}
                              {entry.label === "Value" ? (
                                <InlineCopyIconButton
                                  copied={copiedField === dnsCopyValueKey}
                                  label="Copy DNS value"
                                  onClick={() =>
                                    onCopy(
                                      instructionValue || "",
                                      dnsCopyValueKey,
                                    )
                                  }
                                />
                              ) : null}
                              {entry.label === "Current URL" && currentUrl ? (
                                <div className="flex items-center gap-2">
                                  <InlineCopyIconButton
                                    copied={copiedField === currentUrlCopyKey}
                                    label="Copy current URL"
                                    onClick={() =>
                                      onCopy(currentUrl, currentUrlCopyKey)
                                    }
                                  />
                                  <InlineLinkIconButton
                                    href={currentUrl}
                                    label="Open current URL"
                                  />
                                </div>
                              ) : null}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <span
                      style={{
                        ...typography.bodySm,
                        color: "var(--dashboard-muted-strong)",
                      }}
                    >
                      Enter a valid domain to preview the CNAME record.
                    </span>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
