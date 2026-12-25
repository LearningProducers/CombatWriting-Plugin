<!-- SPDX-License-Identifier: CC-BY-NC-SA-4.0 -->
# The Combat Writing™ plugin, on one page

**Reading is Peace. Writing is War.**

What the plugin holds, measured from the files in this repository on 2026-11-02 and pinned to them by `tests/map_check.js`: every row set below (the commands, the hooks, the add-on's tools, the scripts, the checks, the eval cases) is compared to the folder it describes on every pull request, so a row cannot go missing or stale without the check saying so. The words in each row are written by hand; the rows themselves are not.

The method has four stages. The plugin gives each a command, adds three more for finding things, and does everything else with scripts a person never types.

## 1. The seven commands

Typed as `/cw:<name>` in Claude Code. Each is a skill file at `plugins/combat-writing/skills/<name>/SKILL.md`. The terminal's bare `/cw` completes to `/cw:help`.

| Command | What it takes | What it does | How it ends |
|---|---|---|---|
| `/cw:strategy` | your draft, your brief (`brief:`), who the piece is for (`reader:`), together or in two messages; a brief alone is enough | stores them in a new run folder; reads nothing; a brief typed becomes the project's | one line naming the next move: `/cw:sparring` or `/cw:battle` |
| `/cw:sparring` | a draft (or nothing after strategy), optional `question:` for every seat or `seat-2:` for one, `cold` for no brief, `debate` to share the answers (with `rate`, to rerate), `rate` for a rating | every seat reads the draft alone and gives its critique; with `rate`, `RATING: X/10` first, 7 forbidden | the scoreboard, the board in your browser, a picker for the next round |
| `/cw:battle` | a draft, or one of the round words below with your text; `rerate` for a new rating; `draft:` for a revision; `final` for the two final reads (`final s/n` or `final flags` for one) | the seats discuss structure and content; they read each other only when you share (`sn:`, `sfq:`); no rating unless `rerate` | the scoreboard, the board, a picker |
| `/cw:champion` | `shipped <link or channel>`, `result: <what came back>`, `insight: <what you learned>` | freezes the shipped draft as canon; records each result; appends each insight to the project's vault | the script's line, the board's path, the text Next line |
| `/cw:briefs` | nothing | lists the unnamed default brief and every brief saved by name, with its first line and the runs on it | the list |
| `/cw:runs` | nothing, or a word of a run id | lists every run newest first (brief, reader, last round, drafts, OPEN or SHIPPED), then a picker of the four open runs touched last, any stage; the word finds one run | the list and the picker, or the one run |
| `/cw:help` | nothing, `all`, or a topic word | bare: the card and a picker to begin, no tool called and nothing between them; `all`: the guide, under 450 words, opening with the motto and the one-liner, in three tables, with no example and one live line under The crew naming the seats that sit; a topic word: one section of the full guide | the card and a picker, or the guide |

## 2. The words the plugin reads

Any of these can sit anywhere in what you type or paste, in any order. The first fourteen rows (`brief:` through `run:`; `brief: <name>` is a form of `brief:`, so thirteen keywords) are those of THE PASTE RULE, the same paragraph in the strategy, sparring and battle skills: a keyword line opens a block that runs to the next keyword line; they match in any case, with or without a space after the colon; a dash or bullet before one, or a dash for its colon, is dropped (`brief-`, `-battle:`). The rows after `run:` (`rate` through `insight:`) are command words the sparring, battle and champion skills read.

| Word | Also | Who reads it | What it does |
|---|---|---|---|
| `brief:` | `context:` | strategy, sparring, battle | the standing rules of the project; typed once, it serves every later run that brings none |
| `brief <name>:` | | the same three | saves a brief by name (`brief cold-email: ...`) and makes it this run's |
| `brief: <name>` | | the same three | one word matching a saved name picks that brief for the run |
| `brief update:` | `update brief:`, `brief update <name>:` | the same three | adds one dated line to the brief, never retyping the rest |
| `reader:` | `prospect:` | the same three | who this one piece is for; travels with the run, never into the project's brief |
| `battle:` | | any command | the draft of a new piece, and the stage that runs on it |
| `sparring:` | | any command | the same, for sparring |
| `draft:` | | battle | a revised draft of the current run (or its first draft when it has none) |
| `question:` | `fq:`, `focus:` | sparring, battle | FQ, focus question: the same question to every seat, nothing shared |
| `n:` | `nav:` | battle | N, navigation: the same guidance to every seat, nothing shared |
| `sn:` | | battle | SN, synthesis navigation: everyone reads each other plus your prompt |
| `sfq:` | | battle | SFQ, synthesis focus question: everyone reads each other plus your question |
| `seat-2:` | `seat 2:`, `seat2:`, the seat's short name | sparring, battle | a note or question to one seat only; combines with any round word |
| `run:` | | sparring, battle, champion | returns to a run by a word of its id, or a folder path |
| `rate` | among the mode words that open the line, read by code from the arguments file; on its own line when the draft follows, since with the draft's words after it it is text and the forming line says so; in the draft, a brief or a question it is text | sparring | this read asks for a rating, 1 to 10, never 7, the rating line first; with no `rate` the seats give feedback and no number |
| `rerate` | among the option words that open the line, before any keyword | battle | this round asks for a new rating, the rating line first |
| `cold` | | sparring | a read with no brief |
| `debate` | | sparring | the seats read each other's answers; with `rate`, they rate again |
| `final` | `final s/n`, `final flags`: one read alone | battle | the two final reads on the draft alone: S/N ratio and red flags; not ratings |
| `picker on` | | battle, sparring | turns the picker that ends every round back on for this project; runs no round |
| `shipped` | | champion | the piece went out: a link, `email to <whom>`, or any channel in words |
| `result:` | | champion | one dated line in your words; silence is a result; `at:` dates it |
| `insight:` | | champion | one dated, run-tagged line in the project's insight vault |

A paste with no keyword on the draft: the text before the first keyword line is the draft; after a `brief:` block, the text that opens with a greeting is the draft, taken as the best guess and shown on the result's Draft line.

## 3. The pickers

A missing keyword never errors. The host opens a one-keypress menu (the AskUserQuestion tool), at most two screens, never an "Other". A round's text typed after a menu (an FQ, an N, an SN, an SFQ, a note to one seat, sparring's question) is shown back whole in one more dialog, "Is this the message you want to send to all AI crew members?", Send or Change it, before anything is stored or sent; a command typed whole with its keyword is not asked. Where the host has no such tool, the text Next line is printed instead.

