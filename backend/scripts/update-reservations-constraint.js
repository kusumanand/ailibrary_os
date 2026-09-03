require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');

async function updateConstraint() {
  await pool.query('ALTER TABLE reservations DROP CONSTRAINT IF EXISTS reservations_status_check');
  await pool.query("ALTER TABLE reservations ADD CONSTRAINT reservations_status_check CHECK (status IN ('pending', 'approved', 'ready', 'fulfilled', 'cancelled', 'expired'))");
  console.log('✅ reservations_status_check expanded successfully!');
  await pool.end();
}

updateConstraint().catch(console.error);
