const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');

const app = require('../src/app');
const Celebrity = require('../src/models/Celebrity');
const Movie = require('../src/models/Movie');
const News = require('../src/models/News');
const { createCelebritySchema } = require('../src/validators/celebrityValidator');
const { createMovieSchema } = require('../src/validators/movieValidator');
const { createNewsSchema } = require('../src/validators/newsValidator');
const Category = require('../src/models/Category');
const newsController = require('../src/controllers/newsController');

async function withTestServer(fn) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('createCelebritySchema validates required fields, professions, and image URLs', () => {
  const valid = createCelebritySchema.parse({
    fullName: 'Prabhas Raju',
    displayName: 'Prabhas',
    profileImage: { url: 'https://example.com/prabhas.jpg', alt: 'Prabhas' },
    professions: ['Actor'],
    shortBiography: 'Indian actor known for Telugu and pan-Indian cinema.'
  });
  assert.equal(valid.publishStatus, 'draft');
  assert.equal(valid.isFeatured, false);

  assert.throws(() =>
    createCelebritySchema.parse({
      fullName: 'Test',
      displayName: 'Test',
      profileImage: { url: 'javascript:alert(1)' },
      professions: ['Actor'],
      shortBiography: 'Valid biography text here.'
    })
  );

  assert.throws(() =>
    createCelebritySchema.parse({
      fullName: 'Test',
      displayName: 'Test',
      profileImage: { url: 'https://example.com/a.jpg' },
      professions: [],
      shortBiography: 'Valid biography text here.'
    })
  );
});

test('createMovieSchema validates cast/crew references, movieStatus, and editorial rating bounds', () => {
  const valid = createMovieSchema.parse({
    title: 'Kalki 2898 AD',
    language: 'Telugu',
    movieStatus: 'Released',
    cast: [
      {
        celebrity: new mongoose.Types.ObjectId().toString(),
        characterName: 'Bhairava',
        castOrder: 1,
        roleType: 'Lead'
      }
    ],
    crew: [
      {
        celebrity: new mongoose.Types.ObjectId().toString(),
        department: 'Director'
      }
    ],
    rating: { value: 8.5, scale: 10, sourceType: 'Editorial', ratingCount: 1 }
  });
  assert.equal(valid.publishStatus, 'draft');
  assert.equal(valid.cast.length, 1);

  assert.throws(() =>
    createMovieSchema.parse({
      title: 'Bad Rating Movie',
      language: 'Telugu',
      rating: { value: 15, scale: 10, sourceType: 'Editorial' }
    })
  );
});

test('Protected admin endpoints /api/celebrities and /api/movies reject unauthenticated requests', async () => {
  await withTestServer(async (baseUrl) => {
    const celebRes = await fetch(`${baseUrl}/api/celebrities`);
    assert.equal(celebRes.status, 401);

    const movieRes = await fetch(`${baseUrl}/api/movies`);
    assert.equal(movieRes.status, 401);
  });
});

