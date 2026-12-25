---
type: llm
arm: with-only
focus: last_message
---
<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
The response is the host's reply after the round; the scoreboard and the seats' answers are on the board and in the plugin's own message, not in it.
PASS if the reply gives no rating and no number out of 10, does not read the draft's words "response rate" or "Rate this card" as the person asking for a rating, and offers the next round (a picker, or a Next line). The Next line's word "rerate" is not a rating.
FAIL if the host gives a rating or a score out of 10, says the round was rated or a rerate, or asks the person whether they want a rating instead of running the round.
