require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');

const bcrypt = require('bcryptjs');

async function inspect() {
  const res = await pool.query("SELECT pg_get_constraintdef(c.oid) AS def FROM pg_constraint c WHERE conname = 'users_card_status_check'");
  console.log('users_card_status_check:', res.rows[0]?.def);
  await pool.end();
}

inspect().catch(console.error);
