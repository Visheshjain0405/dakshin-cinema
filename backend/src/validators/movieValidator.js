const { z } = require('zod');
const { MOVIE_STATUSES, RATING_SOURCE_TYPES } = require('../models/Movie');

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Must be a valid http:// or https:// URL' }
  );

const requiredHttpUrlSchema = z
  .string()
  .trim()
  .min(1, 'Image URL is required')
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Image must be a valid http:// or https:// URL' }
  );

const castEntrySchema = z.object({
  celebrity: z.string().trim().min(1, 'Celebrity reference is required'),
  characterName: z.string().trim().max(160).optional().default(''),
  castOrder: z.number().int().min(1).optional().default(1),
  roleType: z.enum(['Lead', 'Supporting']).optional().default('Lead')
});

const crewEntrySchema = z.object({
  celebrity: z.string().trim().min(1, 'Celebrity reference is required'),
  department: z.string().trim().min(1, 'Department/role is required').max(120)
});

const createMovieSchema = z.object({
  title: z.string().trim().min(1, 'Movie title is required').max(240),
  slug: z.string().trim().max(240).optional(),
  posterImage: z
    .object({
      url: optionalHttpUrlSchema.optional().default(''),
      alt: z.string().trim().max(200).optional().default('')
    })
    .optional(),
  backdropImage: z
    .object({
      url: optionalHttpUrlSchema.optional().default(''),
      alt: z.string().trim().max(200).optional().default('')
    })
    .optional(),
  shortDescription: z.string().trim().max(600).optional().default(''),
  fullSynopsis: z.string().trim().max(10000).optional().default(''),
  releaseDate: z.string().trim().nullable().optional(),
  language: z.string().trim().min(1, 'Language is required').max(80),
  genres: z.array(z.string().trim().min(1)).optional().default([]),
  runtimeMinutes: z
    .union([z.number().int().min(1).max(1000), z.null()])
    .optional(),
  certification: z.string().trim().max(30).optional().default(''),
  productionHouse: z.string().trim().max(200).optional().default(''),
  budget: z.string().trim().max(120).optional().default(''),
  boxOfficeCollection: z.string().trim().max(120).optional().default(''),
  movieStatus: z.enum(MOVIE_STATUSES).optional().default('Upcoming'),
  publishStatus: z.enum(['draft', 'published']).optional().default('draft'),
  cast: z.array(castEntrySchema).optional().default([]),
  crew: z.array(crewEntrySchema).optional().default([]),
  rating: z
    .object({
      value: z.union([z.number().min(0).max(100), z.null()]).optional(),
      scale: z.number().min(1).max(100).optional().default(10),
      sourceType: z.enum(RATING_SOURCE_TYPES).optional().default('Editorial'),
      ratingCount: z.union([z.number().int().min(0), z.null()]).optional()
    })
    .optional()
    .refine(
      (r) => {
        if (!r || r.value === null || r.value === undefined) return true;
        return r.value <= (r.scale || 10);
      },
      { message: 'Rating value cannot exceed rating scale' }
    ),
  trailerUrl: optionalHttpUrlSchema.optional().default(''),
  officialWebsite: optionalHttpUrlSchema.optional().default(''),
  gallery: z
    .array(
      z.object({
        url: requiredHttpUrlSchema,
        alt: z.string().trim().max(200).optional().default(''),
        caption: z.string().trim().max(300).optional().default('')
      })
    )
    .optional()
    .default([]),
  seo: z
    .object({
      metaTitle: z.string().trim().max(160).optional().default(''),
      metaDescription: z.string().trim().max(320).optional().default(''),
      canonicalUrl: optionalHttpUrlSchema.optional().default('')
    })
    .optional(),
  isFeatured: z.boolean().optional().default(false)
});

const updateMovieSchema = createMovieSchema.partial();

module.exports = {
  createMovieSchema,
  updateMovieSchema
};
