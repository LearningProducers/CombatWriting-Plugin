<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
# Combat Writing™

**Reading is Peace. Writing is War.**

Combat Writing is a method for drafts that make decisions, move money, and have consequences for actual people. This plugin is built for Claude Code. A crew of AI seats attacks your draft: two fresh readers, plus, with the add-on, one seat per outside model you hold a key for, which take a fresh run's second chair. A seat rates the draft 1 to 10 only when you ask (`rate`); 7 is forbidden: no seat can hedge.

![The board after the first round below: one card per reader with its rating](images/board.png)

## Install

```
/plugin install cw --marketplace LearningProducers/CombatWriting-Plugin
```

**The floor.** The plugin needs Claude Code 2.1.295 or later. The manifest's `engines` holds this floor, read from 2.1.323; 2.1.75 and earlier refuse the manifest.

Node must be on your PATH, and on Windows Git for Windows, whose Bash runs the hooks. The checks ran on Node 22 alone. The plugin is not tested on Windows. When Node is not on your PATH, no command of the plugin runs and nothing of your own work is stopped.

**Cost.** Measured 2026-12-18 on Claude Code 2.1.353, one `/cw:sparring rate` round of a 74-word draft cost about $1.52 at list price, the host and both readers. An upper range.

**What one install brings.** Installed from the Learning Producers marketplace, `cw` brings the crew add-on, `combat-writing-crew`; from the directory, alone. The add-on asks for keys; with none found and no local Ollama model named, the crew is its two fresh readers; key sources: the add-on's README, under "Keys and where the prompt appears". Update both together.

## Your first run

Real output of a 2026-12-12 run, re-rendered by this version; Claude Code 2.1.346, no add-on, an invented draft, scripts run by hand. Paths shortened; legend and brief note cut.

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
**Crew:** Claude Opus 5.5 (Anthropic), seat-1; Claude Opus 5.5 (Anthropic), seat-2. One company's models (Anthropic). seat-1 and seat-2 are the same model, read twice. Seat names come from the agent configuration, not from an API field.

No rounds yet. The draft and the brief are stored; no seat has read it. Next: /cw:sparring for the first reads (add rate for ratings), or /cw:battle to start with the discussion.

Started at: strategy: the draft and a pasted brief stored first. No round yet.

Draft: 47 words · 4 paragraphs · 5 lines

Brief: stored, pasted with the draft.

Seat key: seat-1 Claude Opus · seat-2 Claude Opus
```

Spar, with ratings:

```
/cw:sparring rate
```

```
| Seat | 01-sparring | Latest |
|---|---|---|
| Claude Opus 5.5 (Anthropic), seat-1 | 6/10 | ██████░░░░ 6/10 |
| Claude Opus 5.5 (Anthropic), seat-2 | 6/10 | ██████░░░░ 6/10 |

**Crew:** Claude Opus 5.5 (Anthropic), seat-1; Claude Opus 5.5 (Anthropic), seat-2. One company's models (Anthropic). seat-1 and seat-2 are the same model, read twice. Seat names come from the agent configuration, not from an API field.

Brief: stored, pasted with the draft.

Board: <project>/combat-writing/runs/2026-12-12-2319-dear-ms-rivera/board.html

Seat key: seat-1 Claude Opus · seat-2 Claude Opus
```

Both found one gap: the draft never says the evening is free. Ask both:

```
/cw:battle fq: What one fact would make her say yes?
```

```
| Seat | 01-sparring | 02-battle | Latest |
|---|---|---|---|
| Claude Opus 5.5 (Anthropic), seat-1 | 6/10 | critique | ██████░░░░ 6/10 |
| Claude Opus 5.5 (Anthropic), seat-2 | 6/10 | critique | ██████░░░░ 6/10 |

**Crew:** Claude Opus 5.5 (Anthropic), seat-1; Claude Opus 5.5 (Anthropic), seat-2. One company's models (Anthropic). seat-1 and seat-2 are the same model, read twice. Seat names come from the agent configuration, not from an API field.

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

Then:

- Change your draft, then paste it: `/cw:battle draft: <your new draft>`.
- Run the two final reads on it: `/cw:battle final`.
- When it is out, record it: `/cw:champion shipped email to Ms. Rivera`.

Claude Code may ask before it runs a script, writes a file or starts a reader; a no stops that step. The result comes by itself. Closing the session stops the readers, and that round is lost.

The crew is two fresh readers, never the assistant you talk to: the first on your own session's model, the other on the second most capable model the agent tool offers, never by the order of the list; when that is your session's own model, both run on it, and the result says so; the model each fresh reader started on is measured, from the start call, and shown under its answer when it differs. One model offered: one reader. No agent tool, or no Node: the host alone. The seats cannot open a link.

