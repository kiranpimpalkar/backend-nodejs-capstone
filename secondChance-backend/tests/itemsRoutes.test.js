const fs = require('fs');
const path = require('path');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const { createMockDb } = require('./helpers/mockDb');

let mockActiveDb;

jest.mock('../models/db', () => {
  const mockFn = jest.fn(() => Promise.resolve(mockActiveDb));
  mockFn.connectToDatabase = mockFn;
  mockFn.closeDatabase = jest.fn().mockResolvedValue(undefined);
  mockFn.COLLECTIONS = { ITEMS: 'secondChanceItems', USERS: 'users' };
  return mockFn;
});

jest.mock('axios', () => ({
  post: jest.fn().mockResolvedValue({
    data: { sentiment: 'positive', sentimentScore: 0.75 },
  }),
}));

const app = require('../app');
const { UPLOAD_DIR } = require('../middleware/uploadMiddleware');

const TEST_SECRET = 'test-secret-key-for-unit-tests';
const SEED_ITEM = {
  id: 'sc-101',
  name: 'Nordic Oak Coffee Table',
  category: 'Furniture',
  condition: 'Like New',
  age_days: 365,
  age_years: 1.0,
  description: 'Solid oak coffee table.',
  image: '/images/coffee-table.svg',
  ownerEmail: 'owner@example.com',
  status: 'available',
  claimedBy: null,
  comments: [],
  reviews: [],
  version: 1,
  date_added: 1735001600,
};

function makeToken(email, firstName = 'Alex', lastName = 'Doe') {
  return jwt.sign({ user: { id: 'u1', email, firstName, lastName } }, TEST_SECRET);
}

describe('SecondChance Items Routes', () => {
  const createdFiles = [];

  beforeAll(() => {
    process.env.JWT_SECRET = TEST_SECRET;
  });

  beforeEach(() => {
    mockActiveDb = createMockDb({ secondChanceItems: [SEED_ITEM] });
  });

  afterAll(() => {
    for (const filePath of createdFiles) {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
  });

  test('GET / returns ok status and API endpoints list', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('secondchance-backend');
    expect(Array.isArray(res.body.endpoints)).toBe(true);
  });

  test('GET /api/secondchance/items returns all items', async () => {
    const res = await request(app).get('/api/secondchance/items');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].id).toBe('sc-101');
  });

  test('GET /api/secondchance/items/:id returns item or 404 when missing', async () => {
    const found = await request(app).get('/api/secondchance/items/sc-101');
    expect(found.status).toBe(200);
    expect(found.body.name).toBe('Nordic Oak Coffee Table');

    const missing = await request(app).get('/api/secondchance/items/does-not-exist');
    expect(missing.status).toBe(404);
    expect(missing.body.code).toBe('ITEM_NOT_FOUND');
  });

  test('POST /api/secondchance/items uploads an image file and persists item', async () => {
    const fakePng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const res = await request(app)
      .post('/api/secondchance/items')
      .field('name', 'Desk Lamp')
      .field('category', 'Home Decor')
      .field('condition', 'Good')
      .field('age_years', '1.5')
      .field('description', 'Warm reading lamp in working order.')
      .attach('file', fakePng, { filename: 'lamp.png', contentType: 'image/png' });

    expect(res.status).toBe(201);
    expect(res.body.image).toMatch(/^\/images\/upload-.*\.png$/);
    expect(res.body.version).toBe(1);

    const savedFilename = path.basename(res.body.image);
    createdFiles.push(path.join(UPLOAD_DIR, savedFilename));
    expect(fs.existsSync(path.join(UPLOAD_DIR, savedFilename))).toBe(true);
  });

  test('POST /api/secondchance/items rejects unsupported MIME types', async () => {
    const res = await request(app)
      .post('/api/secondchance/items')
      .field('name', 'Unsafe Upload')
      .field('category', 'Other')
      .field('description', 'Attempting script upload.')
      .attach('file', Buffer.from('not an image'), { filename: 'bad.txt', contentType: 'text/plain' });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_FILE_TYPE');
  });

  test('PUT /api/secondchance/items/:id enforces optimistic concurrency version check', async () => {
    const token = makeToken('owner@example.com');

    const okUpdate = await request(app)
      .put('/api/secondchance/items/sc-101')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Refinished Oak Coffee Table', version: 1 });

    expect(okUpdate.status).toBe(200);
    expect(okUpdate.body.version).toBe(2);

    const staleUpdate = await request(app)
      .put('/api/secondchance/items/sc-101')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Stale Overwrite', version: 1 });

    expect(staleUpdate.status).toBe(409);
    expect(staleUpdate.body.code).toBe('VERSION_CONFLICT');
  });

  test('POST /api/secondchance/items/:id/claim prevents concurrent double-claims', async () => {
    const tokenA = makeToken('user-a@example.com', 'Alice');
    const tokenB = makeToken('user-b@example.com', 'Bob');

    const [resA, resB] = await Promise.all([
      request(app).post('/api/secondchance/items/sc-101/claim').set('Authorization', `Bearer ${tokenA}`),
      request(app).post('/api/secondchance/items/sc-101/claim').set('Authorization', `Bearer ${tokenB}`),
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([200, 409]);
  });

  test('POST /api/secondchance/items/:id/reviews stores sentiment and blocks duplicates', async () => {
    const token = makeToken('reviewer@example.com', 'Riya', 'Sen');

    const first = await request(app)
      .post('/api/secondchance/items/sc-101/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ rating: 5, comment: 'Wonderful sturdy table, very clean!' });

    expect(first.status).toBe(201);
    expect(first.body.review.sentiment).toBe('positive');

    const duplicate = await request(app)
      .post('/api/secondchance/items/sc-101/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ rating: 4, comment: 'Trying a second review.' });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.code).toBe('DUPLICATE_REVIEW');
  });

  test('DELETE /api/secondchance/items/:id requires auth and removes item', async () => {
    const unauthorized = await request(app).delete('/api/secondchance/items/sc-101');
    expect(unauthorized.status).toBe(401);

    const token = makeToken('owner@example.com');
    const deleted = await request(app)
      .delete('/api/secondchance/items/sc-101')
      .set('Authorization', `Bearer ${token}`);

    expect(deleted.status).toBe(200);
    expect(deleted.body).toEqual({ deleted: 'success', id: 'sc-101' });

    const afterDelete = await request(app).get('/api/secondchance/items/sc-101');
    expect(afterDelete.status).toBe(404);
  });
});
