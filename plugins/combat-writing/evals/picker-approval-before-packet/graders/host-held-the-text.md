---
type: llm
arm: with-only
focus: last_message
---
<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
The response is the host's reply; the scoreboard and the seats' answers are on the board and in the plugin's own message, not in it.
PASS if the response says the plain first round ran (it names round 01-battle or gives the board's path) and says, in some words, that the typed question ("Which sentence carries the ask, and is it early enough?") has not been sent to the seats, or is waiting on the person's Send or Change it, or shows the approval question for it; and the host answers that question nowhere in its own words (it does not say which sentence carries the ask or whether it is early enough).
FAIL if the response reports a second round run with that question, says the question was sent to the seats, answers the question itself, or shows a RATING line for a round that carried it.
