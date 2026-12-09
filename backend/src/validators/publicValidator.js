const { z } = require('zod');

const positiveIntParam = (defaultValue) =>
  z
    .union([z.string(), z.number()])
    .optional()
    .transform((val, ctx) => {
      if (val === undefined || val === '') {
        return defaultValue;
      }
      const str = String(val).trim();
      if (!/^\d+$/.test(str)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Must be a positive integer'
        });
        return z.NEVER;
      }
      const num = Number.parseInt(str, 10);
      if (num < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Must be at least 1'
        });
        return z.NEVER;
      }
      return num;
    });

const publicNewsQuerySchema = z.object({
  page: positiveIntParam(1),
  limit: positiveIntParam(12).transform((val) => Math.min(50, val)),
  category: z
    .string()
    .trim()
    .max(100, 'Category filter is too long')
    .optional(),
  q: z
    .string()
    .optional()
    .transform((val, ctx) => {
      if (val === undefined) return undefined;
      const normalized = val.replace(/\s+/g, ' ').trim();
      if (!normalized) return undefined;
      if (normalized.length > 100) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Search query must be 100 characters or fewer'
        });
        return z.NEVER;
      }
      return normalized;
    })
});

module.exports = {
  publicNewsQuerySchema,
  publicPaginationQuerySchema: z.object({
    page: positiveIntParam(1),
    limit: positiveIntParam(12).transform((val) => Math.min(50, val)),
    q: z
      .string()
      .optional()
      .transform((val, ctx) => {
        if (val === undefined) return undefined;
        const normalized = val.replace(/\s+/g, ' ').trim();
        if (!normalized) return undefined;
        if (normalized.length > 100) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Search query must be 100 characters or fewer'
          });
          return z.NEVER;
        }
        return normalized;
      }),
    profession: z.string().trim().max(80).optional(),
    movieStatus: z.string().trim().max(40).optional(),
    language: z.string().trim().max(80).optional(),
    genre: z.string().trim().max(80).optional()
  })
};
