# Cloud-kitchen architecture

Status: implementation target · Updated: 2026-11-26

Read the [implementation tutorial](guides/implementation.md) for detailed steps, checkpoints, and testing. This document consolidates the earlier architecture proposals around the tutorial's chosen stack.

## Goals and initial scope

Build a useful self-hosted ordering product and learn distributed systems through real workflows. Start with one deployment per business, supporting multiple brands and kitchen locations. A cart belongs to one brand at one location.

The initial product includes a templated customer website, owner dashboard, KMP customer/kitchen apps, online payments, pickup, and owner-managed delivery. Dedicated riders, shared multi-tenant hosting, and advanced ingredient inventory follow later.

## System overview

```mermaid
flowchart TB
    Web[Next.js storefront and owner dashboard] --> Gateway[NestJS gateway]
    Apps[KMP customer and kitchen apps] --> Gateway
    Identity[Keycloak identity provider] --> Gateway
    Gateway --> Business[Business service]
    Gateway --> Catalog[Catalog service]
    Gateway --> Orders[Orders service]
    Gateway --> Kitchen[Kitchen service]
    Gateway --> Payments[Payments service]
    Orders <--> Broker[RabbitMQ]
    Kitchen <--> Broker
    Payments <--> Broker
    Broker --> Notifications[Notifications service]
    Payments <--> Provider[Payment provider]
```

The identity arrow represents validation of credentials issued by Keycloak; clients perform OIDC login separately. Each backend service has its own PostgreSQL database and credentials. The diagram omits storage and notification providers for readability.

## Ownership and boundaries

| Component | Owns |
|---|---|
| Keycloak | Credentials and authentication sessions |
| Business | Business profile, brands, locations, memberships, location permissions, hours, service areas, storefront configuration |
| Catalog | Items, variants, modifiers, menu publication, prices |
| Orders | Quotes, price/address snapshots, order states, durable workflow coordination |
| Kitchen | Capacity reservations, operational availability, tickets, preparation, handover |
| Payments | Provider sessions, payment/refund attempts, verified outcomes, reconciliation |
| Notifications | Message jobs, attempts, provider results |
| Gateway | Routing, credential validation, request IDs, limits, live streams |

Authentication identifies a person; services enforce resource permissions. A gateway check alone is insufficient. No service reads another service's tables. Share contracts and infrastructure helpers, not ORM entities or business repositories.

## Codebase and framework decisions

- **pnpm/Turborepo monorepo:** `apps/` contains Next.js frontends, `services/` contains independent NestJS applications, `packages/` contains contracts and transport/UI helpers.
- **Gradle workspace under `client/`:** start with a generated KMP application; extract core and feature modules when actual reuse emerges.
- **NestJS throughout the backend:** concentrate on distributed techniques while learning KMP, rather than maintaining multiple backend frameworks.
- **PostgreSQL with parameterized SQL through `pg`:** keep transactions and locking visible. Use versioned SQL migrations and a maintained migration runner.
- **RabbitMQ through an `amqplib` adapter:** explicitly implement confirms, acknowledgements, outbox/inbox, retry limits, and dead letters.
- **Keycloak/OIDC:** use a maintained identity system; Business owns product-specific memberships. Native clients use Authorization Code with PKCE and platform secure storage.
- **Next.js public website and admin:** HTML storefront templates evolve separately from Compose screens. Share API contracts and branding data, not framework-specific UI.
- **Docker Compose first:** independent service images on a single host make self-hosting approachable. This is not a highly available deployment.

The accepted [monorepo](decisions/0001-monorepo.md) and [RabbitMQ](decisions/0002-rabbitmq-over-kafka.md) decisions explain their alternatives. Pin compatible toolchain versions during setup rather than treating this document as a version manifest.

## Orders and recovery

Use HTTP for immediate reads/validation and messages for durable cross-service workflow steps. Orders obtains an authoritative quote from Catalog and applicable Business configuration before accepting checkout. Client-supplied totals are never authoritative.

```mermaid
sequenceDiagram
    participant Customer
    participant Orders
    participant Kitchen
    participant Payments
    Customer->>Orders: Submit quote with idempotency key
    Orders->>Orders: Persist order and outbox atomically
    Orders->>Kitchen: Reserve capacity through RabbitMQ
    Kitchen-->>Orders: Reservation result
    Orders->>Payments: Create payment session
    Payments-->>Customer: Hosted checkout via API response
    Payments-->>Orders: Verified payment success
    Orders->>Kitchen: Request staff acceptance
    alt Accepted
        Kitchen-->>Orders: Accepted, preparing, ready
    else Rejected or expired
        Orders->>Kitchen: Release reservation
        Orders->>Payments: Request refund if paid
    end
```

The diagram abbreviates broker relays and provider callbacks. A customer redirect is not proof of payment. Only a verified provider result or reconciliation establishes the payment outcome.

Persist workflow steps and deadlines; resume work after restart. Keep fulfilment status separate from payment status: a cancelled order can have a pending refund. Late payment success after cancellation starts a refund without reviving the order.

### Reliability rules

1. Write business changes and an outbox message in one local transaction.
2. Publish with confirms and unroutable-message handling; retry unconfirmed work.
3. Record a unique consumer/message inbox entry with the consumer's changes in one transaction.
4. Acknowledge only after commit. Expect duplicates and out-of-order delivery.
5. Enforce state transitions with conditional updates or locks.
6. Use provider idempotency and reconciliation for external effects; SQL cannot roll back a remote charge.
7. Retain failed work for inspection, bounded retries, and controlled replay.

These mechanisms provide evidence-backed recovery, not a blanket exactly-once guarantee.

## Swappable templates and KMP apps

```mermaid
flowchart LR
    Owner[Owner edits draft] --> Config[Validated configuration revision]
    Config --> Publish[Preview and publish]
    Publish --> Minimal[Minimal template]
    Publish --> Bold[Bold template]
    Minimal --> Core[Shared cart and checkout core]
    Bold --> Core
    Core --> API[Same commerce APIs]
```

Templates render typed view models and invoke callbacks. The backend owns prices and checkout rules. Switching templates changes a published configuration reference and preserves carts, menus, customers, and orders. Keep prior revisions for rollback; start with bundled templates rather than executable uploads.

KMP shares models, networking, state, and suitable Compose UI. Platform adapters handle secure storage, system browser, notifications, and deep links. Start Android/desktop early; add iOS with the required Apple build environment. Separately branded app distribution still needs identifiers, signing, and platform release work.

## Production evidence

Small manual checkpoints accompany implementation. The tutorial's final testing campaign covers deterministic rules, real database/broker integration, authorization, browser/native journeys, duplicate requests, concurrent reservations, crash recovery, late payments, refunds, load, backup restoration, and upgrades.

Publish capacity results with hardware, workload, latency percentiles, error rates, and recovery time. A passing test suite supports specific claims; it cannot prove every real-world situation is safe.

Deploy only after the release gates pass. Keep databases/broker private, use HTTPS and least-privilege credentials, collect correlated logs/traces/metrics, alert on stuck orders and refunds, and practice off-host backup restoration. Distributed restores require reconciliation across service state and payment-provider records.
