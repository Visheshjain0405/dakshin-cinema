const axios = require('axios');
const { z } = require('zod');
const { env } = require('../config/env');
const slugify = require('../utils/slugify');
const {
  countWordsInHtml,
  sanitizeArticleHtml,
  addHeadingAnchorsAndToc
} = require('../utils/htmlSanitizer');
const { validateArticleSeo } = require('./seoValidationService');

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

const aiArticleResponseSchema = z.object({
  title: z.string().trim().min(5, 'AI title is too short').max(300),
  slug: z.string().trim().optional().default(''),
  focusKeyword: z.string().trim().min(2, 'Focus keyword is required').max(100),
  secondaryKeywords: z.array(z.string().trim()).optional().default([]),
  excerpt: z.string().trim().min(10, 'AI excerpt is too short').max(600),
  contentHtml: z.string().trim().min(30, 'AI contentHtml is too short'),
  seoTitle: z.string().trim().max(160).optional().default(''),
  metaDescription: z.string().trim().max(320).optional().default(''),
  imageAltText: z.string().trim().max(240).optional().default(''),
  tags: z.array(z.string().trim()).optional().default([]),
  category: z.string().trim().optional().default('Tollywood'),
  wordCount: z.number().int().nonnegative().optional().default(0),
  needsEditorialInput: z.boolean().optional().default(false),
  internalLinkSuggestions: z.array(z.string().trim()).optional().default([])
});

const seoOnlyResponseSchema = z.object({
  focusKeyword: z.string().trim().min(2).max(100),
  secondaryKeywords: z.array(z.string().trim()).optional().default([]),
  seoTitle: z.string().trim().min(5).max(160),
  metaDescription: z.string().trim().min(10).max(320),
  slug: z.string().trim().min(2).max(120),
  imageAltText: z.string().trim().max(240).optional().default(''),
  tags: z.array(z.string().trim()).optional().default([])
});

async function callGroqJson({ apiKey, model, httpClient, systemPrompt, userPrompt, maxTokens = 2400 }) {
  const invoke = async (useJsonMode) => {
    const payload = {
      model,
      temperature: 0.45,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ]
    };
    if (useJsonMode) {
      payload.response_format = { type: 'json_object' };
    }

    const res = await httpClient.post(GROQ_ENDPOINT, payload, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: 35000
    });
    const choice = res.data?.choices?.[0];
    const content = choice?.message?.content;
    if (!content && choice?.finish_reason === 'length') {
      console.warn(`[Groq] Empty content due to finish_reason=length (max_tokens=${maxTokens})`);
    }
    return content;
  };

  let rawResponse;
  try {
    rawResponse = await invoke(true);
  } catch (err) {
    const status = err.response?.status;
    const apiMsg = err.response?.data?.error?.message || err.message;
    if (status === 400 && /failed to (generate|validate) json/i.test(apiMsg)) {
      try {
        rawResponse = await invoke(false);
      } catch (retryErr) {
        const rStatus = retryErr.response?.status;
        const rMsg = retryErr.response?.data?.error?.message || retryErr.message;
        const wrapped = new Error(
          `Groq AI request failed${rStatus ? ` (HTTP ${rStatus})` : ''}: ${rMsg}`
        );
        wrapped.statusCode = rStatus === 401 || rStatus === 403 ? 502 : 503;
        throw wrapped;
      }
    } else {
      const wrapped = new Error(
        `Groq AI request failed${status ? ` (HTTP ${status})` : ''}: ${apiMsg}`
      );
      wrapped.statusCode = status === 401 || status === 403 ? 502 : 503;
      throw wrapped;
    }
  }

  if (!rawResponse || typeof rawResponse !== 'string') {
    const err = new Error('Groq AI returned an empty response.');
    err.statusCode = 502;
    throw err;
  }

  const trimmed = rawResponse.trim();
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
  try {
    return JSON.parse(jsonMatch ? jsonMatch[0] : trimmed);
  } catch {
    const err = new Error('Groq AI returned invalid JSON.');
    err.statusCode = 502;
    throw err;
  }
}

function buildShortSlug(rawSlug, fallbackTitle) {
  const base = slugify(rawSlug || fallbackTitle || '');
  if (!base) return `article-${Date.now()}`;
  if (base.length <= 75) return base;
  return base.slice(0, 75).replace(/-+[^-]*$/, '') || base.slice(0, 75);
}

