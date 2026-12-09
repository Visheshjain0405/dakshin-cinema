const test = require('node:test');
const assert = require('node:assert/strict');
const {
  generateArticleFromSource,
  generateSeoMetadataOnly
} = require('../src/services/groqNewsService');
const {
  countWordsInHtml,
  sanitizeArticleHtml,
  addHeadingAnchorsAndToc
} = require('../src/utils/htmlSanitizer');
const { validateArticleSeo } = require('../src/services/seoValidationService');

test('htmlSanitizer strips scripts, iframes, inline styles and counts words accurately', () => {
  const dirty =
    '<article><p style="color:red" onclick="alert(1)"><strong>Hello</strong> world from Tollywood.</p><script>evil()</script><iframe src="https://x.com"></iframe></article>';
  const clean = sanitizeArticleHtml(dirty);

  assert.ok(!clean.includes('<script'));
  assert.ok(!clean.includes('<iframe'));
  assert.ok(!clean.includes('onclick'));
  assert.ok(!clean.includes('style='));
  assert.equal(countWordsInHtml(clean), 4);
});

test('addHeadingAnchorsAndToc adds H2 ids and Table of Contents for longer articles', () => {
  const filler = new Array(170).fill('cinema').join(' ');
  const html = `<article><p>Intro paragraph.</p><h2>What Happened?</h2><p>${filler}</p><h2>What Happens Next?</h2><p>${filler}</p></article>`;
  const withToc = addHeadingAnchorsAndToc(html);

  assert.ok(withToc.includes('id="what-happened"'));
  assert.ok(withToc.includes('id="what-happens-next"'));
  assert.ok(withToc.includes('href="#what-happened"'));
  assert.ok(withToc.includes('data-toc="true"'));
});

test('groqNewsService throws 503 when GROQ_API_KEY is missing', async () => {
  await assert.rejects(
    () =>
      generateArticleFromSource(
        { title: 'Sample Cinema Title', shortDescription: 'Sample summary' },
        { apiKey: '' }
      ),
    (err) => err.statusCode === 503 && /GROQ_API_KEY/i.test(err.message)
  );
});

test('groqNewsService rejects invalid JSON from Groq', async () => {
  const mockHttp = {
    post: async () => ({
      data: { choices: [{ message: { content: 'not valid json {' } }] }
    })
  };

  await assert.rejects(
    () =>
      generateArticleFromSource(
        { title: 'Sample Cinema Title', shortDescription: 'Sample summary' },
        { apiKey: 'test-key', httpClient: mockHttp }
      ),
    (err) => err.statusCode === 502 && /invalid JSON/i.test(err.message)
  );
});

test('groqNewsService validates structured SEO JSON, sanitizes HTML, and flags brief articles', async () => {
  const bodyWords = new Array(220).fill('update').join(' ');
  const mockHttp = {
    post: async () => ({
      data: {
        choices: [
          {
            message: {
              content: JSON.stringify({
                title: 'Chiranjeevi Megaverse Talk Show Sets December 18 Netflix Premiere',
                slug: 'chiranjeevi-megaverse-netflix-premiere-date',
                focusKeyword: 'Chiranjeevi Megaverse',
                secondaryKeywords: ['Netflix talk show', 'Tollywood news'],
                excerpt:
                  'Chiranjeevi Megaverse is set to premiere on Netflix on December 18 with high fan anticipation.',
                contentHtml: `<article><p><strong>Introduction:</strong> Chiranjeevi Megaverse premieres on Netflix on December 18.</p><h2>Chiranjeevi Megaverse Release Details</h2><p>${bodyWords}</p><script>bad()</script></article>`,
                seoTitle: 'Chiranjeevi Megaverse Netflix Premiere Date Confirmed',
                metaDescription:
                  'Learn everything about Chiranjeevi Megaverse on Netflix, including the confirmed December 18 premiere date and latest Tollywood updates.',
                imageAltText: 'Chiranjeevi Megaverse poster for Netflix talk show',
                tags: ['Chiranjeevi', 'Megaverse', 'Tollywood'],
                category: 'Tollywood',
                wordCount: 230,
                needsEditorialInput: true,
                internalLinkSuggestions: ['Link to Chiranjeevi filmography page']
              })
            }
          }
        ]
      }
    })
  };

  const result = await generateArticleFromSource(
    {
      title: 'Chiranjeevi Megaverse',
      shortDescription: 'Premieres Dec 18 on Netflix.',
      sourceName: '123Telugu',
      originalUrl: 'https://www.123telugu.com/mnews/sample.html'
    },
    { apiKey: 'test-key', model: 'openai/gpt-oss-20b', httpClient: mockHttp }
  );

  assert.equal(result.focusKeyword, 'Chiranjeevi Megaverse');
  assert.equal(result.slug, 'chiranjeevi-megaverse-netflix-premiere-date');
  assert.ok(!result.content.includes('<script'));
  assert.equal(result.needsEditorialInput, true);
  assert.equal(result.aiMetadata.provider, 'groq');
  assert.ok(result.seoReport.summary.passCount > 0);
});

test('generateSeoMetadataOnly returns SEO fields without touching content', async () => {
  const mockHttp = {
    post: async () => ({
      data: {
        choices: [
          {
            message: {
              content: JSON.stringify({
                focusKeyword: 'Nani Action Drama',
                secondaryKeywords: ['Srikanth Odela', 'Tollywood'],
                seoTitle: 'Nani Action Drama With Srikanth Odela Announced',
                metaDescription:
                  'Get the latest confirmed update on Nani Action Drama directed by Srikanth Odela and when filming begins.',
                slug: 'nani-action-drama-srikanth-odela',
                imageAltText: 'Nani and Srikanth Odela',
                tags: ['Nani', 'Srikanth Odela']
              })
            }
          }
        ]
      }
    })
  };

  const seo = await generateSeoMetadataOnly(
    { title: 'Nani and Srikanth Odela New Film', content: '<p>Nani Action Drama...</p>' },
    { apiKey: 'test-key', httpClient: mockHttp }
  );
  assert.equal(seo.focusKeyword, 'Nani Action Drama');
  assert.equal(seo.slug, 'nani-action-drama-srikanth-odela');
});

test('validateArticleSeo catches missing focus keyword and short content', () => {
  const report = validateArticleSeo({
    title: 'Short',
    slug: 'short',
    focusKeyword: '',
    seoTitle: 'Short',
    metaDescription: '',
    imageAlt: '',
    content: '<p>Too short.</p>'
  });

  assert.ok(report.summary.errorCount >= 3);
});
