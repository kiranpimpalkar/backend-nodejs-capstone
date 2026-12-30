const mockConnect = jest.fn().mockResolvedValue(undefined);
const mockClose = jest.fn().mockResolvedValue(undefined);
const mockCreateIndex = jest.fn().mockResolvedValue('ok');
const mockCollection = jest.fn(() => ({ createIndex: mockCreateIndex }));
const mockDb = jest.fn(() => ({ collection: mockCollection, databaseName: 'secondChance_unit' }));

jest.mock('mongodb', () => ({
  MongoClient: jest.fn(() => ({
    connect: mockConnect,
    close: mockClose,
    db: mockDb,
  })),
}));

const { connectToDatabase, closeDatabase } = require('../models/db');

describe('MongoDB connection module (db.js)', () => {
  const originalUrl = process.env.MONGO_URL;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.MONGO_URL = 'mongodb://127.0.0.1:27017';
  });

  afterEach(async () => {
    await closeDatabase();
    process.env.MONGO_URL = originalUrl;
  });

  test('calls client.connect(), initializes indexes, and caches connection singleton', async () => {
    const first = await connectToDatabase();
    const second = await connectToDatabase();

    expect(first).toBe(second);
    expect(mockConnect).toHaveBeenCalledTimes(1);
    expect(mockCreateIndex).toHaveBeenCalledTimes(3);
  });

  test('throws a descriptive error when MONGO_URL and MONGODB_URI are missing', async () => {
    delete process.env.MONGO_URL;
    delete process.env.MONGODB_URI;

    await expect(connectToDatabase()).rejects.toThrow(/Missing MongoDB URI/i);
  });
});
