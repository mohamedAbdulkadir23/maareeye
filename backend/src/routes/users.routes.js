const router = require('express').Router();
const { body } = require('express-validator');

const ctrl = require('../controllers/users.controller');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.use(requireAuth);

router.put(
  '/me',
  [
    body('fullName').isString().trim().isLength({ min: 2, max: 120 }),
    body('currency').optional().isString().isLength({ max: 8 }),
  ],
  validate,
  asyncHandler(ctrl.updateProfile),
);

router.put(
  '/me/password',
  [
    body('currentPassword').isString().isLength({ min: 1, max: 100 }),
    body('newPassword').isString().isLength({ min: 8, max: 100 }),
  ],
  validate,
  asyncHandler(ctrl.changePassword),
);

module.exports = router;
