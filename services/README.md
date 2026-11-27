# NestJS services

This folder is one pnpm workspace package (`@kitchen/services`) containing a Nest CLI monorepo. Applications share dependencies and tooling in this folder. Catalog is the default application.

Run from the repository root:

```sh
pnpm install
pnpm --dir services build:catalog
pnpm --dir services build:all
pnpm --dir services test
pnpm --dir services test:e2e
pnpm --dir services typecheck
```

Start applications in separate terminals with distinct ports:

```sh
PORT=3001 pnpm --dir services exec nest start catalog --watch
PORT=3002 pnpm --dir services exec nest start gateway --watch
```

To generate another application, run the CLI from this folder:

```sh
cd services
pnpm exec nest generate app identity
```

The CLI may place newly generated applications under `apps/`. If keeping the flat service layout, update the generated paths in `nest-cli.json` and the application's `tsconfig.app.json`, and add its source/test paths to the shared TypeScript and Vitest configs. Add the application to `build:all` too.

## Local environment

All six backends and both Next.js apps load the repository-root `.env`. For a fresh checkout, run `cp .env.template .env` from the repository root. `.env.example` is also provided for compatibility.

Nest ConfigModule loads `../.env` relative to `services/`. Run backend commands through `pnpm --dir services ...` or from that folder. Both Next configs load `../../.env` relative to their app folders, without overriding shell or app-local values.

Default backend ports: gateway 3000, catalog 3001, order 3002, payment 3003, kitchen 3004, notification 3005. Frontend ports remain in their package scripts: admin 3100, storefront 3200. Individual backend processes accept `PORT` as an override.

`NEXT_PUBLIC_API_URL` is the public gateway URL. Only `NEXT_PUBLIC_` variables should be used in browser code; database and broker credentials remain server-side. Public variables are fixed at frontend build time, so rebuild after changing them. The gateway is still a scaffold, not a proxy to Catalog yet.

Restart dev processes after editing the root `.env`. Root environment files are included in Turbo cache keys. No `.env` inside `services/` is needed.

Catalog is the CLI default, not a parent process. Each application has its own `src/main.ts` and root module.

## Turborepo

From the repository root, `pnpm dev` starts all six backend services plus the admin (3100) and storefront (3200) apps. Each backend has a separate `dev:<name>` task in Turbo’s dashboard. `pnpm build` builds both frontends and all six Nest applications. `pnpm test`, `pnpm test:e2e`, `pnpm typecheck`, and `pnpm lint` run the matching scripts in packages that define them. Nest does not yet have a lint script.

Turbo sees this entire Nest workspace as one package, so backend builds are cached together. To target it, use `pnpm exec turbo run build --filter=@kitchen/services`. To start another Nest application, use `pnpm --dir services exec nest start gateway --watch` (substitute the application name).

Build and unit-test cache keys include local `.env` files. Turbo does not load those files: Nest ConfigModule and the Next.js config loaders do. End-to-end tests are uncached. When adding environment variables used from the shell, declare them in the relevant Turbo task’s `env` (cached tasks) or `passThroughEnv` (development tasks).

Start just Catalog through Turbo with `pnpm exec turbo run dev:catalog --filter=@kitchen/services`. Backend Turbo tasks pass through their service-specific port variables; use the direct Nest command for a generic `PORT` override so a shared override does not cause port conflicts when all services run.
