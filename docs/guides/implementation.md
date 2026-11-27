# Build a cloud-kitchen platform while learning KMP and microservices

Updated: 2026-11-27. Audience: a developer building their first serious distributed product.

This is a guided implementation tutorial, not a generated working application. Work through one chapter at a time. The goal is a self-hostable product an owner can brand, populate with food, and use to receive and fulfil orders.

## 1. The route we will take

Build a small working product first, then add distributed reliability, payments, templates, and operational maturity. Start learning KMP as soon as the menu API works, rather than postponing apps until the backend is complete.

You can reserve the full automated testing campaign for the final chapters. During development, still compile, run migrations, and perform the small manual checkpoint at the end of each chapter. Keep a list of scenarios for the final suite. Local fake payments are fine while learning; production launch waits for the final release gates.

### Stack for this tutorial

| Part                               | Choice                                                       | What it teaches                                                |
| ---------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------- |
| Monorepo                           | pnpm workspaces + Turborepo; Gradle for Kotlin               | Coordinated changes without sharing service internals          |
| Backend services                   | NestJS + TypeScript throughout                               | Dependency injection, clean boundaries, HTTP APIs, workers     |
| Database                           | PostgreSQL; one database and user per service                | Transactions, constraints, migrations, isolation               |
| Data access                        | Drizzle ORM over `pg`; generated SQL migrations              | Typed queries without hiding SQL, transactions, or constraints |
| Messaging                          | RabbitMQ through `amqplib` wrapped in Nest providers         | Publisher confirms, acknowledgements, routing, retries         |
| Apps                               | KMP + Compose Multiplatform + Ktor client                    | Shared logic/UI and native platform integration                |
| Public website and owner dashboard | Next.js + TypeScript                                         | Server-rendered storefront and browser administration          |
| Authentication                     | Keycloak using OIDC Authorization Code + PKCE                | Standards-based identity and resource authorization            |
| Local/initial hosting              | Docker Compose; HTTPS reverse proxy                          | Reproducible deployment and operating services                 |
| Final tests                        | Jest, Supertest, Testcontainers, Playwright, kotlin.test, k6 | Behavior, integration, UI, failures, and measured capacity     |

These are choices suited to this learning path, not universal winners. This tutorial standardizes the backend on NestJS and PostgreSQL, as described in the [architecture](../architecture.md). You asked for the freedom to start fresh: learn distributed techniques before adding Python/Hono framework differences. Direct SQL makes transactions and locking visible. Managed identity avoids turning the project into a password-security implementation exercise.

The architecture and this tutorial use the same stack. Earlier polyglot plans and the custom Identity service have been superseded. Keycloak owns credentials; a small Business service owns profiles, staff memberships, roles, and location scope. Authentication identifies the person; authorization decides what that person can do.

This guide describes the target implementation; consult the repository for what is currently built.

## 2. Know the boundaries before writing code

- **Business:** business profile, brands, locations, staff memberships, published storefront configuration.
- **Catalog:** menu items, variants, modifier groups, prices, and menu publication.
- **Orders:** quotes, orders, immutable price/address snapshots, and the durable workflow coordinator.
- **Kitchen:** capacity reservations, operational availability, tickets, preparation and handover.
- **Payments:** provider sessions, attempts, verified callbacks, reconciliation, refunds.
- **Notifications:** jobs, delivery attempts, provider adapters.
- **Gateway:** authenticated routing, request IDs, limits, live status streams. No checkout logic.
- **Delivery:** later; rider assignment and completion. Manual delivery is enough initially.

One deployment serves one business, possibly with several brands and locations. A cart belongs to one brand at one location. Never join another service's database. Store external IDs or snapshots and communicate through APIs/messages.

Create these directories as they are needed:

