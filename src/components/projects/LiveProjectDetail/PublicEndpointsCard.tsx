"use client";

import { Check, Copy, ExternalLink } from "lucide-react";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type { LiveMicroserviceProjectPublicUrlRecord } from "@/types/live-project";
import { normalizeWebTarget } from "@/components/projects/LiveProjectDetail/ProjectLinkMetric";

export function PublicEndpointsCard({
  entries,
  copiedField,
  onCopy,
  status,
}: {
  entries: LiveMicroserviceProjectPublicUrlRecord[];
  copiedField: string | null;
  onCopy: (value: string, field: string) => void | Promise<void>;
  status: string | null;
}) {
  if (!entries.length) {
    return null;
  }

  return (
    <article
      className="grid gap-3.5 p-4.5"
      style={{
        height: "100%",
        borderRadius: borderRadius.xl,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
        boxShadow: "0 16px 32px var(--dashboard-shadow)",
        alignContent: "start",
      }}
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3
          className="type-body-strong m-0"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 16,
          }}
        >
          Public Endpoints
        </h3>
      </div>

      <div className="grid gap-2.5">
        {entries.map((entry) => {
          const copyKey = `public-url:${entry.serviceName}`;
          const href = normalizeWebTarget(entry.url);

          return (
            <div
              key={`${entry.serviceName}:${entry.url || "pending"}`}
              className="grid gap-1.5 rounded-4"
              style={{
                padding: "13px 14px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 100%)",
              }}
            >
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <strong
                  style={{
                    ...typography.bodyStrong,
                    color: "var(--dashboard-text)",
                  }}
                >
                  {entry.serviceName}
                </strong>
                {entry.primary ? (
                  <span
                    style={{
                      ...typography.bodySm,
                      color: "var(--dashboard-accent)",
                    }}
                  >
                    Primary
                  </span>
                ) : null}
              </div>
              <span
                style={{
                  ...typography.bodySm,
                  color: "var(--dashboard-muted)",
                }}
              >
                {entry.serviceType || "public"}
              </span>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                 {
                status === "DEPLOYING" ? (
                  <span
                    style={{
                      ...typography.bodySm,
                      color: "var(--dashboard-text)",
                    }}
                  >
                    Pending...
                  </span>
                ) : status !== "FAILED" && href ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      ...typography.bodySm,
                      color: "var(--dashboard-text)",
                      textDecoration: "none",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {entry.url}
                  </a>
                ) : (
                  <span
                    style={{
                      ...typography.bodySm,
                      color: "var(--dashboard-text)",
                    }}
                  >
                    No public url available
                  </span>
                )
              }

                <div className="flex items-center gap-1">
                  {status !== "FAILED" && href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 w-8 items-center justify-center border-0"
                      style={{
                        borderRadius: borderRadius.lg,
                        background: "transparent",
                        color: "var(--dashboard-muted)",
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                      aria-label={`Open ${entry.serviceName}`}
                      title={`Open ${entry.serviceName}`}
                    >
                      <ExternalLink size={16} />
                    </a>
                  ) : null}

                  {status !== "FAILED" && entry.url ? (
                    <button
                      type="button"
                      onClick={() => void onCopy(entry.url!, copyKey)}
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
                        copiedField === copyKey
                          ? "Copied"
                          : `Copy ${entry.serviceName}`
                      }
                      title={
                        copiedField === copyKey
                          ? "Copied"
                          : `Copy ${entry.serviceName}`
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
            </div>
          );
        })}
      </div>
    </article>
  );
}
