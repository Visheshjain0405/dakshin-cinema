import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface ViewAllLinkProps {
  href: string;
  label?: string;
  className?: string;
}

export function ViewAllLink({
  href,
  label = "View All",
  className,
}: ViewAllLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-secondary transition-colors hover:text-accent",
        className
      )}
    >
      <span>{label}</span>
      <ArrowRight
        className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  );
}
