const express = require('express');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { asyncHandler } = require('../utils/errors');
const projectController = require('../controllers/projectController');
const { projectValidation, uuidParam } = require('./validators');
const { body } = require('express-validator');

const router = express.Router();

router.use(authenticate);

router.get('/', asyncHandler(projectController.getProjects));
router.post('/', projectValidation, validate, asyncHandler(projectController.createProject));
router.get('/:id', uuidParam, validate, asyncHandler(projectController.getProject));
router.put('/:id', uuidParam, projectValidation, validate, asyncHandler(projectController.updateProject));
router.delete('/:id', uuidParam, validate, asyncHandler(projectController.deleteProject));
router.get('/:id/members', uuidParam, validate, asyncHandler(projectController.getMembers));
router.post(
  '/:id/members',
  uuidParam,
  body('email').isEmail().withMessage('Valid email required'),
  validate,
  asyncHandler(projectController.addMember)
);

module.exports = router;
