require('dotenv').config();
const pool = require('../db/pool');

async function syncSubscriptionPlans() {
  console.log('🔄 Syncing subscription_plans in PostgreSQL database with canonical plans configuration...');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS subscription_plans (
      id VARCHAR(20) PRIMARY KEY CHECK (id IN ('basic', 'standard', 'premium')),
      name VARCHAR(100) NOT NULL,
      description TEXT,
      price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
      billing_period VARCHAR(20) DEFAULT 'monthly',
      max_branches INT DEFAULT 1,
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await pool.query(`
    INSERT INTO subscription_plans (id, name, description, price, billing_period, max_branches, is_active) VALUES
    ('basic', 'Basic', 'Single branch libraries & school reading rooms', 199.00, 'monthly', 1, true),
    ('standard', 'Standard', 'Multi-branch public libraries & municipal networks', 299.00, 'monthly', 5, true),
    ('premium', 'Premium', 'University systems & large multi-branch networks', 399.00, 'monthly', 999, true)
    ON CONFLICT (id) DO UPDATE SET 
      name = EXCLUDED.name,
      description = EXCLUDED.description,
      price = EXCLUDED.price,
      max_branches = EXCLUDED.max_branches,
      updated_at = CURRENT_TIMESTAMP;
  `);

  const res = await pool.query(`SELECT id, name, price, billing_period, max_branches FROM subscription_plans ORDER BY price ASC`);
  console.log('✅ Synchronized subscription plans:', res.rows);
  await pool.end();
}

syncSubscriptionPlans().catch(err => {
  console.error('Failed syncing plans:', err);
  process.exit(1);
});
