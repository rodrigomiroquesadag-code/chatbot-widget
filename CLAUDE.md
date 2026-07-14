# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

Local development requires **two terminals running simultaneously**:

```bash
# Terminal 1 — Edge Functions + static files (port 3000)
vercel dev

# Terminal 2 — Vite dashboard with HMR (port 5173)
npm run dev
```

Always open `http://localhost:5173` in the browser. Vite proxies `/api/*` to port 3000 (`vite.config.ts`). Opening port 3000 directly breaks Vite module resolution.

```bash
npm run build          # dashboard SPA → dist/
npm run build:widget   # embeddable widget → public/widget.js
npm run build:all      # both builds in sequence
npm run preview        # preview the dashboard production build
npx tsc --noEmit       # type-check without building
```

There are no tests.

## Architecture

Three separate output artifacts share one repository:

```
Browser (Vite :5173)
  └── /api/*  →  proxy  →  vercel dev (:3000)
                              └── Vercel Edge Functions (api/)
                                    └── OpenAI GPT-4o  →  SSE stream
                                    └── Supabase PostgreSQL

Third-party site
  └── <script async src=".../widget.js" data-chatbot-id="...">
        └── mounts React widget → calls /api/widget/* endpoints

Vercel deployment (single project)
  └── dist/          ← dashboard SPA (React Router, client-side)
  └── public/        ← static assets including widget.js
  └── api/           ← Edge Functions (served at /api/*)
```

### Edge Functions — critical constraints

Every file in `api/` must export `export const config = { runtime: 'edge' }`. Edge Runtime has no `fs`, no Node.js native modules, and no `setTimeout`/`setInterval`. All APIs are Web Standard (`fetch`, `Request`, `Response`, `ReadableStream`, `TextEncoder`).

**Every Edge Function response must include CORS headers.** Use the helpers from `api/_lib/cors.ts`:
- `json(data, status?)` — JSON response with CORS headers
- `error(message, status?)` — error JSON with CORS headers
- `handleOptions()` — 204 for OPTIONS preflight

Handle `OPTIONS` at the top of every non-GET handler:
```typescript
if (req.method === 'OPTIONS') return handleOptions()
```

### Supabase auth pattern in Edge Functions

`api/_lib/supabase.ts` exports `getSupabase(jwt?)`:
- `getSupabase()` — anonymous client for public widget endpoints (RLS allows public INSERT on conversations/messages)
- `getSupabase(jwt)` — authenticated client for admin endpoints; pass the JWT from `Authorization: Bearer <token>` and RLS policies enforce ownership via `auth.uid() = user_id`

Extract the JWT from requests with:
```typescript
const jwt = req.headers.get('Authorization')?.replace('Bearer ', '')
```

### Widget build

`widget/vite.config.ts` compiles `widget/src/main.tsx` as an IIFE library into `public/widget.js`. This file is self-contained (includes React). The entry point reads `data-chatbot-id` from the script tag via `document.querySelector('script[data-chatbot-id]')` — works correctly with the `async` attribute.

The embed snippet must always include `async`:
```html
<script async src="https://your-project.vercel.app/widget.js"
        data-chatbot-id="uuid-here"></script>
```

### OpenAI streaming

Use `stream: true` with the OpenAI client (`api/_lib/openai.ts`) and pipe the response as SSE. The widget and dashboard consume these streams. `max_tokens` must be capped at 1024 per request. History sent to OpenAI must be truncated to the last 20 messages to control costs.

### Message persistence order (non-negotiable)

In the widget messages Edge Function:
1. Save the **user** message to Supabase first
2. Call OpenAI with stream
3. Save the **assistant** message only after the stream completes

Inverting this order creates orphaned assistant messages if the connection drops mid-stream.

## Environment Variables

```bash
# .env.local (never commit)
OPENAI_API_KEY=sk-...          # Edge Functions only — no VITE_ prefix
VITE_SUPABASE_URL=https://...  # used in both Edge Functions (process.env) and client (import.meta.env)
VITE_SUPABASE_ANON_KEY=eyJ... # same as above
```

In Edge Functions: `process.env.OPENAI_API_KEY`, `process.env.VITE_SUPABASE_URL`
In client (React): `import.meta.env.VITE_SUPABASE_URL`

## Supabase Schema

Four tables: `profiles`, `chatbots`, `conversations`, `messages`.

RLS summary:
- `chatbots`: owner full access (matches `auth.uid() = user_id`)
- `conversations`: owner SELECT only; public INSERT + UPDATE (widget writes without auth)
- `messages`: owner SELECT only (via join through chatbots); public INSERT (widget writes)

## Code Conventions

- All Edge Functions: `export const config = { runtime: 'edge' }` + named `handler` export
- Shared Edge utilities live in `api/_lib/` (prefixed with `_` so Vercel ignores them as routes)
- Client-side types in `src/lib/types.ts` — shared interfaces for Chatbot, Conversation, Message
- Widget uses inline styles only (no Tailwind) to avoid CSS conflicts with the host site
- Dashboard uses Tailwind with `brand-*` color tokens (indigo/purple, defined in `tailwind.config.ts`)
