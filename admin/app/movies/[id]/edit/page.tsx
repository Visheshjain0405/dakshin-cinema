'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import MovieEditor from '@/components/MovieEditor';
import type { Movie } from '@/types';
import { fetchMovie } from '@/services/api';

export default function EditMoviePage() {
  const params = useParams<{ id: string }>();
  const [movie, setMovie] = useState<Movie | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!params?.id) return;
    fetchMovie(params.id)
      .then(setMovie)
      .catch((err) => setError(err instanceof Error ? err.message : 'Not found'))
      .finally(() => setLoading(false));
  }, [params?.id]);

  if (loading) {
    return (
      <AdminLayout title="Edit Movie">
        <div className="py-16 flex items-center justify-center gap-2 text-sm text-stone-500">
          <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
          <span>Loading movie...</span>
        </div>
      </AdminLayout>
    );
  }

  if (error || !movie) {
    return (
      <AdminLayout title="Movie Not Found">
        <div className="p-6 rounded-2xl border border-rose-200 bg-rose-50 text-sm text-rose-700">
          {error || 'Movie record could not be loaded.'}
        </div>
      </AdminLayout>
    );
  }

  return <MovieEditor initialMovie={movie} />;
}
