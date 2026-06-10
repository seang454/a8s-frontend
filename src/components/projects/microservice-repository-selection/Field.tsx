import type { ReactNode } from "react";

interface FieldProps {
  children: ReactNode;
  helper?: string;
  label: string;
  required?: boolean;
}

export function Field({ children, helper, label, required }: FieldProps) {
  return (
    <label className="grid gap-2">
      <span className="text-base font-bold uppercase tracking-[0.08em] text-(--dashboard-muted)">
        {label}
        {required ? <span className="ml-1 text-[#e5534b]">*</span> : null}
      </span>
      {children}
      {helper ? (
        <span className="text-base leading-5 text-(--dashboard-muted)">
          {helper}
        </span>
      ) : null}
    </label>
  );
}