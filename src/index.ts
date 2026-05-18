#!/usr/bin/env node
/**
 * Researcher CLI — Agentic web search (Search-o1 pattern).
 *
 * Usage:
 *   researcher "What is agentic search?"
 *   researcher --model large --max-iterations 10 "explain RAG systems"
 *   researcher --format json "latest AI papers"
 */

import { createResearcher, autoDetectProvider } from './skills/researcher/index.js';
import { defaultLlmConfig } from './llm.js';

const args = process.argv.slice(2);

if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
  console.log(`
Researcher — Agentic web search (Search-o1)

Usage:
  researcher <query>

Options:
  --model <model>          LLM model override (default: from config)
  --max-iterations <n>     Max think→act loops (default: 6)
  --max-searches <n>       Max web searches (default: 4)
  --max-pages <n>          Max pages to read (default: 8)
  --format <txt|json>      Output format (default: txt)
  --verbose                Show step-by-step reasoning
  -h, --help               Show this help

Environment:
  BRAVE_SEARCH_API_KEY     Use Brave Search provider
  TAVILY_API_KEY           Use Tavily provider
  SEARXNG_BASE_URL         Use SearXNG (default: http://127.0.0.1:8888)
  OLLAMA_BASE_URL          LLM endpoint (default: http://127.0.0.1:11434/v1)
  OLLAMA_MODEL             LLM model (default: qwen3.5:4b)
`);
  process.exit(0);
}

// Parse args
let query = '';
let format: 'txt' | 'json' = 'txt';
let maxIterations = 6;
let maxSearches = 4;
let maxPages = 8;
let verbose = false;
let modelOverride: string | undefined;

const parsePositiveInt = (value: string | undefined, min: number, max: number, fallback: number): number => {
  if (value === undefined) return fallback;
  const n = Number(value);
  return Number.isFinite(n) && n >= min && n <= max ? Math.floor(n) : fallback;
};

for (let i = 0; i < args.length; i++) {
  switch (args[i]) {
    case '--format': { const f = args[++i]; format = (f === 'txt' || f === 'json') ? f : 'txt'; break; }
    case '--max-iterations': maxIterations = parsePositiveInt(args[++i], 1, 20, 6); break;
    case '--max-searches': maxSearches = parsePositiveInt(args[++i], 1, 20, 4); break;
    case '--max-pages': maxPages = parsePositiveInt(args[++i], 1, 50, 8); break;
    case '--model': modelOverride = args[++i]; break;
    case '--verbose': verbose = true; break;
    default: query += (query ? ' ' : '') + args[i]; break;
  }
}

if (!query) {
  console.error('Error: provide a query. Run --help for usage.');
  process.exit(1);
}

const llmConfig = { ...defaultLlmConfig };
if (modelOverride) llmConfig.model = modelOverride;

const researcher = createResearcher({
  llm: llmConfig,
  search: autoDetectProvider(),
  maxIterations,
  maxSearches,
  maxPagesRead: maxPages,
});

if (verbose) {
  console.log(`🔍 Researching: "${query}"`);
  console.log(`   Model: ${llmConfig.model}`);
  console.log(`   Provider: ${autoDetectProvider().provider}`);
  console.log(`   Max: ${maxIterations} iterations, ${maxSearches} searches, ${maxPages} pages`);
  console.log('');
}

const start = Date.now();
researcher.research(query).then((result) => {
  if (format === 'json') {
    console.log(JSON.stringify(result, null, 2));
  } else {
    if (verbose) {
      console.log('── Steps ──');
      for (const step of result.steps) {
        const icon = { think: '💭', search: '🔍', read: '📖', reflect: '🔄', answer: '✅' }[step.kind];
        console.log(`  ${icon} ${step.description}`);
      }
      console.log('');
    }

    console.log(result.answer);

    if (result.sources.length > 0) {
      console.log('\n── Sources ──');
      result.sources.forEach((s, i) => {
        console.log(`  [${i + 1}] ${s.title}`);
        console.log(`      ${s.url}`);
      });
    }

    if (verbose) {
      console.log(`\n⏱ ${result.iterations} iterations · ${result.sources.length} sources · ${Date.now() - start}ms`);
    }
  }
}).catch((error) => {
  console.error('Error:', error instanceof Error ? error.message : String(error));
  process.exit(1);
});
