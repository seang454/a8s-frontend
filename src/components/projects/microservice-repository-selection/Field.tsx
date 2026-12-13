import type { ReactNode } from "react";

interface FieldProps {
  children: ReactNode;
  helper?: string;
  label: string;
  required?: boolean;
}

export function Field({ children, helper, label, required }: FieldProps) {
  return (
    <label className="grid gap-1.5">
      <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
        {label}
        {required ? <span className="ml-1 text-red-500">*</span> : null}
      </span>
      {children}
      {helper ? (
        <span className="text-xs leading-5 text-muted">{helper}</span>
      ) : null}
    </label>
  );
}
