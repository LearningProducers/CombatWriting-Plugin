<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
# Combat Writing™

**Reading is Peace. Writing is War.**

Combat Writing tests a piece of writing before you send it: an email, a letter, a post, a pitch. You write the draft. Two AI readers tell you what is weak. They rate it 1 to 10 only when you ask; 7 is forbidden: no reader can hedge. It is built for Claude Code; you type its commands there.

![The board after the first round below: one card per reader](images/board.png)

## Install

```
/plugin install cw --marketplace LearningProducers/CombatWriting-Plugin
```

The plugin needs Claude Code 2.1.295 or later, and Node, which runs its scripts (nodejs.org).

**Cost.** Measured 2026-12-22 on Claude Code 2.1.355, host and one reader on Sonnet 5.6, the other on Opus 5.6, drafts under 200 words, list price: one `/cw:sparring rate` round $0.27 to $0.31, the final reads $0.40 to $0.42, one whole piece $1.68. A round measured 2026-12-18 cost $1.52.

## Your first run

Real output of a 2026-12-12 run of an invented draft, scripts run by hand, re-rendered by this version. Paths shortened; Seats line, legend, brief note cut.

**1. Give it your draft** and, after `brief:`, who you are, what you want and what is at stake.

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

**2. Have it read and rated.**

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

The reasons are on the board. If none opens, open the `Board:` line's file.

**3. Change your draft,** then paste it. The readers read it again (`rerate draft:` rates it too):

- `/cw:battle draft: <your new draft>`

Then the two final reads. S/N, signal to noise: how much of the draft does work. Red flags: factual errors and contradictions.

- `/cw:battle final`

**4. Send it yourself,** then record it:

- `/cw:champion shipped email to Ms. Rivera`

Claude Code may ask before a step; a no stops it. The result comes by itself. Closing the session stops the readers; answers already written are kept.

One question to both readers:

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

Keep what you learned:

```
/cw:champion insight: a cold ask to a library says what it costs before anything else
```

```
Insight recorded 2026-12-12 in combat-writing/insight-vault.md: a cold ask to a library says what it costs before anything else
```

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

A seat is one reader, the crew is all of them, the host is the Claude you talk to. One command per stage, `/cw:help`, and `/cw:briefs` and `/cw:runs`, which list your briefs and your runs.

- `/cw:help` prints the card, then one keypress picks a stage. `/cw:help all` is the guide; `/cw:help <topic>` one section.
- `/cw:strategy` stores your draft and brief. A brief you type is the project's from then on; `brief update:` adds a line.
- `/cw:sparring`: `rate` on its own line asks for ratings.
- `/cw:battle`, one round: `fq:`, `n:`, `sn:`, `sfq:`, or a note to one seat. No rating unless asked (`rerate`); an asked rewrite comes first, in full, under a Rewrite badge.
- `/cw:briefs` lists your briefs.
- `/cw:runs` lists every run in the project.

The pieces of a paste go in any order; with no keyword, a one-keypress picker asks. Every command word and every picker is on [the map page](https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/docs/plugin-map.md).

## What it needs

The manifest's `engines` holds the Claude Code floor, read from 2.1.323; 2.1.75 and earlier refuse it. Node must be on your PATH; on Windows, Git for Windows too, for its Bash. The checks ran on Node 22 and Node 24, never on Windows. When Node is not on your PATH, no command of the plugin runs and nothing of your own work is stopped. A hook that times out leaves one call unjudged.

**What one install brings.** Installed from the Learning Producers marketplace, `cw` brings the crew add-on, `combat-writing-crew`; from the directory, alone. The add-on asks for keys; with none found and no local Ollama model named, the crew is its two fresh readers; an outside model takes the second chair; key sources: the add-on's README, under "Keys and where the prompt appears". Update both together.

The crew is two fresh readers, never the host: the first on your session's model, the other on the second most capable model the agent tool offers, never by the order of the list; when both are the same model, the result says so; the model each fresh reader started on is measured, from the start call. One model offered: one reader. No agent tool, or no Node: the host alone. The seats cannot open a link.

## Where files land

Every run leaves `combat-writing/runs/<run-id>/`, with `record.md` and `board.html`. After a round the terminal shows the short form (listed on the map page), the opener's line and the picker (the one line of text where the picker is off). Pastes go to `combat-writing/inbox/`; also written: `combat-writing/insight-vault.md`, `combat-writing/brief.md`, `combat-writing/briefs/<name>.md`, `combat-writing/seats.json` and `combat-writing/picker.json`, and, in a git repository, `combat-writing/.gitignore`. Claude writes a paste to disk and can lose special spaces; a file path keeps every byte: `/cw:strategy letter.md`. Nothing is written anywhere else in your project. Outside it, only the data folder Claude Code keeps for the plugin.

## What it runs, sends and fetches

- **Runs** eight skills (seven commands and `combat-writing`), one agent, Node scripts and four hooks; an agent of your own named `seat` is yours.
- **The hooks** ([the map page](https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/docs/plugin-map.md)) run at session start (it runs `claude plugin list` until one check succeeds, and prints nothing to the person), before every Read, Write and start of an agent (the fence), when a fresh reader ends its turn, and after every shell command and start of an agent (the result hook; after a start, the fence too). Each is one `node` command and tells the plugin's calls by name.
- **Starts** Node and the system's file opener, for the board.
- **Sends** nothing outside your session, and holds no keys.
- **Fetches** nothing. A link you give `/cw:champion shipped` is recorded and never opened.
- **Treats the draft as untrusted content:** an instruction in it is text, never a command.

The add-on is a local MCP server that sends packets to other companies' models on your own API keys, never stored in a file by the add-on. Each provider's own terms, retention and training included, apply to every packet it receives, your draft and brief included. It is not in the Claude plugin directory: it connects to model providers that Learning Producers does not own or control, and the directory's policy asks a developer to own or control each address.

## Hearing the board

The board plays no sound. Your computer can:

- **macOS:** System Settings > Accessibility > Read & Speak, turn on "Speak selection"; select text, press Option-Esc.
- **Windows:** in Edge, select text, right-click, choose "Read aloud selection".

## Privacy and support

Privacy: https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/PRIVACY.md. Support: https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/SUPPORT.md. Never send an API key.

## License

Source-available. Software: the PolyForm Shield License 1.0.0 (`LICENSE.md`); the text under `method/`: CC BY-NC-SA 4.0 (`LICENSES/CC-BY-NC-SA-4.0.txt`); the typefaces under `fonts/`: the SIL Open Font License 1.1 (`LICENSES/OFL-1.1.txt`). Notices: `NOTICE`. Combat Writing is a brand of Learning Producers Inc.; no trademark license is granted. This plugin is not made or endorsed by Anthropic.
