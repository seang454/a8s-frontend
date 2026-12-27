"use client";

import Link from "next/link";
import { Check, Copy, ExternalLink, Trash2 } from "lucide-react";
import type { DomainEndpointRecord } from "@/components/projects/workspace/ProjectDomains/DomainTypes";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

function normalizeWebTarget(value: string) {
  const trimmedValue = value.trim();
  if (!trimmedValue) {
    return null;
  }

  if (/^https?:\/\//i.test(trimmedValue)) {
    return trimmedValue;
  }

  if (
    /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(trimmedValue) ||
    /^[a-z0-9.-]+\.[a-z]{2,}\/.+$/i.test(trimmedValue)
  ) {
    return `https://${trimmedValue}`;
  }

  return null;
}

const iconButton =
  "a8s-btn-glass size-9 p-0 no-underline";

export function DomainEndpointList({
  domains,
  projectId,
  isDatabaseProject,
  copiedField,
  onCopy,
  onRemoveDomain,
}: {
  domains: DomainEndpointRecord[];
  projectId: string;
  isDatabaseProject: boolean;
  copiedField: string | null;
  onCopy: (value: string, key: string) => void;
  onRemoveDomain?: (domainId: string) => void;
}) {
  const { t } = useDashboardI18n();
  return (
    <ul className="m-0 list-none p-0">
      {domains.map((domain) => {
        const openTarget = normalizeWebTarget(domain.target) || normalizeWebTarget(domain.host);
        const canOpenInConsole = isDatabaseProject && domain.source === "database";
        const copied = copiedField === `endpoint:${domain.id}`;

        return (
          <li
            key={domain.id}
            className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-(--app-border) py-4 first:pt-0 last:border-b-0 last:pb-0"
          >
            <div className="grid min-w-0 flex-[1_1_260px] gap-0.5">
              <span className="flex min-w-0 flex-wrap items-center gap-x-2.5 text-[13.5px] font-medium text-content">
                <span className="[overflow-wrap:anywhere]">{domain.host}</span>
                {domain.primary || domain.source === "custom" ? (
                  <span className="text-xs font-normal text-muted">
                    {domain.primary ? t("Primary") : t("Custom")}
                  </span>
                ) : null}
              </span>
              <span className="font-mono text-xs text-muted [overflow-wrap:anywhere]">
                {domain.target}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {canOpenInConsole ? (
                <Link
                  href={`/project/${projectId}/console`}
                  className="a8s-btn-glass h-9 px-4 text-[13px] no-underline"
                >
                  {t("Open Console")}
                </Link>
              ) : null}
              {openTarget ? (
                <a
                  href={openTarget}
                  target="_blank"
                  rel="noreferrer"
                  className={iconButton}
                  aria-label={t("Open {0}", [domain.host])}
                  title={t("Open {0}", [domain.host])}
                >
                  <ExternalLink size={14} />
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => onCopy(domain.target, `endpoint:${domain.id}`)}
                className={iconButton}
                aria-label={copied ? t("Copied") : t("Copy {0}", [domain.host])}
                title={copied ? t("Copied") : t("Copy {0}", [domain.host])}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
              </button>
              {domain.source === "custom" && onRemoveDomain ? (
                <button
                  type="button"
                  onClick={() => onRemoveDomain(domain.id)}
                  className={iconButton}
                  aria-label={t("Remove")}
                  title={t("Remove")}
                >
                  <Trash2 size={14} />
                </button>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
