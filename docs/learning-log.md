# Learning log

Write 5-10 lines at the end of each milestone: what I built, what I broke, what I now understand.

## 2026-11-27 — Catalog data access with Drizzle
Replaced the raw-`pg` plan with Drizzle over the existing `pg` driver and recorded the choice in ADR-0003. Generated and applied the `menu_items` and composition migrations, then wired a repository, use cases, health endpoints, and validated HTTP routes. Added variants and modifier groups through one transactional `PUT /items/:id/composition` with a row lock and optimistic version check. Stable errors, request IDs, and structured logs are in place, and the OpenAPI contract is now generated from the same Zod schemas that validate requests and describe responses, so a route change cannot silently drift away from its documentation. The restart checkpoint passed: an item and its composition remained after restart, and a negative price was still rejected.

What belongs where: the controller only reads HTTP inputs and returns results. It does not decide business rules or touch the database. Application use cases own the workflow — validation, version checks, transactions, and which repository calls happen in which order. Domain rules stay independent of Nest, and the repository is the only layer that knows Drizzle and SQL.
