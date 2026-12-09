'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Clapperboard, Edit3, ExternalLink, Loader2 } from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import type { Celebrity } from '@/types';
import { fetchCelebrity } from '@/services/api';

export default function CelebrityDetailPage() {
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

  const siteBase = (
    process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001'
  ).replace(/\/+$/, '');

  return (
    <AdminLayout title={celebrity?.displayName || 'Celebrity Profile'}>
      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-sm text-stone-500">
          <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
          <span>Loading celebrity profile...</span>
        </div>
      ) : error || !celebrity ? (
        <div className="p-6 rounded-2xl border border-rose-200 bg-rose-50 text-sm text-rose-700">
          {error || 'Celebrity not found.'}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/celebrities"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 dark:text-zinc-400 hover:text-amber-600"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Celebrities</span>
            </Link>

            <Link
              href={`/celebrities/${celebrity._id}/edit`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit Profile</span>
            </Link>
          </div>

          <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-4">
              <img
                src={celebrity.profileImage?.url}
                alt={celebrity.profileImage?.alt || celebrity.displayName}
                className="w-full h-80 object-cover rounded-xl border border-stone-200 dark:border-zinc-800"
              />
            </div>

            <div className="md:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-amber-500/15 text-amber-700 dark:text-amber-400">
                  {celebrity.professions.join(' • ')}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-stone-200 dark:bg-zinc-800 text-stone-700 dark:text-zinc-300">
                  {celebrity.publishStatus}
                </span>
              </div>

              <div>
                <h2 className="text-2xl font-bold text-stone-900 dark:text-white">
                  {celebrity.displayName}
                </h2>
                <p className="text-sm text-stone-500 dark:text-zinc-400">
                  {celebrity.fullName}
                </p>
              </div>

              <p className="text-sm leading-relaxed text-stone-700 dark:text-zinc-300 whitespace-pre-line">
                {celebrity.shortBiography}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3 border-t border-stone-200 dark:border-zinc-800 text-xs">
                <div>
                  <span className="text-stone-400 block">Birthplace</span>
                  <span className="font-medium text-stone-800 dark:text-zinc-200">
                    {celebrity.birthplace || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-stone-400 block">Date of Birth</span>
                  <span className="font-medium text-stone-800 dark:text-zinc-200">
                    {celebrity.dateOfBirth
                      ? new Date(celebrity.dateOfBirth).toLocaleDateString()
                      : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-stone-400 block">Debut</span>
                  <span className="font-medium text-stone-800 dark:text-zinc-200">
                    {celebrity.debutMovie
                      ? `${celebrity.debutMovie}${celebrity.debutYear ? ` (${celebrity.debutYear})` : ''}`
                      : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-stone-400 block">Nationality</span>
                  <span className="font-medium text-stone-800 dark:text-zinc-200">
                    {celebrity.nationality || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-stone-400 block">Height</span>
                  <span className="font-medium text-stone-800 dark:text-zinc-200">
                    {celebrity.height || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-stone-400 block">Canonical URL</span>
                  <span className="font-mono text-[11px] text-stone-700 dark:text-zinc-300 break-all">
                    {celebrity.seo?.canonicalUrl || `${siteBase}/celebrities/${celebrity.slug}`}
                  </span>
                </div>
              </div>

              {celebrity.socialLinks && (
                <div className="flex flex-wrap gap-3 pt-2 text-xs">
                  {Object.entries(celebrity.socialLinks)
                    .filter(([, v]) => Boolean(v))
                    .map(([k, v]) => (
                      <a
                        key={k}
                        href={v}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-amber-600 hover:underline capitalize"
                      >
                        <span>{k}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                </div>
              )}
            </div>
          </div>

          {/* Filmography */}
          <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-6 space-y-4">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-white flex items-center gap-2">
              <Clapperboard className="w-4 h-4 text-amber-600" />
              <span>Linked Filmography ({celebrity.filmography?.length || 0})</span>
            </h3>
            {celebrity.filmography && celebrity.filmography.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {celebrity.filmography.map((m) => (
                  <Link
                    key={m._id}
                    href={`/movies/${m._id}`}
                    className="flex items-center gap-3 p-3 rounded-xl border border-stone-200 dark:border-zinc-800 hover:border-amber-500 transition"
                  >
                    <div className="w-12 h-16 rounded-lg bg-stone-100 dark:bg-zinc-800 overflow-hidden shrink-0">
                      {m.posterImage?.url && (
                        <img
                          src={m.posterImage.url}
                          alt={m.title}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-stone-900 dark:text-white truncate">
                        {m.title}
                      </div>
                      <div className="text-xs text-stone-500 dark:text-zinc-400">
                        {m.language} &bull; {m.movieStatus}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-stone-500 dark:text-zinc-400">
                No movies linked to this celebrity yet.
              </p>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