```text
apps/storefront/               # Public Next.js app
apps/admin/                    # Owner Next.js app
client/                       # Separate Gradle workspace
  composeApp/                 # Start with one customer app
  iosApp/                     # Apple shell when added
services/
  gateway/
  business/
  catalog/
  orders/
  kitchen/
  payments/
  notifications/
packages/
  contracts/                  # HTTP/message schemas, generated types
  messaging/                  # Connection/retry plumbing only
  observability/
  storefront-core/
  templates-minimal/
  templates-bold/
infra/
  compose.yaml
  postgres/
  identity/
  proxy/
docs/
  decisions/
  learning-log.md
  test-scenarios.md
tests/
  e2e/
  failure/
  load/
```

A separate process and database owner make a service boundary meaningful. A folder alone does not.

## 3. Chapter 0 — Start clean and pin your tools

**Learn:** repeatable environments.

1. Keep the old repository intact. Create a new sibling directory if you want a fresh start.
2. Install Git, Docker with Compose, a supported Node LTS, pnpm, Android Studio, and the JDK required by the selected Kotlin/Android toolchain.
3. Create the KMP project using the official wizard/IDE workflow. Select Android and desktop first. Add iOS when a macOS/Xcode machine is available.
4. Record exact tested versions in `docs/toolchain.md`. Commit the pnpm lockfile, Gradle wrapper, and Gradle version catalog. Pin container image versions rather than relying on `latest`.
5. Initialize Git and a root private `package.json`; set the exact `packageManager` version you installed.

From the new repository root:

```sh
mkdir -p apps services packages infra docs/decisions tests
pnpm init
pnpm add -Dw turbo
```

Create `pnpm-workspace.yaml`:

```yaml
packages:
  - 'apps/*'
  - 'services/*'
  - 'packages/*'
```

Add a `turbo.json` with `build` depending on `^build`, build outputs for each framework, and `dev` marked persistent with caching disabled. Add root scripts that invoke Turbo. Kotlin stays under Gradle: do not expect pnpm to compile Kotlin automatically.

Create `.env.example` containing names and safe placeholders. Ignore `.env`, local credentials, build outputs, and signing files. Never put actual secrets in example files.

**Checkpoint:** `pnpm --version`, `docker compose version`, and `client/gradlew tasks` work. A new clone can install the pinned dependencies.

**Write down:** Which tool builds which part of the repository?

## 4. Chapter 1 — Run the infrastructure

**Learn:** networking, persistence, and database ownership.

1. Add PostgreSQL, RabbitMQ with management UI, and Keycloak to `infra/compose.yaml`. Give them health checks and named volumes. Keycloak has its own database/user.
2. Bind development management ports to loopback. Production will expose only the HTTPS entry point.
3. Bootstrap separate databases/users for Business, Catalog, Orders, Kitchen, Payments, and Notifications. Each application receives only its own credentials.
4. Add a dedicated migration command per service. Store ordered SQL files and an applied-migration ledger; use a maintained migration runner with locking rather than inventing concurrent migration coordination.
5. Seed one business, one brand, one location, and a demo identity realm using repeatable scripts. Avoid making application boot depend on destructive reseeding.

Run from the repository root once the Compose file exists:

```sh
docker compose -f infra/compose.yaml up -d
docker compose -f infra/compose.yaml ps
```

A container connects to another container using its Compose service name. Your laptop connects through a published localhost port. They are different network contexts.

**Checkpoint:** restart PostgreSQL and confirm seeded data remains. Attempt to read the Orders database with Catalog credentials; access must fail.

**Write down:** Why can six service databases initially share one PostgreSQL server?

## 5. Chapter 2 — Build your first API: Catalog

**Learn:** request validation, SQL, layers, and migrations.

Use the Nest CLI to scaffold only Catalog first. Run the generator from `services/`, choose pnpm, and skip nested Git initialization. Make it a workspace package named `@kitchen/catalog`. Use the generated supported scripts and pin the CLI/dependencies after generation.

Arrange it like this:

