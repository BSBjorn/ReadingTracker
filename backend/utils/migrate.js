const fs = require('fs');
const path = require('path');
const { pool } = require('../config/database');

const MIGRATIONS_DIR = path.join(__dirname, '../migrations');

/**
 * Runs every *.sql file in backend/migrations/ sorted by filename,
 * each inside its own transaction. Every file must be idempotent —
 * all files run on every boot. Throws on failure (server.js exits).
 */
async function runMigrations() {
  console.log('🔄 Running database migrations...');

  if (!fs.existsSync(MIGRATIONS_DIR)) {
    console.warn('⚠️  Migrations directory not found:', MIGRATIONS_DIR);
    return;
  }

  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const client = await pool.connect();
  try {
    for (const file of files) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      console.log(`  → ${file}`);
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw new Error(`Migration ${file} failed: ${error.message}`);
      }
    }
  } finally {
    client.release();
  }

  console.log('✅ Database migrations completed successfully');
}

module.exports = { runMigrations };