/**
 * Generates an SEO-optimised, original Dakshin Cinema news draft from source material.
 */
async function generateArticleFromSource(sourceData, options = {}) {
  const apiKey = options.apiKey !== undefined ? options.apiKey : env.groqApiKey;
  const model = options.model || env.groqModel || 'openai/gpt-oss-20b';
  const httpClient = options.httpClient || axios;

  if (!apiKey) {
    const err = new Error('GROQ_API_KEY is not configured in backend environment.');
    err.statusCode = 503;
    throw err;
  }

  const sourceTitle = (sourceData.title || '').trim();
  const sourceExcerpt = (sourceData.shortDescription || '').trim();
  const sourceContent = (sourceData.content || '').trim();
  const sourceName = sourceData.sourceName || '123Telugu';
  const originalUrl = sourceData.originalUrl || '';
  const publishedAt = sourceData.publishedAt
    ? new Date(sourceData.publishedAt).toISOString()
    : 'Not specified';

  if (!sourceTitle) {
    const err = new Error('Source article title is required for AI generation.');
    err.statusCode = 400;
    throw err;
  }

  const systemPrompt = `You are a professional entertainment journalist and SEO editor for Dakshin Cinema, covering South Indian cinema (Tollywood, Kollywood, Sandalwood, Mollywood).

Editorial & Factuality Rules:
1. Produce 100% original reporting based strictly on the verified facts in the reference material.
2. NEVER copy the source article sentence by sentence or reuse its expressive wording.
3. Preserve confirmed names, movie titles, dates, streaming platforms, and announcements accurately.
4. NEVER invent quotes, release dates, box-office numbers, cast members, or sources.
5. Distinguish confirmed information from speculation; never present rumours as confirmed facts.
6. Write for human readers first and search engines second in clear, natural English.
7. Target 400–600 words of meaningful editorial content when the source facts support it. If source facts are insufficient to reach 400 words without inventing or padding, write a concise factual report and set "needsEditorialInput": true.

SEO & Formatting Rules:
1. Choose one natural primary "focusKeyword" (e.g. "Chiranjeevi Megaverse Netflix", "Nani Srikanth Odela Movie").
2. Place "focusKeyword" naturally in:
   - "seoTitle" (near the beginning, ~50–60 characters, accurate, no clickbait)
   - "title" (main article headline)
   - "slug" (lowercase hyphenated, <= 75 chars, includes focusKeyword)
   - "metaDescription" (140–160 characters, includes focusKeyword, not a verbatim copy of title)
   - First <p> paragraph of "contentHtml"
   - At least one <h2> or <h3> heading in "contentHtml"
   - Naturally in the body (~0.5–1% density, no stuffing)
   - "imageAltText" (describe the subject accurately; include focusKeyword only when relevant)
3. Format "contentHtml" as clean semantic HTML (<article>, <p>, <h2>, <h3>, <strong>, <ul>/<li>) with short 2–4 sentence paragraphs, no Markdown syntax, no inline CSS, no scripts/iframes.
4. Return ONLY valid JSON with these exact keys:
{
  "title": "",
  "slug": "",
  "focusKeyword": "",
  "secondaryKeywords": [],
  "excerpt": "",
  "contentHtml": "",
  "seoTitle": "",
  "metaDescription": "",
  "imageAltText": "",
  "tags": [],
  "category": "",
  "wordCount": 0,
  "needsEditorialInput": false,
  "internalLinkSuggestions": []
}`;

  const userPrompt = `Reference Material:
Source: ${sourceName}
Original URL: ${originalUrl}
Published Date: ${publishedAt}
Category Hint: ${sourceData.categoryName || 'Tollywood'}
Featured Image URL: ${sourceData.imageUrl || 'None'}
Headline: ${sourceTitle}
Summary: ${sourceExcerpt || 'N/A'}
Extracted Text: ${sourceContent || sourceExcerpt || sourceTitle}

Generate the complete, SEO-optimised Dakshin Cinema JSON draft now.`;

  const parsedJson = await callGroqJson({
    apiKey,
    model,
    httpClient,
    systemPrompt,
    userPrompt,
    maxTokens: 2600
  });

  const validated = aiArticleResponseSchema.safeParse(parsedJson);
  if (!validated.success) {
    const err = new Error(
      `Groq AI response failed validation: ${validated.error.errors.map((e) => e.message).join(', ')}`
    );
    err.statusCode = 502;
    throw err;
  }

  const raw = validated.data;
  const sanitizedHtml = sanitizeArticleHtml(raw.contentHtml);
  const finalHtml = addHeadingAnchorsAndToc(sanitizedHtml);
  const actualWordCount = countWordsInHtml(finalHtml);
  const finalSlug = buildShortSlug(raw.slug || raw.focusKeyword, raw.title);
  const needsEditorialInput = raw.needsEditorialInput || actualWordCount < 400;

  const seoReport = validateArticleSeo({
    title: raw.title,
    slug: finalSlug,
    focusKeyword: raw.focusKeyword,
    seoTitle: raw.seoTitle || raw.title.slice(0, 60),
    metaDescription: raw.metaDescription || raw.excerpt.slice(0, 160),
    imageAlt: raw.imageAltText || raw.title,
    content: finalHtml
  });

  return {
    title: raw.title,
    slug: finalSlug,
    focusKeyword: raw.focusKeyword,
    secondaryKeywords: raw.secondaryKeywords.slice(0, 8),
    excerpt: raw.excerpt,
    content: finalHtml,
    seoTitle: raw.seoTitle || raw.title.slice(0, 60),
    metaDescription: raw.metaDescription || raw.excerpt.slice(0, 160),
    imageAltText: raw.imageAltText || raw.title,
    tags: raw.tags.slice(0, 8),
    category: raw.category || sourceData.categoryName || 'Tollywood',
    wordCount: actualWordCount,
    needsEditorialInput,
    internalLinkSuggestions: raw.internalLinkSuggestions.slice(0, 5),
    seoReport,
    aiMetadata: {
      provider: 'groq',
      model,
      generatedAt: new Date()
    }
  };
}

