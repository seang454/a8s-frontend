import { LoaderCircle } from "lucide-react";

export default function DashboardLoading() {
  return (
    <div className="flex min-h-[400px] w-full items-center justify-center">
      <LoaderCircle className="h-8 w-8 animate-spin text-muted-foreground/40" />
    </div>
  );
}

