const router = require('express').Router();
const { body, param } = require('express-validator');

const ctrl = require('../controllers/budgets.controller');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.use(requireAuth);

const bodyRules = [
  body('budgetTypeId').isInt({ min: 1 }),
  body('name').isString().trim().isLength({ min: 1, max: 120 }),
  body('amount').isFloat({ gt: 0 }),
  body('startDate').isISO8601().withMessage('startDate must be YYYY-MM-DD'),
  body('endDate').isISO8601().withMessage('endDate must be YYYY-MM-DD'),
  body('notes').optional({ nullable: true }).isString().isLength({ max: 400 }),
];

router.get('/', asyncHandler(ctrl.list));
router.get('/:id', [param('id').isInt()], validate, asyncHandler(ctrl.getById));
router.get('/:id/usage', [param('id').isInt()], validate, asyncHandler(ctrl.getUsage));
router.post('/', bodyRules, validate, asyncHandler(ctrl.create));
router.put('/:id', [param('id').isInt(), ...bodyRules], validate, asyncHandler(ctrl.update));
router.delete('/:id', [param('id').isInt()], validate, asyncHandler(ctrl.remove));

module.exports = router;
