const debug = require('debug')('maareeye:llm');

// Ensure `fetch` is available in older Node versions by attempting to load node-fetch
if (typeof fetch === 'undefined') {
  try {
    // eslint-disable-next-line global-require
    global.fetch = require('node-fetch');
  } catch (e) {
    debug('node-fetch not installed and global fetch is unavailable; LLM calls will fail');
  }
}

function buildGeminiUrl() {
  const configuredUrl = process.env.GEMINI_API_URL;
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

  if (configuredUrl) {
    if (key && !configuredUrl.includes('key=')) {
      const separator = configuredUrl.includes('?') ? '&' : '?';
      return `${configuredUrl}${separator}key=${encodeURIComponent(key)}`;
    }
    return configuredUrl;
  }

  if (!key) return null;
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
}

function parseJsonFromText(text) {
  if (!text) return null;
  const trimmed = String(text).trim();
  const firstBrace = trimmed.indexOf('{');
  if (firstBrace === -1) return null;
  const lastBrace = trimmed.lastIndexOf('}');
  if (lastBrace <= firstBrace) return null;
  try {
    return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
  } catch (e) {
    return null;
  }
}

async function callExternalModel(prompt) {
  if (!process.env.USE_GEMINI) return null;
  const url = buildGeminiUrl();
  if (!url) {
    debug('GEMINI not configured (missing URL or KEY)');
    return null;
  }

  const body = {
    contents: [{ parts: [{ text: prompt }] }],
  };

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    if (!text) return null;
    try {
      const payload = JSON.parse(text);
      const candidateText = payload?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
      if (candidateText) return { text: candidateText };
      return payload;
    } catch (e) {
      return { text };
    }
  } catch (err) {
    debug('LLM call failed', err && err.message);
    return null;
  }
}

async function interpretMessageForIntent(message) {
  const prompt = `
You are an assistant that extracts a simple intent and language from a short user message about personal budgets.
Respond only with a JSON object with keys: "intent" (one of: category, alerts, budgets, today, week, month, advice, summary), and "language" ("so" or "en").
Input message:
"""
${message}
"""
`;

  const res = await callExternalModel(prompt);
  if (!res) return null;
  if (res.error) {
    debug('Gemini returned an error', res.error?.message || res.error);
    return null;
  }

  if (typeof res === 'object') {
    const text = res.text || '';
    if (text) {
      const parsed = parseJsonFromText(text);
      if (parsed) {
        return { intent: parsed.intent, language: parsed.language };
      }
    }

    const intent = (res.intent || res.intent_name || res.action || '').toString();
    const language = (res.language || res.lang || res.locale || '').toString();
    return { intent, language };
  }

  const parsed = parseJsonFromText(String(res));
  return parsed ? { intent: parsed.intent, language: parsed.language } : null;
}

module.exports = { callExternalModel, interpretMessageForIntent };
