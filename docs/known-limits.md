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

### A rating with another word on its line is the seat's text

Id: KL-rating-form

In a round that asked for no rating, a line of a seat's own that says a rating and nothing else is left off the card. A line with any other word on it, or with a second score, is the seat's text and can still be the card's headline: "Score: 7/10", "My rating: 7/10", "Final rating: 7/10", "RATING: 7 of 10", "RATING: seven/10", "RATING: 8/10 -> 9/10", and any sentence. The other side of the same line: a line that holds only a fraction of ten for another reason, a date such as "12/10" among them, leaves the card, and so does a seat's report of another seat's score on a line of its own that is not set as a quotation. The record keeps every line. `tests/headline_check.js` pins the first five of those forms by name, and a report of another seat's score; the line "RATING: 8/10 -> 9/10" and the date "12/10" are not in it.

Held by: a decision, recorded in PLAN.md Part 201

### A copy needs five new runs, and a reader's own words are read from its packets

Id: KL-copy-floor

A rewrite is judged a copy only over its new three-word runs, and only when it has five or more. So a closing line of four words or fewer handed back on the author's sentences is not marked, nor is one shared phrase found in another seat's comments, nor a rewrite that only cuts the author's draft. At five, a seat that makes the same one-word change as another seat and adds two words of its own has three of five runs in common and is marked; with one word more of its own it is not. A seat's own earlier words are read from its packets, each held by the log by its bytes. From the first packet the log does not hold so, they are not set aside, and a seat that holds its own rewrite after another seat copied it can be marked. A run of an older version, whose packets carry no fence mark, is read that way. `tests/rewrite_check.js` pins the floor and the first two cases.

Held by: a decision, recorded in PLAN.md Part 201

### A changed draft is read by its bytes, and the packet does not say it changed

Id: KL-draft-bytes

A rating is marked "(an earlier draft)" when the file its round read has changed by one byte. A last line end an editor adds or drops on save, a byte-order mark, and git's line-end conversion on a shared run each mark it with no change a writer would see. The record's "changed since it was stored" reads the same bytes. After the stored draft is edited in place and a new rating is asked, the packet still tells each seat "The latest rating in this seat was N/10" with no word that the draft changed; the words it has for a revised draft name two files. `tests/board_check.js` pins the first.

Held by: a decision, recorded in PLAN.md Part 201

### A question or a plan that holds the verb still asks for a rewrite

Id: KL-rewrite-ask

Code reads a rewrite as asked from the verb and the words before it. It does not read who would do the rewriting, or whether the sentence is a question. So a question about rewriting and the author's own plan can each read as a rewrite asked: "Just tell me if I should rewrite the opening.", "I plan to rewrite the opening tomorrow.", "Would you rewrite the opening, or leave it?", "Is it worth it to rewrite the close?". Every seat is then told to write the draft again between the two fence lines, and a seat that only answers the question fails its check. The forming line ends ", a rewrite asked" before any seat starts, so the person sees it then. "Do not rewrite it." alone asks for none. With a later sentence that holds the verb again it asks for one: "Do not rewrite it. Just tell me if I should rewrite the opening. Answer yes or no." An order on a new line after a statement with no stop reads as none: "I am stuck" on one line, "Rewrite it." on the next. With a full stop after "stuck" it is an order.

Held by: a decision, recorded in PLAN.md Part 201

### What the link check does not hold, and what it stops

Id: KL-link

A script refuses a symbolic link at a place it reads or writes through under `combat-writing/` and in a run folder. It does not hold a link put there between its look and its read, a file with a second name, or a pipe. A link at an entry of one run folder, of its `rounds/` folder or of a round, even an entry no script reads, stops each script that is given that run, and stops `runs.js` and `briefs.js`, but not `briefs.js --names`, for the whole project until the link is removed; the line names the link. A link deeper inside a run is not looked at, and no script reads there. The scripts given the project's other runs go on, and so do `new-run.js`, `inbox.js`, `brief.js`, `seats.js` and `picker.js` given the project alone. When a script the result hook starts refuses, the hook's own line says the result could not be shown and does not name the link; the script's line does. A file named on the command is read from where it is: when it is a link, a file in `inbox/` among them, the file it points to is read. In the version released before this one a link of the person's own was followed at `combat-writing/` itself, at its `runs/`, `inbox/` and `briefs/` folders, at the project's brief, a saved brief, the vault and the two settings files, and at a run folder, a run's brief and a run's log. Each is refused now: code cannot tell a person's own link from one planted in a project somebody else prepared, and a planted one can put private text into a round. `tests/atomic_check.js` pins the refusals.

Held by: a decision, recorded in PLAN.md Part 201

### A second pass asked of a crew of one still speaks of other seats

Id: KL-one-reader

With one seat in the run a round shares nothing. A second pass built for that one seat is built as it was and still asks for a reply to other seats; nothing but the battle skill, which sends a crew of one no `sn:` and no `sfq:`, keeps a host from there. Two seats where the other gave no answer still share, with that seat named in the packet, and so does one fresh reader beside an outside seat. `tests/readers_check.js` pins the three cases.

Held by: a decision, recorded in PLAN.md Part 201

### The counts are false for a draft written with no spaces between words

Id: KL-no-spaces

Code counts words by the spaces between them and ends a sentence at ".", "!" or "?". A draft in a script that sets no space between words, Japanese for one, is counted wrongly: a letter of four paragraphs and five sentences reads "4 words · 4 paragraphs · 4 lines · 0 sentences", its greeting is "none" and its salutation is named the opening sentence. A packet carries those counts and parts as facts, and the seat's own instructions say that a differing count of its own is wrong.

Held by: a decision, recorded in PLAN.md Part 201

### A pasted draft can change on its way to disk

Id: KL-paste

The host writes a paste to disk, and the run's draft is cut from what it wrote. No code sees the paste before that, so nothing measures whether every character arrived. A review of `4b92eb3` ran it in live sessions: the special spaces of a pasted draft (no-break, narrow and thin) became plain spaces in eight of eight, and on one model a "!" after a space gained a backslash in four of four. The readers get the stored draft, `shipped` freezes it, and the board's Copy and Download are made from it. A brief, a description of the reader and a prompt that are pasted take the same road. A draft given as a file path, on a command typed on one line, `/cw:strategy letter.md` for one, keeps every byte: the script copies the file itself.

Held by: `tests/truth_pages_check.js`

### A sentence the canon holds twice is counted twice

Id: KL-repeat

The shipped check looks for each of canon's sentences in the page by itself. A sentence the canon holds twice is found twice in a page that holds it once: canon "Bring a friend. Meet at noon. Bring a friend." against a page "Bring a friend. Meet at noon." reads "3 of 3 canon sentences in the page's source".

Held by: a decision, recorded in PLAN.md Part 201

### A shipped run that takes a newer draft still reads as shipped in the list

Id: KL-reopened

A run that was shipped can take a newer draft and new rounds. The board says the revision is not shipped. The list of runs still reads the run as SHIPPED, and the picker of open runs leaves it out; `run:` with a word of its id still returns to it.

Held by: a decision, recorded in PLAN.md Part 201
