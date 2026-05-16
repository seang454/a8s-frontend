import type { CanvasImportedService } from "@/types/project-canvas";

interface ServiceCardProps {
  service: CanvasImportedService;
  /** Show a numbered index badge (repo scan mode). Omit for local import mode. */
  index?: number;
  /** Show the repo full name subtitle (multi-repo mode). */
  showRepo?: boolean;
}

export function ServiceCard({ service, index, showRepo }: ServiceCardProps) {
  const key = `${service.repoFullName}:${service.path}:${service.name}`;

  if (index !== undefined) {
    // Repo scan style — numbered badge, tags without border
    return (
      <div
        key={key}
        className="grid min-w-0 gap-3 overflow-hidden rounded-3xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_97%,white_3%)_0%,var(--dashboard-panel-soft)_100%)] p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-(--dashboard-accent-soft) text-[16px] font-bold text-(--dashboard-accent)">
              {index + 1}
            </span>
            <div className="grid min-w-0 gap-1">
              <span className="truncate text-[18px] font-bold text-(--dashboard-text)">
                {service.name}
              </span>
              <span className="truncate text-[12px] text-(--dashboard-muted)">
                {service.path} · {service.manifest}
              </span>
              {showRepo && (
                <span className="truncate text-[12px] text-(--dashboard-muted)">
                  {service.repoFullName}
                </span>
              )}
            </div>
          </div>
          <span className="inline-flex min-h-7 shrink-0 items-center justify-center rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-3 text-[12px] font-semibold text-(--dashboard-muted-strong)">
            :{service.appPort}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {[service.serviceType, service.framework].map((item) => (
            <span
              key={`${service.name}-${item}`}
              className="inline-flex min-h-7 items-center justify-center rounded-full bg-(--dashboard-accent-soft) px-3 text-[12px] font-semibold text-(--dashboard-accent)"
            >
              {item}
            </span>
          ))}
        </div>
      </div>
    );
  }

  // Local import style — article element, bordered tags
  return (
    <article
      key={key}
      className="grid gap-3 rounded-3xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h3 className="m-0 text-[18px] font-bold text-(--dashboard-text)">
            {service.name}
          </h3>
          <span className="text-[13px] text-(--dashboard-muted)">
            {service.path === "." ? "repository root" : service.path} · {service.manifest}
          </span>
        </div>
        <span className="inline-flex min-h-7 items-center justify-center rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-3 text-[12px] font-semibold text-(--dashboard-text)">
          :{service.appPort}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        <span className="inline-flex min-h-7 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--dashboard-accent)_18%,var(--dashboard-border)_82%)] bg-(--dashboard-accent-soft) px-3 text-[12px] font-semibold text-(--dashboard-accent)">
          {service.serviceType}
        </span>
        <span className="inline-flex min-h-7 items-center justify-center rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-3 text-[12px] font-semibold text-(--dashboard-text)">
          {service.framework}
        </span>
        {service.hasDockerfile ? (
          <span className="inline-flex min-h-7 items-center justify-center rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-3 text-[12px] font-semibold text-(--dashboard-text)">
            Uses repo Dockerfile
          </span>
        ) : null}
      </div>
    </article>
  );
}