require('dotenv').config({ path: __dirname + '/../.env' });
const fs = require('fs');
const path = require('path');
const pool = require('../db/pool');

async function run() {
  try {
    const sql = fs.readFileSync(path.join(__dirname, 'expand-guest-constraints.sql'), 'utf8');
    await pool.query(sql);
    console.log('✅ Guest check constraints expanded successfully!');
  } catch (err) {
    console.error('Constraints expansion error:', err);
  } finally {
    await pool.end();
  }
}

run();
