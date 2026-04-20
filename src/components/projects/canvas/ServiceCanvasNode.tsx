"use client";

import { Database, Globe, LockKeyhole, Server, Workflow } from "lucide-react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { CanvasFlowNode } from "@/types/project-canvas";

const serviceTypeIconMap = {
  auth: LockKeyhole,
  database: Database,
  frontend: Workflow,
  gateway: Globe,
} as const;

function renderIcon(serviceType: string) {
  const normalizedType = serviceType
    .trim()
    .toLowerCase() as keyof typeof serviceTypeIconMap;
  const IconComponent = serviceTypeIconMap[normalizedType] ?? Server;

  return <IconComponent size={20} />;
}

export function ServiceCanvasNode({
  data,
  selected,
}: NodeProps<CanvasFlowNode>) {
  return (
    <div
      className={`grid min-w-60 max-w-70 gap-3.5 rounded-3xl border p-4.5 shadow-[0_10px_20px_var(--dashboard-shadow)] transition-all ${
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
            {renderIcon(data.serviceType)}
          </span>

          <div className="grid min-w-0 gap-1">
            <span className="truncate text-[16px] font-bold text-(--dashboard-text)">
              {data.name}
            </span>
            <span className="text-[12px] font-medium text-(--dashboard-muted)">
              {data.serviceType} · {data.framework}
            </span>
          </div>
        </div>

        <span className="inline-flex min-h-6 items-center justify-center whitespace-nowrap rounded-full border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_80%,transparent)] px-2.5 text-[12px] font-semibold text-(--dashboard-muted-strong)">
          :{data.appPort}
        </span>
      </div>

      <div className="grid gap-2">
        <span className="text-[13px] leading-6 text-(--dashboard-muted)">
          {data.summary}
        </span>

        <div className="flex flex-wrap gap-2">
          {/* <span className="inline-flex min-h-6 items-center justify-center rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-2.5 text-[12px] font-medium text-(--dashboard-muted-strong)">
            {data.path}
          </span> */}

          <span className="inline-flex min-h-6 items-center justify-center rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-2.5 text-[12px] font-medium text-(--dashboard-muted-strong)">
            {data.manifest}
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
