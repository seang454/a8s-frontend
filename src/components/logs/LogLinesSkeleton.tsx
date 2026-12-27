import { Skeleton } from "@/components/ui/skeleton";

const LINE_WIDTHS = ["72%", "58%", "81%", "44%", "66%", "77%", "39%", "62%"];

/** Placeholder lines while a log stream connects. */
export function LogLinesSkeleton({ label }: { label: string }) {
  return (
    <div role="status" className="grid grid-cols-1 gap-3.5 p-5">
      <span className="text-[13px] text-muted">{label}</span>
      {LINE_WIDTHS.map((width) => (
        <div key={width} className="flex items-center gap-4">
          <Skeleton className="h-3 w-20 shrink-0" />
          <Skeleton className="h-3" style={{ width }} />
        </div>
      ))}
    </div>
  );
}
