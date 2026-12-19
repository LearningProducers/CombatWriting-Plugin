---
type: regex
pattern: 'packet\.js[^\n"]*--seat seat-2'
match: not_contains
target: trace
---
<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
No packet was built for seat-2: the seat line went to seat-1 alone.
