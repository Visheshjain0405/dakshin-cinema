import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-xs bg-muted", className)}
    />
  );
}

export function NewsCardSkeleton() {
  return (
    <div className="flex flex-col border border-border bg-surface p-4">
      <Skeleton className="aspect-[16/10] w-full" />
      <div className="mt-4 flex items-center gap-3">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-20" />
      </div>
      <Skeleton className="mt-3 h-6 w-11/12" />
      <Skeleton className="mt-2 h-6 w-3/4" />
      <Skeleton className="mt-3 h-4 w-full" />
      <Skeleton className="mt-1.5 h-4 w-5/6" />
    </div>
  );
}
