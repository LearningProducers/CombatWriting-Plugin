// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// board_check.js: board.html is the result (2026-10-14; one screen since Part 106): one
// self-contained page, the newest draft across the top beside the latest round's line, one card
// per seat in its company identity with the full read on the card, the scoreboard and the run
// details under the tabs; it averages nothing and fetches nothing (the four faces ride as data).
//
// Runs the REAL new-run.js, packet.js, check-answer.js, add-draft.js and
// render-board.js from plugins/combat-writing/scripts as child processes in a temporary
// project (never a re-implementation).
//
// What it pins:
//   - The first visible text in the page is the motto, before the title; the credit line is
//     nowhere in the page (ruled 2026-10-12).
//   - The page makes no external request: no http://, https:// or protocol-relative URL
//     in any src, href, url(), @import or fetch; no <link>, <script src>, <img src> or
//     <iframe>; every url( is a data font (Part 106, the four embedded faces, one @font-face
//     each) and nothing else; the only href is the relative link to record.md.
//   - The newest draft is on the page in full, escaped, named as a revision when it is one,
//     in the draft panel above the seats; the brief and the reader on the strip's second line (Part 118).
//   - The round line (ruled 2026-10-15; beside the draft since Part 118): the latest round's task in words in the side column of the
//     page, from the packet (the prompt itself for SN, SFQ, N and FQ; the seat lines with each
//     note; the final reads), a rating asked said when one was (nothing about ratings on a round that asked for none), and how many seats answered; the same
//     line for every round in the history under the scoreboard; the record's round line carries
//     the same task, never the inbox file name. The tabs Draft, Scoreboard and Run details switch
//     the top box's panel; the draft panel shows first.
//   - No verdict box on any run (issue 175): no `class="verdict"` and no `aria-label="Verdict"`
//     anywhere; the ratings are on the frames and in the scoreboard, never averaged.
//   - One card per seat, in seat order, from the seat's latest turn, in its company identity
//     (a `co-<company>` class the CSS table keys the face, the frame and the accent on): the
//     seat's own number as the corner index, the company as the suit, the rating or its state
//     (Critique, Failed read, Missing, Not yet read) with the flip or Stand mark, the one-line
//     verdict (the first sentence after the first line, cut at a sentence end before 200
//     characters), the citation to the model by name and company with the round, the seat's own
//     note only when that seat was asked something different (a seat line), the final reads'
//     numbers when a final round exists, and the full read open on the card; a missing seat has
//     no read; a seat's words are escaped, never markup.
//   - Under the tabs: the scoreboard of every round (one column per round, the legend, a valid flip
//     with the earlier number kept and the cited seat (the seat's own MOVED BY line names a passage
//     of its packet, [2A], and holds its words), an invalid flip marked INVALID with the reason in
//     words (a MOVED BY line whose words are not in the passage it names), Stand,
//     missing, a failed read, a no-rating round's critique cell and its RATING-line failure,
//     the final round's S/N and red-flag cells, the Latest column), the final reads table and
//     their full reads, and the run details (the crew line, the seat key, the drafts, the
//     Started-at line, the record.md link).
//   - A round put to one seat only shows "not asked" for the others in the table, never
//     "missing", and their frames cite their latest earlier round.
//   - The frame (Part 106): one screen, 100dvh, rows auto 3fr 7fr auto, stacking under 1100 px;
//     no page width cap, no character cap on the draft or the read; long words wrapping; a
//     seat's read renders a markdown subset after escaping (lists, bold, italic, code, a heading
//     as bold), no link, no markup from the seat, the page's one href still record.md.
//   - The canon controls (ruled 2026-10-19): only when the run holds a canon, the draft panel
//     carries read aloud (the browser's speech synthesis, with pause and stop), copy (the
//     clipboard) and download (a .txt named for the run), the canon text in the page, the
//     Shipped strip in the strip between the title row and the brief line, the heading naming the canon and the draft it froze,
//     and the Champion heading under Run details; the page still has one href and makes no
//     outside request; a run with no canon has none of it.
//   - No chart, no chart point, no series: the board is simple (2026-10-14).
//   - No averaged number: no "average", "mean", "overall", "consensus" or "total" rating,
//     no fractional rating.
//   - Light and dark are both defined (a prefers-color-scheme block and a data-theme scope)
//     with a toggle.
//   - Rendering appends board.rendered to the log; a folder with no seats.json exits 2.
//   - The draft's own text is text (issue 235): a draft holding a script tag, an image with a
//     handler, bold markup and an ampersand is on the page escaped, and adds no element to it.
//
// Run from the repo root:   node tests/board_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var scripts=path.join(__dirname,'..','plugins','combat-writing','scripts');
var CREDIT='Combat Writing — Learning Producers Inc., Israel Hernandez, founder';
var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-board-'));
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function node(script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:proj,encoding:'utf8'}); }
function write(p,t){ fs.writeFileSync(p,t); }
// An answer in a round that shares, in the two sections its packet asks for: the rating line, then Answer, then To the crew.
function sect(t){ var m=/^(RATING: \d+\/10)\n/.exec(t); var body=m?t.slice(m[0].length):t; return (m?m[1]+'\n\n':'')+'Answer\n\n'+body.trimEnd()+'\n\nTo the crew\n\nNothing more to the crew.\n'; }
// The crew is two fresh readers by default (Part 87, 2026-11-02; one from 2026-10-09 until then), never padded past that: the extra
// seats a test needs are written into seats.json the way the add-on's crew_register writes an
// outside seat (a provider field), so packet.js seats them; a fresh reader past the second it refuses.
function seatMore(run,n,model,company){ var f=path.join(run,'seats.json'); var sj=JSON.parse(fs.readFileSync(f,'utf8')); for(var i=sj.seats.length+1;i<=n;i++)sj.seats.push({id:'seat-'+i,model:model,company:company||'Anthropic',provider:'test-fixture',source:'test fixture: an outside seat as the add-on would register it'}); fs.writeFileSync(f,JSON.stringify(sj,null,2)+'\n'); return run; }

fs.writeFileSync(path.join(proj,'draft.md'),'Dear board, buy the company.\n');
fs.writeFileSync(path.join(proj,'brief.md'),'CEO. Get a yes.\n');
var run=seatMore(node('new-run.js',['--readers','1','--draft','draft.md','--brief','brief.md','--name','board','--model','Test Model']).stdout.trim(),3,'Test Model');
var S2LINE='The board will ask for numbers and find none.';
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--rate','--run',run,'--round','01-sparring','--seat',s]); });
var r1=path.join(run,'rounds','01-sparring');
write(path.join(r1,'seat-1.answer.md'),'RATING: 8/10\nThe ask lands in the first line.\n');
write(path.join(r1,'seat-2.answer.md'),'RATING: 4/10\n'+S2LINE+'\n');
['seat-1','seat-2'].forEach(function(s){ node('check-answer.js',[path.join(r1,s+'.answer.md'),'--run',run]); });
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--run',run,'--round','02-battle','--seat',s,'--rerate']); });
var r2=path.join(run,'rounds','02-battle');
write(path.join(r2,'seat-1.answer.md'),sect('RATING: 6/10\nMOVED BY [2A]: "'+S2LINE+'"\nThat line of seat-2 moved me.\n'));
write(path.join(r2,'seat-2.answer.md'),sect('RATING: 4/10\nStand. Nothing new.\n'));
write(path.join(r2,'seat-3.answer.md'),sect('RATING: 7/10\nHedging on purpose.\n'));
['seat-1','seat-2','seat-3'].forEach(function(s){ node('check-answer.js',[path.join(r2,s+'.answer.md'),'--run',run]); });
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--run',run,'--round','03-battle','--seat',s,'--rerate']); });
var r3=path.join(run,'rounds','03-battle');
write(path.join(r3,'seat-1.answer.md'),sect('RATING: 8/10\nMOVED BY [2A]: "the numbers are all there"\nSo I moved back up.\n'));
write(path.join(r3,'seat-2.answer.md'),sect('RATING: 4/10\nStand.\n'));
['seat-1','seat-2'].forEach(function(s){ node('check-answer.js',[path.join(r3,s+'.answer.md'),'--run',run]); });
// 04-battle without --rerate: a critique round. seat-1 critiques, seat-2 is missing, seat-3 writes a RATING line anyway
// and leaves out the two sections the round asked for: the RATING line is no error, the missing sections are.
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--run',run,'--round','04-battle','--seat',s]); });
var rc=path.join(run,'rounds','04-battle');
write(path.join(rc,'seat-1.answer.md'),sect('The close is the problem, as seat-2 said.\n'));
write(path.join(rc,'seat-3.answer.md'),'RATING: 8/10\nRating anyway.\n');
['seat-1','seat-3'].forEach(function(s){ node('check-answer.js',[path.join(rc,s+'.answer.md'),'--run',run]); });
node('add-draft.js',['--run',run,'--file','draft.md']);
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--run',run,'--round','05-final','--seat',s,'--final','sn']); node('packet.js',['--run',run,'--round','05-final','--seat',s,'--final','redflag']); });
var r4=path.join(run,'rounds','05-final');
write(path.join(r4,'seat-1.sn.answer.md'),'S/N RATIO: 70%\nSignal.\n');
write(path.join(r4,'seat-1.redflag.answer.md'),'RED FLAGS FOUND: 1\nOne.\n');
write(path.join(r4,'seat-2.sn.answer.md'),'S/N RATIO: 55%\nHalf.\n');
write(path.join(r4,'seat-2.redflag.answer.md'),'NO RED FLAGS\nNone.\n');
['seat-1.sn','seat-1.redflag','seat-2.sn','seat-2.redflag'].forEach(function(f){ node('check-answer.js',[path.join(r4,f+'.answer.md'),'--run',run]); });

// Why a seat is missing: seat-2's miss in 04-battle carries the add-on's crew.failed line, its reason
// holding markup characters; the board shows it escaped, on the seat's card and in the round history.
fs.appendFileSync(path.join(run,'log.jsonl'),JSON.stringify({ts:new Date().toISOString(),event:'crew.failed',round:'04-battle',seat:'seat-2',read:'rating',reason:'HTTP 500: the provider said <b>no</b> & "later"'})+'\n');

