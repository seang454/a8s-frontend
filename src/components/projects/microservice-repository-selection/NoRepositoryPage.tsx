"use client";

import Link from "next/link";
import { ArrowLeft, FileArchive, GitBranch } from "lucide-react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function NoRepositoryPage() {
  const { t } = useDashboardI18n();
  return (
    <section className="grid w-full gap-6">
      <div className="a8s-glass-card flex flex-wrap items-start justify-between gap-4 rounded-2xl p-6">
        <div className="grid max-w-4xl gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/project/new/setup?architecture=microservice"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) text-(--dashboard-muted-strong)"
            >
              <ArrowLeft size={16} />
            </Link>
            <h1 className="text-[clamp(28px,4vw,40px)] font-semibold tracking-[-0.04em] text-(--dashboard-text)">
              {t("Import Repository Scan")}
            </h1>
          </div>
          <p className="max-w-3xl text-sm leading-7 text-(--dashboard-muted)">
            {t("Choose one path first: scan selected Git repositories, or switch into the dedicated local folder and zip import flow.")}
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="grid gap-4 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-6">
          <span className="text-sm font-semibold text-(--dashboard-accent)">
            {t("Repository Flow")}
          </span>
          <h2 className="text-xl font-semibold tracking-[-0.03em] text-(--dashboard-text)">
            {t("Start from GitHub or GitLab")}
          </h2>
          <p className="text-sm leading-6 text-(--dashboard-muted)">
            {t("Pick one mono repo or a set of repositories first, then return here to scan them into the canvas.")}
          </p>
          <Link
            href="/project/new/setup?architecture=microservice"
            className="inline-flex min-h-11.5 items-center justify-center gap-2 rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-4 text-sm font-semibold text-(--dashboard-text)"
          >
            <GitBranch size={16} />
            {t("Choose Repositories")}
          </Link>
        </section>

        <section className="grid gap-4 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-accent-soft) p-6">
          <span className="text-sm font-semibold text-(--dashboard-accent)">
            {t("Local Upload Flow")}
          </span>
          <h2 className="text-xl font-semibold tracking-[-0.03em] text-(--dashboard-text)">
            {t("Import a zip file")}
          </h2>
          <p className="text-sm leading-6 text-(--dashboard-muted)">
            {t("Open the local source scan page to upload a zip, detect the services on the right side, and continue into the same canvas flow.")}
          </p>
          <Link
            href="/project/new/import?source=local"
            className="inline-flex min-h-11.5 items-center justify-center gap-2 rounded-full bg-primary text-white px-4 text-sm font-semibold text-[#fff7ed]"
          >
            <FileArchive size={16} />
            {t("Open Local Source Scan")}
          </Link>
        </section>
      </div>
    </section>
  );
}