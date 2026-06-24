require('dotenv').config();
const pool = require('./pool');
const { hashPassword } = require('../utils/auth');

const DEMO_USER = {
  email: 'demo@taskflow.com',
  password: 'password123',
  name: 'Demo User',
};

async function seed() {
  const client = await pool.connect();
  try {
    const existing = await client.query('SELECT id FROM users WHERE email = $1', [DEMO_USER.email]);
    if (existing.rows.length > 0) {
      console.log('Demo user already exists — no changes made');
      console.log(`  Email:    ${DEMO_USER.email}`);
      console.log(`  Password: ${DEMO_USER.password}`);
      return;
    }

    const passwordHash = await hashPassword(DEMO_USER.password);
    const userResult = await client.query(
      `INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING id`,
      [DEMO_USER.email, passwordHash, DEMO_USER.name]
    );
    const userId = userResult.rows[0].id;

    const projectResult = await client.query(
      `INSERT INTO projects (name, description, owner_id)
       VALUES ($1, $2, $3) RETURNING id`,
      ['Website Redesign', 'Demo project with sample tasks', userId]
    );
    const projectId = projectResult.rows[0].id;

    await client.query(
      `INSERT INTO project_members (project_id, user_id, role) VALUES ($1, $2, 'owner')`,
      [projectId, userId]
    );

    const tasks = [
      { title: 'Design homepage mockup', description: 'Create wireframes and high-fidelity mockups', status: 'done', priority: 'high' },
      { title: 'Implement user authentication', description: 'JWT login and registration flow', status: 'in_progress', priority: 'high' },
      { title: 'Set up CI/CD pipeline', description: 'GitHub Actions for automated testing', status: 'todo', priority: 'medium' },
      { title: 'Write API documentation', description: 'Document all REST endpoints', status: 'review', priority: 'low' },
    ];

    for (const task of tasks) {
      await client.query(
        `INSERT INTO tasks (project_id, title, description, status, priority, created_by)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [projectId, task.title, task.description, task.status, task.priority, userId]
      );
    }

    console.log('Seed completed successfully!\n');
    console.log('Login credentials:');
    console.log(`  Email:    ${DEMO_USER.email}`);
    console.log(`  Password: ${DEMO_USER.password}`);
    console.log('\nSample project "Website Redesign" with 4 tasks created.');
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  seed();
}

module.exports = { seed, DEMO_USER };
