'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Edit3,
  Eye,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  Users
} from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import type { Celebrity, PaginationMeta } from '@/types';
import { deleteCelebrity, fetchCelebrities } from '@/services/api';
import { useToast } from '@/contexts/ToastContext';

const PROFESSIONS = [
  'Actor',
  'Actress',
  'Director',
  'Producer',
  'Writer',
  'Music Director',
  'Cinematographer',
  'Editor',
  'Other'
];

export default function CelebritiesListPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<Celebrity[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1
  });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [profession, setProfession] = useState('');
  const [featuredFilter, setFeaturedFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadCelebrities = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchCelebrities({
        page,
        limit: 12,
        search: search.trim() || undefined,
        profession: profession || undefined,
        isFeatured: featuredFilter || undefined
      });
      setItems(res.items);
      setMeta(res.meta);
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : 'Failed to load celebrities',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, profession, featuredFilter, showToast]);

  useEffect(() => {
    loadCelebrities();
  }, [loadCelebrities]);

  const handleDelete = async (celeb: Celebrity) => {
    const confirmed = window.confirm(
      `Delete "${celeb.displayName}"? Any cast or crew references in Movies will be safely removed.`
    );
    if (!confirmed) return;

    setDeletingId(celeb._id);
    try {
      await deleteCelebrity(celeb._id);
      showToast(`${celeb.displayName} deleted`, 'info');
      await loadCelebrities();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : 'Failed to delete celebrity',
        'error'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AdminLayout
      title="Celebrities"
      subtitle="Manage actors, actresses, directors, and cinema technicians"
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
                placeholder="Search name or birthplace..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs sm:text-sm text-stone-900 dark:text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <select
              value={profession}
              onChange={(e) => {
                setPage(1);
                setProfession(e.target.value);
              }}
              className="px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs sm:text-sm text-stone-900 dark:text-white"
            >
              <option value="">All Professions</option>
              {PROFESSIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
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
            href="/celebrities/create"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Celebrity</span>
          </Link>
        </div>

        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-stone-500">
            <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
            <span>Loading celebrities...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 py-16 text-center space-y-2">
            <Users className="w-10 h-10 text-stone-300 dark:text-zinc-700 mx-auto" />
            <div className="text-sm font-medium text-stone-700 dark:text-zinc-300">
              No celebrities found
            </div>
            <Link
              href="/celebrities/create"
              className="inline-block text-xs font-semibold text-amber-600 hover:underline"
            >
              Create your first celebrity profile &rarr;
            </Link>
          </div>
        ) : (
          <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-stone-50 dark:bg-zinc-950 border-b border-stone-200 dark:border-zinc-800 text-[11px] uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                  <tr>
                    <th className="px-4 py-3">Celebrity</th>
                    <th className="px-4 py-3">Professions</th>
                    <th className="px-4 py-3">Birthplace</th>
                    <th className="px-4 py-3">Featured</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-zinc-800">
                  {items.map((celeb) => (
                    <tr
                      key={celeb._id}
                      className="hover:bg-stone-50/70 dark:hover:bg-zinc-800/40"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={celeb.profileImage?.url}
                            alt={celeb.profileImage?.alt || celeb.displayName}
                            className="w-10 h-10 rounded-full object-cover border border-stone-200 dark:border-zinc-700 shrink-0"
                          />
                          <div>
                            <Link
                              href={`/celebrities/${celeb._id}`}
                              className="font-semibold text-stone-900 dark:text-white hover:text-amber-600"
                            >
                              {celeb.displayName}
                            </Link>
                            <div className="text-[11px] text-stone-500 dark:text-zinc-400">
                              {celeb.fullName}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-stone-700 dark:text-zinc-300">
                        {celeb.professions.join(', ')}
                      </td>
                      <td className="px-4 py-3 text-stone-600 dark:text-zinc-400">
                        {celeb.birthplace || '—'}
                      </td>
                      <td className="px-4 py-3">
                        {celeb.isFeatured ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400">
                            <Star className="w-3 h-3" />
                            Featured
                          </span>
                        ) : (
                          <span className="text-stone-400 text-xs">No</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                            celeb.publishStatus === 'published'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                              : 'bg-stone-200 dark:bg-zinc-800 text-stone-700 dark:text-zinc-300'
                          }`}
                        >
                          {celeb.publishStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-stone-500 dark:text-zinc-400 text-xs">
                        {new Date(celeb.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/celebrities/${celeb._id}`}
                            className="p-1.5 rounded-lg border border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800"
                            title="View"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Link>
                          <Link
                            href={`/celebrities/${celeb._id}/edit`}
                            className="p-1.5 rounded-lg border border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800"
                            title="Edit"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            disabled={deletingId === celeb._id}
                            onClick={() => handleDelete(celeb)}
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
