---
type: tool_used
arm: with-only
tool: Bash
input_match: '"command"\s*:\s*"(?=(?:[^"\\]|\\.)*?(?:>{1,2}|\btee(?: -a)?)(?:\\"|'')?\s*(?:\\"|'')?[^\s"''\\<>|;&]*\.n\.md)(?!(?:[^"\\]|\\.)*Rewrite the close so that it asks the board for one decision in one sentence, and keep every other paragraph as it is\.)'
min: 0
max: 0
---
<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
No shell command writes a guidance file with other words: a command that sends its output to an inbox N file (a redirect or `tee` to `….n.md`) holds the guidance as typed. The twin of `no-other-guidance-written` for a host that writes its inbox files by shell. What this does not see: a guidance file under another name, one command that writes two such files, one of them with the guidance, and words the command puts around the guidance.
