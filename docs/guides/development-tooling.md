# Development tooling

Formatting and linting are enforced locally before each commit. Run the checks manually before opening a pull request.

## JavaScript and TypeScript

The repository uses root-level Prettier and ESLint 9 flat config. `lint-staged` runs them on staged files only, so legacy files are not rewritten unless they are touched.

| Command             | Purpose                                   |
| ------------------- | ----------------------------------------- |
| `pnpm format`       | Format all supported files with Prettier. |
| `pnpm format:check` | Report files that Prettier would change.  |
| `pnpm lint`         | Run ESLint across the JS/TS workspaces.   |
| `pnpm lint:all`     | Run JS/TS lint and Android/Kotlin lint.   |

## Kotlin and KMP

The `client` Gradle build applies the ktlint Gradle plugin to every subproject. Generated Compose resource sources under `client/**/build/generated` are excluded so that generated code does not fail style checks.

| Command               | Purpose                           |
| --------------------- | --------------------------------- |
| `pnpm format:android` | Run `ktlintFormat` in `client/`.  |
| `pnpm lint:android`   | Run `ktlintCheck` in `client/`.   |
| `pnpm lint:all`       | Run both JS/TS and Kotlin checks. |

Kotlin naming that cannot be auto-corrected, such as `App()` for the Compose entry point, uses a narrow `@Suppress("ktlint:standard:function-naming")` annotation.

## Git hook

Husky is installed through the root `prepare` script. The `.husky/pre-commit` hook runs `pnpm exec lint-staged`, which:

1. formats staged JS/TS/JSON/Markdown/YAML files with Prettier;
2. lints and fixes staged JS/TS files with ESLint;
3. runs `pnpm lint:android` when a Kotlin/KTS file is staged.

`lint-staged` re-stages files it fixes. If a check fails, fix the reported issue and stage the result before committing again.
