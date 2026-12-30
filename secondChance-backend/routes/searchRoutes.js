const express = require('express');
const connectToDatabase = require('../models/db');
const { SearchService } = require('../services/searchService');

const router = express.Router();

/**
 * GET /api/secondchance/search
 * Searches items with optional filters: name, category, condition, and age_years.
 */
router.get('/', async (req, res, next) => {
  try {
    const db = await connectToDatabase();
    const searchService = new SearchService(db);

    const filters = {
      name: req.query.name,
      category: req.query.category,
      condition: req.query.condition,
      age_years: req.query.age_years,
    };

    const query = searchService.buildQuery(filters);
    if (req.query.category && !query.category) {
      query.category = req.query.category;
    }

    const items = await searchService.searchItems(filters);
    return res.status(200).json(items);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
