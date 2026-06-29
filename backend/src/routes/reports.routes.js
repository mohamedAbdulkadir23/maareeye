const router = require('express').Router();
const ctrl = require('../controllers/reports.controller');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

router.get('/summary',          asyncHandler(ctrl.summary));
router.get('/by-category',      asyncHandler(ctrl.byCategory));
router.get('/by-budget-type',   asyncHandler(ctrl.byBudgetType));
router.get('/daily',            asyncHandler(ctrl.daily));
router.get('/weekly',           asyncHandler(ctrl.weekly));
router.get('/monthly',          asyncHandler(ctrl.monthly));
router.get('/budget-vs-actual', asyncHandler(ctrl.budgetVsActual));
router.get('/exceeded',         asyncHandler(ctrl.exceeded));

module.exports = router;
