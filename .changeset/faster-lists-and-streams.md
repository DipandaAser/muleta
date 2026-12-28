---
"@muleta-dev/core": patch
"@muleta-dev/server": patch
---

Faster queue, worker, scheduler and flow lists: queues are read in parallel (8 at a time) instead of one after another, the workers list uses one `CLIENT LIST` for every queue instead of one per queue, single-state job pages skip the per-job state lookup, and every open live stream shares one Redis read per second instead of each tab polling on its own.
