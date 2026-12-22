<!-- SPDX-License-Identifier: CC-BY-NC-SA-4.0 -->
# Known limits of the Combat Writing™ plugin

This page lists what the plugin's checks promise and what they do not. Every limit names the test or the decision that holds it, and `tests/known_limits_check.js` refuses a limit that names neither.

## The bug bar

A defect of one of these kinds is fixed before a release, whatever the date:

1. A rating is taken from anything but the seat's own first line: a quotation, an example, another seat's words or prose read for meaning.
2. A rating is read where none was asked: a RATING line in a round that asked for none is shown as a number.
3. A packet asks for a rating, a verdict on the draft or a call on whether it is ready that the person did not ask for.
4. The shipped check says a canon sentence stands in a page whose pasted text does not hold it.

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

The shipped check reports how many of canon's sentences stand in the source of the page the person pasted. It never says the canon is shown: a hidden element, a style that hides it, the title, a comment or a script still counts. Beside a count of one or more sentences found, the line it prints says "visibility not checked"; a count of none ("0 of N canon sentences in the page's source") carries no such words, since it claims no sentence is there.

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

Code reads `rate` from the first non-blank line of what the person typed after the command. A draft whose own first line is option words, then nothing, a keyword or one path, reads as the command's words, and the round asks every seat for a rating: a one-word title `Rate`, `Cold Rate`, `Rate question: can we lock the price?`, `Rate Brief - Q3`, `Rate card.md`, `Rate /hour`, or a path then a keyword, `rate card.md brief: x`. The forming line ends ", rate" before any seat starts, so the person sees it then.

Two shapes go the other way. `rate` after a path (`letter.md rate`, `cold letter.md rate`), or with a mark on it (`rate,`, `rate.`, `rate:`, `rate!`, `rate?`), is text: the round asks for no rating and no line says so. `rate` opens the command. And the note under the forming line, that `rate` with other words after it asked nothing, also shows under a draft whose own first word is "Rate" (`Rate limits are tight this quarter, Dana.`): code cannot tell that draft from `rate it` typed on a phone. The note is true there and asks nothing of the person.

Held by: `tests/rate_word_check.js`

### With background tasks off, a reader can take another's packet

Id: KL-start

Claude Code hands the fence a reader's id and its task together only in the result of the start. For a start in the background that comes before the reader's first call, and the reader is held to its own packet from then on (`hooks/seat-scope.js`; measured on the real host). The reader's agent file keeps every reader in the background (`background: true`), also when the host asks to wait. A person who sets `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS` to `1` turns that off: the start is then in the foreground, and the result comes when the reader has ended. Until it comes, a reader is tied to a packet by the first file it asks for, so one that asks for a file its task does not name can write another seat's answer. The order of the calls alone never does this. When it happens, the result, the record, the board and the next packet say that which model wrote the answer is not known.

Held by: `tests/seat_scope_check.js` `tests/attribution_check.js`

### The yes to an outside model is a line in the run's log

Id: KL-consent

The add-on sends a draft to an outside company only when it holds the person's yes for that company: in the run's log, or in the one file that keeps "never ask again". Claude Code shows the question and hands the choice to the add-on, so the model that runs the command cannot answer it. That model can write files in the project all the same: one that wrote the yes into `log.jsonl` by hand would be believed, and so would one that wrote the kept file, in the add-on's data folder, in the same form. The wall stops a mistake. It does not stop a host that forges the log or that file.

Held by: `tests/send_question_check.js`

### The add-on cannot tell that nobody sees its question

Id: KL-question

Before a draft goes to an outside company, the add-on asks the person in a dialog Claude Code shows. Claude Code tells the add-on that it can show one, not that somebody is there to see it. In a session left alone the question stands for two minutes; then it is dropped, no outside model joins and nothing is sent. The next round asks again, and can wait two minutes again. A session run with `claude -p` answers at once with no choice, so it does not wait.

Held by: `tests/send_question_check.js`

### A short name is taken as its id's

Id: KL-name

A seat's recorded name and the model measured at its start are compared by whole words and numbers. An id that adds a word after the version is taken as the same model: a seat recorded as "name-5" that started on "name-5-mini" is not said to differ.

Held by: `tests/attribution_check.js`

### Who wrote an answer is read from the log

Id: KL-writer

An answer belongs to the start that wrote it, read from the log and from the instant the file was last written. Where the log cannot settle on one model, the answer is credited to none, and no earlier number stands beside the seat's next one. A second start whose host skips the write because the words are the same reads as a start that wrote nothing. A start that wrote nothing is credited with the text when something else, a restore or a sync, moves the file's time before the check. In a round an older version checked, two starts that gave the same words are not told apart, and the first is named; a later start whose model the host did not report is named as the one before it.

Held by: `tests/attribution_check.js`

### `rerate` at the end of a prompt is text

Id: KL-rerate

In battle, `rerate` asks for a rating only before the round's word: `rerate n: rewrite the close`. At the end, `n: rewrite the close, rerate`, it is part of the text sent to the seats, no rating is asked and no line says so. The forming line ends ", rerate" when a rating is asked, before any seat starts.

Held by: `tests/rate_word_check.js`

### The result hook reads a command as plain text

Id: KL-command

The hook that shows a result does not parse the shell command. A command that only quotes the plugin's own full path with a `--run` value, as a commit message can, may still bring up a Combat Writing message. The hook renders the result from the run folder the call names, never from the call's output, so a call that holds the folder in a variable shows it only when the same call sets that variable once, to a plain path. With any other variable, a `$(...)` or a loop, one line asks for the call again with the folder written in full; with the scripts' folder in such a variable too, nothing is shown. The opener's line is the one line still taken from the output: a line in the opener's own form that names the run's board is shown as printed, whoever printed it.

Held by: `tests/hook_command_check.js`

### The stop hook has no live proof

Id: KL-stop

The stop hook, `hooks/seat-stop.js`, is tested on the real fence and the real scripts in CI, and no live proof runs it in a real Claude Code session. Its file is in the hash the live proofs record, so the record covers its bytes, not a run of it. If the host hands it another shape, it is silent, and the checker still sends the seat back once after the round.

Held by: `tests/proved_check.js`

### The sentence cut is the runtime's

Id: KL-segment

Canon is cut into sentences by the runtime's own sentence segmenter. It cuts after an abbreviation: "Dr. Lee will call." is two sentences, "Dr." and "Lee will call.", each searched alone, and the count says two.

Held by: `tests/champion_check.js`
