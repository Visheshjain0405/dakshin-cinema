'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Bot,
  Play,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertCircle,
  ListChecks,
  ExternalLink,
  Loader2,
  ShieldCheck
} from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import type { ScrapeLog, ScraperStatusResponse } from '@/types';
import {
  fetchScrapeLogs,
  fetchScraperStatus,
  triggerScrapeRun
} from '@/services/api';
import { useToast } from '@/contexts/ToastContext';

export default function ScraperPage() {
  const { showToast } = useToast();
  const [statusData, setStatusData] = useState<ScraperStatusResponse | null>(null);
  const [recentLogs, setRecentLogs] = useState<ScrapeLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [st, logsRes] = await Promise.all([
        fetchScraperStatus(),
        fetchScrapeLogs(1, 5)
      ]);
      setStatusData(st);
      setRecentLogs(logsRes.items);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load scraper status');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Poll every 3s while a run is active; stop automatically when finished or unmounted
  const isRunning = Boolean(statusData?.isRunning || starting);
  useEffect(() => {
    if (!statusData?.isRunning) return;

    const timer = setInterval(() => {
      loadData();
    }, 3000);

    return () => clearInterval(timer);
  }, [statusData?.isRunning, loadData]);

  const handleStartScrape = async () => {
    setStarting(true);
    setErrorMsg('');
    try {
      const result = await triggerScrapeRun();
      showToast(
        `123Telugu scrape finished: ${result.savedCount} new draft(s), ${result.duplicateCount} duplicate(s) skipped.`,
        'success'
      );
      await loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Scraping failed';
      setErrorMsg(msg);
      showToast(msg, 'error');
      await loadData();
    } finally {
      setStarting(false);
    }
  };

  const lastRun = statusData?.lastRun;

  return (
    <AdminLayout
      title="123Telugu Scraper"
      subtitle="Single-website V1 editorial discovery respecting robots.txt (10s crawl-delay)"
    >
      {loading ? (
        <div className="py-20 flex items-center justify-center gap-2 text-sm text-stone-500 dark:text-zinc-400">
          <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
          <span>Loading scraper dashboard...</span>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Source Banner & Controls */}
          <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-xs">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-stone-900 dark:text-white">
                      {statusData?.scraper?.targetName || '123Telugu'}
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        isRunning
                          ? 'bg-sky-500/15 text-sky-700 dark:text-sky-400'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isRunning ? 'bg-sky-500 animate-pulse' : 'bg-emerald-500'
                        }`}
                      />
                      {isRunning ? 'Running' : 'Idle & Ready'}
                    </span>
                  </div>
                  <a
                    href={statusData?.scraper?.targetUrl || 'https://www.123telugu.com'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-stone-500 dark:text-zinc-400 hover:text-amber-600 mt-0.5"
                  >
                    <span>{statusData?.scraper?.targetUrl || 'https://www.123telugu.com'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500 dark:text-zinc-400 pt-1">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Crawl-delay: {((statusData?.scraper?.rateLimitMs || 10000) / 1000).toFixed(0)}s
                </span>
                <span>•</span>
                <span>Max items/run: {statusData?.scraper?.maxArticlesPerRun || 15}</span>
                <span>•</span>
                <span>Saves as Draft only</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/scraper/review"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800 text-xs sm:text-sm font-semibold text-stone-700 dark:text-zinc-200 transition"
              >
                <ListChecks className="w-4 h-4 text-amber-600" />
                <span>Review Discovered Articles</span>
              </Link>

              <button
                onClick={handleStartScrape}
                disabled={isRunning}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition cursor-pointer disabled:opacity-60"
              >
                {isRunning ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                <span>{isRunning ? 'Scraping 123Telugu...' : 'Start Scraping'}</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs sm:text-sm text-rose-700 dark:text-rose-300 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Last Run Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-4">
              <div className="text-xs text-stone-500 dark:text-zinc-400">Last Run</div>
              <div className="text-sm font-semibold text-stone-900 dark:text-white mt-1.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>
                  {lastRun?.startedAt ? new Date(lastRun.startedAt).toLocaleString() : 'Never'}
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-4">
              <div className="text-xs text-stone-500 dark:text-zinc-400">Discovered</div>
              <div className="text-2xl font-bold text-stone-900 dark:text-white mt-1">
                {lastRun?.discoveredCount ?? 0}
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-4">
              <div className="text-xs text-stone-500 dark:text-zinc-400">New Drafts Saved</div>
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                {lastRun?.savedCount ?? 0}
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-4">
              <div className="text-xs text-stone-500 dark:text-zinc-400">Duplicates Skipped</div>
              <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
                {lastRun?.duplicateCount ?? 0}
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-4">
              <div className="text-xs text-stone-500 dark:text-zinc-400">Failed Extractions</div>
              <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">
                {lastRun?.failedCount ?? 0}
              </div>
            </div>
          </div>

          {/* Recent Logs */}
          <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-stone-900 dark:text-white">
                Recent Scraping Logs
              </h3>
              <Link
                href="/scraper/logs"
                className="text-xs font-semibold text-amber-600 hover:underline"
              >
                View Full History &rarr;
              </Link>
            </div>

            {recentLogs.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-zinc-400 py-8 text-center">
                No scraping logs yet. Click &ldquo;Start Scraping&rdquo; to run your first 123Telugu fetch.
              </p>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-zinc-800">
                {recentLogs.map((log) => (
                  <div
                    key={log._id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      {log.status === 'completed' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : log.status === 'running' ? (
                        <RefreshCw className="w-4 h-4 text-sky-600 animate-spin" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-600" />
                      )}
                      <div>
                        <div className="font-semibold text-stone-800 dark:text-zinc-200">
                          {log.sourceName} ({log.triggeredBy})
                        </div>
                        <div className="text-stone-500 dark:text-zinc-400">
                          {new Date(log.startedAt).toLocaleString()} • {(log.durationMs / 1000).toFixed(1)}s
                        </div>
                      </div>
                    </div>

                    <div className="text-stone-600 dark:text-zinc-300 font-medium">
                      Found {log.discoveredCount} • Saved {log.savedCount} • Dupes {log.duplicateCount} • Failed {log.failedCount}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
