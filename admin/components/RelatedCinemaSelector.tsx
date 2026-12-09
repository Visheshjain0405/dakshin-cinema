'use client';

import { useEffect, useMemo, useState } from 'react';
import { Film, Loader2, Plus, Search, User, X } from 'lucide-react';
import { fetchCelebrities, fetchMovies } from '../services/api';

function extractImageUrl(img?: string | { url?: string } | null): string {
  if (!img) return '';
  if (typeof img === 'string') return img;
  return img.url || '';
}

export interface RelatedCinemaItem {
  _id: string;
  label: string;
  subtitle?: string;
  imageUrl?: string;
}

interface RelatedCinemaSelectorProps {
  mode: 'movie' | 'celebrity';
  title: string;
  placeholder: string;
  selected: RelatedCinemaItem[];
  onChange: (items: RelatedCinemaItem[]) => void;
  cardClass: string;
  inputClass: string;
}

export default function RelatedCinemaSelector({
  mode,
  title,
  placeholder,
  selected,
  onChange,
  cardClass,
  inputClass
}: RelatedCinemaSelectorProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<RelatedCinemaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const selectedIds = useMemo(() => new Set(selected.map((item) => item._id)), [selected]);

  const runSearch = async (searchText: string) => {
    setLoading(true);
    setError(null);
    try {
      if (mode === 'movie') {
        const res = await fetchMovies({
          publishStatus: 'published',
          search: searchText.trim() || undefined,
          limit: 8
        });
        setResults(
          res.items.map((movie) => ({
            _id: movie._id,
            label: movie.title,
            subtitle: [
              movie.language,
              movie.releaseDate ? new Date(movie.releaseDate).getFullYear() : null,
              movie.movieStatus
            ]
              .filter(Boolean)
              .join(' • '),
            imageUrl: extractImageUrl(movie.posterImage)
          }))
        );
      } else {
        const res = await fetchCelebrities({
          publishStatus: 'published',
          search: searchText.trim() || undefined,
          limit: 8
        });
        setResults(
          res.items.map((celeb) => ({
            _id: celeb._id,
            label: celeb.displayName || celeb.fullName,
            subtitle: Array.isArray(celeb.professions) ? celeb.professions.slice(0, 2).join(', ') : '',
            imageUrl: extractImageUrl(celeb.profileImage)
          }))
        );
      }
      setHasSearched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to load ${mode === 'movie' ? 'movies' : 'celebrities'}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setHasSearched(false);
      setError(null);
      return;
    }

    const timer = setTimeout(() => {
      void runSearch(trimmed);
    }, 300);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, mode]);

  const handleAdd = (item: RelatedCinemaItem) => {
    if (selectedIds.has(item._id)) return;
    onChange([...selected, item]);
  };

  const handleRemove = (id: string) => {
    onChange(selected.filter((item) => item._id !== id));
  };

  const Icon = mode === 'movie' ? Film : User;

  return (
    <div className={cardClass}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-white">
          <Icon className="w-4 h-4 text-amber-600" />
          <span>{title}</span>
        </div>
        <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
          {selected.length} selected
        </span>
      </div>

      <div className="relative">
        <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (!hasSearched && !query.trim()) {
              void runSearch('');
            }
          }}
          placeholder={placeholder}
          aria-label={title}
          className={`${inputClass} pl-8 pr-8 text-xs`}
        />
        {loading && (
          <Loader2 className="w-3.5 h-3.5 text-amber-600 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/30 px-2.5 py-2 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void runSearch(query)}
            className="underline font-medium hover:no-underline shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {!error && results.length > 0 && (
        <div className="max-h-48 overflow-y-auto divide-y divide-stone-100 dark:divide-stone-800 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-950/40">
          {results.map((item) => {
            const isSelected = selectedIds.has(item._id);
            return (
              <button
                key={item._id}
                type="button"
                disabled={isSelected}
                onClick={() => handleAdd(item)}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 text-left hover:bg-stone-100 dark:hover:bg-stone-800/70 disabled:opacity-55 disabled:cursor-not-allowed transition-colors"
              >
                {item.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.imageUrl}
                    alt={item.label}
                    className="w-8 h-10 rounded object-cover shrink-0 bg-stone-200 dark:bg-stone-800"
                  />
                ) : (
                  <div className="w-8 h-10 rounded bg-stone-200 dark:bg-stone-800 flex items-center justify-center shrink-0">
                    <Icon className="w-3.5 h-3.5 text-stone-400" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-stone-900 dark:text-stone-100 truncate">
                    {item.label}
                  </p>
                  {item.subtitle && (
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                      {item.subtitle}
                    </p>
                  )}
                </div>
                <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400 shrink-0 flex items-center gap-0.5">
                  {isSelected ? (
                    'Added'
                  ) : (
                    <>
                      <Plus className="w-3 h-3" /> Add
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {!loading && !error && hasSearched && results.length === 0 && (
        <p className="text-xs text-stone-500 dark:text-stone-400">
          No published {mode === 'movie' ? 'movies' : 'celebrities'} found.
        </p>
      )}

      {selected.length > 0 && (
        <div className="space-y-1.5 pt-1">
          {selected.map((item) => (
            <div
              key={item._id}
              className="flex items-center gap-2.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-950/60 px-2.5 py-1.5"
            >
              {item.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.imageUrl}
                  alt={item.label}
                  className="w-7 h-9 rounded object-cover shrink-0 bg-stone-200 dark:bg-stone-800"
                />
              ) : (
                <div className="w-7 h-9 rounded bg-stone-200 dark:bg-stone-800 flex items-center justify-center shrink-0">
                  <Icon className="w-3.5 h-3.5 text-stone-400" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-stone-900 dark:text-stone-100 truncate">
                  {item.label}
                </p>
                {item.subtitle && (
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                    {item.subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleRemove(item._id)}
                aria-label={`Remove ${item.label}`}
                className="p-1 rounded text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
