# Project documentation

Build an open-source cloud-kitchen product while learning Kotlin Multiplatform and microservices.

## Start here

1. Read the [architecture](architecture.md) for the system boundaries and design choices.
2. Follow the [implementation tutorial](guides/implementation.md) chapter by chapter. It includes the build sequence, manual checkpoints, and the final automated testing campaign.
3. Record what you learn in the [learning log](learning-log.md).
4. Record major choices using the [decision template](decisions/0000-template.md).
5. Use the [development tooling guide](guides/development-tooling.md) for formatting, linting, and the pre-commit hook.

These documents describe the intended implementation, not a claim that all features are built or production-validated.

## Design decisions

- [Use a monorepo](decisions/0001-monorepo.md)
- [Use RabbitMQ](decisions/0002-rabbitmq-over-kafka.md)

## Keeping documentation useful

The architecture explains what and why; the tutorial explains how and in what order. Keep them aligned when decisions change. The tutorial is also the roadmap, so there is no separate milestone document to maintain.

Create toolchain records, test scenarios, performance reports, and operational runbooks when implementation produces their actual content. Avoid empty placeholder folders.

The older pizza-specific architecture, roadmap, and intermediate cloud-kitchen proposal have been consolidated into the current architecture and tutorial. The current stack is NestJS, PostgreSQL, RabbitMQ, Keycloak, Next.js, and KMP.
