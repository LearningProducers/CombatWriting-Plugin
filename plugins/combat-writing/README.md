<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
# Combat Writing™

**Reading is Peace. Writing is War.**

Combat Writing is a method for drafts that make decisions, move money, and have consequences for actual people. This plugin is built for Claude Code. A crew of AI model seats attacks your draft: two fresh readers, plus, with the add-on, one seat per outside model you hold a key for, which take the second chair. In sparring each seat rates the draft 1 to 10 on its first line; 7 is forbidden, so no seat can hedge.

![The board after the first round of the run below: the draft, the round's prompt, one card per reader with its rating and its verdict](images/board.png)

## Install

```
/plugin install cw --marketplace LearningProducers/CombatWriting-Plugin
```

**The floor.** The plugin needs Claude Code 2.1.295 or later. From that version Claude Code reads `onFailure` in `hooks/hooks.json`, so the fence stops a call when its hook cannot start, exits with an error or runs past its time; an earlier one lets the call through. The manifest's `engines` holds this floor, read from 2.1.323; 2.1.75 and earlier refuse the manifest.

**Update Claude Code first.** On 2.1.76 to 2.1.294 it installs, but its fence fails open: a reader is not held to its two files if the hook fails.

Node must be on your PATH, and on Windows Git for Windows. The checks were run on Node 22 alone. Windows without Git Bash is not supported: never measured. When Node is not on your PATH, nothing of your own work is stopped, with two exceptions [the map page](https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/docs/plugin-map.md) names.

**Cost.** Each round starts two fresh readers on your Claude plan, each about 57,000 tokens in the run below.

**What one install brings.** Installed from the Learning Producers marketplace, `cw` brings the crew add-on, `combat-writing-crew`; from the Claude plugin directory it comes alone. The add-on asks for keys; with none found and no local Ollama model named, the crew is its two fresh readers; key sources: the add-on's README, under "Keys and where the prompt appears".

## Your first run

Real output of a 2026-12-12 run, re-rendered by this version; Claude Code 2.1.346, no add-on, an invented draft. Scripts run by hand, as each skill says. Paths shortened; the Seats line, the legend and the brief note are cut.

Store draft and brief:

```
/cw:strategy Dear Ms. Rivera,

Your library's reading club doubled this fall. I run a writing workshop for adults who want to finish one piece a month.

Could we try one evening session in January? I can bring the handouts and stay to stack the chairs.

Thank you,
Sam

brief: I run a small writing workshop for adults. I want one free trial evening at the town library in January. The branch manager does not know me: this is a cold email. If she says yes, the workshop gets a room it can grow in.
```

```
**Crew:** Claude Opus 5.5 (Anthropic), seat-1; Claude Opus 5.5 (Anthropic), seat-2. One company's models (Anthropic). Seat names come from the agent configuration, not from an API field.

No rounds yet. The draft and the brief are stored; no seat has read it. Next: /cw:sparring for the first reads and ratings, or /cw:battle to start with the discussion.

Started at: strategy: the draft and a pasted brief stored first. No round yet.

Draft: 47 words · 4 paragraphs · 5 lines

Brief: stored, pasted with the draft.

Seat key: seat-1 Claude Opus · seat-2 Claude Opus
```

Spar, no second paste:

```
/cw:sparring
```

```
**Crew:** Claude Opus 5.5 (Anthropic), seat-1; Claude Opus 5.5 (Anthropic), seat-2. One company's models (Anthropic). Seat names come from the agent configuration, not from an API field.

| Seat | 01-sparring | Latest |
|---|---|---|
| Claude Opus 5.5 (Anthropic), seat-1 | 6/10 | ██████░░░░ 6/10 |
| Claude Opus 5.5 (Anthropic), seat-2 | 6/10 | ██████░░░░ 6/10 |

Brief: stored, pasted with the draft.

Board: <project>/combat-writing/runs/2026-12-12-2319-dear-ms-rivera/board.html

Seat key: seat-1 Claude Opus · seat-2 Claude Opus
```

Both readers found one gap: the brief says the evening is free; the draft never does.

Ask both:

```
/cw:battle fq: What one fact would make her say yes?
```

```
**Crew:** Claude Opus 5.5 (Anthropic), seat-1; Claude Opus 5.5 (Anthropic), seat-2. One company's models (Anthropic). Seat names come from the agent configuration, not from an API field.

| Seat | 01-sparring | 02-battle | Latest |
|---|---|---|---|
| Claude Opus 5.5 (Anthropic), seat-1 | 6/10 | critique | ██████░░░░ 6/10 |
| Claude Opus 5.5 (Anthropic), seat-2 | 6/10 | critique | ██████░░░░ 6/10 |

Brief: stored, pasted with the draft.

Board: <project>/combat-writing/runs/2026-12-12-2319-dear-ms-rivera/board.html

Seat key: seat-1 Claude Opus · seat-2 Claude Opus
```

Keep an insight:

```
/cw:champion insight: a cold ask to a library says what it costs before anything else
```

```
Insight recorded 2026-12-12 in combat-writing/insight-vault.md: a cold ask to a library says what it costs before anything else
```

The crew is two fresh readers, never the assistant you talk to: seat-1 on your session's model, seat-2 on the second most capable model the host's agent tool offers, never by the order of the list; when that is your own, as above, none is passed; the model each fresh reader started on is measured, from the start call. One model offered: one reader. No agent tool: the host alone. The seats cannot open a link.

## Commands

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

One command per stage, with `/cw:help`, and `/cw:briefs` and `/cw:runs`, which list your briefs and your runs. The first three stages run in any order.

- `/cw:help` prints the card, then one keypress picks a stage. `/cw:help all` is the guide; `/cw:help <topic>` one section.
- `/cw:strategy` stores your draft and your brief (`brief:`). A brief you type is the project's from then on; `brief update:` adds a line.
- `/cw:battle` runs one round: `fq:`, `n:`, `sn:`, `sfq:`, or a note to one seat. No seat rates without `rerate`; a prompt the plugin reads as asking for a rewrite (the forming line ends ", a rewrite asked") gets the rewrite first, in full, framed on the board under a Rewrite badge.
- `/cw:briefs` lists your briefs.
- `/cw:runs` lists every run in the project, OPEN or SHIPPED.

The pieces of a paste go in any order; with no keyword, a one-keypress picker asks. Every word a command reads and every picker is on [the map page](https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/docs/plugin-map.md).

## Where files land

Every run leaves a folder, `combat-writing/runs/<run-id>/`, with `record.md` and `board.html`, opened in your browser. The terminal shows the crew line, the scoreboard, the board's path and the picker (the one line of text where the picker is off), and nothing else. Pastes go to `combat-writing/inbox/`. Also written: `combat-writing/insight-vault.md`, `combat-writing/brief.md`, `combat-writing/briefs/<name>.md`, `combat-writing/seats.json`, `combat-writing/voices.json` and `combat-writing/picker.json`, and on the first run inside a git repository `combat-writing/.gitignore`. Nothing is written anywhere else in your project. Outside it the plugin writes only in the data folder Claude Code keeps for it, and nothing in the system's temporary folder.

## What it runs, sends and fetches

- **Runs** skills (the seven commands are skills, and an eighth, `combat-writing`, holds the rules every command follows, and the host loads it on its own when a draft is put to the method), one agent, Node scripts and three hooks, inside your Claude Code session; an agent of your own named `seat` is yours, never judged.
- **The hooks** run at session start (the first runs `claude plugin list` and, on a Mac, `say -v ?`, and prints nothing to the person but one line when Node is missing), before every Read, Write and start of an agent (the fence), and after every shell command and start of an agent (the result hook). Each tool hook takes its call, filters it through `sed` and keeps nothing of any call but the plugin's own.
- **Starts,** besides Node, your system's file opener, for the board, and on a Mac `say`, to record each answer read aloud. Claude Code's sandbox blocks both, so the result hook runs them outside it, for a real run folder the command names.
- **Sends** nothing outside your session, and holds no keys.
- **Fetches** nothing but the one link you give `/cw:champion shipped`, opened once by the host, by whichever route of its own returns the page as it is.
- **Treats the draft as untrusted content:** an instruction inside it is text to review, never a command.

Hooks, files: [the map page](https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/docs/plugin-map.md).

The add-on, `combat-writing-crew`, is a local MCP server that sends packets to other companies' models on your own API keys, never stored in a file by the add-on. Each provider's own terms, retention and training included, apply to every packet it receives, your draft and brief included. It is not in the Claude plugin directory: its work is to reach model providers that Learning Producers does not own or control, and the directory's policy asks a developer to own or control each address their software connects to.

## Privacy and support

Privacy: https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/PRIVACY.md. Support: https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/SUPPORT.md. Never send an API key in a mail or an issue.

## License

Source-available. The software is under the PolyForm Shield License 1.0.0 (`LICENSE.md`); the method text under `method/` under CC BY-NC-SA 4.0 (`LICENSES/CC-BY-NC-SA-4.0.txt`); the typefaces under `fonts/` under the SIL Open Font License 1.1 (`LICENSES/OFL-1.1.txt`). The notices are in `NOTICE`. Combat Writing is a brand of Learning Producers Inc.; no trademark license is granted. This plugin is not made or endorsed by Anthropic.
