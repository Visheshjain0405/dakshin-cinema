'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import CelebrityEditor from '@/components/CelebrityEditor';
import type { Celebrity } from '@/types';
import { fetchCelebrity } from '@/services/api';

export default function EditCelebrityPage() {
  const params = useParams<{ id: string }>();
  const [celebrity, setCelebrity] = useState<Celebrity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!params?.id) return;
    fetchCelebrity(params.id)
      .then(setCelebrity)
      .catch((err) => setError(err instanceof Error ? err.message : 'Not found'))
      .finally(() => setLoading(false));
  }, [params?.id]);

  if (loading) {
    return (
      <AdminLayout title="Edit Celebrity">
        <div className="py-16 flex items-center justify-center gap-2 text-sm text-stone-500">
          <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
          <span>Loading celebrity...</span>
        </div>
      </AdminLayout>
    );
  }

  if (error || !celebrity) {
    return (
      <AdminLayout title="Celebrity Not Found">
        <div className="p-6 rounded-2xl border border-rose-200 bg-rose-50 text-sm text-rose-700">
          {error || 'Celebrity record could not be loaded.'}
        </div>
      </AdminLayout>
    );
  }

  return <CelebrityEditor initialCelebrity={celebrity} />;
}
