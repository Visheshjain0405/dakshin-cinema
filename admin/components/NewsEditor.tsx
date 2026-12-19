'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Save,
  Send,
  ArrowLeft,
  ExternalLink,
  Image as ImageIcon,
  Upload,
  Search as SeoIcon,
  Loader2,
  Eye,
  X,
  Tag,
  User,
  Link2,
  Sparkles,
  RefreshCw,
  AlertTriangle
} from 'lucide-react';
import type { Category, NewsArticle, ScrapedArticle, SeoValidationReport } from '@/types';
import {
  autoEnrichNewsContent,
  createNews,
  fetchCategories,
  regenerateNewsSeo,
  regenerateNewsWithAI,
  updateNews,
  uploadImageFile,
  validateNewsSeo
} from '@/services/api';
import { useToast } from '@/contexts/ToastContext';
import RichTextEditor from './RichTextEditor';
import SeoPanel from './SeoPanel';
import RelatedCinemaSelector, { type RelatedCinemaItem } from './RelatedCinemaSelector';

function mapInitialRelatedMovies(
  movies?: NewsArticle['relatedMovies']
): RelatedCinemaItem[] {
  if (!Array.isArray(movies)) return [];
  return movies
    .map((m) =>
      typeof m === 'string'
        ? { _id: m, label: m }
        : {
            _id: m._id,
            label: m.title,
            subtitle: [
              m.language,
              m.releaseDate ? new Date(m.releaseDate).getFullYear() : null,
              m.movieStatus
            ]
              .filter(Boolean)
              .join(' • '),
            imageUrl:
              typeof m.posterImage === 'string' ? m.posterImage : m.posterImage?.url || ''
          }
    )
    .filter((item) => Boolean(item._id));
}

function mapInitialRelatedCelebrities(
  celebrities?: NewsArticle['relatedCelebrities']
): RelatedCinemaItem[] {
  if (!Array.isArray(celebrities)) return [];
  return celebrities
    .map((c) =>
      typeof c === 'string'
        ? { _id: c, label: c }
        : {
            _id: c._id,
            label: c.displayName || c.fullName || c._id,
            subtitle: Array.isArray(c.professions) ? c.professions.slice(0, 2).join(', ') : '',
            imageUrl:
              typeof c.profileImage === 'string' ? c.profileImage : c.profileImage?.url || ''
          }
    )
    .filter((item) => Boolean(item._id));
}

