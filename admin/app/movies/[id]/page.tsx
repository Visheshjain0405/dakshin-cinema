'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Edit3, ExternalLink, Loader2, Star, Users } from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import type { Movie } from '@/types';
import { fetchMovie } from '@/services/api';

export default function MovieDetailPage() {
  const params = useParams<{ id: string }>();
  const [movie, setMovie] = useState<Movie | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!params?.id) return;
    fetchMovie(params.id)
      .then(setMovie)
      .catch((err) => setError(err instanceof Error ? err.message : 'Not found'))
      .finally(() => setLoading(false));
  }, [params?.id]);

  const siteBase = (
    process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001'
  ).replace(/\/+$/, '');

  return (
    <AdminLayout title={movie?.title || 'Movie Details'}>
      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-sm text-stone-500">
          <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
          <span>Loading movie...</span>
        </div>
      ) : error || !movie ? (
        <div className="p-6 rounded-2xl border border-rose-200 bg-rose-50 text-sm text-rose-700">
          {error || 'Movie not found.'}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/movies"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 dark:text-zinc-400 hover:text-amber-600"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Movies</span>
            </Link>

            <Link
              href={`/movies/${movie._id}/edit`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit Movie</span>
            </Link>
          </div>

          <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 overflow-hidden">
            {movie.backdropImage?.url && (
              <img
                src={movie.backdropImage.url}
                alt={movie.backdropImage.alt || movie.title}
                className="w-full h-56 object-cover border-b border-stone-200 dark:border-zinc-800"
              />
            )}

            <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-3">
                <div className="aspect-[2/3] rounded-xl bg-stone-100 dark:bg-zinc-800 overflow-hidden border border-stone-200 dark:border-zinc-800">
                  {movie.posterImage?.url && (
                    <img
                      src={movie.posterImage.url}
                      alt={movie.posterImage.alt || movie.title}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              </div>

              <div className="md:col-span-9 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400">
                    {movie.movieStatus}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-stone-200 dark:bg-zinc-800 text-stone-700 dark:text-zinc-300">
                    {movie.publishStatus}
                  </span>
                  {movie.rating?.value !== null &&
                    movie.rating?.value !== undefined &&
                    movie.rating?.sourceType !== 'None' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-600 text-white">
                        <Star className="w-3 h-3" />
                        {movie.rating.sourceType} Rating: {movie.rating.value}/
                        {movie.rating.scale || 10}
                      </span>
                    )}
                </div>

                <h2 className="text-2xl font-bold text-stone-900 dark:text-white">
                  {movie.title}
                </h2>

                {movie.shortDescription && (
                  <p className="text-sm text-stone-600 dark:text-zinc-300">
                    {movie.shortDescription}
                  </p>
                )}

                {movie.fullSynopsis && (
                  <p className="text-sm leading-relaxed text-stone-700 dark:text-zinc-300 whitespace-pre-line">
                    {movie.fullSynopsis}
                  </p>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-stone-200 dark:border-zinc-800 text-xs">
                  <div>
                    <span className="text-stone-400 block">Language</span>
                    <span className="font-medium text-stone-800 dark:text-zinc-200">
                      {movie.language}
                    </span>
                  </div>
                  <div>
                    <span className="text-stone-400 block">Release Date</span>
                    <span className="font-medium text-stone-800 dark:text-zinc-200">
                      {movie.releaseDate
                        ? new Date(movie.releaseDate).toLocaleDateString()
                        : 'TBA'}
                    </span>
                  </div>
                  <div>
                    <span className="text-stone-400 block">Runtime</span>
                    <span className="font-medium text-stone-800 dark:text-zinc-200">
                      {movie.runtimeMinutes ? `${movie.runtimeMinutes} mins` : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-stone-400 block">Certification</span>
                    <span className="font-medium text-stone-800 dark:text-zinc-200">
                      {movie.certification || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-stone-400 block">Production House</span>
                    <span className="font-medium text-stone-800 dark:text-zinc-200">
                      {movie.productionHouse || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-stone-400 block">Genres</span>
                    <span className="font-medium text-stone-800 dark:text-zinc-200">
                      {movie.genres?.join(', ') || '—'}
                    </span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-stone-400 block">Canonical URL</span>
                    <span className="font-mono text-[11px] text-stone-700 dark:text-zinc-300 break-all">
                      {movie.seo?.canonicalUrl || `${siteBase}/movies/${movie.slug}`}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-2 text-xs">
                  {movie.trailerUrl && (
                    <a
                      href={movie.trailerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-amber-600 hover:underline"
                    >
                      <span>Watch Trailer</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {movie.officialWebsite && (
                    <a
                      href={movie.officialWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-amber-600 hover:underline"
                    >
                      <span>Official Website</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Cast & Crew */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-stone-900 dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-600" />
                <span>Cast ({movie.cast?.length || 0})</span>
              </h3>
              {movie.cast && movie.cast.length > 0 ? (
                <ul className="divide-y divide-stone-200 dark:divide-zinc-800">
                  {movie.cast.map((entry, idx) => {
                    const celeb =
                      typeof entry.celebrity === 'object' ? entry.celebrity : null;
                    if (!celeb) return null;
                    return (
                      <li key={`${celeb._id}-${idx}`} className="py-2.5 flex items-center justify-between gap-3">
                        <Link
                          href={`/celebrities/${celeb._id}`}
                          className="flex items-center gap-3 hover:text-amber-600"
                        >
                          <img
                            src={celeb.profileImage?.url}
                            alt={celeb.displayName}
                            className="w-9 h-9 rounded-full object-cover"
                          />
                          <div>
                            <div className="text-sm font-semibold">{celeb.displayName}</div>
                            <div className="text-xs text-stone-500">
                              as {entry.characterName || 'Character TBA'}
                            </div>
                          </div>
                        </Link>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-stone-100 dark:bg-zinc-800">
                          {entry.roleType} #{entry.castOrder}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-xs text-stone-500">No cast members linked.</p>
              )}
            </div>

            <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-stone-900 dark:text-white">
                Crew ({movie.crew?.length || 0})
              </h3>
              {movie.crew && movie.crew.length > 0 ? (
                <ul className="divide-y divide-stone-200 dark:divide-zinc-800">
                  {movie.crew.map((entry, idx) => {
                    const celeb =
                      typeof entry.celebrity === 'object' ? entry.celebrity : null;
                    if (!celeb) return null;
                    return (
                      <li key={`${celeb._id}-${idx}`} className="py-2.5 flex items-center justify-between gap-3">
                        <Link
                          href={`/celebrities/${celeb._id}`}
                          className="flex items-center gap-3 hover:text-amber-600"
                        >
                          <img
                            src={celeb.profileImage?.url}
                            alt={celeb.displayName}
                            className="w-9 h-9 rounded-full object-cover"
                          />
                          <div className="text-sm font-semibold">{celeb.displayName}</div>
                        </Link>
                        <span className="text-xs text-stone-500 font-medium">
                          {entry.department}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-xs text-stone-500">No crew members linked.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
