'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Send,
  ExternalLink,
  Search,
  Loader2,
  ListChecks,
  Calendar,
  EyeOff,
  RotateCcw,
  Edit3,
  Eye,
  X,
  AlertTriangle,
  Sparkles,
  User,
  FolderTree
} from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import type { PaginationMeta, ScrapedArticle } from '@/types';
import {
  fetchScrapedArticles,
  postScrapedToMainNews,
  updateScrapedArticleStatus
} from '@/services/api';
import { useToast } from '@/contexts/ToastContext';

function hasFullExtractedContent(art: ScrapedArticle): boolean {
  const content = (art.content || '').trim();
  const excerpt = (art.shortDescription || '').trim();
  if (!content) return false;
  if (content.length < 180) return false;
  if (content === excerpt) return false;
  return true;
}

export default function ScraperNewsPage() {
  const { showToast } = useToast();
  const [articles, setArticles] = useState<ScrapedArticle[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1
  });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [postingIds, setPostingIds] = useState<Record<string, boolean>>({});
  const [viewingArticle, setViewingArticle] = useState<ScrapedArticle | null>(null);

  const loadScraped = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchScrapedArticles({
        page,
        limit: 12,
        status: statusFilter || undefined,
        search: search.trim() || undefined
      });
      setArticles(res.items);
      setMeta(res.meta);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to load Scraper News', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search, showToast]);

  useEffect(() => {
    loadScraped();
  }, [loadScraped]);

  const handleStatusChange = async (
    art: ScrapedArticle,
    nextStatus: 'pending' | 'selected' | 'ignored'
  ) => {
    setBusyId(art._id);
    try {
      await updateScrapedArticleStatus(art._id, nextStatus);
      showToast(`Marked as ${nextStatus}`, 'info');
      await loadScraped();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to update status', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handlePostToMainNews = async (art: ScrapedArticle) => {
    if (postingIds[art._id]) return;

    setPostingIds((prev) => ({ ...prev, [art._id]: true }));
    try {
      const createdDraft = await postScrapedToMainNews(art._id);
      const transferredAt = new Date().toISOString();

      setArticles((prev) =>
        prev.map((item) =>
          item._id === art._id
            ? {
                ...item,
                reviewStatus: 'transferred',
                transferredNewsId: createdDraft._id,
                transferredAt
              }
            : item
        )
      );

      setViewingArticle((prev) =>
        prev && prev._id === art._id
          ? {
              ...prev,
              reviewStatus: 'transferred',
              transferredNewsId: createdDraft._id,
              transferredAt
            }
          : prev
      );

      showToast(
        'Article rewritten successfully and saved as a Main News draft.',
        'success'
      );
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : 'Failed to generate AI draft',
        'error'
      );
    } finally {
      setPostingIds((prev) => {
        const next = { ...prev };
        delete next[art._id];
        return next;
      });
    }
  };

  return (
    <AdminLayout
      title="Scraper News"
      subtitle="Inspect 123Telugu records and generate AI-written Main News drafts"
    >
      <div className="space-y-5">
        {/* Filters & Search */}
        <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
            {[
              { key: '', label: 'All' },
              { key: 'pending', label: 'Pending' },
              { key: 'selected', label: 'Selected' },
              { key: 'transferred', label: 'Transferred' },
              { key: 'ignored', label: 'Ignored' }
            ].map((tab) => (
              <button
                key={tab.key || 'all'}
                onClick={() => {
                  setPage(1);
                  setStatusFilter(tab.key);
                }}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  statusFilter === tab.key
                    ? 'bg-amber-600 text-white'
                    : 'text-stone-600 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search scraped titles..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs sm:text-sm text-stone-900 dark:text-white focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-stone-500 dark:text-zinc-400">
            <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
            <span>Loading Scraper News...</span>
          </div>
        ) : articles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 py-16 text-center space-y-2">
            <ListChecks className="w-10 h-10 text-stone-300 dark:text-zinc-700 mx-auto" />
            <div className="text-sm font-medium text-stone-700 dark:text-zinc-300">
              No scraped records found
            </div>
            <Link
              href="/scraper"
              className="inline-block text-xs font-semibold text-amber-600 hover:underline"
            >
              Run 123Telugu Scraper &rarr;
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {articles.map((art) => {
              const isTransferred = art.reviewStatus === 'transferred';
              const isBusy = busyId === art._id;
              const isPosting = Boolean(postingIds[art._id]);

              return (
                <article
                  key={art._id}
                  className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 overflow-hidden flex flex-col shadow-xs"
                >
                  <div
                    onClick={() => setViewingArticle(art)}
                    className="relative h-44 bg-stone-100 dark:bg-zinc-950 cursor-pointer"
                  >
                    {art.imageUrl ? (
                      <img
                        src={art.imageUrl}
                        alt={art.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-stone-400">
                        No featured image
                      </div>
                    )}
                    <span
                      className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                        isTransferred
                          ? 'bg-emerald-600 text-white'
                          : art.reviewStatus === 'ignored'
                          ? 'bg-zinc-600 text-white'
                          : art.reviewStatus === 'selected'
                          ? 'bg-sky-600 text-white'
                          : 'bg-amber-600 text-white'
                      }`}
                    >
                      {art.reviewStatus}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col space-y-3">
                    <h3
                      onClick={() => setViewingArticle(art)}
                      className="text-sm font-semibold text-stone-900 dark:text-white line-clamp-2 leading-snug cursor-pointer hover:text-amber-600 transition-colors"
                    >
                      {art.title}
                    </h3>

                    <p className="text-xs text-stone-600 dark:text-zinc-400 line-clamp-3 flex-1">
                      {art.shortDescription || 'No description extracted.'}
                    </p>

                    <div className="text-[11px] text-stone-500 dark:text-zinc-500 space-y-1 pt-2 border-t border-stone-100 dark:border-zinc-800">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3 h-3" />
                        <span>Scraped: {new Date(art.scrapedAt).toLocaleDateString()}</span>
                      </div>
                      {art.publishedAt && (
                        <div>Source Pub: {new Date(art.publishedAt).toLocaleDateString()}</div>
                      )}
                      <a
                        href={art.originalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-amber-600 hover:underline truncate max-w-full"
                      >
                        <span>Original {art.sourceName} Link</span>
                        <ExternalLink className="w-3 h-3 flex-shrink-0" />
                      </a>
                    </div>

                    {/* Actions */}
                    <div className="pt-2 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setViewingArticle(art)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800 text-stone-800 dark:text-zinc-200 text-xs font-semibold transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>

                      {isTransferred && art.transferredNewsId ? (
                        <Link
                          href={`/news/${art.transferredNewsId}/edit`}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-semibold transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Open Draft</span>
                        </Link>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={isPosting || isBusy}
                            onClick={() => handlePostToMainNews(art)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60"
                          >
                            {isPosting ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5" />
                            )}
                            <span>{isPosting ? 'Rewriting...' : 'Post to Main News'}</span>
                          </button>

                          {art.reviewStatus === 'ignored' ? (
                            <button
                              disabled={isBusy || isPosting}
                              onClick={() => handleStatusChange(art, 'pending')}
                              className="p-2 rounded-xl border border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
                              title="Restore to Pending"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          ) : (
                            <button
                              disabled={isBusy || isPosting}
                              onClick={() => handleStatusChange(art, 'ignored')}
                              className="p-2 rounded-xl border border-stone-200 dark:border-zinc-700 text-stone-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                              title="Ignore"
                            >
                              <EyeOff className="w-4 h-4" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Scraped Article Detail Modal */}
      {viewingArticle && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setViewingArticle(null)}
        >
          <div
            className="max-w-3xl w-full max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-600 uppercase tracking-wider">
                <span>{viewingArticle.sourceName}</span>
                <span>•</span>
                <span>{viewingArticle.reviewStatus}</span>
              </div>
              <button
                onClick={() => setViewingArticle(null)}
                className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {viewingArticle.imageUrl && (
                <img
                  src={viewingArticle.imageUrl}
                  alt={viewingArticle.title}
                  className="w-full max-h-72 object-cover rounded-xl border border-stone-200 dark:border-zinc-800"
                />
              )}

              <h2 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-white leading-snug">
                {viewingArticle.title}
              </h2>

              {/* Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-stone-50 dark:bg-zinc-950/60 border border-stone-200 dark:border-zinc-800 text-xs text-stone-600 dark:text-zinc-400">
                <div className="flex items-center gap-1.5">
                  <FolderTree className="w-3.5 h-3.5 text-amber-600" />
                  <span>Category: {viewingArticle.categoryName || 'Tollywood'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-amber-600" />
                  <span>Author: {viewingArticle.author || 'Not listed'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-600" />
                  <span>
                    Published:{' '}
                    {viewingArticle.publishedAt
                      ? new Date(viewingArticle.publishedAt).toLocaleString()
                      : 'Not available'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-600" />
                  <span>Scraped: {new Date(viewingArticle.scrapedAt).toLocaleString()}</span>
                </div>
                <div className="sm:col-span-2 truncate">
                  <a
                    href={viewingArticle.originalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-amber-600 hover:underline font-medium"
                  >
                    <span>{viewingArticle.originalUrl}</span>
                    <ExternalLink className="w-3 h-3 flex-shrink-0" />
                  </a>
                </div>
              </div>

              {/* Extraction Status Notice if full content unavailable */}
              {!hasFullExtractedContent(viewingArticle) && (
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-300 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>
                    Full article body was not extracted from the feed; showing available source summary/excerpt only.
                  </span>
                </div>
              )}

              {/* Content */}
              <div className="space-y-3 text-sm text-stone-800 dark:text-zinc-200 leading-relaxed whitespace-pre-line">
                {viewingArticle.content || viewingArticle.shortDescription || 'No text content extracted.'}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-stone-200 dark:border-zinc-800 bg-stone-50 dark:bg-zinc-950/60 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setViewingArticle(null)}
                className="px-4 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-semibold text-stone-700 dark:text-zinc-200 cursor-pointer"
              >
                Close
              </button>

              {viewingArticle.reviewStatus === 'transferred' && viewingArticle.transferredNewsId ? (
                <Link
                  href={`/news/${viewingArticle.transferredNewsId}/edit`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold"
                >
                  <Edit3 className="w-4 h-4" />
                  <span>Open Draft in Main News</span>
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={Boolean(postingIds[viewingArticle._id])}
                  onClick={() => handlePostToMainNews(viewingArticle)}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold transition cursor-pointer disabled:opacity-60"
                >
                  {postingIds[viewingArticle._id] ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>
                    {postingIds[viewingArticle._id]
                      ? 'Rewriting...'
                      : 'Post to Main News'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
