import Image from "next/image";
import Link from "next/link";
import { Film, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PublicMovie, PublicMovieSummary } from "@/types";

interface MovieCardProps {
  movie: PublicMovie | PublicMovieSummary;
  className?: string;
}

export function MovieCard({ movie, className }: MovieCardProps) {
  const href = `/movie/${movie.slug}`;
  const releaseYear = movie.releaseDate
    ? new Date(movie.releaseDate).getFullYear()
    : null;
  const fullMovie = "isFeatured" in movie ? movie : null;
  const validRating =
    fullMovie?.rating &&
    fullMovie.rating.value !== null &&
    fullMovie.rating.value !== undefined &&
    fullMovie.rating.sourceType !== "None"
      ? fullMovie.rating
      : null;

  return (
    <article
      className={cn(
        "group flex flex-col border border-border bg-surface transition-colors duration-150 hover:border-border-strong",
        className
      )}
    >
      <Link
        href={href}
        className="relative block aspect-[2/3] w-full overflow-hidden bg-muted"
      >
        {movie.posterImage?.url ? (
          <Image
            src={movie.posterImage.url}
            alt={movie.posterImage.alt || movie.title}
            fill
            loading="lazy"
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-muted/80 px-4 text-center">
            <Film className="h-7 w-7 text-secondary/70" strokeWidth={1.5} aria-hidden="true" />
            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-secondary">
              Movie Poster
            </span>
          </div>
        )}

        {fullMovie?.isFeatured && (
          <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 bg-accent px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
            <Star className="h-2.5 w-2.5" aria-hidden="true" />
            Featured
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em]">
          <span className="text-accent">{movie.language}</span>
          <span className="text-border-strong" aria-hidden="true">
            /
          </span>
          <span className="text-secondary">{movie.movieStatus}</span>
        </div>

        <h2 className="mt-1.5 font-editorial text-lg font-bold leading-snug text-foreground transition-colors group-hover:text-accent">
          <Link href={href}>
            {movie.title}
            {releaseYear && !Number.isNaN(releaseYear) ? ` (${releaseYear})` : ""}
          </Link>
        </h2>

        {fullMovie?.genres && fullMovie.genres.length > 0 && (
          <p className="mt-1 line-clamp-1 text-xs text-secondary">
            {fullMovie.genres.join(", ")}
          </p>
        )}

        {validRating && (
          <div className="mt-auto pt-3 text-xs font-medium text-foreground">
            {validRating.sourceType} Rating:{" "}
            <span className="font-semibold text-accent">
              {validRating.value}/{validRating.scale || 10}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}
