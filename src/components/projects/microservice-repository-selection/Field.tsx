"use client";

import type { ReactNode } from "react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

interface FieldProps {
  children: ReactNode;
  helper?: string;
  label: string;
  required?: boolean;
}

export function Field({ children, helper, label, required }: FieldProps) {
  const { t } = useDashboardI18n();
  return (
    <label className="grid gap-1.5">
      <span className="text-[11px] font-semibold text-muted">
        {t(label)}
        {required ? <span className="ml-1 text-rose-700 dark:text-rose-300">*</span> : null}
      </span>
      {children}
      {helper ? (
        <span className="text-xs leading-5 text-muted">{t(helper)}</span>
      ) : null}
    </label>
  );
}
