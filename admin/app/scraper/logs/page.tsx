'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Loader2, History, ChevronLeft, ChevronRight } from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import type { PaginationMeta, ScrapeLog } from '@/types';
import { fetchScrapeLogs } from '@/services/api';
import { useToast } from '@/contexts/ToastContext';

export default function ScrapeLogsPage() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState<ScrapeLog[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchScrapeLogs(page, 15);
      setLogs(res.items);
      setMeta(res.meta);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to load logs', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, showToast]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <AdminLayout title="Scraping History" subtitle="Audit trail of all 123Telugu scraping runs and errors">
      <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 overflow-hidden shadow-xs">
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-stone-500 dark:text-zinc-400">
            <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
            <span>Loading scraping history...</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <History className="w-10 h-10 text-stone-300 dark:text-zinc-700 mx-auto" />
            <div className="text-sm font-medium text-stone-700 dark:text-zinc-300">
              No scraping history recorded
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 dark:border-zinc-800 text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 bg-stone-50/80 dark:bg-zinc-950/40">
                  <th className="py-3 px-4">Started</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Discovered</th>
                  <th className="py-3 px-4">Saved</th>
                  <th className="py-3 px-4">Duplicates</th>
                  <th className="py-3 px-4">Failed</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Errors</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-zinc-800 text-xs">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-stone-50/70 dark:hover:bg-zinc-800/40">
                    <td className="py-3 px-4 whitespace-nowrap text-stone-600 dark:text-zinc-300">
                      {new Date(log.startedAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-medium text-stone-900 dark:text-white">
                      {log.sourceName}
                    </td>
                    <td className="py-3 px-4">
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
                    </td>
                    <td className="py-3 px-4">{log.discoveredCount}</td>
                    <td className="py-3 px-4 font-semibold text-emerald-600 dark:text-emerald-400">
                      {log.savedCount}
                    </td>
                    <td className="py-3 px-4 text-amber-600 dark:text-amber-400">
                      {log.duplicateCount}
                    </td>
                    <td className="py-3 px-4 text-rose-600 dark:text-rose-400">
                      {log.failedCount}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {(log.durationMs / 1000).toFixed(1)}s
                    </td>
                    <td className="py-3 px-4 max-w-xs truncate text-rose-600 dark:text-rose-400">
                      {log.errorMessages?.length ? log.errorMessages.join(' | ') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-stone-200 dark:border-zinc-800 flex items-center justify-between text-xs text-stone-500 dark:text-zinc-400">
            <span>
              Page {meta.page} of {meta.totalPages}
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
    </AdminLayout>
  );
}
