'use client';

import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sparkles,
  RefreshCw,
  Search as SeoIcon
} from 'lucide-react';
import type { SeoValidationReport } from '@/types';

interface SeoPanelProps {
  report: SeoValidationReport | null;
  loadingReport: boolean;
  canRegenerateSeo: boolean;
  regeneratingSeo: boolean;
  onRegenerateSeo: () => void;
  internalLinkSuggestions?: string[];
}

const GROUPS = [
  'Basic SEO',
  'Additional SEO',
  'Title Readability',
  'Content Readability'
] as const;

export default function SeoPanel({
  report,
  loadingReport,
  canRegenerateSeo,
  regeneratingSeo,
  onRegenerateSeo,
  internalLinkSuggestions = []
}: SeoPanelProps) {
  const summary = report?.summary;
  const totalChecks = summary?.totalChecks ?? 0;
  const scorePercentage =
    summary?.scorePercentage ??
    (totalChecks > 0
      ? Math.round((((summary?.passCount ?? 0) + (summary?.warningCount ?? 0) * 0.5) / totalChecks) * 100)
      : 0);
  const scoreBadgeClass =
    scorePercentage >= 80
      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
      : scorePercentage >= 50
      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30'
      : 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30';
  const scoreBarClass =
    scorePercentage >= 80
      ? 'bg-emerald-500'
      : scorePercentage >= 50
      ? 'bg-amber-500'
      : 'bg-rose-500';

  return (
    <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <SeoIcon className="w-4 h-4 text-amber-600" />
          <h3 className="text-sm font-semibold text-stone-900 dark:text-white">
            SEO & Readability Checklist
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {report && (
            <div className="flex items-center gap-1.5 text-[11px] font-semibold">
              <span className={`px-2.5 py-0.5 rounded-full border font-bold ${scoreBadgeClass}`}>
                SEO {scorePercentage}%
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                {summary?.passCount ?? 0} Pass
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400">
                {summary?.warningCount ?? 0} Warn
              </span>
              <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-400">
                {summary?.errorCount ?? 0} Error
              </span>
            </div>
          )}

          {canRegenerateSeo && (
            <button
              type="button"
              disabled={regeneratingSeo}
              onClick={onRegenerateSeo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800 text-xs font-semibold text-stone-700 dark:text-zinc-200 transition cursor-pointer disabled:opacity-50"
            >
              {regeneratingSeo ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-600" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              )}
              <span>{regeneratingSeo ? 'Updating SEO...' : 'Regenerate SEO'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Metrics Row */}
      {report && (
        <div className="space-y-2.5">
          <div className="h-1.5 w-full rounded-full bg-stone-200 dark:bg-zinc-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${scoreBarClass}`}
              style={{ width: `${Math.min(100, Math.max(0, scorePercentage))}%` }}
            />
          </div>
          <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-stone-50 dark:bg-zinc-950/60 border border-stone-200 dark:border-zinc-800 text-xs">
          <div>
            <div className="text-stone-500 dark:text-zinc-400 text-[11px]">Word Count</div>
            <div
              className={`font-bold ${
                report.wordCount >= 400 && report.wordCount <= 650
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {report.wordCount} words
            </div>
          </div>
          <div>
            <div className="text-stone-500 dark:text-zinc-400 text-[11px]">Keyword Uses</div>
            <div className="font-bold text-stone-900 dark:text-white">
              {report.bodyKwOccurrences} ({report.keywordDensity}%)
            </div>
          </div>
          <div>
            <div className="text-stone-500 dark:text-zinc-400 text-[11px]">H2 / H3 Count</div>
            <div className="font-bold text-stone-900 dark:text-white">
              {report.headingsCount} headings
            </div>
          </div>
        </div>
        </div>
      )}

      {/* Checklist Groups */}
      {loadingReport && !report ? (
        <div className="text-xs text-stone-400 py-4 text-center">Running SEO checks...</div>
      ) : report ? (
        <div className="space-y-4">
          {GROUPS.map((groupName) => {
            const items = report.checks.filter((c) => c.category === groupName);
            if (items.length === 0) return null;

            return (
              <div key={groupName} className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                  {groupName}
                </div>
                <div className="space-y-1.5">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start gap-2 text-xs p-2 rounded-lg bg-stone-50/70 dark:bg-zinc-950/40 border border-stone-100 dark:border-zinc-800/80"
                    >
                      {item.status === 'pass' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                      ) : item.status === 'warning' ? (
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="font-semibold text-stone-800 dark:text-zinc-200">
                          {item.label}
                        </div>
                        <div className="text-stone-500 dark:text-zinc-400 text-[11px]">
                          {item.message}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* Internal Link Suggestions */}
      {internalLinkSuggestions.length > 0 && (
        <div className="pt-2 border-t border-stone-100 dark:border-zinc-800 space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
            Internal Link Suggestions
          </div>
          <ul className="list-disc pl-4 text-xs text-stone-600 dark:text-zinc-400 space-y-0.5">
            {internalLinkSuggestions.map((s, idx) => (
              <li key={idx}>{s}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
