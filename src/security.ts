/**
 * Security utilities — URL validation, action validation, error sanitization.
 */

import type { AgentAction } from './skills/researcher/types.js';

// ---------------------------------------------------------------------------
// URL validation (SSRF protection)
// ---------------------------------------------------------------------------

const PRIVATE_HOST_PATTERNS = [
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^169\.254\./,
  /^0\./,
  /^localhost$/i,
  /^::1$/,
  /^fd/i,
  /^fe80:/i,
  /^metadata\.google\.internal$/i,
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
];

const ALLOWED_SCHEMES = new Set(['https:', 'http:']);

export const isSafeUrl = (urlStr: string): boolean => {
  try {
    const parsed = new URL(urlStr);
    if (!ALLOWED_SCHEMES.has(parsed.protocol)) return false;
    const hostname = parsed.hostname;
    return !PRIVATE_HOST_PATTERNS.some((pattern) => pattern.test(hostname));
  } catch {
    return false;
  }
};

export const isAllowedLocalUrl = (urlStr: string): boolean => {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol === 'https:') return true;
    if (parsed.protocol === 'http:') {
      const host = parsed.hostname;
      return host === 'localhost' || host === '127.0.0.1' || host === '::1';
    }
    return false;
  } catch {
    return false;
  }
};

// ---------------------------------------------------------------------------
// Action validation (runtime type checking of LLM output)
// ---------------------------------------------------------------------------

const isString = (v: unknown): v is string => typeof v === 'string';
const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const isValidSource = (v: unknown): v is { title: string; url: string } =>
  isObject(v) && isString(v.title) && isString(v.url);

export const validateAction = (raw: unknown): AgentAction | null => {
  if (!isObject(raw)) return null;
  const action = raw.action;

  if (action === 'search') {
    if (!isString(raw.query) || raw.query.length === 0 || raw.query.length > 500) return null;
    return { action: 'search', query: raw.query };
  }

  if (action === 'read') {
    if (!isString(raw.url) || raw.url.length === 0 || raw.url.length > 2048) return null;
    return { action: 'read', url: raw.url };
  }

  if (action === 'answer') {
    if (!isString(raw.answer) || raw.answer.length === 0) return null;
    const sources = Array.isArray(raw.sources)
      ? raw.sources.filter(isValidSource).slice(0, 20)
      : [];
    return { action: 'answer', answer: raw.answer, sources };
  }

  return null;
};

// ---------------------------------------------------------------------------
// Error sanitization (prevent info leakage)
// ---------------------------------------------------------------------------

const SENSITIVE_PATTERNS = [
  /api[_-]?key/i,
  /token/i,
  /password/i,
  /secret/i,
  /authorization/i,
  /bearer/i,
];

export const sanitizeError = (error: unknown): string => {
  if (error instanceof Error) {
    const msg = error.message;
    if (SENSITIVE_PATTERNS.some((p) => p.test(msg))) {
      return 'Request failed';
    }
    if (error.name === 'AbortError') return 'Request timed out';
    if ('status' in error) return `Request failed (${(error as { status: number }).status})`;
    if (msg.length > 200) return `${msg.slice(0, 200)}...`;
    return msg;
  }
  return 'An unexpected error occurred';
};

// ---------------------------------------------------------------------------
// Env var allowlist (config-loader)
// ---------------------------------------------------------------------------

export const ALLOWED_ENV_VARS = new Set([
  'OLLAMA_BASE_URL',
  'OLLAMA_MODEL',
  'OLLAMA_FALLBACK_BASE_URLS',
  'OLLAMA_FALLBACK_MODEL',
  'OLLAMA_TIMEOUT_MS',
  'SEARXNG_BASE_URL',
  'BRAVE_SEARCH_API_KEY',
  'TAVILY_API_KEY',
  'ZAI_API_KEY',
]);
