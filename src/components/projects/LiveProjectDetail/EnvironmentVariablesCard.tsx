"use client";

import { Check, Copy } from "lucide-react";
import { typography } from "@/styles/typography";
import type { LiveMicroserviceProjectServiceRecord } from "@/types/live-project";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function EnvironmentVariablesCard({
  services,
  copiedField,
  onCopy,
  onManage,
}: {
  services: LiveMicroserviceProjectServiceRecord[];
  copiedField: string | null;
  onCopy: (value: string, field: string) => void | Promise<void>;
  onManage: (serviceId: string) => void | Promise<void>;
}) {
  const { t } = useDashboardI18n();
  return (
    <article
      className="a8s-glass-card rounded-2xl grid gap-3.5 p-5"
      style={{
        alignContent: "start",
      }}
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="grid gap-1">
          <h3
            className="type-body-strong m-0"
            style={{ color: "var(--dashboard-text)", fontSize: 14 }}
          >
            Environment Variables
          </h3>
          <span
            className="type-caption"
            style={{ color: "var(--dashboard-muted)" }}
          >
            {t("Saved variables grouped by service.")}
          </span>
        </div>
      </div>

      <div
        className="grid gap-2.5"
        style={{
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 360px), 1fr))",
        }}
      >
        {services.map((service) => (
          <div
            key={service.id}
            className="a8s-glass-subcard rounded-xl grid gap-3 p-3.5"
            style={{
              alignContent: "start",
            }}
          >
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="grid gap-1">
                <strong
                  style={{
                    ...typography.bodyStrong,
                    color: "var(--dashboard-text)",
                  }}
                >
                  {service.name}
                </strong>
                <span
                  style={{
                    ...typography.caption,
                    color: "var(--dashboard-muted)",
                  }}
                >
                  {service.env.length}{" "}
                  {service.env.length === 1 ? "variable" : "variables"}
                </span>
              </div>

              <button
                type="button"
                onClick={() => void onManage(service.id)}
                className="a8s-btn-primary min-h-9 px-3 text-[13px]"
              >
                {t("Manage")}
              </button>
            </div>

            {service.env.length ? (
              <div className="grid gap-2">
                {service.env.map((entry, index) => {
                  const copyKey = `service-env:${service.id}:${entry.name}:${index}`;
                  const displayValue = entry.value || "";
                  return (
                    <div
                      key={`${entry.name}-${index}`}
                      className="a8s-glass-tray rounded-xl grid gap-1.5"
                      style={{
                        padding: "12px 13px",
                      }}
                    >
                      <span
                        style={{
                          ...typography.caption,
                          color: "var(--dashboard-muted)",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {entry.name}
                      </span>
                      <div className="flex items-start justify-between gap-2">
                        <span
                          style={{
                            ...typography.bodySm,
                            color: "var(--dashboard-text)",
                            overflowWrap: "anywhere",
                            fontFamily:
                              'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace',
                            fontSize: 14,
                            lineHeight: 1.6,
                          }}
                        >
                          {displayValue || t("Empty value")}
                        </span>
                        {displayValue ? (
                          <button
                            type="button"
                            onClick={() => void onCopy(displayValue, copyKey)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border-0 bg-transparent hover:bg-[var(--glass-elevated-bg)] transition-colors cursor-pointer shrink-0"
                            style={{
                              color:
                                copiedField === copyKey
                                  ? "var(--dashboard-accent)"
                                  : "var(--dashboard-muted)",
                            }}
                            aria-label={
                              copiedField === copyKey ? t("Copied") : t("Copy {0}", [entry.name])
                            }
                            title={
                              copiedField === copyKey ? t("Copied") : t("Copy {0}", [entry.name])
                            }
                          >
                            {copiedField === copyKey ? (
                              <Check size={16} />
                            ) : (
                              <Copy size={16} />
                            )}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p
                style={{
                  ...typography.bodySm,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                }}
              >
                {t("No saved variables for this service yet.")}
              </p>
            )}
          </div>
        ))}
      </div>
    </article>
  );
}
