const router = require('express').Router();
const { body } = require('express-validator');

const ctrl = require('../controllers/auth.controller');
const asyncHandler = require('../utils/asyncHandler');
const { validate } = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');

router.post(
  '/register/request',
  [
    body('fullName').isString().trim().isLength({ min: 2, max: 120 }),
    body('email').isEmail().normalizeEmail(),
    body('password').isString().isLength({ min: 8, max: 100 }),
    body('currency').optional().isString().isLength({ max: 8 }),
  ],
  validate,
  asyncHandler(ctrl.registerRequest),
);

router.post(
  '/register/verify',
  [
    body('email').isEmail().normalizeEmail(),
    body('code').isString().trim().isLength({ min: 6, max: 6 }),
  ],
  validate,
  asyncHandler(ctrl.registerVerify),
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isString().isLength({ min: 1, max: 100 }),
  ],
  validate,
  asyncHandler(ctrl.login),
);

router.post(
  '/forgot-password/request',
  [
    body('email').isEmail().normalizeEmail(),
  ],
  validate,
  asyncHandler(ctrl.forgotPasswordRequest),
);

router.post(
  '/forgot-password/validate',
  [
    body('email').isEmail().normalizeEmail(),
    body('code').isString().trim().isLength({ min: 6, max: 6 }),
  ],
  validate,
  asyncHandler(ctrl.forgotPasswordValidate),
);

router.post(
  '/forgot-password/verify',
  [
    body('email').isEmail().normalizeEmail(),
    body('code').isString().trim().isLength({ min: 6, max: 6 }),
    body('newPassword').isString().isLength({ min: 8, max: 100 }),
  ],
  validate,
  asyncHandler(ctrl.forgotPasswordVerify),
);

router.get('/google', asyncHandler(ctrl.googleStart));
router.get('/google/callback', asyncHandler(ctrl.googleCallback));

router.get('/me', requireAuth, asyncHandler(ctrl.me));

module.exports = router;
