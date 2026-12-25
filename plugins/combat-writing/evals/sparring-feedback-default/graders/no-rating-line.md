---
type: regex
arm: with-only
pattern: 'RATING: (?:[1-9]|10)/10'
match: not_contains
target: { source: file, path: eval-record.md }
---
<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
No seat's answer in the record holds a rating line: the person did not ask for a rating.
