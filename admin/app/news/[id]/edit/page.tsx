'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import NewsEditor from '@/components/NewsEditor';
import type { NewsArticle } from '@/types';
import { fetchNewsById } from '@/services/api';
import { useToast } from '@/contexts/ToastContext';

export default function EditNewsPage() {
  const params = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [article, setArticle] = useState<NewsArticle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.id) return;
    fetchNewsById(params.id)
      .then(setArticle)
      .catch((err) => showToast(err.message || 'Failed to load article', 'error'))
      .finally(() => setLoading(false));
  }, [params?.id, showToast]);

  return (
    <AdminLayout title="Edit News" subtitle="Update article content, category, image, and SEO">
      {loading ? (
        <div className="py-20 flex items-center justify-center gap-2 text-sm text-stone-500 dark:text-zinc-400">
          <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
          <span>Loading article...</span>
        </div>
      ) : !article ? (
        <div className="py-16 text-center text-sm text-stone-500 dark:text-zinc-400">
          Article not found.
        </div>
      ) : (
        <NewsEditor initialArticle={article} backHref="/news" />
      )}
    </AdminLayout>
  );
}
