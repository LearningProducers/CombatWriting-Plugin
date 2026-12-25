<!-- SPDX-License-Identifier: CC-BY-NC-SA-4.0 -->
# Release runbook for the Combat Writing™ plugin

One procedure for taking a release candidate of the listed plugin, `cw` (the folder `plugins/combat-writing/`), from a draft pull request to a directory submission. Two people use it: the **release owner**, who merges and submits, and an **independent reviewer**, who built none of the candidate and runs the rehearsal from this page alone. An instruction that needs knowledge this page does not hold is a defect in this page, fixed before the submission.

The pass item by item against the directory's checklist is `docs/directory-checklist.md`. This page does not repeat it: it says when each check runs, in what order, and what it must print.

**What each step says.** The command, the output a pass prints, and whether the step was run when this page was written: **ran** (a build session ran it on `main`, in its sandbox, and the output matched), or **NOT MEASURED** with the reason. A count or a version is never written here: the command prints it, and the evidence folder (section 9) keeps it.

## 1. Candidate identity

Write these into the evidence folder's README before any other step. Every later step runs on this one commit, the tested commit, which the README names; a new commit restarts the runbook at section 1. One kind of commit does not: a commit that changes only the evidence folder of section 9 keeps the rehearsal, and `git diff --stat <tested commit> HEAD` then lists files under that folder alone.

| What | Command, from the repository root | Ran |
|---|---|---|
| The commit | `git rev-parse HEAD`, on a clean tree (`git status --porcelain` prints nothing) | ran |
| The listed plugin's version | `node -p "require('./plugins/combat-writing/.claude-plugin/plugin.json').version"` | ran |
| The add-on's version | `node -p "require('./plugins/combat-writing-crew/.claude-plugin/plugin.json').version"` | ran |
| The Claude Code floor | `node -p "require('./plugins/combat-writing/.claude-plugin/plugin.json').engines['claude-code']"`; `tests/readme_check.js` holds the README to the same floor | ran |
| The Claude Code under test | `claude --version`, at or above the floor | ran |
| Node | `node --version`; CI runs the version named in `.github/workflows/checks.yml` | ran |
| The release owner and the independent reviewer | two names, two different people or sessions; the reviewer built none of the candidate | not a command |

## 2. Automated checks

All on the candidate's commit. A failure stops the runbook: fix on the branch, then start again at section 1.

