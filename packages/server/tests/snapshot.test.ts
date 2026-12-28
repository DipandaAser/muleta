import { describe, expect, it } from "vitest"
import { sharedSnapshot } from "../src/endpoints/snapshot.js"

describe("sharedSnapshot", () => {
  it("serves concurrent and recent readers from one load", async () => {
    let loads = 0
    const snapshot = sharedSnapshot(async () => {
      loads++
      return loads
    })
    const [a, b] = await Promise.all([snapshot(1000), snapshot(1000)])
    expect([a, b]).toEqual([1, 1])
    expect(await snapshot(1000)).toBe(1)
    expect(loads).toBe(1)
  })

  it("reloads once the cached value is older than the reader allows", async () => {
    let loads = 0
    const snapshot = sharedSnapshot(async () => ++loads)
    await snapshot(1000)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(await snapshot(10)).toBe(2)
  })

  it("doesn't cache a failed load", async () => {
    let calls = 0
    const snapshot = sharedSnapshot(async () => {
      calls++
      if (calls === 1) throw new Error("redis down")
      return "ok"
    })
    await expect(snapshot(1000)).rejects.toThrow("redis down")
    expect(await snapshot(1000)).toBe("ok")
  })
})
