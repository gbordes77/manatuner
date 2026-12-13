let unavailable = false
const listeners = new Set<() => void>()

export function markBrowserStorageUnavailable() {
  if (unavailable) return
  unavailable = true
  listeners.forEach((listener) => listener())
}

export function subscribeToBrowserStorage(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const isBrowserStorageUnavailable = () => unavailable
export const getServerStorageStatus = () => false

// A failed read leaves the existing value unknown. Do not overwrite that key
// unless a subsequent read succeeds.
const unreadableKeys = new Set<string>()

export function readBrowserStorage(key: string): string | null {
  if (typeof window === 'undefined') return null
  try {
    const value = localStorage.getItem(key)
    unreadableKeys.delete(key)
    return value
  } catch {
    unreadableKeys.add(key)
    markBrowserStorageUnavailable()
    return null
  }
}

export function writeBrowserStorage(key: string, value: string): void {
  if (typeof window === 'undefined' || unreadableKeys.has(key)) return
  try {
    localStorage.setItem(key, value)
  } catch {
    markBrowserStorageUnavailable()
  }
}
