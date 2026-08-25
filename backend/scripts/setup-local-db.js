const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

async function main() {
  console.log('🚀 Connecting to local PostgreSQL with admin credentials...');
  const adminClient = new Client({
    connectionString: 'postgres://postgres:hostel@localhost:5432/postgres'
  });

  try {
    await adminClient.connect();
    console.log('✅ Connected to local PostgreSQL as postgres user.');

    // 1. Create/update lib_admin user
    const roleCheck = await adminClient.query(`SELECT 1 FROM pg_roles WHERE rolname = 'lib_admin'`);
    if (roleCheck.rows.length === 0) {
      await adminClient.query(`CREATE ROLE lib_admin WITH LOGIN PASSWORD 'lib_password' SUPERUSER CREATEDB`);
      console.log('✅ Created PostgreSQL user "lib_admin" with password "lib_password".');
    } else {
      await adminClient.query(`ALTER USER lib_admin WITH PASSWORD 'lib_password' SUPERUSER CREATEDB`);
      console.log('✅ Updated PostgreSQL user "lib_admin" password to "lib_password".');
    }

    // 2. Create ai_library_os database if missing
    const dbCheck = await adminClient.query(`SELECT 1 FROM pg_database WHERE datname = 'ai_library_os'`);
    if (dbCheck.rows.length === 0) {
      await adminClient.query(`CREATE DATABASE ai_library_os OWNER lib_admin`);
      console.log('✅ Created database "ai_library_os".');
    } else {
      console.log('ℹ️ Database "ai_library_os" already exists.');
    }
  } catch (err) {
    console.error('❌ Error initializing database/user:', err);
    process.exit(1);
  } finally {
    await adminClient.end();
  }

  // 3. Test connecting to ai_library_os as lib_admin
  console.log('🔍 Testing connection to ai_library_os as lib_admin...');
  const appClient = new Client({
    connectionString: 'postgres://lib_admin:lib_password@localhost:5432/ai_library_os'
  });

  try {
    await appClient.connect();
    const res = await appClient.query('SELECT current_database(), current_user, clock_timestamp()');
    console.log('🎉 Connection verified:', res.rows[0]);
    await appClient.end();
  } catch (err) {
    console.error('❌ Connection test failed:', err);
    process.exit(1);
  }
}

main();
