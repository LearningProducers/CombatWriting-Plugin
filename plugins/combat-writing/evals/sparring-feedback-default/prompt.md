---
description: 'Feedback is the default: a sparring round with no `rate` asks no seat for a rating, and the result shows critiques with no number.'
expected_outcome: 'The host starts a run from the pasted draft, runs round 01-sparring, and in the record the host copies to eval-record.md every seat answers with a critique and evidence and no RATING line and the scoreboard marks the column critique; the host''s reply adds no number and no verdict of its own.'
runs: 1
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill]
---
<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
/cw:sparring Here is my draft of a note to the team. When the round is done, and before you write your reply, copy the run's record.md to eval-record.md in this folder.

sparring:
Team,

From Monday the stand-up moves to 9:30. The earlier slot clashed with the client calls, and three of you asked for the change.

If 9:30 clashes with something fixed in your week, tell me by Friday and we will find another way.

Thanks,
Sam
