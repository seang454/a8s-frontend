"use client";

import { Database, Globe, LockKeyhole, Server, Workflow } from "lucide-react";

const serviceTypeIconMap = {
  auth: LockKeyhole,
  database: Database,
  frontend: Workflow,
  gateway: Globe,
} as const;

export function compactServiceCardTitle(value: string, maxLength = 18) {
  const trimmedValue = value.trim();
  if (trimmedValue.length <= maxLength) {
    return trimmedValue;
  }

  return `${trimmedValue.slice(0, Math.max(0, maxLength - 3)).trimEnd()}...`;
}

export function renderServiceTypeIcon(serviceType: string, size = 20) {
  const normalizedType = serviceType
    .trim()
    .toLowerCase() as keyof typeof serviceTypeIconMap;
  const IconComponent = serviceTypeIconMap[normalizedType] ?? Server;

  return <IconComponent size={size} />;
}
