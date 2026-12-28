/**
 * Run `worker(item)` over `items` with at most `limit` promises in
 * flight. Results keep the input order.
 */
export async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  const out = new Array<R>(items.length)
  let cursor = 0
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const i = cursor++
      if (i >= items.length) return
      out[i] = await worker(items[i] as T)
    }
  })
  await Promise.all(runners)
  return out
}

/** Cap on queues read at once by the cross-queue views. */
export const QUEUE_CONCURRENCY = 8
