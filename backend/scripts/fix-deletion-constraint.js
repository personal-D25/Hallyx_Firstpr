const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT || '5432', 10),
  database: process.env.DB_NAME     || 'workflow_db',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

async function fix() {
  console.log('🔄 Connecting to database and applying deletion fix...');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    console.log('1. Removing old strict constraint...');
    await client.query('ALTER TABLE executions DROP CONSTRAINT IF EXISTS executions_workflow_id_fkey');
    
    console.log('2. Adding new "Cascade" constraint...');
    await client.query(`
      ALTER TABLE executions 
      ADD CONSTRAINT executions_workflow_id_fkey 
      FOREIGN KEY (workflow_id) REFERENCES workflows(id) ON DELETE CASCADE
    `);
    
    await client.query('COMMIT');
    console.log('✅ Success! You can now delete any workflow.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Error applying fix:', err.message);
  } finally {
    client.release();
    pool.end();
  }
}

fix();
