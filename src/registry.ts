import { Container } from "./container.js"
import type { IContainerRegistry, Registry } from "./types.js"

export const containerRegistry: IContainerRegistry = (
	registries: Registry[],
): Container => {
	const container = new Container()

	for (const register of registries) {
		register(container)
	}

	return container
}
