# Ultracite migration report

Date: 2026-11-18. Branch: `chore/ultracite-migration`. Ultracite 8.3.0, oxlint 1.90, oxfmt 0.75.

Phase 1 (2026-11-18) set up the tools, reformatted the codebase and parked every failing lint rule. Phase 2 (2026-12-24) worked through the parked rules. It is described in [Phase 2](#phase-2) at the end.

## Init command

```sh
bunx ultracite@latest init --linter oxlint --pm bun --frameworks react next --yes
```

Init only touched `package.json`, `bun.lock`, `eslint.config.mjs` (deleted) and the two new configs. No `AGENTS.md`, `CLAUDE.md`, editor or git hook edits.

## Removed

- `eslint.config.mjs` (FlatCompat `next/core-web-vitals`)
- `eslint` (removed by init) and `eslint-config-next` (removed by hand)
- `lint` script (`next lint`). It was already broken: Next 16 dropped `next lint`, so it treated `lint` as a project dir and exited 1.

No Prettier config, CI workflows, or README/AGENTS lines invoked the old tools. `plans/feat-facet-bookmarking-app.md` mentions `create-next-app --eslint` as history and was left alone.

## Added

- `oxlint.config.mts`: extends `core`, `react`, `next`, with a parked-rules block.
- `oxfmt.config.mts`: spreads the Ultracite preset.
- Dev deps: `ultracite`, `oxlint`, `oxfmt`.
- Scripts: `check` (`ultracite check`), `fix` (`ultracite fix`).
- `.git-blame-ignore-revs` listing the formatting commit.

## Preferences carried over

There was no Prettier config. The source already used double quotes, semicolons and 2-space indent, which match Ultracite's defaults, so no style options were overridden. `sortImports` and `sortPackageJson` are off (deferred to phase 2). The old ESLint config had no custom rules to carry over.

Extra ignores in both configs: `.cachebro/**` (cache) and `.oc/**` (commit-message tool config; tracked, but tool state, not source).

## Baseline before vs after

| Command | Before | After |
| --- | --- | --- |
| `bunx tsc --noEmit` | pass | pass |
| `bun run build` | fail: compiles, then page-data collection fails with libsql `URL_INVALID` because `TURSO_DATABASE_URL` is unset (no `.env`) | same failure, same cause |
| `bun run lint` (`next lint`) | fail: command removed in Next 16 | removed |
| `bunx eslint .` | fail: `@eslint/eslintrc` not installed | removed |
| `bun run check` | n/a | pass (exit 0) |

No tests exist. `db:push` was not run.

## Formatting commit

`ultracite fix` reformatted 12 files, including `SPEC.md` and `plans/*.md` (Markdown), `tsconfig.json`, sorted Tailwind classes (Ultracite's `sortTailwindcss` default, left on), and applied safe lint fixes: `curly` braces, `switch` case braces, and one flipped negated ternary in `page.tsx`. Typecheck still passes.

## Parked rules

All in one `rules` block in `oxlint.config.mts`. None was cleared by `ultracite fix`, so none is safely autofixable.

| Rule | Violations | Autofix | Suggested phase 2 order |
| --- | --- | --- | --- |
| `react/button-has-type` | 5 | no | 1 (trivial, add `type="button"`) |
| `typescript/no-non-null-assertion` | 2 | no | 2 (`src/lib/db.ts` env vars; validate them) |
| `no-await-in-loop` | 1 | no | 3 (`src/lib/review.ts`) |
| `no-new` | 1 | no | 4 (`new URL()` used for validation in `actions.ts`) |
| `no-nested-ternary` | 1 | no | 5 |
| `no-alert` | 1 | no | 6 (`confirm()` before delete; needs a UI decision) |
| `no-inline-comments` | 2 | no | 7 (one is created by oxfmt collapsing `next.config.ts`'s placeholder comment onto one line) |
| `func-style` | 20 | no | 8 (large, stylistic, touches every component; consider keeping off) |

Total: 8 rules, 33 violations.

## Surprises and left undone

- `next.config.ts`: oxfmt collapsed `{\n  /* config options here */\n}` to `{/* config options here */}`, which then trips `no-inline-comments`. Deleting the placeholder comment fixes both.
- The build cannot be verified without Turso env vars. That is pre-existing and was not changed.

## Phase 2

Date: 2026-12-24. Branch: `chore/ultracite-phase-2`. All 8 parked rules (33 violations, matching the table above) were resolved, one batch per commit. The baseline commands were re-run after each batch.

| Commit | Subject |
| --- | --- |
| `559cc43` | chore: re-enable quick-win lint rules |
| `672b83d` | chore: re-enable bug-catching lint rules |
| `5261aa3` | chore: re-enable judgment-call lint rules |
| `743d05e` | chore: settle style lint rules |
| `b628693` | chore: enable import and package.json sorting |
| `8a470dd` | chore: sort imports with Ultracite (listed in `.git-blame-ignore-revs`) |
| `8717e89` | chore: ignore import sorting commit in git blame |

Merge with a merge commit, not a squash, so the hash in `.git-blame-ignore-revs` stays valid.

### Outcome per rule

Enabled with the preset settings and fixed:

| Rule | Fix |
| --- | --- |
| `react/button-has-type` | Added `type="button"` to 5 buttons, none of them inside a form |
| `no-inline-comments` | Moved one comment above its line; deleted the `next.config.ts` placeholder |
| `no-new` | `URL.canParse(url)` instead of `new URL(url)` in a `try` |
| `no-nested-ternary` | `getMessageColor()` helper in `bookmark-form.tsx` |
| `no-await-in-loop` | `getReviewItems` runs its four independent queries with `Promise.all`. Old and new versions returned identical results on a throwaway SQLite database |
| `typescript/no-non-null-assertion` | `db.ts` throws `TURSO_DATABASE_URL is not set`, instead of libsql's `URL 'undefined' is not in a valid format`. `TURSO_AUTH_TOKEN` is optional in libsql, so it is passed as is |

Enabled with options:

| Rule | Setting | Why |
| --- | --- | --- |
| `func-style` | `"declaration", { allowArrowFunctions: true }` | The codebase uses declarations for components and helpers, with arrows for callbacks. Same setting as `v0-ai-home-inventory-app` |
| `no-alert` | off for `src/components/bookmark-card.tsx` only | `confirm()` is a deliberate guard before a permanent delete |

No rule is kept off everywhere.

### Sorting

The `sortImports: false` and `sortPackageJson: false` overrides were removed from `oxfmt.config.mts`. The reformat touched 8 files, all import order only; `package.json` was already sorted. `sortTailwindcss` has been on since phase 1. In `plans/feat-facet-bookmarking-app.md`, one code sample now has an import above its `// lib/url.ts` path comment.

### Baseline before and after

| Command | Before | After |
| --- | --- | --- |
| `bun run check` | pass | pass |
| `bunx tsc --noEmit` | pass | pass |
| `bun run build` (no env vars) | fail: `TURSO_DATABASE_URL` unset | fail, same cause, clearer message |
| `bun run build` (dummy `file:` database URL) | pass | pass |

There are still no tests, and the app was not exercised in a browser. The dummy-URL build closes phase 1's "build cannot be verified" gap.

### Left for later

Existing bugs seen while reading the code. No enabled rule flags them, so they were not changed:

- **Search finds nothing.** The FTS index covers `title` and `content`, but `createBookmark` never writes either column.
- **Search can crash.** The raw query goes to FTS5 `MATCH`, so input such as `react.dev` is a syntax error.
- **Card actions are not awaited.** `bookmark-card.tsx` drops the server action promises inside `startTransition`, so the pending state ends early and failures are not handled there. `typescript/no-floating-promises` would catch this, but it needs type-aware linting (`oxlint-tsgolint`), which is not set up.
- **Bookmarks older than 365 days never come up for review.** The "Older" period stops at 365 days.
