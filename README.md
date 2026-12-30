# FileSure — Company Search

A server-backed Indian company search application built over a supplied synthetic 600-company dataset. Designed for chartered accountants, lawyers, and business owners who rarely type a company's exact registered name.

> **Synthetic Demo Data Disclaimer:** `data/companies.csv` is a synthetic demo dataset supplied for the FileSure project. Nothing in this application claims Ministry of Corporate Affairs (MCA) verification, official filing status, or government registry authenticity.

## Live Links

- **Live Application (Vercel):** _Pending deployment (not yet deployed)_
- **GitHub Repository:** https://github.com/Aakashjm/FileSure

## Problem Statement

Company searches routinely fail when users enter abbreviations (`Pvt Ltd`), punctuation variations (`India` vs `(India)`), spelling mistakes, former company names, or lookalike names shared by multiple entities. FileSure solves this with deterministic normalization, exact + former-name + fuzzy search, CIN validation, clear disambiguation by incorporation date and CIN, and professional inspection workflows.

## Key Features

- **Unified search:** Search by current name, former name, or 21-character CIN (case-insensitive; Telangana uses `TG`, not `TS`).
- **Smart matching & ranking:** Exact CIN → Exact current name → Exact former name → Strong fuzzy → Possible fuzzy, with deterministic tie-breaking (Active first → newest incorporation date → `company_number` ascending).
- **Legal & soft abbreviation handling:** Bidirectional strict legal equivalence (`Pvt ↔ Private`, `Ltd ↔ Limited`, `Co ↔ Company`, `LLP ↔ Limited Liability Partnership`) plus secondary soft expansions (`Tech → Technologies`, `Ind → India`).
- **Did You Mean:** Suggests close alternatives only when no exact match exists in the dataset and never suggests unrelated gibberish.
- **Disambiguation & filtering:** State filter (canonical `STATE_TO_CIN_CODE` values), company status filter (`COMPANY_STATUSES`), explicit sort selector, and URL query-parameter sync (`q`, `state`, `status`, `sort`) with refresh persistence and browser Back/Forward support.
- **Accessible company details panel:** Slide-over dialog with keyboard focus entry, focus trap, nested `Escape` order (closes open tooltip before dialog), focus restoration, former name (when recorded), INR-formatted paid-up capital with plain-language tooltip, and match diagnostics.
- **Company comparison:** Select up to 3 distinct companies (keyed strictly by `company_number`) for side-by-side comparison.
- **Safe CSV export:** Exports the complete intended server result set with RFC 4180 escaping, UTF-8 encoding, and mandatory spreadsheet **formula-injection neutralization** (`=`, `+`, `-`, `@`).
- **A4 printable summary:** Dedicated `@media print` view hiding navigation, overlays, and buttons, with long-text wrapping and synthetic-data disclaimer.
- **Recent searches & pinned companies:** Browser-local `localStorage` persistence. Pinned entries store **only** `company_number` and `pinnedAt` and resolve authoritative company details via `GET /api/companies/lookup`.
- **Safe match highlighting:** React `<mark>` segment highlighting with zero `dangerouslySetInnerHTML`.

## Technology Stack

- **Framework:** Next.js `16.5.3` (App Router, Turbopack)
- **UI:** React `19.3.1`, Tailwind CSS `4.3.5`, Lucide React `1.96.0`
- **Language:** TypeScript `5.9.3` (strict mode)
- **Data & validation:** PapaParse `5.7.2`, Zod `4.6.7`, `server-only` `0.0.1`
- **Search:** Fuse.js `7.5.0`
- **Testing:** Vitest `5.1.2` (unit + integration + benchmark), Playwright `1.66.1` (Chromium E2E)
- **Tooling:** ESLint `9.39.5`, `eslint-config-next` `16.5.3`, Vite `8.4.6` (for report/benchmark scripts)

## Architecture Overview

```text
data/companies.csv                        # 600-row synthetic CSV (kept outside public/)
src/
├── app/
│   ├── page.tsx                          # Dynamic Server Component (SSR initial search/browse)
│   ├── loading.tsx / error.tsx           # Skeleton loading & error boundary
│   ├── globals.css                       # Tailwind 4 + reduced motion + A4 @media print rules
│   └── api/companies/
│       ├── route.ts                      # GET /api/companies (search, filter, sort)
│       ├── export/route.ts               # GET /api/companies/export (safe UTF-8 CSV download)
│       └── lookup/route.ts               # GET /api/companies/lookup (authoritative CIN resolution)
├── components/
│   ├── company/                          # Cards, details panel, comparison, pinned, print summary
│   ├── filters/                          # State, status, and explicit sort controls
│   ├── search/                           # Search bar, recent searches, feedback, workspace
│   └── ui/                               # Badge, Tooltip, HighlightedText
├── hooks/                                # URL state, details panel, comparison, recent, pinned
├── lib/
│   ├── cin/cinParser.ts                  # CIN-like query parsing & malformed CIN protection
│   ├── data/                             # Server-only loader & Zod + CIN dataset validator
│   ├── export/csvExport.ts               # RFC 4180 CSV serializer + formula neutralization
│   ├── search/                           # Normalization, Fuse.js index, ranking, Did You Mean
│   ├── storage/localStore.ts             # SSR-safe validated localStorage helpers
│   └── ui/                               # Formatters, URL param helpers, safe highlighter
└── types/                                # Strict domain & UI TypeScript contracts
scripts/
├── generate-integrity-report.mjs         # Generates reports/data-integrity-report.json
└── run-benchmark.mjs                     # Reproducible 30-case search benchmark
tests/
├── unit/                                 # Vitest unit & integration suites
├── benchmark/                            # 30-case benchmark + labelled typo accuracy check
└── e2e/                                  # Playwright end-to-end tests
reports/data-integrity-report.json        # Machine-readable dataset validation report
screenshots/                              # Verified desktop, mobile, print, and feature captures
ai-chats/                                 # Genuine unedited AI conversation exports (.md)
```

