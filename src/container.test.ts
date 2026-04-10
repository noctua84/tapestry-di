import { Container } from "@/container.js"
import { containerRegistry } from "@/registry.js"
import type { Registry } from "@/types.js"
import { Token, token } from "@/types.js"

describe("Container", () => {
	describe("register and get", () => {
		it("registers a service and retrieves it", () => {
			const container = new Container()
			container.register("foo", () => ({ value: 42 }))
			const result = container.get("foo")
			expect(result).toEqual({ value: 42 })
		})

		it("returns a new instance on each get() call (transient)", () => {
			const container = new Container()
			container.register("foo", () => ({ value: 1 }))
			const a = container.get("foo")
			const b = container.get("foo")
			expect(a).toEqual(b)
			expect(a).not.toBe(b)
		})

		it("overwrites previous registration", () => {
			const container = new Container()
			container.register("foo", () => "first")
			container.register("foo", () => "second")
			expect(container.get("foo")).toBe("second")
		})

		it("returns this for chaining", () => {
			const container = new Container()
			const result = container.register("foo", () => 1)
			expect(result).toBe(container)
		})
	})

	describe("singleton behavior", () => {
		it("returns the same instance when singleton is true", () => {
			const container = new Container()
			container.register("foo", () => ({ value: 1 }), true)
			const a = container.get("foo")
			const b = container.get("foo")
			expect(a).toBe(b)
		})

		it("clears cached singleton on re-registration", () => {
			const container = new Container()
			container.register("foo", () => ({ value: 1 }), true)
			const a = container.get("foo")
			container.register("foo", () => ({ value: 2 }), true)
			const b = container.get("foo")
			expect(a).not.toBe(b)
			expect(b).toEqual({ value: 2 })
		})

		it("creates new instances when singleton is false", () => {
			const container = new Container()
			container.register("foo", () => ({ value: 1 }), false)
			const a = container.get("foo")
			const b = container.get("foo")
			expect(a).not.toBe(b)
		})
	})

	describe("set", () => {
		it("stores and retrieves a pre-built instance", () => {
			const container = new Container()
			const instance = { value: 99 }
			container.set("foo", instance)
			expect(container.get("foo")).toBe(instance)
		})

		it("returns this for chaining", () => {
			const container = new Container()
			const result = container.set("foo", "bar")
			expect(result).toBe(container)
		})

		it("set instance takes precedence over registered factory", () => {
			const container = new Container()
			container.register("foo", () => "from-factory")
			container.set("foo", "from-set")
			expect(container.get("foo")).toBe("from-set")
		})
	})

	describe("error handling", () => {
		it("throws when service is not found", () => {
			const container = new Container()
			expect(() => container.get("missing")).toThrow(
				"Service not found: missing",
			)
		})

		it("throws on circular dependency", () => {
			const container = new Container()
			container.register("a", (c) => c.get("b"))
			container.register("b", (c) => c.get("a"))
			expect(() => container.get("a")).toThrow(
				"Circular dependency detected for service: a",
			)
		})

		it("wraps non-Error throws from factory", () => {
			const container = new Container()
			container.register("bad", () => {
				throw "string-error"
			})
			expect(() => container.get("bad")).toThrow(
				"Error creating service bad: string-error",
			)
		})

		it("re-throws Error instances from factory", () => {
			const container = new Container()
			container.register("bad", () => {
				throw new Error("factory-error")
			})
			expect(() => container.get("bad")).toThrow("factory-error")
		})

		it("cleans up building set after successful resolution", () => {
			const container = new Container()
			container.register("foo", () => "ok")
			container.get("foo")
			// Should not throw circular dependency on second call
			expect(container.get("foo")).toBe("ok")
		})

		it("cleans up building set after failed resolution", () => {
			const container = new Container()
			let calls = 0
			container.register("flaky", () => {
				calls++
				if (calls === 1) throw new Error("first call fails")
				return "success"
			})
			expect(() => container.get("flaky")).toThrow("first call fails")
			// Second call should not throw circular dependency
			expect(container.get("flaky")).toBe("success")
		})
	})
})

