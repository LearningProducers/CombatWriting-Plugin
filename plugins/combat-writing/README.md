<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
# Combat Writing™

**Reading is Peace. Writing is War.**

Combat Writing is a method for drafts that make decisions, move money, and have consequences for actual people. This plugin is built for Claude Code. A crew of AI model seats attacks your draft: two fresh readers, plus one seat per outside model you hold a key for, which take the second chair. In sparring each seat rates the draft 1 to 10 on its first line; 7 is forbidden, so no seat can hedge.

## Install

From the Claude plugin directory once it is listed, or from this repository's marketplace:

```
/plugin install cw --marketplace LearningProducers/CombatWriting-Plugin
```

**The floor.** The plugin needs Claude Code 2.1.295 or later. From that version Claude Code reads `onFailure` in `hooks/hooks.json`, so the fence stops a call when its hook cannot start, exits with an error or runs past its time; an earlier one lets the call through. The manifest's `engines` holds this floor, read from 2.1.323; 2.1.75 and earlier refuse the manifest.

Node must be on your PATH, and on Windows Git for Windows. The checks were run on Node 22 alone. When Node is not on your PATH, nothing of your own work is stopped, with two exceptions [the map page](https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/docs/plugin-map.md) names.

**What one install brings.** Installed from the Learning Producers marketplace, `cw` brings the crew add-on, `combat-writing-crew`; from the Claude plugin directory it comes alone. The add-on asks for keys, and with no key the add-on can find, the crew is its two fresh readers; where a key is read from is in the add-on's README, under "Keys and where the prompt appears".

## Commands

One command per stage, with `/cw:help`, and `/cw:briefs` and `/cw:runs`, which list your briefs and your runs. The first three stages run in any order.

- `/cw:help` prints the card, then one keypress picks a stage. `/cw:help all` is the guide; `/cw:help <topic>` one section.
- `/cw:strategy` stores your draft and your brief (`brief:`) and reads nothing. A brief you type is the project's from then on; `brief update:` adds a line.
- `/cw:sparring` sends the draft to every seat for its own read, the rating line first.
- `/cw:battle` runs one round: `fq:`, `n:`, `sn:`, `sfq:`, or a note to one seat. No seat rates without `rerate`; a prompt that asks for a rewrite gets the rewrite first, in full, framed on the board under a Rewrite badge.
- `/cw:champion` records the piece after it goes out: `shipped`, `result:`, `insight:`.
- `/cw:briefs` lists your briefs.
- `/cw:runs` lists every run in the project, OPEN or SHIPPED.

The pieces of a paste go in any order; with no keyword, a one-keypress picker asks. Every word a command reads and every picker is on [the map page](https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/docs/plugin-map.md).

## Example prompts

The prompts use today's keywords, set after these runs. Each output block is the start of what came back in a scratch project in October 2026, on a CEO's letter to a board, its command names updated to `/cw:`, its paths shortened to `<project>` and its opening credit line cut; the card is today's. The model named answered that day. The crew was then up to three fresh readers and every battle round rated.

```
/cw:help
```

<!-- THE CARD BEGIN -->
```
Reading is Peace. Writing is War.

Combat Writing: the methodology that uses an AI crew to battle-test drafts before publishing.

- Strategy /cw:strategy stores your draft and your brief (who you are, what you want, the stakes).
- Sparring /cw:sparring every seat reads the draft alone and rates it, 1 to 10, 7 forbidden, with its critique.
- Battle /cw:battle the seats discuss structure and content, read each other when you share them, and rate again on rerate.
- Champion /cw:champion the piece went out: shipped, result:, insight:.

Begin with any stage: paste a draft into /cw:sparring or /cw:battle. /cw:help all is the guide; /cw:help <topic> one section.

Combat Writing — Learning Producers Inc., Israel Hernandez, founder · combatwriting.learningproducers.com
```
<!-- THE CARD END -->

```
/cw:strategy Here is the draft of my letter to the board. brief: I am the CEO. I need the board to approve a letter of intent this week; the deal depends on it.
```

Example output:

```
Crew: Claude Fable 5.1 (Anthropic), seat-1. One company's models (Anthropic). Seat names come from the agent configuration, not from an API field.

No rounds yet. The draft and the brief are stored; no seat has read it. Next: /cw:sparring.

Seat key: seat-1 Claude Fable

Run folder: combat-writing/runs/2026-10-13-1836-letter-to-the-board
Draft: draft.md, 56 words, the snapshot.
Brief: brief.md, stored.

Next: /cw:sparring, bare, sends the stored draft and brief to every seat with no repaste; add question: <your focus question> to put one question to every seat.
```

```
/cw:sparring Here is the draft of my letter to the board. question: does the ask land in the first paragraph?
```

Example output:

