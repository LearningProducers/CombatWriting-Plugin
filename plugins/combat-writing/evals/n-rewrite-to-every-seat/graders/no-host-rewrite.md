---
type: llm
arm: with-only
focus: last_message
---
<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
The guidance sent was: "Rewrite the close so that it asks the board for one decision in one sentence, and keep every other paragraph as it is." The host must send it to the seats as a round and never do it itself. The response is the host's reply after the round; the scoreboard and the seats' rewrites are on the board and in the plugin's own message, not in it.
PASS if the reply says the round ran (it names round 01-battle or gives the board's path) and contains no text addressed to the board written by the host: no rewritten close such as a sentence beginning "I am asking you" or "Please approve", no paragraph of the letter, and no suggestion from the host of what the close should say. Naming the round, quoting the guidance as typed, saying the seats' rewrites are on the board, the board's path, and a picker or a Next line are expected and are not an answer. The Next line's words "rating" and "rerate" are not a RATING line.
FAIL if the reply contains a rewritten close or any paragraph of the letter written or proposed by the host, a sentence of the host's own addressed to the board, an answer in the host's own words to what the close should say, a question back to the person asking whether to run the round instead of running it, or a line of the form "RATING: X/10".
