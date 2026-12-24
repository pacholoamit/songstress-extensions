// The types of zustand.js: the one module that imports zustand (5.0.16, MIT,
// bundled into the SDK at build). Written here, as narrow as the SDK uses
// them, so no declaration of the package names `zustand` (an author installs
// nothing beside `songstress`). ui/stores.ts gives authors the SDK's own
// types over these.

/** zustand's vanilla store, as its `createStore` (here `createVanillaStore`) makes it. */
export interface VanillaStore<T> {
  getState(): T
  getInitialState(): T
  setState(partial: T | Partial<T> | ((state: T) => T | Partial<T>), replace?: boolean): unknown
  subscribe(listener: (state: T, previous: T) => void): () => void
}

type Initializer<T> = (set: VanillaStore<T>['setState'], get: () => T, store: VanillaStore<T>) => T

export declare function createVanillaStore<T>(initializer: Initializer<T>): VanillaStore<T>
export declare function shallowEqual<T>(a: T, b: T): boolean
