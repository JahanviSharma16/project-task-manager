const express = require('express');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { asyncHandler } = require('../utils/errors');
const authController = require('../controllers/authController');
const { registerValidation, loginValidation } = require('./validators');

const router = express.Router();

router.post('/register', registerValidation, validate, asyncHandler(authController.register));
router.post('/login', loginValidation, validate, asyncHandler(authController.login));
router.get('/me', authenticate, asyncHandler(authController.getProfile));

module.exports = router;
