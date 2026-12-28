---
"@muleta-dev/server": patch
---

Harden HTTP responses: anti-framing and nosniff headers on every response, a 1 MiB request body limit (`maxBodyBytes` to change it), add-job requests that aren't JSON now get a 400 instead of skipping validation, `honoToNode`'s `stripPath` only strips on a path boundary, and the injected mount path can't close its script tag.
