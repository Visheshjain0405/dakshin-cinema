const News = require('../models/News');
const Category = require('../models/Category');
const ScrapeLog = require('../models/ScrapeLog');
const ScrapedArticle = require('../models/ScrapedArticle');
const { sendSuccess } = require('../utils/apiResponse');

exports.getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalNews,
      publishedNews,
      draftNews,
      scrapedNews,
      trashedNews,
      categoryCounts,
      categories,
      recentNews,
      recentScrapeLogs
    ] = await Promise.all([
      News.countDocuments({ isTrashed: { $ne: true } }),
      News.countDocuments({ status: 'published', isTrashed: { $ne: true } }),
      News.countDocuments({ status: 'draft', isTrashed: { $ne: true } }),
      ScrapedArticle.countDocuments(),
      News.countDocuments({ isTrashed: true }),
      News.aggregate([
        { $match: { isTrashed: { $ne: true } } },
        { $group: { _id: '$category', count: { $sum: 1 } } }
      ]),
      Category.find().select('name slug').lean(),
      News.find({ isTrashed: { $ne: true } })
        .populate('category', 'name slug')
        .sort({ createdAt: -1 })
        .limit(6)
        .select('title slug status category source publishedAt createdAt featuredImage')
        .lean(),
      ScrapeLog.find().sort({ startedAt: -1 }).limit(5).lean()
    ]);

    const catMap = new Map(categories.map((c) => [String(c._id), c]));
    const categoryStats = categoryCounts
      .map((item) => {
        const cat = catMap.get(String(item._id));
        return {
          categoryId: item._id,
          name: cat?.name || 'Uncategorized',
          slug: cat?.slug || 'uncategorized',
          count: item.count
        };
      })
      .sort((a, b) => b.count - a.count);

    return sendSuccess(
      res,
      {
        counts: {
          totalNews,
          publishedNews,
          draftNews,
          scrapedNews,
          trashedNews
        },
        categoryStats,
        recentNews,
        recentScrapeLogs
      },
      'Dashboard statistics fetched'
    );
  } catch (err) {
    next(err);
  }
};
