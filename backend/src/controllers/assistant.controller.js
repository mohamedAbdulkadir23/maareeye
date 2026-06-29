const { HttpError } = require('../middleware/errorHandler');
const { answerBudgetQuestion } = require('../services/budgetAssistant.service');

async function chat(req, res) {
  const message = String(req.body.message || '').trim();
  if (!message) throw new HttpError(400, 'Message is required');
  if (message.length > 500) throw new HttpError(400, 'Message is too long');

  const result = await answerBudgetQuestion({
    userId: req.user.id,
    message,
  });

  res.json(result);
}

module.exports = { chat };
