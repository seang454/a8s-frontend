"use client";

import Image from "next/image";

import type { ArchitectureId } from "@/data/projects/project-architecture";
import { supportMatrix } from "@/data/supportmatrix";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export type SupportItem = {
  accent?: string;
  logoSrc?: string | null;
  name: string;
  subtitle?: string;
};

/** The stacks a workload type can deploy, as a compact logo list. */
export function ArchitectureSupportMatrix({
  architecture,
  groupIndex = 0,
}: {
  architecture: ArchitectureId;
  /** Databases list single and clustered engines separately. */
  groupIndex?: number;
}) {
  const { t } = useDashboardI18n();
  const content = supportMatrix[architecture];
  const group = content.groups[groupIndex] ?? content.groups[0];

  return (
    <div className="grid grid-cols-1 gap-2.5">
      <h4 className="m-0 text-xs font-medium text-muted">{t(content.title)}</h4>
      <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-2 p-0">
        {group.items.map((item) => (
          <li
            key={`${item.name}-${item.subtitle || ""}`}
            className="inline-flex items-center gap-1.5 text-[13px] text-soft"
          >
            {item.logoSrc ? (
              <Image
                src={item.logoSrc}
                alt=""
                width={16}
                height={16}
                style={{ width: 16, height: 16, objectFit: "contain" }}
              />
            ) : null}
            {item.name}
            {item.name === "Spring Boot" && item.subtitle ? ` (${item.subtitle})` : ""}
          </li>
        ))}
      </ul>
    </div>
  );
}