/**
 * Regenerates only SEO metadata (focusKeyword, secondaryKeywords, seoTitle, metaDescription,
 * slug, imageAltText, tags) without altering the editor's article body.
 */
async function generateSeoMetadataOnly(articleData, options = {}) {
  const apiKey = options.apiKey !== undefined ? options.apiKey : env.groqApiKey;
  const model = options.model || env.groqModel || 'openai/gpt-oss-20b';
  const httpClient = options.httpClient || axios;

  if (!apiKey) {
    const err = new Error('GROQ_API_KEY is not configured in backend environment.');
    err.statusCode = 503;
    throw err;
  }

  const systemPrompt = `You are an SEO editor for Dakshin Cinema.
Given an existing article headline and content, generate optimised SEO metadata ONLY.
Rules:
- Choose one natural "focusKeyword" already relevant to the headline/opening paragraph.
- "seoTitle": 50–60 chars, focusKeyword near start, accurate.
- "metaDescription": 140–160 chars, includes focusKeyword, not a verbatim copy of title.
- "slug": lowercase hyphenated, <= 75 chars, includes focusKeyword.
- "imageAltText": accurate description of the subject.
Return ONLY valid JSON:
{
  "focusKeyword": "",
  "secondaryKeywords": [],
  "seoTitle": "",
  "metaDescription": "",
  "slug": "",
  "imageAltText": "",
  "tags": []
}`;

  const userPrompt = `Title: ${articleData.title || ''}
Excerpt: ${articleData.shortDescription || ''}
Content Preview: ${String(articleData.content || '').replace(/<[^>]+>/g, ' ').slice(0, 1200)}`;

  const parsedJson = await callGroqJson({
    apiKey,
    model,
    httpClient,
    systemPrompt,
    userPrompt,
    maxTokens: 2000
  });

  const validated = seoOnlyResponseSchema.safeParse(parsedJson);
  if (!validated.success) {
    const err = new Error(
      `Groq SEO response failed validation: ${validated.error.errors.map((e) => e.message).join(', ')}`
    );
    err.statusCode = 502;
    throw err;
  }

  const data = validated.data;
  return {
    focusKeyword: data.focusKeyword,
    secondaryKeywords: data.secondaryKeywords.slice(0, 8),
    seoTitle: data.seoTitle,
    metaDescription: data.metaDescription,
    slug: buildShortSlug(data.slug, articleData.title),
    imageAltText: data.imageAltText,
    tags: data.tags.slice(0, 8)
  };
}

module.exports = {
  generateArticleFromSource,
  generateSeoMetadataOnly
};
