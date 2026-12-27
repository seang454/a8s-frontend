"use client";

import type { CanvasImportedService } from "@/types/project-canvas";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

interface ServiceCardProps {
  service: CanvasImportedService;
  /** Show a numbered index badge (repo scan mode). Omit for local import mode. */
  index?: number;
  /** Show the repo full name subtitle (multi-repo mode). */
  showRepo?: boolean;
}

export function ServiceCard({ service, index, showRepo }: ServiceCardProps) {
  const { t } = useDashboardI18n();
  const key = `${service.repoFullName}:${service.path}:${service.name}`;
  const pathLabel = service.path === "." ? "repository root" : service.path;

  return (
    <article
      key={key}
      className="a8s-glass-subcard grid min-w-0 gap-3 rounded-2xl p-4 transition-all hover:border-primary/35"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {index !== undefined ? (
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-xs font-semibold text-primary">
              {index + 1}
            </span>
          ) : null}
          <div className="grid min-w-0 gap-0.5">
            <h3 className="m-0 truncate text-sm font-semibold text-content">
              {service.name}
            </h3>
            <span className="truncate text-xs text-muted">
              {t(pathLabel)} · {service.manifest}
            </span>
            {showRepo ? (
              <span className="truncate text-[11px] text-muted">
                {service.repoFullName}
              </span>
            ) : null}
          </div>
        </div>

        <span className="a8s-glass-elevated inline-flex h-6 shrink-0 items-center justify-center rounded-full px-2.5 text-[11px] font-semibold text-content">
          :{service.appPort}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <span className="inline-flex h-6 items-center justify-center rounded-full border border-primary/20 bg-primary/10 px-2.5 text-[11px] font-semibold text-primary">
          {service.serviceType}
        </span>
        <span className="a8s-glass-elevated inline-flex h-6 items-center justify-center rounded-full px-2.5 text-[11px] font-semibold text-muted">
          {service.framework}
        </span>
        {service.hasDockerfile ? (
          <span className="a8s-glass-elevated inline-flex h-6 items-center justify-center rounded-full px-2.5 text-[11px] font-semibold text-muted">
            Dockerfile
          </span>
        ) : null}
      </div>
    </article>
  );
}
