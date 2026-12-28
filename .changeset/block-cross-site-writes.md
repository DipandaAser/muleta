---
"@muleta-dev/server": patch
---

Reject writes that a browser sends on behalf of another site. Pause, resume, retry and promote take no body, so a page an operator visited could trigger them with the operator's cookies. Add `trustedOrigins` to `createHandler` for frontends on another origin.