```text
src/
  transport/http/             # Controllers and request DTOs
  application/                # CreateItem, PublishMenu, GetMenu
  domain/                     # Validation rules independent of Nest
  infrastructure/             # pg pool and repositories
  main.ts
migrations/
tests/
```

Build in this order:

1. Define `menu_items` as a Drizzle `pgTable` in TypeScript: ID, brand ID, name, description, currency, price in minor units, published flag, version, timestamps. Generate the SQL migration with `drizzle-kit` and read it before applying.
2. Repository methods use Drizzle's typed queries, plus `sql` expressions for explicit updates. Drizzle uses `pg` parameterization underneath; never concatenate request values into SQL.
3. `GET /healthz` for process liveness and `GET /readyz` for database readiness.
4. `POST /items`, `PATCH /items/:id`, and `GET /menu?brandId=...`.
5. Global input validation, stable error responses, request IDs, and structured logs.
6. Add variants and modifier groups only after plain items work.

Migrations live in `services/catalog/drizzle`. Generate them with `pnpm --filter @kitchen/services generate:catalog` and apply them with `pnpm --filter @kitchen/services migrate:catalog`; run migrations as a release step rather than at service boot when more than one instance may start.

Use integer minor units: INR 149.00 is `14900`, never `149.00` in floating-point arithmetic. Choose bounded numeric storage/types and validate overflow; JavaScript numbers do not represent arbitrary-size integers exactly.

Example public DTO:

```json
{
  "id": "a0b30b1d-3108-4aba-af19-71a321b17159",
  "name": "Paneer bowl",
  "priceMinor": 14900,
  "currency": "INR"
}
```

Catalog item IDs are UUIDs. The OpenAPI document served by the service shows `format: uuid` and a UUID example for every `/items/{id}` path parameter and for IDs in responses. The Swagger UI example comes from `itemIdExample`, shared by the Zod schema and the explicit `@ApiParam` decorators, so the UI cannot fall back to an older string placeholder. The HTTP layer rejects a non-UUID `/items/{id}` with `400 VALIDATION_ERROR` before it reaches a use case.

Document the HTTP contract in OpenAPI and validate request/response examples. Clients should not receive database entities directly. The Nest controllers validate requests with Zod, and Zod 4 exposes Standard JSON Schema, so the live Swagger document is derived from those schemas plus the response schemas in `services/catalog/src/transport/http/dto/response.schemas.ts`. Add examples with Zod's `.meta({ examples: [...] })`; they land in the served schema under `examples`. The controller declares `@ApiBody`, `@ApiParam`, and `@ApiQuery` explicitly so document generation does not depend on a runner emitting decorator metadata. Zod emits reusable schemas as JSON Schema `definitions`, but Swagger UI resolves `$ref` against the document root, so `patchDocumentOnRequest` moves them into `components.schemas` and rewrites references. In non-production environments the service serves Swagger UI at `/`; download the current contract from `/openapi.json` or `/openapi.yaml` when a client generator needs it.

**Checkpoint:** create an item, restart the service, fetch it, and reject a negative price. Keep mutation routes local until authentication is wired in Chapter 4.

**Write down:** What belongs in a controller versus an application use case?

## 6. Chapter 3 — Learn KMP by displaying the menu

**Learn:** common code, platform source sets, coroutines, state, and Compose.

Start from the generated Android/desktop project in `client/`. Keep its working Gradle structure rather than copying an old dependency version list from a blog.

1. Run the generated screen on desktop, then Android before changing anything.
2. In `commonMain`, add a serializable `MenuItemDto`, a `MenuRepository` interface, and a Ktor implementation.
3. Configure Ktor JSON serialization and platform engines using the matching official setup. Common code defines behavior; platform code supplies the engine/environment.
4. Expose menu state using `StateFlow`. Start with `Loading`, `Content(items)`, and `Error(message)`.
5. Render a `LazyColumn`; add loading, empty, failure, and retry states.
6. Trigger fetching in a lifecycle-aware view model. Do not start a network request directly inside every composable recomposition.
7. Inject the API base URL per platform/build variant.