| Check | Command | A pass prints | Ran |
|---|---|---|---|
| The whole suite, the set CI runs | `node tests/run_all.js` | `ok` on every line and a last line `run_all: <n> passed, 0 failed, 0 skipped`; exit 0. It needs Node, `uv` and the `claude` CLI on the PATH (README, "Run the checks") | ran; in the build session's sandbox one line, `screen`, failed because `uv` could not write its cache outside the sandbox, and CI's `screen` job passed on the same commit |
| The directory profile, both plugin folders and the marketplace | inside `run_all.js`: `claude plugin validate --strict --profile directory plugins/combat-writing`, the same for `plugins/combat-writing-crew`, and `claude plugin validate --strict .` | three `ok   validate ...` lines | ran |
| CI on the pull request | `gh pr checks <number>` | `checks`, `screen` and `pr-body` pass | ran on `main`'s tip |
| Code scanning | `gh pr checks <number>` | the `Analyze` checks pass and `CodeQL` reports no new alert | ran on `main`'s tip |
| The live proofs record | Before pull request 297 merges: `node tests/proved_check.js`, with no flag. From 297 on: `node tests/proved_check.js --release`, or `node tests/run_all.js --release`, which hands it the flag | Before 297: exit 0 and a last line `proved_check: all passed, <n> checks`. The record matches the six files under `hooks/` and `agents/seat.md`; the files under `scripts/` the hooks load are outside it, as the check's own header says. A stale record fails this run and every CI run. From 297 on: exit 0 and a last line ending `, the release run`. The record also covers the three files under `scripts/` the hooks load. This run is the one place a stale record fails: CI runs the check with no flag, where a stale record prints a `NOTE` line and passes | ran on this page's head: `proved_check: all passed, 23 checks`; and on pull request 297's head `a958c5a` with the flag, where its last line named the release run after 43 checks, all passing |
| The live proofs, when the release run above fails, or Claude Code was updated | `node tests/live_all.js`, in a plain terminal, never a sandboxed shell | five proofs pass and one line `LIVE-PROOFS {...}`; that line goes into `tests/live-proofs.json` and the version constants move to it in one commit (the file's header says how) | ran by the release owner on 2026-12-25 (UTC), in a plain terminal: the proofs passed, and `tests/live-proofs.json` holds the line. No build session can run it: it needs a running Claude Code outside a sandbox and spends a few model calls |
| The evals (optional) | the two commands in `plugins/combat-writing/evals/README.md`, under "Running" | each case graded pass, `picker-approval-before-packet` aside where the runner offers no question tool | ran by the release owner, last on 2026-12-24 (UTC), with no baseline arm: `plugins/combat-writing/evals/README.md` holds each run's scores and the checks that failed. No build session can run it: it needs a shell sandbox and spends up to the cost ceiling each command names |

Where the evidence goes: the last line of `run_all.js`, the `gh pr checks` table and, when run, the `LIVE-PROOFS` line, each pasted into the evidence folder (section 9).

## 3. Clean installation

On a machine or an account where neither plugin was ever installed, in a new, empty project folder. Install from the repository the directory will read, never from a local folder: this is the install a person makes.

| Step | Command | A pass shows | Ran |
|---|---|---|---|
| Add the marketplace | `claude plugin marketplace add LearningProducers/CombatWriting-Plugin` | `claude plugin marketplace list` names `learning-producers` | NOT MEASURED: it changes the account's settings |
| Install | `claude plugin install cw@learning-producers`, or in a session `/plugin install cw --marketplace LearningProducers/CombatWriting-Plugin` (the root README's line) | `claude plugin list` names `cw` at the version of section 1, and the add-on beside it | NOT MEASURED, the same reason |
| The candidate before it merges | in a clone at the candidate's commit, load the two folders into a session: `claude --plugin-dir <clone>/plugins/combat-writing --plugin-dir <clone>/plugins/combat-writing-crew` (`claude --help` names the flag, given once per folder) | `/cw:help` prints the card | NOT MEASURED here: it needs a running Claude Code outside the build session's sandbox. It is how the candidate's own installed run loaded the plugins. The marketplace install above is run again after the merge, on `main` |
| First session | start `claude` in the project, then `/cw:help` | the help card; no error line from a hook | NOT MEASURED: it needs the install above |
| The question before outside models | in the session, with a key set for the add-on (`plugins/combat-writing-crew/README.md`), `/cw:sparring` with a draft; when the question comes, press the right arrow to open its choices | the question names every company you hold a key for, and each choice reads to its last word with no dots: "Yes, this time", "Yes, and never ask again on this computer", "No, Claude only". Only a real screen shows a cut | read by the release owner on a real screen on 2026-12-23: the question came and no cut was seen. No build session can measure it: it needs a real terminal and a key |
| No Node on the PATH | covered by the live proof `tests/no_node_live.js` (section 2) | the session's own work goes through | NOT MEASURED here: the live proofs need a plain terminal |
| Removal | `claude plugin uninstall cw`, then `claude plugin uninstall combat-writing-crew`, then `claude plugin marketplace remove learning-producers` | `claude plugin list` names neither; the project's `combat-writing/` folder stays, as `PRIVACY.md` says (neither plugin deletes a run) | NOT MEASURED: it changes the account's settings |

Before submission, the release owner also loads the plugin on each surface its users will use and tests its output there (`docs/directory-checklist.md`, "Submit page"). That row reads "not done here" until a person does it.

## 4. Complete rehearsal

The independent reviewer runs a whole piece through the installed candidate, with a draft and a brief they wrote or chose and the builder never saw. Each stage is one typed command in a session, but stage 16, which runs one script in a shell first; every stage's command and the host's last message go into the evidence folder, one file per stage, numbered in order. Use invented names and `example.com` for any person, company or address.

The rehearsal host's agent tool offers two models or more. The check: after stage 2, the `run.created` line of `<run>/log.jsonl` holds `"readers":2`. A host whose tool offers one model seats one fresh reader (`"readers":1`); it has no second reader for stages 6, 7 and 15 and no model for stage 16 to fall to, so it is not a release rehearsal host, and the rehearsal moves to one that offers two. The one-reader path is held by its tests: `tests/readers_check.js` seats one reader with `--readers 1` and refuses `--model-2` beside it, and the board, record, state, packet and order checks build runs with it.

| Stage | Typed command | Exercises |
|---|---|---|
| 1 | `/cw:help` | the card |
| 2 | `/cw:strategy` with the draft and the brief | the run folder, `draft.md`, `brief.md` |
| 3 | `/cw:sparring rate` (asking for a rating in your own words does the same) | every seat rates, the rating line first, never 7; asked in no way, no seat rates |
| 4 | `/cw:battle fq: <a question>` | the same question to every seat |
| 5 | `/cw:battle rerate n: <guidance asking for a rewrite of one part>` | a rewrite, and a rating again: a seat whose number changed says why in its own words, and the board shows the earlier number beside the new one |
| 6 | `/cw:battle sn: <a prompt>` | each seat reads the others; the second pass |
| 7 | `/cw:battle rerate` with, under it, `draft: <a revised draft>`, `sfq: <a question>` and `seat-2: <a note>` | a second draft, one seat's note, a rating against the new draft |
| 8 | `/cw:battle final` | the S/N read and the red-flag read |
| 9 | `/cw:champion shipped email to <an invented reader>` | canon frozen with the time and the channel |
| 10 | `/cw:champion result: <what came back>` | a dated line in the record |
| 11 | `/cw:champion insight: <an insight>` | the insight vault |
| 12 | `/cw:champion shipped <an https link>`, with the text of a page that holds the piece pasted in the same message after a `page:` line | the link recorded and not opened, by a script or by the host, and the count of canon's sentences found in the pasted page |
| 13 | `/cw:briefs` | the briefs list |
| 14 | `/cw:runs` | the runs list, newest first |
| 15 | a new piece pasted straight into `/cw:battle sn: <a prompt>`, with `brief <name>: <rules>` | a run that starts at battle, a named brief |
| 16 | the step the host takes when its agent tool refuses a seat's start, run by hand, since a refusal cannot be caused from this page: `node <plugin>/scripts/seat-fallback.js --run <run> --seat seat-1 --to "<a model the host's agent tool offers, not the one seat-1 runs on>" --reason "a rehearsal of a refused start" --round <the last round>`, then `/cw:battle fq: <a question>`. Seat-1 is a fresh reader wherever the host has an agent tool. Seat-2 is an outside seat when its record in `<run>/seats.json` holds a `provider` field; the script refuses an outside seat, and a fallback to the model a seat already starts on, each with its reason. | the script's one line names the fallback; the run's log holds a `seat.fallback` line; the next result's Models line names the fallback, its time and its reason. Whether the host calls the script on a real refusal is the host's, and this stage does not show it |
| 17 | close the session, open a new one, `/cw:runs <a word of the first run's id>`, then the line it prints, `/cw:battle run: <word> <your round>` | reopening a run |

A pass: every stage ends without an error, every seat answers every round it was sent, each round's board opens or the result line says why it did not, and nothing is left running (`ps` names no `claude` or `node` process of the rehearsal after the last stage). **Ran:** NOT MEASURED by this page's build session: the stages need the installed candidate of section 3 and model calls. The candidate's own installed run is the model for the stages.

## 5. Integrity checks

For each rated round of section 4, the reviewer writes down before reading the board what the round should show, then compares five surfaces with it. Run every command from the project folder, `<run>` the run folder in full.

| What should hold | Where to read it |
|---|---|
| Each seat's rating, and whether its answer passed | `node <plugin>/scripts/check-answer.js <run>/rounds/<nn-kind>/<seat>.answer.md --run <run>`: one line that begins `<seat> <name> finished round <nn-kind>: OK`, the rating and the word count after it, or, on an answer that failed its check, what happens next in plain words; then a JSON line, which holds the reasons |
| A changed rating, and a held one | the seat's cell in the round, on the board, in the record and in the state (`node <plugin>/scripts/render-state.js --run <run>`, the cell's `kind` and `from`): `was N` beside the new number when it changed, `held` when it is the same, the number alone when the seat had none before. No code judges the change |
| A seat whose rating changed says why | the seat's answer, `<run>/rounds/<nn-kind>/<seat>.answer.md`, in its own words; its packet, `<run>/rounds/<nn-kind>/<seat>.packet.md`, told it its latest number and to say why if the new one differs. The reviewer reads the reason; nothing marks it valid or INVALID |
| The board, the record and the state agree | `<run>/board.html`, `<run>/record.md`, and `node <plugin>/scripts/render-state.js --run <run>`: on all three, the same rating and the same earlier number or `held` for each seat in each round. The model a fresh reader started on is in the log's `seat.model` lines only where the start was measured. Where the log holds such lines, the record's "Models measured" and the board's Run details tab show the latest one for each seat and round; compare the two with the latest in the log. A fresh reader with no such line for a round was not measured: list it apart, and expect no measured line for it on either page. The state names each seat's model as it stands (`seats`) and the Models line (`models_line`), not a model for each round |
| The log is the source of truth | `<run>/log.jsonl`: one `answer.checked` line per check, one `packet.built` line per packet; the board, the record and the state are rendered from it |

**A changed rating.** This release carries no credit: no `MOVED BY` line, no credit check and no verdict of valid or INVALID on a changed rating (`RULINGS.md`, "The credit is cut from this release"; known limit `KL-reason` in `docs/known-limits.md`). A seat whose rating changed says why in its own words, and the record, the board and the state show the earlier number beside the new one, or `held`.

Cases the rehearsal includes on purpose, each with the answer written by hand into the seat's answer file before `check-answer.js` runs:

- a rated answer whose number changed, with a `MOVED BY` line or with none: the cell reads `was N` either way, and nothing is judged;
- a rated answer with the same number as the seat's last: the cell reads `held`;
- a `RATING:` line in an answer to a round that asked for no rating: no error and no number; the cell reads `critique`.

<plugin> stands for the installed plugin's folder, which `claude plugin list --json` names, or `plugins/combat-writing` in a clone. **Ran:** the three cases on an invented run built with the scripts of a clone, by this page's build session (the commands above, `check-answer.js` and `render-state.js`); the installed rehearsal of section 4 is NOT MEASURED, because it needs the install of section 3. The regression tests `tests/flip_check.js`, `tests/rating_contract_check.js`, `tests/record_check.js`, `tests/board_check.js` and `tests/state_check.js` hold these cases on every pull request.

## 6. Privacy and listing

The reviewer compares what the rehearsal did with what the pages say, line by line. A difference is fixed in the page or in the code before submission.

| Compare | With |
|---|---|
| Every file the rehearsal wrote: `find <project>/combat-writing -type f`, and the plugin's data folder Claude Code names | `PRIVACY.md`, "The plugin (cw): what it stores, and where"; `docs/plugin-map.md`, "What is written where" |
| Every program the plugin started: the session's transcript | the listing README, "What it runs, sends and fetches"; `docs/plugin-map.md`, "What runs where" |
| Every outside call of the `cw` plugin: none; the link given to `shipped` is recorded and never opened, by a script or by the host | the listing README, `PRIVACY.md`, and `network.hosts` (empty) in `plugins/combat-writing/.claude-plugin/plugin.json` |
| What the log holds: `<run>/log.jsonl` | `PRIVACY.md`, the paragraph on the record and the log |
| Retention, as `PRIVACY.md` gives it: neither plugin deletes a run or an inbox file; the reader-scope hook keeps its records in the plugin's data folder, one folder for each session. A session's folder can be removed once no reader was started or first placed in it for 30 days. The removal happens at a later session start or a later start of a reader, twenty sessions at one start at the most. A reader's start never removes its own session's folder; a session start excludes none, so a resumed session past its 30 days can lose its own (`plugins/combat-writing/hooks/seat-scope.js`). With no later start, the records stay. What an earlier version wrote for reading aloud (recordings in a run folder, `combat-writing/voices.json`, a text file in the system's temporary folder) is neither read nor removed | `PRIVACY.md`, "The plugin (cw): what it stores, and where" and "Removing your data"; the data-handling answers drafted in `docs/directory-checklist.md`, "Submit page" |
| The listing: the description and the README | `plugins/combat-writing/.claude-plugin/plugin.json` and `plugins/combat-writing/README.md`; `tests/second_copy_check.js` holds the README's card to the help skill's |

**Ran:** the pages and the manifest were read; the comparison with a rehearsal's files is NOT MEASURED until section 4 runs.

## 7. Directory submission

The release owner's steps, in the portal at claude.ai/directory/manage. Nothing here is done by a build session.

1. Merge the candidate's pull request after every read passes. The merge to `main` tags `cw--v<version>` and cuts its GitHub Release (`.github/workflows/checks.yml`, the `tag` job). Check: `gh release view cw--v<version>` shows the Release.
2. **Source:** repository `LearningProducers/CombatWriting-Plugin`, plugin path `plugins/combat-writing`, branch `main`. The add-on's folder is not submitted.
3. **Validate.** Three holds for a reviewer are expected and accepted (`docs/directory-checklist.md`, "The holds this pass expects"): the bundled fonts, a hook's script that calls another file of the plugin, and the hooks being Node files. A finding marked **Blocks** stops the submission: fix on a branch, then start again at section 1.
4. **Listing details** are read from `plugin.json` and the README; confirm they show the version of section 1.
5. **Data handling:** the answers drafted in `docs/directory-checklist.md`, "Submit page", confirmed by the release owner against section 6.
6. **Compliance:** the contact address in `SUPPORT.md` and the four acknowledgements.
7. Record in the evidence folder: the date, the commit submitted, what Validate showed, and the submission's state as the portal shows it.

**Ran:** NOT MEASURED; the portal is the release owner's alone.

## 8. Recovery

| Situation | What to do |
|---|---|
| The previous known-good version | the newest `cw--v<version>` tag before the candidate that has a GitHub Release: `gh release list` |
| A defect found after the merge | a pull request that reverts the change on a new branch, with the version raised again (the bump rule in `CLAUDE.md` only moves a version up), through the same checks; the person runs `claude plugin update cw` and restarts |
| A defect found after the listing is live | the same pull request; how the directory takes a new commit of a live listing is NOT MEASURED, so the release owner reads the portal before promising a date to anyone |
| Existing runs | a run keeps its own `log.jsonl`; each round is rendered again by the version installed. A changed rating in an older run shows as this version shows any: the earlier number beside the new one, with no credit and no verdict on it (`RULINGS.md`, "The credit is cut from this release"; `docs/known-limits.md`, `KL-reason`) |
| A person reports a problem | the support address and the issues page in `SUPPORT.md`; a security concern by mail, never as a public issue |
| A security incident | stop the next release; write what was reached and by what; fix on a branch through sections 2 to 6; tell the people affected through the support address |

## 9. Evidence

One folder per candidate, `tests/release-runs/cw-<version>/`, in the candidate's own pull request, so the evidence is reviewed with the code:

- `README.md`: section 1's values, the tested commit among them, the stages with each one's exit and time, what the run showed, and the release decision: **submit** or **hold**, with its reason and who made it;
- one file per stage of section 4, the typed command and the host's last message;
- the records of the rehearsal's runs, `record.md`, with every person, company and address invented;
- section 2's outputs and section 5's comparison, one line per case;
- the limits that stay, each with its reach, pointed at by its Id in `docs/known-limits.md` and not copied here.

What happens after the merge (section 7's record, the portal's state) goes into the same folder through a new pull request, with the version unchanged, since the folder is outside the plugin.

Before the folder is committed, the reviewer takes out every host session id and every path of their own machine: the last such folder left the tree for holding both (commit `7eaa8d8`). A screenshot is kept only where text cannot show the thing (the board's layout). A record that holds a real person's name, a real address or a key is not committed: invent the data again and rerun the stage.
