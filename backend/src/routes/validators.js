const { body, param, query } = require('express-validator');

const registerValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
];

const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password required'),
];

const projectValidation = [
  body('name').trim().isLength({ min: 1, max: 255 }).withMessage('Project name required'),
  body('description').optional().trim().isLength({ max: 2000 }),
  body('status').optional().isIn(['active', 'archived', 'completed']),
];

const taskCreateValidation = [
  body('title').trim().isLength({ min: 1, max: 500 }).withMessage('Task title required'),
  body('description').optional().trim().isLength({ max: 5000 }),
  body('status').optional().isIn(['todo', 'in_progress', 'review', 'done']),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('assignee_id').optional({ nullable: true }).isUUID(),
  body('due_date').optional({ nullable: true }).isISO8601(),
];

const taskUpdateValidation = [
  body('title').optional().trim().isLength({ min: 1, max: 500 }).withMessage('Task title cannot be empty'),
  body('description').optional({ nullable: true }).trim().isLength({ max: 5000 }),
  body('status').optional().isIn(['todo', 'in_progress', 'review', 'done']),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('assignee_id').optional({ nullable: true }).isUUID(),
  body('due_date').optional({ nullable: true }).isISO8601(),
];

const uuidParam = [param('id').isUUID().withMessage('Invalid ID')];
const projectIdParam = [param('projectId').isUUID().withMessage('Invalid project ID')];

const searchValidation = [
  query('q').trim().isLength({ min: 2 }).withMessage('Search query must be at least 2 characters'),
  query('project_id').optional().isUUID(),
  query('status').optional().isIn(['todo', 'in_progress', 'review', 'done']),
  query('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  query('limit').optional().isInt({ min: 1, max: 50 }),
];

module.exports = {
  registerValidation,
  loginValidation,
  projectValidation,
  taskCreateValidation,
  taskUpdateValidation,
  uuidParam,
  projectIdParam,
  searchValidation,
};