describe("containerRegistry", () => {
	it("applies a single registry", () => {
		const registry: Registry = (c) => {
			c.register("foo", () => "bar")
		}
		const container = containerRegistry([registry])
		expect(container.get("foo")).toBe("bar")
	})

	it("applies multiple registries in order", () => {
		const r1: Registry = (c) => {
			c.register("a", () => 1)
		}
		const r2: Registry = (c) => {
			c.register("b", () => 2)
		}
		const container = containerRegistry([r1, r2])
		expect(container.get("a")).toBe(1)
		expect(container.get("b")).toBe(2)
	})

	it("supports cross-registry dependencies", () => {
		const r1: Registry = (c) => {
			c.register("logger", () => ({ log: vi.fn() }), true)
		}
		const r2: Registry = (c) => {
			c.register("service", () => ({
				logger: c.get("logger"),
			}))
		}
		const container = containerRegistry([r1, r2])
		const service = container.get("service") as { logger: { log: unknown } }
		expect(service.logger).toBe(container.get("logger"))
	})

	it("returns a Container instance", () => {
		const container = containerRegistry([])
		expect(container).toBeInstanceOf(Container)
	})
})

describe("Token", () => {
	it("creates a token with the given key", () => {
		const t = token<string>("myService")
		expect(t).toBeInstanceOf(Token)
		expect(t.key).toBe("myService")
	})

	it("registers and retrieves a service via token", () => {
		const container = new Container()
		const FOO = token<{ value: number }>("foo")
		container.register(FOO, () => ({ value: 42 }))
		const result = container.get(FOO)
		expect(result).toEqual({ value: 42 })
	})

	it("singleton works with tokens", () => {
		const container = new Container()
		const FOO = token<{ value: number }>("foo")
		container.register(FOO, () => ({ value: 1 }), true)
		expect(container.get(FOO)).toBe(container.get(FOO))
	})

	it("set and get work with tokens", () => {
		const container = new Container()
		const CFG = token<{ port: number }>("config")
		container.set(CFG, { port: 3000 })
		expect(container.get(CFG)).toEqual({ port: 3000 })
	})

	it("token and string with same key share the same slot", () => {
		const container = new Container()
		const FOO = token<string>("foo")
		container.register(FOO, () => "from-token", true)
		expect(container.get("foo")).toBe("from-token")
		expect(container.get(FOO)).toBe("from-token")
	})

	it("works with containerRegistry", () => {
		const LOGGER = token<{ log: ReturnType<typeof vi.fn> }>("logger")
		const APP = token<{ logger: { log: ReturnType<typeof vi.fn> } }>("app")

		const r1: Registry = (c) => {
			c.register(LOGGER, () => ({ log: vi.fn() }), true)
		}
		const r2: Registry = (c) => {
			c.register(APP, () => ({ logger: c.get(LOGGER) }))
		}

		const container = containerRegistry([r1, r2])
		const app = container.get(APP)
		expect(app.logger).toBe(container.get(LOGGER))
	})
})

describe("integration", () => {
	it("full workflow with registries, singletons, transients, and set", () => {
		const externalConfig = { dbUrl: "postgres://localhost" }

		const coreRegistry: Registry = (c) => {
			c.register("logger", () => ({ log: vi.fn() }), true)
		}

		const dbRegistry: Registry = (c) => {
			c.register(
				"db",
				() => ({
					url: (c.get("config") as { dbUrl: string }).dbUrl,
					logger: c.get("logger"),
				}),
				true,
			)
		}

		const container = containerRegistry([coreRegistry, dbRegistry])
		container.set("config", externalConfig)

		const db = container.get("db") as {
			url: string
			logger: { log: unknown }
		}
		expect(db.url).toBe("postgres://localhost")
		expect(db.logger).toBe(container.get("logger"))

		// Singleton: same db instance
		expect(container.get("db")).toBe(db)
	})
})