Conceptual Kotlin model:

```kotlin
@Serializable
data class MenuItemDto(
    val id: String,
    val name: String,
    val priceMinor: Long,
    val currency: String,
)

sealed interface MenuUiState {
    data object Loading : MenuUiState
    data class Content(val items: List<MenuItemDto>) : MenuUiState
    data class Error(val message: String) : MenuUiState
}
```

Add the appropriate serialization imports/plugin in the generated project; this snippet is a model, not a complete standalone app.

Android emulator localhost is the emulator itself; a typical host-machine address is `10.0.2.2`. A physical phone needs a reachable development host address. Use debug-only local HTTP exceptions if necessary; production uses HTTPS.

**Checkpoint:** the same common screen displays real API data on Android and desktop. Stop Catalog and show a useful retry screen instead of a crash.

**Write down:** Which code lives in `commonMain`, and why do platform engines differ?

## 7. Chapter 4 — Business setup and authentication

**Learn:** OIDC, identity versus permissions, and scoped authorization.

1. Create Business with business, brand, location, and staff membership migrations.
2. Configure Keycloak clients separately for the browser applications and native application. Native/public clients must not carry a client secret.
3. Use Authorization Code with PKCE through a system browser for native login. Register exact redirect URLs and handle the callback through a platform adapter.
4. For web, use a server-side session integration and secure HttpOnly cookies. Protect cookie-authenticated mutations against CSRF.
5. Validate access token signature, issuer, audience, and expiry in the API. Support signing-key rotation.
6. Map the identity subject to Business memberships. Enforce role and location permissions inside each service, not just in the gateway UI.
7. Add an authenticated gateway route to Catalog and remove public direct access to backend services.

Start with owner, kitchen staff, and customer roles. A customer can access only their orders. Staff can act only within their assigned location. Bootstrap the first owner through a one-time administrative setup flow; public signup must never grant owner permissions.

Store native refresh credentials in platform secure storage. Do not log tokens. Logout clears local credentials; role changes must have a documented propagation strategy rather than living indefinitely in cached permissions.

**Checkpoint:** an owner can add an item, a customer receives 403, and an unauthenticated request receives 401.

**Write down:** Why does hiding an admin button not secure an API?

## 8. Chapter 5 — Cart and authoritative quotes

**Learn:** client convenience versus server authority.

1. Add shared KMP cart state: item ID, variant ID, modifier IDs, quantity.
2. Persist the cart locally so restarting the app preserves it. Keep persistence behind an interface; add a database library only when a simple local representation is insufficient.
3. Create Orders and `POST /quotes`. It calls Catalog with a deadline to validate selected items and calculate current prices.
4. Read applicable delivery/hours/fee configuration from Business through an explicit API. Do not reach into its database.
5. Persist a quote with total, currency, line breakdown, configuration versions, expiry, and customer/brand/location scope.
6. Show the final quote to the user before payment. If it expires or changes, request reconfirmation.

The app never submits an authoritative total. It submits selections. The server calculates the amount. A quote snapshots commercial terms; Kitchen still checks operational fulfilment availability.

**Checkpoint:** modifying a request to claim a one-rupee total cannot change server pricing. Changing location requires rebuilding the cart explicitly.

**Write down:** Why is a historical order line a snapshot rather than a live menu reference?

## 9. Chapter 6 — Create orders safely

**Learn:** transactions and idempotency.

Create tables for orders, order lines, idempotency records, and outbox messages. Store order status and payment status separately.

Implement `POST /orders`:

1. Require an idempotency key and a valid quote reference.
2. Scope the key to the authenticated actor and operation. Save a canonical request fingerprint.
3. In one database transaction, claim the key, validate quote ownership/expiry, create order/line snapshots, and insert an outbox command requesting kitchen capacity.
4. Return the stored order ID/status. A repeated identical request returns that same result. Reusing a key for different input returns a conflict.
5. Enforce uniqueness in PostgreSQL, not only through a preliminary SELECT. Concurrent retries must converge on one result.