function slugifyText(str: string) {
  return str
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

interface NewsEditorProps {
  initialArticle?: NewsArticle | null;
  scrapedSource?: ScrapedArticle | null;
  backHref?: string;
}

export default function NewsEditor({
  initialArticle,
  scrapedSource,
  backHref = '/news'
}: NewsEditorProps) {
  const isEdit = Boolean(initialArticle?._id);
  const router = useRouter();
  const { showToast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [saving, setSaving] = useState<'draft' | 'published' | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [regeneratingSeo, setRegeneratingSeo] = useState(false);
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [seoReport, setSeoReport] = useState<SeoValidationReport | null>(null);
  const [loadingSeoReport, setLoadingSeoReport] = useState(false);

  const initialTitle = initialArticle?.title || scrapedSource?.title || '';
  const initialContent =
    initialArticle?.content ||
    (scrapedSource?.content
      ? `<p>${scrapedSource.content}</p>`
      : scrapedSource?.shortDescription
      ? `<p>${scrapedSource.shortDescription}</p>`
      : '');

  const [title, setTitle] = useState(initialTitle);
  const [slug, setSlug] = useState(initialArticle?.slug || slugifyText(initialTitle));
  const [shortDescription, setShortDescription] = useState(
    initialArticle?.shortDescription || scrapedSource?.shortDescription || ''
  );
  const [content, setContent] = useState(initialContent);
  const [categoryId, setCategoryId] = useState(
    typeof initialArticle?.category === 'string'
      ? initialArticle.category
      : initialArticle?.category?._id || ''
  );
  const [imageUrl, setImageUrl] = useState(
    initialArticle?.featuredImage?.url || scrapedSource?.imageUrl || ''
  );
  const [imageAlt, setImageAlt] = useState(
    initialArticle?.featuredImage?.alt || scrapedSource?.title || ''
  );
  const [imageCaption, setImageCaption] = useState(initialArticle?.featuredImage?.caption || '');
  const [tagsInput, setTagsInput] = useState((initialArticle?.tags || []).join(', '));
  const [authorName, setAuthorName] = useState(
    initialArticle?.authorName || 'Dakshin Cinema'
  );
  const siteBaseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001').replace(/\/+$/, '');
  const [canonicalUrl, setCanonicalUrl] = useState(
    initialArticle?.canonicalUrl ||
      (initialArticle?.slug ? `${siteBaseUrl}/news/${initialArticle.slug}` : '')
  );
  const [canonicalTouched, setCanonicalTouched] = useState(
    Boolean(initialArticle?.canonicalUrl)
  );
  const [metaTitle, setMetaTitle] = useState(initialArticle?.seo?.metaTitle || '');
  const [metaDescription, setMetaDescription] = useState(initialArticle?.seo?.metaDescription || '');
  const [focusKeyword, setFocusKeyword] = useState(initialArticle?.seo?.focusKeyword || '');
  const [secondaryKeywordsInput, setSecondaryKeywordsInput] = useState(
    (initialArticle?.seo?.secondaryKeywords || []).join(', ')
  );
  const [needsEditorialInput, setNeedsEditorialInput] = useState(
    Boolean(initialArticle?.needsEditorialInput)
  );
  const [internalLinkSuggestions, setInternalLinkSuggestions] = useState<string[]>(
    initialArticle?.internalLinkSuggestions || []
  );
  const [relatedMovies, setRelatedMovies] = useState<RelatedCinemaItem[]>(() =>
    mapInitialRelatedMovies(initialArticle?.relatedMovies)
  );
  const [relatedCelebrities, setRelatedCelebrities] = useState<RelatedCinemaItem[]>(() =>
    mapInitialRelatedCelebrities(initialArticle?.relatedCelebrities)
  );
  const [uploadingImage, setUploadingImage] = useState(false);
  const [enrichingContent, setEnrichingContent] = useState(false);
  const imageFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchCategories()
      .then((cats) => {
        setCategories(cats);
        if (!categoryId && cats.length > 0) {
          const matched = scrapedSource?.categoryName
            ? cats.find(
                (c) =>
                  c.name.toLowerCase() === scrapedSource.categoryName.toLowerCase() ||
                  c.slug === scrapedSource.categoryName.toLowerCase()
              )
            : null;
          setCategoryId(matched?._id || cats[0]._id);
        }
      })
      .catch((err) => showToast(err.message || 'Failed to load categories', 'error'))
      .finally(() => setLoadingCats(false));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoadingSeoReport(true);
      validateNewsSeo({
        title,
        slug,
        focusKeyword,
        seoTitle: metaTitle,
        metaDescription,
        imageAlt,
        content
      })
        .then(setSeoReport)
        .catch(() => {})
        .finally(() => setLoadingSeoReport(false));
    }, 400);

    return () => clearTimeout(timer);
  }, [title, slug, focusKeyword, metaTitle, metaDescription, imageAlt, content]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      const nextSlug = slugifyText(val);
      setSlug(nextSlug);
      if (!canonicalTouched) {
        setCanonicalUrl(nextSlug ? `${siteBaseUrl}/news/${nextSlug}` : '');
      }
    }
  };

  const parsedTags = tagsInput
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const parsedSecondaryKeywords = secondaryKeywordsInput
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);

  const handleRegenerateSeo = async () => {
    if (!isEdit || !initialArticle?._id) return;
    setRegeneratingSeo(true);
    try {
      const updated = await regenerateNewsSeo(initialArticle._id);
      setFocusKeyword(updated.seo?.focusKeyword || '');
      setSecondaryKeywordsInput((updated.seo?.secondaryKeywords || []).join(', '));
      setMetaTitle(updated.seo?.metaTitle || '');
      setMetaDescription(updated.seo?.metaDescription || '');
      setSlug(updated.slug || '');
      if (updated.featuredImage?.alt) setImageAlt(updated.featuredImage.alt);
      if (updated.tags) setTagsInput(updated.tags.join(', '));
      showToast('SEO metadata regenerated (article content preserved)', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to regenerate SEO', 'error');
    } finally {
      setRegeneratingSeo(false);
    }
  };

  const handleRegenerateAI = async () => {
    if (!isEdit || !initialArticle?._id) return;
    if (
      !window.confirm(
        'Regenerate this draft with Groq AI? This will replace the current headline, excerpt, content, and SEO fields with a newly generated draft.'
      )
    ) {
      return;
    }

    setRegenerating(true);
    try {
      const updated = await regenerateNewsWithAI(initialArticle._id);
      setTitle(updated.title || '');
      setSlug(updated.slug || '');
      setShortDescription(updated.shortDescription || '');
      setContent(updated.content || '');
      setMetaTitle(updated.seo?.metaTitle || '');
      setMetaDescription(updated.seo?.metaDescription || '');
      setFocusKeyword(updated.seo?.focusKeyword || '');
      setSecondaryKeywordsInput((updated.seo?.secondaryKeywords || []).join(', '));
      setNeedsEditorialInput(Boolean(updated.needsEditorialInput));
      setInternalLinkSuggestions(updated.internalLinkSuggestions || []);
      if (updated.featuredImage?.alt) setImageAlt(updated.featuredImage.alt);
      setTagsInput((updated.tags || []).join(', '));
      showToast('Draft regenerated with Groq AI (saved as draft)', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'AI regeneration failed', 'error');
    } finally {
      setRegenerating(false);
    }
  };

  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingImage(true);
    try {
      const uploaded = await uploadImageFile(file, 'news');
      setImageUrl(uploaded.url);
      showToast('Featured image uploaded', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to upload image', 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAutoEnrich = async () => {
    const plainContent = content.replace(/<[^>]+>/g, '').trim();
    if (!plainContent) {
      showToast('Write article content first before auto-enriching', 'error');
      return;
    }
    setEnrichingContent(true);
    try {
      const result = await autoEnrichNewsContent({
        content,
        category: categoryId || undefined,
        tags: parsedTags,
        focusKeyword: focusKeyword.trim(),
        secondaryKeywords: parsedSecondaryKeywords,
        relatedMovies: relatedMovies.map((m) => m._id),
        relatedCelebrities: relatedCelebrities.map((c) => c._id),
        excludeId: initialArticle?._id
      });
      setContent(result.content);
      showToast('Added Table of Contents, Read More links & Instagram CTA', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Auto-enrich failed', 'error');
    } finally {
      setEnrichingContent(false);
    }
  };

  const handleSubmit = async (targetStatus: 'draft' | 'published') => {
    if (!title.trim() || title.trim().length < 3) {
      showToast('Article title must be at least 3 characters', 'error');
      return;
    }
    const plainContent = content.replace(/<[^>]+>/g, '').trim();
    if (!plainContent || plainContent.length < 10) {
      showToast('Article content must be at least 10 characters', 'error');
      return;
    }
    if (!categoryId) {
      showToast('Please select a category', 'error');
      return;
    }

    setSaving(targetStatus);
    try {
      const payload = {
        title: title.trim(),
        slug: slug.trim() || slugifyText(title),
        shortDescription: shortDescription.trim(),
        content,
        category: categoryId,
        status: targetStatus,
        featuredImage: {
          url: imageUrl.trim(),
          alt: imageAlt.trim(),
          caption: imageCaption.trim()
        },
        seo: {
          metaTitle: metaTitle.trim(),
          metaDescription: metaDescription.trim(),
          focusKeyword: focusKeyword.trim(),
          secondaryKeywords: parsedSecondaryKeywords
        },
        tags: parsedTags,
        authorName: authorName.trim(),
        canonicalUrl: canonicalUrl.trim(),
        relatedMovies: relatedMovies.map((item) => item._id),
        relatedCelebrities: relatedCelebrities.map((item) => item._id),
        ...(scrapedSource?._id ? { scrapedArticleId: scrapedSource._id } : {})
      };

      if (isEdit && initialArticle) {
        await updateNews(initialArticle._id, payload);
        showToast(
          targetStatus === 'published' ? 'Main News published!' : 'Draft updated!',
          'success'
        );
      } else {
        await createNews(payload);
        showToast(
          targetStatus === 'published'
            ? 'Article published to Main News!'
            : 'Saved to Main News Drafts!',
          'success'
        );
      }

      router.push(targetStatus === 'published' ? '/news/published' : '/news/drafts');
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save article';
      showToast(msg, 'error');
    } finally {
      setSaving(null);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm text-stone-900 dark:text-zinc-100 placeholder-stone-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 transition';

  const cardClass =
    'rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 shadow-xs space-y-4';

  const selectedCatName =
    categories.find((c) => c._id === categoryId)?.name || 'Category';

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => router.push(backHref)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Cancel</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {isEdit && (initialArticle?.aiGeneration?.isAiGenerated || initialArticle?.source?.isScraped) && (
            <button
              type="button"
              disabled={regenerating || saving !== null}
              onClick={handleRegenerateAI}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 text-xs sm:text-sm font-semibold transition cursor-pointer disabled:opacity-50"
            >
              {regenerating ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{regenerating ? 'Regenerating...' : 'Regenerate Article with Groq'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-stone-50 dark:hover:bg-zinc-800 text-stone-700 dark:text-zinc-200 text-xs sm:text-sm font-semibold transition cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            <span>Preview</span>
          </button>

          <button
            type="button"
            disabled={saving !== null}
            onClick={() => handleSubmit('draft')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-stone-50 dark:hover:bg-zinc-800 text-stone-800 dark:text-zinc-200 text-xs sm:text-sm font-semibold transition cursor-pointer disabled:opacity-50"
          >
            {saving === 'draft' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save as Draft</span>
          </button>

          <button
            type="button"
            disabled={saving !== null}
            onClick={() => handleSubmit('published')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            {saving === 'published' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>Publish</span>
          </button>
        </div>
      </div>

      {/* Scraped Transfer / Attribution Banner */}
      {(scrapedSource || initialArticle?.source?.isScraped) && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <div className="font-semibold text-amber-900 dark:text-amber-300">
              {scrapedSource
                ? `Posting from Scraper News (${scrapedSource.sourceName})`
                : `Transferred from ${initialArticle?.source?.siteName || '123Telugu'}`}
            </div>
            <div className="text-amber-800/80 dark:text-amber-400/80 break-all">
              Source URL: {scrapedSource?.originalUrl || initialArticle?.source?.originalUrl}
            </div>
          </div>
          {(scrapedSource?.originalUrl || initialArticle?.source?.originalUrl) && (
            <a
              href={scrapedSource?.originalUrl || initialArticle?.source?.originalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-semibold hover:bg-amber-100 dark:hover:bg-zinc-800 transition"
            >
              <span>View Original</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      )}

      {/* Editorial Input Needed Warning */}
      {needsEditorialInput && (
        <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600" />
          <span>
            <strong>Additional Editorial Input Flagged:</strong> The source material had limited verified facts, so AI avoided inventing details. Add verified context before publishing if needed.
          </span>
        </div>
      )}

      {/* Main 2-Column Editor Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <div className={cardClass}>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                Headline / Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Enter compelling cinema headline..."
                className={`${inputClass} text-base font-semibold`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 flex items-center justify-between">
                <span>Slug</span>
                <span className="text-[11px] font-normal normal-case">{slug.length} / 75 chars</span>
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  const nextSlug = e.target.value;
                  setSlugTouched(true);
                  setSlug(nextSlug);
                  if (!canonicalTouched) {
                    const normalized = slugifyText(nextSlug);
                    setCanonicalUrl(normalized ? `${siteBaseUrl}/news/${normalized}` : '');
                  }
                }}
                placeholder="article-url-slug"
                className={`${inputClass} font-mono text-xs`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                Short Description / Excerpt
              </label>
              <textarea
                rows={3}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Brief editorial summary..."
                className={`${inputClass} resize-none`}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                  Full News Content *
                </label>
                <button
                  type="button"
                  disabled={enrichingContent}
                  onClick={handleAutoEnrich}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-[11px] font-semibold transition cursor-pointer disabled:opacity-60"
                >
                  {enrichingContent ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {enrichingContent ? 'Enriching...' : 'Auto-Add TOC, Read More & Instagram'}
                  </span>
                </button>
              </div>
              <RichTextEditor value={content} onChange={setContent} />
            </div>
          </div>

          {/* SEO & Attribution */}
          <div className={cardClass}>
            <div className="flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-white">
              <SeoIcon className="w-4 h-4 text-amber-600" />
              <span>SEO & Canonical Metadata</span>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 flex items-center justify-between">
                <span>SEO Title</span>
                <span
                  className={`text-[11px] font-normal normal-case ${
                    metaTitle.length >= 45 && metaTitle.length <= 65
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600'
                  }`}
                >
                  {metaTitle.length} / 60 chars
                </span>
              </label>
              <input
                type="text"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder="Search engine title (50-60 chars recommended)"
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 flex items-center justify-between">
                <span>SEO Meta Description</span>
                <span
                  className={`text-[11px] font-normal normal-case ${
                    metaDescription.length >= 120 && metaDescription.length <= 165
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600'
                  }`}
                >
                  {metaDescription.length} / 160 chars
                </span>
              </label>
              <textarea
                rows={2}
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                placeholder="Meta description (140-160 chars recommended)"
                className={`${inputClass} resize-none`}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                  Focus Keyword
                </label>
                <input
                  type="text"
                  value={focusKeyword}
                  onChange={(e) => setFocusKeyword(e.target.value)}
                  placeholder="e.g. Chiranjeevi Megaverse"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                  Secondary Keywords
                </label>
                <input
                  type="text"
                  value={secondaryKeywordsInput}
                  onChange={(e) => setSecondaryKeywordsInput(e.target.value)}
                  placeholder="Netflix talk show, Tollywood news"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 flex items-center gap-1">
                <Link2 className="w-3.5 h-3.5" />
                <span>Canonical URL (optional)</span>
              </label>
              <input
                type="url"
                value={canonicalUrl}
                onChange={(e) => {
                  setCanonicalTouched(true);
                  setCanonicalUrl(e.target.value);
                }}
                placeholder={`${siteBaseUrl}/news/${slug || 'article-slug'}`}
                className={inputClass}
              />
              {slug && (
                <p className="text-[11px] text-stone-500 dark:text-zinc-400">
                  Public URL:{' '}
                  <span className="font-mono">
                    {(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3001').replace(/\/+$/, '')}/news/{slug}
                  </span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right: Category, Author, Tags, Featured Image */}
        <div className="lg:col-span-4 space-y-6">
          <div className={cardClass}>
            <div className="text-sm font-semibold text-stone-900 dark:text-white">
              Category & Attribution
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                Category *
              </label>
              {loadingCats ? (
                <div className="text-xs text-stone-400">Loading categories...</div>
              ) : (
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className={inputClass}
                >
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 flex items-center gap-1">
                <User className="w-3.5 h-3.5" />
                <span>Author</span>
              </label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Author name"
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 flex items-center gap-1">
                <Tag className="w-3.5 h-3.5" />
                <span>Tags / Keywords (comma separated)</span>
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="Tollywood, Box Office, Review"
                className={inputClass}
              />
            </div>
          </div>

          <RelatedCinemaSelector
            mode="movie"
            title="Related Movies"
            placeholder="Search published movies..."
            selected={relatedMovies}
            onChange={setRelatedMovies}
            cardClass={cardClass}
            inputClass={inputClass}
          />

          <RelatedCinemaSelector
            mode="celebrity"
            title="Related Celebrities"
            placeholder="Search published celebrities..."
            selected={relatedCelebrities}
            onChange={setRelatedCelebrities}
            cardClass={cardClass}
            inputClass={inputClass}
          />

          <div className={cardClass}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-white">
                <ImageIcon className="w-4 h-4 text-amber-600" />
                <span>Featured Image</span>
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  ref={imageFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  onChange={handleImageFileSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => imageFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {uploadingImage ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Image</span>
                    </>
                  )}
                </button>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    aria-label="Clear featured image"
                    className="p-1 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {imageUrl ? (
              <div className="relative rounded-xl overflow-hidden border border-stone-200 dark:border-zinc-800 aspect-video bg-stone-100 dark:bg-zinc-950">
                <img
                  src={imageUrl}
                  alt={imageAlt || title || 'Featured preview'}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-stone-300 dark:border-zinc-700 aspect-video flex items-center justify-center text-xs text-stone-400 dark:text-zinc-500">
                No image URL set
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                Image URL
              </label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                Image Alt Text
              </label>
              <input
                type="text"
                value={imageAlt}
                onChange={(e) => setImageAlt(e.target.value)}
                placeholder="Describe image for accessibility & SEO"
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                Caption
              </label>
              <input
                type="text"
                value={imageCaption}
                onChange={(e) => setImageCaption(e.target.value)}
                placeholder="Optional photo credit or caption"
                className={inputClass}
              />
            </div>
          </div>

          <SeoPanel
            report={seoReport}
            loadingReport={loadingSeoReport}
            canRegenerateSeo={isEdit}
            regeneratingSeo={regeneratingSeo}
            onRegenerateSeo={handleRegenerateSeo}
            internalLinkSuggestions={internalLinkSuggestions}
          />
        </div>
      </div>

      {/* Preview Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="max-w-3xl w-full max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 sm:p-8 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-200 dark:border-zinc-800 pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-600">
                Article Preview • {selectedCatName}
              </span>
              <button
                onClick={() => setPreviewOpen(false)}
                className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {imageUrl && (
              <img
                src={imageUrl}
                alt={imageAlt || title}
                className="w-full max-h-80 object-cover rounded-xl"
              />
            )}

            <h2 className="text-2xl font-bold text-stone-900 dark:text-white">
              {title || 'Untitled Article'}
            </h2>

            {authorName && (
              <div className="text-xs text-stone-500 dark:text-zinc-400">
                By {authorName}
              </div>
            )}

            {shortDescription && (
              <p className="text-sm italic text-stone-600 dark:text-zinc-300 border-l-2 border-amber-500 pl-3">
                {shortDescription}
              </p>
            )}

            <div
              className="prose-editor text-sm text-stone-800 dark:text-zinc-200"
              dangerouslySetInnerHTML={{ __html: content || '<p>No content yet.</p>' }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
