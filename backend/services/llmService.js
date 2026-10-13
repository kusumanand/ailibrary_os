'use strict';

/**
 * LLM Service
 * Single Responsibility: one thin, provider-agnostic wrapper around an external AI API.
 *
 * Supported providers (pick with AI_PROVIDER, or leave it empty to auto-detect from whichever key is set):
 *   - openai     (OPENAI_API_KEY)
 *   - gemini     (GEMINI_API_KEY)
 *   - anthropic  (ANTHROPIC_API_KEY)
 *
 * Uses Node's built-in fetch (Node 18+), so there are NO new npm dependencies.
 * API keys are read from process.env on the server only — never send them to the frontend.
 */

const TIMEOUT_MS = parseInt(process.env.AI_TIMEOUT_MS, 10) || 25000;

const DEFAULT_MODELS = {
  openai: 'gpt-4o-mini',
  gemini: 'gemini-3.5-flash-lite',
  anthropic: 'claude-haiku-4-5-20251001'
};

const KEY_ENV = {
  openai: 'OPENAI_API_KEY',
  gemini: 'GEMINI_API_KEY',
  anthropic: 'ANTHROPIC_API_KEY'
};

/** Placeholder values from .env.example must count as "not configured". */
function isRealKey(value) {
  return typeof value === 'string' && value.trim().length > 10 && !/change_me|your[_-]?key|xxxx/i.test(value);
}

function getProvider() {
  const explicit = (process.env.AI_PROVIDER || '').toLowerCase().trim();
  if (explicit && KEY_ENV[explicit] && isRealKey(process.env[KEY_ENV[explicit]])) {
    return explicit;
  }
  return Object.keys(KEY_ENV).find((p) => isRealKey(process.env[KEY_ENV[p]])) || null;
}

function getModel() {
  const provider = getProvider();
  if (!provider) return null;
  return (process.env.AI_MODEL || '').trim() || DEFAULT_MODELS[provider];
}

function isConfigured() {
  const provider = getProvider();
  return Boolean(provider && isRealKey(process.env[KEY_ENV[provider]]));
}

class LlmError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.name = 'LlmError';
    this.status = status;
  }
}

async function postJson(url, headers, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: controller.signal
    });
    const raw = await res.text();
    if (!res.ok) {
      throw new LlmError(`AI provider returned HTTP ${res.status}: ${raw.slice(0, 300)}`, res.status);
    }
    return JSON.parse(raw);
  } catch (err) {
    if (err.name === 'AbortError') throw new LlmError(`AI provider timed out after ${TIMEOUT_MS}ms`, 504);
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

const adapters = {
  async openai({ apiKey, model, system, prompt, json, maxTokens }) {
    const data = await postJson(
      'https://api.openai.com/v1/chat/completions',
      { Authorization: `Bearer ${apiKey}` },
      {
        model,
        messages: [
          ...(system ? [{ role: 'system', content: system }] : []),
          { role: 'user', content: prompt }
        ],
        max_completion_tokens: maxTokens,
        ...(json ? { response_format: { type: 'json_object' } } : {})
      }
    );
    return data?.choices?.[0]?.message?.content || '';
  },

  async gemini({ apiKey, model, system, prompt, json, maxTokens }) {
    let targetModel = model || 'gemini-3.5-flash-lite';

    // Helper to send Gemini generateContent request
    const executeGemini = async (m) => {
      return postJson(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`,
        { 'x-goog-api-key': apiKey },
        {
          ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            maxOutputTokens: maxTokens,
            ...(json ? { responseMimeType: 'application/json' } : {})
          }
        }
      );
    };

    let data;
    try {
      data = await executeGemini(targetModel);
    } catch (err) {
      // If the model returned 404 (e.g. deprecated name), fallback to current standard gemini-3.5-flash-lite
      if (err.status === 404 && targetModel !== 'gemini-3.5-flash-lite') {
        data = await executeGemini('gemini-3.5-flash-lite');
      } else {
        throw err;
      }
    }

    const candidate = data?.candidates?.[0];
    const parts = candidate?.content?.parts || [];
    // Filter out thoughts if separate, collect text parts
    const text = parts.map((p) => p.text || '').join('').trim();
    return text;
  },

  async anthropic({ apiKey, model, system, prompt, maxTokens }) {
    const data = await postJson(
      'https://api.anthropic.com/v1/messages',
      { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      {
        model,
        max_tokens: maxTokens,
        ...(system ? { system } : {}),
        messages: [{ role: 'user', content: prompt }]
      }
    );
    return (data?.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  }
};

/**
 * Generate text from the configured provider.
 * @param {{system?: string, prompt: string, json?: boolean, maxTokens?: number}} opts
 * @returns {Promise<string>}
 * @throws {LlmError} if not configured or the provider call fails.
 */
async function generateText({ system, prompt, json = false, maxTokens = 900 }) {
  const provider = getProvider();
  if (!provider || !isRealKey(process.env[KEY_ENV[provider]])) {
    throw new LlmError('AI provider is not configured. Please set GEMINI_API_KEY or OPENAI_API_KEY in server environment.', 503);
  }
  const text = await adapters[provider]({
    apiKey: process.env[KEY_ENV[provider]].trim(),
    model: (process.env.AI_MODEL || '').trim() || DEFAULT_MODELS[provider],
    system,
    prompt,
    json,
    maxTokens
  });
  if (!text || !text.trim()) {
    throw new LlmError('AI provider returned an empty response', 502);
  }
  return text.trim();
}

/** Parse a JSON object out of model output, tolerating ```json fences or stray prose around it. */
function parseJsonLoose(text) {
  const cleaned = String(text).replace(/```json|```/gi, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start === -1 || end <= start) throw new LlmError('AI response was not valid JSON', 502);
    return JSON.parse(cleaned.slice(start, end + 1));
  }
}

module.exports = {
  isConfigured,
  getProvider,
  getModel,
  generateText,
  parseJsonLoose,
  LlmError
};
