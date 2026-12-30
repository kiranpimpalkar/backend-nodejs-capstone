const pino = require('pino');

const LOG_LEVEL = process.env.LOG_LEVEL || (process.env.NODE_ENV === 'test' ? 'silent' : 'info');

const logger = pino({
  level: LOG_LEVEL,
  base: { service: 'secondchance-sentiment' },
});

module.exports = logger;
