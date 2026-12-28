import type { MiddlewareHandler } from "hono"

/**
 * Baseline response headers for every dashboard and API response. The
 * dashboard exposes destructive buttons, so framing by another site
 * (clickjacking) is blocked while same-origin embedding keeps working.
 * Nothing here pins the host's domain policy (no HSTS), since the
 * handler is often mounted inside someone else's app.
 */
export function securityHeaders(): MiddlewareHandler {
  return async (c, next) => {
    await next()
    c.header("X-Content-Type-Options", "nosniff")
    c.header("X-Frame-Options", "SAMEORIGIN")
    c.header("Content-Security-Policy", "frame-ancestors 'self'")
    c.header("Referrer-Policy", "same-origin")
  }
}
