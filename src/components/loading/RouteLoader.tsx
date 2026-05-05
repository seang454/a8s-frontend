import { LoaderCircle } from "lucide-react";

type RouteLoaderProps = {
  title?: string;
  description?: string;
};

export function RouteLoader({ title, description }: RouteLoaderProps) {
  return (
    <div className="flex min-h-[400px] w-full flex-col items-center justify-center gap-4 animate-in fade-in duration-500">
      <div className="relative">
        <LoaderCircle className="h-10 w-10 animate-spin text-primary/30" />
        <LoaderCircle className="h-10 w-10 animate-spin absolute inset-0 text-primary" style={{ animationDuration: '2s' }} />
      </div>
      {(title || description) && (
        <div className="text-center grid gap-1">
          {title && <h3 className="type-body-strong text-foreground capitalize">{title}</h3>}
          {description && <p className="type-body-sm text-muted-foreground max-w-[280px] mx-auto">{description}</p>}
        </div>
      )}
    </div>
  );
}