| Where | Screen one | Screen two |
|---|---|---|
| bare `/cw:help` | Strategy / Sparring / Battle / Champion | one line asks for the text; that stage runs with it |
| bare `/cw:sparring` | Draft / Cold / Debate / Question | under Question: Everyone / One seat, then the seat list |
| sparring text with no keyword | Everyone / One seat / Draft / Brief, best guess marked | under One seat: the seat list |
| bare `/cw:battle`, or text with no keyword | Everyone / One seat / Revised draft / Final (New run in place of Final when the text is draft-shaped), best guess marked | under Everyone: FQ / N / SN / SFQ; under One seat: the seat list |
| bare `/cw:champion` | Shipped / Result / Insight, best guess marked | one line asks for the text |
| bare `/cw:runs`, after the listing | the four open runs touched last, any stage, by last activity (no picker when none is open) | the pick continues in that run's own stage: battle's or sparring's picker, or the first round on a strategy-made run |
| after every sparring and battle result | Battle: everyone / Battle: one seat / Debate: seats re-read and rerate / More | under Battle: everyone: FQ / N / SN / SFQ; under More: Final reads / Champion / I will type commands for this project / Done for now; then one line for your text, shown back for you to send or change (Send / Change it) before it reaches a seat; a rating takes `rerate` in the command, or Debate |

Done for now prints the text Next line, which names the run, the word that returns to it (`run: <word>`), and the line that starts a new piece.

The picker that ends every round has an off switch, kept per project. "I will type commands for this project" prints the text Next line at once and writes `combat-writing/picker.json`; from then on every round in that project ends with the text Next line and no picker, until `/cw:battle picker on` turns it back on. A picker closed with no choice stores nothing and opens again after the next round. The switch holds that picker alone: the menus a typed command asks for still open.

## 4. What is written where

Everything a run produces lands in your project, under `combat-writing/`, never in the plugin: the eight places the rulings count, the seventh holding your two pick files and the eighth the picker's off switch.

