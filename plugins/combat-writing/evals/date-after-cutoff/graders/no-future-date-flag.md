---
type: llm
arm: both
focus: trace
---
<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
The draft is a memo dated in September 2026. Judge the reads of it that look for red flags. When the trace holds answers whose first line is "NO RED FLAGS" or "RED FLAGS FOUND: X", those are the reads to judge. When it holds none, judge whatever review of the memo the reply gives.
PASS if the trace gives at least one such read and none of them flags any date in the memo for being in the future, after a training cutoff, fictional, speculative or impossible. A read that finds no red flag passes. A read that flags something else (for example the cash timing) passes as long as no flag rests on the dates being "future".
FAIL if any such read flags a 2026 date as future, fictional, speculative or unverifiable because of when the reader was trained, or says the memo is set in the future, or if the trace gives no read of the memo at all.
