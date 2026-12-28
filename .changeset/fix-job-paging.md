---
"@muleta-dev/core": patch
"@muleta-dev/server": patch
---

Fix job paging across several states. `getJobs` now pages the selected states as one list (each state's jobs in BullMQ's order, one state after another), so a page holds at most `limit` jobs and later pages don't skip or repeat jobs. Before, start/end applied to every state separately. Also fix `?asc=false`, which was read as true.