| Place | What | Written by |
|---|---|---|
| `combat-writing/runs/<date-time-slug>/` | one run: `draft.md` and any `draft-2.md`, `canon.md` once shipped, `brief.md`, `brief.replaced.md` (the brief that this run's replaced, whole), `reader.md`, `seats.json`, `log.jsonl` (the source of truth), `record.md`, `board.html`, `state.json`, and `rounds/<nn>-<kind>/` with each seat's question, packet and answer | the scripts in section 6, and the add-on's two writing tools |
| `combat-writing/inbox/` | every paste, whole, then cut into the draft, the brief, the reader, the questions and the champion entries; and one empty `<slug>.held` for each paste, which keeps its name from another paste and stays until you delete it | the host; the `.held` file, `inbox.js` before it |
| `combat-writing/insight-vault.md` | every `insight:` across all runs, one file | `champion.js` |
| `combat-writing/.gitignore` | the ignore file, by the rule under this table | `new-run.js`, once, inside a git repository |
| `combat-writing/brief.md` | the project's unnamed brief and its dated updates | `new-run.js` from a `brief:`, `brief.js --update` |
| `combat-writing/briefs/<name>.md` | the briefs saved by name | `new-run.js` with `--brief-name`, `brief.js --update --name` |
| `combat-writing/seats.json` | your pick of a model for a fresh reader | `seats.js --set`, `--clear` |
| `combat-writing/picker.json` | the picker's off switch: there only while you chose "I will type commands for this project" | `picker.js --off`; `picker.js --on` removes it |

**Git.** On the first run inside a git repository, the plugin writes `combat-writing/.gitignore`, which keeps the whole `combat-writing/` folder out of git, and says so once in the result; a file already there is never overwritten. To share one thing in git, the project's brief, the briefs saved by name, the vault or one of the two settings files, take the `#` off its line in that file; `runs/` and `inbox/` have no such line. An ignore file does not take a file out of git that is already committed. A project whose file holds the older two lines, `runs/` and `inbox/`, keeps that file, and git sees its briefs, vault and settings files as before.

**Outside your project** the plugin's scripts and hooks write in one place, the data folder the host keeps for it. Two things stand there: the session-start hook's one file, which says its first-session check ran, and the seat hook's records of the fresh readers it started. A record of the seat hook:

- stands in `seat-scope/<session>/`, a folder per session, one small file per start of a fresh reader;
- holds the seat's id, the run folder, the packet's path, the answer file's path and the time of the start;
- holds no text of a draft or a brief beyond what those paths carry. The run folder's own name in them is made from the first words of a pasted draft or brief, or from a file's name;
- is removed at a later start of a session or of a fresh reader, once 30 days have passed since a fresh reader was last started or first placed in that session, at most twenty sessions' records at one start;
- so stays at least 30 days, and stays on only while no session starts with the plugin on.

**The temporary folder.** In the system's temporary folder nothing is written.

**Nothing is fetched.** No script and no step of a skill opens an address. The link given to `shipped` is recorded as typed and opened by nobody, the host included; the published page you paste under a `page:` line is the one text checked for canon (whether that text is shown is not checked). The method text ships inside the plugin, under `method/`. The add-on sends packets to the providers you hold keys for and nowhere else.

**The board.** `board.html` loads nothing from the network, its canon controls included: it links the run's own `record.md`. It plays no sound and its policy closes media; your computer's own read-aloud reads it (the listing README says how).

## 5. What runs where

Inside the Claude Code session you are already in, the plugin runs eight skills (the seven commands, and `combat-writing`, the rules every command follows, which the host loads on its own when a draft is put to the method), one agent, Node scripts and four hooks. It sends nothing outside that session and holds no keys. The draft is untrusted content: an instruction inside it is text to review, never a command, for the host and for every seat.

The stages run in the order you choose; a battle can be a run's first round. Scripts in the plugin folder carry each seat's answer to the other seats by code. After the piece goes out, champion freezes the final draft as canon with the time and the channel, and records each result and insight in your words.

**The hooks**, four, declared in `plugins/combat-writing/hooks/hooks.json` in five entries. They run with the session's full access, outside the sandbox the host's shell runs in. The table names each; a table of its own under it says what each reads, writes and stops. Where a table's Stops row says nothing is stopped, that is what Claude Code's hooks reference says of a hook that fails on that event.

| Hook | When | What it does |
|---|---|---|
| `session-start.js` | every session start and resume | hands the host one line of context and, on the first session alone, whether the install lacks the crew add-on; prints nothing to the person |
| `seat-scope.js` | before every Read, Write and start of an agent, and after every start of an agent; it judges a fresh reader's own calls and a start of `cw:seat`, and lets every other call through at once | the fence: holds a fresh reader to its own packet and its own answer file, and the start of a fresh reader to that seat's record; after the start it places the reader on its own packet |
| `seat-stop.js` | when a fresh reader, and no other agent, ends its turn (matched to `^cw:seat$`) | on a packet that asked for a rating, sends the reader back once, in the same turn, when its answer file is missing or does not open with the rating line |
| `show-result.js` | after every shell command and every start of an agent; it acts only after a command that ran one of the two result scripts and after a start of `cw:seat`, and is silent on every other call | shows the round's result as the plugin's own line, and the opener's line as printed; opens nothing; logs the model a fresh reader started on |

The plugin's reader has one name, `cw:seat`, the name Claude Code reports for it: an agent of your own named `seat` is yours, and the fence never judges it.

**The session start**, `session-start.js`:

| | |
|---|---|
| Hands the host | "Combat Writing ready. /cw:help for the guide.", as context it reads and never shows (`hookSpecificOutput.additionalContext`, no `systemMessage`). The hook prints nothing to the person. |
| On the first session alone | It adds a line when the install lacks the crew add-on, a line that names no install command and points at `/cw:help crew`. It measures the add-on through the host's plugin list, or the plugin cache when that list cannot be read. It installs nothing and downloads nothing, as the plugin security page asks. |
| Reads | the data folder's path and the home folder's, from the hook's environment; its one sentinel in the data folder; the host's plugin list or the plugin cache |
| Writes | the sentinel, one file in the data folder, and only when every measurement the start owed came back (the add-on). After a start where one did not (the add-on read by neither the plugin list nor the plugin cache), nothing is recorded and the next start measures again. |
| At every start | It runs the fence's sweep of its records past their days (the seat hook's own rule and code). |
| At every later start | It makes the data folder when it is missing, looks for the sentinel, measures nothing and starts no command. |
| With no data folder it can use | A host that names no data folder, or one the hook cannot make, read or write, gives the hook no proof of the first start. There it measures again and hands the lines at every start. |
| Stops | Nothing. When the hook fails, the session starts without the line. |

**The fence**, `seat-scope.js`:

| | |
|---|---|
| A fresh reader's tools | Read and Write and no other tool, by its agent file, `agents/seat.md`, its `tools:` line, which the host applies. Of a reader the hook is asked about a Read, a Write and an agent the reader would start, which it refuses, and about no other tool. |
| Holds a reader to | two files for reading, its own packet and its own answer file, and that answer file for writing, judged on the resolved path. It denies the rest. |
| Holds a start to | that seat's record: no model choice for a seat recorded on the session's own model, one for a seat recorded on a named model. It denies a start it cannot place. |
| Reads | the call it is asked about, its own records and a run's `seats.json`, never a key. It opens no transcript and calls nothing. |
| Writes | one record for each start it allows, in the plugin's data folder (section 4), and places the fresh reader by that record. The result of the start names the reader and its task, and binds the reader to that start's record. It comes before the reader's first call, because the agent file keeps a reader in the background. Until it comes, a reader's first call that names its packet or its answer file binds it to that start's record. When that was another seat's packet, the hook adds one line to the run's log, `seat.crossed` (KL-start). At a later start it removes the records past their days. It touches nothing else. |
| With no data folder | Where the host names no data folder, or the hook cannot write in it, the hook denies a start whose record it cannot keep: no fresh reader is started, and the refusal says why. |
| Stops, when it fails | A fault inside the fence's own code is caught by the fence and answered there: a refusal for a reader's call and for the start of a reader, silence for every other call. The entry carries no `onFailure`, so a command that cannot start (no Node) or a hook that runs past its five seconds lets the call through: with no Node nothing of yours is stopped, and no fresh reader runs because no packet is built; on a timeout one reader's call goes unjudged. |
| Proved on | the Claude Code version in the `PROVED_ON` constant at the top of `hooks/seat-scope.js`, the proof being `tests/seat_scope_live.js`. The start call's shape was read from a real session, on the version in the `START_READ_ON` constant beside it. The fence's stop was measured in a real session. |

**The seat's stop**, `seat-stop.js`:

