const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const ScrapedArticle = require('../src/models/ScrapedArticle');
const News = require('../src/models/News');
const Category = require('../src/models/Category');
const groqNewsService = require('../src/services/groqNewsService');

// Load controller after setting up stubs when needed
const { postScrapedToMainNews } = require('../src/controllers/scraperController');

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
}

test('postScrapedToMainNews creates draft with Dakshin Cinema author, empty canonicalUrl, and keeps source.originalUrl', async () => {
  const originalScrapedFindById = ScrapedArticle.findById;
  const originalNewsExists = News.exists;
  const originalNewsCreate = News.create;
  const originalCategoryFindOne = Category.findOne;
  const originalGenerate = groqNewsService.generateArticleFromSource;

  const scrapedId = new mongoose.Types.ObjectId();
  const categoryId = new mongoose.Types.ObjectId();
  const createdNewsId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();

  let savedCount = 0;
  let capturedCreatePayload = null;

  const scrapedDoc = {
    _id: scrapedId,
    title: 'Original 123Telugu Title',
    originalUrl: 'https://www.123telugu.com/mnews/sample-story.html',
    sourceName: '123Telugu',
    author: '123Telugu Staff',
    categoryName: 'Tollywood',
    imageUrl: 'https://cdn.123telugu.com/sample.jpg',
    scrapedAt: new Date('2026-12-05T08:00:00.000Z'),
    reviewStatus: 'pending',
    transferredNewsId: null,
    transferredAt: null,
    async save() {
      savedCount += 1;
      return this;
    }
  };

  ScrapedArticle.findById = async () => scrapedDoc;
  News.exists = async () => null;
  Category.findOne = () => ({
    async lean() {
      return { _id: categoryId, slug: 'tollywood', name: 'Tollywood' };
    }
  });

  // Note: scraperController destructured generateArticleFromSource at require time,
  // so test both missing-key error handling / or verify controller behavior when AI succeeds/fails.
  // Re-require controller with mocked groqNewsService in require.cache for deterministic test:
  const groqPath = require.resolve('../src/services/groqNewsService');
  const controllerPath = require.resolve('../src/controllers/scraperController');
  const originalGroqModule = require.cache[groqPath].exports;
  require.cache[groqPath].exports = {
    ...originalGroqModule,
    generateArticleFromSource: async () => ({
      title: 'Fresh Dakshin Cinema Headline',
      slug: 'fresh-dakshin-cinema-headline',
      excerpt: 'Editorial summary',
      content: '<h2>Story</h2><p>Original editorial body.</p>',
      imageAltText: 'Poster',
      seoTitle: 'SEO Title',
      metaDescription: 'SEO Description',
      focusKeyword: 'Dakshin Cinema',
      secondaryKeywords: ['Tollywood'],
      tags: ['Tollywood'],
      wordCount: 420,
      needsEditorialInput: false,
      internalLinkSuggestions: [],
      aiMetadata: {
        provider: 'groq',
        model: 'openai/gpt-oss-20b',
        generatedAt: new Date('2026-12-05T10:00:00.000Z')
      }
    })
  };
  delete require.cache[controllerPath];
  const { postScrapedToMainNews: mockedPost } = require('../src/controllers/scraperController');

  News.create = async (payload) => {
    capturedCreatePayload = payload;
    return {
      _id: createdNewsId,
      ...payload,
      async populate() {
        return {
          _id: createdNewsId,
          ...payload,
          category: { _id: categoryId, name: 'Tollywood', slug: 'tollywood' }
        };
      }
    };
  };

  try {
    const req = {
      params: { id: String(scrapedId) },
      admin: { _id: adminId }
    };
    const res = createMockRes();
    await mockedPost(req, res, (err) => {
      throw err;
    });

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.success, true);
    assert.equal(capturedCreatePayload.status, 'draft');
    assert.equal(capturedCreatePayload.publishedAt, null);
    assert.equal(capturedCreatePayload.authorName, 'Dakshin Cinema');
    assert.equal(capturedCreatePayload.canonicalUrl, '');
    assert.equal(
      capturedCreatePayload.source.originalUrl,
      'https://www.123telugu.com/mnews/sample-story.html'
    );
    assert.equal(scrapedDoc.reviewStatus, 'transferred');
    assert.equal(String(scrapedDoc.transferredNewsId), String(createdNewsId));
    assert.equal(savedCount, 1);

    // Duplicate transfer attempt returns 409
    const dupRes = createMockRes();
    await mockedPost(req, dupRes, (err) => {
      throw err;
    });
    assert.equal(dupRes.statusCode, 409);
  } finally {
    require.cache[groqPath].exports = originalGroqModule;
    delete require.cache[controllerPath];
    ScrapedArticle.findById = originalScrapedFindById;
    News.exists = originalNewsExists;
    News.create = originalNewsCreate;
    Category.findOne = originalCategoryFindOne;
    groqNewsService.generateArticleFromSource = originalGenerate;
    assert.ok(postScrapedToMainNews);
  }
});
