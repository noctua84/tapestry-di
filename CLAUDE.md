# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

tapestry-di is a lightweight TypeScript dependency injection container library. It provides service registration via factory functions, singleton caching, and circular dependency detection.

## Commands

- `npm test` — run tests once (vitest)
- `npm run test:watch` — run tests in watch mode
- `npm run test:coverage` — run tests with V8 coverage (text, JSON, HTML reporters)
- `npm run biome:check` — lint and format `src/` with auto-fix (Biome)

## Architecture

The library is three files in `src/`:

- **types.ts** — Core type system: `ServiceRegistry` (declaration-merging interface), `ServiceDefinition`, `Container` (interface), `Factory`, `Registry`, `ResolvedServiceType` utility type
- **container.ts** — `Container` class implementing the `Container` interface with `register()`, `set()`, and `get()` methods. Uses a `building` Set for circular dependency detection and an `instances` Map for singleton caching. Both `register()` and `set()` are chainable.
- **registry.ts** — Registry module (currently empty, in development)

## Conventions

- **ES Modules** — `"type": "module"` in package.json, `verbatimModuleSyntax` in tsconfig
- **Strict TypeScript** — `strict: true` plus `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`
- **Biome formatting** — tabs, double quotes, trailing commas everywhere, semicolons as-needed
- **Naming** — camelCase for functions/variables, PascalCase for types, CONSTANT_CASE for top-level constants
- **No `console`** — banned by linter
- **No `any`** — `noExplicitAny` enforced
- **No `@ts-ignore`** — use `@ts-expect-error` with description if needed
- **Max cognitive complexity** — 10 per function
- **Path alias** — `@/` maps to `./src` (configured in vitest and tsconfig)
- **Target** — ESNext, Node.js module resolution (`nodenext`)
