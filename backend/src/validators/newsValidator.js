const { z } = require('zod');

const featuredImageSchema = z
  .object({
    url: z.string().trim().optional().default(''),
    alt: z.string().trim().optional().default(''),
    caption: z.string().trim().optional().default(''),
    title: z.string().trim().optional().default('')
  })
  .optional();

const seoSchema = z
  .object({
    metaTitle: z.string().trim().max(160).optional().default(''),
    metaDescription: z.string().trim().max(320).optional().default(''),
    focusKeyword: z.string().trim().max(100).optional().default(''),
    secondaryKeywords: z.array(z.string().trim()).optional().default([])
  })
  .optional();

const createNewsSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(300),
  slug: z.string().trim().optional(),
  shortDescription: z.string().trim().max(600).optional().default(''),
  content: z.string().trim().min(10, 'Content must be at least 10 characters'),
  category: z.string().trim().min(1, 'Category is required'),
  status: z.enum(['draft', 'published']).optional().default('draft'),
  publishedAt: z.string().datetime().nullable().optional(),
  featuredImage: featuredImageSchema,
  seo: seoSchema,
  tags: z.array(z.string().trim()).optional().default([]),
  authorName: z.string().trim().max(100).optional().default(''),
  canonicalUrl: z.string().trim().max(500).optional().default(''),
  scrapedArticleId: z.string().trim().nullable().optional(),
  relatedMovies: z.array(z.string().trim()).optional(),
  relatedCelebrities: z.array(z.string().trim()).optional()
});

const updateNewsSchema = createNewsSchema.partial();

const updateStatusSchema = z.object({
  status: z.enum(['draft', 'published'])
});

module.exports = {
  createNewsSchema,
  updateNewsSchema,
  updateStatusSchema
};
