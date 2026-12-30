const crypto = require('crypto');
const { AppError } = require('../middleware/errorMiddleware');
const { COLLECTIONS } = require('../models/db');
const { SentimentClient } = require('./sentimentClient');

const ALLOWED_CONDITIONS = new Set(['New', 'Like New', 'Good', 'Older']);

/**
 * Encapsulates CRUD, file-backed creation, atomic claiming, and review operations
 * for the secondChanceItems collection.
 */
class ItemService {
  /**
   * @param {import('mongodb').Db} db - Connected MongoDB database instance.
   * @param {SentimentClient} [sentimentClient] - Optional injected sentiment client.
   */
  constructor(db, sentimentClient = new SentimentClient()) {
    this.collection = db.collection(COLLECTIONS.ITEMS);
    this.sentimentClient = sentimentClient;
  }

  /**
   * Lists all second-chance items ordered by newest first.
   * @returns {Promise<Array<object>>}
   */
  async listItems() {
    return this.collection.find({}, { projection: { _id: 0 } }).sort({ date_added: -1 }).toArray();
  }

  /**
   * Retrieves a single item by its string id.
   * @param {string} itemId - Item identifier.
   * @returns {Promise<object>}
   */
  async getItemById(itemId) {
    const item = await this.collection.findOne({ id: itemId }, { projection: { _id: 0 } });
    if (!item) {
      throw new AppError(`Item with id "${itemId}" was not found.`, 404, 'ITEM_NOT_FOUND');
    }
    return item;
  }

  /**
   * Creates a new household item listing with concurrency metadata initialized.
   * @param {object} payload - Validated item attributes.
   * @param {string|null} imagePath - Relative static image path if uploaded.
   * @param {string} ownerEmail - Authenticated owner email or anonymous marker.
   * @returns {Promise<object>}
   */
  async createItem(payload, imagePath, ownerEmail = 'community@secondchance.local') {
    const ageYears = Number(payload.age_years ?? payload.ageYears ?? 0);
    if (!Number.isFinite(ageYears) || ageYears < 0) {
      throw new AppError('age_years must be a non-negative number.', 400, 'INVALID_AGE');
    }

    const nowUnix = Math.floor(Date.now() / 1000);
    const condition = ALLOWED_CONDITIONS.has(payload.condition) ? payload.condition : 'Good';

    const newItem = {
      id: payload.id ? String(payload.id).trim() : crypto.randomUUID().slice(0, 8),
      name: String(payload.name || '').trim(),
      category: String(payload.category || '').trim(),
      condition,
      age_days: Math.round(ageYears * 365),
      age_years: Number(ageYears.toFixed(1)),
      description: String(payload.description || '').trim(),
      image: imagePath || payload.image || '/images/default-item.svg',
      ownerEmail,
      status: 'available',
      claimedBy: null,
      comments: [],
      reviews: [],
      version: 1,
      date_added: nowUnix,
    };

    if (!newItem.name || !newItem.category || !newItem.description) {
      throw new AppError('name, category, and description are required.', 400, 'VALIDATION_ERROR');
    }

    try {
      await this.collection.insertOne({ ...newItem });
    } catch (error) {
      if (error.code === 11000) {
        throw new AppError(`An item with id "${newItem.id}" already exists.`, 409, 'DUPLICATE_ITEM');
      }
      throw error;
    }

    return newItem;
  }

  /**
   * Updates mutable item fields using optimistic concurrency control when version is supplied.
   * @param {string} itemId - Item identifier.
   * @param {object} updates - Fields to update.
   * @param {number|undefined} expectedVersion - Client-held document version.
   * @returns {Promise<object>}
   */
  async updateItem(itemId, updates, expectedVersion) {
    const allowedFields = {};
    if (typeof updates.name === 'string' && updates.name.trim()) {
      allowedFields.name = updates.name.trim();
    }
    if (typeof updates.category === 'string' && updates.category.trim()) {
      allowedFields.category = updates.category.trim();
    }
    if (typeof updates.condition === 'string' && ALLOWED_CONDITIONS.has(updates.condition)) {
      allowedFields.condition = updates.condition;
    }
    if (typeof updates.description === 'string' && updates.description.trim()) {
      allowedFields.description = updates.description.trim();
    }
    if (updates.age_years !== undefined) {
      const ageYears = Number(updates.age_years);
      if (!Number.isFinite(ageYears) || ageYears < 0) {
        throw new AppError('age_years must be a non-negative number.', 400, 'INVALID_AGE');
      }
      allowedFields.age_years = Number(ageYears.toFixed(1));
      allowedFields.age_days = Math.round(ageYears * 365);
    }

    if (Object.keys(allowedFields).length === 0) {
      throw new AppError('Provide at least one valid field to update.', 400, 'EMPTY_UPDATE');
    }

    const filter = { id: itemId };
    if (expectedVersion !== undefined) {
      filter.version = Number(expectedVersion);
    }

    const updatedItem = await this.collection.findOneAndUpdate(
      filter,
      {
        $set: allowedFields,
        $inc: { version: 1 },
      },
      { returnDocument: 'after', projection: { _id: 0 } }
    );

    if (!updatedItem) {
      const existing = await this.collection.findOne({ id: itemId });
      if (!existing) {
        throw new AppError(`Item with id "${itemId}" was not found.`, 404, 'ITEM_NOT_FOUND');
      }
      throw new AppError(
        'Item was modified by another request. Please refresh and retry.',
        409,
        'VERSION_CONFLICT'
      );
    }

    return updatedItem;
  }

