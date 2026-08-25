require('dotenv').config({ path: __dirname + '/../.env' });
const pool = require('../db/pool');

async function resetTiers() {
  await pool.query("UPDATE tenants SET subscription_tier = 'basic' WHERE subdomain = 'demo-basic'");
  await pool.query("UPDATE tenants SET subscription_tier = 'standard' WHERE subdomain = 'demo-standard'");
  await pool.query("UPDATE tenants SET subscription_tier = 'premium' WHERE subdomain = 'demo-premium'");
  console.log('✅ Demo tenant subscription tiers reset: Basic -> basic, Standard -> standard, Premium -> premium');
}

resetTiers().finally(() => pool.end());
