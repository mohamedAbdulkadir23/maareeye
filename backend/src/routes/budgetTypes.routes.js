const router = require('express').Router();
const ctrl = require('../controllers/budgetTypes.controller');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);
router.get('/', asyncHandler(ctrl.list));

module.exports = router;
