import { DEFAULT_BULLMQ_PREFIX } from "../discover.js"
import type { RegistryState } from "../state.js"
import type { QueueRegistry } from "../types.js"
import type { WorkerInfo } from "./types.js"

/**
 * Strip BullMQ's `<prefix>:<queue>` framing from the Redis client name so
 * the UI can display whatever the worker chose to call itself. BullMQ
 * sets the client name as `<prefix>:<queue>` for unnamed workers and
 * `<prefix>:<queue>:w:<userName>` when the consumer passes
 * `new Worker(queue, fn, { name })`.
 *
 * Returns `null` for the unnamed form so the UI can render it as
 * "anonymous" rather than echoing the prefix back.
 *
 * Exported for direct unit-testing — `getWorkers` is the only intended
 * runtime caller.
 */
export function parseWorkerName(clientName: string): string | null {
  const match = /^[^:]+:[^:]+:w:(.+)$/.exec(clientName)
  return match ? match[1]! : null
}

/**
 * Parse `CLIENT LIST` output into one record per connection. Values
 * never contain spaces (Redis rejects client names with spaces).
 */
function parseClientList(raw: string): Array<Record<string, string>> {
  const clients: Array<Record<string, string>> = []
  for (const line of raw.split(/\r?\n/)) {
    if (!line) continue
    const client: Record<string, string> = {}
    for (const pair of line.split(" ")) {
      const eq = pair.indexOf("=")
      if (eq > 0) client[pair.slice(0, eq)] = pair.slice(eq + 1)
    }
    clients.push(client)
  }
  return clients
}

/**
 * BullMQ names a worker's connection `<prefix>:<base64(queue)>`, plus
 * `:w:<name>` when the worker was given a name. Mirrors BullMQ's own
 * `Queue.getWorkers` matcher so one `CLIENT LIST` serves every queue.
 */
function workerClientPrefix(queueName: string, prefix: string): string {
  return `${prefix}:${Buffer.from(queueName).toString("base64")}`
}

/** Matches BullMQ's message for hosts that block `CLIENT LIST` (e.g. GCP Memorystore). */
const CLIENT_COMMAND_BLOCKED = /ERR unknown command ['`]\s*client\s*['`]/

export function createWorkerOps(state: RegistryState): Pick<QueueRegistry, "getWorkers"> {
  return {
    async getWorkers() {
      let raw: string
      try {
        raw = String(await state.redis.client("LIST"))
      } catch (err) {
        if (err instanceof Error && CLIENT_COMMAND_BLOCKED.test(err.message)) return []
        throw err
      }

      const byClientName = new Map<string, string>()
      for (const [name, cfg] of state.configs) {
        byClientName.set(workerClientPrefix(cfg.name, cfg.prefix ?? DEFAULT_BULLMQ_PREFIX), name)
      }

      const out: WorkerInfo[] = []
      for (const client of parseClientList(raw)) {
        const rawName = client.name
        if (!rawName) continue
        const sep = rawName.indexOf(":w:")
        const queue = byClientName.get(sep === -1 ? rawName : rawName.slice(0, sep))
        if (queue === undefined) continue
        out.push({
          id: client.id ?? "",
          name: sep === -1 ? null : rawName.slice(sep + ":w:".length),
          queue,
          addr: client.addr ?? "",
          ageSeconds: Number(client.age ?? 0),
          idleSeconds: Number(client.idle ?? 0),
        })
      }
      return out
    },
  }
}