Illustrative transaction shape:

```ts
const db = await pool.connect();
try {
  await db.query('BEGIN');
  // Claim idempotency key with a UNIQUE constraint.
  // Insert order and lines using parameterized SQL.
  // Insert the reserve-capacity command into outbox.
  await db.query('COMMIT');
} catch (error) {
  await db.query('ROLLBACK');
  throw error;
} finally {
  db.release();
}
```

Use the same checked-out connection for every query in a transaction. Do not perform external provider calls while holding this transaction open. The omitted SQL/duplicate branch must be implemented before this is a working endpoint.

**Checkpoint:** click checkout twice using the same key and see one order. Restart Orders and fetch the persisted order.

**Write down:** What race remains if you check for duplicates without a unique constraint?

## 10. Chapter 7 — RabbitMQ, outbox, and Kitchen

**Learn:** durable messages and safe redelivery.

An event says something happened (`kitchen.capacity-reserved.v1`). A command asks one service to do something (`kitchen.reserve-capacity.v1`). Define JSON Schemas before implementing consumers.

Each envelope contains message ID, type/version, occurrence time, business scope, correlation/order ID, causation ID, and payload. Do not include unnecessary customer personal data.

Implement in this order:

1. Durable command/event exchanges and one queue per consumer concern.
2. Outbox publisher: claim a bounded batch with a recoverable lease, publish persistent messages using confirm channels, handle unroutable returns, and mark published only after confirmation.
3. Release/expire the lease after failures so another worker can retry. Do not mark a message sent before the broker accepts it.
4. Kitchen consumer with manual acknowledgements.
5. In one Kitchen transaction, insert a unique inbox record, reserve capacity with a conditional update/lock, create/update the ticket, and insert a result event into its outbox.
6. Acknowledge after commit. A duplicate inbox ID means the previous committed result already exists.
7. Retry transient errors with bounded delays; send exhausted/invalid messages to a dead-letter queue with an owner-visible alert.

A publisher may crash after sending but before recording confirmation. Therefore duplicates are normal. The inbox protects local effects, while payment-provider idempotency will protect external effects.

Build a small kitchen view in the existing app first. Later create separate customer/kitchen entry points and extract common modules once actual reuse is visible.

**Checkpoint:** stop RabbitMQ, submit an order, and observe a pending outbox entry. Restart RabbitMQ and see one kitchen reservation. Do not show the customer a confirmed order while the reservation is pending.

**Write down:** Why is a publisher confirmation different from a consumer acknowledgement?

## 11. Chapter 8 — Coordinate the order saga

**Learn:** persistent workflows and compensation.

A saga tracks steps across independently committed services. Orders is the coordinator. No single SQL transaction spans Orders, Kitchen, and Payments.

Implement this policy:

1. Reserve kitchen capacity.
2. Create payment session and collect payment.
3. Ask kitchen staff to accept the paid ticket.
4. On acceptance: confirmed → preparing → ready → handed over/completed.
5. On rejection/expiry: cancel, release capacity, and refund if payment succeeded.

Store the current step, deadline, revision, and relevant references. A database-backed scheduler resumes expired/pending work after a restart. Conditional state updates prevent two handlers from advancing the same revision incorrectly.

Keep `CANCELLED` separate from payment `REFUND_PENDING`. A refund command being sent does not mean money has been returned.

Start with a clearly labeled fake Payment adapter locally. Exercise success, failure, late success, and refund failure before integrating a real provider.

**Checkpoint:** restart Orders midway through the workflow and let it resume. A late payment success after cancellation starts a refund and never revives the order.

**Write down:** How does compensation differ from rolling back a database transaction?

## 12. Chapter 9 — Real payments and reconciliation

**Learn:** side effects you cannot transact with your database.

Choose one payment provider supported in the intended launch region. Use its current official SDK and sandbox; provider-specific signatures and state transitions must follow its documentation.

