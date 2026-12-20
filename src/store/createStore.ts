import { useSyncExternalStore } from 'react'

export interface Store<S> {
  get: () => S
  set: (updater: S | ((prev: S) => S)) => void
  subscribe: (listener: () => void) => () => void
}

/** Мінімальний реактивний стор без зовнішніх залежностей. */
export function createStore<S>(initial: S, onChange?: (state: S) => void): Store<S> {
  let state = initial
  const listeners = new Set<() => void>()
  return {
    get: () => state,
    set: (updater) => {
      const next = typeof updater === 'function' ? (updater as (prev: S) => S)(state) : updater
      if (Object.is(next, state)) return
      state = next
      onChange?.(state)
      listeners.forEach((l) => l())
    },
    subscribe: (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
  }
}

export function useStore<S, T>(store: Store<S>, selector: (s: S) => T): T {
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.get()),
    () => selector(store.get()),
  )
}
