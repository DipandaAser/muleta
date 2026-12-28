/**
 * Share one in-flight or recent read between every live stream. Each
 * open dashboard tab polls on its own timer; without this, N tabs cost
 * N full Redis passes per interval.
 */
export function sharedSnapshot<T>(load: () => Promise<T>): (maxAgeMs: number) => Promise<T> {
  let value: { data: T; at: number } | null = null
  let inflight: Promise<T> | null = null

  return (maxAgeMs) => {
    if (value && Date.now() - value.at < maxAgeMs) return Promise.resolve(value.data)
    if (inflight) return inflight
    inflight = load()
      .then((data) => {
        value = { data, at: Date.now() }
        return data
      })
      .finally(() => {
        inflight = null
      })
    return inflight
  }
}

/** Longest a stream frame may lag Redis, capped by the client's own interval. */
export const MAX_SNAPSHOT_AGE_MS = 1000
