// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// help_check.js: a bare /cw:help is the card and a picker, nothing between them, not the whole
// guide (issue 74, 2026-10-26; issue 160, 2026-11-04); `all` is the guide in one screen (issue 158,
// 2026-11-04). The founder's shape for the card: one line what Combat Writing is, one line per
// stage, the line to begin with. Issue 160, measured on Claude Code 2.1.318 with cw 0.8.40: the bare
// rule put one tool call between the card and the picker (a live "Right now" line under the card,
// measured with the crew_list tool or `claude plugin list`), and the host printed a one-line
// summary of the card in its place; in 0.8.39 the rule called no tool and the card rendered in
// full. So the bare rule is the card as the turn's text with only the picker after it, and the
// live line lives in the guide, under The crew, where 0.8.39 kept it. The guide also opens with
// the motto and the card's one-liner, which 0.8.40 had dropped.
// Issue 162, measured the same day on 2.1.318 with cw 0.8.41: a bare /cw:help printed one line
// before the card, the host naming its own action ("the card, then the picker"), so the bare rule
// and the `all` rule now say the reply's first characters are the motto's first word, with no
// sentence before the card naming the command, the card, the picker or what is about to happen,
// and this test pins both rule texts. The same issue carries the founder's three sentences: the
// one-liner (the card and the guide), the rating line (the band names it carried are gone since issue 175) and the crew sentence
// with the chairs the add-on takes.
// Issue 158: the card and the guide mixed rules, sample commands and a slogan in one voice, so a
// first-time reader could not tell a rule from an example, and a 17-row word table mixed what you
// paste, how a round runs and where you are. Measured the same day: the guide printed 962 words.
//
// What it pins, in the skill text and the README (no script runs: the card is host-printed):
//   - help/SKILL.md holds the card between <!-- THE CARD BEGIN --> and <!-- THE CARD END -->,
//     the twelve lines below, verbatim: the motto, the one-liner, four stage bullets each naming
//     its command, the Begin line, the credit line with the site. No slogan, no command skeleton.
//   - The bare rule: print the card exactly, "call no tool and read nothing", no Right now line
//     anywhere in it, the reply's first characters the motto's first word and no sentence before
//     the card (issue 162); then the picker with the four options in order, one text prompt per stage,
//     then the stage's command as if typed.
//   - The guide between <!-- THE GUIDE BEGIN --> and <!-- THE GUIDE END -->: at most 450 words
//     (400 until issue 163 added the two Right now templates and the two sharing rows; allowed by the
//     founder, 2026-11-04: the guide may run a bit long),
//     a word being a token that carries a letter or digit (a pipe, a rule line, a heading mark or a
//     bullet is markup, not a word), the reply's first characters the motto; its first three lines: the motto, bold, equal to the card's
//     first line, the card's one-liner verbatim, then the seat sentence; the four stage bullets in
//     order; the Also line naming /cw:briefs, /cw:runs and /cw:help; three tables with their rows
//     in order; the rating sentence verbatim; the two Right now templates verbatim, under The crew
//     and nowhere else (not in the card, not in the bare rule), which the `all` paragraph says it
//     prints exactly one of, filled, never a paraphrase, measured by the `crew_list` tool, else
//     `claude plugin list`, and changes nothing else (issue 163); the sn: and sfq: rows saying every
//     seat reads the others' answers first; the Also line's Help clause naming the card and this
//     guide; the credit line last, equal to the card's.
//   - Nothing in the card or the guide is an example: no line is a bare code span, no "ruled", no
//     date, and every code span is a word that runs, or the placeholder form of one (the allow list below).
//   - The plugin README's card, between its markers, is the skill's card with its markdown
//     stripped (bold and code spans), line for line, and its /cw:help bullet names the card, all
//     with the live line, and a topic; no sentence in it says a line prints under the card.
//   - The manifest description names /cw:help as the place to start (issue 260: the description is short); CLAUDE.md names the markers, and RULINGS.md, the
//     record behind it since issue 224, names issue 74 and issue 160.
//
// Run from the repo root:   node tests/help_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path');
var root=path.join(__dirname,'..');
var plugin=path.join(root,'plugins','combat-writing');
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function read(p){ return fs.readFileSync(p,'utf8'); }
// The value a YAML reader takes from one line of a skill's header: the quotes dropped, an escape read.
function headerValue(text,key){
  var m=new RegExp('^'+key+': (.*)$','m').exec(text.split('\n---')[0]); if(!m)return null;
  var v=m[1].trim();
  if(/^".*"$/.test(v)){ try{ return JSON.parse(v); }catch(e){ return null; } }
  if(/^'.*'$/.test(v))return v.slice(1,-1).replace(/''/g,"'");
  return v;
}
function words(text){ return text.split(/\s+/).filter(function(w){ return /[A-Za-z0-9]/.test(w); }).length; }

