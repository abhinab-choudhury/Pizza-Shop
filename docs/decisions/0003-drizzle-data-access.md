# ADR-0003: Drizzle over pg for service data access
- Status: accepted
- Date: 2026-11-27

## Context
Chapter 2 originally specified raw `pg` queries so transactions, constraints, and locking stay visible. The Catalog service now needs typed schemas and generated migrations, while later chapters still depend on explicit SQL behavior for idempotency, outbox records, and saga state.

## Decision
Use Drizzle ORM with the existing `pg` driver, `@nestjs/drizzle` for Nest injection and connection lifecycle, and `drizzle-kit` for generated SQL migrations. Keep queries in repositories; use Drizzle's query builder and `sql` expressions rather than string concatenation.

## Alternatives considered
- Raw `pg` SQL: maximum visibility and no abstraction, but schema and query types are repeated by hand.
- TypeORM: entity/repository conventions fit Nest, but `save()` and relation lazy loading hide writes and reads that later chapters need to control precisely.
- Prisma: strong schema/codegen workflow, but the query engine and generated client hide more of the SQL and transaction behavior this learning path is meant to teach. Its npm `latest` is also in an 8.0 release-candidate transition.

## Consequences
The schema is typed in one place and migrations are generated from it; generated SQL must still be read before it is committed. Transactions remain explicit and raw SQL remains available for locks and conditional updates. A `drizzle-kit push` workflow is avoided because it can alter data-bearing databases without a reviewed migration.
