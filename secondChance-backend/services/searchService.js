const { COLLECTIONS } = require('../models/db');

/**
 * Escapes special regular-expression characters to prevent ReDoS or invalid queries.
 * @param {string} value - Raw user search string.
 * @returns {string}
 */
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Builds and executes filtered item searches against MongoDB.
 */
class SearchService {
  /**
   * @param {import('mongodb').Db} db - Connected MongoDB database instance.
   */
  constructor(db) {
    this.collection = db.collection(COLLECTIONS.ITEMS);
  }

  /**
   * Builds a safe MongoDB filter query from HTTP query parameters.
   * @param {object} filters - Query parameters (`name`, `category`, `condition`, `age_years`).
   * @returns {object}
   */
  buildQuery(filters = {}) {
    const query = {};

    if (typeof filters.name === 'string' && filters.name.trim()) {
      query.name = { $regex: escapeRegex(filters.name.trim()), $options: 'i' };
    }

    if (typeof filters.category === 'string' && filters.category.trim()) {
      query.category = { $regex: `^${escapeRegex(filters.category.trim())}$`, $options: 'i' };
    }

    if (typeof filters.condition === 'string' && filters.condition.trim()) {
      query.condition = { $regex: `^${escapeRegex(filters.condition.trim())}$`, $options: 'i' };
    }

    if (filters.age_years !== undefined && filters.age_years !== '') {
      const maxAge = Number(filters.age_years);
      if (Number.isFinite(maxAge) && maxAge >= 0) {
        query.age_years = { $lte: maxAge };
      }
    }

    return query;
  }

  /**
   * Searches secondChanceItems using the validated query filter.
   * @param {object} filters - Search criteria.
   * @returns {Promise<Array<object>>}
   */
  async searchItems(filters) {
    const query = this.buildQuery(filters);
    return this.collection.find(query, { projection: { _id: 0 } }).sort({ date_added: -1 }).toArray();
  }
}

module.exports = { SearchService, escapeRegex };