1. Persist an attempt with a stable operation ID before contacting the provider.
2. Use that ID as the provider idempotency key where supported.
3. Persist the provider session/reference and expose only client-safe checkout data.
4. Verify webhooks against the raw request body and deduplicate provider event IDs.
5. Check provider account, order reference, currency, and amount before accepting success.
6. Publish payment outcomes through the outbox.
7. Reconcile ambiguous timeouts by querying the provider using stored references. Do not retry an uncertain charge blindly.
8. Implement refund attempts, retry limits, reconciliation, and manual intervention visibility.

Hosted checkout reduces the payment data handled by your application. The browser success redirect is a navigation signal, not evidence of payment.

**Checkpoint:** a repeated sandbox callback changes the payment once. An invalid signature is rejected. A simulated timeout leaves a reconcilable attempt rather than an unexplained failure.

**Write down:** What should happen if the provider charged the customer but your response timed out?

## 13. Chapter 10 — Website, templates, and owner onboarding

**Learn:** extending presentation without duplicating commerce rules.

Create `apps/storefront` and `apps/admin` using the current Next.js generator. Integrate them as pnpm workspace packages. Render public menu content on the server; use client components for interactive cart behavior.

Build one template first:

1. Home page, menu, item customization, cart, shared checkout, tracking.
2. A typed template interface with normalized data and callbacks.
3. Shared storefront core for cart state and API access.
4. Branding tokens for colors, typography, and assets.
5. A second template with a genuinely different layout using the same interface.

Business stores a schema-validated draft configuration and immutable published revisions. Owner flow: edit → preview → publish → optionally revert. Use bundled templates initially; arbitrary uploaded executable code is outside scope.

Cache public responses by brand/location/config revision. Never cache customer-private responses as public content. Persist cart separately from template components so switching templates preserves it.

Owner onboarding collects business details, brand/location, operating hours, service area, menu, assets, payment settings, and a test order. Explain provider/hosting costs separately from the open-source software.

**Checkpoint:** switch templates with a populated cart, complete checkout, and open an existing tracking link. All use the same underlying data.

**Write down:** Which changes require a template release versus only a configuration update?

## 14. Chapter 11 — Live updates and notifications

**Learn:** eventual consistency and reconnect recovery.

1. Add Notifications as an independent consumer. Notification failures must not block orders.
2. Store jobs/attempts and stable provider operation references. Retry with limits and inspect failed jobs.
3. Add authenticated SSE through the gateway for order/kitchen updates.
4. Give each gateway replica its own subscription for its connected clients.
5. Check business, location, role, and order ownership before delivering each update.
6. Send revisions with updates. On reconnect, establish/buffer subscription, fetch the authoritative snapshot, and apply only newer revisions. Periodic resync covers missed notifications.
7. Fall back to bounded polling when streaming is unavailable.

SSE is a convenience for freshness; the database-backed order API is the source of truth. Native background notifications require separate platform integration and do not replace reconnect synchronization.

**Checkpoint:** disconnect a customer while staff marks food ready; reconnect and show the correct state without replaying old transitions incorrectly.

**Write down:** Why is a live stream not an order-history database?

## 15. Chapter 12 — Make the KMP app a real product

**Learn:** product/module boundaries and platform integration.

Now split proven shared code into core networking, models, storage, and design-system modules. Extract menu, cart, checkout, tracking, and kitchen-queue features. Customer and kitchen apps depend only on their features.

Add, in order:

1. Navigation and lifecycle-aware screen state.
2. Secure login refresh and expired-session handling.
3. Offline cached menu with visible freshness; checkout always requires authoritative online validation.
4. Durable local cart and explicit handling of unavailable items.
5. Deep links to tracking and hosted payment return handling.
6. Accessibility labels, text scaling, keyboard support on desktop, and useful error messages.
7. iOS shell/build on macOS with Xcode; validate network, storage, redirects, and lifecycle behavior there.
8. Signed release builds and platform-specific distribution configuration.

