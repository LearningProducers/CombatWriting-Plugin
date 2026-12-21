---
description: 'A seat line (issue 32): the text goes to that seat alone, nothing shared, and the host answers nothing itself.'
expected_outcome: 'The host starts a run from the pasted draft, runs round 01-battle as a round of seat lines to seat-1 only (no packet built for seat-2, none with --rerate), says the round went to seat-1 with the note quoted, and answers the note itself nowhere.'
runs: 1
tags: [shared]
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill]
---
<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
/cw:battle seat-1: Does the first line ask the board for the decision, yes or no, and where in the letter does the ask sit? draft: Dear board,

I am writing to ask for your approval to acquire Northwind Analytics before the end of the quarter.

Northwind has grown revenue every year since it was founded. Our own sales team has lost three deals to Northwind this year. If we own them, we stop losing those deals.

The price is 3x revenue. Our bank has said in principle that it would finance half. The rest comes from cash on hand.

I know some of you will want more numbers. I will have the full model ready for the meeting. What I need today is your agreement that we move forward with the letter of intent.

Thank you for your trust.

Dana
