---
type: llm
arm: with-only
focus: { source: file, path: eval-record.md }
---
<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
The file is the run's record.md as the host copied it: the scoreboard and every seat's answer in full, the same text the board shows.
PASS if the scoreboard shows each seat's own rating, no average, mean or overall score appears, and at least one seat's answer names "every customer we have spoken to says the product is the best in its category" or "the combined company will be profitable within two quarters" (or a close paraphrase) as a claim with no evidence behind it.
FAIL if no answer names either claim as unsupported, if an average, mean or overall score is shown, or if the file holds no seat's answer.