`data/companies.csv` stays strictly outside `public/` and is bundled into server routes via `outputFileTracingIncludes` in `next.config.ts`. The raw source CSV is never sent as a static asset.

## Search Pipeline

1. Validate incoming query (empty, whitespace-only, symbol-only, >100 chars).
2. Validate optional filters (`state` against `STATE_TO_CIN_CODE`, `status` against `COMPANY_STATUSES`).
3. Normalize whitespace, case, punctuation, and strict legal abbreviations.
4. Parse CIN-like tokens; reject malformed CINs (including legacy Telangana `TS`) cleanly. Exact valid CINs perform O(1) lookup without fuzzy noise.
5. Collect **all** exact normalized current-name matches.
6. **Always** also collect **all** exact normalized former-name matches (preserving current/former overlaps).
7. Apply secondary soft expansions (`Tech → Technologies`, `Ind → India`) when applicable.
8. Run weighted Fuse.js fuzzy search (`core: 0.85`, `normalized: 0.15`, `threshold: 0.36`, `strong <= 0.25`, `possible <= 0.36`).
9. Deduplicate per unique `company_number` (keeping highest priority, lowest Fuse score on tie).
10. Apply validated filters and sort deterministically.
11. Generate a `Did You Mean` suggestion (`score <= 0.45`) only when no exact match exists anywhere in the unfiltered dataset.

Fuse.js scores are ranking distances (lower is closer), **not** confidence percentages.

## Dataset Schema

`company_number` is the unique identifier. Exact company names are **not** unique (`308` records belong to `132` repeated exact name groups, `176` excess occurrences).

| Column | Type | Notes |
| --- | --- | --- |
| `company_number` | `string` | Unique 21-char CIN (`Telangana` uses `TG`) |
| `name` | `string` | Current registered name (verbatim) |
| `old_name` | `string \| null` | Former name (`""` → `null`; `510` null, `90` populated) |
| `state` | `string` | One of 10 mapped Indian states |
| `incorporated` | `string` | ISO calendar date (`YYYY-MM-DD`, `1985-01-05` to `2024-12-17`) |
| `status` | `CompanyStatus` | `Active` (339), `Amalgamated` (91), `Strike Off` (85), `Under Liquidation` (85) |
| `paid_up_capital_inr` | `number` | Non-negative safe integer (`200000` to `49900000`) |

Original CSV SHA-256: `fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09`

## Local Setup & Commands

Requires Node.js `>=22.12.0` (LTS 22.x / 24.x recommended for hosting compatibility).

In Windows PowerShell where `npm.ps1` may be blocked by execution policy, use `npm.cmd`:

```powershell
npm.cmd install
npm.cmd run dev          # Start local dev server
npm.cmd run typecheck    # Strict TypeScript check
npm.cmd run lint         # ESLint check
npm.cmd test             # Vitest unit, integration & 30-case benchmark suite
npm.cmd run benchmark    # Reproducible benchmark with Fuse scores & typo accuracy
npm.cmd run report       # Regenerate reports/data-integrity-report.json
npm.cmd run build        # Production Next.js build
npm.cmd run test:e2e     # Playwright Chromium E2E tests (runs against next start)
```

*(First-time E2E setup requires `npx.cmd playwright install chromium`.)*

## Screenshots

- Initial desktop browse (600 companies): [01-initial-desktop.png](screenshots/01-initial-desktop.png)
- Search results with current/former overlap: [02-search-results.png](screenshots/02-search-results.png)
- Combined filters & duplicate disambiguation: [03-filtered-results.png](screenshots/03-filtered-results.png)
- Company details panel & tooltip: [04-details-panel.png](screenshots/04-details-panel.png)
- Mobile layout (390×844): [05-mobile-view.png](screenshots/05-mobile-view.png)
- Side-by-side comparison modal: [06-comparison-modal.png](screenshots/06-comparison-modal.png)
- CSV export & match highlighting: [07-csv-export.png](screenshots/07-csv-export.png)
- A4 print summary: [08-print-summary.png](screenshots/08-print-summary.png)
- Recent searches & former-name highlighting: [09-recent-searches.png](screenshots/09-recent-searches.png)
- Pinned companies & stale CIN handling: [10-pinned-companies.png](screenshots/10-pinned-companies.png)

## Known Limitations

- **Synthetic dataset:** Not connected to MCA or any official registry.
- **Browser-local state:** Recent searches and pinned companies persist only in the current browser's `localStorage`; comparison selection is session-scoped.
- **Unvirtualized browse view:** Renders all 600 compact cards on initial load; virtualization is recommended if scaled significantly beyond 600 rows.
- **Lexical/fuzzy matching only:** Heavy phonetic misspellings beyond Fuse score `0.36` return empty (with `Did You Mean` up to `0.45`).
- **Node.js & ESLint notes:** `eslint@9.39.5` is pinned to satisfy `eslint-config-next@16.5.3` peer compatibility despite npm's deprecation notice. Local development used Node `v26.15.1`; `engines.node` allows `>=22.12.0` so hosting platforms can run Node 22.x or 24.x LTS.

## AI Conversations

Genuine, unedited Markdown conversation exports belong in [`ai-chats/`](ai-chats/). See [ai-chats/README.md](ai-chats/README.md).
