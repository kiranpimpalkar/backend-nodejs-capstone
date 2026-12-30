/**
 * Lightweight in-memory MongoDB collection double supporting the subset of
 * MongoDB operations used by SecondChance services and tests.
 */
class InMemoryCollection {
  constructor(initialDocs = []) {
    this.docs = initialDocs.map((doc) => structuredClone(doc));
    this.uniqueField = null;
    this.nextId = 1;
  }

  async createIndex(spec, options = {}) {
    if (options.unique) {
      this.uniqueField = Object.keys(spec)[0];
    }
    return 'ok';
  }

  matches(doc, filter = {}) {
    return Object.entries(filter).every(([key, condition]) => {
      const value = key.includes('.')
        ? key.split('.').reduce((acc, part) => (Array.isArray(acc) ? acc.map((item) => item?.[part]) : acc?.[part]), doc)
        : doc[key];

      if (condition && typeof condition === 'object' && !Array.isArray(condition)) {
        if ('$regex' in condition) {
          const flags = condition.$options || '';
          return new RegExp(condition.$regex, flags).test(String(value ?? ''));
        }
        if ('$lte' in condition) {
          return Number(value) <= Number(condition.$lte);
        }
        if ('$ne' in condition) {
          if (Array.isArray(value)) {
            return !value.includes(condition.$ne);
          }
          return value !== condition.$ne;
        }
      }
      return value === condition;
    });
  }

  project(doc, projection) {
    if (!projection) {
      return structuredClone(doc);
    }
    const copy = structuredClone(doc);
    if (projection._id === 0) {
      delete copy._id;
    }
    return copy;
  }

  find(filter = {}, options = {}) {
    let matched = this.docs.filter((doc) => this.matches(doc, filter));
    const cursor = {
      sort: (sortSpec) => {
        const [[field, dir]] = Object.entries(sortSpec);
        matched = matched.sort((a, b) => (a[field] > b[field] ? dir : a[field] < b[field] ? -dir : 0));
        return cursor;
      },
      toArray: async () => matched.map((doc) => this.project(doc, options.projection)),
    };
    return cursor;
  }

  async findOne(filter = {}, options = {}) {
    const doc = this.docs.find((entry) => this.matches(entry, filter));
    return doc ? this.project(doc, options.projection) : null;
  }

  async insertOne(doc) {
    if (this.uniqueField && this.docs.some((entry) => entry[this.uniqueField] === doc[this.uniqueField])) {
      const error = new Error(`Duplicate key error on ${this.uniqueField}`);
      error.code = 11000;
      throw error;
    }
    const insertedId = doc._id || `mock-id-${this.nextId++}`;
    this.docs.push({ ...structuredClone(doc), _id: insertedId });
    return { insertedId };
  }

  async insertMany(docs) {
    for (const doc of docs) {
      await this.insertOne(doc);
    }
    return { insertedCount: docs.length };
  }

  async findOneAndUpdate(filter, update, options = {}) {
    const index = this.docs.findIndex((entry) => this.matches(entry, filter));
    if (index === -1) {
      return null;
    }

    const doc = this.docs[index];
    if (update.$set) {
      Object.assign(doc, structuredClone(update.$set));
    }
    if (update.$inc) {
      Object.entries(update.$inc).forEach(([field, amount]) => {
        doc[field] = (Number(doc[field]) || 0) + amount;
      });
    }
    if (update.$push) {
      Object.entries(update.$push).forEach(([field, value]) => {
        if (!Array.isArray(doc[field])) {
          doc[field] = [];
        }
        doc[field].push(structuredClone(value));
      });
    }

    return options.returnDocument === 'after' ? this.project(doc, options.projection) : null;
  }

  async deleteOne(filter) {
    const index = this.docs.findIndex((entry) => this.matches(entry, filter));
    if (index === -1) {
      return { deletedCount: 0 };
    }
    this.docs.splice(index, 1);
    return { deletedCount: 1 };
  }

  async countDocuments() {
    return this.docs.length;
  }
}

/**
 * Creates a mock database instance keyed by collection name.
 */
function createMockDb(seed = {}) {
  const collections = new Map();
  return {
    databaseName: 'secondChance_test',
    collection(name) {
      if (!collections.has(name)) {
        collections.set(name, new InMemoryCollection(seed[name] || []));
      }
      return collections.get(name);
    },
  };
}

module.exports = { createMockDb, InMemoryCollection };
