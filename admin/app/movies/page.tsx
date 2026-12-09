'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Clapperboard,
  Edit3,
  Eye,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2
} from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import type { Movie, MovieStatus, PaginationMeta } from '@/types';
import { deleteMovie, fetchMovies } from '@/services/api';
import { useToast } from '@/contexts/ToastContext';

const MOVIE_STATUSES: MovieStatus[] = [
  'Upcoming',
  'Released',
  'Postponed',
  'Cancelled'
];

export default function MoviesListPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<Movie[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1
  });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [movieStatus, setMovieStatus] = useState('');
  const [featuredFilter, setFeaturedFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadMovies = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchMovies({
        page,
        limit: 12,
        search: search.trim() || undefined,
        movieStatus: movieStatus || undefined,
        isFeatured: featuredFilter || undefined
      });
      setItems(res.items);
      setMeta(res.meta);
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : 'Failed to load movies',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, movieStatus, featuredFilter, showToast]);

  useEffect(() => {
    loadMovies();
  }, [loadMovies]);

  const handleDelete = async (movie: Movie) => {
    const confirmed = window.confirm(
      `Delete "${movie.title}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingId(movie._id);
    try {
      await deleteMovie(movie._id);
      showToast(`${movie.title} deleted`, 'info');
      await loadMovies();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : 'Failed to delete movie',
        'error'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AdminLayout
      title="Movies"
      subtitle="Manage movie database entries, release status, and cast/crew links"
    >
      <div className="space-y-5">
        <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                placeholder="Search title, language, studio..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs sm:text-sm text-stone-900 dark:text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <select
              value={movieStatus}
              onChange={(e) => {
                setPage(1);
                setMovieStatus(e.target.value);
              }}
              className="px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs sm:text-sm text-stone-900 dark:text-white"
            >
              <option value="">All Release Statuses</option>
              {MOVIE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={featuredFilter}
              onChange={(e) => {
                setPage(1);
                setFeaturedFilter(e.target.value);
              }}
              className="px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs sm:text-sm text-stone-900 dark:text-white"
            >
              <option value="">All Visibility</option>
              <option value="true">Featured Only</option>
              <option value="false">Non-Featured</option>
            </select>
          </div>

          <Link
            href="/movies/create"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Movie</span>
          </Link>
        </div>

        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-stone-500">
            <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
            <span>Loading movies...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 py-16 text-center space-y-2">
            <Clapperboard className="w-10 h-10 text-stone-300 dark:text-zinc-700 mx-auto" />
            <div className="text-sm font-medium text-stone-700 dark:text-zinc-300">
              No movies found
            </div>
            <Link
              href="/movies/create"
              className="inline-block text-xs font-semibold text-amber-600 hover:underline"
            >
              Add your first movie &rarr;
            </Link>
          </div>
        ) : (
          <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-stone-50 dark:bg-zinc-950 border-b border-stone-200 dark:border-zinc-800 text-[11px] uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                  <tr>
                    <th className="px-4 py-3">Movie</th>
                    <th className="px-4 py-3">Language</th>
                    <th className="px-4 py-3">Release</th>
                    <th className="px-4 py-3">Movie Status</th>
                    <th className="px-4 py-3">Publish</th>
                    <th className="px-4 py-3">Credits</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-zinc-800">
                  {items.map((movie) => (
                    <tr
                      key={movie._id}
                      className="hover:bg-stone-50/70 dark:hover:bg-zinc-800/40"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-14 rounded-lg bg-stone-100 dark:bg-zinc-800 overflow-hidden shrink-0 border border-stone-200 dark:border-zinc-700">
                            {movie.posterImage?.url && (
                              <img
                                src={movie.posterImage.url}
                                alt={movie.posterImage.alt || movie.title}
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                          <div>
                            <Link
                              href={`/movies/${movie._id}`}
                              className="font-semibold text-stone-900 dark:text-white hover:text-amber-600 inline-flex items-center gap-1.5"
                            >
                              <span>{movie.title}</span>
                              {movie.isFeatured && (
                                <Star className="w-3.5 h-3.5 text-amber-500" />
                              )}
                            </Link>
                            <div className="text-[11px] text-stone-500 dark:text-zinc-400">
                              {movie.genres.join(', ') || 'No genres'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-stone-700 dark:text-zinc-300">
                        {movie.language}
                      </td>
                      <td className="px-4 py-3 text-stone-600 dark:text-zinc-400 text-xs">
                        {movie.releaseDate
                          ? new Date(movie.releaseDate).toLocaleDateString()
                          : 'TBA'}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400">
                          {movie.movieStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                            movie.publishStatus === 'published'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                              : 'bg-stone-200 dark:bg-zinc-800 text-stone-700 dark:text-zinc-300'
                          }`}
                        >
                          {movie.publishStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-500 dark:text-zinc-400">
                        {movie.cast?.length || 0} cast &bull; {movie.crew?.length || 0} crew
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/movies/${movie._id}`}
                            className="p-1.5 rounded-lg border border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800"
                            title="View"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Link>
                          <Link
                            href={`/movies/${movie._id}/edit`}
                            className="p-1.5 rounded-lg border border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800"
                            title="Edit"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            disabled={deletingId === movie._id}
                            onClick={() => handleDelete(movie)}
                            className="p-1.5 rounded-lg border border-stone-200 dark:border-zinc-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer disabled:opacity-50"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {meta.totalPages > 1 && (
              <div className="px-4 py-3 border-t border-stone-200 dark:border-zinc-800 flex items-center justify-between text-xs text-stone-500">
                <span>
                  Page {meta.page} of {meta.totalPages} ({meta.total} total)
                </span>
                <div className="flex gap-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="px-3 py-1 rounded-lg border border-stone-200 dark:border-zinc-700 disabled:opacity-50 cursor-pointer"
                  >
                    Prev
                  </button>
                  <button
                    disabled={page >= meta.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="px-3 py-1 rounded-lg border border-stone-200 dark:border-zinc-700 disabled:opacity-50 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
