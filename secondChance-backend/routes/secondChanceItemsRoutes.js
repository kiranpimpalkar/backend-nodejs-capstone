const express = require('express');
const connectToDatabase = require('../models/db');
const { ItemService } = require('../services/itemService');
const { uploadMiddleware } = require('../middleware/uploadMiddleware');
const { requireAuth, optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * Helper to resolve an ItemService backed by the shared MongoDB connection.
 * @returns {Promise<ItemService>}
 */
async function getItemService() {
  const db = await connectToDatabase();
  return new ItemService(db);
}

/**
 * GET /api/secondchance/items
 * Retrieves all household items available on SecondChance.
 */
router.get('/', async (_req, res, next) => {
  try {
    const itemService = await getItemService();
    const items = await itemService.listItems();
    return res.status(200).json(items);
  } catch (error) {
    return next(error);
  }
});

/**
 * POST /api/secondchance/items
 * Creates a new item listing and supports multipart image upload via field "file".
 */
router.post('/', optionalAuth, uploadMiddleware.single('file'), async (req, res, next) => {
  try {
    const itemService = await getItemService();
    const imagePath = req.file ? `/images/${req.file.filename}` : null;
    const ownerEmail = req.user?.email || req.body.ownerEmail || 'community@secondchance.local';
    const createdItem = await itemService.createItem(req.body, imagePath, ownerEmail);
    return res.status(201).json(createdItem);
  } catch (error) {
    return next(error);
  }
});

/**
 * GET /api/secondchance/items/:id
 * Retrieves detailed information for a single item by its string id.
 */
router.get('/:id', async (req, res, next) => {
  try {
    const itemService = await getItemService();
    const item = await itemService.getItemById(req.params.id);
    return res.status(200).json(item);
  } catch (error) {
    return next(error);
  }
});

/**
 * PUT /api/secondchance/items/:id
 * Updates an item with optimistic concurrency control using optional "version".
 */
router.put('/:id', requireAuth, async (req, res, next) => {
  try {
    const itemService = await getItemService();
    const expectedVersion = req.body.version !== undefined ? Number(req.body.version) : undefined;
    const updatedItem = await itemService.updateItem(req.params.id, req.body, expectedVersion);
    return res.status(200).json(updatedItem);
  } catch (error) {
    return next(error);
  }
});

/**
 * POST /api/secondchance/items/:id/claim
 * Atomically claims an available item to prevent double-claims under concurrency.
 */
router.post('/:id/claim', requireAuth, async (req, res, next) => {
  try {
    const itemService = await getItemService();
    const claimedItem = await itemService.claimItem(req.params.id, req.user.email);
    return res.status(200).json(claimedItem);
  } catch (error) {
    return next(error);
  }
});

/**
 * POST /api/secondchance/items/:id/reviews
 * Submits a user review with sentiment analysis and duplicate-review protection.
 */
router.post('/:id/reviews', requireAuth, async (req, res, next) => {
  try {
    const itemService = await getItemService();
    const author = `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || req.user.email;
    const result = await itemService.addReview(req.params.id, {
      author,
      email: req.user.email,
      rating: req.body.rating,
      comment: req.body.comment,
    });
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
});

/**
 * DELETE /api/secondchance/items/:id
 * Removes an item listing by its string id.
 */
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const itemService = await getItemService();
    const result = await itemService.deleteItem(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