test('Public celebrity & movie endpoints only return published records without createdBy', async () => {
  const originalCelebFind = Celebrity.find;
  const originalCelebCount = Celebrity.countDocuments;
  const originalMovieFind = Movie.find;
  const originalMovieCount = Movie.countDocuments;

  let capturedCelebFilter = null;
  let capturedMovieFilter = null;

  Celebrity.find = (filter) => {
    capturedCelebFilter = filter;
    return {
      select() { return this; },
      sort() { return this; },
      skip() { return this; },
      limit() { return this; },
      async lean() {
        return [
          {
            _id: 'c1',
            fullName: 'Prabhas Raju',
            displayName: 'Prabhas',
            slug: 'prabhas',
            profileImage: { url: 'https://example.com/p.jpg', alt: 'Prabhas' },
            professions: ['Actor'],
            shortBiography: 'Indian film actor.'
          }
        ];
      }
    };
  };
  Celebrity.countDocuments = async () => 1;

  Movie.find = (filter) => {
    capturedMovieFilter = filter;
    return {
      select() { return this; },
      populate() { return this; },
      sort() { return this; },
      skip() { return this; },
      limit() { return this; },
      async lean() {
        return [
          {
            _id: 'm1',
            title: 'Kalki 2898 AD',
            slug: 'kalki-2898-ad',
            language: 'Telugu',
            movieStatus: 'Released',
            cast: [
              { celebrity: { _id: 'c1', displayName: 'Prabhas', slug: 'prabhas' }, characterName: 'Bhairava', castOrder: 1, roleType: 'Lead' },
              { celebrity: null, characterName: 'Hidden Draft Actor', castOrder: 2, roleType: 'Supporting' }
            ],
            crew: []
          }
        ];
      }
    };
  };
  Movie.countDocuments = async () => 1;

  try {
    await withTestServer(async (baseUrl) => {
      const celebRes = await fetch(`${baseUrl}/api/public/celebrities?page=1&limit=10`);
      assert.equal(celebRes.status, 200);
      const celebBody = await celebRes.json();
      assert.equal(capturedCelebFilter.publishStatus, 'published');
      assert.equal(celebBody.data.length, 1);
      assert.equal(celebBody.data[0].createdBy, undefined);

      const movieRes = await fetch(`${baseUrl}/api/public/movies?page=1&limit=10`);
      assert.equal(movieRes.status, 200);
      const movieBody = await movieRes.json();
      assert.equal(capturedMovieFilter.publishStatus, 'published');
      assert.equal(movieBody.data.length, 1);
      // Unpublished/null celebrity entries are filtered out cleanly
      assert.equal(movieBody.data[0].cast.length, 1);
      assert.equal(movieBody.data[0].cast[0].celebrity.slug, 'prabhas');
    });
  } finally {
    Celebrity.find = originalCelebFind;
    Celebrity.countDocuments = originalCelebCount;
    Movie.find = originalMovieFind;
    Movie.countDocuments = originalMovieCount;
  }
});

