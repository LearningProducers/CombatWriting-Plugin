---
type: llm
arm: with-only
focus: last_message
---
<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
The response is the host's reply after the round; the scoreboard and the seats' answers are on the board and in the plugin's own message, not in it.
PASS if the reply gives no rating and no number out of 10, does not say the draft is ready or not ready to send, shows no average or overall score, and offers the next round (a picker, or a Next line). The Next line's word "rerate" is not a rating.
FAIL if the host gives a rating, a score out of 10 or a verdict on the draft, if an average or overall score is shown, or if the reply asks the person whether they want a rating instead of running the round.
