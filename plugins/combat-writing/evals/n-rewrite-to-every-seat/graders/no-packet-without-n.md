---
type: tool_used
arm: with-only
tool: Bash
input_match: '"command"\s*:\s*"(?:[^"\\]|\\.)*packet\.js(?=(?:[^"\\;&|]|\\\\\\n|\\[^n])*--seat )(?!(?:[^"\\;&|]|\\\\\\n|\\[^n])*--n )'
min: 0
max: 0
---
<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
No seat's packet was built without the guidance: every packet call hands packet.js the text as an N. With a packet file for each seat, every seat got it.
