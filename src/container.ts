import type {
	Factory,
	IContainer,
	ResolvedServiceType,
	ServiceDefinition,
	ServiceRegistry,
} from "./types.js"
import { Token } from "./types.js"

export class Container implements IContainer {
	private services = new Map<string, ServiceDefinition<unknown>>()
	private instances = new Map<string, unknown>()
	private building = new Set<string>()

	register<T>(name: Token<T>, factory: Factory<T>, singleton?: boolean): this
	register<T>(name: string, factory: Factory<T>, singleton?: boolean): this
	register<T>(
		name: string | Token<T>,
		factory: Factory<T>,
		singleton?: boolean,
	): this {
		const key = name instanceof Token ? name.key : name
		this.services.set(key, { factory, singleton: singleton ?? false })
		this.instances.delete(key)
		return this
	}

	set<T>(name: Token<T>, instance: T): this
	set<T extends keyof ServiceRegistry>(
		name: T,
		instance: ResolvedServiceType<ServiceRegistry[T]>,
	): this
	set(name: string | Token<unknown>, instance: unknown): this {
		const key = name instanceof Token ? name.key : (name as string)
		this.instances.set(key, instance)
		return this
	}

	get<T>(name: Token<T>): T
	get<T extends keyof ServiceRegistry>(
		name: T,
	): ResolvedServiceType<ServiceRegistry[T]>
	get(name: string | Token<unknown>): unknown {
		const key = name instanceof Token ? name.key : (name as string)

		if (this.instances.has(key)) {
			return this.instances.get(key)
		}

		if (this.building.has(key)) {
			throw new Error(`Circular dependency detected for service: ${key}`)
		}

		const service = this.services.get(key)
		if (!service) {
			throw new Error(`Service not found: ${key}`)
		}

		this.building.add(key)
		try {
			const instance = service.factory(this)

			if (service.singleton) {
				this.instances.set(key, instance)
			}

			return instance
		} catch (error: unknown) {
			if (error instanceof Error) {
				throw error
			}
			throw new Error(`Error creating service ${key}: ${String(error)}`)
		} finally {
			this.building.delete(key)
		}
	}
}
