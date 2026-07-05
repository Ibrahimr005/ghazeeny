# Plugin Inventory — Ghazeeny Loop

Discovered from the active Claude Code session (installed plugins + MCP servers).

| Plugin / Server | Location | Capabilities | Used For (this loop) |
|---|---|---|---|
| everything-claude-code | plugin (agents + skills) | 60+ specialist agents (planner, architect, code-reviewer, security-reviewer, typescript-reviewer, database-reviewer, tdd-guide, e2e-runner, build-error-resolver, refactor-cleaner), 200+ skills | Maps to all 7 required loop roles (see GHAZEENY_STATE.json → agents_assigned) |
| superpowers | plugin (skills) | brainstorming, TDD, systematic-debugging, verification-before-completion, writing-plans | Test-first discipline for meal validator + workout engine |
| Supabase MCP | mcp server `db243e2a…` | list_tables, apply_migration, execute_sql, deploy_edge_function, get_advisors, generate_typescript_types | DB migrations + food seeding + search verification (replaces the spec's Prisma assumption) |
| GitHub MCP | mcp server (everything-claude-code) | PRs, issues, code search, file push | Commits / PR at end of loop |
| context7 MCP | mcp server (everything-claude-code) | up-to-date library docs | API/behaviour confirmation before implementing |
| exa MCP | mcp server (everything-claude-code) | web search + fetch | Research fallback (Egyptian food/nutrition references) |
| playwright MCP | mcp server | browser automation | E2E of tracking UI (adapted: RN → jest/component tests) |
| graphify | skill + graphify-out/ | code knowledge graph (graph.json, GRAPH_REPORT.md) | Fast codebase lookup during meal/workout wiring |
| Figma MCP | mcp server `154ec911…` | design-to-code, screenshots | Optional: tracking-UI design reference |

## Stack reality vs. loop spec

The loop spec's verification commands assume a generic Node/Prisma web app. This project is **Expo (React Native) + Supabase Postgres + jest**. Adaptations applied in GHAZEENY_STATE.json:

- DB layer = **Supabase Postgres via MCP `apply_migration`/`execute_sql`** (not Prisma).
- Tests = **jest** (`npm test`); no separate `test:integration` / `test:e2e` / `lint` / `build` scripts exist. Those criteria are re-mapped to: jest suites, `tsc --noEmit` (typecheck), and Expo bundling as the "build" proxy.
- Data source = **Open Food Facts public API** (ToS-clean, zero-cost) instead of scraping bot-protected commercial supermarket SPAs.
