"use client"

import { useSyncExternalStore } from "react"

/**
 * A tiny localStorage-backed store for demo state (cart, wishlist, last order). The server always
 * renders the initial value, and the browser switches to the saved value after hydration.
 * In Milestone 3 the cart and wishlist move to the database via server actions.
 */
export function createPersistentStore<T>(key: string, initial: T, { persist = true } = {}) {
  let value = initial
  let loaded = false
  const listeners = new Set<() => void>()

  function load() {
    if (loaded || typeof window === "undefined") return
    loaded = true
    if (!persist) return
    try {
      const raw = window.localStorage.getItem(key)
      if (raw != null) value = JSON.parse(raw) as T
    } catch {
      // Corrupt or blocked storage: keep the initial value.
    }
  }

  function notify() {
    for (const l of listeners) l()
  }

  function set(next: T | ((prev: T) => T)) {
    load()
    value = typeof next === "function" ? (next as (prev: T) => T)(value) : next
    if (persist) try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Private mode or quota: the change still applies for this tab.
    }
    notify()
  }

  function subscribe(listener: () => void) {
    listeners.add(listener)
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key) return
      loaded = false
      load()
      notify()
    }
    window.addEventListener("storage", onStorage)
    return () => {
      listeners.delete(listener)
      window.removeEventListener("storage", onStorage)
    }
  }

  function get() {
    load()
    return value
  }

  function useStore(): T {
    return useSyncExternalStore(subscribe, get, () => initial)
  }

  return { get, set, useStore }
}
