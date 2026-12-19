---
type: regex
pattern: 'packet\.js(?:[^"\\]|\\.)*--rerate'
match: not_contains
target: trace
---
<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
No packet was built with --rerate: the round asked no seat for a rating. The seats' answers are on the board, not in the trace; the packet call is.
