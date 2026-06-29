const router = require('express').Router();
const { body, param } = require('express-validator');

const ctrl = require('../controllers/categories.controller');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.use(requireAuth);

const bodyRules = [
  body('name').isString().trim().isLength({ min: 1, max: 80 }),
  body('icon').optional().isString().isLength({ max: 40 }),
  body('color').optional().isString().isLength({ max: 16 }),
];

router.get('/', asyncHandler(ctrl.list));
router.post('/', bodyRules, validate, asyncHandler(ctrl.create));
router.put('/:id', [param('id').isInt(), ...bodyRules], validate, asyncHandler(ctrl.update));
router.delete('/:id', [param('id').isInt()], validate, asyncHandler(ctrl.remove));

module.exports = router;
