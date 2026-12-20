<!-- SPDX-License-Identifier: CC-BY-NC-SA-4.0 -->
# Known limits of the Combat Writing™ plugin

This page lists what the plugin's checks promise and what they do not. Every limit names the test or the decision that holds it, and `tests/known_limits_check.js` refuses a limit that names neither.

## The bug bar

A defect of one of these kinds is fixed before a release, whatever the date:

1. A rating is taken from anything but the seat's own first line: a quotation, an example, another seat's words or prose read for meaning.
2. A rating is read where none was asked: a RATING line in a round that asked for none is shown as a number.
3. A packet asks for a rating, a verdict on the draft or a call on whether it is ready that the person did not ask for.
4. The shipped check says a canon sentence stands in a page whose saved source does not hold it.

## Scope

The checks are frozen at this design. A finding outside the bug bar is recorded here as a known limit, with what holds it, or filed as a later part. It is not cured inside the release it was found in.

## Known limits

### Code does not read the words

Id: KL-verdict

The checker reads a rated answer's first line for form, and the cap, the sections and the rewrite when they are asked. It never reads the words for what they say. A seat that gives 6 and writes "ready to send" is shown as it wrote it, and nothing flags the mismatch.

Held by: `tests/rating_contract_check.js` `tests/packet_run_check.js`

### Code does not judge why a number changed

Id: KL-reason

A seat whose rating changed says why in its own words. The record and the board show the earlier number beside the new one. No code reads the reason, checks it against the other seats' answers or marks the change right or wrong.

Held by: `tests/flip_check.js`

### Visibility is not checked

Id: KL-visibility

The shipped check reports how many of canon's sentences stand in the source of the page the host saved. It never says the canon is shown: a hidden element, a style that hides it, the title, a comment or a script still counts. Beside a count of one or more sentences found, the line it prints says "visibility not checked"; a count of none ("0 of N canon sentences in the page's source") carries no such words, since it claims no sentence is there.

Held by: `tests/champion_check.js`

### A sentence counts where it stands alone in the source

Id: KL-source

A canon sentence counts when it stands in the page's source with the page's start, a space or ">" before it and the page's end, a space or "<" after it. So "12 students only." is not found inside "K–12 students only.", and a sentence inside a comment or between two spaces of an attribute value is found. A comment that splits a word counts its second half as standing alone: in `UN<!-- -->AVAILABLE.`, the shape some page frameworks render, "AVAILABLE." is reported in the page's source.

Held by: `tests/champion_check.js`

### Entities are not decoded

Id: KL-entity

The search escapes "&", "<" and ">" the way an HTML page writes them and decodes nothing else. A page that writes a character of a canon sentence as a numeric code or a named entity, an emoji as `&#128640;` or a space as `&nbsp;`, holds no copy of that sentence.

Held by: `tests/packet_run_check.js`

### A tag inside a sentence hides it

Id: KL-tag

A canon sentence counts only where its words stand in the page's source as written. A page that puts a link, bold or italic inside the sentence, `The <em>plan</em> is simple.`, holds no copy of it: the count reads one short for each such sentence, the shape most published pages take. No tag is dropped before the search.

Held by: `tests/champion_check.js`

### A first line of option words is the ask

Id: KL-rate-line

Code reads `rate` from the first non-blank line of what the person typed after the command. A draft whose own first line is option words, then nothing, a keyword or one path, reads as the command's words, and the round asks every seat for a rating: a one-word title `Rate`, `Cold Rate`, `Rate question: can we lock the price?`, `Rate Brief - Q3`, `Rate card.md`, `Rate /hour`, or a path then a keyword, `rate card.md brief: x`. The forming line ends ", rerate" before any seat starts, so the person sees it then.

Two shapes go the other way. `rate` after a path (`letter.md rate`, `cold letter.md rate`), or with a mark on it (`rate,`, `rate.`, `rate:`, `rate!`, `rate?`), is text: the round asks for no rating and no line says so. `rate` opens the command. And the note under the forming line, that `rate` with other words after it asked nothing, also shows under a draft whose own first word is "Rate" (`Rate limits are tight this quarter, Dana.`): code cannot tell that draft from `rate it` typed on a phone. The note is true there and asks nothing of the person.

Held by: `tests/rate_word_check.js`

### The stop hook has no live proof

Id: KL-stop

The stop hook, `hooks/seat-stop.js`, is tested on the real fence and the real scripts in CI, and no live proof runs it in a real Claude Code session. Its file is in the hash the live proofs record, so the record covers its bytes, not a run of it. If the host hands it another shape, it is silent, and the checker still sends the seat back once after the round.

Held by: `tests/proved_check.js`

### The sentence cut is the runtime's

Id: KL-segment

Canon is cut into sentences by the runtime's own sentence segmenter. It cuts after an abbreviation: "Dr. Lee will call." is two sentences, "Dr." and "Lee will call.", each searched alone, and the count says two.

Held by: `tests/champion_check.js`

### The filter reads the name as plain letters

Id: KL-escape

The hooks before a Read, a Write or an agent's start, and the hook after an agent's start, start Node only when the call holds the reader's name between double quotes, `"cw:seat"`, as Claude Code writes the agent type of a reader's calls and of its start. The result hook on the shell is filtered another way: it starts on the names of the result scripts (`render-record.js`, `open-board.js`, `speak.js`), never on the reader's name. A filter runs only where its program is there: with no `sed`, and for the hook before a Read, a Write or an agent's start also with no `grep`, the hook starts Node on every call it is matched to, with no filter. A call whose name was written with escapes, `cw\u003aseat`, would pass the filter unjudged. The live proofs, run before a release, hold the spelling the host writes.

Held by: `tests/no_node_check.js`
