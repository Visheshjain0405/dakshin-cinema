const mongoose = require('mongoose');
const Category = require('../models/Category');
const News = require('../models/News');
const slugify = require('../utils/slugify');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { triggerFrontendRevalidation } = require('../services/seoSyncService');

exports.listCategories = async (req, res, next) => {
  try {
    const [categories, counts] = await Promise.all([
      Category.find().sort({ name: 1 }).lean(),
      News.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }])
    ]);

    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
    const enriched = categories.map((cat) => ({
      ...cat,
      articleCount: countMap.get(String(cat._id)) || 0
    }));

    return sendSuccess(res, enriched, 'Categories fetched');
  } catch (err) {
    next(err);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const { name, slug, description, isActive } = req.body;
    const finalSlug = slugify(slug || name);

    if (!finalSlug) {
      return sendError(res, 'Valid category name or slug is required', 400);
    }

    const category = await Category.create({
      name,
      slug: finalSlug,
      description: description || '',
      isActive: isActive !== undefined ? isActive : true
    });

    void triggerFrontendRevalidation({ type: 'category', slug: category.slug });
    return sendSuccess(res, category, 'Category created', 201);
  } catch (err) {
    next(err);
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid category ID', 400);
    }

    const updates = { ...req.body };
    if (updates.slug) {
      updates.slug = slugify(updates.slug);
    } else if (updates.name && !updates.slug) {
      updates.slug = slugify(updates.name);
    }

    const existing = await Category.findById(id).select('slug').lean();
    const category = await Category.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true
    });

    if (!category) {
      return sendError(res, 'Category not found', 404);
    }

    void triggerFrontendRevalidation({
      type: 'category',
      slug: category.slug,
      oldSlug: existing?.slug && existing.slug !== category.slug ? existing.slug : undefined
    });
    return sendSuccess(res, category, 'Category updated');
  } catch (err) {
    next(err);
  }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'Invalid category ID', 400);
    }

    const inUseCount = await News.countDocuments({ category: id });
    if (inUseCount > 0) {
      return sendError(
        res,
        `Cannot delete category because ${inUseCount} news article(s) are assigned to it.`,
        400
      );
    }

    const deleted = await Category.findByIdAndDelete(id);
    if (!deleted) {
      return sendError(res, 'Category not found', 404);
    }

    void triggerFrontendRevalidation({ type: 'category', slug: deleted.slug });
    return sendSuccess(res, { id: deleted._id }, 'Category deleted');
  } catch (err) {
    next(err);
  }
};
