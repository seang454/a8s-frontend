import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Loading placeholder. Size it with utilities to match the content it stands in for. */
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      data-slot="skeleton"
      className={cn("a8s-skeleton rounded-full", className)}
      {...props}
    />
  );
}