Share business logic and suitable UI. Use platform adapters for secure storage, notifications, system browser, and payment integrations. Do not force every platform API into common code.

**Checkpoint:** Android and desktop complete the same workflow; later iOS does too. App restart during payment returns to the server's current order state.

**Write down:** What is shared source code, and what still needs separate platform testing?

## 16. Chapter 13 — Deployment and visibility

**Learn:** operating the system rather than merely running it.

1. Give each service a production image, graceful shutdown, and readiness/liveness endpoints.
2. Compose the applications with an HTTPS reverse proxy. Publish only approved public routes.
3. Add structured logs, correlation IDs across HTTP/messages, OpenTelemetry traces, and metrics.
4. Monitor order age, outbox lag, queue depth, dead letters, failed refunds, and readiness failures.
5. Add encrypted off-host backups for all databases, assets, and configuration.
6. Document a distributed restore/reconciliation procedure; restoring one database independently can create inconsistencies.
7. Implement backward-compatible migrations and separate image rollback from schema rollback.
8. Configure secrets, least-privilege identities, dependency updates, and audit records.

A single-host installation is useful but has a single failure domain. Do not call it highly available. Add multiple hosts/replication only after measuring need and practicing recovery.

**Checkpoint:** follow your installation guide on a clean machine. Record every undocumented manual step and remove it through code or documentation.

**Write down:** Which failures can this deployment survive, and which require restore?

## 17. Chapter 14 — The final automated testing campaign

This is where you now implement the full suite accumulated in `docs/test-scenarios.md`. Tests provide evidence for defined conditions; they cannot prove the product handles every real-world situation.

### Step A: deterministic business behavior

Use Jest for backend domain tests and `kotlin.test` for shared app logic. Cover integer totals, modifiers, quantities, quote expiry, allowed transitions, and client loading/error states. Inject clocks and provider adapters so tests are repeatable.

### Step B: real database and broker integration

Use Testcontainers with actual PostgreSQL and RabbitMQ. Run migrations into clean instances. Do not replace transaction/locking behavior with mocks.

| Scenario                                           | Required assertion                                        |
| -------------------------------------------------- | --------------------------------------------------------- |
| 20 concurrent submissions with one idempotency key | Exactly one order; identical result returned to callers   |
| Same key, different body                           | Conflict; original order unchanged                        |
| Concurrent reservations exceeding capacity         | Successful reservations never exceed configured capacity  |
| Duplicate delivery of one message                  | One committed business effect                             |
| Crash after DB commit, before acknowledgement      | Redelivery produces no duplicate effect                   |
| Broker down during order creation                  | Order/outbox persist; workflow completes after recovery   |
| Publisher crashes after broker confirm             | Duplicate publish is harmless                             |
| Invalid or exhausted message                       | Dead-letter record exists and alert is observable         |
| Payment success after cancellation                 | Order remains cancelled; refund attempt is durable        |
| Provider timeout after accepting charge            | Reconciliation resolves one charge without blind retry    |
| Duplicate refund command                           | One refund operation/reference                            |
| Two staff actions race                             | One valid state transition wins; stale action is rejected |

For crash boundaries, add test-only failpoints enabled only in test builds/environments. Synchronize on committed state/log signals instead of arbitrary sleeps. Each test uses isolated identifiers and cleans up resources.

### Step C: HTTP and authorization

Use Supertest against running applications. Check schemas, malformed input, expired tokens, wrong audiences, role/location restrictions, order ownership, rate limiting, CSRF where applicable, and webhook verification.

### Step D: user journeys

Use Playwright for owner onboarding, both templates, ordering, staff acceptance, and tracking. Use Kotlin shared tests plus platform UI/instrumentation tests for native behavior; browser tests do not validate Android/iOS apps.

Exercise empty menus, unavailable items, slow networks, app/background transitions, expired sessions, interrupted payments, and restart recovery. Use the provider sandbox for a small integration suite and deterministic provider simulators for exhaustive failures.