var CREDIT='Combat Writing — Learning Producers Inc., Israel Hernandez, founder · combatwriting.learningproducers.com';
var CARD=[
  '**Reading is Peace. Writing is War.**',
  '',
  '**Combat Writing:** the methodology that uses an AI crew to battle-test drafts before publishing.',
  '',
  '- **Strategy** `/cw:strategy` stores your draft and your brief (who you are, what you want, the stakes).',
  '- **Sparring** `/cw:sparring` every seat reads the draft alone and gives its critique; `rate` asks for 1 to 10, 7 forbidden.',
  '- **Battle** `/cw:battle` the seats discuss structure and content, read each other when you share them, and rate again on `rerate`.',
  '- **Champion** `/cw:champion` the piece went out: `shipped`, `result:`, `insight:`.',
  '',
  'Begin with any stage: paste a draft into `/cw:sparring` or `/cw:battle`. `/cw:help all` is the guide; `/cw:help <topic>` one section.',
  '',
  CREDIT
];
// Every code span in the card or the guide is one of these: a thing a person types that does something.
var RUNS=['/cw:strategy','/cw:sparring','/cw:battle','/cw:champion','/cw:briefs','/cw:runs','/cw:help','/cw:help all','/cw:help <topic>',
  'rate','rerate','shipped','result:','insight:','brief:','reader:','sparring:','battle:','fq:','question:','n:','sn:','sfq:',
  'draft:','seat-N:','seat-1:','seat-2:','cold','debate','final','run:','brief <name>:','brief: <name>','brief update:','picker on'];

var help=read(path.join(plugin,'skills','help','SKILL.md'));
var BEGIN='<!-- THE CARD BEGIN -->', END='<!-- THE CARD END -->';
var b=help.indexOf(BEGIN), e=help.indexOf(END);
check(b>0&&e>b&&help.indexOf(BEGIN,b+1)<0&&help.indexOf(END,e+1)<0,'help: the card must stand once between its two markers');
var card=help.slice(b+BEGIN.length,e).replace(/^\n+|\n+$/g,'');
var lines=card.split('\n');
check(lines.length===CARD.length,'card: '+CARD.length+' lines, got '+lines.length);
CARD.forEach(function(l,i){ check(lines[i]===l,'card: line '+(i+1)+' must read verbatim:\n  '+l+'\ngot:\n  '+(lines[i]===undefined?'(missing)':lines[i])); });

