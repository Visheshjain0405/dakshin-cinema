'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Search,
  Edit3,
  Trash2,
  RotateCcw,
  CheckCircle2,
  FileEdit,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Newspaper
} from 'lucide-react';
import type { Category, NewsArticle, PaginationMeta } from '@/types';
import {
  deleteNewsPermanently,
  fetchCategories,
  fetchNewsList,
  restoreNews,
  trashNews,
  updateNewsStatus
} from '@/services/api';
import { useToast } from '@/contexts/ToastContext';

interface NewsListViewProps {
  mode: 'all' | 'drafts' | 'published' | 'trash';
}

export default function NewsListView({ mode }: NewsListViewProps) {
  const { showToast } = useToast();
  const [items, setItems] = useState<NewsArticle[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchCategories().then(setCategories).catch(() => {});
  }, []);

  const loadArticles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchNewsList({
        page,
        limit: 12,
        search: search.trim() || undefined,
        category: categoryFilter || undefined,
        status:
          mode === 'drafts'
            ? 'draft'
            : mode === 'published'
            ? 'published'
            : statusFilter === 'draft' || statusFilter === 'published'
            ? statusFilter
            : undefined,
        trashed: mode === 'trash' ? true : undefined,
        dateFrom: dateFrom || undefined
      });
      setItems(res.items);
      setMeta(res.meta);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to load news', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryFilter, statusFilter, dateFrom, mode, showToast]);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

  const handleToggleStatus = async (art: NewsArticle) => {
    const nextStatus = art.status === 'published' ? 'draft' : 'published';
    setBusyId(art._id);
    try {
      await updateNewsStatus(art._id, nextStatus);
      showToast(
        nextStatus === 'published' ? 'Article published' : 'Moved to drafts',
        'success'
      );
      await loadArticles();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Action failed', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleTrash = async (art: NewsArticle) => {
    setBusyId(art._id);
    try {
      await trashNews(art._id);
      showToast('Moved to trash', 'info');
      await loadArticles();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to trash article', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRestore = async (art: NewsArticle) => {
    setBusyId(art._id);
    try {
      await restoreNews(art._id);
      showToast('Article restored', 'success');
      await loadArticles();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to restore article', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeletePermanent = async (art: NewsArticle) => {
    if (!window.confirm(`Permanently delete "${art.title}"? This cannot be undone.`)) return;
    setBusyId(art._id);
    try {
      await deleteNewsPermanently(art._id);
      showToast('Article permanently deleted', 'success');
      await loadArticles();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to delete article', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const inputClass =
    'px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs sm:text-sm text-stone-800 dark:text-zinc-200 focus:outline-none focus:border-amber-500';

  return (
    <div className="space-y-5">
      {/* Filters Bar */}
      <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search articles..."
            className={`${inputClass} w-full pl-9`}
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setPage(1);
            setCategoryFilter(e.target.value);
          }}
          className={inputClass}
          aria-label="Filter by category"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat._id}>
              {cat.name}
            </option>
          ))}
        </select>

        {mode === 'all' && (
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className={inputClass}
            aria-label="Filter by status"
          >
            <option value="">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        )}

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setPage(1);
            setDateFrom(e.target.value);
          }}
          className={inputClass}
          aria-label="Filter from date"
        />
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 overflow-hidden shadow-xs">
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-stone-500 dark:text-zinc-400">
            <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
            <span>Loading articles...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Newspaper className="w-10 h-10 text-stone-300 dark:text-zinc-700 mx-auto" />
            <div className="text-sm font-medium text-stone-700 dark:text-zinc-300">
              No articles found
            </div>
            <p className="text-xs text-stone-500 dark:text-zinc-500">
              Try adjusting your filters or create a new article.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 dark:border-zinc-800 text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 bg-stone-50/80 dark:bg-zinc-950/40">
                  <th className="py-3 px-4">Article</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-zinc-800/80 text-sm">
                {items.map((art) => {
                  const catName =
                    typeof art.category === 'string' ? art.category : art.category?.name || '—';
                  const isBusy = busyId === art._id;

                  return (
                    <tr
                      key={art._id}
                      className="hover:bg-stone-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 max-w-md">
                        <div className="font-medium text-stone-900 dark:text-white line-clamp-1">
                          {art.title}
                        </div>
                        <div className="text-xs text-stone-500 dark:text-zinc-400 line-clamp-1 mt-0.5">
                          /{art.slug}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-stone-600 dark:text-zinc-300">
                        {catName}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                            art.status === 'published'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {art.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-stone-500 dark:text-zinc-400">
                        {art.source?.isScraped ? art.source.siteName || 'Scraped' : 'Editorial'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-stone-500 dark:text-zinc-400 whitespace-nowrap">
                        {new Date(art.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {mode !== 'trash' ? (
                            <>
                              <Link
                                href={`/news/${art._id}/edit`}
                                className="p-1.5 rounded-lg text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800"
                                title="Edit"
                              >
                                <Edit3 className="w-4 h-4" />
                              </Link>
                              <button
                                disabled={isBusy}
                                onClick={() => handleToggleStatus(art)}
                                className="p-1.5 rounded-lg text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer disabled:opacity-40"
                                title={art.status === 'published' ? 'Move to Draft' : 'Publish'}
                              >
                                {art.status === 'published' ? (
                                  <FileEdit className="w-4 h-4 text-amber-600" />
                                ) : (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                )}
                              </button>
                              <button
                                disabled={isBusy}
                                onClick={() => handleTrash(art)}
                                className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer disabled:opacity-40"
                                title="Move to Trash"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                disabled={isBusy}
                                onClick={() => handleRestore(art)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Restore</span>
                              </button>
                              <button
                                disabled={isBusy}
                                onClick={() => handleDeletePermanent(art)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {meta.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-stone-200 dark:border-zinc-800 flex items-center justify-between text-xs text-stone-500 dark:text-zinc-400">
            <span>
              Page {meta.page} of {meta.totalPages} ({meta.total} total)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="p-1.5 rounded-lg border border-stone-200 dark:border-zinc-800 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 rounded-lg border border-stone-200 dark:border-zinc-800 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