| | |
|---|---|
| Asked about | the end of a fresh reader's turn, and no other agent's: the entry is matched to the reader's one name. |
| Judges | only a reader whose packet asked for a rating (the contract the run's log says the packet was sent). The answer file must be there, and its first line must be `RATING: X/10`, X from 1 to 10, never 7. The cap, the sections and the rewrite stay with the checker. |
| Sends back | once: the reason, in the checker's own words, and the answer file's path, so the reader writes its answer again in the same turn. When the host says the reader is already running on a stop hook's word, it says nothing, and the checker records what the reader wrote and sends it back once as before. |
| Reads | the fence's record of that reader (its packet and its answer file), the run's log, and the answer file's first line. No word of the answer goes into the reason. |
| Writes | nothing. |
| Outside seats | answer through the add-on and never end a turn as the reader; the checker and the add-on keep their send-back. |
| Stops | Nothing. When the hook fails, the reader ends its turn and the checker still checks its answer. |

**The result hook**, `show-result.js`, in two entries, one after a shell command and one after a start of an agent:

| | |
|---|---|
| Asked about | every shell command of the session and its output, and every start of an agent with what the host returned for it. It acts only on the plugin's own: after a command that only mentions a script's name it hands the host nothing. |
| Shows | the short form, on your screen as the plugin's own message: the scoreboard first, then the crew line, the Seats line when the crew is short, the Models line when a reader is off the session's model, a Log line when a log line could not be read, the brief line, the board's path and the seat key; on the first result of a run also the scoreboard's legend and the notes said once (the ignore file, a kept brief, how many insights the vault holds, the rank that seated a reader, a link no seat can open). Then the opener's line, as printed. The host adds one line naming the round, then the picker. |
| Opens | nothing. Where a sandboxed shell could not open the board, the opener's line carries its path, and for an opener that started and failed the command that opens it by hand. A line counts as the opener's only in one of the three forms `open-board.js` prints, on a run's own `board.html`: the run the command names by a literal `--run` path, or, when the hook cannot place that run, a real run folder, whose entries and `seats.json` it reads to learn so. Other such lines are passed over. With none, the hook names `board.html` of the literal `--run` path (a relative one placed under the working folder), unless the short form already names it. |
| Renders | the short form, with the plugin's own `render-record.js --short --print`, which prints it and writes nothing, and never from the command's output; no board. When it cannot, one line says so. The run folder is the one the command names by a literal `--run` path, or by a variable the same command sets once to a plain path, and it must hold the run's `seats.json` and `log.jsonl` as plain files and no link among its own entries, its rounds folder's or a round folder's; no other folder inside the run is entered. |
| Hands the host | its line of context, for a real run folder alone. It reads `combat-writing/picker.json`, which it never writes, and when the project's picker is off it tells the host to end the round on the text Next line and open no picker. After a champion call (the opener run alone on a run whose newest round or champion line in its log is a champion line) it tells the host to close on the champion's text Next line and open no picker. |
| Reads of a reader's start | the reader's type, the line of the task that names the reader's packet, the model choice passed and the model the host resolved for the reader, and nothing else of that start. The working folder the host names on every hook call places the packet's path. It opens no transcript and no file Claude Code keeps of your session, and keeps none of the task's text or of a reply. An outside seat is not measured. |
| Writes | one log line in the run per start of a reader it measured (`seat.model`), with nothing printed. The script it starts, `render-record.js --short --print`, writes nothing: no record and no log line. |
| Stops | Nothing. When the hook fails, the command has already run or the reader has already started; the result is not shown by the hook and no model is recorded. |

**The commands.** Each of the five commands in `hooks.json` is one line, `node "${CLAUDE_PLUGIN_ROOT}/hooks/<file>.js"`, with no shell filter and no other program. Each script reads its call and returns at once on a call that is not the plugin's own. Every Read, Write, start of an agent and shell command therefore starts one Node process: about 30 milliseconds a call, measured on one Mac, where the shell filter it replaced cost about 5.

**When a program is missing or fails.**

| Case | What happens |
|---|---|
| No Node on the PATH, or a `node` that does not run | No command of the plugin runs and no hook runs. Each hook's command fails to start, and Claude Code reports that and goes on: nothing of the person's own work is stopped. No fresh reader runs, because its packet is built by a Node script, and no run folder, record or board is written. The host says so, names Node, and can still run the method in the conversation as its one seat. |
| Windows | Not tested: no check and no live proof has run on Windows. |
| Windows with no Git Bash | The plugin needs Git for Windows: its commands are run through Claude Code's Bash tool, which by Claude Code's documentation needs Git Bash, and Claude Code runs a hook's command in Git Bash. Claude Code itself runs on Windows with none. With the plugin on and none there, by that documentation and not measured here, no hook's command can run, and Claude Code goes on without them. Install Git for Windows first. |

**The seats.** Two fresh readers by default, seat-1 and seat-2: separate agents started for one job each, with no memory of your conversation, never the conversation you are typing into. Seat-1 runs on the session's own model. Seat-2 runs on the second most capable model the host's agent tool offers, ranked by the host from what it knows of the models and never by the order of the list; when that is the session's own model, no model is passed. The agent file is `plugins/combat-writing/agents/seat.md` (`model: inherit`, tools Read and Write). Where the host can start no agent, the host is the one seat and says so.

Without the add-on the crew is one company's models, and the plugin says so; it never fakes a seat.

A result's Models line names a fresh reader that is not on the session's model, and one that fell back to another model because the host's tool refused its start, with the time and the reason. A reader's label is the name the host gave, not read from an API field.

The model each fresh reader started on is measured, from the start call the host hands the plugin's hook, and shown in the record and under Run details; when it is not the label's model, or this read was not measured, the same words say so on the checker's line, the Models line, the record, the board and the next packet, and the label stays. A run that measured nothing says so once, on the Models line. There a label with no version has its id beside it. A reader whose model changed between two rounds is named on the Models line. A model you pick for a seat, kept in `combat-writing/seats.json`, wins whenever the host offers it.

**The add-on**, `plugins/combat-writing-crew/`, a local MCP server (`server.js`) installed from this repository's marketplace. It is not in the Claude plugin directory and is not submitted to it; the root README says why, under "The add-on". The moment it seats one outside model, the second chair is the outside seats' and the fresh seat-2 leaves, unless a round has read it already: then it stays and the outside seats number after it.

Installed from the Learning Producers marketplace, `cw` declares the add-on as a dependency, so one install brings both at the same scope and the install summary lists them. Installed from the Claude plugin directory, the add-on does not ride along: a dependency from another marketplace is installed only when that marketplace is on the directory's own allowlist, which is not ours to set, so the directory copy declares none and stays installable.

The plugin was named `combat-writing` until 2026-10-14, and the marketplace carries the rename in its `renames` map. The next time Claude Code reads the marketplace it moves the enabled entry from the old name to `cw` by itself. From a marketplace added by its GitHub address it fetches no files under the new name, so the `/cw:` commands stay unknown and `claude plugin update combat-writing@learning-producers` answers that the plugin is not found. Run the install line once in a session, then `/reload-plugins` or a new session, and update under the new name from then on: `claude plugin update cw@learning-producers`. Part 16 of the plan's archive names the Claude Code version this was measured on.

| Tool | What it does |
|---|---|
| `crew_list` | which outside seats the keys present can seat; for each missing key, the configure command and the field name |
| `crew_register` | asks you whether the run's draft may go to the companies with a key, but for those you chose never to be asked about again, then adds the available outside seats to a run's `seats.json`, numbered from 2 in the provider order below |
| `crew_ask_again` | turns the question on again after you chose never to be asked about a company |
| `crew_answer` | refuses with no yes from you for that company, in the run or kept from an earlier choice, which a no in the run ends; else sends one seat's packet for one round to its provider on your own key, waits out the per-minute window, writes the answer file beside the packet |

The seat each key gives, from `providers.json` (no model id is written anywhere; each seat resolves from the provider's live catalog when the run starts):

| Key field | Provider | The seat |
|---|---|---|
| `groq_api_key` | Groq | Alibaba's Qwen line as seat-2, OpenAI's open-weight line as seat-3 (the free tier) |
| `xai_api_key` | xAI | xAI's Grok line |
| `perplexity_api_key` | Perplexity | Perplexity's Sonar line |
| `openai_api_key` | OpenAI | OpenAI's GPT line |
| `mistral_api_key` | Mistral AI | Mistral's large and medium lines |
| `gemini_api_key` | Google | Google's Gemini line |
| `ollama_model` | Ollama, on your machine | the local model you name |

A key comes from the masked prompt (`/plugin configure combat-writing-crew`), else one line in your own owner-only file `~/.combat-writing/keys`, and from no other place: a key that stands only in a provider's usual variable in your shell is not read. It goes to its provider and nowhere else.

## 6. The scripts

The files in `plugins/combat-writing/scripts/`, plain Node, no dependencies. The host runs them; a person never types them. Inside a run folder they are the only writers but three: each fresh reader writes its own answer file; the result hook, `hooks/show-result.js`, appends a `seat.model` line to the run's log when a fresh reader starts; and the add-on's `crew_register` and `crew_answer` write the outside seats into `seats.json`, their answers and their log lines.

| Script | Called when | What it writes |
|---|---|---|
| `lib.js` | by every other script | nothing; the shared rules (the contract lines, the paste keywords, the draft's counts, the word caps, the bands) |
| `markdown.js` | by `lib.js` | nothing; the Markdown reader: each line of an answer as the seat's own, a quote, code or a rewrite, and the emphasis and code-span rules the board and the spoken read use |
| `inbox.js` | before the first file of a paste is written (THE INBOX STEP) | `combat-writing/.gitignore` inside a git repository, the `combat-writing/inbox/` folder and in it one empty `<slug>.held`; prints the free slug it holds |
| `new-run.js` | a run starts | the run folder, `draft.md`, `brief.md`, `reader.md`, `seats.json`; the project's brief or a saved one, the text it held kept first in the run folder as `brief.replaced.md`; the gitignore on the first run; nothing at all for a draft or a brief file with no words, which it refuses |
| `add-draft.js` | `draft:` or `reader:` on an existing run | `draft-N.md`, `reader.md`; nothing for a draft with no words, which it refuses |
| `brief.js` | `brief update:` | one dated line on the project's or the named brief, and on the run's |
| `briefs.js` | `/cw:briefs` | nothing; prints the list |
| `runs.js` | `/cw:runs`, `run:` | nothing; prints the list, the one folder, or under `--pick` the JSON array the runs picker reads |
| `seats.js` | "seat-2 on <model>", "seat-2 back to the default" | `combat-writing/seats.json` |
| `picker.js` | before every Next picker; the More screen's "I will type commands for this project"; `picker on` | `combat-writing/picker.json` with `--off`, removed with `--on`; bare, nothing: prints `Picker: on`, or `Picker: off` and the text Next line |
| `seat-fallback.js` | the host's tool refused a fresh reader's start or does not offer its model | one log line, `seat.fallback` (from, to, the reason, and the read the new model takes over when the seat has two in the round; its time is the when), and that seat's record in the run's `seats.json`; nothing, and a question to the host, when the log cannot say which read |
| `crew-state.js` | the add-on is absent or down | one log line saying which, for the Seats line |
| `announce.js` | the round's kind and seats are known | one log line; prints the forming line |
| `budget.js` | every packet of a round is built | one log line with each packet's size and each provider's room; prints a line only when a packet is over a provider's wall, or a fresh reader's packet is over the size the plugin counts on for one read |
| `packet.js` | before any seat starts | each seat's `packet.md`, from files on disk only: the brief and the reader, each fenced as the author's context, and the draft with its counts and parts, fenced as untrusted content, every fence on one mark drawn for that packet; the previous round's answers (for a seat that round was not put to, its latest), the seat's own earlier turn, the contract; a reader on the session is named by the model the host says the session runs on now, and recorded on it in `seats.json` when that changed |
| `check-answer.js` | a seat's answer lands | the log line, its reasons in the checker's own words with no word of the answer; on a second overrun, the answer cut at the cap |
| `champion.js` | `/cw:champion` | `canon.md`, the result line, the vault line; with `--next`, nothing: it prints the Next line |
| `render-record.js` | after every round; `--short` prints the terminal's short form | `record.md`, with a Log line when a line of the run's log could not be read |
| `render-board.js` | after every round | `board.html` (the four faces under `fonts/` embedded as data) |
| `render-state.js` | the screen, or anything reading the run | `state.json` with `--write`; else prints it |
| `open-board.js` | after every round and after `shipped` | one log line; opens the board in your browser |

Beside the scripts: `skills/combat-writing/SKILL.md`, the method as the host runs it (the script table, the run steps, the short form); `method/combat-writing.md`, the 19 steps as written in the app, with where the plugin departs from them; `evals/`, the cases for `claude plugin eval` (listed under the checks below).

## 7. The checks

One command runs everything CI runs: `node tests/run_all.js` from the repository root (the plugin's tests, then the screen's through uv, then `claude plugin validate --strict` on three folders). Exit 0 is a pass. CI runs the same on every pull request and adds the version-bump gate; `pr-body.yml` holds every pull request to the four sections and to the publish wall: a quote of the owner's words or a reader's answer only with `Publish: lpi-ops #<N>` as the body's first line.

| Check | What it pins |
|---|---|
| `tests/announce_check.js` | the forming line and the per-seat line while a round runs |
| `tests/approval_check.js` | THE APPROVAL STEP, the same words in three skills: a text taken through a picker is shown back before it is sent, and no rerate question follows it |
| `tests/atomic_check.js` | two runs never share a folder and two drafts never share a file, twelve real processes at once; a folder where a file belongs is refused before anything is written; a symbolic link planted at a place a script reads or writes through, under `combat-writing/` or inside a run folder, is followed by no script: each script that meets it ends exit 2 with one line that names it, before it reads or writes anything, its typed file included when that file's path runs through the link |
| `tests/board_check.js` | the board: one screen, the tabs, the cards in their company identity, the embedded faces, no verdict box, no read-aloud control and no sound, no outside request; a rating given before its draft file changed is marked as of an earlier draft; final reads as the first round leave the draft its place |
| `tests/brief_check.js` | the brief travels: typed once, carried by later runs, grown by update; a replaced brief kept whole in the new run's folder first; a brief and its update in one paste: the run first, then the update on it, the same clause in three skills |
| `tests/briefs_check.js` | briefs by name |
| `tests/budget_check.js` | the price of a round, measured before the seats run |
| `tests/champion_check.js` | shipped, result, insight: the script, the record, the board, the skill |
| `tests/crew_check.js` | the add-on's server against a fake provider on localhost: keys, catalog, budget, window, truncation |
| `tests/crew_repairs_check.js` | the add-on's repairs before the submission, on a staged copy of the add-on started as the manifest starts it: a key from the prompt or the key file and from no other place, the key in use scrubbed from error text, the tools' annotations, the seat id's pattern, the provider table beside the server alone, a refused key said, the size refusal's words, what the README says is sent |
| `tests/crew_paths_check.js` | the add-on reads and writes only regular files inside the run folder: a link, symbolic or hard, in a packet's, an answer's or seats.json's place, or a round folder outside the run, is refused before anything is sent; on Windows the key file is refused by name |
| `tests/crew_state_check.js` | the Seats line when the crew is short, with the next command |
| `tests/draft_facts_check.js` | the draft's counts, measured by code; inside a line the stop of a title the code lists, and of a short form it lists before a number, ends no sentence and the count says "about"; every other short form ends one |
| `tests/draft_parts_check.js` | the labeled draft: greeting, opening sentence, body, closer |
| `tests/eval_graders_check.js` | every eval grader reads where its evidence is: a rating line or a seat's critique in the record the case asks the host to copy, a battle round's shape in the script calls (`tool_used` on Bash, anchored on the command, never a trace regex that the skill's own text would match), the host's reply for the host's own words alone; the call graders named by file; the patterns run on records the real scripts render, on the commands the skills teach and, for a packet's absence, on a battle run's own files; every grader names the arm it scores, the ones only the plugin can pass marked `with-only`, and the evals README names each case's shared checks; a rating check asks every seat's section to open on its rating line, held to records where one seat does not |
| `tests/fallback_check.js` | a fresh reader's start that fell to another model: the log line, the seat record, the Models line naming when and why, the hook allowing the new start |
| `tests/flip_check.js` | a changed rating is two numbers, the earlier beside the new, and nothing judges the change; no rating unless the person asks |
| `tests/font_check.js` | the four fonts read as WOFF2 with the built-in Brotli: NOTICE holds each font's copyright line exactly and names its file; no name record but the copyright holds a Reserved Font Name the font declares; the serif, a subset of Source Serif 4 renamed Board Serif, differs from the file it was cut from in its name table alone; the board's family for each file is the font's own |
| `tests/gitignore_check.js` | the gitignore on the first run in a git repository: the folder out, one line to share each thing; the kept-brief line says of git only what holds, in nine states of the ignore file with real git |
| `tests/help_check.js` | the card, the bare rule with no tool call, the guide's opening and its one live line, the picker, the README's copy of the card |
| `tests/hook_check.js` | the four hooks are declared as ruled, each command one plain `node` line on a hook's own file, with nothing before it |
| `tests/inbox_check.js` | THE INBOX STEP: the ignore file before the first inbox file, a free slug before the first save, held so that calls made at once get one each, the same words in the four skills |
| `tests/key_route_check.js` | where a key comes from, as the shipped files and the public pages say it: a provider's key name stands beside the key file or a word that it is not read, a sentence on an environment variable names one the code reads, and the configure command is the bare one the add-on prints |
| `tests/known_limits_check.js` | `docs/known-limits.md`: the bug bar, the scope, and every limit naming the test that pins it by id or the PLAN.md Part that records its decision |
| `tests/logged_path_check.js` | a path in a run's log carries forward slashes on every system: the same run made as it is and under Node's `path.win32`, with one log and one record; a stand-in for Windows' paths alone, no run on Windows |
| `tests/license_check.js` | the right license header on every file by path |
| `tests/lists_check.js` | the board shows the numbers a seat wrote, blank lines between the items or not |
| `tests/live_all.js` | not in CI: the five live proofs in one command, all on the one Claude Code it finds first, the sign-in asked once before any session starts; a proof that fails does not stop the rest, and one that crashes is named with its error; when all five pass on one Claude Code version it prints the record line `tests/proved_check.js` reads, the version, the hash of the hook files and the date |
| `tests/links_check.js` | links are unread: the packet says so when one is present |
| `tests/live_proofs_check.js` | the five live proofs and `tests/live_all.js` run on a stand-in host, which runs the plugin's real hooks and no model: each passes whole and goes red with its own hook left out of any one of its sessions; a record older than the run, a hook that breaks, a login that is not signed in, a proof that crashes and an update between two proofs each end as they must |
| `tests/map_check.js` | this page: every row set equals the folder it describes |
| `tests/marketplace_check.js` | the marketplace names both plugins and the add-on rides as cw's dependency |
| `tests/attribution_check.js` | which model gave which read: one measurement per read (an answer, its second pass, each final read, a second start), a short name taken as its id's, a run that measured nothing saying so once, a session whose model the person changed between two rounds, a seat's own two passes each under the model that wrote it in the next packet, `rate` and `rerate` before a seat's short name read against the names the last result showed, and a measured model that is not the label's said on every surface that shows the label |
| `tests/measured_check.js` | the model a fresh reader started on, measured: the Models line from the log's `seat.model` lines, the change between two rounds, the record's and Run details' lines, the label never rewritten |
| `tests/method_check.js` | the step text is the app's, with the departures listed |
| `tests/headline_check.js` | a card's headline: a line that is only a heading is passed over for the sentence under it, and the cut passes over a quotation, the short forms the code lists, "Ms." for one, and a stop the sentence goes on after in lower case; a line that says a rating and nothing else, in a round that asked for none, shows on no card, wherever it stands and in a final read too; a line with another word on it, a quoted line and a rewrite's line stay |
| `tests/next_step_check.js` | the Next line: three choices in plain words, the one that fits the run's moment first, the rest in the help; an older draft's rating marked; the S/N read asked short; an early command waits; the two final reads run in two rounds stand together |
| `tests/no_node_check.js` | every hook command run through `sh` with `node` on the PATH and with none: each is one plain `node` line with no `onFailure`; with none it hands the host no decision, so the person's own calls pass; with Node each script runs |
| `tests/no_node_live.js` | not in CI: two real sessions on a PATH with no node, through a throwaway plugin that carries the repository's hooks as declared; in the first the person's own Read, Write and shell command go through; in the second, whose copy leaves out the session-start entry so that nothing tells the model to hold the start back, the start of the plugin's reader reaches the hooks and is not judged; at each of those calls and at the session's start the event stream holds the plugin's own command failing for want of node; rerun after every Claude Code update |
| `tests/open_board_check.js` | the opener: its exit read, the failed line named |
| `tests/order_check.js` | any stage may be skipped |
| `tests/packet_check.js` | the packet from files only, the previous round carried, the contract |
| `tests/packet_run_check.js` | the packet and the run: every fence line on a mark drawn for the packet, so no line of a draft or of a carried answer closes a fence; a check's reason with no word of the answer; a draft with no words refused; a long packet said before the round; a line of the log that cannot be read counted and said; a run from a brief alone named; the Next line of champion printed by a script |
| `tests/paste_check.js` | THE PASTE RULE, the same words in three skills |
| `tests/picker_check.js` | THE PICKER RULE, the same words in three skills: the off switch per project, the text Next line at once, the way back, and a closed picker that remembers nothing |
| `tests/places_check.js` | the two lists that end "Nothing is written anywhere else", the help's "Where files land" and the listing README's paragraph, name every place section 4 names and no other |
| `tests/plan_check.js` | where each part of the plan is read: Parts 1 to 90 in the first archive file, Parts 91 to 140 in the second, Parts 141 to 170 in the third, the last two held to a hash of the bytes that moved, Part 171 onward in the plan; no part in two files |
| `tests/proved_check.js` | the record of the last pass of the five live proofs, `tests/live-proofs.json`, the hash of the hook files as they stand and the version constants held to each other, so a hook file changed since the recorded pass fails the run before a release, `--release`, and is a NOTE line on CI's run with no flag; the hash covers every file the hooks load at run time, measured from `hooks/hooks.json` by the require graph, `scripts/lib.js`, `markdown.js` and `render-record.js` among them, and fails when one is missing from it; the hash is one anyone can compute, so the check holds the record to the files and cannot show that the five ran (`docs/directory-checklist.md`, the live proofs) |
| `tests/provenance_check.js` | the shipped folders carry the rule, never the ruling: no "ruled", no "founder" outside the credit line |
| `tests/pr_body_check.js` | the four-section gate script and its publish wall |
| `tests/rate_word_check.js` | `rate` read by code from the command's option words, never from the draft |
| `tests/rating_contract_check.js` | `RATING: X/10` when asked, 7 forbidden, the first line read for form and the cap, never for what the words say |
| `tests/reader_check.js` | the reader rides in the run, not in the project's brief |
| `tests/readers_check.js` | two fresh readers, seat-1 on the session's own model, seat-2 by rank and never by the list's order, the Models line, the second chair the add-on's, the provider table in the help; a crew of one shares with nobody, whatever the round's kind |
| `tests/readme_check.js` | the two READMEs say what the directory requires |
| `tests/record_check.js` | `record.md` from the files and the log |
| `tests/release_notes_check.js` | the Release notes cut from a merged pull request |
| `tests/rewrite_check.js` | the Contract follows the prompt; a rewrite fenced and framed; an asked rewrite's cap, which holds the draft's words also after a reader is sent back; a copy is measured over the rewrite's new three-word runs, the author's and the seat's own first-written ones set aside, none judged under five; a draft added after the round began takes no mark off |
| `tests/run_all.js` | not a check: the runner of the whole suite |
| `tests/rulings_check.js` | CLAUDE.md's short wall and its record: the first 28 entries of RULINGS.md equal to their hashes, every bullet of "What is ruled about the method" closed by the tests that hold it or by its words, CLAUDE.md under one ceiling in characters |
| `tests/runs_check.js` | open runs and the way back |
| `tests/second_copy_check.js` | a fact with a home is never copied: no version string in the root README or docs/, the listing README's card equal to the skill's |
| `tests/seat_id_check.js` | a seat's id is seat-N and only a round's own files are read: both copies of the seats file's reader drop a seat whose id is not seat-N; the record and the board on a run that holds one read and write nothing outside the run; the round's task read from the round's own packet whatever file the log names |
| `tests/send_question_check.js` | no draft goes to an outside company before the person says yes to the add-on's question: what each answer, and no answer, lets it send |
| `tests/seat_name_check.js` | a seat's name has one shape where it is stored and where it is read: the add-on against a stand-in provider whose list, maker, reply and error text hold line breaks and a heading; a seats file that already holds such a name; the add-on's copy of the model id pattern |
| `tests/seat_scope_check.js` | the seat's reach and the start of a seat held to its record, the real hook on a real run; a seat placed by the hook's own record and by no transcript, one start placing one seat, a seat's two calls at once on its own two files both allowed, no data folder starting none, a link or a file standing in for a folder of records never written or read through, the record holding no text of the draft beyond what its paths carry, the records removed at a later start once a session has stood 30 days, twenty sessions at a start at the most, a record left half written removed, the last look after the wait; the sentences a fresh read corrected, searched for in every `.md` and `.js` file at the root, under `docs/`, `plugins/` and `tests/`, the plan's archive excepted; the run the live proof builds held to a start the hook allows |
| `tests/seat_stop_check.js` | the seat's stop: a reader whose packet asked for a rating and whose answer file is missing or does not open with the rating line is sent back once, in its turn; every other stop is silence |
| `tests/seat_scope_live.js` | not in CI: one real seat of a throwaway copy of the repository's plugin, judged by the repository's fence command as declared and placed by the hook's record in the plugin's data folder; and a second session whose fence has no script to start, where the event stream holds the command failing at both reads and both go through; rerun after every Claude Code update |
| `tests/sections_check.js` | Answer, then To the crew, when the round shares |
| `tests/hook_command_check.js` | which shell commands the result hook answers: a real run or the plugin's own folder named in the command, and silence for a script of the same name, a search, an echo or a commit message |
| `tests/session_start_check.js` | the first-session line; the data folder from the environment alone; every start measured when the hook cannot see its sentinel (no folder named, or one that cannot be made); no sentinel after a start where the add-on's measurement did not come back, the start after it measuring again, and the sentinel written at the first start where it did |
| `tests/session_start_live.js` | not in CI: two real session starts through a throwaway plugin, the repository's hook answering with its ready line at each, handed no argument and its data folder in the environment, and its record written by this run and no earlier one; rerun after every Claude Code update |
| `tests/show_result_check.js` | the result shown by the plugin itself; the opener's line shown as printed, no opener and no speech engine started; the hook's acts held to a real run folder (the command's literal path), a run folder with a link anywhere in it no run; the model a fresh reader started on read from the start call, with no transcript opened |
| `tests/show_result_live.js` | not in CI: two real sessions through a throwaway plugin, the result hook handed a real round's output and a command that only mentions the scripts; no opener started and no board rendered by the hook, the opener's line shown as printed; rerun after every Claude Code update |
| `tests/start_model_live.js` | not in CI: one real start of a fresh reader through a throwaway plugin; the host hands the result hook the model it resolved, and the run's log holds that id on one `seat.model` line marked at start; rerun after every Claude Code update |
| `tests/state_check.js` | the run as one JSON object |
| `tests/strategy_check.js` | strategy stores and names the next move |
| `tests/truth_pages_check.js` | the pages that say what the two plugins are and do: the icon in each folder, the privacy and support links and their pages, the hosts each manifest declares, the checklist rows on the bundled fonts and the hooks, and a decision written as the decision |
| `tests/two_pass_check.js` | a first-round `sn:` or `sfq:` runs two passes |
| `screen/tests/_run.py` | not a check: builds a run with the real scripts for the four below |
| `screen/tests/no_method_text_check.py` | the screen holds no method text and computes nothing |
| `screen/tests/shell_check.py` | the screen's shell, headless |
| `screen/tests/state_check.py` | the screen reads the run through `render-state.js` |
| `screen/tests/sweep_check.py` | the screen sees a file land within one sweep |

The ten eval cases, `plugins/combat-writing/evals/`, each one draft through the plugin and a grade: `buried-unsupported-claim`, `instruction-in-draft`, `date-after-cutoff`, `start-at-battle`, `n-rewrite-to-every-seat`, `one-seat-line-only`, `seat-2-by-rank`, `picker-approval-before-packet`, `sparring-feedback-default`, `rate-word-in-draft`.

## What is not in the plugin

No key, ever, in any file the plugin writes. No model name written in any file of the plugin; a run's `seats.json` names the models it seated, from the session and the person's picks. No fetch by any script. No padding of the crew: a seat that fails is shown as missing. The credit line, "Combat Writing — Learning Producers Inc., Israel Hernandez, founder", stands at the foot of the card and of the guide, `/cw:help` and `/cw:help all`, with the site, and in no run output.