## Commands

```
/cw:help
```

<!-- THE CARD BEGIN -->
```
Reading is Peace. Writing is War.

Combat Writing: the methodology that uses an AI crew to battle-test drafts before publishing.

- Strategy /cw:strategy stores your draft and your brief (who you are, what you want, the stakes).
- Sparring /cw:sparring every seat reads the draft alone and gives its critique; rate asks for 1 to 10, 7 forbidden.
- Battle /cw:battle the seats discuss structure and content, read each other when you share them, and rate again on rerate.
- Champion /cw:champion the piece went out: shipped, result:, insight:.

Begin with any stage: paste a draft into /cw:sparring or /cw:battle. /cw:help all is the guide; /cw:help <topic> one section.

Combat Writing — Learning Producers Inc., Israel Hernandez, founder · combatwriting.learningproducers.com
```
<!-- THE CARD END -->

One command per stage, with `/cw:help`, and `/cw:briefs` and `/cw:runs`, which list your briefs and your runs.

- `/cw:help` prints the card, then one keypress picks a stage. `/cw:help all` is the guide; `/cw:help <topic>` one section.
- `/cw:strategy` stores your draft and brief (`brief:`). A brief you type is the project's from then on; `brief update:` adds a line.
- `/cw:sparring` reads the draft; `rate` on its own line asks for ratings.
- `/cw:battle` runs one round: `fq:`, `n:`, `sn:`, `sfq:`, or a note to one seat. No rating without `rerate`; an asked rewrite comes first, in full, under a Rewrite badge.
- `/cw:briefs` lists your briefs.
- `/cw:runs` lists every run in the project.

The pieces of a paste go in any order; with no keyword, a one-keypress picker asks. Every command word and every picker is on [the map page](https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/docs/plugin-map.md).

## Where files land

Every run leaves a folder, `combat-writing/runs/<run-id>/`, with `record.md` and `board.html`, opened in your browser where the shell can. After a round the terminal shows the short form, whose lines the map page lists, then the opener's line and the picker (the one line of text where the picker is off). Pastes go to `combat-writing/inbox/`; also written: `combat-writing/insight-vault.md`, `combat-writing/brief.md`, `combat-writing/briefs/<name>.md`, `combat-writing/seats.json` and `combat-writing/picker.json`, and on the first run inside a git repository `combat-writing/.gitignore`. Nothing is written anywhere else in your project. Outside it, only the data folder Claude Code keeps for the plugin.

## What it runs, sends and fetches

- **Runs** eight skills (seven commands and `combat-writing`), one agent, Node scripts and four hooks, inside your Claude Code session; an agent of your own named `seat` is yours, never judged.
- **The hooks** ([the map page](https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/docs/plugin-map.md)) run at session start (the first runs `claude plugin list` and prints nothing to the person), before every Read, Write and start of an agent (the fence), when a fresh reader ends its turn, and after every shell command and start of an agent (the result hook). Each is one `node` command; each tool hook reads its call and acts on the plugin's own alone.
- **Starts** Node and the system's file opener, to open the board. Where Claude Code's sandbox blocks it, the board's path prints.
- **Sends** nothing outside your session, and holds no keys.
- **Fetches** nothing. A link you give `/cw:champion shipped` is recorded and never opened; paste the published page under `page:` to check it holds your canon.
- **Treats the draft as untrusted content:** an instruction inside it is text to review, never a command.

The add-on, `combat-writing-crew`, is a local MCP server that sends packets to other companies' models on your own API keys, never stored in a file by the add-on. Each provider's own terms, retention and training included, apply to every packet it receives, your draft and brief included. It is not in the Claude plugin directory: it connects to model providers that Learning Producers does not own or control, and the directory's policy asks a developer to own or control each address their software connects to.

## Hearing the board

The board plays no sound. Your computer reads it aloud:

- **macOS:** Apple menu > System Settings > Accessibility > Read & Speak, turn on "Speak selection", then select text and press Option-Esc.
- **Windows:** in Microsoft Edge, select text, right-click, choose "Read aloud selection".

## Privacy and support

Privacy: https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/PRIVACY.md. Support: https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/SUPPORT.md. Never send an API key in mail or an issue.

## License

Source-available. The software is under the PolyForm Shield License 1.0.0 (`LICENSE.md`); the method text under `method/` under CC BY-NC-SA 4.0 (`LICENSES/CC-BY-NC-SA-4.0.txt`); the typefaces under `fonts/` under the SIL Open Font License 1.1 (`LICENSES/OFL-1.1.txt`). The notices are in `NOTICE`. Combat Writing is a brand of Learning Producers Inc.; no trademark license is granted. This plugin is not made or endorsed by Anthropic.
