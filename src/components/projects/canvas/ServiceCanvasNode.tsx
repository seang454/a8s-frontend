"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import {
  compactServiceCardTitle,
  renderServiceTypeIcon,
} from "@/components/projects/canvas/service-card-helpers";
import type { CanvasFlowNode } from "@/types/project-canvas";

export function ServiceCanvasNode({
  data,
  selected,
}: NodeProps<CanvasFlowNode>) {
  return (
    <div
      className={`grid min-w-0 w-full max-w-68 gap-3 overflow-hidden rounded-3xl border p-4 shadow-[0_10px_20px_var(--dashboard-shadow)] transition-all ${
        selected
          ? "border-[color-mix(in_srgb,var(--dashboard-accent)_42%,var(--dashboard-border)_58%)] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-accent-soft)_74%,var(--dashboard-panel)_26%)_0%,var(--dashboard-panel)_100%)] shadow-[0_18px_28px_var(--dashboard-shadow)]"
          : "border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_97%,white_3%)_0%,var(--dashboard-panel-soft)_100%)]"
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{
          width: 12,
          height: 12,
          border: "2px solid var(--dashboard-panel)",
          background: "var(--dashboard-accent)",
          left: -7,
        }}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-[color-mix(in_srgb,var(--dashboard-accent)_26%,var(--dashboard-border)_74%)] bg-(--dashboard-accent-soft) text-(--dashboard-accent)">
            {renderServiceTypeIcon(data.serviceType)}
          </span>

          <div className="grid min-w-0 gap-0.5">
            <span className="text-[15px] font-bold text-(--dashboard-text)">
              {compactServiceCardTitle(data.name)}
            </span>
          </div>
        </div>

        <span className="inline-flex min-h-6 shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_80%,transparent)] px-2.5 text-[12px] font-semibold text-(--dashboard-muted-strong)">
          :{data.appPort}
        </span>
      </div>

      <div className="grid min-w-0 gap-2">
        <span className="truncate text-[12px] leading-5 text-(--dashboard-muted)">
          {data.summary}
        </span>

        <div className="flex flex-wrap gap-2">
          <span className="inline-flex min-h-6 max-w-full items-center justify-center truncate rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-2.5 text-[12px] font-medium text-(--dashboard-muted-strong)">
            {data.serviceType}
          </span>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        style={{
          width: 12,
          height: 12,
          border: "2px solid var(--dashboard-panel)",
          background: "var(--dashboard-accent)",
          right: -7,
        }}
      />
    </div>
  );
}
