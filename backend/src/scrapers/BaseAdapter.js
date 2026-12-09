/**
 * Base contract for website-specific scraper adapters.
 * V1 supports a single configured adapter; V2 can register additional adapters.
 */
class BaseAdapter {
  constructor(config) {
    this.key = config.key;
    this.name = config.name;
    this.baseUrl = config.baseUrl;
    this.rateLimitMs = config.rateLimitMs || 1500;
  }

  async discoverArticleUrls(_limit) {
    throw new Error('discoverArticleUrls() must be implemented by adapter');
  }

  async extractArticle(_url) {
    throw new Error('extractArticle() must be implemented by adapter');
  }
}

module.exports = BaseAdapter;
