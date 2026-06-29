const router = require('express').Router();
const ctrl = require('../controllers/assistant.controller');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

router.post('/chat', asyncHandler(ctrl.chat));

module.exports = router;
