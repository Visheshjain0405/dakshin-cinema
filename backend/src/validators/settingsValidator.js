const { z } = require('zod');

const updateSettingsSchema = z.object({
  siteName: z.string().trim().min(2).max(100).optional(),
  siteDescription: z.string().trim().max(300).optional(),
  scraper: z
    .object({
      enabled: z.boolean().optional(),
      adapterKey: z.string().trim().optional(),
      targetName: z.string().trim().optional(),
      targetUrl: z.string().trim().optional(),
      rateLimitMs: z.number().int().min(500).max(30000).optional(),
      maxArticlesPerRun: z.number().int().min(1).max(50).optional()
    })
    .optional()
});

module.exports = {
  updateSettingsSchema
};
