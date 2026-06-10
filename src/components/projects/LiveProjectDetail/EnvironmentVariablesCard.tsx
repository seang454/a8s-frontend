"use client";

import { Check, Copy } from "lucide-react";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type { LiveMicroserviceProjectServiceRecord } from "@/types/live-project";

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
  return (
    <article
      className="grid gap-3.5 p-4.5"
      style={{
        borderRadius: borderRadius.xl,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
        boxShadow: "0 16px 32px var(--dashboard-shadow)",
        alignContent: "start",
      }}
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="grid gap-1">
          <h3
            className="type-body-strong m-0"
            style={{ color: "var(--dashboard-text)", fontSize: 16 }}
          >
            Environment Variables
          </h3>
          <span
            className="type-caption"
            style={{ color: "var(--dashboard-muted)" }}
          >
            Saved variables grouped by service.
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
            className="grid gap-3 rounded-4"
            style={{
              padding: "14px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 100%)",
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
                className="inline-flex min-h-9 items-center justify-center gap-2 border-0"
                style={{
                  padding: "0 12px",
                  borderRadius: borderRadius.lg,
                  background:
                    "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)",
                  color: "#fff7ed",
                  cursor: "pointer",
                  ...typography.caption,
                  fontWeight: 700,
                }}
              >
                Manage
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
                      className="grid gap-1.5 rounded-4"
                      style={{
                        padding: "12px 13px",
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background: "var(--dashboard-panel)",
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
                            fontSize: 16,
                            lineHeight: 1.6,
                          }}
                        >
                          {displayValue || "Empty value"}
                        </span>
                        {displayValue ? (
                          <button
                            type="button"
                            onClick={() => void onCopy(displayValue, copyKey)}
                            className="inline-flex h-8 w-8 items-center justify-center border-0"
                            style={{
                              borderRadius: borderRadius.lg,
                              background: "transparent",
                              color:
                                copiedField === copyKey
                                  ? "var(--dashboard-accent)"
                                  : "var(--dashboard-muted)",
                              cursor: "pointer",
                              flexShrink: 0,
                            }}
                            aria-label={
                              copiedField === copyKey ? "Copied" : `Copy ${entry.name}`
                            }
                            title={
                              copiedField === copyKey ? "Copied" : `Copy ${entry.name}`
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
                No saved variables for this service yet.
              </p>
            )}
          </div>
        ))}
      </div>
    </article>
  );
}
