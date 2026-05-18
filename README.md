# Researcher

Agentic web search agent for the Second Brain Ecosystem.

Researcher follows the Search-o1 pattern: think, search, read, reflect, and synthesize. It is intentionally separate from Librarian: Librarian maintains the Obsidian wiki from approved local sources, while Researcher searches the web when the user explicitly asks for external information.

## Role In The Ecosystem

```text
User question → Researcher → answer + sources + trace
                              │
                              ▼
                    user review / decision
                              │
                              ▼
                         optional raw/
```

Researcher does not write to the Obsidian vault by default. Its output only becomes Librarian input if the user explicitly moves or copies it into `raw/`.

## Consent Boundary

In the Second Brain Ecosystem, `raw/` is the explicit consent boundary for AI processing.

- Researcher returns answers and sources to the user.
- The user decides whether the result is worth preserving.
- Only user-approved output should be moved or copied into `raw/`.
- Librarian may later process that `raw/` source through proposals and approved apply.

Do not treat Researcher output as automatically curated knowledge. It is external research that still needs human review.

## Installation

```bash
npm install
npm run build
npm link
```

Requires Node.js 22+.

## Search Providers

Researcher auto-detects search providers from environment variables:

| Provider | Environment |
|----------|-------------|
| Brave Search | `BRAVE_SEARCH_API_KEY` |
| Tavily | `TAVILY_API_KEY` |
| SearXNG | `SEARXNG_BASE_URL` |

If `SEARXNG_BASE_URL` is not set, the local default is:

```env
SEARXNG_BASE_URL=http://127.0.0.1:8888
```

## LLM Configuration

Researcher uses an OpenAI-compatible local endpoint by default:

```env
OLLAMA_BASE_URL=http://127.0.0.1:11434/v1
OLLAMA_MODEL=qwen3.5:4b
OLLAMA_FALLBACK_MODEL=llama3.1:8b
OLLAMA_TIMEOUT_MS=60000
```

If `ZAI_API_KEY` is set, requests include an `Authorization` header for compatible providers.

## Usage

```bash
researcher "What is agentic RAG?"
researcher --verbose "latest papers on code agents"
researcher --format json "best practices for local LLM evals"
researcher --max-iterations 10 --max-searches 6 "compare SearXNG and Brave Search"
```

Useful flags:

| Flag | Purpose |
|------|---------|
| `--verbose` | Show reasoning/search/read trace |
| `--format json` | Return structured JSON output |
| `--max-iterations <n>` | Limit agent loop iterations |
| `--max-searches <n>` | Limit web searches |
| `--max-pages <n>` | Limit fetched pages |

## Output

Researcher returns:

- synthesized answer
- sources
- search/read trace when requested
- JSON output when `--format json` is used

Recommended vault workflow:

```text
researcher "question" → answer + sources → user review → optional source note in raw/
```

If you save Researcher output for Librarian, create a source note in `raw/` with the answer, source URLs, date, and query. Librarian will then generate proposals instead of writing directly to `wiki/`.

## Privacy

Researcher sends search queries to the configured search provider and sends page excerpts/context to the configured LLM endpoint. Use local SearXNG and local Ollama if you want the most local-first setup.

Do not research or summarize sensitive private notes through cloud providers unless you intentionally accept that data flow.

## Relationship To Librarian

Researcher is not a Librarian dependency.

- Librarian reads approved local sources from `raw/`.
- Researcher searches the web on demand.
- Researcher output may become a `raw/` source only after user consent.
- `wiki/` changes still go through Librarian proposals, review, approve, and apply.
