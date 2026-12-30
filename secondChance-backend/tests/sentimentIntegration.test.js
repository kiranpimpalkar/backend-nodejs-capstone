const axios = require('axios');
const { SentimentClient } = require('../services/sentimentClient');

jest.mock('axios');

describe('SentimentClient', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test('returns sentiment payload when microservice responds successfully', async () => {
    axios.post.mockResolvedValueOnce({
      data: { sentiment: 'positive', sentimentScore: 0.625 },
    });

    const client = new SentimentClient('http://sentiment:3000/');
    const result = await client.analyze('Awesome lamp!');

    expect(axios.post).toHaveBeenCalledWith(
      'http://sentiment:3000/sentiment',
      { sentence: 'Awesome lamp!' },
      expect.objectContaining({ timeout: 2500 })
    );
    expect(result).toEqual({
      sentiment: 'positive',
      sentimentScore: 0.625,
      available: true,
    });
  });

  test('falls back gracefully to neutral when microservice is unreachable', async () => {
    axios.post.mockRejectedValueOnce(new Error('ECONNREFUSED'));

    const client = new SentimentClient('http://sentiment:3000');
    const result = await client.analyze('Some comment');

    expect(result).toEqual({
      sentiment: 'neutral',
      sentimentScore: 0,
      available: false,
    });
  });
});