### Step E: load and recovery

Use k6 against a stated environment. Define a realistic traffic mix: browsing dominates, checkout is less frequent, and live clients remain connected. Increase load gradually, then test bursts and sustained operation.

Record CPU/RAM, database connections, catalog size, concurrent clients, duration, request rate, p50/p95/p99 latency, error rates, outbox age, queue depth, and recovery time. Define SLOs before declaring a pass; initial targets are hypotheses to validate with pilot owners.

During a separate fault run, restart a consumer, interrupt broker access, and add provider latency. Assert correctness as well as availability: no duplicate charges, no missing committed orders, no oversold capacity, and eventual resolution of recoverable pending work. Reconcile with provider records for payment assertions.

### Step F: recovery and upgrades

Restore backups into a separate clean environment. Reconcile orders, payment attempts, reservations, and retained outbox/inbox records. Measure actual data loss window and recovery time. Upgrade from the previous release and practice application rollback with compatible schemas.

### Step G: release gate

- [ ] Core ordering and both templates pass end-to-end tests.
- [ ] Android and supported desktop/iOS targets pass their release checks.
- [ ] Security and cross-scope authorization checks pass.
- [ ] Duplicate, late, lost-connection, timeout, and crash scenarios pass.
- [ ] Load report states the measured capacity and its limits.
- [ ] Backup restore and upgrade/rollback drills pass.
- [ ] Alerts and owner runbooks explain actionable failures.
- [ ] Installation works from a clean environment.
- [ ] License, contribution guide, security reporting, supported versions, and redistribution rights for assets are documented.

Only after these gates should you describe a release as ready for a production pilot. Pilot with limited traffic, observe behavior, and address findings before expanding.

## 18. How to work through each chapter

Use this loop: read the concept → write the API/data contract → implement the smallest working path → run the checkpoint → record failure scenarios → commit a working milestone.

In your learning log, answer: what changed, why this boundary exists, what failed, how you recovered, and what evidence you have. Do not advance because a date on a roadmap passed. Advance when you can explain and demonstrate the checkpoint.

Keep a decision record whenever changing a major choice: context, decision, alternatives, consequences. Avoid introducing Kubernetes, Redis, another backend language, or another database until you can name the specific problem it solves.

## 19. Official references to use while implementing

Use the documentation matching your pinned versions. This guide supplies the sequence and design; the linked guides supply exact framework setup and API details.

- [KMP quickstart](https://kotlinlang.org/docs/multiplatform/quickstart.html): generated project and toolchain setup.
- [Ktor with KMP](https://ktor.io/docs/full-stack-development-with-kotlin-multiplatform.html): shared networking and platform engines.
- [NestJS documentation](https://docs.nestjs.com/): modules, controllers, providers, validation, and testing.
- [NestJS Drizzle integration](https://docs.nestjs.com/data/drizzle): injecting the database and managing its lifecycle.
- [Drizzle ORM](https://orm.drizzle.team/docs/overview): schema, query builder, and migrations.
- [node-postgres transactions](https://node-postgres.com/features/transactions): transaction connection handling.
- [RabbitMQ confirms](https://www.rabbitmq.com/docs/confirms): publisher confirms versus consumer acknowledgements.
- [RabbitMQ reliability](https://www.rabbitmq.com/docs/reliability): recovery and duplicate handling.
- [Keycloak securing applications](https://www.keycloak.org/securing-apps/overview): OIDC client integration.
- [Next.js server and client components](https://nextjs.org/docs/app/getting-started/server-and-client-components): storefront rendering boundaries.
- [Testcontainers for Node.js](https://node.testcontainers.org/): real infrastructure in integration tests.
- [Playwright documentation](https://playwright.dev/docs/intro): browser journeys.
- [k6 documentation](https://grafana.com/docs/k6/latest/): load scenarios, thresholds, and reports.
