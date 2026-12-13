"use client";

import { Check, Copy, ExternalLink } from "lucide-react";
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
      className="a8s-glass-card rounded-[24px] grid gap-3.5 p-5 h-full"
      style={{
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
              className="a8s-glass-subcard rounded-[16px] grid gap-1.5"
              style={{
                padding: "13px 14px",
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
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border-0 bg-transparent text-[var(--app-text-muted)] hover:bg-[var(--glass-tray-bg)] hover:text-[var(--app-text)] transition-colors cursor-pointer shrink-0"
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
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border-0 bg-transparent hover:bg-[var(--glass-tray-bg)] transition-colors cursor-pointer shrink-0"
                      style={{
                        color:
                          copiedField === copyKey
                            ? "var(--dashboard-accent)"
                            : "var(--dashboard-muted)",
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
