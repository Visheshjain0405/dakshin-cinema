'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Plus, Save, Star, Trash2, Users } from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import CelebritySelectorModal from '@/components/CelebritySelectorModal';
import type {
  Celebrity,
  MediaGalleryItem,
  Movie,
  MovieStatus,
  RatingSourceType
} from '@/types';
import { createMovie, updateMovie } from '@/services/api';
import { useToast } from '@/contexts/ToastContext';

const MOVIE_STATUSES: MovieStatus[] = [
  'Upcoming',
  'Released',
  'Postponed',
  'Cancelled'
];

const CREW_DEPARTMENTS = [
  'Director',
  'Producer',
  'Writer',
  'Music Director',
  'Cinematographer',
  'Editor',
  'Action Choreographer',
  'Art Director',
  'Other'
];

function slugifyText(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

interface CastRow {
  celebrityId: string;
  celebrityName: string;
  celebrityImage?: string;
  characterName: string;
  castOrder: number;
  roleType: 'Lead' | 'Supporting';
}

interface CrewRow {
  celebrityId: string;
  celebrityName: string;
  celebrityImage?: string;
  department: string;
}

export default function MovieEditor({ initialMovie }: { initialMovie?: Movie }) {
  const isEdit = Boolean(initialMovie?._id);
  const router = useRouter();
  const { showToast } = useToast();

  const [title, setTitle] = useState(initialMovie?.title || '');
  const [slug, setSlug] = useState(initialMovie?.slug || '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initialMovie?.slug));
  const [posterUrl, setPosterUrl] = useState(initialMovie?.posterImage?.url || '');
  const [posterAlt, setPosterAlt] = useState(initialMovie?.posterImage?.alt || '');
  const [backdropUrl, setBackdropUrl] = useState(
    initialMovie?.backdropImage?.url || ''
  );
  const [backdropAlt, setBackdropAlt] = useState(
    initialMovie?.backdropImage?.alt || ''
  );
  const [shortDescription, setShortDescription] = useState(
    initialMovie?.shortDescription || ''
  );
  const [fullSynopsis, setFullSynopsis] = useState(
    initialMovie?.fullSynopsis || ''
  );
  const [releaseDate, setReleaseDate] = useState(
    initialMovie?.releaseDate ? initialMovie.releaseDate.slice(0, 10) : ''
  );
  const [language, setLanguage] = useState(initialMovie?.language || 'Telugu');
  const [genresInput, setGenresInput] = useState(
    (initialMovie?.genres || []).join(', ')
  );
  const [runtimeMinutes, setRuntimeMinutes] = useState(
    initialMovie?.runtimeMinutes ? String(initialMovie.runtimeMinutes) : ''
  );
  const [certification, setCertification] = useState(
    initialMovie?.certification || ''
  );
  const [productionHouse, setProductionHouse] = useState(
    initialMovie?.productionHouse || ''
  );
  const [budget, setBudget] = useState(initialMovie?.budget || '');
  const [boxOfficeCollection, setBoxOfficeCollection] = useState(
    initialMovie?.boxOfficeCollection || ''
  );
  const [movieStatus, setMovieStatus] = useState<MovieStatus>(
    initialMovie?.movieStatus || 'Upcoming'
  );
  const [publishStatus, setPublishStatus] = useState<'draft' | 'published'>(
    initialMovie?.publishStatus || 'draft'
  );
  const [isFeatured, setIsFeatured] = useState(Boolean(initialMovie?.isFeatured));

  // Cast & Crew
  const [cast, setCast] = useState<CastRow[]>(() =>
    (initialMovie?.cast || []).map((entry, idx) => {
      const celeb =
        typeof entry.celebrity === 'object' ? entry.celebrity : undefined;
      return {
        celebrityId: celeb?._id || String(entry.celebrity),
        celebrityName: celeb?.displayName || celeb?.fullName || 'Selected Celebrity',
        celebrityImage: celeb?.profileImage?.url,
        characterName: entry.characterName || '',
        castOrder: entry.castOrder || idx + 1,
        roleType: entry.roleType || 'Lead'
      };
    })
  );

  const [crew, setCrew] = useState<CrewRow[]>(() =>
    (initialMovie?.crew || []).map((entry) => {
      const celeb =
        typeof entry.celebrity === 'object' ? entry.celebrity : undefined;
      return {
        celebrityId: celeb?._id || String(entry.celebrity),
        celebrityName: celeb?.displayName || celeb?.fullName || 'Selected Celebrity',
        celebrityImage: celeb?.profileImage?.url,
        department: entry.department || 'Director'
      };
    })
  );

  const [selectorTarget, setSelectorTarget] = useState<'cast' | 'crew' | null>(
    null
  );

  // Editorial Rating
  const [ratingValue, setRatingValue] = useState(
    initialMovie?.rating?.value !== null && initialMovie?.rating?.value !== undefined
      ? String(initialMovie.rating.value)
      : ''
  );
  const [ratingScale, setRatingScale] = useState(
    initialMovie?.rating?.scale ? String(initialMovie.rating.scale) : '10'
  );
  const [ratingSourceType, setRatingSourceType] = useState<RatingSourceType>(
    initialMovie?.rating?.sourceType || 'Editorial'
  );
  const [ratingCount, setRatingCount] = useState(
    initialMovie?.rating?.ratingCount !== null &&
      initialMovie?.rating?.ratingCount !== undefined
      ? String(initialMovie.rating.ratingCount)
      : ''
  );

  const [trailerUrl, setTrailerUrl] = useState(initialMovie?.trailerUrl || '');
  const [officialWebsite, setOfficialWebsite] = useState(
    initialMovie?.officialWebsite || ''
  );
  const [gallery, setGallery] = useState<MediaGalleryItem[]>(
    initialMovie?.gallery || []
  );

  const [metaTitle, setMetaTitle] = useState(initialMovie?.seo?.metaTitle || '');
  const [metaDescription, setMetaDescription] = useState(
    initialMovie?.seo?.metaDescription || ''
  );
  const [canonicalUrl, setCanonicalUrl] = useState(
    initialMovie?.seo?.canonicalUrl || ''
  );

  const [saving, setSaving] = useState(false);

  const siteBase = (
    process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001'
  ).replace(/\/+$/, '');

  const handleCelebritySelected = (celeb: Celebrity) => {
    if (selectorTarget === 'cast') {
      setCast((prev) => [
        ...prev,
        {
          celebrityId: celeb._id,
          celebrityName: celeb.displayName,
          celebrityImage: celeb.profileImage?.url,
          characterName: '',
          castOrder: prev.length + 1,
          roleType: prev.length === 0 ? 'Lead' : 'Supporting'
        }
      ]);
    } else if (selectorTarget === 'crew') {
      setCrew((prev) => [
        ...prev,
        {
          celebrityId: celeb._id,
          celebrityName: celeb.displayName,
          celebrityImage: celeb.profileImage?.url,
          department: 'Director'
        }
      ]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !language.trim()) {
      showToast('Movie title and language are required.', 'error');
      return;
    }

    setSaving(true);
    try {
      const genres = genresInput
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean);

      const parsedRatingVal = ratingValue.trim()
        ? Number.parseFloat(ratingValue)
        : null;
      const parsedRatingScale = ratingScale.trim()
        ? Number.parseFloat(ratingScale)
        : 10;

      const payload = {
        title: title.trim(),
        slug: slug.trim() || slugifyText(title),
        posterImage: {
          url: posterUrl.trim(),
          alt: posterAlt.trim() || title.trim()
        },
        backdropImage: {
          url: backdropUrl.trim(),
          alt: backdropAlt.trim() || title.trim()
        },
        shortDescription: shortDescription.trim(),
        fullSynopsis: fullSynopsis.trim(),
        releaseDate: releaseDate || null,
        language: language.trim(),
        genres,
        runtimeMinutes: runtimeMinutes.trim()
          ? Number.parseInt(runtimeMinutes, 10)
          : null,
        certification: certification.trim(),
        productionHouse: productionHouse.trim(),
        budget: budget.trim(),
        boxOfficeCollection: boxOfficeCollection.trim(),
        movieStatus,
        publishStatus,
        isFeatured,
        cast: cast.map((c, idx) => ({
          celebrity: c.celebrityId,
          characterName: c.characterName.trim(),
          castOrder: Number(c.castOrder) || idx + 1,
          roleType: c.roleType
        })),
        crew: crew.map((c) => ({
          celebrity: c.celebrityId,
          department: c.department.trim() || 'Other'
        })),
        rating: {
          value: parsedRatingVal,
          scale: parsedRatingScale,
          sourceType: ratingSourceType,
          ratingCount: ratingCount.trim() ? Number.parseInt(ratingCount, 10) : null
        },
        trailerUrl: trailerUrl.trim(),
        officialWebsite: officialWebsite.trim(),
        gallery: gallery.filter((g) => g.url.trim()),
        seo: {
          metaTitle: metaTitle.trim(),
          metaDescription: metaDescription.trim(),
          canonicalUrl: canonicalUrl.trim()
        }
      };

      const saved = isEdit
        ? await updateMovie(initialMovie!._id, payload)
        : await createMovie(payload);

      showToast(
        isEdit ? 'Movie updated successfully.' : 'Movie created successfully.',
        'success'
      );
      router.push(`/movies/${saved._id}`);
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : 'Failed to save movie',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-sm text-stone-900 dark:text-white focus:outline-none focus:border-amber-500';
  const cardClass =
    'rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 space-y-4';
  const labelClass =
    'text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400';

  return (
    <AdminLayout
      title={isEdit ? `Edit Movie: ${initialMovie?.title}` : 'Add Movie'}
      subtitle="Manage movie metadata, editorial ratings, and Celebrity cast/crew links"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/movies"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 dark:text-zinc-400 hover:text-amber-600"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Movies</span>
          </Link>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold transition cursor-pointer disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{saving ? 'Saving...' : isEdit ? 'Update Movie' : 'Create Movie'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column */}
          <div className="lg:col-span-8 space-y-6">
            <div className={cardClass}>
              <h2 className="text-sm font-semibold text-stone-900 dark:text-white">
                Basic Movie Information
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={labelClass}>Movie Title *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTitle(val);
                      if (!slugTouched) setSlug(slugifyText(val));
                    }}
                    placeholder="e.g. Kalki 2898 AD"
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Unique Slug *</label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(slugifyText(e.target.value));
                    }}
                    placeholder="kalki-2898-ad"
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>

              {slug && (
                <p className="text-[11px] text-stone-500 dark:text-zinc-400">
                  Public URL: <span className="font-mono">{siteBase}/movies/{slug}</span>
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className={labelClass}>Language *</label>
                  <input
                    type="text"
                    required
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    placeholder="Telugu"
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Release Date</label>
                  <input
                    type="date"
                    value={releaseDate}
                    onChange={(e) => setReleaseDate(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Runtime (minutes)</label>
                  <input
                    type="number"
                    min={1}
                    value={runtimeMinutes}
                    onChange={(e) => setRuntimeMinutes(e.target.value)}
                    placeholder="180"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={labelClass}>Genres (comma separated)</label>
                  <input
                    type="text"
                    value={genresInput}
                    onChange={(e) => setGenresInput(e.target.value)}
                    placeholder="Sci-Fi, Action, Mythology"
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Certification</label>
                  <input
                    type="text"
                    value={certification}
                    onChange={(e) => setCertification(e.target.value)}
                    placeholder="U/A"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className={labelClass}>Production House</label>
                  <input
                    type="text"
                    value={productionHouse}
                    onChange={(e) => setProductionHouse(e.target.value)}
                    placeholder="Vyjayanthi Movies"
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Budget (optional)</label>
                  <input
                    type="text"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    placeholder="600 Cr"
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Box Office (optional)</label>
                  <input
                    type="text"
                    value={boxOfficeCollection}
                    onChange={(e) => setBoxOfficeCollection(e.target.value)}
                    placeholder="1100 Cr"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={labelClass}>Short Description</label>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="Brief editorial summary..."
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className={labelClass}>Full Synopsis</label>
                <textarea
                  rows={5}
                  value={fullSynopsis}
                  onChange={(e) => setFullSynopsis(e.target.value)}
                  placeholder="Detailed plot synopsis..."
                  className={inputClass}
                />
              </div>
            </div>

            {/* Cast & Crew Relationships */}
            <div className={cardClass}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-stone-900 dark:text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-amber-600" />
                    <span>Cast (Connected to Celebrities)</span>
                  </h2>
                  <p className="text-[11px] text-stone-500 dark:text-zinc-400">
                    Select existing celebrities or create new ones directly.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectorTarget('cast')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Cast</span>
                </button>
              </div>

              {cast.length === 0 ? (
                <p className="text-xs text-stone-500 dark:text-zinc-400">
                  No cast members added yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {cast.map((member, idx) => (
                    <div
                      key={`${member.celebrityId}-${idx}`}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-3 rounded-xl border border-stone-200 dark:border-zinc-800 bg-stone-50 dark:bg-zinc-950/60"
                    >
                      <div className="sm:col-span-4 flex items-center gap-2 min-w-0">
                        {member.celebrityImage && (
                          <img
                            src={member.celebrityImage}
                            alt={member.celebrityName}
                            className="w-8 h-8 rounded-full object-cover shrink-0"
                          />
                        )}
                        <span className="text-xs font-semibold text-stone-900 dark:text-white truncate">
                          {member.celebrityName}
                        </span>
                      </div>
                      <input
                        type="text"
                        value={member.characterName}
                        onChange={(e) =>
                          setCast((prev) =>
                            prev.map((c, i) =>
                              i === idx ? { ...c, characterName: e.target.value } : c
                            )
                          )
                        }
                        placeholder="Character name"
                        className={`${inputClass} sm:col-span-4`}
                      />
                      <select
                        value={member.roleType}
                        onChange={(e) =>
                          setCast((prev) =>
                            prev.map((c, i) =>
                              i === idx
                                ? { ...c, roleType: e.target.value as 'Lead' | 'Supporting' }
                                : c
                            )
                          )
                        }
                        className={`${inputClass} sm:col-span-2`}
                      >
                        <option value="Lead">Lead</option>
                        <option value="Supporting">Supporting</option>
                      </select>
                      <input
                        type="number"
                        min={1}
                        value={member.castOrder}
                        onChange={(e) =>
                          setCast((prev) =>
                            prev.map((c, i) =>
                              i === idx
                                ? { ...c, castOrder: Number.parseInt(e.target.value, 10) || 1 }
                                : c
                            )
                          )
                        }
                        title="Cast order"
                        className={`${inputClass} sm:col-span-1`}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setCast((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="sm:col-span-1 flex justify-center p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                        aria-label="Remove cast member"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-4 border-t border-stone-200 dark:border-zinc-800 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-stone-900 dark:text-white">
                  Crew (Connected to Celebrities)
                </h2>
                <button
                  type="button"
                  onClick={() => setSelectorTarget('crew')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Crew</span>
                </button>
              </div>

              {crew.length === 0 ? (
                <p className="text-xs text-stone-500 dark:text-zinc-400">
                  No crew members added yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {crew.map((member, idx) => (
                    <div
                      key={`${member.celebrityId}-${idx}`}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-3 rounded-xl border border-stone-200 dark:border-zinc-800 bg-stone-50 dark:bg-zinc-950/60"
                    >
                      <div className="sm:col-span-5 flex items-center gap-2 min-w-0">
                        {member.celebrityImage && (
                          <img
                            src={member.celebrityImage}
                            alt={member.celebrityName}
                            className="w-8 h-8 rounded-full object-cover shrink-0"
                          />
                        )}
                        <span className="text-xs font-semibold text-stone-900 dark:text-white truncate">
                          {member.celebrityName}
                        </span>
                      </div>
                      <select
                        value={member.department}
                        onChange={(e) =>
                          setCrew((prev) =>
                            prev.map((c, i) =>
                              i === idx ? { ...c, department: e.target.value } : c
                            )
                          )
                        }
                        className={`${inputClass} sm:col-span-6`}
                      >
                        {CREW_DEPARTMENTS.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          setCrew((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="sm:col-span-1 flex justify-center p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                        aria-label="Remove crew member"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Links, Gallery & SEO */}
            <div className={cardClass}>
              <h2 className="text-sm font-semibold text-stone-900 dark:text-white">
                Trailer, Links &amp; Gallery
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={labelClass}>Trailer YouTube URL</label>
                  <input
                    type="url"
                    value={trailerUrl}
                    onChange={(e) => setTrailerUrl(e.target.value)}
                    placeholder="https://youtube.com/watch?v=..."
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Official Website</label>
                  <input
                    type="url"
                    value={officialWebsite}
                    onChange={(e) => setOfficialWebsite(e.target.value)}
                    placeholder="https://..."
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="pt-2 space-y-3">
                <div className="flex items-center justify-between">
                  <span className={labelClass}>Photo Gallery</span>
                  <button
                    type="button"
                    onClick={() =>
                      setGallery((prev) => [...prev, { url: '', alt: '', caption: '' }])
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Photo</span>
                  </button>
                </div>

                {gallery.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-xl border border-stone-200 dark:border-zinc-800 bg-stone-50 dark:bg-zinc-950/60"
                  >
                    <input
                      type="url"
                      value={item.url}
                      onChange={(e) =>
                        setGallery((prev) =>
                          prev.map((g, i) =>
                            i === idx ? { ...g, url: e.target.value } : g
                          )
                        )
                      }
                      placeholder="Image URL"
                      className={`${inputClass} sm:col-span-5`}
                    />
                    <input
                      type="text"
                      value={item.alt}
                      onChange={(e) =>
                        setGallery((prev) =>
                          prev.map((g, i) =>
                            i === idx ? { ...g, alt: e.target.value } : g
                          )
                        )
                      }
                      placeholder="Alt text"
                      className={`${inputClass} sm:col-span-3`}
                    />
                    <input
                      type="text"
                      value={item.caption}
                      onChange={(e) =>
                        setGallery((prev) =>
                          prev.map((g, i) =>
                            i === idx ? { ...g, caption: e.target.value } : g
                          )
                        )
                      }
                      placeholder="Caption"
                      className={`${inputClass} sm:col-span-3`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setGallery((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="sm:col-span-1 flex items-center justify-center p-2 text-rose-600 rounded-lg cursor-pointer"
                      aria-label="Remove photo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className={cardClass}>
              <h2 className="text-sm font-semibold text-stone-900 dark:text-white">
                SEO Metadata
              </h2>
              <div className="space-y-1.5">
                <label className={labelClass}>SEO Title</label>
                <input
                  type="text"
                  maxLength={160}
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder={`${title || 'Movie'} — Release Date, Cast, Review & Updates`}
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <label className={labelClass}>SEO Description</label>
                <textarea
                  rows={2}
                  maxLength={320}
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Concise search engine summary..."
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <label className={labelClass}>Canonical URL (optional)</label>
                <input
                  type="url"
                  value={canonicalUrl}
                  onChange={(e) => setCanonicalUrl(e.target.value)}
                  placeholder={`${siteBase}/movies/${slug || 'movie-slug'}`}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-4 space-y-6">
            <div className={cardClass}>
              <h2 className="text-sm font-semibold text-stone-900 dark:text-white">
                Status &amp; Visibility
              </h2>
              <div className="space-y-1.5">
                <label className={labelClass}>Release Status</label>
                <select
                  value={movieStatus}
                  onChange={(e) => setMovieStatus(e.target.value as MovieStatus)}
                  className={inputClass}
                >
                  {MOVIE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className={labelClass}>CMS Publish Status</label>
                <select
                  value={publishStatus}
                  onChange={(e) =>
                    setPublishStatus(e.target.value as 'draft' | 'published')
                  }
                  className={inputClass}
                >
                  <option value="draft">Draft (Hidden from Public API)</option>
                  <option value="published">Published (Publicly Accessible)</option>
                </select>
              </div>
              <label className="flex items-center justify-between p-3 rounded-xl border border-stone-200 dark:border-zinc-800 cursor-pointer">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-stone-800 dark:text-zinc-200">
                  <Star className="w-4 h-4 text-amber-500" />
                  <span>Featured Movie</span>
                </span>
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-amber-600"
                />
              </label>
            </div>

            {/* Editorial Rating */}
            <div className={cardClass}>
              <h2 className="text-sm font-semibold text-stone-900 dark:text-white">
                Editorial Rating
              </h2>
              <p className="text-[11px] text-stone-500 dark:text-zinc-400">
                Internal editorial/critics score only (not IMDb or user votes).
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className={labelClass}>Value</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={100}
                    value={ratingValue}
                    onChange={(e) => setRatingValue(e.target.value)}
                    placeholder="7.5"
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Scale</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={ratingScale}
                    onChange={(e) => setRatingScale(e.target.value)}
                    placeholder="10"
                    className={inputClass}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className={labelClass}>Source Type</label>
                  <select
                    value={ratingSourceType}
                    onChange={(e) =>
                      setRatingSourceType(e.target.value as RatingSourceType)
                    }
                    className={inputClass}
                  >
                    <option value="Editorial">Editorial</option>
                    <option value="Critics">Critics</option>
                    <option value="None">None</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Count (opt.)</label>
                  <input
                    type="number"
                    min={0}
                    value={ratingCount}
                    onChange={(e) => setRatingCount(e.target.value)}
                    placeholder="1"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {/* Poster & Backdrop */}
            <div className={cardClass}>
              <h2 className="text-sm font-semibold text-stone-900 dark:text-white">
                Poster &amp; Backdrop
              </h2>
              <div className="space-y-1.5">
                <label className={labelClass}>Poster Image URL</label>
                <input
                  type="url"
                  value={posterUrl}
                  onChange={(e) => setPosterUrl(e.target.value)}
                  placeholder="https://..."
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <label className={labelClass}>Poster Alt Text</label>
                <input
                  type="text"
                  value={posterAlt}
                  onChange={(e) => setPosterAlt(e.target.value)}
                  placeholder={`${title || 'Movie'} poster`}
                  className={inputClass}
                />
              </div>
              {posterUrl && (
                <img
                  src={posterUrl}
                  alt={posterAlt || title}
                  className="w-full h-52 object-cover rounded-xl border border-stone-200 dark:border-zinc-800"
                />
              )}

              <div className="space-y-1.5 pt-2">
                <label className={labelClass}>Backdrop Image URL</label>
                <input
                  type="url"
                  value={backdropUrl}
                  onChange={(e) => setBackdropUrl(e.target.value)}
                  placeholder="https://..."
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <label className={labelClass}>Backdrop Alt Text</label>
                <input
                  type="text"
                  value={backdropAlt}
                  onChange={(e) => setBackdropAlt(e.target.value)}
                  placeholder={`${title || 'Movie'} backdrop`}
                  className={inputClass}
                />
              </div>
              {backdropUrl && (
                <img
                  src={backdropUrl}
                  alt={backdropAlt || title}
                  className="w-full h-32 object-cover rounded-xl border border-stone-200 dark:border-zinc-800"
                />
              )}
            </div>
          </div>
        </div>
      </form>

      <CelebritySelectorModal
        isOpen={selectorTarget !== null}
        onClose={() => setSelectorTarget(null)}
        onSelect={handleCelebritySelected}
        title={
          selectorTarget === 'cast'
            ? 'Select Cast Celebrity'
            : 'Select Crew Celebrity'
        }
      />
    </AdminLayout>
  );
}
