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

describe('Authentication Routes (/api/secondchance/auth)', () => {
  beforeAll(() => {
    process.env.JWT_SECRET = 'auth-test-secret-key';
  });

  beforeEach(() => {
    mockActiveDb = createMockDb({ users: [] });
  });

  test('registers a new user, blocks duplicates, and logs in successfully', async () => {
    const registerRes = await request(app).post('/api/secondchance/auth/register').send({
      email: 'kiran.test@example.com',
      password: 'StrongPassword123!',
      firstName: 'Kiran',
      lastName: 'Pimpalkar',
    });

    expect(registerRes.status).toBe(201);
    expect(registerRes.body.authtoken).toBeTruthy();
    expect(registerRes.body.password).toBeUndefined();

    const dupRes = await request(app).post('/api/secondchance/auth/register').send({
      email: 'kiran.test@example.com',
      password: 'StrongPassword123!',
      firstName: 'Kiran',
      lastName: 'Pimpalkar',
    });
    expect(dupRes.status).toBe(409);

    const loginRes = await request(app).post('/api/secondchance/auth/login').send({
      email: 'kiran.test@example.com',
      password: 'StrongPassword123!',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.authtoken).toBeTruthy();
    expect(loginRes.body.email).toBe('kiran.test@example.com');
  });

  test('rejects invalid password on login and weak password on register', async () => {
    const weakRes = await request(app).post('/api/secondchance/auth/register').send({
      email: 'weak@example.com',
      password: '123',
      firstName: 'Weak',
      lastName: 'User',
    });
    expect(weakRes.status).toBe(400);

    await request(app).post('/api/secondchance/auth/register').send({
      email: 'valid@example.com',
      password: 'StrongPassword123!',
      firstName: 'Valid',
      lastName: 'User',
    });

    const badLogin = await request(app).post('/api/secondchance/auth/login').send({
      email: 'valid@example.com',
      password: 'WrongPassword!',
    });
    expect(badLogin.status).toBe(401);
  });

  test('updates authenticated user profile, enforces ownership, and restores via /me', async () => {
    const registerRes = await request(app).post('/api/secondchance/auth/register').send({
      email: 'member@example.com',
      password: 'StrongPassword123!',
      firstName: 'Old',
      lastName: 'Name',
    });
    const token = registerRes.body.authtoken;

    const unauthUpdate = await request(app).put('/api/secondchance/auth/update').send({ firstName: 'Hack' });
    expect(unauthUpdate.status).toBe(401);

    const forbiddenUpdate = await request(app)
      .put('/api/secondchance/auth/update')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'other@example.com', firstName: 'Other' });
    expect(forbiddenUpdate.status).toBe(403);

    const updateRes = await request(app)
      .put('/api/secondchance/auth/update')
      .set('Authorization', `Bearer ${token}`)
      .send({ firstName: 'New', lastName: 'Member' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.firstName).toBe('New');
    expect(updateRes.body.authtoken).toBeTruthy();

    const meRes = await request(app)
      .get('/api/secondchance/auth/me')
      .set('Authorization', `Bearer ${updateRes.body.authtoken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.firstName).toBe('New');
    expect(meRes.body.lastName).toBe('Member');
  });

  test('supports /api/auth/register and /api/auth/login aliases with userName and userEmail', async () => {
    const registerRes = await request(app).post('/api/auth/register').send({
      email: 'alias.demo@example.com',
      password: 'StrongPassword123!',
      firstName: 'Alias',
      lastName: 'Demo',
    });

    expect(registerRes.status).toBe(201);
    expect(registerRes.body.authtoken).toBeTruthy();
    expect(registerRes.body.userName).toBe('Alias');
    expect(registerRes.body.userEmail).toBe('alias.demo@example.com');

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'alias.demo@example.com',
      password: 'StrongPassword123!',
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.authtoken).toBeTruthy();
    expect(loginRes.body.userName).toBe('Alias');
    expect(loginRes.body.userEmail).toBe('alias.demo@example.com');
  });
});
