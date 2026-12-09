const { z } = require('zod');

const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(60),
  slug: z.string().trim().optional(),
  description: z.string().trim().max(300).optional().default(''),
  isActive: z.boolean().optional().default(true)
});

const updateCategorySchema = createCategorySchema.partial();

module.exports = {
  createCategorySchema,
  updateCategorySchema
};
