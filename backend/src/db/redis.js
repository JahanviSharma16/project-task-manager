const Redis = require('ioredis');
const config = require('../config');

let redis = null;
let publisher = null;
let subscriber = null;

function createClient() {
  const client = new Redis({
    host: config.redis.host,
    port: config.redis.port,
    maxRetriesPerRequest: null,
    lazyConnect: true,
    retryStrategy: () => null,
  });
  client.on('error', () => {});
  return client;
}

async function connectRedis() {
  if (config.useInMemoryDb) {
    console.log('Redis skipped (in-memory dev mode)');
    return { redis: null, publisher: null, subscriber: null };
  }

  if (redis) return { redis, publisher, subscriber };

  redis = createClient();
  publisher = createClient();
  subscriber = createClient();

  try {
    await Promise.all([
      redis.connect(),
      publisher.connect(),
      subscriber.connect(),
    ]);
    console.log('Redis connected');
  } catch (err) {
    if (process.env.NODE_ENV === 'production') throw err;
    console.warn('Redis unavailable — caching and real-time pub/sub disabled');
    await Promise.all(
      [redis, publisher, subscriber].filter(Boolean).map((c) => c.quit().catch(() => {}))
    );
    redis = publisher = subscriber = null;
  }

  return { redis, publisher, subscriber };
}

async function disconnectRedis() {
  const clients = [redis, publisher, subscriber].filter(Boolean);
  await Promise.all(clients.map((c) => c.quit().catch(() => {})));
  redis = publisher = subscriber = null;
}

function getRedis() {
  return redis;
}

function getPublisher() {
  return publisher;
}

function getSubscriber() {
  return subscriber;
}

module.exports = {
  connectRedis,
  disconnectRedis,
  getRedis,
  getPublisher,
  getSubscriber,
};
