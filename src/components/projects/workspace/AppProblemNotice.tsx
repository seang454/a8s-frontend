"use client";

import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { explainAppProblem, type AppRuntime } from "@/lib/app-runtime";

/** Shown while an app, or its new version, does not start. Nothing otherwise. */
export function AppProblemNotice({
  projectId,
  runtime,
  linkToLog = false,
}: {
  projectId: string;
  runtime: AppRuntime | null | undefined;
  linkToLog?: boolean;
}) {
  const { t } = useDashboardI18n();
  if (runtime?.state !== "CRASHING" && runtime?.state !== "UPDATE_FAILING") {
    return null;
  }
  const down = runtime.state === "CRASHING";

  return (
    <section
      role="status"
      className="a8s-glass-card flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl p-5"
    >
      <div className="flex min-w-0 flex-[1_1_320px] items-center gap-3.5">
        <span
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full"
          style={
            down
              ? { background: "var(--danger-bg)", color: "var(--danger-fg)" }
              : { background: "var(--warning-bg)", color: "var(--warning-fg)" }
          }
        >
          <AlertTriangle size={20} aria-hidden="true" />
        </span>
        <div className="grid min-w-0 gap-0.5">
          <h3 className="m-0 text-[15px] font-semibold text-content">
            {down ? t("The app keeps crashing") : t("The new version does not start")}
          </h3>
          <p className="m-0 text-[13px] text-muted">
            {down ? null : <>{t("The previous version is still online.")} </>}
            {explainAppProblem(runtime, t)}
          </p>
        </div>
      </div>
      {linkToLog ? (
        <Link href={`/project/${projectId}/logs?view=app`} className="a8s-btn-glass h-9 px-4 text-[13px] no-underline">
          {t("App log")}
        </Link>
      ) : null}
    </section>
  );
}
