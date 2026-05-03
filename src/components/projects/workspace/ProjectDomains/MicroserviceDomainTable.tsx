"use client";

import { useMemo, useState } from "react";
import { ChevronUp, Pencil, Plus } from "lucide-react";
import type { LiveMicroserviceProjectRecord } from "@/types/live-project";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import { MicroserviceDomainEditor } from "./MicroserviceDomainEditor";
import {
  DomainUrlSurface,
  extractHostnameFromUrl,
  Pill,
  extractPlatformDomainFromUrl,
  normalizeDomainHost,
  normalizePlatformSubdomainLabel,
  primaryActionButtonStyle,
} from "./MicroserviceDomainShared";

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
  drafts: Record<string, { customDomain: string; platformSubdomain: string }>;
  onDraftChange: (
    serviceId: string,
    field: "customDomain" | "platformSubdomain",
    value: string,
  ) => void;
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
        project.publicUrls.map((entry) => [entry.serviceName, entry.url || null]),
      ),
    [project.publicUrls],
  );
  const [editingServiceIds, setEditingServiceIds] = useState<string[]>([]);
  const [domainModes, setDomainModes] = useState<
    Record<string, "custom" | "platform">
  >({});
  const exposedServiceIds = useMemo(
    () => new Set(exposedServices.map((service) => service.id)),
    [exposedServices],
  );
  const activeEditingServiceIds = useMemo(
    () => editingServiceIds.filter((serviceId) => exposedServiceIds.has(serviceId)),
    [editingServiceIds, exposedServiceIds],
  );

  function closeEditor(
    serviceId: string,
    fallbackCustomDomain: string | null,
    fallbackPlatformSubdomain: string | null,
  ) {
    onDraftChange(serviceId, "customDomain", fallbackCustomDomain || "");
    onDraftChange(
      serviceId,
      "platformSubdomain",
      fallbackPlatformSubdomain || "",
    );
    setEditingServiceIds((current) => current.filter((id) => id !== serviceId));
  }

  function resolveMode(
    serviceId: string,
    effectiveCustomDomain: string | null,
    effectivePlatformSubdomain: string | null,
  ) {
    return (
      domainModes[serviceId] ||
      (effectiveCustomDomain ? "custom" : effectivePlatformSubdomain ? "platform" : "custom")
    );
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
        No services are publicly exposed yet. Turn on public exposure for a service before adding a custom domain.
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {exposedServices.map((service) => {
        const currentUrl = publicUrlByServiceName.get(service.name) || null;
        const draftCustomDomain = drafts[service.id]?.customDomain || "";
        const draftPlatformSubdomain = drafts[service.id]?.platformSubdomain || "";
        const normalizedDraftCustomDomain = normalizeDomainHost(draftCustomDomain);
        const normalizedDraftPlatformSubdomain = normalizePlatformSubdomainLabel(
          draftPlatformSubdomain,
        );
        const effectiveCustomDomain =
          normalizedDraftCustomDomain || service.customDomain || null;
        const effectivePlatformSubdomain =
          normalizedDraftPlatformSubdomain || service.platformSubdomain || null;
        const resolvedPlatformDomain =
          project.platformDomain ||
          extractPlatformDomainFromUrl(currentUrl) ||
          extractPlatformDomainFromUrl(project.deployUrl);
        const platformManagedUrl =
          effectivePlatformSubdomain && resolvedPlatformDomain
            ? `https://${effectivePlatformSubdomain}.${resolvedPlatformDomain}`
            : null;
        const configuredUrl =
          effectiveCustomDomain
            ? `https://${effectiveCustomDomain}`
            : platformManagedUrl;
        const visibleUrl = configuredUrl || currentUrl;
        const liveUrlPendingUpdate = Boolean(
          configuredUrl &&
            currentUrl &&
            extractHostnameFromUrl(configuredUrl) !== extractHostnameFromUrl(currentUrl),
        );
        const isDirty =
          draftCustomDomain.trim() !== (service.customDomain || "").trim() ||
          draftPlatformSubdomain.trim() !==
            (service.platformSubdomain || "").trim();
        const isEditing =
          activeEditingServiceIds.includes(service.id) || isDirty;
        const hasSavedHostCustomization = Boolean(
          service.customDomain || service.platformSubdomain,
        );
        const hasDraftHostCustomization = Boolean(
          draftCustomDomain || draftPlatformSubdomain,
        );
        const statusLabel =
          !hasSavedHostCustomization && !hasDraftHostCustomization
            ? "Default URL"
            : isEditing && hasDraftHostCustomization
              ? "Unsaved changes"
              : liveUrlPendingUpdate
                ? "Updating URL"
              : effectiveCustomDomain
                ? "Ready for DNS"
                : service.platformSubdomain || effectivePlatformSubdomain
                  ? "Platform URL active"
                  : "Configured";
        const statusTone: "neutral" | "accent" =
          statusLabel === "Platform URL active" ||
          statusLabel === "Ready for DNS" ||
          statusLabel === "Updating URL"
            ? "accent"
            : "neutral";
        const dnsCopyNameKey = `dns-name:${service.id}`;
        const dnsCopyValueKey = `dns-value:${service.id}`;
        const currentUrlCopyKey = `current-url:${service.id}`;
        const activeMode = resolveMode(
          service.id,
          effectiveCustomDomain,
          effectivePlatformSubdomain,
        );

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
                  {hasSavedHostCustomization ? <Pill>Connected</Pill> : null}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Pill accent={statusTone === "accent"}>{statusLabel}</Pill>
                  <span
                    style={{
                      ...typography.caption,
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    {statusLabel === "Default URL"
                      ? "Using the default platform URL right now."
                      : statusLabel === "Unsaved changes"
                        ? "Save to publish this URL change."
                        : statusLabel === "Updating URL"
                          ? "Saved. The live endpoint is still switching to this URL."
                        : statusLabel === "Ready for DNS"
                          ? "Save first, then create the DNS record."
                          : service.platformSubdomain && !service.customDomain
                            ? "Using a shorter platform URL managed by the platform."
                            : "Using a saved custom domain."}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (isEditing) {
                      closeEditor(
                        service.id,
                        service.customDomain,
                        service.platformSubdomain,
                      );
                      return;
                    }
                    setDomainModes((current) => ({
                      ...current,
                      [service.id]:
                        effectiveCustomDomain || service.customDomain
                          ? "custom"
                          : effectivePlatformSubdomain || service.platformSubdomain
                            ? "platform"
                            : "custom",
                    }));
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
                  ) : hasSavedHostCustomization ? (
                    <Pencil size={14} />
                  ) : (
                    <Plus size={14} />
                  )}
                  {hasSavedHostCustomization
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
              <div className="grid gap-2">
                <DomainUrlSurface
                  href={visibleUrl}
                  label={visibleUrl}
                  copyKey={currentUrlCopyKey}
                  copiedField={copiedField}
                  onCopy={onCopy}
                />
                {liveUrlPendingUpdate && currentUrl ? (
                  <span
                    style={{
                      padding: "0 2px",
                      color: "var(--dashboard-muted-strong)",
                      ...typography.caption,
                      overflowWrap: "anywhere",
                      wordBreak: "break-word",
                    }}
                  >
                    Live right now: {currentUrl}
                  </span>
                ) : null}
              </div>
            ) : null}

            {isEditing ? (
              <MicroserviceDomainEditor
                service={service}
                project={project}
                platformDomain={resolvedPlatformDomain}
                activeMode={activeMode}
                draftCustomDomain={draftCustomDomain}
                draftPlatformSubdomain={draftPlatformSubdomain}
                effectiveCustomDomain={effectiveCustomDomain}
                effectivePlatformSubdomain={effectivePlatformSubdomain}
                copiedField={copiedField}
                dnsCopyNameKey={dnsCopyNameKey}
                dnsCopyValueKey={dnsCopyValueKey}
                saving={saving}
                isDirty={isDirty}
                onModeChange={(mode) => {
                  setDomainModes((current) => ({
                    ...current,
                    [service.id]: mode,
                  }));
                  if (mode === "custom") {
                    onDraftChange(service.id, "platformSubdomain", "");
                    return;
                  }
                  onDraftChange(service.id, "customDomain", "");
                }}
                onDraftChange={(field, value) =>
                  onDraftChange(service.id, field, value)
                }
                onSave={onSave}
                onCancel={() =>
                  closeEditor(
                    service.id,
                    service.customDomain,
                    service.platformSubdomain,
                  )
                }
                onCopy={onCopy}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
