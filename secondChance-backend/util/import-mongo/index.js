require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { connectToDatabase, closeDatabase, COLLECTIONS } = require('../../models/db');

const ITEMS_JSON_PATH = path.join(__dirname, 'items.json');

/**
 * Loads the seed dataset from disk and inserts it idempotently into MongoDB.
 * Pass `--reset` to replace existing documents with a clean 16-item seed.
 */
async function importSeedData() {
  const shouldReset = process.argv.includes('--reset');
  const rawContent = fs.readFileSync(ITEMS_JSON_PATH, 'utf8');
  const seedItems = JSON.parse(rawContent);

  const db = await connectToDatabase();
  const collection = db.collection(COLLECTIONS.ITEMS);

  if (shouldReset) {
    const deleteResult = await collection.deleteMany({});
    console.log(`Cleared existing documents: ${deleteResult.deletedCount}`);
  }

  const existingCount = await collection.countDocuments();
  if (existingCount === 0) {
    const insertResult = await collection.insertMany(seedItems);
    console.log(`Inserted documents: ${insertResult.insertedCount}`);
  } else {
    console.log(`Collection already contains ${existingCount} documents. Skipped bulk insert (pass --reset to reseed).`);
  }

  const finalCount = await collection.countDocuments();
  console.log(`Database: ${db.databaseName}`);
  console.log(`Collection: ${COLLECTIONS.ITEMS}`);
  console.log(`Total documents in MongoDB: ${finalCount}`);

  const sampleItems = await collection
    .find({}, { projection: { _id: 0, id: 1, name: 1, category: 1, condition: 1 } })
    .sort({ id: 1 })
    .toArray();
  console.log('Seeded items summary:');
  console.table(sampleItems);
}

importSeedData()
  .catch((error) => {
    console.error('Failed to import seed data:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabase();
  });
