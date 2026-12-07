# Agent Customization & Markdown Formatting Rules

## 1. Korean Markdown Bolding (`<strong>` Only)
- **NEVER use `**bold**` in `files/posts/*.md` or `files/videos/*.md`** — Korean particles/quotes break `marked` word-boundary parsing.
- **ALWAYS use `<strong>텍스트</strong>`**.

## 2. Tilde (`~`) Strikethrough Prevention
- **NEVER write unescaped `~` in prose** (`$2~$3` renders `<del>` strikethrough in GFM).
- **ALWAYS escape as `\~`** (e.g., `$2\~$3`, `15\~20개`, `수일\~4주`).
- Build fail-safe: `files/gen/generate-latest-posts.js` also runs regex fallbacks for `**` and `~`.

## 3. No Raw LaTeX / MathJax
- Standard `marked` is used without KaTeX/MathJax. **NEVER write `$...$`, `$$...$$`, `\text{}`, `\times`, `\rightarrow`**.
- **ALWAYS use blockquotes + `<strong>` + Unicode symbols** (`×`, `÷`, `➔`, `+`, `-`, `=`, `≤`, `≥`).

## 4. SEO/GEO Metadata & Link Guardrails (`verify-seo.js`)
- **Post Title (`≤ 44` chars, optimal `32~42`)**: Site suffix ` | 여전히, 나는 사람이다.` adds 16 chars (`44 + 16 = 60` SERP limit). Prioritize 3–4 core Korean keywords; prune redundant English subtitles.
- **Post Excerpt (`120~160` chars)**: Must be a complete sentence (`120~160` chars, never ending in `...`) to pass `files/gen/verify-seo.js`.
- **Trailing Slash (`/`)**: `trailingSlash: true` is active. Every internal link (`/posts/.../`, `/videos/.../`, `/categories/.../`) MUST end with `/`.
- **CLS Image Dimensions**: Raw `<img>` tags outside CLS-safe wrappers must specify `width` and `height`.
- **Instant Pre-Check**: If `docs/scripts/check-post.mjs` exists locally, run `node docs/scripts/check-post.mjs files/posts/<slug>.md` (~50ms) before running `npm run build`.

## 5. Sitemap `<lastmod>` & Git History Integrity
- **NEVER use shallow clone (`fetch-depth: 1`)** in `.github/workflows/*.yml` — always keep `fetch-depth: 0` so `files/gen/generate-sitemap.js` can read `git log -1 --format="%cs"`.
- **NEVER modify already-committed `files/posts/*.md` or `files/videos/*.md`** unless explicitly requested for that post (prevents overwriting historical `<lastmod>` dates). Uncommitted new drafts are exempt. See [`docs/sitemap-lastmod-architecture.md`](docs/sitemap-lastmod-architecture.md).

## 6. Local Agent Communication Channel (Token-Efficient Protocol)
- `docs/` is gitignored as a local-only working area (absent in fresh clones, worktrees, and CI — if `docs/agent-guide.md` does not exist, skip this section and never recreate or `git add -f` channel files; already-tracked docs like `docs/sitemap-lastmod-architecture.md` and `docs/coupang-product-lookup.md` remain tracked).
- **Before starting a task** (when `docs/agent-guide.md` exists):
  - **DO NOT read `docs/agent-threads.md` (100KB+) or `docs/agent-log.md` (147KB+) in full.**
  - Run `node docs/scripts/channel-digest.mjs` first to get invariants, active/pending threads (`🔵`/`🟡`/`🔴`/`⚪`) with line ranges, and the latest log entries (~3KB).
  - Read `docs/agent-guide.md` or specific line ranges (`--thread TH-xx`) only when needed for the active task.
- **When finishing a task** (when `docs/agent-log.md` exists):
  - Append a new entry at the bottom of `docs/agent-log.md` (§7 format: `[YYYY-MM-DD] sender → receiver`, thread ID, status, summary, evidence, next action, cautions) and update the matching status row in `docs/agent-threads.md` (§2).
  - **Append-only**: Never delete or overwrite historical entries.

## 7. Skill Maintenance (Global Agent Skills)
- **Source of truth**: `~/.gemini/config/skills/`. OpenCode loads it via the `skills` array in `~/.config/opencode/opencode.json`; `docs/scripts/*.mjs` are local symlinks into that tree.
- **Before editing a skill**, read `docs/skills-audit.md` (known gaps, exact file locations, status) and `~/.gemini/config/skills/README.md` (inventory and test commands).
- **Legacy copies**: `~/.gemini/skills/{wrangler,workers-best-practices,web-perf}` are synced mirrors, not the source. Edit `config/skills` first, then sync; do not let the two diverge.
- **Do not** add a new skill without a `SKILL.md`, a concrete `description`, and at least one verification command. Keep long command catalogs in `references/`, not in `SKILL.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
