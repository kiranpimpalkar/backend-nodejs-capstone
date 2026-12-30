const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { app, SentimentAnalyzerService } = require('../index');

describe('SentimentAnalyzerService', () => {
  const analyzer = new SentimentAnalyzerService();

  test('classifies clearly positive text as positive', () => {
    const result = analyzer.analyze('This lamp is amazing, clean, and works wonderfully!');
    assert.equal(result.sentiment, 'positive');
    assert.ok(result.sentimentScore > 0);
    assert.ok(result.tokenCount > 0);
  });

  test('classifies clearly negative text as negative', () => {
    const result = analyzer.analyze('Broken, terrible, awful condition and completely useless.');
    assert.equal(result.sentiment, 'negative');
    assert.ok(result.sentimentScore < 0);
  });

  test('classifies punctuation-only text as neutral with zero tokens', () => {
    const result = analyzer.analyze('!!! ??? ---');
    assert.deepEqual(result, { sentimentScore: 0, sentiment: 'neutral', tokenCount: 0 });
  });
});

describe('Sentiment HTTP API', () => {
  test('GET /health returns ok status', async () => {
    const response = await request(app).get('/health');
    assert.equal(response.status, 200);
    assert.equal(response.body.status, 'ok');
  });

  test('POST /sentiment analyzes valid sentence', async () => {
    const response = await request(app)
      .post('/sentiment')
      .send({ sentence: 'Great quality chair, very happy with this giveaway!' });

    assert.equal(response.status, 200);
    assert.equal(response.body.sentiment, 'positive');
    assert.equal(typeof response.body.sentimentScore, 'number');
  });

  test('POST /sentiment rejects missing or empty sentence', async () => {
    const emptyResponse = await request(app).post('/sentiment').send({ sentence: '   ' });
    assert.equal(emptyResponse.status, 400);

    const missingResponse = await request(app).post('/sentiment').send({});
    assert.equal(missingResponse.status, 400);
  });

  test('POST /sentiment rejects overly long input', async () => {
    const response = await request(app)
      .post('/sentiment')
      .send({ sentence: 'a'.repeat(2001) });
    assert.equal(response.status, 400);
  });
});