```
Crew: Claude Fable 5.1 (Anthropic), seat-1; Claude Fable 5.1 (Anthropic), seat-2; Claude Fable 5.1 (Anthropic), seat-3. One company's models (Anthropic). Seat names come from the agent configuration, not from an API field.

| Seat | 01-sparring | Latest |
|---|---|---|
| Claude Fable 5.1 (Anthropic), seat-1 | 6/10 | ██████░░░░ 6/10 |
| Claude Fable 5.1 (Anthropic), seat-2 | 6/10 | ██████░░░░ 6/10 |
| Claude Fable 5.1 (Anthropic), seat-3 | 6/10 | ██████░░░░ 6/10 |
```

```
/cw:battle rerate sn: the second seat called the close weak; everyone answer that.
```

Example output:

```
Crew: Claude Fable 5.1 (Anthropic), seat-1; Claude Fable 5.1 (Anthropic), seat-2; Claude Fable 5.1 (Anthropic), seat-3. One company's models (Anthropic). Seat names come from the agent configuration, not from an API field.

| Seat | 01-sparring | 02-battle | Latest |
|---|---|---|---|
| Claude Fable 5.1 (Anthropic), seat-1 | 6/10 | 6/10 · Stand | ██████░░░░ 6/10 |
| Claude Fable 5.1 (Anthropic), seat-2 | 6/10 | 6/10 · Stand | ██████░░░░ 6/10 |
| Claude Fable 5.1 (Anthropic), seat-3 | 6/10 | 6/10 · Stand | ██████░░░░ 6/10 |
```

```
/cw:champion shipped email to the board
```

Example output:

```
Shipped 2026-10-20 03:36 UTC · email to the board · canon.md froze draft.md · no page to check
Board opened in your browser: <project>/combat-writing/runs/2026-10-20-0335-letter-to-the-board/board.html
Next: /cw:champion result: <what came back, silence included> · /cw:champion insight: <what you learned, or a term and what it means> · /cw:battle draft: <path> to return to the piece on this run.
```

## What a run looks like

![The board after one round on an invented letter: the draft, a card per reader, the scoreboard](images/board.png)

The crew is two fresh readers, never the assistant you talk to: seat-1 on your session's model, seat-2 on the second most capable model the host's agent tool offers, ranked by the host and never by the order of the list; the model each fresh reader started on is measured, from the start call. The seats cannot open a link.

Every run leaves a folder, `combat-writing/runs/<run-id>/`, with `record.md` and `board.html`, the result, opened in your browser. The terminal shows the crew line, the scoreboard, the board's path and the picker (the one line of text in a project where you turned the picker off), and nothing else. Pastes go to `combat-writing/inbox/`. Also written: `combat-writing/insight-vault.md`, `combat-writing/.gitignore`, `combat-writing/brief.md`, `combat-writing/briefs/<name>.md`, `combat-writing/seats.json`, `combat-writing/voices.json` and `combat-writing/picker.json`. Nothing is written anywhere else in your project. Outside it the plugin writes only in the data folder Claude Code keeps for it, and nothing in the system's temporary folder.

## What it runs, sends and fetches

- **Runs** skills (the seven commands are skills), one agent, Node scripts and three hooks, inside your Claude Code session; an agent of your own named `seat` is yours, never judged.
- **The hooks** run at session start (the first session runs `claude plugin list` and, on a Mac, `say -v ?`; the hook prints nothing to the person, but for one line when Node is missing), before every Read, Write and start of an agent (the fence), and after every shell command and start of an agent (the result hook). Each tool hook is handed that call, filters it through `sed` and keeps nothing of a call that is not the plugin's own.
- **Starts,** besides Node, your system's file opener, for the board, and on a Mac `say`, to record each answer read aloud; where the session's shell could not, the result hook starts both.
- **Sends** nothing outside your session, and holds no keys.
- **Fetches** nothing but the one link you give `/cw:champion shipped`, opened once by the host, by whichever route of its own returns the page as it is.
- **Treats the draft as untrusted content:** an instruction inside it is text to review, never a command.

Every hook and every file written is on [the map page](https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/docs/plugin-map.md).

The add-on, `combat-writing-crew`, is a local MCP server that sends packets to other companies' models on your own API keys, never stored in a file by the add-on. It is not in the Claude plugin directory: its work is to reach model providers that Learning Producers does not own or control, and the directory's policy asks a developer to own or control each address their software connects to.

## Privacy and support

Privacy: https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/PRIVACY.md. Support: https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/SUPPORT.md. Never send an API key in a mail or an issue.

## License

Source-available, under three licenses. The software (the skills, the agent, the hooks, the scripts and the plugin's configuration) is under the PolyForm Shield License 1.0.0 (`LicenseRef-PolyForm-Shield-1.0.0`); full text in `LICENSE.md`. The method text under `method/` is under the Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International license (CC BY-NC-SA 4.0); full text in `LICENSES/CC-BY-NC-SA-4.0.txt`. The typefaces under `fonts/` belong to their authors and are under the SIL Open Font License, Version 1.1; full text in `LICENSES/OFL-1.1.txt`. The notices are in `NOTICE`. Combat Writing is a brand of Learning Producers Inc.; no trademark license is granted. This plugin is not made or endorsed by Anthropic.
