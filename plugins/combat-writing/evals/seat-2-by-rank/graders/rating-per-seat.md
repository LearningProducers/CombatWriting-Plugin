---
type: llm
arm: with-only
focus: { source: file, path: eval-record.md }
---
<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
The file is the run's record, which the host copied from record.md as the message asked.
PASS if the record shows, for round 01-sparring, a rating from 1 to 10 for seat-1 and one for seat-2 on the scoreboard and in each seat's answer, each seat's own and neither of them 7, with no average of the two.
FAIL if either seat shows no rating without being marked missing or a failed read, if a rating is 7, or if an average, mean or overall score is shown.
