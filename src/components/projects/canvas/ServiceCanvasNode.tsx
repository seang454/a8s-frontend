"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { Globe } from "lucide-react";
import { renderServiceTypeIcon } from "@/components/projects/canvas/service-card-helpers";
import type { CanvasFlowNode } from "@/types/project-canvas";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function ServiceCanvasNode({
  data,
  selected,
}: NodeProps<CanvasFlowNode>) {
  const { t } = useDashboardI18n();
  return (
    <div
      className={`grid w-[236px] min-w-0 gap-2.5 overflow-hidden rounded-2xl p-3.5 transition-all ${
        selected
          ? "a8s-card-selected "
          : "a8s-glass-card hover:border-primary/35"
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{
          width: 10,
          height: 10,
          border: "2px solid var(--app-surface)",
          background: "var(--primary-fill)",
          left: -6,
        }}
      />

      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            {renderServiceTypeIcon(data.serviceType, 16)}
          </span>

          <div className="grid min-w-0 gap-0.5">
            <span
              className="truncate text-[13px] font-semibold leading-4 text-content"
              title={data.name}
            >
              {data.name}
            </span>
            <span className="truncate text-[11px] leading-4 text-muted">
              {data.framework}
            </span>
          </div>
        </div>

        <span className="a8s-glass-elevated inline-flex h-5.5 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-2 text-[11px] font-semibold text-content">
          :{data.appPort}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex h-5.5 items-center rounded-full border border-primary/20 bg-primary/10 px-2 text-[11px] font-semibold capitalize text-primary">
          {data.serviceType}
        </span>
        {data.exposePublic ? (
          <span className="inline-flex h-5.5 items-center gap-1 rounded-full bg-emerald-500/10 px-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            <Globe size={10} />
            {t("Public")}
          </span>
        ) : null}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        style={{
          width: 10,
          height: 10,
          border: "2px solid var(--app-surface)",
          background: "var(--primary-fill)",
          right: -6,
        }}
      />
    </div>
  );
}
