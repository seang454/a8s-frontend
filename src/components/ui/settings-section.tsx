import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * One settings topic: its name and purpose on the left, its controls on the
 * right. Stack several inside a SettingsList; hairlines do the separating, so
 * controls never sit in a box inside a box.
 */
export function SettingsList({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "a8s-glass-card divide-y divide-(--app-border) rounded-2xl",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SettingsSection({
  id,
  title,
  description,
  actions,
  children,
  className,
}: {
  id?: string;
  title: ReactNode;
  description?: ReactNode;
  /** Buttons that act on this section, under its description. */
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={cn(
        "grid gap-x-12 gap-y-5 p-5 sm:p-7 lg:grid-cols-[minmax(200px,260px)_minmax(0,1fr)]",
        className,
      )}
    >
      <div className="grid content-start gap-1">
        <h3 className="m-0 text-[15px] font-semibold text-content">{title}</h3>
        {description ? (
          <p className="m-0 text-[13px] leading-relaxed text-(--app-text-muted)">
            {description}
          </p>
        ) : null}
        {actions ? (
          <div className="mt-3 flex flex-wrap gap-2">{actions}</div>
        ) : null}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** A label, its explanation, and one control aligned to the right edge. */
export function SettingsRow({
  title,
  description,
  control,
  children,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  control?: ReactNode;
  /** Extra fields revealed under the row, e.g. when its switch is on. */
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "border-b border-(--app-border) py-4 first:pt-0 last:border-b-0 last:pb-0",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-6">
        <div className="grid min-w-0 grid-cols-1 gap-0.5">
          <span className="text-[13.5px] font-medium text-content">{title}</span>
          {description ? (
            <span className="text-[13px] leading-relaxed text-(--app-text-muted)">
              {description}
            </span>
          ) : null}
        </div>
        {control ? <div className="shrink-0">{control}</div> : null}
      </div>
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}

/** A labelled form field with an optional hint or error line. */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid min-w-0 content-start gap-1.5", className)}>
      <label
        htmlFor={htmlFor}
        className="text-[13px] font-medium text-(--app-text-soft)"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="m-0 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </p>
      ) : hint ? (
        <p className="m-0 text-xs text-(--app-text-muted)">{hint}</p>
      ) : null}
    </div>
  );
}
