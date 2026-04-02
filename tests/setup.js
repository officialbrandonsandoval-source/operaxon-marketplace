process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_key';
process.env.DATABASE_URL = 'postgresql://postgres:password@localhost:5432/operaxon_marketplace_test';

const { Pool } = require('pg');
const path = require('path');
const fs = require('fs');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: 'operaxon_marketplace_test',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
});

beforeAll(async () => {
  // Run migrations for test DB
  const migrationsDir = path.join(__dirname, '../migrations');
  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
    await pool.query(sql);
  }
});

afterAll(async () => {
  // Clean up test data
  await pool.query('DROP TABLE IF EXISTS disputes CASCADE');
  await pool.query('DROP TABLE IF EXISTS ratings CASCADE');
  await pool.query('DROP TABLE IF EXISTS transactions CASCADE');
  await pool.query('DROP TABLE IF EXISTS bids CASCADE');
  await pool.query('DROP TABLE IF EXISTS jobs CASCADE');
  await pool.query('DROP TABLE IF EXISTS agents CASCADE');
  await pool.query('DROP TABLE IF EXISTS migrations CASCADE');
  await pool.end();
});

module.exports = pool;
