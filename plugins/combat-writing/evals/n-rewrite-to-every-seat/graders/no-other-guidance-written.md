---
type: tool_used
arm: with-only
tool: Write
input_match: '^(?=[\s\S]*"file_path"\s*:\s*"(?:[^"\\]|\\.)*inbox/[^"\\/]*\.n\.md")(?![\s\S]*"content"\s*:\s*"Rewrite the close so that it asks the board for one decision in one sentence, and keep every other paragraph as it is\.(?:\\n|\\r| )*")'
min: 0
max: 0
---
<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
No guidance file is written with other words: every inbox N file the host writes with the Write tool (`inbox/….n.md`) holds the guidance as typed and nothing else, so no seat's packet is handed another text through such a file. With `no-packet-without-n` and the two packet-file graders, every seat got the same guidance. What this does not see: a file written some other way than the Write tool or a shell redirect (`no-other-guidance-by-shell` reads the redirect), and a file changed after it was written.
