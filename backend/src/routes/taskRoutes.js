const express = require('express');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { asyncHandler } = require('../utils/errors');
const taskController = require('../controllers/taskController');
const { taskCreateValidation, taskUpdateValidation, uuidParam, projectIdParam, searchValidation } = require('./validators');

const router = express.Router();

router.use(authenticate);

router.get('/search', searchValidation, validate, asyncHandler(taskController.searchTasks));
router.get('/:id', uuidParam, validate, asyncHandler(taskController.getTask));
router.put('/:id', uuidParam, taskUpdateValidation, validate, asyncHandler(taskController.updateTask));
router.delete('/:id', uuidParam, validate, asyncHandler(taskController.deleteTask));
router.post('/:id/summary', uuidParam, validate, asyncHandler(taskController.generateSummary));

const projectTaskRouter = express.Router({ mergeParams: true });
projectTaskRouter.get('/', projectIdParam, validate, asyncHandler(taskController.getTasks));
projectTaskRouter.post('/', projectIdParam, taskCreateValidation, validate, asyncHandler(taskController.createTask));

module.exports = { router, projectTaskRouter };
