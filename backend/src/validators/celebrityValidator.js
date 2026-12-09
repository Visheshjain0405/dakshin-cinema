const { z } = require('zod');
const { CELEBRITY_PROFESSIONS } = require('../models/Celebrity');

const httpUrlSchema = z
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
  .min(1, 'Profile image URL is required')
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Profile image must be a valid http:// or https:// URL' }
  );

const galleryItemSchema = z.object({
  url: requiredHttpUrlSchema,
  alt: z.string().trim().max(200).optional().default(''),
  caption: z.string().trim().max(300).optional().default('')
});

const createCelebritySchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(160),
  displayName: z.string().trim().min(2, 'Display name is required').max(160),
  slug: z.string().trim().max(200).optional(),
  profileImage: z.object({
    url: requiredHttpUrlSchema,
    alt: z.string().trim().max(200).optional().default('')
  }),
  professions: z
    .array(z.enum(CELEBRITY_PROFESSIONS))
    .min(1, 'Select at least one profession'),
  shortBiography: z
    .string()
    .trim()
    .min(10, 'Short biography must be at least 10 characters')
    .max(3000),
  dateOfBirth: z.string().trim().nullable().optional(),
  birthplace: z.string().trim().max(160).optional().default(''),
  height: z.string().trim().max(60).optional().default(''),
  nationality: z.string().trim().max(100).optional().default(''),
  debutMovie: z.string().trim().max(200).optional().default(''),
  debutYear: z
    .union([z.number().int().min(1900).max(2100), z.null()])
    .optional(),
  socialLinks: z
    .object({
      instagram: httpUrlSchema.optional().default(''),
      x: httpUrlSchema.optional().default(''),
      youtube: httpUrlSchema.optional().default(''),
      website: httpUrlSchema.optional().default('')
    })
    .optional(),
  gallery: z.array(galleryItemSchema).optional().default([]),
  seo: z
    .object({
      metaTitle: z.string().trim().max(160).optional().default(''),
      metaDescription: z.string().trim().max(320).optional().default(''),
      canonicalUrl: httpUrlSchema.optional().default('')
    })
    .optional(),
  isFeatured: z.boolean().optional().default(false),
  publishStatus: z.enum(['draft', 'published']).optional().default('draft')
});

const updateCelebritySchema = createCelebritySchema.partial();

module.exports = {
  createCelebritySchema,
  updateCelebritySchema
};
