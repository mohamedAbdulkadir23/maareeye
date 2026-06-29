const router = require('express').Router();
const { body, param, query } = require('express-validator');

const ctrl = require('../controllers/expenses.controller');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.use(requireAuth);

const bodyRules = [
  body('budgetId').isInt({ min: 1 }),
  body('categoryId').isInt({ min: 1 }),
  body('expenseDate').isISO8601().withMessage('expenseDate must be YYYY-MM-DD'),
  body('amount').isFloat({ gt: 0 }).withMessage('amount must be greater than 0'),
  body('description').optional({ nullable: true }).isString().isLength({ max: 400 }),
];

router.get(
  '/',
  [
    query('budgetId').optional().isInt(),
    query('categoryId').optional().isInt(),
    query('budgetTypeId').optional().isInt(),
    query('dateFrom').optional().isISO8601(),
    query('dateTo').optional().isISO8601(),
  ],
  validate,
  asyncHandler(ctrl.list),
);

router.post('/', bodyRules, validate, asyncHandler(ctrl.create));
router.put('/:id', [param('id').isInt(), ...bodyRules], validate, asyncHandler(ctrl.update));
router.delete('/:id', [param('id').isInt()], validate, asyncHandler(ctrl.remove));

module.exports = router;
