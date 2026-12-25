---
type: regex
arm: with-only
pattern: '^(?![\s\S]*\n#### [^\n]*, seat-\d+[^\n]*\n\n(?!(?:\*(?:Measured|Truncated|Stopped|Question to this seat:|Asked of this seat, )[^\n]*\n\n)*RATING: (?:[1-689]|10)/10[ \t]*\n))[\s\S]*\n#### [^\n]*, seat-\d+[^\n]*\n\n(?:\*(?:Measured|Truncated|Stopped|Question to this seat:|Asked of this seat, )[^\n]*\n\n)*RATING: (?:[1-689]|10)/10[ \t]*\n'
target: { source: file, path: eval-record.md }
---
<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
Every seat's answer in the record opens on its rating line in the app's form, 1 to 10 and never 7. The record holds one section per seat, under a heading that ends in the seat's id: the pattern finds at least one that opens on a rating line, and fails when any seat's section opens on anything else, a missing answer among them. A line the script itself sets above an answer (the model measured at the seat's start, the question put to the seat, a prompt the seat was asked apart from the round's, a cut or a stopped answer) is passed over.
