# ADR-0001: Use a monorepo
- Status: accepted
## Context
Independent backend services, web applications, KMP applications, and shared contracts, built by one person while learning.
## Decision
One repo: pnpm workspaces + Turborepo for TypeScript services and web applications, and Gradle for Kotlin Multiplatform applications. Each service keeps its own data ownership and deployment boundary.

Updated 2026-11-26 to match the NestJS-based implementation tutorial; the earlier Python/uv workspace plan is superseded.
## Alternatives considered
- Repo per service: more realistic for large orgs, but contract changes need cross-repo PRs; too slow for learning.
## Consequences
Atomic cross-service changes and one clone. CI must use path filters to build only what changed.
