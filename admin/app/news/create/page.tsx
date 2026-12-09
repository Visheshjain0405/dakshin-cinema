'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2, AlertCircle } from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import NewsEditor from '@/components/NewsEditor';
import type { ScrapedArticle } from '@/types';
import { fetchScrapedArticleById } from '@/services/api';

function CreateNewsContent() {
  const searchParams = useSearchParams();
  const fromScrapedId = searchParams.get('fromScraped');

  const [scrapedSource, setScrapedSource] = useState<ScrapedArticle | null>(null);
  const [loading, setLoading] = useState(Boolean(fromScrapedId));
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!fromScrapedId) return;
    setLoading(true);
    fetchScrapedArticleById(fromScrapedId)
      .then((item) => {
        if (item.reviewStatus === 'transferred' && item.transferredNewsId) {
          setErrorMsg('This scraped article has already been transferred to Main News.');
        }
        setScrapedSource(item);
      })
      .catch((err) => {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load scraped article');
      })
      .finally(() => setLoading(false));
  }, [fromScrapedId]);

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-sm text-stone-500 dark:text-zinc-400">
        <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
        <span>Loading scraped article into Main News Editor...</span>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="max-w-xl mx-auto rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-6 space-y-3 text-sm text-rose-800 dark:text-rose-200">
        <div className="flex items-center gap-2 font-semibold">
          <AlertCircle className="w-5 h-5" />
          <span>Transfer Blocked</span>
        </div>
        <p className="text-xs">{errorMsg}</p>
        <div className="flex items-center gap-3 pt-2">
          <Link
            href="/scraper/review"
            className="px-3.5 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-stone-800 dark:text-zinc-200"
          >
            Back to Scraper News
          </Link>
          {scrapedSource?.transferredNewsId && (
            <Link
              href={`/news/${scrapedSource.transferredNewsId}/edit`}
              className="px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold"
            >
              Open in Main News
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <NewsEditor
      scrapedSource={scrapedSource}
      backHref={fromScrapedId ? '/scraper/review' : '/news'}
    />
  );
}

export default function CreateNewsPage() {
  return (
    <AdminLayout
      title="Add News"
      subtitle="Compose a new Main News article or review a transferred Scraper News item"
    >
      <Suspense
        fallback={
          <div className="py-20 flex items-center justify-center gap-2 text-sm text-stone-500">
            <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
            <span>Loading editor...</span>
          </div>
        }
      >
        <CreateNewsContent />
      </Suspense>
    </AdminLayout>
  );
}
