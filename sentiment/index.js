const natural = require('natural');
const express = require('express');
const cors = require('cors');
const pinoHttp = require('pino-http');
const logger = require('./logger');

const DEFAULT_PORT = 3000;
const POSITIVE_THRESHOLD = 0.05;
const NEGATIVE_THRESHOLD = -0.05;
const MAX_SENTENCE_LENGTH = 2000;

/**
 * Classifies text sentiment using AFINN lexicon and Porter stemming from natural.
 */
class SentimentAnalyzerService {
  constructor() {
    this.tokenizer = new natural.WordTokenizer();
    this.analyzer = new natural.SentimentAnalyzer('English', natural.PorterStemmer, 'afinn');
  }

  /**
   * Computes a numeric sentiment score and label for a sentence.
   * @param {string} sentence - Input text to evaluate.
   * @returns {{ sentimentScore: number, sentiment: string, tokenCount: number }}
   */
  analyze(sentence) {
    const tokens = this.tokenizer.tokenize(sentence);
    if (!tokens.length) {
      return { sentimentScore: 0, sentiment: 'neutral', tokenCount: 0 };
    }

    const rawScore = this.analyzer.getSentiment(tokens);
    const sentimentScore = Number.isFinite(rawScore) ? Number(rawScore.toFixed(4)) : 0;

    let sentiment = 'neutral';
    if (sentimentScore > POSITIVE_THRESHOLD) {
      sentiment = 'positive';
    } else if (sentimentScore < NEGATIVE_THRESHOLD) {
      sentiment = 'negative';
    }

    return { sentimentScore, sentiment, tokenCount: tokens.length };
  }
}

const sentimentService = new SentimentAnalyzerService();

/**
 * Builds and configures the sentiment microservice Express application.
 * @returns {import('express').Express}
 */
function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '64kb' }));
  app.use(pinoHttp({ logger }));

  app.get('/', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'secondchance-sentiment',
      endpoints: ['GET /health', 'POST /sentiment'],
    });
  });

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'secondchance-sentiment' });
  });

  app.post('/sentiment', (req, res) => {
    const sentence = req.body?.sentence;
    if (typeof sentence !== 'string' || !sentence.trim()) {
      return res.status(400).json({
        error: 'A non-empty string field "sentence" is required.',
      });
    }

    if (sentence.length > MAX_SENTENCE_LENGTH) {
      return res.status(400).json({
        error: `Sentence must not exceed ${MAX_SENTENCE_LENGTH} characters.`,
      });
    }

    try {
      const result = sentimentService.analyze(sentence.trim());
      logger.info({ sentiment: result.sentiment, score: result.sentimentScore }, 'Analyzed review sentiment');
      return res.status(200).json(result);
    } catch (error) {
      logger.error({ err: error }, 'Sentiment analysis failed');
      return res.status(500).json({ error: 'Unable to analyze sentiment.' });
    }
  });

  return app;
}

const app = createApp();

if (require.main === module) {
  const port = Number(process.env.PORT) || DEFAULT_PORT;
  app.listen(port, () => {
    logger.info({ port }, 'SecondChance sentiment service listening');
  });
}

module.exports = app;
module.exports.app = app;
module.exports.SentimentAnalyzerService = SentimentAnalyzerService;
