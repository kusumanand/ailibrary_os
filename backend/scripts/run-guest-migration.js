require('dotenv').config({ path: __dirname + '/../.env' });
const fs = require('fs');
const path = require('path');
const pool = require('../db/pool');

async function run() {
  try {
    const sql = fs.readFileSync(path.join(__dirname, 'migrate-guest-module.sql'), 'utf8');
    await pool.query(sql);
    console.log('✅ Guest Management migration executed successfully!');
  } catch (err) {
    console.error('Migration error:', err);
  } finally {
    await pool.end();
  }
}

run();
