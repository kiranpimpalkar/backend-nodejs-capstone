const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { AppError } = require('../middleware/errorMiddleware');
const { getJwtSecret } = require('../middleware/authMiddleware');
const { COLLECTIONS } = require('../models/db');

const BCRYPT_SALT_ROUNDS = 10;
const TOKEN_EXPIRY = '24h';

/**
 * Formats a database user document into a safe public response object.
 * @param {object} userDoc - MongoDB user record.
 * @returns {object}
 */
function toSafeUser(userDoc) {
  return {
    id: userDoc._id.toString(),
    email: userDoc.email,
    userEmail: userDoc.email,
    firstName: userDoc.firstName,
    lastName: userDoc.lastName,
    userName: userDoc.firstName,
  };
}

/**
 * Manages user registration, authentication, JWT issuance, and profile updates.
 */
class AuthService {
  /**
   * @param {import('mongodb').Db} db - Connected MongoDB database instance.
   */
  constructor(db) {
    this.collection = db.collection(COLLECTIONS.USERS);
  }

  /**
   * Signs a JWT token containing minimal safe user claims.
   * @param {object} safeUser - Sanitized user object.
   * @returns {string}
   */
  signToken(safeUser) {
    return jwt.sign({ user: safeUser }, getJwtSecret(), { expiresIn: TOKEN_EXPIRY });
  }

  /**
   * Registers a new user with bcrypt-hashed password.
   * @param {{ email: string, password: string, firstName: string, lastName: string }} input
   * @returns {Promise<{ authtoken: string, userName: string, email: string, firstName: string, lastName: string }>}
   */
  async register({ email, password, firstName, lastName }) {
    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await this.collection.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
    }

    const salt = await bcrypt.genSalt(BCRYPT_SALT_ROUNDS);
    const passwordHash = await bcrypt.hash(password, salt);
    const now = new Date();

    const insertResult = await this.collection.insertOne({
      email: normalizedEmail,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      password: passwordHash,
      createdAt: now,
      updatedAt: now,
    });

    const safeUser = toSafeUser({
      _id: insertResult.insertedId,
      email: normalizedEmail,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
    });

    const authtoken = this.signToken(safeUser);
    return { authtoken, ...safeUser };
  }

  /**
   * Authenticates an existing user by email and password.
   * @param {{ email: string, password: string }} credentials
   * @returns {Promise<{ authtoken: string, userName: string, email: string, firstName: string, lastName: string }>}
   */
  async login({ email, password }) {
    const normalizedEmail = email.trim().toLowerCase();
    const userDoc = await this.collection.findOne({ email: normalizedEmail });
    if (!userDoc) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const isMatch = await bcrypt.compare(password, userDoc.password);
    if (!isMatch) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const safeUser = toSafeUser(userDoc);
    const authtoken = this.signToken(safeUser);
    return { authtoken, ...safeUser };
  }

  /**
   * Updates mutable profile fields for the authenticated user.
   * @param {string} authenticatedEmail - Email extracted from verified JWT.
   * @param {{ email?: string, firstName?: string, lastName?: string, password?: string }} payload
   * @returns {Promise<{ authtoken: string, userName: string, email: string, firstName: string, lastName: string }>}
   */
  async updateProfile(authenticatedEmail, payload) {
    const targetEmail = (payload.email || authenticatedEmail).trim().toLowerCase();
    if (targetEmail !== authenticatedEmail.trim().toLowerCase()) {
      throw new AppError('You can only update your own profile.', 403, 'FORBIDDEN');
    }

    const updates = { updatedAt: new Date() };
    if (typeof payload.firstName === 'string' && payload.firstName.trim()) {
      updates.firstName = payload.firstName.trim();
    }
    if (typeof payload.lastName === 'string' && payload.lastName.trim()) {
      updates.lastName = payload.lastName.trim();
    }
    if (typeof payload.password === 'string' && payload.password.length >= 8) {
      const salt = await bcrypt.genSalt(BCRYPT_SALT_ROUNDS);
      updates.password = await bcrypt.hash(payload.password, salt);
    }

    const updatedUser = await this.collection.findOneAndUpdate(
      { email: targetEmail },
      { $set: updates },
      { returnDocument: 'after' }
    );

    if (!updatedUser) {
      throw new AppError('User account not found.', 404, 'USER_NOT_FOUND');
    }

    const safeUser = toSafeUser(updatedUser);
    const authtoken = this.signToken(safeUser);
    return { authtoken, ...safeUser };
  }

  /**
   * Retrieves the current user profile by email.
   * @param {string} email - Verified JWT user email.
   * @returns {Promise<object>}
   */
  async getCurrentUser(email) {
    const userDoc = await this.collection.findOne({ email: email.trim().toLowerCase() });
    if (!userDoc) {
      throw new AppError('User account not found.', 404, 'USER_NOT_FOUND');
    }
    return toSafeUser(userDoc);
  }
}

module.exports = { AuthService, toSafeUser };
