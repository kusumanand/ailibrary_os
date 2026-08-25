const { Pool } = require('pg');

if (!process.env.DATABASE_URL) {
  console.error('❌ DATABASE_URL is not set. Did you create backend/.env from .env.example?');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on('error', (err) => {
  // Catches errors on idle clients so a bad connection doesn't crash the whole process
  console.error('Unexpected error on idle Postgres client', err);
});

module.exports = pool;