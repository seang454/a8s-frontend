import { LoaderCircle } from "lucide-react";
import { typography } from "@/styles/typography";

export default function ProjectWorkspaceLoading() {
  return (
    <div
      className="grid h-full w-full place-items-center"
      style={{
        minHeight: "50vh",
      }}
    >
      <div className="grid justify-items-center gap-4">
        <LoaderCircle
          size={32}
          className="animate-spin text-(--dashboard-accent)"
        />
        <div className="grid gap-1 text-center">
          <p
            style={{
              ...typography.bodySm,
              fontWeight: 600,
              color: "var(--dashboard-text)",
              margin: 0,
            }}
          >
            Switching View...
          </p>
          <p
            style={{
              ...typography.caption,
              color: "var(--dashboard-muted)",
              margin: 0,
            }}
          >
            Preparing the project workspace.
          </p>
        </div>
      </div>
    </div>
  );
}