  /**
   * Atomically claims an available item so concurrent requests cannot double-claim it.
   * @param {string} itemId - Item identifier.
   * @param {string} claimantEmail - Authenticated claimant email.
   * @returns {Promise<object>}
   */
  async claimItem(itemId, claimantEmail) {
    const claimedItem = await this.collection.findOneAndUpdate(
      { id: itemId, status: { $ne: 'claimed' } },
      {
        $set: {
          status: 'claimed',
          claimedBy: claimantEmail,
          claimedAt: new Date().toISOString(),
        },
        $inc: { version: 1 },
      },
      { returnDocument: 'after', projection: { _id: 0 } }
    );

    if (!claimedItem) {
      const existing = await this.collection.findOne({ id: itemId });
      if (!existing) {
        throw new AppError(`Item with id "${itemId}" was not found.`, 404, 'ITEM_NOT_FOUND');
      }
      throw new AppError('This item has already been claimed.', 409, 'ALREADY_CLAIMED');
    }

    return claimedItem;
  }

  /**
   * Appends a sentiment-analyzed review atomically and prevents duplicate reviews by the same user.
   * @param {string} itemId - Item identifier.
   * @param {{ author: string, email: string, rating: number, comment: string }} reviewInput
   * @returns {Promise<{ item: object, review: object }>}
   */
  async addReview(itemId, reviewInput) {
    const rating = Number(reviewInput.rating);
    const comment = String(reviewInput.comment || '').trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new AppError('Rating must be an integer between 1 and 5.', 400, 'INVALID_RATING');
    }
    if (!comment) {
      throw new AppError('Review comment cannot be empty.', 400, 'INVALID_COMMENT');
    }

    const sentimentResult = await this.sentimentClient.analyze(comment);
    const review = {
      reviewId: crypto.randomUUID(),
      author: reviewInput.author,
      email: reviewInput.email,
      rating,
      comment,
      sentiment: sentimentResult.sentiment,
      sentimentScore: sentimentResult.sentimentScore,
      createdAt: new Date().toISOString(),
    };

    const updatedItem = await this.collection.findOneAndUpdate(
      { id: itemId, 'reviews.email': { $ne: reviewInput.email } },
      {
        $push: {
          reviews: review,
          comments: {
            author: review.author,
            comment: review.comment,
            sentiment: review.sentiment,
            createdAt: review.createdAt,
          },
        },
        $inc: { version: 1 },
      },
      { returnDocument: 'after', projection: { _id: 0 } }
    );

    if (!updatedItem) {
      const existing = await this.collection.findOne({ id: itemId });
      if (!existing) {
        throw new AppError(`Item with id "${itemId}" was not found.`, 404, 'ITEM_NOT_FOUND');
      }
      throw new AppError('You have already submitted a review for this item.', 409, 'DUPLICATE_REVIEW');
    }

    return { item: updatedItem, review };
  }

  /**
   * Deletes an item by id and verifies deletion succeeded.
   * @param {string} itemId - Item identifier.
   * @returns {Promise<{ deleted: string, id: string }>}
   */
  async deleteItem(itemId) {
    const result = await this.collection.deleteOne({ id: itemId });
    if (result.deletedCount === 0) {
      throw new AppError(`Item with id "${itemId}" was not found.`, 404, 'ITEM_NOT_FOUND');
    }
    return { deleted: 'success', id: itemId };
  }
}

module.exports = { ItemService, ALLOWED_CONDITIONS };