function noExample(text,label){
  var tlines=text.split('\n');
  tlines.forEach(function(l,i){
    check(!/^`[^`]*`\.?$/.test(l.trim()),label+': line '+(i+1)+' is a bare code span, a command skeleton: '+l);
  });
  var spans=text.match(/`[^`]*`/g)||[];
  spans.forEach(function(s){ var w=s.slice(1,-1); check(RUNS.indexOf(w)>=0,label+': `'+w+'` is in backticks but is not a word that runs'); });
  check(!/\bruled\b/i.test(text),label+': carries "ruled"');
  check(!/\b20\d\d-\d\d-\d\d\b/.test(text)&&!/\b(January|February|March|April|May|June|July|August|September|October|November|December) 20\d\d\b/.test(text),label+': carries a date');
  check(!/attacks your draft/.test(text)&&!/The rating leads every result/.test(text),label+': carries the slogan');
}
noExample(card,'card');

// The bare rule: the card, then the picker, nothing between them (issue 160), the text prompts.
var rule=help.slice(help.indexOf('<!-- SPDX'),b);
check(/^\*\*Bare\*\* \(no `\$ARGUMENTS`/m.test(rule)&&/print the card between the two marker comments below, exactly as it stands, every line, with its bold and its code spans, and nothing before or after it: the reply's first characters are the motto's first word; [^/]*call no tool and read nothing/.test(rule),'help: the bare rule prints the card exactly, calls no tool and reads nothing');
check(rule.indexOf('Right now')<0&&rule.indexOf('crew_list')<0&&rule.indexOf('claude plugin list')<0,'help: the bare rule carries no live line and no measurement (issue 160: a tool call between the card and the picker makes the host summarize the card)');
check(/the card is the turn's whole text and the picker its only call, with nothing between them/.test(rule),'help: the bare rule says the card is the turn\'s whole text and the picker its only call');
check(/and nothing before or after it: the reply's first characters are the motto's first word; no sentence before the card naming the command, the card, the picker or what is about to happen; the card, then the picker call, nothing else in the turn; call no tool and read nothing/.test(rule),'help: the bare rule opens the reply on the motto\'s first word, with no sentence before the card naming the command, the card, the picker or what is about to happen (issue 162: a line stood before the card)');
check(/open the picker with the AskUserQuestion tool: one screen, one keypress, the question "Which stage\? \/cw:help all for the guide\.", four options in this order, \*\*Strategy\*\* \([^)]*\), \*\*Sparring\*\* \([^)]*\), \*\*Battle\*\* \([^)]*\), \*\*Champion\*\* \([^)]*\); mark nothing and point at no "Other"/.test(rule),'help: the picker with its four options in order, nothing marked, no Other');
['Strategy, "Paste the draft, the brief with brief:, or both."','Sparring, "Paste the draft; add question: <one question> to put it to every seat."','Battle, "Paste the draft; add sn:, n:, fq: or sfq: with your prompt, or nothing for a first critique."','Champion, "shipped <link, or email to whom>, result: <what came back>, or insight: <what you learned>."'].forEach(function(t){ check(rule.indexOf(t)>=0,'help: the text prompt must stand verbatim: '+t); });
check(/Run that stage's command with the next message as its text, exactly as if the person had typed `\/cw:<stage> <text>`/.test(rule)&&/never answer it, never shorten it/.test(rule),'help: the next message runs as the command\'s text, never answered by the host');
var after=help.slice(e);
check(/^\*\*`all`\*\* as `\$ARGUMENTS`: print the guide between the two marker comments below \(THE GUIDE BEGIN, THE GUIDE END\) exactly as it stands, with its headings, its three tables and its code spans, and nothing before or after it: the reply's first characters are the motto; call no tool and read nothing but what fills its one Right now line/m.test(after)&&/If `\$ARGUMENTS` names one topic \(stages, order, commands, next, rounds, champion, briefs, runs, files, where, crew, rating, record, privacy, method\), show only that section of the full guide below the rule/.test(after),'help: all prints the guide between its markers, the reply opening on the motto (issue 162), reading nothing but what fills its live line, a topic one section of the full guide');
check(/Fill in the one Right now line, under "The crew" in the guide and under "Where you are running" in the full guide, with the case that applies right now \(`all` and `where` only; the card has no such line and calls nothing\), measured by the `crew_list` tool in the tool list, else `claude plugin list`, which reads only, the add-on told installed-but-down from absent with it\./.test(after)&&/In the guide the line is one of the two templates that stand under "The crew", never a paraphrase: when the `crew_list` tool is in the tool list, the first, as written; when the fresh readers are alone, the second, its two slots filled/.test(after)&&/`all` prints exactly one of the two, filled, and nothing more: the other template is not printed\./.test(after)&&/That one line is all `all` fills; change nothing else\./.test(after),'help: the live line is filled on all and where, under The crew, measured by crew_list and claude plugin list, one of the two templates and never a paraphrase, exactly one printed, and all changes nothing else (issue 163)');

// The guide (issue 158): one screen, under the word ceiling, three tables, no example.
var GB='<!-- THE GUIDE BEGIN -->', GE='<!-- THE GUIDE END -->';
var gb=help.indexOf(GB), ge=help.indexOf(GE);
check(gb>e&&ge>gb&&help.indexOf(GB,gb+1)<0&&help.indexOf(GE,ge+1)<0,'guide: must stand once between its two markers, after the card');
var guide=help.slice(gb+GB.length,ge).replace(/^\n+|\n+$/g,'');
var GUIDE_CEILING=450;
var guideWords=words(guide);
check(guideWords<=GUIDE_CEILING,'guide: '+guideWords+' words, over the ceiling of '+GUIDE_CEILING);
var glines=guide.split('\n');
check(glines[0]===CARD[0]&&glines[1]==='','guide: line 1 is the motto, bold, equal to the card\'s first line; got '+glines[0]);
check(glines[2]===CARD[2]&&glines[3]==='','guide: line 3 is the card\'s one-liner verbatim; got '+glines[2]);
check(/^A seat is one model judging your draft alone\. Start at any stage, skip any\.$/.test(glines[4]),'guide: line 5 is the seat and the order in two sentences; got '+glines[4]);
check(/^- \*\*Strategy\*\*/.test(glines[6]||''),'guide: the stage bullets follow the three opening lines');
var gbullets=glines.filter(function(l){return /^- \*\*/.test(l);});
check(gbullets.length===4,'guide: four stage bullets, got '+gbullets.length);
[['Strategy','strategy'],['Sparring','sparring'],['Battle','battle'],['Champion','champion']].forEach(function(p,i){
  check((gbullets[i]||'').indexOf('- **'+p[0]+'** `/cw:'+p[1]+'` ')===0,'guide: stage bullet '+(i+1)+' is '+p[0]+' naming /cw:'+p[1]+'; got '+(gbullets[i]||'').slice(0,60));
});
check(/`rerate`/.test(gbullets[2]||'')&&/`shipped`, `result:`, `insight:`/.test(gbullets[3]||''),'guide: Battle names rerate and Champion its three words');
var also=glines.filter(function(l){return /^Also: /.test(l);});
check(also.length===1&&/Briefs \(`\/cw:briefs`\)/.test(also[0])&&/Runs \(`\/cw:runs`\)/.test(also[0])&&/Help \(`\/cw:help`\)/.test(also[0]),'guide: one Also line naming Briefs, Runs and Help with their commands');
check(/, Help \(`\/cw:help`\) is the card; `\/cw:help all` is this guide\.$/.test(also[0]||''),'guide: the Also line\'s Help clause reads "Help (`/cw:help`) is the card; `/cw:help all` is this guide." (issue 163); got '+(also[0]||''));
var heads=glines.filter(function(l){return /^## /.test(l);}).map(function(l){return l.slice(3);});
check(heads.join('|')==='Start a run|Run a round|Everything else|After every round|The rating|The crew|Where files land|More','guide: the eight sections in order; got '+heads.join(' | '));
function rows(from,to){ var a=guide.indexOf('## '+from), z=to?guide.indexOf('## '+to):guide.length; return guide.slice(a,z).split('\n').filter(function(l){return /^\| `/.test(l);}).map(function(l){return l.split('|')[1].trim();}); }
check(rows('Start a run','Run a round').join(' ; ')==='`brief:` ; `reader:` ; `sparring:` / `battle:`','guide: the Start a run table, three rows in order; got '+rows('Start a run','Run a round').join(' ; '));
check(rows('Run a round','Everything else').join(' ; ')==='`fq:` (also `question:`) ; `n:` ; `sn:` ; `sfq:`','guide: the Run a round table, four rows in order; got '+rows('Run a round','Everything else').join(' ; '));
check(rows('Everything else','After every round').join(' ; ')==='`draft:` ; `rate` / `rerate` ; `seat-N:` ; `cold` / `debate` ; `final` ; `run:` ; `brief <name>:` / `brief: <name>` ; `brief update:` ; `picker on`','guide: the Everything else table, nine rows in order; got '+rows('Everything else','After every round').join(' ; '));
check((guide.match(/^\|---\|---\|$/mg)||[]).length===3,'guide: three tables');
check(/^\| `sn:` \| SN, your prompt; every seat reads the others' answers first \|\n\| `sfq:` \| SFQ, your question; every seat reads the others' answers first \|$/m.test(guide),'guide: the sn: and sfq: rows say every seat reads the others\' answers first (issue 163)');
check(/^\| `seat-N:` \| a note to one seat: `seat-1:`, `seat-2:`, or its short name \|$/m.test(guide),'guide: the seat-N row says seat-1:, seat-2: and so on, or the short name');
check(/^A keyword line opens a block that runs to the next keyword; any order, any case\.$/m.test(guide),'guide: the Start a run sentence');
check(/^In FQ and N each seat answers alone; in SN and SFQ they read each other first\.$/m.test(guide),'guide: the Run a round sentence');
check(/^The terminal prints the crew line, the scoreboard, the board's path and the seat key; the board opens in your browser where the shell can\. Then the picker\.$/m.test(guide),'guide: After every round names the four lines, the browser and the picker');
check(/^Seats rate only when you ask: 1 to 10, 7 forbidden, never averaged; a changed rating shows the earlier one\.$/m.test(guide)&&!/quotes who moved it|MOVED BY|\bStand\b/.test(guide),'guide: the rating sentence, rated only when asked, no credit rule and no band name');
check(/^Two fresh readers by default\. The add-on, named combat-writing-crew, seats other companies' models on your keys and takes the second chair, third chair or more\.$/m.test(guide),'guide: the crew in two sentences, the chairs the add-on takes');
check(/^Your project's combat-writing\/ folder holds runs\/, inbox\/, brief\.md, briefs\/, insight-vault\.md, seats\.json and picker\.json\.$/m.test(guide),'guide: where files land');
check(/^`\/cw:help <topic>` prints one section: stages, order, commands, next; rounds, champion, briefs, runs; crew, where; files, record, privacy; rating; method\.$/m.test(guide),'guide: the More line lists the topic words in groups');
var LIVE_1="Right now: seat-1, a fresh reader, plus the add-on's seats, one per model a key seats (one Groq key seats two).";
var LIVE_2="Right now: the two fresh readers; the add-on is <not installed | installed but not running>. Next: <the one command for that state>.";
var live=glines.filter(function(l){return l.indexOf('Right now')>=0;});
check(live.length===2&&live[0]===LIVE_1&&live[1]===LIVE_2,'guide: the two Right now templates verbatim, the add-on\'s then the fresh readers\' (issue 163); got '+JSON.stringify(live));
check(live.length===2&&glines.indexOf(live[1])===glines.indexOf(live[0])+1,'guide: the two templates stand on consecutive lines');
check(guide.indexOf('## The crew')>=0&&guide.indexOf(LIVE_1)>guide.indexOf('## The crew')&&guide.indexOf(LIVE_2)<guide.indexOf('## Where files land'),'guide: the templates stand under The crew');
check(card.indexOf('Right now')<0,'card: no live line');
check(glines[glines.length-1]===CREDIT&&lines[lines.length-1]===CREDIT,'guide and card: the credit line closes both, the same line');
noExample(guide,'guide');
var full=help.slice(ge+GE.length);
check(/^## The four stages, and the command for each$/m.test(full)&&/^## Fewer seats than you expected$/m.test(full)&&/^## The record$/m.test(full),'full guide: the sections stand behind the topic words');
check(full.split('[Right now').length===2,'full guide: one live line, under Where you are running');
check(words(full)>guideWords*3,'full guide: the detail stands after the markers, longer than the guide');
// The host starts a skill from its description, so the four with common words for names say whose they are first.
['strategy','sparring','battle','help'].forEach(function(n){
  var d=headerValue(read(path.join(plugin,'skills',n,'SKILL.md')),'description')||'';
  check(/^"?Combat Writing's /.test(d)&&d.indexOf('. Use when ')>0&&d.indexOf('. Use when ')<60&&d.indexOf('types /cw')>0&&/ is not one\./.test(d),n+': the description names Combat Writing first, then when to use it and when not; got '+d.slice(0,120));
});
check(headerValue(help,'argument-hint')==='[all | topic]'&&/\. Bare, the card and a picker to begin/.test(headerValue(help,'description')||'')&&/under 450 words/.test(help.split('\n---')[0]),'help: the frontmatter names all | topic, the card and the 450-word guide');
check(/^- `\/cw:help` — bare, the card and a picker to begin \(the terminal's `\/cw` completes to it\); `help all` is the short guide; `help rounds` shows one section of this one\.$/m.test(help),'help: the commands section\'s own bullet');

// The README: the card between its markers is the skill's card with its markdown stripped.
var readme=read(path.join(plugin,'README.md'));
var stripped=lines.map(function(l){return l.replace(/\*\*/g,'').replace(/`/g,'');}).join('\n');
var rb=readme.indexOf(BEGIN), re=readme.indexOf(END);
check(rb>0&&re>rb&&readme.slice(rb+BEGIN.length,re).replace(/^\n+|\n+$/g,'')==='```\n'+stripped+'\n```','README: the card between its markers must be one fenced block equal to the card with bold and code spans stripped; got\n'+readme.slice(rb+BEGIN.length,re));
// Issue 270: the plugin README was cut to a short page; its long /cw:help bullet gave way to a short one, and the detail
// it carried is held on the map page's own row for the command, section 1, and the line over that table.
var mapPage=read(path.join(root,'docs','plugin-map.md'));
check(/^- `\/cw:help` prints the card, then one keypress picks a stage\. `\/cw:help all` is the guide; `\/cw:help <topic>` one section\.$/m.test(readme),'README: the /cw:help bullet');
check(/^\| `\/cw:help` \| nothing, `all`, or a topic word \| bare: the card and a picker to begin, no tool called and nothing between them; `all`: the guide, under 450 words, opening with the motto and the one-liner, in three tables, with no example and one live line under The crew naming the seats that sit; a topic word: one section of the full guide \| the card and a picker, or the guide \|$/m.test(mapPage)&&/The terminal's bare `\/cw` completes to `\/cw:help`\./.test(mapPage),'plugin map: the /cw:help row: the card and a picker, the guide under 450 words with one live line naming the seats that sit, one section for a topic word, and the bare /cw that completes to it');
check(readme.indexOf('under the card')<0&&readme.indexOf('under it the seats')<0,'README: no sentence says a line prints under the card');
var manifest=JSON.parse(read(path.join(plugin,'.claude-plugin','plugin.json')));
check(/\/cw:help\b/.test(manifest.description)&&manifest.description.length<=300,'manifest: the description names /cw:help as the place to start, in 300 characters or fewer (issue 260); it is '+manifest.description.length);
var claude=read(path.join(root,'CLAUDE.md')), rulings=read(path.join(root,'RULINGS.md'));
// Issue 226: the markers' sentence left the wall (the checks above hold the card and the guide between them); RULINGS.md carries it, and the wall's bullet names this check.
check(/issue 74, 2026-10-26/.test(rulings)&&/between its two marker comments/.test(rulings)&&/pinned equal by `tests\/help_check\.js`/.test(rulings)&&new RegExp('^- Output is organized and easy on the eyes[^\\n]* Held by: [^\\n]*tests/help_check\\.js','m').test(claude),'RULINGS.md (issues 224 and 226): names the markers, this check and issue 74; CLAUDE.md: the bullet names this check');
check(/issue 160/.test(rulings)&&claude.indexOf('under the card one live')<0&&rulings.indexOf('under the card one live')<0,'RULINGS.md names issue 160, and neither it nor CLAUDE.md puts the live line under the card');

failures.forEach(function(f){console.log('FAIL '+f);});
console.log((failures.length?'help_check: '+failures.length+' failure(s), ':'help_check: all passed, ')+passes+' checks; the guide is '+guideWords+' words, ceiling '+GUIDE_CEILING);
process.exit(failures.length?1:0);