var rb=node('render-board.js',['--run',run]);
check(rb.status===0&&rb.stdout.trim()===path.join(run,'board.html'),'render-board: exit '+rb.status+' '+rb.stderr+' '+rb.stdout);
var html=fs.readFileSync(path.join(run,'board.html'),'utf8');
var body=html.slice(html.indexOf('<body'));
var textOnly=body.replace(/<script>[\s\S]*?<\/script>/g,'').replace(/<[^>]+>/g,'\n').split('\n').map(function(l){return l.trim();}).filter(Boolean);
check(textOnly[0]==='Reading is Peace. Writing is War.','board: first visible text is "'+textOnly[0]+'", not the motto');
check(html.indexOf(CREDIT)<0,'board: carries the credit line');

// No external request.
check(!/\b(https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(html),'board: an external URL appears');
function onlyDataFonts(h){ return (h.match(/url\(/gi)||[]).length===(h.match(/url\(data:font\/woff2;base64,/g)||[]).length; }
check(!/<link\b/i.test(html)&&!/<script[^>]+src=/i.test(html)&&!/<img\b/i.test(html)&&!/<iframe\b/i.test(html)&&!/@import/i.test(html)&&onlyDataFonts(html)&&!/\bfetch\(/.test(html)&&!/XMLHttpRequest/.test(html),'board: a fetched resource or a request appears');
// The four faces ride as data (Part 106): one @font-face each, every url( a data font, no other.
check((html.match(/@font-face\{/g)||[]).length===4&&(html.match(/url\(data:font\/woff2;base64,/g)||[]).length===4&&['"Board Serif"','"Manrope"','"JetBrains Mono"','"Inter"'].every(function(f){return html.indexOf('@font-face{font-family:'+f+';')>=0;}),'board: the four faces must be embedded as data, one @font-face each');
var hrefs=html.match(/href="[^"]*"/g)||[];
check(hrefs.length===1&&hrefs[0]==='href="record.md"','board: hrefs are '+JSON.stringify(hrefs)+', expected only record.md');

// The draft, in full, above the seats.
check(/<h2>The draft · draft-2\.md, a revision<\/h2>/.test(html),'board: the newest draft must be named as a revision');
check(/<div class="paper"><p>Dear board, buy the company\.<\/p><\/div>/.test(html),'board: the draft text is not on the page in full');
check(html.indexOf('<div class="paper">')<html.indexOf('<h2 class="sr">The seats</h2>'),'board: the draft must come before the seats');
// The frame (Part 106): the strip, the top box with its three panels and the side column, the hand, the bar.
check(/<header class="strip">/.test(html)&&/<section class="top"><div class="panels">\s*<section class="panel" id="panel-draft" role="tabpanel" aria-labelledby="tab-draft">/.test(html)&&/<section class="panel" id="panel-scoreboard" role="tabpanel" aria-labelledby="tab-scoreboard" hidden>/.test(html)&&/<section class="panel" id="panel-details" role="tabpanel" aria-labelledby="tab-details" hidden>/.test(html)&&/<section class="hand" aria-label="The seats">/.test(html)&&/<footer class="bar">/.test(html),'board: the frame is the strip, the top box with three panels, the hand and the bar');
// The draft panel's own flex rule (Part 118) outranks the page's own .panel[hidden]{display:none} and the browser's [hidden] rule by specificity, so the
// panel needs its own hidden rule (Part 120): without it a tab switch leaves the draft in the box and the chosen
// panel renders under it, out of view.
check(/#panel-draft\[hidden\]\{display:none\}/.test(html),'board: the draft panel must carry its own hidden rule, #panel-draft[hidden]{display:none}, or the tabs leave the draft in the box');
check(/<div class="tabs" role="tablist"[^>]*><button type="button" role="tab" class="tab" id="tab-draft" aria-selected="true" aria-controls="panel-draft">Draft<\/button><button type="button" role="tab" class="tab" id="tab-scoreboard" aria-selected="false" aria-controls="panel-scoreboard">Scoreboard<\/button><button type="button" role="tab" class="tab" id="tab-details" aria-selected="false" aria-controls="panel-details">Run details<\/button><\/div>/.test(html)&&/tabs\[i\]\.addEventListener\("click"/.test(html),'board: the three tabs with the draft selected first, wired to the panels');
check(/<div class="context"><p><b>Brief\.<\/b> CEO\. Get a yes\.<\/p><p class="under">Measured facts, the full brief and the record are under Run details\.<\/p><\/div>/.test(html)&&/<header class="strip"><div class="row"><div class="left"><p class="motto kicker">[^]*?<\/h1><\/div><div class="right"><div class="tabs"/.test(html),'board: the strip carries the tabs on the title line and the brief with the pointer under it (Part 118)');
check(/<aside class="side" aria-label="The round">\s*<p class="round"><b>Round 05-final<\/b>/.test(html),'board: the side column carries the latest round\'s line (Part 118)');
// The draft fold (Part 118): none on a five-word draft.
check(!/class="fold draft-fold"/.test(html),'board: a short draft shows no fold button');

// No verdict box (issue 175): seat-1's latest is 8 (03-battle), seat-2's is 4, and nothing sits over them.
check(!/class="verdict/.test(html)&&!/aria-label="Verdict"/.test(html)&&!/<p class="word">/.test(html),'board: no verdict box anywhere');

// One frame per seat, from the seat's latest turn (04-battle for all three).
var frames=html.match(/<figure class="frame[^"]*" data-seat="seat-\d"/g)||[];
check(frames.length===3&&frames[0].indexOf('seat-1')>0&&frames[1].indexOf('seat-2')>0&&frames[2].indexOf('seat-3')>0,'board: expected one frame per seat in seat order, got '+JSON.stringify(frames));
var f1=/<figure class="frame critique co-anthropic" data-seat="seat-1">([\s\S]*?)<\/figure>/.exec(html);
check(!!f1&&/^<span class="suit">Anthropic<\/span><span class="badge critique">/.test(f1[1]),'board: the card opens with the company as the suit, then the badge; got '+(f1?f1[1].slice(0,120):''));
check(!!f1&&/<span class="badge critique">Critique<\/span>/.test(f1[1]),'board: seat-1\'s frame should carry the critique badge');
check(!!f1&&/<blockquote>The close is the problem, as seat-2 said\.<\/blockquote>/.test(f1[1]),'board: seat-1\'s frame should quote its verdict sentence');
check(!!f1&&/<figcaption>— Test Model \(Anthropic\), seat-1 <span class="seat">· round 04-battle<\/span><\/figcaption>/.test(f1[1]),'board: seat-1\'s citation is wrong');
check(!!f1&&/<p class="final">05-final: S\/N 70% · 1 red flag<\/p>/.test(f1[1]),'board: seat-1\'s frame should carry its final numbers');
check(!!f1&&/<div class="full"><div class="read"><p>Answer<\/p><p>The close is the problem, as seat-2 said\.<\/p><p>To the crew<\/p><p>Nothing more to the crew\.<\/p><\/div><button type="button" class="fold" aria-expanded="false">\+ The full critique \(17 words\)<\/button><\/div>/.test(f1[1]),'board: seat-1\'s full read should be on the card with the fold button under it');
var f2=/<figure class="frame missing co-anthropic" data-seat="seat-2">([\s\S]*?)<\/figure>/.exec(html);
check(!!f2&&/<span class="badge missing">Missing<\/span>/.test(f2[1])&&/<blockquote>No answer this round\. Nothing stands in for it\.<\/blockquote>/.test(f2[1])&&f2[1].indexOf('class="full"')<0&&f2[1].indexOf('class="ix')<0,'board: seat-2\'s frame should say missing with no read and no index');
check(!!f2&&/<p class="final">05-final: S\/N 55% · no red flags<\/p>/.test(f2[1]),'board: seat-2\'s frame should carry its final numbers');
// The reason line: on the card under the citation, in the scoreboard cell's title and under the round's line, escaped.
var WHY='Why: HTTP 500: the provider said &lt;b&gt;no&lt;/b&gt; &amp; &quot;later&quot;.';
check(!!f2&&f2[1].indexOf('</figcaption><p class="final why">'+WHY+'</p>')>=0,'board: seat-2\'s card should carry why it is missing, escaped, got '+(f2?f2[1]:'no frame'));
check(html.indexOf('<td class="num"><span class="missing" title="'+WHY+'">missing</span></td>')>=0,'board: the missing cell should carry the reason as its title');
check(html.indexOf('<li class="why"><b>Round 04-battle</b> · seat-2 missing. '+WHY+'</li>')>=0,'board: the round history should carry the missing seat\'s reason under its round');
check(html.indexOf('<b>no</b>')<0,'board: a reason\'s markup must never reach the page unescaped');
check((html.match(/class="why"/g)||[]).length===1&&(html.match(/class="final why"/g)||[]).length===1,'board: a missing seat with no logged reason carries no reason line');
var f3=/<figure class="frame failed co-anthropic" data-seat="seat-3">([\s\S]*?)<\/figure>/.exec(html);
check(!!f3&&/<span class="badge failed">Failed read<\/span>/.test(f3[1])&&/<blockquote>Failed read: no Answer section: open with a line holding only &quot;Answer&quot;, then your reply to the task\.<\/blockquote>/.test(f3[1]),'board: seat-3\'s frame should say failed read with the reason');
check(!!f3&&/<div class="full"><div class="read failed">[^]*?<\/div><button type="button" class="fold" aria-expanded="false">\+ The failed read \(4 words\)<\/button><\/div>/.test(f3[1]),'board: seat-3\'s failed read is on the card, the fold button under it');
// The fold (Part 117): the toggle opens the card over the whole hand with the read at reading width.
check(/\.hand\{position:relative;/.test(html)&&/\.frame\.open\{position:absolute;top:0;left:0;right:0;bottom:0;height:auto;min-height:0;overflow:auto;z-index:2\}/.test(html)&&/\.frame\.open \.read\{overflow:visible;max-width:76ch/.test(html)&&/querySelectorAll\("\.frame \.fold"\)/.test(html)&&/classList\.toggle\("open",open\)/.test(html)&&/setAttribute\("aria-expanded",open\?"true":"false"\)/.test(html),'board: the fold button must open the card over the hand (the class, the CSS and the toggle)');
check(!!f3&&/<p class="final">05-final: S\/N missing · red flags missing<\/p>/.test(f3[1]),'board: seat-3\'s frame should say its final reads are missing');

// Under the Scoreboard tab: every round.
check(/<section class="panel" id="panel-scoreboard"[^>]*>\s*<h2>Every round: the scoreboard<\/h2>/.test(html),'board: the scoreboard must open the Scoreboard panel');
check(/<p class="note">Every number is one seat's own\. Nothing here is averaged\./.test(html),'board: the legend is missing from the scoreboard panel');
['01-sparring','02-battle','03-battle','04-battle','05-final'].forEach(function(r){ check(new RegExp('<th>'+r+'</th>').test(html),'board: no scoreboard column for '+r); });
check(/<th>Latest<\/th>/.test(html),'board: no Latest column');
['Test Model \\(Anthropic\\), seat-1','Test Model \\(Anthropic\\), seat-2','Test Model \\(Anthropic\\), seat-3'].forEach(function(s){
  var n=(html.match(new RegExp(s,'g'))||[]).length;
  check(n>=3,'board: '+s+' named by model and company fewer than 3 times ('+n+')');
});
check(/<td class="num critique"><span class="critique" title="this round asked for no rating">critique<\/span><\/td>/.test(html),'board: no critique cell for the no-rating round');
check(/<span class="failed" title="no Answer section[^"]*">failed read<\/span>/.test(html)&&!/title="this round asked for no rating;/.test(html),'board: a RATING line in a no-rating round is no reason; its missing sections are');
check(/<td class="num changed">6\/10<br><span class="mark" title="was 8\/10 in round 01-sparring, now 6\/10">was 8<\/span><\/td>/.test(html),'board: a changed number shows the earlier one, nothing judged');
check(/<td class="num changed">8\/10<br><span class="mark" title="was 6\/10 in round 02-battle, now 8\/10">was 6<\/span><\/td>/.test(html),'board: a change back shows the earlier number too, whatever the answer quoted');
check(!/flip-valid|flip-invalid|flip-why|INVALID|>Stand</.test(html),'board: no verdict on a change anywhere on the page; got '+JSON.stringify((/.{60}(flip-valid|flip-invalid|flip-why|INVALID|>Stand<).{60}/.exec(html)||[''])[0]));
check(/<td class="num held">4\/10<br><span class="mark" title="the same number as round 01-sparring">held<\/span><\/td>/.test(html),'board: the same number is held, with no word asked of the seat');
check(/<span class="missing">missing<\/span>/.test(html),'board: no missing cell');
check(/<span class="failed" title="rating is 7; 7 is forbidden[^"]*">failed read<\/span>/.test(html),'board: the 7/10 answer is not marked as a failed read');
check(/S\/N 70%<br>1 red flag<\/td>/.test(html)&&/S\/N 55%<br>no red flags<\/td>/.test(html)&&/S\/N missing<\/span><br><span class="missing">red flags missing/.test(html),'board: final cells wrong');
check(/<h2>Final reads<\/h2>/.test(html)&&/<td class="num">70%<\/td><td class="num">1<\/td>/.test(html),'board: final reads table wrong');
check(/<details class="fold"><summary>Test Model \(Anthropic\), seat-1 · 05-final · S\/N read \(4 words\)<\/summary><div class="read"><p>S\/N RATIO: 70%<br>Signal\.<\/p><\/div>/.test(html),'board: the final reads should be folded in full');

// Under the Run details tab.
check(/<section class="panel" id="panel-details"[^>]*>\s*<h2>Run details<\/h2>/.test(html),'board: no run details panel');
check(/<p class="meta"><strong>Seat key:<\/strong> seat-1 Test Model · seat-2 Test Model · seat-3 Test Model<\/p>/.test(html),'board: the seat key line is missing or wrong');
check(/<strong>Started at:<\/strong> /.test(html)&&/<strong>Crew:<\/strong> /.test(html)&&/<strong>Drafts:<\/strong> draft\.md \(5 words · 1 paragraph · 1 line\), draft-2\.md \(5 words · 1 paragraph · 1 line\)\./.test(html),'board: the run details are incomplete');

// No chart; nothing averaged; light and dark; a toggle.
check(!/<svg/.test(html)&&!/class="series"/.test(html)&&!/class="pt /.test(html),'board: the chart should be gone');
var prose=textOnly.join(' ');
check(!/\b(average|averaged|mean|overall rating|consensus|total)\b/i.test(prose.replace(/Nothing (here )?is averaged|never averaged/g,'')),'board: an averaging word appears');
check(!/\d\.\d+\/10/.test(html),'board: a fractional rating appears');
check(/@media \(prefers-color-scheme: dark\)/.test(html)&&/:root\[data-theme="dark"\]/.test(html)&&/:root:not\(\[data-theme="light"\]\)/.test(html),'board: light and dark not both defined with a toggle scope');
check(/<button type="button" id="theme"/.test(html),'board: no theme toggle');

// The draft's counts (2026-10-15, Part 21), under Run details since Part 106.
check(/<p class="meta facts"><strong>Measured by code \(facts, not a judgment\):<\/strong> 5 words · 1 paragraph · 1 line · 1 sentence · 0 em dashes, 0 en dashes, 0 double hyphens · no link\.<\/p>/.test(html)&&html.indexOf('<p class="meta facts">')>html.indexOf('id="panel-details"')&&html.indexOf('<p class="meta facts">')<html.indexOf('<strong>Started at:</strong>'),'board: the measured-by-code line should sit under Run details');
// The bar (Part 106): every seat's latest number in its company colour.
check(/<footer class="bar"><span class="kicker">Every round<\/span><span class="scores"><span class="score co-anthropic">seat-1 8\/10<\/span><span class="score co-anthropic">seat-2 4\/10<\/span><span class="score co-anthropic">seat-3 —<\/span><\/span>\s*<span class="kicker">Next<\/span><span class="cmd">\/cw:battle fq: a question for every seat<\/span><span class="cmd">\/cw:sparring debate<\/span><span class="cmd">\/cw:battle final<\/span><\/footer>/.test(html),'board: the bar should carry every seat\'s latest number and the next commands; got '+(/<footer class="bar">[^]*?<\/footer>/.exec(html)||[''])[0].slice(0,300));
// The round strip and the history (2026-10-15).
check(/<p class="round"><b>Round 05-final<\/b> · final reads: S\/N ratio and red flags · 2 of 3 seats answered<\/p>/.test(html),'board: the round strip should name the latest round and its task; got '+(/<p class="round">[^]*?<\/p>/.exec(html)||[''])[0]);
check(html.indexOf('<p class="round">')>html.indexOf('<div class="paper">')&&html.indexOf('<p class="round">')<html.indexOf('<h2 class="sr">The seats</h2>'),'board: the round line sits beside the draft, in the side column (Part 118)');
var hist=/<ul class="rounds">([^]*?)<\/ul>/.exec(html);
check(!!hist&&(hist[1].match(/<li>/g)||[]).length===5,'board: the history should list five rounds');
check(!!hist&&/<li><b>Round 02-battle<\/b> · the default prompt: “Read the other seats' latest answers\. Where do your interpretations overlap and where do they diverge\? Give a new critique and a new rating of the draft\.” · a new rating asked · 3 of 3 seats answered<\/li>/.test(hist[1]),'board: the history line for 02-battle is wrong');
check(!!hist&&/<li><b>Round 04-battle<\/b> · the default prompt: “[^”]*” · 2 of 3 seats answered<\/li>/.test(hist[1]),'board: the history line for 04-battle should carry its prompt and 2 of 3, and nothing about ratings');
check(html.indexOf('<ul class="rounds">')>html.indexOf('Every round: the scoreboard'),'board: the history belongs in the scoreboard panel');
check(!/<span class="note-line">/.test(html),'board: no seat was asked something different, so no frame carries a note');

// A run with no round: no box; the no-rounds line under the draft heading.
var fresh=node('new-run.js',['--readers','1','--draft','draft.md','--brief','brief.md','--name','fresh','--stage','strategy','--model','Test Model']).stdout.trim();
node('render-board.js',['--run',fresh]);
var freshHtml=fs.readFileSync(path.join(fresh,'board.html'),'utf8');
check(!/class="verdict/.test(freshHtml)&&!/NO RATING/.test(freshHtml),'board (no rounds): there must be no verdict box at all');
check(/<h2>The draft<\/h2>\s*<p class="meta">No rounds yet\. The draft and the brief are stored; no seat has read it\. Next: \/cw:sparring for the first reads \(add rate for ratings\), or \/cw:battle to start with the discussion\.<\/p>/.test(freshHtml),'board (no rounds): the no-rounds line should sit under the draft heading');
check(!/<p class="round">/.test(freshHtml),'board (no rounds): no round strip');

// A run whose one round asked for no rating (a first battle round with an SN): no box, the
// strip carries the SN and the count; then final reads with still no rating: still no box.
var nr=seatMore(node('new-run.js',['--readers','1','--draft','draft.md','--name','norating','--stage','battle','--model','Test Model']).stdout.trim(),3,'Test Model');
write(path.join(proj,'sn.md'),'Is this ready to go to the board?\n');
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--run',nr,'--round','01-battle','--seat',s,'--sn','sn.md']); });
write(path.join(nr,'rounds','01-battle','seat-1.answer.md'),'Not ready: the ask is buried.\n');
write(path.join(nr,'rounds','01-battle','seat-2.answer.md'),'Not ready. The close pleads.\n');
['seat-1','seat-2'].forEach(function(s){ node('check-answer.js',[path.join(nr,'rounds','01-battle',s+'.answer.md'),'--run',nr]); });
node('render-board.js',['--run',nr]);
var nrHtml=fs.readFileSync(path.join(nr,'board.html'),'utf8');
check(!/class="verdict/.test(nrHtml)&&!/NO RATING/.test(nrHtml),'board (no rating): there must be no verdict box; got '+(/<section class="verdict[^>]*>[^]*?<\/p>/.exec(nrHtml)||[''])[0]);
check(/<p class="round"><b>Round 01-battle<\/b> · SN: “Is this ready to go to the board\?” · 2 of 3 seats answered<\/p>/.test(nrHtml)&&nrHtml.indexOf('no rating asked')<0,'board (no rating): the strip should carry the SN and 2 of 3, and nothing about ratings; got '+(/<p class="round">[^]*?<\/p>/.exec(nrHtml)||[''])[0]);
check(/<blockquote>Not ready: the ask is buried\.<\/blockquote>/.test(nrHtml)&&/<span class="badge critique">Critique<\/span>/.test(nrHtml),'board (no rating): the frames still carry the critiques');
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--run',nr,'--round','02-final','--seat',s,'--final','sn']); node('packet.js',['--run',nr,'--round','02-final','--seat',s,'--final','redflag']); });
write(path.join(nr,'rounds','02-final','seat-1.sn.answer.md'),'S/N RATIO: 60%\nSome.\n');
write(path.join(nr,'rounds','02-final','seat-1.redflag.answer.md'),'NO RED FLAGS\nNone.\n');
['seat-1.sn','seat-1.redflag'].forEach(function(f){ node('check-answer.js',[path.join(nr,'rounds','02-final',f+'.answer.md'),'--run',nr]); });
node('render-board.js',['--run',nr]);
var nrfHtml=fs.readFileSync(path.join(nr,'board.html'),'utf8');
check(!/class="verdict/.test(nrfHtml)&&!/<p class="word">/.test(nrfHtml),'board (final reads, no rating): no box');
check(/<p class="round"><b>Round 02-final<\/b> · final reads: S\/N ratio and red flags · 1 of 3 seats answered<\/p>/.test(nrfHtml),'board (final reads): the strip should name the final round');
// Item 14 (Astra's report on 10d4ea3): a red-flag read with no S/N read beside it was "0 of 1 seat answered" next to
// "1 red flag". When the two reads differ, the line counts each.
write(path.join(nr,'rounds','02-final','seat-2.redflag.answer.md'),'RED FLAGS FOUND: 1\n- The event date is wrong.\n');
node('check-answer.js',[path.join(nr,'rounds','02-final','seat-2.redflag.answer.md'),'--run',nr]);
node('render-board.js',['--run',nr]);
var nrf2=fs.readFileSync(path.join(nr,'board.html'),'utf8');
var st14=require(path.join(scripts,'lib.js')).runState(nr).rounds.filter(function(r){return r.round==='02-final';})[0];
check(st14&&st14.answered.join()==='seat-1'&&st14.answered_redflag.join()==='seat-1,seat-2','item 14: the state names who gave each final read; got '+JSON.stringify(st14&&{sn:st14.answered,rf:st14.answered_redflag}));
check(/<p class="round"><b>Round 02-final<\/b> · final reads: S\/N ratio and red flags · S\/N from 1 of 3 seats, red flags from 2 of 3 seats<\/p>/.test(nrf2),'item 14: the two final reads are counted apart when they differ; got '+JSON.stringify((nrf2.match(/<p class="round">[^\n]*?<\/p>/)||[''])[0]));
// Equal totals from different seats (the outside audit of 06e091e): S/N from seat-1 and seat-3, red flags from
// seat-1 and seat-2 read "2 of 3 seats answered", as if one group gave both. Counted apart, the seats named.
write(path.join(nr,'rounds','02-final','seat-3.sn.answer.md'),'S/N RATIO: 80%\nMost of it carries weight.\n');
node('check-answer.js',[path.join(nr,'rounds','02-final','seat-3.sn.answer.md'),'--run',nr]);
node('render-board.js',['--run',nr]);
var nrf3=fs.readFileSync(path.join(nr,'board.html'),'utf8');
check(/<p class="round"><b>Round 02-final<\/b> · final reads: S\/N ratio and red flags · S\/N from 2 of 3 seats \(seat-1, seat-3\), red flags from 2 of 3 seats \(seat-1, seat-2\)<\/p>/.test(nrf3),'final reads: equal totals from different seats are counted apart with the seats named; got '+JSON.stringify((nrf3.match(/<p class="round">[^\n]*?<\/p>/)||[''])[0]));
check(!/<figure class="frame/.test(freshHtml)&&!/<table/.test(freshHtml)&&/<main class="board norounds">/.test(freshHtml),'board (no rounds): no frames, no table, the frame without a hand');
check(/<h2>The draft<\/h2>/.test(freshHtml)&&/<div class="paper"><p>Dear board, buy the company\.<\/p><\/div>/.test(freshHtml),'board (no rounds): the draft is still on the page');

// A final round put to seat-1's S/N read alone (the cross-read of a5f2e16): the stray S/N file of seat-2 and the stray
// red-flag file of seat-1 are never scored, and the round line counts the one read asked.
var fo=seatMore(node('new-run.js',['--readers','1','--draft','draft.md','--name','finalonly','--model','Test Model']).stdout.trim(),2,'Test Model');
node('packet.js',['--run',fo,'--round','01-final','--seat','seat-1','--final','sn']);
write(path.join(fo,'rounds','01-final','seat-1.sn.answer.md'),'S/N RATIO: 40%\nSignal: the ask.\n');
write(path.join(fo,'rounds','01-final','seat-2.sn.answer.md'),'S/N RATIO: 95%\nStray.\n');
write(path.join(fo,'rounds','01-final','seat-1.redflag.answer.md'),'RED FLAGS FOUND: 3\nStray too.\n');
node('render-board.js',['--run',fo]);
var foHtml=fs.readFileSync(path.join(fo,'board.html'),'utf8');
check(foHtml.indexOf('95%')<0&&foHtml.indexOf('RATIO: 95')<0&&!/>95</.test(foHtml)&&foHtml.indexOf('3 red flags')<0&&!/>3<\/td>/.test(foHtml)&&foHtml.indexOf('Stray')<0,'board (final round): a stray final read is never scored');
check(/S\/N 40%/.test(foHtml)&&(foHtml.match(/not asked/g)||[]).length>=3,'board (final round): the reads not asked say so');

// A round of seat lines alone: round 2 goes to seat-2 only, with rerate. After round 1 every
// seat is at 8. After round 2 seat-2 is at 6, and the other frames cite round 1.
var so=seatMore(node('new-run.js',['--readers','1','--draft','draft.md','--name','seatonly','--model','Test Model']).stdout.trim(),3,'Test Model');
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--rate','--run',so,'--round','01-sparring','--seat',s]); write(path.join(so,'rounds','01-sparring',s+'.answer.md'),'RATING: 8/10\nRound one. It ships as is.\n'); node('check-answer.js',[path.join(so,'rounds','01-sparring',s+'.answer.md'),'--run',so]); });
node('render-board.js',['--run',so]);
var sendHtml=fs.readFileSync(path.join(so,'board.html'),'utf8');
check(!/class="verdict/.test(sendHtml)&&(sendHtml.match(/<span class="badge sr">Rating 8\/10<\/span>/g)||[]).length===3&&(sendHtml.match(/<span class="ix tl" aria-hidden="true">8<small>of 10<\/small><\/span><span class="ix br" aria-hidden="true">8<small>of 10<\/small><\/span>/g)||[]).length===3,'board (all 8): no box; the three 8/10 are on the cards, as the badge and as the corner index');
write(path.join(proj,'q2.md'),'Does the close ask for the vote?\n');
node('packet.js',['--run',so,'--round','02-battle','--seat','seat-2','--question','q2.md','--rerate']);
write(path.join(so,'rounds','02-battle','seat-2.answer.md'),'RATING: 6/10\nNot in so many words. <script>alert(1)</script> is text, not markup.\n');
node('check-answer.js',[path.join(so,'rounds','02-battle','seat-2.answer.md'),'--run',so]);
// A stray answer file from a seat the round was not put to: never scored, its frame still cites round 1.
write(path.join(so,'rounds','02-battle','seat-3.answer.md'),'RATING: 9/10\nWho?\n');
node('render-board.js',['--run',so]);
var soHtml=fs.readFileSync(path.join(so,'board.html'),'utf8');
check((soHtml.match(/<span class="missing" title="the round was put to other seats only">not asked<\/span>/g)||[]).length===2,'board: a seat-only round should show two not-asked cells');
check(soHtml.indexOf('9/10')<0&&soHtml.indexOf('9<small>of 10')<0&&/data-seat="seat-3">[\s\S]*?· round 01-sparring<\/span>/.test(soHtml),'board: a stray answer from a seat not asked must never be scored, and its frame cites round 1');
check(!/<span class="missing">missing<\/span>/.test(soHtml)&&!/class="frame missing"/.test(soHtml),'board: an unasked seat must not be shown as missing in the table or a frame');
check(!/class="verdict/.test(soHtml),'board (seat-only round): no box over seat-2\'s 6');
check(/data-seat="seat-1">[\s\S]*?· round 01-sparring<\/span>/.test(soHtml)&&/data-seat="seat-2">[\s\S]*?· round 02-battle<\/span>/.test(soHtml),'board (seat-only round): the unasked seats cite round 1, seat-2 cites round 2');
check(/<span class="badge">Rating 6\/10<span class="mark">was 8<\/span><\/span>/.test(soHtml),'board: the frame badge carries the rating and the earlier number');
check(/<blockquote>Not in so many words\. &lt;script&gt;alert\(1\)&lt;\/script&gt; is text, not markup\.<\/blockquote>/.test(soHtml)&&soHtml.indexOf('<script>alert')<0,'board: a seat\'s words must be escaped, never markup');
check(/<p class="round"><b>Round 02-battle<\/b> · seat lines to seat-2 \(“Does the close ask for the vote\?”\) · a new rating asked · 1 of 1 seat answered<\/p>/.test(soHtml),'board (seat-only round): the strip should name the seat and its note; got '+(/<p class="round">[^]*?<\/p>/.exec(soHtml)||[''])[0]);
check(/data-seat="seat-2">[^]*?<span class="note-line">· your note: “Does the close ask for the vote\?”<\/span>/.test(soHtml)&&(soHtml.match(/<span class="note-line">/g)||[]).length===1,'board (seat-only round): only seat-2\'s frame carries the note');


// The frame and the markdown subset (Part 106). The CSS: one screen on a 100dvh grid, rows auto 3fr 7fr
// auto, the rows stacking under 1100 px; no page width cap and no character cap on the draft or the read;
// the identity table keyed by company; the tokens for light and for dark; wrapping on.
check(/main\.board\{height:100dvh;min-height:900px;[^}]*grid-template-rows:auto minmax\(0,3fr\) minmax\(0,7fr\) auto/.test(html)&&/@media \(max-width:1100px\)\{main\.board,main\.board\.norounds\{height:auto/.test(html)&&!/max-width:1360px/.test(html)&&!/\.paper\{[^}]*76ch/.test(html)&&!/70ch/.test(html)&&!/minmax\(360px/.test(html),'board: the frame CSS is wrong or the old measure survives');
check(/figure\.co-anthropic\{border:3px double var\(--c-anthropic\);border-radius:14px\}/.test(html)&&/figure\.co-alibaba\{border:2px solid var\(--c-alibaba\);border-radius:22px\}/.test(html)&&/figure\.co-openai\{border:4px solid var\(--c-openai\);border-radius:6px\}/.test(html)&&/figure\.co-anthropic blockquote\{font:600 25px\/1\.3 "Board Serif"/.test(html)&&/figure\.co-alibaba blockquote\{font:800 23px\/1\.3 Manrope/.test(html)&&/figure\.co-openai blockquote\{font:700 18px\/1\.4 "JetBrains Mono"/.test(html),'board: the identity table (the frame, the face and the accent per company) is missing an entry');
check(/:root\{color-scheme:light;--surface:#ECE9E1;--paper:#FFFDF8;--surface-2:#F6F3EC;--ink:#111111;/.test(html)&&/--c-anthropic:#C2410C;--c-alibaba:#1D4ED8;--c-openai:#1F2937;/.test(html)&&/:root\[data-theme="dark"\]\{color-scheme:dark;--surface:#0F1114;--paper:#1B1E24;--surface-2:#171A1F;--ink:#F3F1EA;/.test(html)&&/--c-anthropic:#F09A74;--c-alibaba:#7FB0FF;--c-openai:#C9D4DE;/.test(html),'board: the light and dark tokens are not the pinned pages\' values');
check((html.match(/overflow-wrap:anywhere/g)||[]).length>=5,'board: long words must wrap in the draft, the quote, the read, the cells and the strip');
// A read with markdown and a long address: lists, bold, italic and code render; the address stays
// text and wraps by CSS; a script tag inside bold is text; no new href; a heading is a bold paragraph.
var md=node('new-run.js',['--readers','1','--draft','draft.md','--name','markdown','--model','Test Model']).stdout.trim();
node('packet.js',['--rate','--run',md,'--round','01-sparring','--seat','seat-1']);
var LONG='https://example.invalid/a-very-long-path-segment/that-goes-on-and-on/and-on-and-on/and-never-breaks-on-its-own';
write(path.join(md,'rounds','01-sparring','seat-1.answer.md'),'RATING: 6/10\nNot ready: **the close** is *soft* and `the ask` is late.\n\n# What to fix\n\n* First point\n* Second **bold** point <script>alert(2)</script>\n\n1. Step one\n2) Step two with '+LONG+'\n\nA line\nwith a break and a [link](https://example.invalid/x) and 2 * 3 * 4 and a_snake_case_word.\n');
node('check-answer.js',[path.join(md,'rounds','01-sparring','seat-1.answer.md'),'--run',md]);
node('render-board.js',['--run',md]);
var mdHtml=fs.readFileSync(path.join(md,'board.html'),'utf8');
var mdRead=(/<div class="read">([^]*?)<\/div><button type="button" class="fold"/.exec(mdHtml)||['',''])[1];
check(mdRead.indexOf('<p>Not ready: <strong>the close</strong> is <em>soft</em> and <code>the ask</code> is late.</p>')>=0&&mdRead.indexOf('RATING:')<0,'board (markdown): bold, italic and code should render, the RATING line off the card (the index carries it); got '+mdRead.slice(0,200));
check(mdRead.indexOf('<p><strong>What to fix</strong></p>')>=0,'board (markdown): a heading line should be a bold paragraph');
check(mdRead.indexOf('<ul><li>First point</li><li>Second <strong>bold</strong> point &lt;script&gt;alert(2)&lt;/script&gt;</li></ul>')>=0,'board (markdown): bullets should be a list with the script tag as text; got '+mdRead);
check(mdRead.indexOf('<ol><li value="1">Step one</li><li value="2">Step two with '+LONG+'</li></ol>')>=0,'board (markdown): numbered lines should be an ordered list with the address as text');
check(mdRead.indexOf('<p>A line<br>with a break and a [link](https://example.invalid/x) and 2 * 3 * 4 and a_snake_case_word.</p>')>=0,'board (markdown): a link stays text, lone stars and underscores are left alone; got '+mdRead.slice(-200));
check(mdHtml.indexOf('<script>alert')<0&&!/<a /.test(mdRead)&&(mdHtml.match(/href=/g)||[]).length===1,'board (markdown): no markup from the seat, no new href');
check(/<blockquote>Not ready: the close is soft and the ask is late\.<\/blockquote>/.test(mdHtml),'board (markdown): the framed verdict line drops the marks');
// The canon controls (ruled 2026-10-19): only when the run holds a canon, three client-side
// controls on the draft panel, read aloud (speech synthesis with pause and stop), copy (the
// clipboard) and download (a .txt named for the run), the canon text in the page, the Shipped
// strip in the strip above the brief line, the heading naming the canon and the draft it froze, the Champion
// lines under the Run details tab; the page still has one href and makes no outside request. The fresh run above has no
// canon and none of it.
['canon-speak','canon-pause','canon-stop','canon-copy','canon-download','canon-text','round shipped','Champion: shipped'].forEach(function(id){ check(html.indexOf(id)<0&&freshHtml.indexOf(id)<0,'board (no canon): "'+id+'" must not be on the page'); });
fs.mkdirSync(path.join(proj,'combat-writing','inbox'),{recursive:true});
write(path.join(proj,'combat-writing','inbox','ship.shipped.md'),'https://www.example.invalid/posts/abc123 LinkedIn post\n');
write(path.join(proj,'combat-writing','inbox','ship.page.md'),'Dear board, buy the company.\n');
var sh=node('champion.js',['--run',run,'--kind','shipped','--file','combat-writing/inbox/ship.shipped.md','--page','combat-writing/inbox/ship.page.md','--at','2026-10-19T14:02:00Z']);
check(sh.status===0&&sh.stdout.trim()==='Shipped 2026-10-19 14:02 UTC · example.invalid (LinkedIn post) · canon.md froze draft-2.md · live: 1 of 1 canon sentence in the page\'s source (visibility not checked)','champion shipped: exit '+sh.status+' '+sh.stdout+sh.stderr);
node('render-board.js',['--run',run]);
var shipHtml=fs.readFileSync(path.join(run,'board.html'),'utf8');
check(/<p class="round shipped"><b>Shipped<\/b> · 2026-10-19 14:02 UTC · example\.invalid \(LinkedIn post\) · canon\.md froze draft-2\.md · live: 1 of 1 canon sentence in the page's source \(visibility not checked\) · www\.example\.invalid\/posts\/abc123 · 0 results · 0 insights<\/p>/.test(shipHtml),'board (canon): the Shipped strip is missing or wrong; got '+(/<p class="round shipped">[^]*?<\/p>/.exec(shipHtml)||[''])[0]);
check(shipHtml.indexOf('<p class="round shipped">')<shipHtml.indexOf('<div class="context">')&&shipHtml.indexOf('<p class="round shipped">')<shipHtml.indexOf('<h2>The draft'),'board (canon): the Shipped strip sits in the strip, above the brief line and the draft');
check(/<h2>The draft · draft-2\.md, a revision · shipped as canon\.md, which froze draft-2\.md<\/h2>/.test(shipHtml),'board (canon): the heading must name the canon and the draft it froze; got '+(/<h2>The draft[^<]*<\/h2>/.exec(shipHtml)||[''])[0]);
check(/<div class="canon-controls"[^>]*><span class="meta">Canon: canon\.md froze draft-2\.md<\/span> <button type="button" id="canon-speak"[^>]*>🔊 Read aloud<\/button> <button type="button" id="canon-pause"[^>]*>Pause<\/button> <button type="button" id="canon-stop"[^>]*>Stop<\/button> <button type="button" id="canon-copy"[^>]*>Copy<\/button> <button type="button" id="canon-download"[^>]*>Download \.txt<\/button>/.test(shipHtml),'board (canon): the three controls (read aloud with pause and stop, copy, download) are missing or out of order');
check(/<div id="canon-text" hidden>Dear board, buy the company\.\n<\/div>/.test(shipHtml),'board (canon): the canon text must be in the page, escaped, exactly');
check(/speechSynthesis/.test(shipHtml)&&/SpeechSynthesisUtterance/.test(shipHtml)&&/synth\.pause\(\)/.test(shipHtml)&&/synth\.resume\(\)/.test(shipHtml)&&/synth\.cancel\(\)/.test(shipHtml),'board (canon): the reading must use the browser\'s speech synthesis with pause, resume and stop');
check(/navigator\.clipboard/.test(shipHtml)&&/execCommand\("copy"\)/.test(shipHtml),'board (canon): copy must use the clipboard API with a fallback');
check(/a\.download="\d{4}-\d\d-\d\d-\d{4}-board-canon\.txt"/.test(shipHtml)&&/data:text\/plain;charset=utf-8,/.test(shipHtml),'board (canon): download must name the file for the run and build it from the text in the page');
check(/<h2>Champion: shipped, results, insights<\/h2>/.test(shipHtml)&&/<strong>Shipped:<\/strong> 2026-10-19 14:02 UTC · example\.invalid \(LinkedIn post\) · canon\.md froze draft-2\.md · live: 1 of 1 canon sentence in the page's source \(visibility not checked\) · www\.example\.invalid\/posts\/abc123<\/p>/.test(shipHtml),'board (canon): the Champion heading must carry the Shipped line');
check(shipHtml.indexOf('Champion: shipped')>shipHtml.indexOf('id="panel-details"')&&shipHtml.indexOf('Champion: shipped')<shipHtml.indexOf('<h2>Run details</h2>'),'board (canon): the Champion heading sits under the Run details tab, before Run details');
check(!/\b(https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(shipHtml)&&!/<link\b/i.test(shipHtml)&&!/<script[^>]+src=/i.test(shipHtml)&&!/<img\b/i.test(shipHtml)&&!/<iframe\b/i.test(shipHtml)&&!/@import/i.test(shipHtml)&&onlyDataFonts(shipHtml)&&!/\bfetch\(/.test(shipHtml)&&!/XMLHttpRequest/.test(shipHtml),'board (canon): the page must still make no outside request');
var shipHrefs=shipHtml.match(/href="[^"]*"/g)||[];
check(shipHrefs.length===1&&shipHrefs[0]==='href="record.md"','board (canon): hrefs are '+JSON.stringify(shipHrefs)+', expected only record.md');
check(!/<a /.test(shipHtml.replace(/<a href="record\.md">/,'')),'board (canon): the address must be text, never a link');

// The strip and the side column condense a long text (Part 117, issue 180): a 300-character SN prompt is cut at a
// sentence end before 160 with an ellipsis on the strip and kept whole in the history; a short prompt stays verbatim
// (the SN run above); a 400-character brief is condensed on the strip's brief line and whole under Run details.
var LONGSN='The first sentence asks whether the close asks for the vote. The second sentence asks whether the numbers in the second paragraph are the numbers the board will check against the deck. The third sentence asks whether the greeting is the one the chair uses in writing. The fourth sentence asks about the sign-off.';
var LONGBRIEF='Chief executive of an invented company writing to an invented board. '+'The stakes are the vote on the letter of intent at the next meeting. '.repeat(5)+'Rules: one ask, one page.';
write(path.join(proj,'longsn.md'),LONGSN+'\n'); write(path.join(proj,'longbrief.md'),LONGBRIEF+'\n');
var ln=node('new-run.js',['--readers','1','--draft','draft.md','--brief','longbrief.md','--name','longsn','--stage','battle','--model','Test Model']).stdout.trim();
node('packet.js',['--run',ln,'--round','01-battle','--seat','seat-1','--sn','longsn.md']);
write(path.join(ln,'rounds','01-battle','seat-1.answer.md'),'Not ready: the ask is buried.\n');
node('check-answer.js',[path.join(ln,'rounds','01-battle','seat-1.answer.md'),'--run',ln]);
node('render-board.js',['--run',ln]);
var lnHtml=fs.readFileSync(path.join(ln,'board.html'),'utf8');
var lnStrip=(/<p class="round">([^]*?)<\/p>/.exec(lnHtml)||['',''])[1];
check(/^<b>Round 01-battle<\/b> · SN: “The first sentence asks whether the close asks for the vote\.…” · 1 of 1 seat answered$/.test(lnStrip),'board (long prompt): the strip carries the prompt cut at a sentence end with an ellipsis; got '+lnStrip.slice(0,220));
check(lnHtml.indexOf('<li><b>Round 01-battle</b> · SN: “'+LONGSN+'” · 1 of 1 seat answered</li>')>=0,'board (long prompt): the history keeps the whole prompt');
var lnSide=(/<div class="context"><p><b>Brief\.<\/b> ([^<]*)<\/p>/.exec(lnHtml)||['',''])[1];
// The draft fold (Part 118): a 150-word draft carries the button that opens the top box over the hand.
write(path.join(proj,'longdraft.md'),('Dear board, buy the company. ').repeat(30).trim()+'\n');
var ld=node('new-run.js',['--readers','1','--draft','longdraft.md','--name','longdraft','--model','Test Model']).stdout.trim();
node('packet.js',['--rate','--run',ld,'--round','01-sparring','--seat','seat-1']);
write(path.join(ld,'rounds','01-sparring','seat-1.answer.md'),'RATING: 8/10\nIt ships.\n');
node('check-answer.js',[path.join(ld,'rounds','01-sparring','seat-1.answer.md'),'--run',ld]);
node('render-board.js',['--run',ld]);
var ldHtml=fs.readFileSync(path.join(ld,'board.html'),'utf8');
check(/<\/div>\s*<button type="button" class="fold draft-fold" aria-expanded="false">\+ The full draft \(150 words\)<\/button>/.test(ldHtml)&&/main\.board\.norounds,main\.board\.draft-open\{grid-template-rows:auto minmax\(0,1fr\) auto\}main\.board\.draft-open \.hand\{display:none\}#panel-draft\{display:flex;flex-direction:column;min-height:0;height:100%\}#panel-draft \.paper\{overflow:auto;min-height:0;flex:1 1 auto\}/.test(ldHtml)&&/querySelector\("\.draft-fold"\)/.test(ldHtml)&&/classList\.toggle\("draft-open",open\)/.test(ldHtml),'board (long draft): the fold button under the draft, the CSS and the toggle; got '+(/<button type="button" class="fold draft-fold"[^<]*/.exec(ldHtml)||['none'])[0]);
check(lnSide.length<LONGBRIEF.length&&/…$/.test(lnSide)&&lnSide.indexOf('Chief executive of an invented company')===0&&lnHtml.indexOf('<strong>Brief:</strong> '+LONGBRIEF)>=0,'board (long brief): the strip\'s brief line is condensed with an ellipsis and Run details carries the whole brief; got '+lnSide.slice(-80));
check(/<div class="context"><p><b>Brief\.<\/b> CEO\. Get a yes\.<\/p>/.test(html),'board (short brief): the strip\'s brief line stays verbatim');

// The log and a refusal.
var log=fs.readFileSync(path.join(run,'log.jsonl'),'utf8').trim().split('\n').map(function(l){return JSON.parse(l);});
check(log.some(function(e){return e.event==='board.rendered'&&e.file==='board.html'&&e.rounds===5;}),'log: board.rendered missing');
var bad=path.join(proj,'nothing'); fs.mkdirSync(bad);
check(node('render-board.js',['--run',bad]).status===2,'render-board: a folder with no seats.json should exit 2');

// Read aloud on every read frame (issue 82): seat-1's critique frame carries the controls and its answer as
// plain text; the missing and failed frames carry none; the fresh run carries none; the script wires every
// frame to speech synthesis with pause, resume and stop; the page still has one href and no outside request.
check(!!f1&&/<div class="read-controls"><button type="button" class="seat-speak" aria-label="Read this seat's critique aloud">🔊 Read aloud<\/button> <button type="button" class="seat-pause"[^>]*disabled>Pause<\/button> <button type="button" class="seat-stop"[^>]*disabled>Stop<\/button> <select class="seat-voice" aria-label="Voice for this seat" hidden><option value="">Voice: automatic<\/option><\/select> <span class="meta seat-status" aria-live="polite"><\/span><\/div><div class="seat-text" hidden>The close is the problem, as seat-2 said\.\n\nTo the crew\n\nNothing more to the crew\.<\/div><div class="full">/.test(f1[1]),'board (read aloud): seat-1\'s frame should carry the controls and the plain text before its read; got '+(f1?f1[1].slice(0,400):''));
check(!!f2&&f2[1].indexOf('seat-speak')<0&&!!f3&&f3[1].indexOf('seat-speak')<0,'board (read aloud): a missing or failed frame carries no control');
// A voice per seat (issue 101): the page picks a voice for every seat but seat-1, from the browser's list,
// the page's language first, local voices first, then by name; seat-1 keeps the default; the canon's reader sets none.
var vs=/function autoVoice\(k,all\)\{if\(!\(k>=1\)\)return null;[^]*?var pool=qualityPool\(all\);[^]*?pool\[\(k-1\)%pool\.length\][^]*?\}/.exec(html);
check(!!vs,'board (voices): autoVoice should pick every seat, seat-1 included, from the quality pool, the k-th distinct one; got '+(vs?vs[0].slice(0,120):'none'));
// THE VOICE FLOOR (issue 114): only Premium or Enhanced voices, Premium first, then the founder's order, then name; none installed means the browser default for every seat and no menu.
var qp=/function qualityPool\(all\)\{[^]*?tier\(v\)>0&&String\(v\.lang[^]*?\.slice\(0,2\)\.toLowerCase\(\)===lang[^]*?tier\(b\)-tier\(a\)\|\|rank\(a\)-rank\(b\)\|\|String\(a\.name\)\.localeCompare[^]*?return pool;\}/.exec(html);
check(!!qp&&/function tier\(v\)\{var n=String\(v\.name\|\|""\)\+" "\+String\(v\.voiceURI\|\|""\);return \/\\\(Premium\\\)\|\\\.premium\\\.\/i\.test\(n\)\?2:\(\/\\\(Enhanced\\\)\|\\\.enhanced\\\.\/i\.test\(n\)\?1:0\);\}/.test(html)&&/var ORDER=\["Ava","Nathan","Allison",/.test(html),'board (voices): the quality pool is Premium then Enhanced by name or identifier (Safari names them plainly, issue 119), Ava, Nathan, Allison first, the page language first');
check(/function chosenVoice\(f,all\)\{[^]*?var pool=qualityPool\(all\);for\(var i=0;i<pool\.length;i\+\+\)if\(voiceId\(pool\[i\]\)===id\|\|pool\[i\]\.name===id\|\|plainName\(pool\[i\]\)===plainName\(\{name:id\}\)\)return pool\[i\];if\(id\.indexOf\("\|"\)>=0\)\{store\(k,""\);/.test(html),'board (voices): a remembered browser id outside the quality pool is ignored and cleared (issue 119); a remembered voice name (a rendered voice, Part 82) is matched by name and never cleared');
check(html.indexOf('PREFERRED')<0&&html.indexOf('NOVELTY')<0&&html.indexOf('"Daniel"')<0&&html.indexOf('"Karen"')<0,'board (voices): no stock voice list survives; nothing stock is ever picked');
check(/function fillMenu\(f,all\)\{[^]*?if\(!pool\.length\)\{sel\.hidden=true;[^]*?return;\}sel\.hidden=false;/.test(html),'board (voices): the menu hides when no quality voice is installed and shows only the pool');
check(/var v=chosenVoice\(f,all\);if\(v\)\{u\.voice=v;u\.lang=v\.lang\|\|u\.lang;\}/.test(html)&&html.split('u.voice=v').length===2,'board (voices): the seat utterance takes the chosen voice and its language once, the canon none');
// Safari fills its list late (issue 111): every click waits for the list, a menu per read frame holds the person's pick, remembered in the browser, and the status line says when no other voice was found.
check(/function voicesNow\(cb\)\{[^]*?addEventListener\("voiceschanged",fire,\{once:true\}\);setTimeout\(fire,1500\);\}/.test(html)&&/say\("Finding a voice\."\);voicesNow\(function\(all\)\{var u=new SpeechSynthesisUtterance\(t\.textContent\);/.test(html),'board (voices): Read aloud waits for the browser list before it picks');
check(/function chosenVoice\(f,all\)\{[^]*?\(sel&&sel\.value\)\|\|stored\(k\)[^]*?return autoVoice\(k,all\);\}/.test(html)&&/localStorage\.getItem\("cw\.voice\.seat-"\+k\)/.test(html)&&/localStorage\.setItem\("cw\.voice\.seat-"\+k,id\)/.test(html),'board (voices): the menu pick wins, is remembered per seat in the browser, and automatic is the default');
check((html.match(/class="seat-voice"/g)||[]).length===(html.match(/class="seat-speak"/g)||[]).length&&/function fillMenu\(f,all\)/.test(html)&&/Voice: automatic/.test(html),'board (voices): one voice menu per read frame, filled from the list, automatic first');
check(/no voice named or identified as Premium or Enhanced among the "\+all\.length\+" in the list\./.test(html),'board (voices): the status line names the fallback, what was looked for, and the list size');
// THE VOICE FLOOR (issues 101, 111, 114): only Premium or Enhanced voices, seat-1 included, the stock and novelty sets never; the list primed at open.
check(/function plainName\(v\)\{var n=String\(v\.name\|\|""\);var p=n\.indexOf\(" \("\);/.test(html)&&html.indexOf('replace(/s*(.*)$/')<0,'board (voices): the preferred names rank first and the novelty voices are skipped');
check(/voicesNow\(function\(all\)\{for\(var i=0;i<frames\.length;i\+\+\)fillMenu\(frames\[i\],all\);\}\);/.test(html)&&/addEventListener\("voiceschanged",function\(\)\{pick=\{\};var all=synth\.getVoices\(\)\|\|\[\];/.test(html),'board (voices): the menus fill at open and refill, picks cleared, when the list arrives');
check(freshHtml.indexOf('class="seat-speak"')<0&&freshHtml.indexOf('class="seat-text"')<0&&freshHtml.indexOf('class="seat-voice"')<0,'board (read aloud): a run with no rounds carries no control, no voice menu and no spoken text');
check((html.match(/class="seat-speak"/g)||[]).length===1&&/querySelectorAll\("\.frame"\)/.test(html)&&/new SpeechSynthesisUtterance\(t\.textContent\)/.test(html)&&/playing\.idle\(\)/.test(html)&&(html.match(/href="[^"]*"/g)||[]).length===1,'board (read aloud): one control on the page, the script reading the seat text, one seat at a time, still one href');
var mdPlain=/<div class="seat-text" hidden>([^<]*)<\/div>/.exec(mdHtml);
check(!!mdPlain&&mdPlain[1].indexOf('**')<0&&mdPlain[1].indexOf('#')<0&&/Not ready: the close is soft and the ask is late\./.test(mdPlain[1]),'board (read aloud): the spoken text drops the markdown marks; got '+(mdPlain?mdPlain[1].slice(0,200):'none'));


// THE MAC SPEAKS THE FILES (Part 81, issue 121): with no voices.json a frame carries no file and the
// page keeps the browser path; the page's script carries the recording branch; with a round's
// voices.json and a file for one seat, that seat's frame carries the file, the voice and the rendered
// voices on disk (`data-renders`, Part 82; the installed list of Part 81 is gone), and a seat without a
// file carries none.
var h0=fs.readFileSync(path.join(run,'board.html'),'utf8');
check(h0.indexOf('data-audio=')<0,'board (files): no voices.json, no frame carries a file');
// Part 82 (issue 129): the menu on a frame with recordings lists the rendered voices, the default
// marked, a change swaps the recording and keeps the pick in the browser by seat id as the voice
// name, read back before the default on load; the "Tell the host" sentence is gone.
check(/var audioSrc=f\.getAttribute\("data-audio"\),renders=audioSrc\?rendersOf\(f\):\{\},current=f\.getAttribute\("data-voice"\)\|\|"";var kept=audioSrc\?stored\(seatNo\(f\)\):"";if\(kept&&renders\[kept\]\)\{current=kept;audioSrc=renders\[kept\]\.src;\}var au=audioSrc\?new Audio\(audioSrc\):null;/.test(h0)&&/a file the Mac rendered\./.test(h0)&&/\(n===dflt\?" \(default\)":""\)/.test(h0)&&/if\(renders\[sel\.value\]\)\{setRender\(sel\.value\);store\(seatNo\(f\),sel\.value\);say\(sel\.value\+" for this seat, kept in this browser for every run\."\);return;\}/.test(h0)&&/say\("Playing "\+\(current\|\|"the file"\)\+", a file the Mac rendered\."\)/.test(h0)&&/could not be played; reading with the browser instead/.test(h0),'board (files): the page plays the kept or default recording, the menu lists the rendered voices with the default marked, a change swaps the file and keeps the pick by seat, a failure falls back to the browser');
check(h0.indexOf('Tell the host')<0&&h0.indexOf('from the next round')<0&&h0.indexOf('data-voices')<0,'board (files): the host line and the next-round menu are gone (Part 82)');
var roundsDir=path.join(run,'rounds'), rnd=fs.readdirSync(roundsDir).sort().filter(function(r){return fs.existsSync(path.join(roundsDir,r,'seat-1.answer.md'));}).pop();
fs.writeFileSync(path.join(roundsDir,rnd,'voices.json'),JSON.stringify({engine:'macOS say',installed:['Ava (Premium)','Nathan (Enhanced)','Zoe (Premium)'],assigned:{'seat-1':'Ava (Premium)','seat-2':'Nathan (Enhanced)'},files:{'seat-1':'seat-1.m4a','seat-2':'seat-2.m4a'},seconds:{'seat-1':38.2},renders:{'seat-1':{'Ava (Premium)':{file:'seat-1.m4a',seconds:38.2},'Nathan (Enhanced)':{file:'seat-1.nathan-enhanced.m4a',seconds:40.1},'Zoe (Premium)':{file:'seat-1.zoe-premium.m4a',seconds:39}},'seat-2':{'Nathan (Enhanced)':{file:'seat-2.m4a',seconds:30}}},failed:{}}));
fs.writeFileSync(path.join(roundsDir,rnd,'seat-1.m4a'),'not audio, a stand-in');
fs.writeFileSync(path.join(roundsDir,rnd,'seat-1.nathan-enhanced.m4a'),'not audio, a stand-in');
node('render-board.js',['--run',run]);
var h1=fs.readFileSync(path.join(run,'board.html'),'utf8');
var seat1Frame=/<figure class="frame [^"]*" data-seat="seat-1" data-audio="([^"]*)" data-voice="([^"]*)" data-renders="([^"]*)">/.exec(h1);
var renders1=null; try{ renders1=JSON.parse(seat1Frame[3].replace(/&quot;/g,'"').replace(/&amp;/g,'&')); }catch(e){}
check(!!seat1Frame&&seat1Frame[1]==='rounds/'+rnd+'/seat-1.m4a'&&seat1Frame[2]==='Ava (Premium)'&&!!renders1&&JSON.stringify(renders1)===JSON.stringify({'Ava (Premium)':{src:'rounds/'+rnd+'/seat-1.m4a',seconds:38.2},'Nathan (Enhanced)':{src:'rounds/'+rnd+'/seat-1.nathan-enhanced.m4a',seconds:40.1}}),'board (files): seat-1 carries its file, its voice and the rendered voices on disk, its own first, a listed render missing on disk left out: '+(seat1Frame?seat1Frame.slice(1).join(' | '):'none'));
check((h1.match(/data-audio=/g)||[]).length===1,'board (files): a seat whose file is listed but missing on disk carries none');
// A recording of an answer written over since plays nothing (the sweep after the cross-read of 71841b4): the
// voices.json hash of the answer it spoke must be the answer as it stands; a record with no hash plays as before.
var vjPath=path.join(roundsDir,rnd,'voices.json'), vjNow=JSON.parse(fs.readFileSync(vjPath,'utf8'));
var a1Sha=require('crypto').createHash('sha256').update(fs.readFileSync(path.join(roundsDir,rnd,'seat-1.answer.md'))).digest('hex');
vjNow.spoken={'seat-1':{answer_sha256:a1Sha,crew_sha256:null}}; fs.writeFileSync(vjPath,JSON.stringify(vjNow));
node('render-board.js',['--run',run]);
check(/data-seat="seat-1" data-audio=/.test(fs.readFileSync(path.join(run,'board.html'),'utf8')),'board (files): a recording of the answer as it stands plays');
vjNow.spoken={'seat-1':{answer_sha256:'0'.repeat(64),crew_sha256:null}}; fs.writeFileSync(vjPath,JSON.stringify(vjNow));
node('render-board.js',['--run',run]);
check(!/data-seat="seat-1" data-audio=/.test(fs.readFileSync(path.join(run,'board.html'),'utf8')),'board (files): a recording of an answer written over since must play nothing');
delete vjNow.spoken; fs.writeFileSync(vjPath,JSON.stringify(vjNow)); node('render-board.js',['--run',run]);

// A code span is literal on the card (Astra's item 12, found by THE SMOKE of Part 171): no bold or italic inside
// it, so "`2**10`" is "<code>2**10</code>", never a bold cut across the code; a power outside code is no bold
// either, and a bold pair beside them still renders.
var rlib=require(path.join(scripts,'lib.js'));
[['The count is `2**10` seats, and **the ask** is late.','<p>The count is <code>2**10</code> seats, and <strong>the ask</strong> is late.</p>'],
 ['The seats are 2**10 in all, and **the ask** is late.','<p>The seats are 2**10 in all, and <strong>the ask</strong> is late.</p>'],
 ['Call `__init__` and `*args*` first.','<p>Call <code>__init__</code> and <code>*args*</code> first.</p>']].forEach(function(c){
  check(rlib.renderLite(c[0])===c[1],'board (code is literal): '+JSON.stringify(c[0])+' should render '+JSON.stringify(c[1])+', got '+JSON.stringify(rlib.renderLite(c[0])));
});
// The draft's own text is text (issue 235): a draft holding a script tag, an image with a handler,
// bold markup and an ampersand lands in the draft panel escaped, paragraph by paragraph, and
// nowhere on the page as markup. The seats' words were held above; the draft's were held by no
// check, so the escape in the draft's paragraphs could go and the suite stayed green.
fs.writeFileSync(path.join(proj,'markup.md'),'Dear board, <script>alert(27)</script> buy it.\n<img src=x onerror=alert(27)> today.\n\nA second paragraph with <b>bold</b> & an ampersand.\n');
var mk=node('new-run.js',['--readers','1','--draft','markup.md','--name','markup','--model','Test Model']).stdout.trim();
node('packet.js',['--rate','--run',mk,'--round','01-sparring','--seat','seat-1']);
write(path.join(mk,'rounds','01-sparring','seat-1.answer.md'),'RATING: 6/10\nThe ask is buried.\n');
node('check-answer.js',[path.join(mk,'rounds','01-sparring','seat-1.answer.md'),'--run',mk]);
check(node('render-board.js',['--run',mk]).status===0,'board (the draft as text): render-board.js should exit 0 on a draft holding markup');
var mkHtml=fs.existsSync(path.join(mk,'board.html'))?fs.readFileSync(path.join(mk,'board.html'),'utf8'):'';
check(mkHtml.indexOf('<div class="paper"><p>Dear board, &lt;script&gt;alert(27)&lt;/script&gt; buy it.<br>&lt;img src=x onerror=alert(27)&gt; today.</p><p>A second paragraph with &lt;b&gt;bold&lt;/b&gt; &amp; an ampersand.</p></div>')>=0,'board (the draft as text): the draft panel must hold the draft escaped, paragraph by paragraph; got '+JSON.stringify((/<div class="paper">[\s\S]{0,300}/.exec(mkHtml)||[''])[0]));
check(mkHtml.length>0&&mkHtml.indexOf('<script>alert(27)')<0&&!/<img\b/i.test(mkHtml)&&mkHtml.indexOf('<b>bold</b>')<0&&mkHtml.indexOf('onerror=alert(27)>')<0,'board (the draft as text): the draft\'s markup must reach no part of the page as markup');
check((mkHtml.match(/<script\b/gi)||[]).length===(html.match(/<script\b/gi)||[]).length,'board (the draft as text): a draft holding a script tag must add no script element to the page, got '+(mkHtml.match(/<script\b/gi)||[]).length+' against '+(html.match(/<script\b/gi)||[]).length);
// THE PAGE'S OWN POLICY, AND ONE VALUE ESCAPED (issue 261). The count of a cut read comes from the
// log and reached the final reads' cell with no escape; it is escaped now, like every other value
// from the run. And the page carries a Content-Security-Policy that allows what it uses (its own
// script and style, fonts and images as data) and closes every other kind of fetch but media,
// which plays the run's own audio files; the address handed to an audio element is a plain file
// name in the round's folder, so a voices.json naming a path or an address plays nothing.
var cspHead=(/<head>([\s\S]*?)<title>/.exec(html)||[])[1]||'', cspMeta=(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/.exec(cspHead)||[])[1]||'';
var cspWant="script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; connect-src 'none'; object-src 'none'; frame-src 'none'; child-src 'none'; worker-src 'none'; manifest-src 'none'; form-action 'none'; base-uri 'none'";
check(cspMeta.replace(/&#39;/g,"'")===cspWant&&cspHead.indexOf('<meta charset="utf-8"><meta http-equiv="Content-Security-Policy"')===0,'board (the policy): the head opens with the charset and then the page\'s policy, word for word, got '+JSON.stringify(cspHead.slice(0,400)));
check(!/default-src|media-src|https?:|\*/.test(cspMeta),'board (the policy): no default-src and no media-src (the audio files beside the page must play in every browser), no address and no wildcard: '+cspMeta);
check(!/\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|<img\b|<iframe\b|<object\b|<embed\b|<form\b|<base\b|new Worker|importScripts/.test(html),'board (the policy): the page uses none of what the policy closes');
var mkRun=mk, hostile='<img src=x onerror=alert(61)>';
// A card whose latest turn changed its number: the badge shows the earlier one, and no line judges the change.
node('packet.js',['--run',mkRun,'--round','02-battle','--seat','seat-1','--rerate']);
write(path.join(mkRun,'rounds','02-battle','seat-1.answer.md'),sect('RATING: 8/10\nOn a second look the ask lands.\n'));
node('check-answer.js',[path.join(mkRun,'rounds','02-battle','seat-1.answer.md'),'--run',mkRun]);
node('render-board.js',['--run',mkRun]);
var fcHtml=fs.readFileSync(path.join(mkRun,'board.html'),'utf8'), fc=(/<figure class="frame[^>]*data-seat="seat-1">[\s\S]*?<\/figure>/.exec(fcHtml)||[])[0]||'';
check(/<span class="badge">Rating 8\/10<span class="mark">was 6<\/span><\/span>/.test(fc)&&!/flip-why|INVALID/.test(fcHtml),'board (a changed number on the card): the badge shows both numbers and nothing judges them; got '+JSON.stringify(fc.slice(0,300)));
check(/<td class="num changed">8\/10<br><span class="mark" title="was 6\/10 in round 01-sparring, now 8\/10">was 6<\/span><\/td>/.test(fcHtml),'board (a changed number on the card): the scoreboard cell shows the earlier number');
node('packet.js',['--run',mkRun,'--round','03-final','--seat','seat-1','--final','sn']); node('packet.js',['--run',mkRun,'--round','03-final','--seat','seat-1','--final','redflag']);
write(path.join(mkRun,'rounds','03-final','seat-1.sn.answer.md'),'S/N RATIO: 70%\nMostly signal.\n'); write(path.join(mkRun,'rounds','03-final','seat-1.redflag.answer.md'),'NO RED FLAGS\nNone.\n');
fs.appendFileSync(path.join(mkRun,'log.jsonl'),JSON.stringify({ts:new Date().toISOString(),event:'answer.checked',round:'03-final',seat:'seat-1',contract:'sn',ok:true,truncated:{at:hostile,by:'checker'}})+'\n');
check(node('render-board.js',['--run',mkRun]).status===0,'board (one value escaped): render-board.js should exit 0 on a log whose cut count is no number');
var cutHtml=fs.readFileSync(path.join(mkRun,'board.html'),'utf8');
check(cutHtml.indexOf('truncated at &lt;img src=x onerror=alert(61)&gt; words')>=0&&!/<img\b/i.test(cutHtml)&&cutHtml.indexOf('onerror=alert(61)>')<0,'board (one value escaped): the count of a cut read must reach the final reads\' cell as text, never as markup');
// The audio address: a plain file name in the round's folder, or nothing.
var vRound=path.join(mkRun,'rounds','02-battle');
write(path.join(vRound,'seat-1.m4a'),'x'); write(path.join(mkRun,'outside.m4a'),'x');
write(path.join(vRound,'voices.json'),JSON.stringify({files:{'seat-1':'seat-1.m4a'},assigned:{'seat-1':'Ava (Premium)'},renders:{'seat-1':{'Ava (Premium)':{file:'seat-1.m4a',seconds:3},'Nathan (Enhanced)':{file:'../../outside.m4a',seconds:3}}}}));
node('render-board.js',['--run',mkRun]);
var vHtml=fs.readFileSync(path.join(mkRun,'board.html'),'utf8');
check(/data-audio="rounds\/02-battle\/seat-1\.m4a"/.test(vHtml)&&vHtml.indexOf('outside.m4a')<0,'board (the audio address): a render named by a path out of the round\'s folder must not reach the page, and the plain name must');
write(path.join(vRound,'voices.json'),JSON.stringify({files:{'seat-1':'../../outside.m4a'},assigned:{'seat-1':'Ava (Premium)'}}));
node('render-board.js',['--run',mkRun]);
check(fs.readFileSync(path.join(mkRun,'board.html'),'utf8').indexOf('data-audio=')<0,'board (the audio address): a seat\'s own file named by a path out of the round\'s folder gives the frame no audio at all');
// Final reads bound to their draft (the record-integrity plan, item 3): a final round read draft.md, then a
// revision arrived; the record, the board and the state name draft.md and mark it an earlier draft, and nothing
// says the reads are of the newest draft.
var fd=node('new-run.js',['--readers','1','--draft','draft.md','--name','final-draft','--model','Test Model']).stdout.trim();
node('packet.js',['--rate','--run',fd,'--round','01-sparring','--seat','seat-1']); write(path.join(fd,'rounds','01-sparring','seat-1.answer.md'),'RATING: 8/10\nThe ask lands.\n');
node('packet.js',['--run',fd,'--round','02-final','--seat','seat-1','--final','sn']); node('packet.js',['--run',fd,'--round','02-final','--seat','seat-1','--final','redflag']);
write(path.join(fd,'rounds','02-final','seat-1.sn.answer.md'),'S/N RATIO: 70%\nSignal: the number.\n');
write(path.join(fd,'rounds','02-final','seat-1.redflag.answer.md'),'NO RED FLAGS\nNone.\n');
['sn','redflag'].forEach(function(k){ node('check-answer.js',[path.join(fd,'rounds','02-final','seat-1.'+k+'.answer.md'),'--run',fd]); });
fs.writeFileSync(path.join(proj,'fd-rev.md'),'Dear board, a revision.\n');
node('add-draft.js',['--run',fd,'--file','fd-rev.md']);
node('render-board.js',['--run',fd]);
var fdHtml=fs.readFileSync(path.join(fd,'board.html'),'utf8');
check(fdHtml.indexOf('reads of the newest draft')<0&&fdHtml.indexOf('<p class="note">02-final read draft.md, an earlier draft; the newest is draft-2.md.</p>')>=0,'final draft: the board names the draft the final round read and marks it earlier');
check(/<p class="final">02-final: S\/N 70% · no red flags · an earlier draft \(draft\.md\)<\/p>/.test(fdHtml),'final draft: the card\'s final line marks the earlier draft');
// A long run of backticks in a checked answer does not hold the render (the cross-read of a2a59d2: the card's
// Read aloud text went through a pattern that reread the run once for every character of it and every length
// under it, so 4,000 backticks held render-board.js 6.3 s and 8,000 about 49 s). The real scripts, each render
// under a limit of its own so a stall fails here and never holds the suite.
// A run with no partner opens no span and every backtick is dropped; a run with a later single backtick opens a
// span on its last backtick, as the pattern read it, and the span's own backticks stay in its words.
[['8,000 backticks',8000,''],['200,000 backticks',200000,''],['200,000 backticks before a code span',200000,'`']].forEach(function(c){
  var bt=node('new-run.js',['--readers','1','--draft','draft.md','--name','ticks-'+c[1]+(c[2]?'-span':''),'--model','Test Model']).stdout.trim();
  node('packet.js',['--rate','--run',bt,'--round','01-sparring','--seat','seat-1']);
  var bf=path.join(bt,'rounds','01-sparring','seat-1.answer.md');
  write(bf,'RATING: 4/10\nThe board will ask for numbers and find none. '+'`'.repeat(c[1])+'\n\nUse '+c[2]+'the sheet'+c[2]+' first.\n');
  var ck=node('check-answer.js',[bf,'--run',bt]);
  check(ck.status===0,'board, '+c[0]+', the ground: the answer checks OK, got '+ck.status+' '+String(ck.stdout).slice(0,200));
  var t0=Date.now(), rb=cp.spawnSync(process.execPath,[path.join(scripts,'render-board.js'),'--run',bt],{cwd:proj,encoding:'utf8',timeout:30000}), ms=Date.now()-t0;
  check(rb.status===0&&ms<10000,'board, '+c[0]+': render-board.js must render at once, got status '+rb.status+(rb.error?' '+rb.error.code:'')+' in '+ms+' ms');
  var page=rb.status===0?fs.readFileSync(path.join(bt,'board.html'),'utf8'):'';
  var spoken=(/<div class="seat-text" hidden>([\s\S]*?)<\/div>/.exec(page)||[])[1]||'';
  check(spoken.indexOf('The board will ask for numbers and find none.')>=0&&spoken.indexOf('the sheet first.')>=0&&(spoken.indexOf('`')<0)===!c[2],'board, '+c[0]+': the card\'s Read aloud text holds the words'+(c[2]?'':' with no backtick')+', got '+JSON.stringify(spoken.slice(0,160)));
});
fs.rmSync(proj,{recursive:true,force:true});
failures.forEach(function(f){console.log('FAIL '+f);});
console.log((failures.length?'board_check: '+failures.length+' failure(s), ':'board_check: all passed, ')+passes+' checks');
process.exit(failures.length?1:0);
