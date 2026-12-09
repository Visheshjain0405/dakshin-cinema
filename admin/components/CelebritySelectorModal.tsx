'use client';

import React, { useEffect, useState } from 'react';
import { Check, Loader2, Plus, Search, UserPlus, X } from 'lucide-react';
import type { Celebrity, CelebrityProfession } from '@/types';
import { createCelebrity, fetchCelebrities } from '@/services/api';
import { useToast } from '@/contexts/ToastContext';

const PROFESSIONS: CelebrityProfession[] = [
  'Actor',
  'Actress',
  'Director',
  'Producer',
  'Writer',
  'Music Director',
  'Cinematographer',
  'Editor',
  'Other'
];

interface CelebritySelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (celebrity: Celebrity) => void;
  title?: string;
}

export default function CelebritySelectorModal({
  isOpen,
  onClose,
  onSelect,
  title = 'Select Celebrity'
}: CelebritySelectorModalProps) {
  const { showToast } = useToast();
  const [mode, setMode] = useState<'search' | 'create'>('search');
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<Celebrity[]>([]);
  const [loading, setLoading] = useState(false);

  // Quick-create state
  const [fullName, setFullName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [profession, setProfession] = useState<CelebrityProfession>('Actor');
  const [shortBio, setShortBio] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!isOpen || mode !== 'search') return;

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetchCelebrities({
          search: search.trim() || undefined,
          limit: 15
        });
        setResults(res.items);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [isOpen, mode, search]);

  if (!isOpen) return null;

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !displayName.trim() || !imageUrl.trim() || shortBio.trim().length < 10) {
      showToast('Complete all required celebrity fields (bio min 10 chars).', 'error');
      return;
    }
    setCreating(true);
    try {
      const created = await createCelebrity({
        fullName: fullName.trim(),
        displayName: displayName.trim(),
        profileImage: { url: imageUrl.trim(), alt: displayName.trim() },
        professions: [profession],
        shortBiography: shortBio.trim(),
        publishStatus: 'draft'
      });
      showToast(`${created.displayName} created and selected`, 'success');
      onSelect(created);
      onClose();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : 'Failed to create celebrity',
        'error'
      );
    } finally {
      setCreating(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs sm:text-sm text-stone-900 dark:text-white focus:outline-none focus:border-amber-500';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="max-w-xl w-full max-h-[85vh] flex flex-col rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-stone-900 dark:text-white">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
            aria-label="Close selector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-3 flex gap-2 border-b border-stone-200 dark:border-zinc-800 pb-3">
          <button
            type="button"
            onClick={() => setMode('search')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              mode === 'search'
                ? 'bg-amber-600 text-white'
                : 'text-stone-600 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-800'
            }`}
          >
            Search Existing
          </button>
          <button
            type="button"
            onClick={() => setMode('create')}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              mode === 'create'
                ? 'bg-amber-600 text-white'
                : 'text-stone-600 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-800'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Quick Create Celebrity</span>
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {mode === 'search' ? (
            <>
              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search celebrity by name..."
                  className={`${inputClass} pl-9`}
                />
              </div>

              {loading ? (
                <div className="py-8 flex items-center justify-center gap-2 text-xs text-stone-500">
                  <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
                  <span>Searching celebrities...</span>
                </div>
              ) : results.length === 0 ? (
                <div className="py-8 text-center text-xs text-stone-500 space-y-2">
                  <p>No matching celebrities found.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setDisplayName(search);
                      setFullName(search);
                      setMode('create');
                    }}
                    className="text-amber-600 font-semibold hover:underline cursor-pointer"
                  >
                    + Create &ldquo;{search || 'New Celebrity'}&rdquo;
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-stone-200 dark:divide-zinc-800 border border-stone-200 dark:border-zinc-800 rounded-xl overflow-hidden">
                  {results.map((celeb) => (
                    <li key={celeb._id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(celeb);
                          onClose();
                        }}
                        className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-stone-50 dark:hover:bg-zinc-800/60 transition cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={celeb.profileImage?.url}
                            alt={celeb.displayName}
                            className="w-9 h-9 rounded-full object-cover border border-stone-200 dark:border-zinc-700 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-stone-900 dark:text-white truncate">
                              {celeb.displayName}
                            </div>
                            <div className="text-[11px] text-stone-500 dark:text-zinc-400 truncate">
                              {celeb.professions.join(', ')}
                            </div>
                          </div>
                        </div>
                        <Check className="w-4 h-4 text-amber-600 shrink-0" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <form onSubmit={handleQuickCreate} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full Name *"
                  className={inputClass}
                />
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Display Name *"
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="url"
                  required
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Profile Image URL (https://...) *"
                  className={inputClass}
                />
                <select
                  value={profession}
                  onChange={(e) =>
                    setProfession(e.target.value as CelebrityProfession)
                  }
                  className={inputClass}
                >
                  {PROFESSIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={3}
                required
                value={shortBio}
                onChange={(e) => setShortBio(e.target.value)}
                placeholder="Short biography (min 10 characters) *"
                className={inputClass}
              />
              <button
                type="submit"
                disabled={creating}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {creating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>{creating ? 'Creating...' : 'Create & Select Celebrity'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
