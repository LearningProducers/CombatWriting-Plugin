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
//     carries copy (the clipboard) and download (a .txt named for the run), the canon text in the page, the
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
// Why a seat is missing: seat-2's miss in 04-battle carries the add-on's crew.failed line, its reason
// holding markup characters; the board shows it escaped, on the seat's card and in the round history.
fs.appendFileSync(path.join(run,'log.jsonl'),JSON.stringify({ts:new Date().toISOString(),event:'crew.failed',round:'04-battle',seat:'seat-2',read:'rating',reason:'HTTP 500: the provider said <b>no</b> & "later"'})+'\n');

// The page as 04-battle leaves it: the cards of an ordinary round. Then a revision and a final round, whose reads take the cards.
node('render-board.js',['--run',run]);
var cards=fs.readFileSync(path.join(run,'board.html'),'utf8');

node('add-draft.js',['--run',run,'--file','draft.md']);
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--run',run,'--round','05-final','--seat',s,'--final','sn']); node('packet.js',['--run',run,'--round','05-final','--seat',s,'--final','redflag']); });
var r4=path.join(run,'rounds','05-final');
write(path.join(r4,'seat-1.sn.answer.md'),'S/N RATIO: 70%\nSignal.\n');
write(path.join(r4,'seat-1.redflag.answer.md'),'RED FLAGS FOUND: 1\nOne.\n');
write(path.join(r4,'seat-2.sn.answer.md'),'S/N RATIO: 55%\nHalf.\n');
write(path.join(r4,'seat-2.redflag.answer.md'),'NO RED FLAGS\nNone.\n');
['seat-1.sn','seat-1.redflag','seat-2.sn','seat-2.redflag'].forEach(function(f){ node('check-answer.js',[path.join(r4,f+'.answer.md'),'--run',run]); });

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
var f1=/<figure class="frame critique co-anthropic" data-seat="seat-1">([\s\S]*?)<\/figure>/.exec(cards);
check(!!f1&&/^<span class="suit">Anthropic<\/span><span class="badge critique">/.test(f1[1]),'board: the card opens with the company as the suit, then the badge; got '+(f1?f1[1].slice(0,120):''));
check(!!f1&&/<span class="badge critique">Critique<\/span>/.test(f1[1]),'board: seat-1\'s frame should carry the critique badge');
check(!!f1&&/<blockquote>The close is the problem, as seat-2 said\.<\/blockquote>/.test(f1[1]),'board: seat-1\'s frame should quote its verdict sentence');
check(!!f1&&/<figcaption>— Test Model \(Anthropic\), seat-1 <span class="seat">· round 04-battle<\/span><\/figcaption>/.test(f1[1]),'board: seat-1\'s citation is wrong');
check(!!f1&&/<div class="full"><div class="read"><p>Answer<\/p><p>The close is the problem, as seat-2 said\.<\/p><p>To the crew<\/p><p>Nothing more to the crew\.<\/p><\/div><button type="button" class="fold" aria-expanded="false">\+ The full critique \(17 words\)<\/button><\/div>/.test(f1[1]),'board: seat-1\'s full read should be on the card with the fold button under it');
var f2=/<figure class="frame missing co-anthropic" data-seat="seat-2">([\s\S]*?)<\/figure>/.exec(cards);
check(!!f2&&/<span class="badge missing">Missing<\/span>/.test(f2[1])&&/<blockquote>No answer this round\. Nothing stands in for it\.<\/blockquote>/.test(f2[1])&&f2[1].indexOf('class="full"')<0&&f2[1].indexOf('class="ix')<0,'board: seat-2\'s frame should say missing with no read and no index');
// The reason line: on the card under the citation, in the scoreboard cell's title and under the round's line, escaped.
var WHY='Why: HTTP 500: the provider said &lt;b&gt;no&lt;/b&gt; &amp; &quot;later&quot;.';
check(!!f2&&f2[1].indexOf('</figcaption><p class="final why">'+WHY+'</p>')>=0,'board: seat-2\'s card should carry why it is missing, escaped, got '+(f2?f2[1]:'no frame'));
check(html.indexOf('<td class="num"><span class="missing" title="'+WHY+'">missing</span></td>')>=0,'board: the missing cell should carry the reason as its title');
check(html.indexOf('<li class="why"><b>Round 04-battle</b> · seat-2 missing. '+WHY+'</li>')>=0,'board: the round history should carry the missing seat\'s reason under its round');
check(html.indexOf('<b>no</b>')<0,'board: a reason\'s markup must never reach the page unescaped');
check((html.match(/class="why"/g)||[]).length===1&&(cards.match(/class="final why"/g)||[]).length===1,'board: a missing seat with no logged reason carries no reason line');
var f3=/<figure class="frame failed co-anthropic" data-seat="seat-3">([\s\S]*?)<\/figure>/.exec(cards);
check(!!f3&&/<span class="badge failed">Failed read<\/span>/.test(f3[1])&&/<blockquote>Failed read: no Answer section: open with a line holding only &quot;Answer&quot;, then your reply to the task\.<\/blockquote>/.test(f3[1]),'board: seat-3\'s frame should say failed read with the reason');
check(!!f3&&/<div class="full"><div class="read failed">[^]*?<\/div><button type="button" class="fold" aria-expanded="false">\+ The failed read \(4 words\)<\/button><\/div>/.test(f3[1]),'board: seat-3\'s failed read is on the card, the fold button under it');
// The fold (Part 117): the toggle opens the card over the whole hand with the read at reading width.
check(/\.hand\{position:relative;/.test(html)&&/\.frame\.open\{position:absolute;top:0;left:0;right:0;bottom:0;height:auto;min-height:0;overflow:auto;z-index:2\}/.test(html)&&/\.frame\.open \.read\{overflow:visible;max-width:76ch/.test(html)&&/querySelectorAll\("\.frame \.fold"\)/.test(html)&&/classList\.toggle\("open",open\)/.test(html)&&/setAttribute\("aria-expanded",open\?"true":"false"\)/.test(html),'board: the fold button must open the card over the hand (the class, the CSS and the toggle)');
// The final round takes the cards (card 625, the simulated walk of an earlier commit: the cards still showed the round before, the
// reasons lay in closed folds under a tab). Each card: the final round's numbers, the seat's own first sentence, of the
// red-flag read when it found one, both reads in full, and no number of an earlier round.
var g1=/<figure class="frame critique co-anthropic" data-seat="seat-1">([\s\S]*?)<\/figure>/.exec(html);
check(!!g1&&/<span class="badge critique">S\/N 70% · 1 red flag<\/span><blockquote>One\.<\/blockquote><figcaption>— Test Model \(Anthropic\), seat-1 <span class="seat">· round 05-final<\/span><\/figcaption>/.test(g1[1]),'board (final): the card shows the final numbers and quotes the red-flag read that found one, got '+(g1?g1[1].slice(0,400):'no card'));
check(!!g1&&/<div class="read"><p><strong>Red flags \(factual errors and contradictions\)<\/strong><\/p><p>RED FLAGS FOUND: 1<br>One\.<\/p><p><strong>S\/N \(how much of the draft does work\)<\/strong><\/p><p>S\/N RATIO: 70%<br>Signal\.<\/p><\/div><button type="button" class="fold" aria-expanded="false">\+ The full final reads \(\d+ words\)<\/button>/.test(g1[1])&&g1[1].indexOf('Scoreboard tab')<0&&g1[1].indexOf('class="ix')<0,'board (final): both reads stand on the card in full, with no pointer elsewhere and no corner rating');
var g2=/<figure class="frame critique co-anthropic" data-seat="seat-2">([\s\S]*?)<\/figure>/.exec(html);
check(!!g2&&/<span class="badge critique">S\/N 55% · no red flags<\/span><blockquote>Half\.<\/blockquote>/.test(g2[1]),'board (final): with no red flag the S/N read is quoted, got '+(g2?g2[1].slice(0,300):'no card'));
var g3=/<figure class="frame missing co-anthropic" data-seat="seat-3">([\s\S]*?)<\/figure>/.exec(html);
check(!!g3&&/<span class="badge missing">S\/N missing · red flags missing<\/span><blockquote>No answer this round\. Nothing stands in for it\.<\/blockquote>/.test(g3[1])&&g3[1].indexOf('class="full"')<0,'board (final): a seat with neither read is missing, nothing in its place');
// The round before stands where the older rounds stand, in full; the final reads are on the page once, on the cards.
check(/<h2>Before the final reads<\/h2><details class="fold"><summary>Test Model \(Anthropic\), seat-1 · 04-battle · critique \(17 words\)<\/summary><div class="read"><p>Answer<\/p><p>The close is the problem, as seat-2 said\.<\/p>/.test(html.replace(/>\n</g,'><')),'board (final): the read the cards showed before stands under the Scoreboard tab');
check((html.match(/S\/N RATIO: 70%/g)||[]).length===1&&!/<summary>[^<]*05-final/.test(html),'board (final): a final read on the cards is not folded a second time under the Scoreboard tab');
check(cards.indexOf('Before the final reads')<0,'board: no such heading before a final round');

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
check(/<footer class="bar"><span class="kicker">Every round<\/span><span class="scores"><span class="score co-anthropic">seat-1 8\/10 \(an earlier draft\)<\/span><span class="score co-anthropic">seat-2 4\/10 \(an earlier draft\)<\/span><span class="score co-anthropic">seat-3 —<\/span><\/span>\s*<span class="kicker">Next<\/span><span class="cmd">\/cw:battle draft: your changed draft<\/span><span class="cmd">\/cw:champion shipped &lt;link, or email to whom&gt;<\/span><span class="cmd">\/cw:battle fq: a question for every seat<\/span><span class="cmd">\/cw:sparring debate<\/span><\/footer>/.test(html),'board: the bar should carry every seat\'s latest number, marked when it is of an older draft, and the next commands; got '+(/<footer class="bar">[^]*?<\/footer>/.exec(html)||[''])[0].slice(0,300));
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
// Final reads as the first round are a round with cards: the frame keeps its row for the hand, so the draft and its Download
// stay in reach. The three-row frame is for a run with no round alone.
check(/<main class="board">/.test(foHtml)&&/<section class="hand"/.test(foHtml)&&/<figure class="frame/.test(foHtml),'board (final reads first): the frame keeps the hand\'s row, got '+(/<main class="[^"]*">/.exec(foHtml)||[''])[0]);
(function(){
  write(path.join(proj,'finalsent.md'),'email to the librarian\n'); node('champion.js',['--run',fo,'--kind','shipped','--file','finalsent.md']); node('render-board.js',['--run',fo]);
  var h=fs.readFileSync(path.join(fo,'board.html'),'utf8');
  check(/<main class="board">/.test(h)&&/id="canon-download"/.test(h),'board (final reads first, shipped): the frame keeps the hand\'s row beside the Download button');
})();
// The foot follows the run (card 625): the text Next line's three commands in its order (lib.nextMoment, lib.NEXT_ORDER),
// then debate, so `final` goes once both final reads stand on the newest draft as it is. Under a final round the page says what the reads were (lib.finalNote), and only there.
(function(){
  function foot(r){ node('render-board.js',['--run',r]); return ((/<footer class="bar">[^]*?<\/footer>/.exec(fs.readFileSync(path.join(r,'board.html'),'utf8'))||[''])[0].match(/<span class="cmd">[^<]*/g)||[]).map(function(x){ return x.slice(18); }).join(' ; '); }
  function note(r){ return (/<p class="round note">([^<]*)<\/p>/.exec(fs.readFileSync(path.join(r,'board.html'),'utf8'))||[])[1]||null; }
  function fin(r,rd,c,text){ node('packet.js',['--run',r,'--round',rd,'--seat','seat-1','--final',c]); if(text){ var a=path.join(r,'rounds',rd,'seat-1.'+c+'.answer.md'); write(a,text); node('check-answer.js',[a,'--run',r]); } }
  var r=node('new-run.js',['--readers','1','--draft','draft.md','--name','foot','--model','Test Model']).stdout.trim(), seen=[foot(r)];
  fin(r,'01-final','sn','S/N RATIO: 70%\nSignal.\n'); seen.push(foot(r));
  fin(r,'01-final','redflag'); seen.push(foot(r));
  fin(r,'01-final','redflag','No first line of the read.\n'); seen.push(foot(r)); // a read that failed its check does not stand
  fin(r,'01-final','redflag','NO RED FLAGS\nNone.\n'); seen.push(foot(r)); var said=note(r);
  var d1=path.join(r,'draft.md'), was=fs.readFileSync(d1); fs.appendFileSync(d1,'A line typed into the file.\n'); seen.push(foot(r)); fs.writeFileSync(d1,was); // the reads read another text
  write(path.join(proj,'changed.md'),'A changed draft, with the ask first.\n'); node('add-draft.js',['--run',r,'--file','changed.md']); seen.push(foot(r));
  write(path.join(proj,'sent.md'),'email to the board\n'); node('champion.js',['--run',r,'--kind','shipped','--file','sent.md']); seen.push(foot(r));
  write(path.join(proj,'changed3.md'),'A third draft after the send.\n'); node('add-draft.js',['--run',r,'--file','changed3.md']); seen.push(foot(r));
  // One rule for the page and the text Next line: its three, in its order, then debate; and the first of each is one step.
  var Q='/cw:battle fq: a question for every seat', F='/cw:battle final', D='/cw:battle draft: your changed draft', SH='/cw:champion shipped &lt;link, or email to whom&gt;', RD='/cw:sparring rate', W='/cw:champion result: what came back';
  [[RD,Q,F],[D,Q,F],[D,Q,F],[D,Q,F],[D,SH,Q],[D,Q,F],[RD,Q,F],[W,D,Q],[RD,Q,F]].forEach(function(w,i){ w=w.concat(['/cw:sparring debate']).join(' ; '); check(seen[i]===w,'board: the foot follows the run, step '+(i+1)+': expected "'+w+'", got "'+seen[i]+'"'); });
  var line=node('render-record.js',['--run',r,'--next']).stdout, first=seen[seen.length-1].split(' ; ')[0];
  check(line.indexOf(first)>0&&line.indexOf(first)===line.indexOf('/cw:'),'board: the foot and the Next line open with one step, got "'+first+'" and '+line.slice(0,200));
  check(said==='Red flags are factual errors and contradictions only. The final reads did not see your brief.','board: under a final round the page says what a red flag is and that the brief was not read, got '+said);
  write(path.join(proj,'foot-q.md'),'What is the ask?\n'); node('packet.js',['--run',r,'--round','02-battle','--seat','seat-1','--fq','foot-q.md']); foot(r);
  check(fs.existsSync(path.join(r,'rounds','02-battle','seat-1.packet.md'))&&note(r)===null,'board: after a round that is not final the page carries no final note, got '+note(r));
})();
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
// The canon controls (ruled 2026-10-19; the read-aloud one gone with the board's speech): only when the run
// holds a canon, two client-side controls on the draft panel, copy (the clipboard) and download (a .txt
// named for the run), the canon text in the page, the Shipped
// strip in the strip above the brief line, the heading naming the canon and the draft it froze, the Champion
// lines under the Run details tab; the page still has one href and makes no outside request. The fresh run above has no
// canon and none of it.
['canon-speak','canon-pause','canon-stop','canon-copy','canon-download','canon-text','round shipped','Champion: shipped'].forEach(function(id){ check(html.indexOf(id)<0&&freshHtml.indexOf(id)<0,'board (no canon): "'+id+'" must not be on the page'); });
fs.mkdirSync(path.join(proj,'combat-writing','inbox'),{recursive:true});
write(path.join(proj,'combat-writing','inbox','ship.shipped.md'),'https://www.example.invalid/posts/abc123 LinkedIn post\n');
write(path.join(proj,'combat-writing','inbox','ship.page.md'),'Dear board, buy the company.\n');
var sh=node('champion.js',['--run',run,'--kind','shipped','--file','combat-writing/inbox/ship.shipped.md','--page','combat-writing/inbox/ship.page.md','--at','2026-10-19T14:02:00Z']);
// The shipped line the champion fixture must print, cut in two: its lead (time, host, channel, canon) and what the
// pasted page held.
var SHIP_LEAD='Shipped 2026-10-19 14:02 UTC · example.invalid (LinkedIn post) · canon.md froze draft-2.md';
var SHIP_MATCH='the link not opened; the page you pasted: 1 of 1';
var SHIP_SEEN=' (visibility not checked)';
var SHIP_PAGE=SHIP_MATCH+" canon sentence in the page's source"+SHIP_SEEN;
function reEsc(s){ return s.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&'); }
check(sh.status===0&&sh.stdout.trim()===SHIP_LEAD+' · '+SHIP_PAGE,'champion shipped: exit '+sh.status+' '+sh.stdout+sh.stderr);
node('render-board.js',['--run',run]);
var shipHtml=fs.readFileSync(path.join(run,'board.html'),'utf8');
check(new RegExp('<p class="round shipped"><b>Shipped</b> · '+reEsc(SHIP_LEAD.replace(/^Shipped /,'')+' · '+SHIP_PAGE)+' · www\\.example\\.invalid/posts/abc123 · 0 results · 0 insights</p>').test(shipHtml),'board (canon): the Shipped strip is missing or wrong; got '+(/<p class="round shipped">[^]*?<\/p>/.exec(shipHtml)||[''])[0]);
check(shipHtml.indexOf('<p class="round shipped">')<shipHtml.indexOf('<div class="context">')&&shipHtml.indexOf('<p class="round shipped">')<shipHtml.indexOf('<h2>The draft'),'board (canon): the Shipped strip sits in the strip, above the brief line and the draft');
check(/<h2>The draft · draft-2\.md, a revision · shipped as canon\.md, which froze draft-2\.md<\/h2>/.test(shipHtml),'board (canon): the heading must name the canon and the draft it froze; got '+(/<h2>The draft[^<]*<\/h2>/.exec(shipHtml)||[''])[0]);
check(/<div class="canon-controls"[^>]*><span class="meta">Canon: canon\.md froze draft-2\.md<\/span> <button type="button" id="canon-copy"[^>]*>Copy<\/button> <button type="button" id="canon-download"[^>]*>Download \.txt<\/button>/.test(shipHtml),'board (canon): the two controls (copy, download) are missing or out of order');
check(/<div id="canon-text" hidden>Dear board, buy the company\.\n<\/div>/.test(shipHtml),'board (canon): the canon text must be in the page, escaped, exactly');
check(!/speechSynthesis|canon-speak|canon-pause|canon-stop/.test(shipHtml),'board (canon): the canon carries no read-aloud control and the page no speech synthesis');
check(/navigator\.clipboard/.test(shipHtml)&&/execCommand\("copy"\)/.test(shipHtml),'board (canon): copy must use the clipboard API with a fallback');
check(/a\.download="\d{4}-\d\d-\d\d-\d{4}-board-canon\.txt"/.test(shipHtml)&&/data:text\/plain;charset=utf-8,/.test(shipHtml),'board (canon): download must name the file for the run and build it from the text in the page');
check(/<h2>Champion: shipped, results, insights<\/h2>/.test(shipHtml)&&new RegExp('<strong>Shipped:</strong> '+reEsc(SHIP_LEAD.replace(/^Shipped /,'')+' · '+SHIP_PAGE)+' · www\\.example\\.invalid/posts/abc123</p>').test(shipHtml),'board (canon): the Champion heading must carry the Shipped line');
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

// The board plays no sound (the outside rating of 23bf809): no read-aloud control on a card or on the canon, no
// voice menu, no spoken copy of an answer, no speech synthesis and no audio in the page; the computer's own
// read-aloud reads it (the listing README says how).
[html,mdHtml,freshHtml].forEach(function(h,i){
  check(!/seat-speak|seat-pause|seat-stop|seat-voice|seat-text|read-controls|speechSynthesis|SpeechSynthesisUtterance|<audio|new Audio/.test(h),'board (no sound): page '+i+' carries a read-aloud control, a voice menu, a spoken copy or speech code');
});


// The board plays no sound (the outside rating of 23bf809): a voices.json and a recording left in a round
// folder by an earlier version are passed over, and no frame carries a file.
var roundsDir=path.join(run,'rounds'), rnd=fs.readdirSync(roundsDir).sort().filter(function(r){return fs.existsSync(path.join(roundsDir,r,'seat-1.answer.md'));}).pop();
fs.writeFileSync(path.join(roundsDir,rnd,'voices.json'),JSON.stringify({engine:'macOS say',assigned:{'seat-1':'Ava (Premium)'},files:{'seat-1':'seat-1.m4a'}}));
fs.writeFileSync(path.join(roundsDir,rnd,'seat-1.m4a'),'not audio, a stand-in');
node('render-board.js',['--run',run]);
var h1=fs.readFileSync(path.join(run,'board.html'),'utf8');
check(!/data-audio=|data-voice=|data-renders=|<audio|\.m4a/.test(h1),'board (no sound): a recording an earlier version left must not reach the page');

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
// script and style, fonts and images as data) and closes every other kind of fetch, media
// included: the board plays no sound.
var cspHead=(/<head>([\s\S]*?)<title>/.exec(html)||[])[1]||'', cspMeta=(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/.exec(cspHead)||[])[1]||'';
var cspWant="script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; connect-src 'none'; object-src 'none'; frame-src 'none'; child-src 'none'; worker-src 'none'; manifest-src 'none'; media-src 'none'; form-action 'none'; base-uri 'none'";
check(cspMeta.replace(/&#39;/g,"'")===cspWant&&cspHead.indexOf('<meta charset="utf-8"><meta http-equiv="Content-Security-Policy"')===0,'board (the policy): the head opens with the charset and then the page\'s policy, word for word, got '+JSON.stringify(cspHead.slice(0,400)));
check(!/default-src|https?:|\*/.test(cspMeta)&&/media-src 'none'/.test(cspMeta.replace(/&#39;/g,"'")),'board (the policy): no default-src, media closed, no address and no wildcard: '+cspMeta);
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
// No audio address at all: a voices.json an earlier version left, naming a file or a path out of the round, reaches nothing.
var vRound=path.join(mkRun,'rounds','02-battle');
write(path.join(vRound,'seat-1.m4a'),'x'); write(path.join(mkRun,'outside.m4a'),'x');
write(path.join(vRound,'voices.json'),JSON.stringify({files:{'seat-1':'../../outside.m4a'},assigned:{'seat-1':'Ava (Premium)'}}));
node('render-board.js',['--run',mkRun]);
var vHtml=fs.readFileSync(path.join(mkRun,'board.html'),'utf8');
check(vHtml.indexOf('data-audio=')<0&&vHtml.indexOf('.m4a')<0,'board (no audio address): a voices.json left in a round must give the page no audio');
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
check(/<span class="badge critique">S\/N 70% · no red flags · an earlier draft \(draft\.md\)<\/span>/.test(fdHtml),'final draft: the final card marks the earlier draft');
// One read failed, the other sound: the sound one is quoted, the failed one is named with its reason in the full reads.
// Neither sound: a failed read. One missing with a reason logged: the card says why.
(function(){
  function card(name,sn,rf,line){
    var r=node('new-run.js',['--readers','1','--draft','draft.md','--name',name,'--model','Test Model']).stdout.trim();
    [['sn',sn],['redflag',rf]].forEach(function(x){ node('packet.js',['--run',r,'--round','01-final','--seat','seat-1','--final',x[0]]); if(x[1]){ var a=path.join(r,'rounds','01-final','seat-1.'+x[0]+'.answer.md'); write(a,x[1]); node('check-answer.js',[a,'--run',r]); } });
    if(line)fs.appendFileSync(path.join(r,'log.jsonl'),JSON.stringify(line)+'\n');
    node('render-board.js',['--run',r]); return (/<figure class="frame[^]*?<\/figure>/.exec(fs.readFileSync(path.join(r,'board.html'),'utf8'))||[''])[0];
  }
  var one=card('fin-one','S/N RATIO: 70%\nThe ask leads.\n','No first line of the read.\n');
  check(/class="frame critique /.test(one)&&/S\/N 70% · red-flag read failed</.test(one)&&/<blockquote>The ask leads\.</.test(one)&&/a failed read: first line/.test(one)&&one.indexOf('No first line of the read.')>0,'final card, one failed read: got '+one.slice(0,700));
  var none=card('fin-none','No number.\n','No number either.\n');
  check(/class="frame failed /.test(none)&&/<blockquote>Failed read: first line/.test(none),'final card, no sound read: got '+none.slice(0,500));
  var gone=card('fin-gone','S/N RATIO: 70%\nThe ask leads.\n',null,{ts:new Date().toISOString(),event:'crew.failed',round:'01-final',seat:'seat-1',read:'redflag',reason:'HTTP 500 <b>'});
  check(/red flags missing</.test(gone)&&/<p class="final why">[^<]*missing\. Why: HTTP 500 &lt;b&gt;/.test(gone)&&gone.indexOf('<b>')<0,'final card, one missing read says why, escaped: got '+gone.slice(0,900));
})();
// The next round takes the cards back: the final numbers stay as one line on the card, and the reads are folded under the
// Scoreboard tab, where that line points.
node('packet.js',['--run',fd,'--round','03-battle','--seat','seat-1','--rerate']); write(path.join(fd,'rounds','03-battle','seat-1.answer.md'),sect('RATING: 9/10\nThe revision asks first.\n'));
node('check-answer.js',[path.join(fd,'rounds','03-battle','seat-1.answer.md'),'--run',fd]); node('render-board.js',['--run',fd]);
var fdNext=fs.readFileSync(path.join(fd,'board.html'),'utf8');
check(/<blockquote>The revision asks first\.<\/blockquote>/.test(fdNext)&&/<p class="final">02-final: S\/N 70% · no red flags · an earlier draft \(draft\.md\) · the reasons: Scoreboard tab<\/p>/.test(fdNext)&&/<summary>[^<]*02-final · S\/N read \(\d+ words\)<\/summary>/.test(fdNext)&&fdNext.indexOf('Before the final reads')<0,'after a final round the next round has the cards, and the final reads stand under the Scoreboard tab');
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
  check(page.indexOf('The board will ask for numbers and find none.')>=0&&page.indexOf('the sheet')>=0,'board, '+c[0]+': the card\'s read holds the words');
});
// A RATING BELONGS TO THE DRAFT AS ITS ROUND READ IT. A stored draft changed in place keeps its file name, and its
// rating stood on the board with no mark: the newest draft was told from an older one by the name alone. The number is
// of an earlier draft when the newest draft is another file, or when the file its round read has changed since (the hash
// the round's packet logged against the file as it stands). Every place that prints a seat's latest number says so in the
// words that exist: the board's foot, its Latest column and the card's badge, and the record's Latest column.
(function(){
  var E1='Come to the reading club at West Library on Saturday at noon. Bring a friend.\n', E2='Come to the reading club at West Library on Saturday. Bring a friend.\n', n=0;
  function begin(){ var d='edit-'+(++n)+'.md'; write(path.join(proj,d),E1); var r=node('new-run.js',['--draft',d,'--no-brief','--name','edit-'+n,'--stage','sparring','--model','Test Alpha','--model-2','Test Beta']); check(r.status===0,'edit run '+n+': '+r.stderr); return r.stdout.trim().split('\n').pop(); }
  function round(runDir,name,flags,text){ ['seat-1','seat-2'].forEach(function(s){ var p=node('packet.js',['--run',runDir,'--round',name,'--seat',s,'--session-model','Test Alpha'].concat(flags)); check(p.status===0,'edit packet '+name+' '+s+': '+p.stderr); });
    ['seat-1','seat-2'].forEach(function(s){ var f=path.join(runDir,'rounds',name,s+'.answer.md'); write(f,text); var k=node('check-answer.js',[f,'--run',runDir]); if(k.status===1)k=node('check-answer.js',[f,'--run',runDir]); check(k.status===0,'edit check '+name+' '+s+': '+k.stdout.split('\n')[0]); }); }
  function rated(runDir,name,num,flag){ round(runDir,name,[flag||'--rate'],flag==='--rerate'?sect('RATING: '+num+'/10\nThe place is clear.\n'):'RATING: '+num+'/10\nThe time and the place are both there.\n'); }
  function asked(runDir,name){ write(path.join(proj,'edit-fq.md'),'What is missing for someone who wants to come?\n'); round(runDir,name,['--fq','edit-fq.md'],'The hour is missing.\n'); }
  function shown(runDir){ check(node('render-record.js',['--run',runDir]).status===0&&node('render-board.js',['--run',runDir]).status===0,'the edit run renders');
    var h=fs.readFileSync(path.join(runDir,'board.html'),'utf8'), rec=fs.readFileSync(path.join(runDir,'record.md'),'utf8');
    return {foot:(h.match(/<span class="score [^"]*">[^<]*<\/span>/g)||[]).map(function(x){ return x.replace(/<[^>]+>/g,''); }).join(' ; '),
      latest:(h.match(/<td class="num">[^<]*<\/td>/g)||[]).map(function(x){ return x.replace(/<[^>]+>/g,''); }).join(' ; '),
      badge:(h.match(/<span class="badge[^"]*">Rating [^<]*/g)||[]).map(function(x){ return x.replace(/<[^>]+>/g,''); }).join(' ; '),
      record:rec.split('\n').filter(function(l){ return /^\| .*seat-\d/.test(l); }).join(' ; ')}; }
  function all(v,re){ return re.test(v.foot)&&re.test(v.latest)&&re.test(v.record); }
  // 1. Rated, then the stored draft edited in place, then an unrated question: the number is of an earlier draft everywhere.
  var a=begin(); rated(a,'01-sparring',9); write(path.join(a,'draft.md'),E2); asked(a,'02-battle'); var va=shown(a);
  check(/seat-1 9\/10 \(an earlier draft\) ; seat-2 9\/10 \(an earlier draft\)/.test(va.foot)&&/9\/10 \(an earlier draft\) ; 9\/10 \(an earlier draft\)/.test(va.latest)&&(va.record.match(/9\/10 \(an earlier draft\)/g)||[]).length===2,'a draft edited in place: the foot, the Latest column and the record say the number is of an earlier draft; got '+JSON.stringify(va));
  // 1b. The same with no later round: the card's own badge says so too.
  var b=begin(); rated(b,'01-sparring',9); write(path.join(b,'draft.md'),E2); var vb=shown(b);
  check(/Rating 9\/10 \(an earlier draft\) ; Rating 9\/10 \(an earlier draft\)/.test(vb.badge)&&all(vb,/9\/10 \(an earlier draft\)/),'a draft edited in place, the rated round still on the cards: the badge says so; got '+JSON.stringify(vb));
  // 2. A revised draft through add-draft.js: marked, as before.
  var c=begin(); rated(c,'01-sparring',9); write(path.join(proj,'edit-rev.md'),E2); check(node('add-draft.js',['--run',c,'--file','edit-rev.md']).status===0,'a revised draft'); var vc=shown(c);
  check(all(vc,/9\/10 \(an earlier draft\)/),'a revised draft: marked, as before; got '+JSON.stringify(vc));
  // 3. Nothing changed, and 4. changed then put back byte for byte: no mark.
  var d=begin(); rated(d,'01-sparring',9); var vd=shown(d);
  check(/seat-1 9\/10 ; seat-2 9\/10/.test(vd.foot)&&!/earlier draft/.test(vd.foot+vd.latest+vd.badge+vd.record),'nothing changed: no mark; got '+JSON.stringify(vd));
  write(path.join(d,'draft.md'),E2); check(all(shown(d),/9\/10 \(an earlier draft\)/),'the same run, its draft changed: marked'); write(path.join(d,'draft.md'),E1); var vd2=shown(d);
  check(/seat-1 9\/10 ; seat-2 9\/10/.test(vd2.foot)&&!/earlier draft/.test(vd2.foot+vd2.latest+vd2.badge+vd2.record),'the draft put back byte for byte: no mark; got '+JSON.stringify(vd2));
  // 5. Edited in place, then rated again in a new round: the new number belongs to the draft as that round read it.
  var e=begin(); rated(e,'01-sparring',9); write(path.join(e,'draft.md'),E2); rated(e,'02-battle',8,'--rerate'); var ve=shown(e);
  check(/seat-1 8\/10 ; seat-2 8\/10/.test(ve.foot)&&!/earlier draft/.test(ve.foot+ve.latest),'edited, then rated again: the new number carries no mark; got '+JSON.stringify(ve));
  // 6. A second draft rated, then edited in place.
  var f=begin(); rated(f,'01-sparring',9); check(node('add-draft.js',['--run',f,'--file','edit-rev.md']).status===0,'a second draft'); rated(f,'02-battle',8,'--rerate');
  check(!/earlier draft/.test(shown(f).foot),'a second draft rated: no mark'); write(path.join(f,'draft-2.md'),E1); var vf=shown(f);
  check(/seat-1 8\/10 \(an earlier draft\) ; seat-2 8\/10 \(an earlier draft\)/.test(vf.foot),'the second draft edited in place after its rating: marked; got '+JSON.stringify(vf));
  // 7. A packet line with no hash (a run of an older version) says nothing: no mark, as before.
  var g=begin(); rated(g,'01-sparring',9); write(path.join(g,'draft.md'),E2);
  var gl=path.join(g,'log.jsonl'); write(gl,fs.readFileSync(gl,'utf8').trim().split('\n').map(function(l){ var o=JSON.parse(l); delete o.draft_sha256; return JSON.stringify(o); }).join('\n')+'\n'); var vg=shown(g);
  check(!/earlier draft/.test(vg.foot+vg.latest+vg.badge+vg.record),'a packet line with no hash says nothing: no mark; got '+JSON.stringify(vg));
  // 8. The rule reads bytes: one line end added is a change.
  var k=begin(); rated(k,'01-sparring',9); write(path.join(k,'draft.md'),E1+'\n'); check(all(shown(k),/9\/10 \(an earlier draft\)/),'one line end added to the draft is a change: marked');
})();
fs.rmSync(proj,{recursive:true,force:true});
failures.forEach(function(f){console.log('FAIL '+f);});
console.log((failures.length?'board_check: '+failures.length+' failure(s), ':'board_check: all passed, ')+passes+' checks');
process.exit(failures.length?1:0);
