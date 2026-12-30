const axios = require('axios');
const logger = require('../logger');

const DEFAULT_SENTIMENT_URL = 'http://localhost:3000';
const SENTIMENT_TIMEOUT_MS = 2500;

/**
 * Client for communicating with the SecondChance natural sentiment microservice.
 */
class SentimentClient {
  /**
   * @param {string} [baseUrl] - Base URL of the sentiment service.
   */
  constructor(baseUrl = process.env.SENTIMENT_URL || DEFAULT_SENTIMENT_URL) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  /**
   * Analyzes a review sentence and falls back gracefully to neutral if unavailable.
   * @param {string} sentence - Review comment text.
   * @returns {Promise<{ sentiment: string, sentimentScore: number, available: boolean }>}
   */
  async analyze(sentence) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/sentiment`,
        { sentence },
        { timeout: SENTIMENT_TIMEOUT_MS }
      );

      return {
        sentiment: response.data?.sentiment || 'neutral',
        sentimentScore: Number(response.data?.sentimentScore) || 0,
        available: true,
      };
    } catch (error) {
      logger.warn({ err: error.message }, 'Sentiment service unavailable; defaulting review sentiment to neutral');
      return {
        sentiment: 'neutral',
        sentimentScore: 0,
        available: false,
      };
    }
  }
}

module.exports = { SentimentClient };
