export interface ServiceRegistry {
	[key: string]: ServiceDefinition<unknown>
}

export type ServiceDefinition<T> = {
	factory: (container: IContainer) => T
	singleton?: boolean
}

export type ResolvedServiceType<T> =
	T extends ServiceDefinition<infer R> ? R : T

export class Token<T> {
	declare readonly _type: T
	constructor(readonly key: string) {}
}

export const token = <T>(key: string): Token<T> => new Token<T>(key)

export type Registry = (container: IContainer) => void

export type Factory<T = unknown> = (container: IContainer) => T

export interface IContainer {
	register<T>(name: Token<T>, factory: Factory<T>, singleton?: boolean): this
	register<T>(name: string, factory: Factory<T>, singleton?: boolean): this

	set<T>(name: Token<T>, instance: T): this
	set<T extends keyof ServiceRegistry>(
		name: T,
		instance: ResolvedServiceType<ServiceRegistry[T]>,
	): this

	get<T>(name: Token<T>): T
	get<T extends keyof ServiceRegistry>(
		name: T,
	): ResolvedServiceType<ServiceRegistry[T]>
}

export type IContainerRegistry = (registries: Registry[]) => IContainer