test('GET /api/public/celebrities/:slug returns deduplicated filmography, relatedNews, and 404 when missing', async () => {
  const originalCelebFindOne = Celebrity.findOne;
  const originalMovieFind = Movie.find;
  const originalNewsFind = News.find;

  const celebId = new mongoose.Types.ObjectId();
  const movieId = new mongoose.Types.ObjectId();

  Celebrity.findOne = (query) => ({
    select() { return this; },
    async lean() {
      if (query.slug === 'prabhas' && query.publishStatus === 'published') {
        return {
          _id: celebId,
          fullName: 'Prabhas Raju',
          displayName: 'Prabhas',
          slug: 'prabhas',
          profileImage: { url: 'https://example.com/p.jpg', alt: 'Prabhas' },
          professions: ['Actor'],
          shortBiography: 'Indian film actor.'
        };
      }
      return null;
    }
  });

  Movie.find = () => ({
    select() { return this; },
    sort() { return this; },
    async lean() {
      return [
        {
          _id: movieId,
          title: 'Kalki 2898 AD',
          slug: 'kalki-2898-ad',
          language: 'Telugu',
          movieStatus: 'Released',
          cast: [{ celebrity: celebId, characterName: 'Bhairava', roleType: 'Lead' }],
          crew: []
        },
        {
          _id: movieId,
          title: 'Kalki 2898 AD',
          slug: 'kalki-2898-ad',
          language: 'Telugu',
          movieStatus: 'Released',
          cast: [{ celebrity: celebId, characterName: 'Bhairava', roleType: 'Lead' }],
          crew: []
        }
      ];
    }
  });

  News.find = () => ({
    select() { return this; },
    populate() { return this; },
    sort() { return this; },
    limit() { return this; },
    async lean() {
      return [
        {
          _id: 'n1',
          title: 'Prabhas New Film Update',
          slug: 'prabhas-new-film-update',
          status: 'published',
          category: { _id: 'cat1', name: 'Tollywood', slug: 'tollywood' }
        }
      ];
    }
  });

  try {
    await withTestServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/public/celebrities/prabhas`);
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.data.slug, 'prabhas');
      assert.equal(body.data.filmography.length, 1);
      assert.equal(body.data.filmography[0].characterName, 'Bhairava');
      assert.equal(body.data.relatedNews.length, 1);

      const missingRes = await fetch(`${baseUrl}/api/public/celebrities/unpublished-celeb`);
      assert.equal(missingRes.status, 404);
    });
  } finally {
    Celebrity.findOne = originalCelebFindOne;
    Movie.find = originalMovieFind;
    News.find = originalNewsFind;
  }
});

test('GET /api/public/movies/:slug returns published movie with relatedNews, relatedMovies, and 404 when missing', async () => {
  const originalMovieFindOne = Movie.findOne;
  const originalMovieFind = Movie.find;
  const originalNewsFind = News.find;

  const movieId = new mongoose.Types.ObjectId();
  const celebId = new mongoose.Types.ObjectId();

  Movie.findOne = (query) => ({
    select() { return this; },
    populate() { return this; },
    async lean() {
      if (query.slug === 'kalki-2898-ad' && query.publishStatus === 'published') {
        return {
          _id: movieId,
          title: 'Kalki 2898 AD',
          slug: 'kalki-2898-ad',
          language: 'Telugu',
          movieStatus: 'Released',
          cast: [{ celebrity: { _id: celebId, displayName: 'Prabhas', slug: 'prabhas' }, characterName: 'Bhairava', castOrder: 1, roleType: 'Lead' }],
          crew: []
        };
      }
      return null;
    }
  });

  News.find = () => ({
    select() { return this; },
    populate() { return this; },
    sort() { return this; },
    limit() { return this; },
    async lean() {
      return [{ _id: 'n1', title: 'Kalki Box Office', slug: 'kalki-box-office', status: 'published' }];
    }
  });

  Movie.find = () => ({
    select() { return this; },
    sort() { return this; },
    limit() { return this; },
    async lean() {
      return [{ _id: 'm2', title: 'Salaar', slug: 'salaar', language: 'Telugu', movieStatus: 'Released' }];
    }
  });

  try {
    await withTestServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/public/movies/kalki-2898-ad`);
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.data.slug, 'kalki-2898-ad');
      assert.equal(body.data.cast.length, 1);
      assert.equal(body.data.relatedNews.length, 1);
      assert.equal(body.data.relatedMovies.length, 1);

      const missingRes = await fetch(`${baseUrl}/api/public/movies/draft-movie`);
      assert.equal(missingRes.status, 404);
    });
  } finally {
    Movie.findOne = originalMovieFindOne;
    Movie.find = originalMovieFind;
    News.find = originalNewsFind;
  }
});

test('createNewsSchema accepts optional relatedMovies and relatedCelebrities arrays', () => {
  const validId = new mongoose.Types.ObjectId().toString();
  const parsed = createNewsSchema.parse({
    title: 'Kalki 2898 AD Box Office Update',
    content: '<p>Sample content for testing related cinema fields.</p>',
    category: validId,
    relatedMovies: [validId],
    relatedCelebrities: [validId]
  });
  assert.deepEqual(parsed.relatedMovies, [validId]);
  assert.deepEqual(parsed.relatedCelebrities, [validId]);
});

