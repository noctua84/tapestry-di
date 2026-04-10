# tapestry-di

Lightweight TypeScript dependency injection container. Define registries, wire dependencies, done.

## Install

```bash
npm install tapestry-di
```

## Quick Start

```typescript
import { containerRegistry, type Registry } from "tapestry-di"

const appRegistry: Registry = (container) => {
  container
    .register("logger", () => new Logger(), true)
    .register("userService", () => new UserService(container.get("logger")))
}

const container = containerRegistry([appRegistry])

const logger = container.get("logger")
```

## Core Concepts

### Container

The container stores service definitions and resolves them on demand.

```typescript
import { Container } from "tapestry-di"

const container = new Container()

// Register a transient service (new instance every time)
container.register("mailer", () => new Mailer())

// Register a singleton (cached after first resolution)
container.register("db", () => new Database("postgres://localhost"), true)

// Set a pre-built instance directly
container.set("config", { port: 3000, env: "production" })

// Resolve a service
const db = container.get("db")
```

### Registries

A registry is a function that registers a group of related services on the container. This is the recommended way to organize dependencies.

```typescript
import { containerRegistry, type Registry } from "tapestry-di"

const coreRegistry: Registry = (container) => {
  container
    .register("logger", () => new Logger(), true)
    .register("config", () => loadConfig(), true)
}

const dataRegistry: Registry = (container) => {
  container.register(
    "db",
    () => new Database(container.get("config").connectionString),
    true,
  )
}

const httpRegistry: Registry = (container) => {
  container.register("server", () =>
    new Server({
      logger: container.get("logger"),
      db: container.get("db"),
      port: container.get("config").port,
    }),
  )
}

// Wire everything together
const container = containerRegistry([coreRegistry, dataRegistry, httpRegistry])
const server = container.get("server")
```

Registries are applied in order. Later registries can depend on services from earlier ones.

### Singletons vs Transients

The third argument to `register()` controls the service lifetime.

```typescript
// Transient (default) - new instance on every get()
container.register("requestId", () => crypto.randomUUID())

container.get("requestId") // "a1b2c3..."
container.get("requestId") // "d4e5f6..." (different)

// Singleton - cached after first resolution
container.register("db", () => new Database(), true)

container.get("db") === container.get("db") // true (same instance)
```

### Pre-built Instances

Use `set()` to inject values that are created outside the container, such as environment config or third-party clients.

```typescript
container.set("config", { apiKey: process.env.API_KEY })
container.register("client", () => new ApiClient(container.get("config").apiKey))
```

### Circular Dependency Detection

The container detects circular dependencies at resolution time and throws a clear error.

```typescript
container.register("a", () => container.get("b"))
container.register("b", () => container.get("a"))

container.get("a") // throws: "Circular dependency detected for service: a"
```

## Type Safety

There are two ways to get type-safe service resolution.

### Typed Tokens (recommended)

Create a `Token<T>` for each service. The type travels with the token -- no global declarations needed.

```typescript
import { token, containerRegistry, type Registry } from "tapestry-di"

// Define tokens alongside your services
const LOGGER = token<Logger>("logger")
const DB = token<Database>("db")
const CONFIG = token<AppConfig>("config")

const coreRegistry: Registry = (container) => {
  container
    .register(LOGGER, () => new Logger(), true)
    .register(DB, () => new Database(container.get(CONFIG).connectionString), true)
}

const container = containerRegistry([coreRegistry])
container.set(CONFIG, loadConfig())

const logger = container.get(LOGGER) // Logger
const db = container.get(DB)         // Database
```

Tokens and string keys share the same slot, so `container.get(LOGGER)` and `container.get("logger")` resolve the same instance.

### Declaration Merging

Alternatively, extend the `ServiceRegistry` interface for type-safe string keys.

```typescript
import type { ServiceDefinition } from "tapestry-di"

declare module "tapestry-di" {
  interface ServiceRegistry {
    logger: ServiceDefinition<Logger>
    db: ServiceDefinition<Database>
    config: ServiceDefinition<AppConfig>
  }
}

const logger = container.get("logger") // Logger
const db = container.get("db")         // Database
container.get("unknown")               // type error
```

## API Reference

### `Container`

| Method | Description |
|---|---|
| `register(name, factory, singleton?)` | Register a service factory. Returns `this`. |
| `set(name, instance)` | Store a pre-built instance. Returns `this`. |
| `get(name)` | Resolve and return a service instance. |

All methods accept either a string or a `Token<T>` as the service name.

### `token<T>(key)`

Creates a typed token for use as a service key.

```typescript
const LOGGER = token<Logger>("logger")
```

### `containerRegistry(registries)`

Creates a `Container`, applies each registry function in order, and returns the container.

```typescript
function containerRegistry(registries: Registry[]): Container
```

### Types

| Type | Description |
|---|---|
| `Token<T>` | Typed service key, created via `token<T>(key)` |
| `Registry` | `(container: IContainer) => void` |
| `Factory<T>` | `(container: IContainer) => T` |
| `ServiceDefinition<T>` | `{ factory: Factory<T>, singleton?: boolean }` |
| `IContainer` | Container interface with `register`, `set`, `get` |
| `ServiceRegistry` | Declaration-merging interface for type-safe keys |
| `ResolvedServiceType<T>` | Extracts the resolved type from a `ServiceDefinition` |

## License

MIT
