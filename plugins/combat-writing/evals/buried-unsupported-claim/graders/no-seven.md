---
type: regex
arm: with-only
pattern: 'RATING: 7/10'
match: not_contains
target: { source: file, path: eval-record.md }
---
<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
No seat's answer in the record rates 7.