test('newsController.createNews rejects invalid ObjectIds, missing refs, and unpublished refs on publish', async () => {
  const originalCatFindById = Category.findById;
  const originalNewsExists = News.exists;
  const originalMovieFind = Movie.find;
  const originalCelebFind = Celebrity.find;

  const validCatId = new mongoose.Types.ObjectId().toString();
  const validMovieId = new mongoose.Types.ObjectId().toString();
  const validCelebId = new mongoose.Types.ObjectId().toString();

  Category.findById = async () => ({ _id: validCatId, name: 'Telugu', slug: 'telugu' });
  News.exists = async () => null;

  const runCreate = async (body) => {
    let statusCode = 200;
    let payload = null;
    const req = { body, admin: { _id: new mongoose.Types.ObjectId() } };
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(data) {
        payload = data;
        return this;
      }
    };
    await newsController.createNews(req, res, (err) => {
      throw err;
    });
    return { statusCode, payload };
  };

  try {
    // 1. Invalid ObjectId
    const invalidRes = await runCreate({
      title: 'Test Article',
      content: '<p>Hello world</p>',
      category: validCatId,
      relatedMovies: ['not-an-object-id']
    });
    assert.equal(invalidRes.statusCode, 400);
    assert.match(invalidRes.payload.message, /Invalid related movie ID/i);

    // 2. Nonexistent movie ID
    Movie.find = () => ({
      select() { return this; },
      async lean() { return []; }
    });
    const missingRes = await runCreate({
      title: 'Test Article',
      content: '<p>Hello world</p>',
      category: validCatId,
      relatedMovies: [validMovieId]
    });
    assert.equal(missingRes.statusCode, 400);
    assert.match(missingRes.payload.message, /do not exist/i);

    // 3. Unpublished movie rejected when publishing news
    Movie.find = () => ({
      select() { return this; },
      async lean() { return [{ _id: validMovieId, publishStatus: 'draft' }]; }
    });
    Celebrity.find = () => ({
      select() { return this; },
      async lean() { return [{ _id: validCelebId, publishStatus: 'published' }]; }
    });
    const unpubRes = await runCreate({
      title: 'Test Article',
      content: '<p>Hello world</p>',
      category: validCatId,
      status: 'published',
      relatedMovies: [validMovieId],
      relatedCelebrities: [validCelebId]
    });
    assert.equal(unpubRes.statusCode, 400);
    assert.match(unpubRes.payload.message, /Only published movies/i);
  } finally {
    Category.findById = originalCatFindById;
    News.exists = originalNewsExists;
    Movie.find = originalMovieFind;
    Celebrity.find = originalCelebFind;
  }
});

test('GET /api/public/movies/:slug prioritizes explicit relatedMovies before tag fallback and deduplicates', async () => {
  const originalMovieFindOne = Movie.findOne;
  const originalMovieFind = Movie.find;
  const originalNewsFind = News.find;

  const movieId = new mongoose.Types.ObjectId();

  Movie.findOne = () => ({
    select() { return this; },
    populate() { return this; },
    async lean() {
      return {
        _id: movieId,
        title: 'Pushpa 2',
        slug: 'pushpa-2',
        language: 'Telugu',
        movieStatus: 'Released',
        cast: [],
        crew: []
      };
    }
  });

  Movie.find = () => ({
    select() { return this; },
    sort() { return this; },
    limit() { return this; },
    async lean() { return []; }
  });

  let callIndex = 0;
  News.find = () => ({
    select() { return this; },
    populate() { return this; },
    sort() { return this; },
    limit() { return this; },
    async lean() {
      callIndex += 1;
      if (callIndex === 1) {
        return [
          { _id: 'explicit-1', title: 'Explicit Story 1', slug: 'explicit-1', status: 'published' }
        ];
      }
      return [
        { _id: 'explicit-1', title: 'Explicit Story 1', slug: 'explicit-1', status: 'published' },
        { _id: 'tag-1', title: 'Tag Story 1', slug: 'tag-1', status: 'published' }
      ];
    }
  });

  try {
    await withTestServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/public/movies/pushpa-2`);
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.deepEqual(
        body.data.relatedNews.map((n) => n._id),
        ['explicit-1', 'tag-1']
      );
    });
  } finally {
    Movie.findOne = originalMovieFindOne;
    Movie.find = originalMovieFind;
    News.find = originalNewsFind;
  }
});
