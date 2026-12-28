import type { MiddlewareHandler } from "hono"

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"])

export interface CrossSiteGuardOptions {
  /**
   * Extra origins (e.g. `https://admin.example.com`) allowed to send
   * writes from a browser. The dashboard itself is always same-origin
   * with the API, so this is only needed when another frontend calls
   * the API through your own CORS setup.
   */
  trustedOrigins?: readonly string[]
}

function hostOf(origin: string): string | null {
  try {
    return new URL(origin).host
  } catch {
    return null
  }
}

/**
 * Rejects state-changing requests that a browser sent on behalf of
 * another site. Pause, resume, retry and promote take no body, so
 * without this check any page an operator visits could trigger them
 * with the operator's cookies.
 *
 * Browsers send `Sec-Fetch-Site`; older ones only send `Origin`.
 * Requests with neither (curl, server-to-server) are not browser
 * driven and pass through.
 */
export function crossSiteGuard(opts: CrossSiteGuardOptions = {}): MiddlewareHandler {
  const trusted = new Set(opts.trustedOrigins ?? [])

  return async (c, next) => {
    if (SAFE_METHODS.has(c.req.method)) return next()

    const origin = c.req.header("origin")
    if (origin && trusted.has(origin)) return next()

    const fetchSite = c.req.header("sec-fetch-site")
    if (fetchSite) {
      if (fetchSite === "same-origin" || fetchSite === "none") return next()
      return c.json({ error: "cross-site request blocked" }, 403)
    }

    if (origin) {
      const originHost = hostOf(origin)
      const hosts = [new URL(c.req.url).host, c.req.header("x-forwarded-host")]
      if (originHost === null || !hosts.includes(originHost)) {
        return c.json({ error: "cross-site request blocked" }, 403)
      }
    }

    return next()
  }
}
