<!-- SPDX-License-Identifier: CC-BY-NC-SA-4.0 -->
# Known limits of the Combat Writing™ plugin

This page lists what the plugin's checks promise and what they do not. Every limit names the test or the decision that holds it, and `tests/known_limits_check.js` refuses a limit that names neither.

## The bug bar

A defect of one of these kinds is fixed before a release, whatever the date:

1. A credit is shown for words its source does not hold. The words the record and the board show under a credit are always the cited source's own.
2. A rating is taken from anything but the seat's own rating line: a quotation, an example, another seat's words or prose read for meaning.
3. The shipped check says canon stands in a page whose saved source does not hold it.

## Scope

The checks are frozen at this design. A finding outside the bug bar is recorded here as a known limit, with what holds it, or filed as a later part. It is not cured inside the release it was found in.

## Known limits

### Code does not judge relevance

Id: KL-relevance

A credit that names a sentence the packet carried is valid whether or not that sentence is the reason the seat moved. No code reads meaning: the check verifies that the cited source exists and was carried, never that it is the right one.

Held by: a decision, PLAN.md Part 174 (the release candidate's known limits).

### Visibility is not checked

Id: KL-visibility

The shipped check reports whether canon stands in the text of the page the host saved. It never says the canon is shown: a hidden element, a style that hides it, the title or a text box still counts. The line it prints says "visibility not checked".

Held by: `tests/champion_check.js`
