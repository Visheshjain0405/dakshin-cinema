import Image from "next/image";
import Link from "next/link";
import { Star, User } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PublicCelebrity } from "@/types";

interface CelebrityCardProps {
  celebrity: PublicCelebrity;
  className?: string;
}

export function CelebrityCard({ celebrity, className }: CelebrityCardProps) {
  const href = `/celebrity/${celebrity.slug}`;

  return (
    <article
      className={cn(
        "group flex flex-col border border-border bg-surface transition-colors duration-150 hover:border-border-strong",
        className
      )}
    >
      <Link
        href={href}
        className="relative block aspect-[3/4] w-full overflow-hidden bg-muted"
      >
        {celebrity.profileImage?.url ? (
          <Image
            src={celebrity.profileImage.url}
            alt={celebrity.profileImage.alt || celebrity.displayName}
            fill
            loading="lazy"
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-muted/80 px-4 text-center">
            <User className="h-7 w-7 text-secondary/70" strokeWidth={1.5} aria-hidden="true" />
            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-secondary">
              Profile Photo
            </span>
          </div>
        )}

        {celebrity.isFeatured && (
          <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 bg-accent px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
            <Star className="h-2.5 w-2.5" aria-hidden="true" />
            Featured
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
          {celebrity.professions.join(" • ") || "Cinema"}
        </p>

        <h2 className="mt-1.5 font-editorial text-lg font-bold leading-snug text-foreground transition-colors group-hover:text-accent">
          <Link href={href}>{celebrity.displayName}</Link>
        </h2>

        {celebrity.birthplace && (
          <p className="mt-1 text-xs text-secondary">{celebrity.birthplace}</p>
        )}
      </div>
    </article>
  );
}
