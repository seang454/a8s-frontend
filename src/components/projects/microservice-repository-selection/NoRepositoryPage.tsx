import Link from "next/link";
import { ArrowLeft, FileArchive, GitBranch } from "lucide-react";

export function NoRepositoryPage() {
  return (
    <section className="grid w-full gap-6">
      <div className="a8s-glass-card flex flex-wrap items-start justify-between gap-4 rounded-[24px] p-6">
        <div className="grid max-w-4xl gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/project/new/setup?architecture=microservice"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel-soft)_80%,transparent)_0%,color-mix(in_srgb,var(--dashboard-panel)_96%,transparent)_100%)] text-(--dashboard-muted-strong)"
            >
              <ArrowLeft size={16} />
            </Link>
            <h1 className="text-[clamp(28px,4vw,40px)] font-extrabold tracking-[-0.04em] text-(--dashboard-text)">
              Import Repository Scan
            </h1>
          </div>
          <p className="max-w-3xl text-[16px] leading-7 text-(--dashboard-muted)">
            Choose one path first: scan selected Git repositories, or switch into the dedicated local folder and zip import flow.
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="grid gap-4 rounded-4xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)_0%,var(--dashboard-panel-soft)_100%)] p-6 shadow-[0_20px_36px_var(--dashboard-shadow)]">
          <span className="text-base font-bold uppercase tracking-[0.16em] text-(--dashboard-accent)">
            Repository Flow
          </span>
          <h2 className="text-[24px] font-extrabold tracking-[-0.03em] text-(--dashboard-text)">
            Start from GitHub or GitLab
          </h2>
          <p className="text-[16px] leading-6 text-(--dashboard-muted)">
            Pick one mono repo or a set of repositories first, then return here to scan them into the canvas.
          </p>
          <Link
            href="/project/new/setup?architecture=microservice"
            className="inline-flex min-h-11.5 items-center justify-center gap-2 rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-4 text-[16px] font-bold text-(--dashboard-text)"
          >
            <GitBranch size={16} />
            Choose Repositories
          </Link>
        </section>

        <section className="grid gap-4 rounded-4xl border border-(--dashboard-border) bg-[radial-gradient(circle_at_top_right,color-mix(in_srgb,var(--dashboard-accent-soft)_72%,transparent)_0%,transparent_34%),linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_98%,white_2%)_0%,var(--dashboard-panel-soft)_100%)] p-6 shadow-[0_24px_42px_var(--dashboard-shadow)]">
          <span className="text-base font-bold uppercase tracking-[0.16em] text-(--dashboard-accent)">
            Local Upload Flow
          </span>
          <h2 className="text-[24px] font-extrabold tracking-[-0.03em] text-(--dashboard-text)">
            Import a zip file
          </h2>
          <p className="text-[16px] leading-6 text-(--dashboard-muted)">
            Open the local source scan page to upload a zip, detect the services on the right side, and continue into the same canvas flow.
          </p>
          <Link
            href="/project/new/import?source=local"
            className="inline-flex min-h-11.5 items-center justify-center gap-2 rounded-full bg-[linear-gradient(135deg,var(--dashboard-accent),#ff8b45)] px-4 text-[16px] font-bold text-[#fff7ed] shadow-[0_16px_30px_var(--dashboard-shadow)]"
          >
            <FileArchive size={16} />
            Open Local Source Scan
          </Link>
        </section>
      </div>
    </section>
  );
}