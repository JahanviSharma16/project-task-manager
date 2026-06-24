const { Pool } = require('pg');
const config = require('../config');
const { createInMemoryPool } = require('./inMemory');

let pool;

if (config.useInMemoryDb) {
  pool = createInMemoryPool();
  console.log('Using in-memory database (no PostgreSQL install required)');
} else {
  pool = new Pool({
    host: config.postgres.host,
    port: config.postgres.port,
    database: config.postgres.database,
    user: config.postgres.user,
    password: config.postgres.password,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });

  pool.on('error', (err) => {
    console.error('Unexpected PostgreSQL pool error:', err);
  });
}

module.exports = pool;
