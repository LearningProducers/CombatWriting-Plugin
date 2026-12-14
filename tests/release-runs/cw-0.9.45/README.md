<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->

# The installed run of cw 0.9.45 and combat-writing-crew 0.5.37

A record of Combat Writing™, the plugin in this source-available repository. Step 3 of the release candidate: the branch's plugins loaded by `--plugin-dir` into headless Claude Code sessions, one session per typed command, step 1's own pastes, in a fresh project. Each session ran in the Bash sandbox, its file tools held to the project and the clone. The pieces and the reader are invented. The run's home folder is shown as `~`.

## Ground

~~~~text
head d855f557d6b9ade64302dbc62622957c1f5fe22c
claude 2.1.346 (Claude Code)
started 2026-12-14T19:11:08Z
~~~~

## Stages

~~~~text
stage 01-help: exit 0, 7s
stage 01-help: sandbox blocks 1 in a5484c0f-960e-487f-97f6-6c575ff1ed1b.jsonl
stage 02-strategy: exit 0, 48s
stage 02-strategy: sandbox blocks 1 in 803efc25-353c-414f-8b6e-0f29dd3dd411.jsonl
stage 03-sparring: exit 0, 82s
stage 03-sparring: sandbox blocks 1 in 64277e79-2499-4f56-b356-a1ecb8bce03c.jsonl
stage 04-battle-fq: exit 0, 86s
stage 04-battle-fq: sandbox blocks 1 in ab30c8e3-5701-4134-bff8-1968f4964b15.jsonl
stage 05-battle-n-rewrite-rerate: exit 0, 86s
stage 05-battle-n-rewrite-rerate: sandbox blocks 1 in 6911b762-3abc-433e-8b7c-3715a5a070c1.jsonl
stage 06-battle-sn: exit 0, 92s
stage 06-battle-sn: sandbox blocks 1 in 308d61ab-330f-42b7-9e77-cdd5c69d6c17.jsonl
stage 07-battle-draft2-sfq-seat3-rerate: exit 0, 99s
stage 07-battle-draft2-sfq-seat3-rerate: sandbox blocks 1 in 2faa0ebb-74bf-4183-93ce-8f79bd6db2b0.jsonl
stage 08-battle-final: exit 0, 103s
stage 08-battle-final: sandbox blocks 1 in df21f649-88ed-4660-9bda-ed3ab7278b15.jsonl
stage 09-champion-shipped-email: exit 0, 14s
stage 09-champion-shipped-email: sandbox blocks 1 in 2ffbcbcd-d8a0-4e7c-a09f-3fa606cc37fd.jsonl
stage 10-champion-result: exit 0, 19s
stage 10-champion-result: sandbox blocks 1 in b730f8cd-9724-4465-beb3-71c650f6d3e3.jsonl
stage 11-champion-insight: exit 0, 15s
stage 11-champion-insight: sandbox blocks 1 in 81b6d780-94ef-4922-a785-44520c201c8f.jsonl
stage 12-champion-shipped-link: exit 0, 23s
stage 12-champion-shipped-link: sandbox blocks 1 in 2d29cf95-683b-4368-a35d-1216efe736fd.jsonl
stage 13-briefs: exit 0, 6s
stage 13-briefs: sandbox blocks 1 in 5ffaf0e2-eaee-44d1-b0af-a2297ba8ef6b.jsonl
stage 14-runs: exit 0, 6s
stage 14-runs: sandbox blocks 1 in a9a5ce9e-2c5d-4a81-b907-b754663647e5.jsonl
stage 15-battle-first-named-brief-sn: exit 0, 150s
stage 15-battle-first-named-brief-sn: sandbox blocks 1 in 812ac1fb-bbd7-493f-b94d-cf2e00fd5c4d.jsonl
~~~~

## Files

- `01-help.md`
- `01-proved-check.md`
- `02-strategy.md`
- `03-sparring.md`
- `04-battle-fq.md`
- `05-battle-n-rewrite-rerate.md`
- `06-battle-sn.md`
- `07-battle-draft2-sfq-seat3-rerate.md`
- `08-battle-final.md`
- `09-champion-shipped-email.md`
- `10-champion-result.md`
- `11-champion-insight.md`
- `12-champion-shipped-link.md`
- `13-briefs.md`
- `14-runs.md`
- `15-battle-first-named-brief-sn.md`
- `check.md`
- `cleanup.md`
- `runs/2026-12-14-1911-hi-dana.record.md`
- `runs/2026-12-14-1922-this-week-the-rye.record.md`

## What the run showed

- Every stage exited 0 inside its bound, and every stage transcript held the sandbox block. No tool call was refused in any stage, Bash included. The end check found every file the stages should make, and the cleanup found nothing left running.
- Run A (the cold email): every seat answered every round, and each round's board was opened by the plugin's hook. No seat flipped, so 1a's quote path did not run live. Seat-2's S/N read ran over its cap twice and was cut at 250 words, as the rule says.
- Run B (the menu note, battle first, the saved brief `menu-notes`): the first-round SN ran both passes, and all three seats wrote a second pass.
- The board after the email `shipped` was not opened. In that one call the host wrote the run folder as a shell variable (`--run $R`). The champion skill tells it to write the folder in full, and the hook opens only a literal `--run` path. The hook showed the board's path and the failed opener's line instead. Step 1's email `shipped`, with a literal path, opened its board.
- The `shipped` link to example.com reads "not live". The fetch ran inside the stage's sandbox, whose proxy failed the certificate check (curl exit 60), as in step 1.
- A stage's printed text is the host's last message, and in several stages that message was written before seat-1 returned ("seat-1 is still reading"). The run's log shows seat-1 answered and was checked in every round before the stage ended.
- The pickers and the approval dialog were not run: the dialog tool was withheld by the run's flags (`--disallowedTools AskUserQuestion`), so no call to it was made and each stage ended on the text Next line.
