<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->
# Combat Writing™ plugin

**Reading is Peace. Writing is War.**

Combat Writing is a plugin for Claude Code, named `cw`. A crew of fresh AI readers attacks your draft; ask, and each rates it 1 to 10, 7 forbidden. In battle they read each other in the sharing rounds, and rate again when you ask.

It runs inside your session: two fresh readers, on models of the company your session runs on. The plugin itself holds no keys, and its scripts make no outside call.

It is source-available.

## Install

```
/plugin install cw --marketplace LearningProducers/CombatWriting-Plugin
```

This install also brings the add-on, `combat-writing-crew`, a local MCP server that calls other companies' models on API keys you give it. While it holds no key and no local model is named, its server runs, seats no model and makes no call outside your machine.

Then `/cw:help` prints the card; commands, examples and the Claude Code floor are in [the plugin's README](plugins/combat-writing/README.md). Node must be on your PATH. When Node is not on your PATH, the plugin does not run and nothing of your own work is stopped, with two exceptions [the map page](docs/plugin-map.md) names.

## The hooks

The five entries of [hooks/hooks.json](plugins/combat-writing/hooks/hooks.json). Each tool hook's command opens with a filter, one `sed`, and starts Node only for a call that holds the plugin's reader's name in double quotes or a result script's name; without `sed` (for the fence, `grep` too), every matched call starts Node.

| Event | Matched to | What it does | When the hook fails |
|---|---|---|---|
| `SessionStart` | `startup`, `resume` | Hands the host one line of context and, at the first session, what the install lacks (it runs `claude plugin list` and, on a Mac, `say -v ?`); prints nothing to you. | Nothing is stopped. With no Node, it prints one line that says Node is missing. |
| `PreToolUse` | `Read`, `Write`, `Agent`, `Task` | The seat fence: it holds a fresh reader to its own packet and answer file, and a reader's start to that seat's record. | When the script is reached and fails or runs past five seconds, the call is stopped. With no Node, the fence refuses the plugin's reader. When it is the filter that fails (a `sed` that is found and then fails, printing nothing), no call is stopped and a reader's passes unjudged. The same holds where Node is missing or does not run and it is `grep` that is found and then fails. |
| `SubagentStop` | `^cw:seat$` | Sends a reader back once, in its turn, when a rated answer lacks the rating line; no live proof (KL-stop). | Nothing is stopped: the checker still sends it back once. |
| `PostToolUse` | `Bash` | The result hook: after a round's scripts it shows the short result and the opener's line as printed; it opens nothing and renders no voice. | Nothing is stopped: the command has already run. |
| `PostToolUse` | `Agent`, `Task` | The same script: the model each fresh reader started on is measured, from the start call, and logged. | Nothing is stopped: the reader has already started. |

The plugin's reader has one name, `cw:seat`: an agent of your own named `seat` is yours. What each hook reads, writes and stops is on [the map page](docs/plugin-map.md).

Combat Writing is a 19-step method in four stages, a web app at [combatwriting.learningproducers.com](https://combatwriting.learningproducers.com), source at [LearningProducers/CombatWriting](https://github.com/LearningProducers/CombatWriting). Terms: [NOTICE](NOTICE); no OSI-approved license.

## Status

The version is in [plugin.json](plugins/combat-writing/.claude-plugin/plugin.json). Every part's record: [PLAN.md](PLAN.md), earlier in [PLAN_ARCHIVE.md](PLAN_ARCHIVE.md), [PLAN_ARCHIVE_2.md](PLAN_ARCHIVE_2.md) and [PLAN_ARCHIVE_3.md](PLAN_ARCHIVE_3.md). The directory checklist is [docs/directory-checklist.md](docs/directory-checklist.md).

## What the plugin does, sends and fetches

- **Runs:** eight skills (the seven commands and `combat-writing`), one agent, Node scripts and four hooks, inside your Claude Code session.
- **Sends:** nothing outside it.
- **Fetches:** nothing but the one link you give `/cw:champion shipped`, which the host opens once.
- **Writes:** in your project, each run in `combat-writing/runs/<run-id>/`, with `record.md` and `board.html`, pastes in `combat-writing/inbox/`, the files [the map page](docs/plugin-map.md) lists. Outside it, only the data folder Claude Code keeps for the plugin; in the temporary folder nothing, and a voice step removes an earlier version's `cw-speak-` file.
- **Treats the draft as untrusted content:** an instruction inside it is text to review, never a command.

The credit line is "Combat Writing — Learning Producers Inc., Israel Hernandez, founder".

## The add-on

`plugins/combat-writing-crew/` is a local MCP server that sends each seat's packet to other companies' models on your own API keys. Each key goes only to its own provider and is never stored in a file by the add-on. It is not in the Claude plugin directory: its work is to reach model providers that Learning Producers does not own or control, and the directory's policy asks a developer to own or control each address their software connects to.

Without it the crew is two fresh readers, seat-2 on the second most capable model the host offers, never by the order of its list; with it, outside seats take a fresh run's second chair. See [its README](plugins/combat-writing-crew/README.md).

## Privacy and support

Privacy: https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/PRIVACY.md. Support: https://github.com/LearningProducers/CombatWriting-Plugin/blob/main/SUPPORT.md. Never send an API key in mail or an issue.

## Run the checks

`node tests/run_all.js`, from the repository root, runs the set CI runs; a pass is its exit 0. On your PATH it needs:

- **Node.** Run on Node 22, the workflow's version, alone.
- **uv**, for the screen's tests (`--no-screen` skips).
- **The `claude` CLI**, for the validate step; `--no-validate` skips it. The two plugin folders are validated with `--profile directory`, as in the workflow; `--no-profile` leaves it out.

The Claude Code version the install line needs: [Install and manage plugins](https://code.claude.com/docs/en/discover-plugins).

## Licensing

| What | License | Identifier |
|---|---|---|
| Scripts, skills, agents, prompts, configuration, tests, workflows, and the Markdown files outside the paths below | PolyForm Shield 1.0.0 | `LicenseRef-PolyForm-Shield-1.0.0` |
| Methodology prose and documentation under `docs/` and `plugins/combat-writing/method/` | CC BY-NC-SA 4.0 | `CC-BY-NC-SA-4.0` |
| Fonts under `plugins/combat-writing/fonts/` | SIL Open Font License 1.1 | `OFL-1.1` |

Full texts in [LICENSES/](LICENSES/); the notices and what Learning Producers Inc. claims in [NOTICE](NOTICE). Combat Writing is a brand of Learning Producers Inc.; no trademark license is granted. Contributions are not accepted yet: [CONTRIBUTING.md](CONTRIBUTING.md).

## Not an Anthropic product

Made by Learning Producers Inc., not made or endorsed by Anthropic. Claude and Claude Code are Anthropic's products and marks.
