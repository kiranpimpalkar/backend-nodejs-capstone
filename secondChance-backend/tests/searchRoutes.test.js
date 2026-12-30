const request = require('supertest');
const { createMockDb } = require('./helpers/mockDb');

let mockActiveDb;

jest.mock('../models/db', () => {
  const mockFn = jest.fn(() => Promise.resolve(mockActiveDb));
  mockFn.connectToDatabase = mockFn;
  mockFn.closeDatabase = jest.fn().mockResolvedValue(undefined);
  mockFn.COLLECTIONS = { ITEMS: 'secondChanceItems', USERS: 'users' };
  return mockFn;
});

const app = require('../app');

const SAMPLE_ITEMS = [
  { id: '1', name: 'Oak Coffee Table', category: 'Furniture', condition: 'Like New', age_years: 1.0, date_added: 300 },
  { id: '2', name: 'Mesh Desk Chair', category: 'Furniture', condition: 'Good', age_years: 2.5, date_added: 200 },
  { id: '3', name: 'Cast Iron Skillet', category: 'Kitchen', condition: 'Good', age_years: 3.0, date_added: 100 },
];

describe('Search Routes (/api/secondchance/search)', () => {
  beforeEach(() => {
    mockActiveDb = createMockDb({ secondChanceItems: SAMPLE_ITEMS });
  });

  test('filters items by category case-insensitively', async () => {
    const res = await request(app).get('/api/secondchance/search?category=furniture');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.every((item) => item.category === 'Furniture')).toBe(true);
  });

  test('combines category, condition, age_years, and name filters', async () => {
    const res = await request(app).get(
      '/api/secondchance/search?category=Furniture&condition=Like%20New&age_years=1.5&name=Coffee'
    );
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].id).toBe('1');
  });

  test('safely escapes regex special characters in name search', async () => {
    const res = await request(app).get('/api/secondchance/search?name=Table(Oak).*[');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('returns all items when no filters are supplied', async () => {
    const res = await request(app).get('/api/secondchance/search');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
  });
});
