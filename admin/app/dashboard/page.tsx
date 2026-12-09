'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Newspaper,
  CheckCircle2,
  FileEdit,
  Bot,
  PlusCircle,
  ListChecks,
  ArrowRight,
  Loader2,
  Clock
} from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import type { DashboardStats } from '@/types';
import { fetchDashboardStats } from '@/services/api';
import { useToast } from '@/contexts/ToastContext';

export default function DashboardPage() {
  const { showToast } = useToast();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats()
      .then(setStats)
      .catch((err) => showToast(err.message || 'Failed to load dashboard', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const statCards = [
    {
      label: 'Total News',
      value: stats?.counts.totalNews ?? 0,
      icon: Newspaper,
      href: '/news',
      accent: 'text-stone-700 dark:text-zinc-200 bg-stone-100 dark:bg-zinc-800'
    },
    {
      label: 'Published',
      value: stats?.counts.publishedNews ?? 0,
      icon: CheckCircle2,
      href: '/news/published',
      accent: 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/15'
    },
    {
      label: 'Drafts',
      value: stats?.counts.draftNews ?? 0,
      icon: FileEdit,
      href: '/news/drafts',
      accent: 'text-amber-700 dark:text-amber-400 bg-amber-500/15'
    },
    {
      label: 'Scraped Articles',
      value: stats?.counts.scrapedNews ?? 0,
      icon: Bot,
      href: '/scraper/review',
      accent: 'text-sky-700 dark:text-sky-400 bg-sky-500/15'
    }
  ];

  return (
    <AdminLayout title="Dashboard" subtitle="Editorial overview & 123Telugu scraper activity">
      {loading ? (
        <div className="py-20 flex items-center justify-center gap-2 text-sm text-stone-500 dark:text-zinc-400">
          <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
          <span>Loading dashboard metrics...</span>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  href={card.href}
                  className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 hover:border-amber-500/40 transition-all shadow-xs flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-medium text-stone-500 dark:text-zinc-400">
                      {card.label}
                    </div>
                    <div className="text-2xl font-bold text-stone-900 dark:text-white mt-1">
                      {card.value}
                    </div>
                  </div>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.accent}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Quick Actions */}
          <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-stone-900 dark:text-white">
                Quick Editorial Actions
              </h2>
              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                Create original stories, review scraped drafts, or run the 123Telugu scraper.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/news/create"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Add News</span>
              </Link>
              <Link
                href="/scraper/review"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800 text-xs font-semibold text-stone-700 dark:text-zinc-200 transition"
              >
                <ListChecks className="w-4 h-4 text-amber-600" />
                <span>Review Queue</span>
              </Link>
              <Link
                href="/scraper"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800 text-xs font-semibold text-stone-700 dark:text-zinc-200 transition"
              >
                <Bot className="w-4 h-4 text-sky-600" />
                <span>123Telugu Scraper</span>
              </Link>
            </div>
          </div>

          {/* Recent News & Recent Scraping */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-stone-900 dark:text-white">
                  Recent News
                </h2>
                <Link
                  href="/news"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 hover:underline"
                >
                  <span>View all</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {!stats?.recentNews?.length ? (
                <p className="text-xs text-stone-500 dark:text-zinc-400 py-6 text-center">
                  No news articles yet.
                </p>
              ) : (
                <div className="divide-y divide-stone-100 dark:divide-zinc-800">
                  {stats.recentNews.map((item) => (
                    <Link
                      key={item._id}
                      href={`/news/${item._id}/edit`}
                      className="py-3 flex items-center justify-between gap-3 hover:bg-stone-50/70 dark:hover:bg-zinc-800/40 -mx-2 px-2 rounded-lg transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-stone-900 dark:text-zinc-100 truncate">
                          {item.title}
                        </div>
                        <div className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                          {typeof item.category === 'string' ? item.category : item.category?.name} •{' '}
                          {new Date(item.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize flex-shrink-0 ${
                          item.status === 'published'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {item.status}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-stone-900 dark:text-white">
                  Recent Scraping Activity
                </h2>
                <Link
                  href="/scraper/logs"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 hover:underline"
                >
                  <span>History</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {!stats?.recentScrapeLogs?.length ? (
                <p className="text-xs text-stone-500 dark:text-zinc-400 py-6 text-center">
                  No scraping runs recorded yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {stats.recentScrapeLogs.map((log) => (
                    <div
                      key={log._id}
                      className="p-3 rounded-xl border border-stone-100 dark:border-zinc-800 bg-stone-50/60 dark:bg-zinc-950/40 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-stone-800 dark:text-zinc-200">
                          {log.sourceName}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                            log.status === 'completed'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                              : log.status === 'running'
                              ? 'bg-sky-500/15 text-sky-700 dark:text-sky-400'
                              : 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          {log.status}
                        </span>
                      </div>
                      <div className="text-stone-500 dark:text-zinc-400 flex items-center gap-1.5">
                        <Clock className="w-3 h-3" />
                        <span>{new Date(log.startedAt).toLocaleString()}</span>
                      </div>
                      <div className="text-stone-600 dark:text-zinc-300">
                        Discovered: {log.discoveredCount} • Saved: {log.savedCount} • Duplicates:{' '}
                        {log.duplicateCount}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
