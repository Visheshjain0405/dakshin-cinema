'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Plus, Save, Star, Trash2 } from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import type { Celebrity, CelebrityProfession, MediaGalleryItem } from '@/types';
import { createCelebrity, updateCelebrity } from '@/services/api';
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

function slugifyText(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export default function CelebrityEditor({
  initialCelebrity
}: {
  initialCelebrity?: Celebrity;
}) {
  const isEdit = Boolean(initialCelebrity?._id);
  const router = useRouter();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(initialCelebrity?.fullName || '');
  const [displayName, setDisplayName] = useState(initialCelebrity?.displayName || '');
  const [slug, setSlug] = useState(initialCelebrity?.slug || '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initialCelebrity?.slug));

  const [profileImageUrl, setProfileImageUrl] = useState(
    initialCelebrity?.profileImage?.url || ''
  );
  const [profileImageAlt, setProfileImageAlt] = useState(
    initialCelebrity?.profileImage?.alt || ''
  );

  const [professions, setProfessions] = useState<CelebrityProfession[]>(
    initialCelebrity?.professions?.length ? initialCelebrity.professions : ['Actor']
  );
  const [shortBiography, setShortBiography] = useState(
    initialCelebrity?.shortBiography || ''
  );
  const [dateOfBirth, setDateOfBirth] = useState(
    initialCelebrity?.dateOfBirth ? initialCelebrity.dateOfBirth.slice(0, 10) : ''
  );
  const [birthplace, setBirthplace] = useState(initialCelebrity?.birthplace || '');
  const [height, setHeight] = useState(initialCelebrity?.height || '');
  const [nationality, setNationality] = useState(initialCelebrity?.nationality || '');
  const [debutMovie, setDebutMovie] = useState(initialCelebrity?.debutMovie || '');
  const [debutYear, setDebutYear] = useState(
    initialCelebrity?.debutYear ? String(initialCelebrity.debutYear) : ''
  );

  const [instagram, setInstagram] = useState(
    initialCelebrity?.socialLinks?.instagram || ''
  );
  const [xUrl, setXUrl] = useState(initialCelebrity?.socialLinks?.x || '');
  const [youtube, setYoutube] = useState(
    initialCelebrity?.socialLinks?.youtube || ''
  );
  const [website, setWebsite] = useState(
    initialCelebrity?.socialLinks?.website || ''
  );

  const [gallery, setGallery] = useState<MediaGalleryItem[]>(
    initialCelebrity?.gallery || []
  );

  const [metaTitle, setMetaTitle] = useState(initialCelebrity?.seo?.metaTitle || '');
  const [metaDescription, setMetaDescription] = useState(
    initialCelebrity?.seo?.metaDescription || ''
  );
  const [canonicalUrl, setCanonicalUrl] = useState(
    initialCelebrity?.seo?.canonicalUrl || ''
  );

  const [isFeatured, setIsFeatured] = useState(Boolean(initialCelebrity?.isFeatured));
  const [publishStatus, setPublishStatus] = useState<'draft' | 'published'>(
    initialCelebrity?.publishStatus || 'draft'
  );
  const [saving, setSaving] = useState(false);

  const siteBase = (
    process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001'
  ).replace(/\/+$/, '');

  const toggleProfession = (prof: CelebrityProfession) => {
    setProfessions((prev) =>
      prev.includes(prof) ? prev.filter((p) => p !== prof) : [...prev, prof]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !displayName.trim()) {
      showToast('Full name and display name are required.', 'error');
      return;
    }
    if (!profileImageUrl.trim()) {
      showToast('Profile image URL is required.', 'error');
      return;
    }
    if (professions.length === 0) {
      showToast('Select at least one profession.', 'error');
      return;
    }
    if (shortBiography.trim().length < 10) {
      showToast('Short biography must be at least 10 characters.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        fullName: fullName.trim(),
        displayName: displayName.trim(),
        slug: slug.trim() || slugifyText(displayName),
        profileImage: {
          url: profileImageUrl.trim(),
          alt: profileImageAlt.trim() || displayName.trim()
        },
        professions,
        shortBiography: shortBiography.trim(),
        dateOfBirth: dateOfBirth || null,
        birthplace: birthplace.trim(),
        height: height.trim(),
        nationality: nationality.trim(),
        debutMovie: debutMovie.trim(),
        debutYear: debutYear.trim() ? Number.parseInt(debutYear, 10) : null,
        socialLinks: {
          instagram: instagram.trim(),
          x: xUrl.trim(),
          youtube: youtube.trim(),
          website: website.trim()
        },
        gallery: gallery.filter((g) => g.url.trim()),
        seo: {
          metaTitle: metaTitle.trim(),
          metaDescription: metaDescription.trim(),
          canonicalUrl: canonicalUrl.trim()
        },
        isFeatured,
        publishStatus
      };

      const saved = isEdit
        ? await updateCelebrity(initialCelebrity!._id, payload)
        : await createCelebrity(payload);

      showToast(
        isEdit ? 'Celebrity updated successfully.' : 'Celebrity created successfully.',
        'success'
      );
      router.push(`/celebrities/${saved._id}`);
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : 'Failed to save celebrity',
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
      title={isEdit ? `Edit Celebrity: ${initialCelebrity?.displayName}` : 'Add Celebrity'}
      subtitle="Manage actor, filmmaker, and technician profiles"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/celebrities"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 dark:text-zinc-400 hover:text-amber-600"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Celebrities</span>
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
            <span>{saving ? 'Saving...' : isEdit ? 'Update Celebrity' : 'Create Celebrity'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column */}
          <div className="lg:col-span-8 space-y-6">
            <div className={cardClass}>
              <h2 className="text-sm font-semibold text-stone-900 dark:text-white">
                Basic Profile
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={labelClass}>Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Uppalapati Venkata Suryanarayana Prabhas Raju"
                    className={inputClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className={labelClass}>Display Name *</label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDisplayName(val);
                      if (!slugTouched) setSlug(slugifyText(val));
                    }}
                    placeholder="e.g. Prabhas"
                    className={inputClass}
                  />
                </div>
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
                  placeholder="prabhas"
                  className={`${inputClass} font-mono`}
                />
                {slug && (
                  <p className="text-[11px] text-stone-500 dark:text-zinc-400">
                    Public URL: <span className="font-mono">{siteBase}/celebrities/{slug}</span>
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label className={labelClass}>Professions * (select one or more)</label>
                <div className="flex flex-wrap gap-2">
                  {PROFESSIONS.map((prof) => {
                    const active = professions.includes(prof);
                    return (
                      <button
                        key={prof}
                        type="button"
                        onClick={() => toggleProfession(prof)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                          active
                            ? 'bg-amber-600 border-amber-600 text-white'
                            : 'border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {prof}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={labelClass}>Short Biography *</label>
                <textarea
                  rows={5}
                  required
                  value={shortBiography}
                  onChange={(e) => setShortBiography(e.target.value)}
                  placeholder="Write a concise, accurate biography..."
                  className={inputClass}
                />
              </div>
            </div>

            {/* Personal & Career */}
            <div className={cardClass}>
              <h2 className="text-sm font-semibold text-stone-900 dark:text-white">
                Personal &amp; Career Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={labelClass}>Date of Birth</label>
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Birthplace</label>
                  <input
                    type="text"
                    value={birthplace}
                    onChange={(e) => setBirthplace(e.target.value)}
                    placeholder="Chennai, Tamil Nadu"
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Height</label>
                  <input
                    type="text"
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    placeholder={`6' 2" (188 cm)`}
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Nationality</label>
                  <input
                    type="text"
                    value={nationality}
                    onChange={(e) => setNationality(e.target.value)}
                    placeholder="Indian"
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Debut Movie</label>
                  <input
                    type="text"
                    value={debutMovie}
                    onChange={(e) => setDebutMovie(e.target.value)}
                    placeholder="Eeswar"
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Debut Year</label>
                  <input
                    type="number"
                    min={1900}
                    max={2100}
                    value={debutYear}
                    onChange={(e) => setDebutYear(e.target.value)}
                    placeholder="2002"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {/* Social Links & Gallery */}
            <div className={cardClass}>
              <h2 className="text-sm font-semibold text-stone-900 dark:text-white">
                Social Media &amp; Photo Gallery
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={labelClass}>Instagram URL</label>
                  <input
                    type="url"
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                    placeholder="https://instagram.com/..."
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>X (Twitter) URL</label>
                  <input
                    type="url"
                    value={xUrl}
                    onChange={(e) => setXUrl(e.target.value)}
                    placeholder="https://x.com/..."
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>YouTube URL</label>
                  <input
                    type="url"
                    value={youtube}
                    onChange={(e) => setYoutube(e.target.value)}
                    placeholder="https://youtube.com/..."
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Official Website</label>
                  <input
                    type="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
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
                      placeholder="Image URL (https://...)"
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
                      className="sm:col-span-1 flex items-center justify-center p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                      aria-label="Remove photo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* SEO */}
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
                  placeholder={`${displayName || 'Celebrity'} — Biography, Movies & News`}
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
                  placeholder={`${siteBase}/celebrities/${slug || 'celebrity-slug'}`}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-4 space-y-6">
            <div className={cardClass}>
              <h2 className="text-sm font-semibold text-stone-900 dark:text-white">
                Publishing &amp; Visibility
              </h2>

              <div className="space-y-1.5">
                <label className={labelClass}>Status</label>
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
                  <span>Featured Celebrity</span>
                </span>
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-amber-600"
                />
              </label>
            </div>

            <div className={cardClass}>
              <h2 className="text-sm font-semibold text-stone-900 dark:text-white">
                Profile Image *
              </h2>
              <div className="space-y-1.5">
                <label className={labelClass}>Image URL</label>
                <input
                  type="url"
                  required
                  value={profileImageUrl}
                  onChange={(e) => setProfileImageUrl(e.target.value)}
                  placeholder="https://..."
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <label className={labelClass}>Alt Text</label>
                <input
                  type="text"
                  value={profileImageAlt}
                  onChange={(e) => setProfileImageAlt(e.target.value)}
                  placeholder={displayName || 'Celebrity portrait'}
                  className={inputClass}
                />
              </div>
              {profileImageUrl && (
                <img
                  src={profileImageUrl}
                  alt={profileImageAlt || displayName}
                  className="w-full h-56 object-cover rounded-xl border border-stone-200 dark:border-zinc-800"
                />
              )}
            </div>
          </div>
        </div>
      </form>
    </AdminLayout>
  );
}
