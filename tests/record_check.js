// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// record_check.js: record.md is rendered from the run's files and log, opens with its
// title and the crew line, shows every seat's number on its own, and averages nothing.
//
// Runs the REAL new-run.js, packet.js, check-answer.js, add-draft.js and
// render-record.js from plugins/combat-writing/scripts as child processes in a temporary
// project (never a re-implementation).
//
// What it pins:
//   - record.md's first line is its title; no file in the run carries the credit line (ruled
//     2026-10-12); the crew line names every seat by model
//     and company and says "One company's models".
//   - The scoreboard has one row per seat and one column per round in round order
//     (01-sparring, 02-battle, 03-battle, 04-final), plus a Latest bar column.
//   - A battle round built without --rerate (ruled 2026-10-09) shows "critique" for a sound
//     answer, a critique too for one that wrote a RATING line anyway (no number read), and missing for none;
//     the round line says no rating was asked; the Latest bar keeps the latest rating.
//   - A changed number shows the earlier one beside it ("6/10 · was 8/10") and the same number
//     "held", nothing judged, whatever the answer's words say (a MOVED BY line, a quote, Stand);
//     a seat with no answer in a round reads "missing"; a failed read says so.
//   - The final round's cell carries each seat's S/N percentage and red-flag count.
//   - No averaged number anywhere: no "average", "mean", "overall", "consensus" or
//     "total" rating, and no fractional rating such as 6.5/10.
//   - Every answer appears in full, by round, under its seat's heading; the "What was
//     sent" table lists every packet.
//   - A revised draft is listed and the round that read it says so.
//   - The crew line is followed by the seat key, one line naming every seat by id and short
//     name (ruled 2026-10-09), and --short prints the crew line, the
//     scoreboard and, last, the seat key, never the answers.
//   - A round put to one seat only (a seat line alone): the other seats' cells read
//     "not asked", never "missing"; the answers section says so; the round line names who
//     was asked; the What was sent row shows mode seat.
//   - Rendering appends record.rendered to the log; render-record.js refuses a folder
//     with no seats.json (exit 2).
//
// Run from the repo root:   node tests/record_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var scripts=path.join(__dirname,'..','plugins','combat-writing','scripts');
var CREDIT='Combat Writing — Learning Producers Inc., Israel Hernandez, founder';
var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-record-'));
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
// No file the run holds carries the credit line (ruled 2026-10-12): it stands at the foot of the help card and of the help guide.
function creditFree(dir){ var hits=[]; (function walk(d){ fs.readdirSync(d).forEach(function(n){ var p=path.join(d,n); if(fs.statSync(p).isDirectory())walk(p); else if(fs.readFileSync(p,'utf8').indexOf(CREDIT)>=0)hits.push(path.relative(dir,p)); }); })(dir); return hits; }

fs.writeFileSync(path.join(proj,'draft.md'),'Dear board, buy the company.\n');
fs.writeFileSync(path.join(proj,'brief.md'),'CEO. Get a yes.\n');
var run=seatMore(node('new-run.js',['--readers','1','--draft','draft.md','--brief','brief.md','--name','record','--model','Test Model']).stdout.trim(),3,'Test Model');
var S2LINE='The board will ask for numbers and find none.';
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--rate','--run',run,'--round','01-sparring','--seat',s]); });
var r1=path.join(run,'rounds','01-sparring');
write(path.join(r1,'seat-1.answer.md'),'RATING: 8/10\nThe ask lands in the first line.\n');
write(path.join(r1,'seat-2.answer.md'),'RATING: 4/10\n'+S2LINE+'\n');
// seat-3 never answers round 1.
['seat-1','seat-2'].forEach(function(s){ node('check-answer.js',[path.join(r1,s+'.answer.md'),'--run',run]); });
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--run',run,'--round','02-battle','--seat',s,'--rerate']); });
var r2=path.join(run,'rounds','02-battle');
write(path.join(r2,'seat-1.answer.md'),sect('RATING: 6/10\nMOVED BY [2A]: "'+S2LINE+'"\nThat line of seat-2 moved me.\n'));
write(path.join(r2,'seat-2.answer.md'),sect('RATING: 4/10\nStand. Nothing new.\n'));
write(path.join(r2,'seat-3.answer.md'),sect('RATING: 9/10\nMOVED BY [2A]: "the numbers are all there"\nSo I moved up.\n'));
['seat-1','seat-2','seat-3'].forEach(function(s){ node('check-answer.js',[path.join(r2,s+'.answer.md'),'--run',run]); });
// 03-battle without --rerate: a critique round. seat-1 critiques; seat-2 writes a RATING line anyway (a failed read); seat-3 never answers.
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--run',run,'--round','03-battle','--seat',s]); });
var rc=path.join(run,'rounds','03-battle');
write(path.join(rc,'seat-1.answer.md'),sect('The close still reads like an apology. seat-2 wrote "Stand. Nothing new." and I agree.\n'));
write(path.join(rc,'seat-2.answer.md'),sect('RATING: 4/10\nStand again.\n'));
['seat-1','seat-2'].forEach(function(s){ node('check-answer.js',[path.join(rc,s+'.answer.md'),'--run',run]); });
fs.writeFileSync(path.join(proj,'rev.md'),'Dear board, buy the company: revenue up 40%.\n');
var added=node('add-draft.js',['--run',run,'--file','rev.md']).stdout.trim();
check(added==='draft-2.md','add-draft: expected draft-2.md, got '+added);
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--run',run,'--round','04-final','--seat',s,'--final','sn']); node('packet.js',['--run',run,'--round','04-final','--seat',s,'--final','redflag']); });
var r3=path.join(run,'rounds','04-final');
write(path.join(r3,'seat-1.sn.answer.md'),'S/N RATIO: 70%\nSignal: the number.\n');
write(path.join(r3,'seat-1.redflag.answer.md'),'RED FLAGS FOUND: 1\nUp 40% from what?\n');
write(path.join(r3,'seat-2.sn.answer.md'),'S/N RATIO: 55%\nHalf of it is posture.\n');
write(path.join(r3,'seat-2.redflag.answer.md'),'NO RED FLAGS\nNothing an informed reader would distrust.\n');
write(path.join(r3,'seat-3.sn.answer.md'),'S/N RATIO: 7/10\nWrong first line.\n');
// seat-3's red-flag read is missing.
['seat-1.sn','seat-1.redflag','seat-2.sn','seat-2.redflag','seat-3.sn'].forEach(function(f){ node('check-answer.js',[path.join(r3,f+'.answer.md'),'--run',run]); });

// Why a seat is missing: the add-on's crew.failed line for the seat, the round and the read, the last one
// standing, its reason on one line under the seat. seat-3's round-1 line is written twice (the later
// reason shows, a line break in it flattened); its round-3 miss has no line and keeps the bare mark; its
// red-flag miss carries a line with no `read`, placed by its packet's name, and a reason past the
// length shown, cut at a word with the pointer to the log.
var LONG_REASON='HTTP 429: '+new Array(60).join('limit reached ')+'the end';
function logLine(o){ fs.appendFileSync(path.join(run,'log.jsonl'),JSON.stringify(Object.assign({ts:new Date().toISOString()},o))+'\n'); }
logLine({event:'crew.failed',round:'01-sparring',seat:'seat-3',read:'rating',reason:'HTTP 500: an earlier try'});
logLine({event:'crew.failed',round:'01-sparring',seat:'seat-3',read:'rating',reason:'HTTP 500: the provider is down\nand said so twice'});
logLine({event:'crew.failed',round:'04-final',seat:'seat-3',file:'rounds/04-final/seat-3.redflag.packet.md',reason:LONG_REASON});

var rr=node('render-record.js',['--run',run]);
check(rr.status===0,'render: exit '+rr.status+' '+rr.stderr);
var rec=fs.readFileSync(path.join(run,'record.md'),'utf8');
var lines=rec.split('\n');
check(/^# Combat Writing record — /.test(lines[0]),'record: first line should be the title, got '+lines[0]);
check(rec.indexOf(CREDIT)<0,'record: carries the credit line');
var crew=lines.filter(function(l){return l.indexOf('**Crew:**')===0;})[0]||'';
check(/Test Model \(Anthropic\), seat-1/.test(crew)&&/seat-3/.test(crew)&&/One company's models/.test(crew)&&/agent configuration/.test(crew),'record: crew line wrong: '+crew);
check(/\*\*Drafts:\*\* draft\.md \(sha256 [0-9a-f]{12}…; 5 words · 1 paragraph · 1 line\), draft-2\.md \(sha256 [0-9a-f]{12}…; 8 words · 1 paragraph · 1 line\)\./.test(rec),'record: drafts line wrong; got '+((rec.match(/\*\*Drafts:\*\*[^\n]*/)||[''])[0]));
check(rec.indexOf('CEO. Get a yes.')>=0,'record: brief missing');
var keyIdx=rec.indexOf('**Seat key:** seat-1 Test Model · seat-2 Test Model · seat-3 Test Model');
check(keyIdx>0&&keyIdx>rec.indexOf('**Crew:**')&&keyIdx<rec.indexOf('## Scoreboard'),'record: the seat key line should follow the crew line');

var header=lines.filter(function(l){return l.indexOf('| Seat |')===0;})[0]||'';
check(header==='| Seat | 01-sparring | 02-battle | 03-battle | 04-final | Latest |','record: scoreboard header is "'+header+'"');
var rows={}; lines.forEach(function(l){var m=/^\| Test Model \(Anthropic\), (seat-\d) \| (.*) \|$/.exec(l); if(m)rows[m[1]]=m[2].split(' | ');});
check(Object.keys(rows).length===3,'record: expected 3 scoreboard rows, got '+Object.keys(rows).length);
var s1=rows['seat-1']||[], s2=rows['seat-2']||[], s3=rows['seat-3']||[];
check(s1[0]==='8/10','seat-1 round 1 cell: '+s1[0]);
check(s1[1]==='6/10 · was 8/10','seat-1 round 2 cell: '+s1[1]);
check(s1[2]==='critique','seat-1 round 3 (no rating) cell: '+s1[2]);
check(s1[3]==='S/N 70% · 1 red flag','seat-1 final cell: '+s1[3]);
check(/^██████░░░░ 6\/10 \(an earlier draft\)$/.test(s1[4]||''),'seat-1 latest bar should keep the latest rating across the critique round, marked: it read draft.md and draft-2.md came after: '+s1[4]);
check(s2[1]==='4/10 · held','seat-2 round 2 cell: '+s2[1]);
check(s2[2]==='critique','seat-2 round 3 cell: a RATING line in a no-rating round is a critique, no number read, got '+s2[2]);
check(s2[3]==='S/N 55% · no red flags','seat-2 final cell: '+s2[3]);
check(s3[0]==='missing','seat-3 round 1 cell: '+s3[0]);
check(s3[1]==='9/10','seat-3 round 2 cell: a first number stands alone, got '+s3[1]);
check(s3[2]==='missing','seat-3 round 3 cell: '+s3[2]);
check(s3[3]==='S/N failed read · red flags missing','seat-3 final cell: '+s3[3]);
check(/Critique means the round asked for no rating/.test(rec)&&/Truncated means/.test(rec),'record: the scoreboard note should explain critique and truncated');

// seat-3 had no round-1 answer, so round 2 is its first rating: no flip to judge.
check(s3[1]==='9/10','seat-3 round 2: a first rating shows plainly, got '+s3[1]);

// Nothing averaged anywhere.
check(!/\b(average|averaged|mean|overall rating|consensus|total)\b/i.test(rec.replace('Nothing here is averaged.','')),'record: an averaging word appears');
check(!/\d\.\d+\/10/.test(rec),'record: a fractional rating appears');

// Answers in full, by round, under the seat heading; missing answers marked.
var r2idx=rec.indexOf('### Round 02-battle'), rcidx=rec.indexOf('### Round 03-battle'), r3idx=rec.indexOf('### Round 04-final');
check(r2idx>0&&rcidx>r2idx&&r3idx>rcidx,'record: round sections out of order');
var r2sec=rec.slice(r2idx,rcidx);
var rcsec=rec.slice(rcidx,r3idx);
check(/Draft read: draft\.md\. Answers carried from round 02-battle\. No rating this round\./.test(rcsec)&&rcsec.indexOf('The close still reads like an apology.')>=0,'record: the critique round should say no rating was asked and hold the critique in full');
check(r2sec.indexOf('#### Test Model (Anthropic), seat-1')>=0&&r2sec.indexOf('MOVED BY [2A]: "'+S2LINE+'"\nThat line of seat-2 moved me.')>=0,'record: seat-1 round 2 answer not in full');
check(/Draft read: draft\.md\. Answers carried from round 01-sparring\. Rerate: a new rating asked\./.test(r2sec),'record: round 2 does not say what it read');
// The draft's counts (2026-10-15, Part 21): the record carries the line every packet carries.
check(/\*\*Measured by code \(facts, not a judgment\):\*\* 8 words · 1 paragraph · 1 line · \d+ sentences? · 0 em dashes, 0 en dashes, 0 double hyphens · no link\. Every packet carries this line\./.test(rec),'record: the measured-by-code line is missing or wrong; got '+((rec.match(/\*\*Measured by code[^\n]*/)||[''])[0]));
// The round's task in words (2026-10-15): the prompt the packet sent, never the inbox file name.
check(/Rerate: a new rating asked\. Task: the default prompt: \u201cRead the other seats' latest answers\. Where do your interpretations overlap and where do they diverge\? Give a new critique and a new rating of the draft\.\u201d\./.test(r2sec),'record: round 2 should carry its task in words');
var r1sec=rec.slice(rec.indexOf('### Round 01-sparring'),r2idx);
check(/#### Test Model \(Anthropic\), seat-3\n\n\*Missing: no answer file\.\*/.test(r1sec),'record: seat-3 round 1 not marked missing in the answers');
// The reason line: the last crew.failed reason for the seat in that round, on one line; none logged, the bare mark.
check(r1sec.indexOf('#### Test Model (Anthropic), seat-3\n\n*Missing: no answer file.* Why: HTTP 500: the provider is down and said so twice.\n')>=0&&r1sec.indexOf('an earlier try')<0,'record: the missing seat\'s reason should stand under the seat, the last line\'s, flattened; got '+r1sec.slice(r1sec.indexOf('seat-3')));
check(rcsec.indexOf('#### Test Model (Anthropic), seat-3\n\n*Missing: no answer file.*\n')>=0&&rcsec.indexOf('Why:')<0,'record: a missing seat with no logged reason keeps the bare mark');
var r3sec=rec.slice(r3idx,rec.indexOf('## What was sent'));
check(/Draft read: draft-2\.md\./.test(r3sec),'record: final round does not say it read draft-2.md');
check(r3sec.indexOf('#### Test Model (Anthropic), seat-1 — S/N ratio')>=0&&r3sec.indexOf('#### Test Model (Anthropic), seat-2 — red flags')>=0,'record: final answers headings missing');
var whyLong=(/seat-3 — red flags\n\n\*Missing: no answer file\.\* (Why: [^\n]*)\n/.exec(r3sec)||[])[1]||'';
check(/^Why: HTTP 429: (limit reached )+(limit|limit reached)… \(whole in log\.jsonl\)\.$/.test(whyLong)&&whyLong.length<360&&whyLong.length>300&&whyLong.indexOf('the end')<0,'record: a long reason is cut at a word with the pointer to the log, and a line with no read is placed by its packet\'s name; got '+whyLong);
check(r3sec.indexOf('seat-3 — S/N ratio\n\n*Missing')<0,'record: the red-flag reason must not land on the S/N read');

// What was sent: every packet.
var sent=rec.slice(rec.indexOf('## What was sent'));
var sentRows=sent.split('\n').filter(function(l){return /^\| 20\d\d-/.test(l);});
check(sentRows.length===15,'record: expected 15 packet rows in What was sent, got '+sentRows.length);
check(sentRows.some(function(l){return /\| 02-battle \| seat-1 \| rounds\/02-battle\/seat-1\.packet\.md \| draft\.md \| synthesis \+ rerate \| seat-2 \| seat-3 \| 600 \|/.test(l);}),'record: battle packet row wrong');
check(sentRows.some(function(l){return /\| 03-battle \| seat-1 \| rounds\/03-battle\/seat-1\.packet\.md \| draft\.md \| synthesis \(no rating\) \| seat-2, seat-3 \| — \| 600 \|/.test(l);}),'record: critique packet row wrong');
check(sentRows.some(function(l){return /\| 04-final \| seat-1 \| rounds\/04-final\/seat-1\.sn\.packet\.md \| draft-2\.md \| final-sn \| — \| — \| 250 \|/.test(l);}),'record: final packet row wrong');

// --short.
var sh=node('render-record.js',['--run',run,'--short']);
check(sh.status===0&&sh.stdout.indexOf('| Seat |')===0&&sh.stdout.indexOf('\n**Crew:**')>sh.stdout.indexOf('| Seat |')&&sh.stdout.indexOf(CREDIT)<0,'--short: should open with the scoreboard, the crew line under it, and carry no credit line');
check(sh.stdout.indexOf('| Seat |')>=0&&sh.stdout.indexOf('## Answers')<0&&sh.stdout.indexOf(S2LINE)<0,'--short: should hold the scoreboard and not the answers');
check(!/Record: /.test(sh.stdout)&&sh.stdout.indexOf('Board: '+path.join(run,'board.html'))>=0,'--short: should carry the Board line and no Record line');
// The legend once per run (2026-10-14): this is the run's first short form, so it carries the
// legend; the second does not, and the log says it printed once.
var LEGEND_START='Every number is one seat\'s own. Nothing here is averaged.';
check(sh.stdout.indexOf(LEGEND_START)>=0,'--short (first of the run): should carry the scoreboard legend');
var sh2=node('render-record.js',['--run',run,'--short']);
check(sh2.status===0&&sh2.stdout.indexOf(LEGEND_START)<0&&sh2.stdout.indexOf('| Seat |')>=0,'--short (second of the run): should carry the scoreboard and not the legend');
check(fs.readFileSync(path.join(run,'log.jsonl'),'utf8').split('\n').filter(function(l){return /"event":"legend.printed"/.test(l);}).length===1,'log: legend.printed should appear exactly once');
check(fs.readFileSync(path.join(run,'record.md'),'utf8').indexOf(LEGEND_START)>=0,'record.md: should keep the legend');
// --print repeats the last --short, its lines said once a run among them (the legend, the ignore file, the kept brief, the
// vault), also after a --next; after the second result it carries none of them again. It writes nothing.
(function(){
  var p=fs.mkdtempSync(path.join(os.tmpdir(),'cw-print-')); fs.mkdirSync(path.join(p,'.git')); fs.mkdirSync(path.join(p,'combat-writing'));
  write(path.join(p,'draft.md'),'Dear board,\n\nBuy the company. See https://example.com/terms first.\n'); write(path.join(p,'brief.md'),'CEO. Get a yes.\n');
  write(path.join(p,'combat-writing','insight-vault.md'),'# Insight Vault\n\n- 2026-11-01 (run one): Say the price.\n');
  function nd(script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:p,encoding:'utf8'}).stdout; }
  var r=nd('new-run.js',['--draft','draft.md','--brief','brief.md','--name','print','--model','Test Model','--model-2','Test Other']).trim(), log=path.join(r,'log.jsonl');
  nd('packet.js',['--run',r,'--round','01-sparring','--seat','seat-1']); write(path.join(r,'rounds','01-sparring','seat-1.answer.md'),'The ask lands.\n');
  function short(){ return nd('render-record.js',['--run',r,'--short']); }
  function print(){ var was=fs.readFileSync(log,'utf8'), t=nd('render-record.js',['--run',r,'--short','--print']); check(fs.readFileSync(log,'utf8')===was,'--short --print: must write no log line'); return t; }
  var ONCE=[LEGEND_START,'Wrote combat-writing/.gitignore',"This brief is now the project's",'Your Insight Vault holds','No seat can open a link','no measure'];
  var first=short(); check(ONCE.every(function(l){ return first.indexOf(l)>=0; }),'the ground: the first result carries every line said once; missing '+JSON.stringify(ONCE.filter(function(l){ return first.indexOf(l)<0; })));
  check(print()===first&&print()===first,'--short --print after the first result: must print the same text');
  nd('render-record.js',['--run',r,'--next']); check(print()===first,'--short --print after a --next: must still print the last --short');
  var second=short(); check(ONCE.every(function(l){ return second.indexOf(l)<0; }),'the ground: the second result carries none of them');
  check(print()===second,'--short --print after the second result: must print the same text, with no legend');
  fs.rmSync(p,{recursive:true,force:true});
})();
check(sh.stdout.trim().split('\n').pop()==='Seat key: seat-1 Test Model · seat-2 Test Model · seat-3 Test Model','--short: the last line should be the seat key, got '+JSON.stringify(sh.stdout.trim().split('\n').pop()));

// A round of seat lines alone (ruled 2026-10-09): round 2 goes to seat-2 only.
var so=seatMore(node('new-run.js',['--readers','1','--draft','draft.md','--name','seatonly','--model','Test Model']).stdout.trim(),3,'Test Model');
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--rate','--run',so,'--round','01-sparring','--seat',s]); write(path.join(so,'rounds','01-sparring',s+'.answer.md'),'RATING: 8/10\nRound one.\n'); node('check-answer.js',[path.join(so,'rounds','01-sparring',s+'.answer.md'),'--run',so]); });
write(path.join(proj,'q2.md'),'Does the close ask for the vote?\n');
node('packet.js',['--run',so,'--round','02-battle','--seat','seat-2','--question','q2.md']);
write(path.join(so,'rounds','02-battle','seat-2.answer.md'),'Not in so many words.\n');
node('check-answer.js',[path.join(so,'rounds','02-battle','seat-2.answer.md'),'--run',so]);
// A stray answer file from a seat the round was not put to (no packet built for it): never scored.
write(path.join(so,'rounds','02-battle','seat-3.answer.md'),'RATING: 9/10\nWho?\n');
var soShort=node('render-record.js',['--run',so,'--short']).stdout;
var soRec=fs.readFileSync(path.join(so,'record.md'),'utf8');
var soRows={}; soRec.split('\n').forEach(function(l){var m=/^\| Test Model \(Anthropic\), (seat-\d) \| (.*) \|$/.exec(l); if(m)soRows[m[1]]=m[2].split(' | ');});
check((soRows['seat-1']||[])[1]==='not asked'&&(soRows['seat-3']||[])[1]==='not asked'&&(soRows['seat-2']||[])[1]==='critique','seat-only round: cells should read not asked / critique / not asked, got '+JSON.stringify(soRows));
check(/Not asked means the round was put to other seats only/.test(soRec),'seat-only round: the scoreboard note should explain not asked');
var soR2=soRec.slice(soRec.indexOf('### Round 02-battle'),soRec.indexOf('## What was sent'));
check(/Put to seat-2 only; not asked: seat-1, seat-3\./.test(soR2),'seat-only round: the round line should name who was asked');
check(/#### Test Model \(Anthropic\), seat-1\n\n\*Not asked this round\.\*/.test(soR2)&&/\*Question to this seat:\* Does the close ask for the vote\?/.test(soR2)&&soR2.indexOf('Not in so many words.')>=0,'seat-only round: the answers section should mark the unasked seats and hold the asked seat\'s question and answer');
check(/\| 02-battle \| seat-2 \| rounds\/02-battle\/seat-2\.packet\.md \| draft\.md \| seat \(no rating\) \| — \| — \| 500 \|/.test(soRec),'seat-only round: What was sent row wrong');
check(soShort.indexOf('not asked')>=0&&soShort.indexOf('missing')<0,'seat-only round: --short should show not asked, not missing');
check(JSON.stringify(soRows['seat-3']).indexOf('9/10')<0&&soShort.indexOf('9/10')<0,'seat-only round: a stray answer from a seat not asked must never be scored, got '+JSON.stringify(soRows['seat-3']));
check(/#### Test Model \(Anthropic\), seat-3\n\n\*Not asked this round; this file has no packet behind it, so nothing in it is scored\.\*\n\nRATING: 9\/10\nWho\?/.test(soR2),'seat-only round: a stray answer is shown under the not-asked line, never as a read');

// A second-pass packet alone (Astra round 11 on 2477f02): seat-2 has a crew packet in round 03 and no first-pass
// packet; its stray first answer is not asked, never scored, and never its latest rating.
var cr=seatMore(node('new-run.js',['--readers','1','--draft','draft.md','--name','crewonly','--model','Test Model']).stdout.trim(),2,'Test Model');
node('packet.js',['--run',cr,'--round','01-battle','--seat','seat-1']);
write(path.join(cr,'rounds','01-battle','seat-1.answer.md'),'The opening.\n');
node('packet.js',['--run',cr,'--round','01-battle','--seat','seat-2','--crew']);
write(path.join(cr,'rounds','01-battle','seat-2.answer.md'),'RATING: 9/10\nOther seat.\n');
var crLog=fs.readFileSync(path.join(cr,'log.jsonl'),'utf8');
var crShort=node('render-record.js',['--run',cr,'--short']).stdout;
var crRec=fs.readFileSync(path.join(cr,'record.md'),'utf8');
var crRows={}; crRec.split('\n').forEach(function(l){var m=/^\| Test Model \(Anthropic\), (seat-\d) \| (.*) \|$/.exec(l); if(m)crRows[m[1]]=m[2];});
check(/"pass":"crew"/.test(crLog)&&/^not asked \| —$/.test(crRows['seat-2']||'')&&crShort.indexOf('9/10')<0,'crew packet alone: a first answer no first-pass packet asked for is not asked; got '+JSON.stringify(crRows)+(/"pass":"crew"/.test(crLog)?'':' (no crew packet was built)'));
var crBoard=(node('render-board.js',['--run',cr]),fs.readFileSync(path.join(cr,'board.html'),'utf8'));
check(crBoard.indexOf('9/10')<0,'crew packet alone: the board never scores the stray first answer');

// A final round put to seat-1's S/N read alone (the cross-read of a5f2e16): a stray S/N file from seat-2, never asked,
// and a stray red-flag file from seat-1, asked for S/N only, are never scored.
// The run's name carries "95", so the board's path in the short form always holds the digits the check below must not
// read as a score (the run id's time made it fail from 09:50 to 09:59 and 19:50 to 19:59 UTC until the check looked for the score itself).
var fo=seatMore(node('new-run.js',['--readers','1','--draft','draft.md','--name','finalonly-1995','--model','Test Model']).stdout.trim(),2,'Test Model');
node('packet.js',['--run',fo,'--round','01-final','--seat','seat-1','--final','sn']);
write(path.join(fo,'rounds','01-final','seat-1.sn.answer.md'),'S/N RATIO: 40%\nSignal: the ask.\n');
write(path.join(fo,'rounds','01-final','seat-2.sn.answer.md'),'S/N RATIO: 95%\nStray.\n');
write(path.join(fo,'rounds','01-final','seat-1.redflag.answer.md'),'RED FLAGS FOUND: 3\nStray too.\n');
var foShort=node('render-record.js',['--run',fo,'--short']).stdout;
var foRec=fs.readFileSync(path.join(fo,'record.md'),'utf8');
var foRows={}; foRec.split('\n').forEach(function(l){var m=/^\| Test Model \(Anthropic\), (seat-\d) \| (.*) \|$/.exec(l); if(m)foRows[m[1]]=m[2];});
check(/^S\/N 40% · red flags not asked/.test(foRows['seat-1']||'')&&/^S\/N not asked · red flags not asked/.test(foRows['seat-2']||''),'final round: a read no packet asked for reads not asked, file or no file; got '+JSON.stringify(foRows));
check(foShort.indexOf('95%')<0&&foShort.indexOf('3 red flags')<0&&JSON.stringify(foRows).indexOf('95')<0,'final round: a stray final read is never scored');
check(foShort.indexOf('1995')>=0,'final round: the fixture\'s board path carries the digits the check above must not read as a score');
check(/\*Not asked this round; this file has no packet behind it, so nothing in it is scored\.\*\n\nS\/N RATIO: 95%/.test(foRec)&&/\*Not asked this round; this file has no packet behind it, so nothing in it is scored\.\*\n\nRED FLAGS FOUND: 3/.test(foRec),'final round: a stray final read is shown under the not-asked line');

// The log.
var log=fs.readFileSync(path.join(run,'log.jsonl'),'utf8').trim().split('\n').map(function(l){return JSON.parse(l);});
check(log.filter(function(e){return e.event==='record.rendered';}).length===3,'log: expected three record.rendered lines (the full render and the two short forms)');
check(log.some(function(e){return e.event==='draft.added'&&e.file==='draft-2.md'&&e.sha256;}),'log: draft.added missing');

// Refusal.
var bad=path.join(proj,'nothing'); fs.mkdirSync(bad);
check(node('render-record.js',['--run',bad]).status===2,'render: a folder with no seats.json should exit 2');

var creditHits=creditFree(path.join(proj,'combat-writing'));
check(creditHits.length===0,'credit line found in run files: '+creditHits.join(', '));
// Final reads bound to their draft (the record-integrity plan, item 3): a final round read draft.md, then a
// revision arrived; the record, the board and the state name draft.md and mark it an earlier draft, and nothing
// says the reads are of the newest draft.
var fd=node('new-run.js',['--readers','1','--draft','draft.md','--name','final-draft','--model','Test Model']).stdout.trim();
node('packet.js',['--run',fd,'--round','01-final','--seat','seat-1','--final','sn']); node('packet.js',['--run',fd,'--round','01-final','--seat','seat-1','--final','redflag']);
write(path.join(fd,'rounds','01-final','seat-1.sn.answer.md'),'S/N RATIO: 70%\nSignal: the number.\n');
write(path.join(fd,'rounds','01-final','seat-1.redflag.answer.md'),'NO RED FLAGS\nNone.\n');
['sn','redflag'].forEach(function(k){ node('check-answer.js',[path.join(fd,'rounds','01-final','seat-1.'+k+'.answer.md'),'--run',fd]); });
fs.writeFileSync(path.join(proj,'fd-rev.md'),'Dear board, a revision.\n');
node('add-draft.js',['--run',fd,'--file','fd-rev.md']);
node('render-record.js',['--run',fd]);
var fdRec=fs.readFileSync(path.join(fd,'record.md'),'utf8');
check(/\| S\/N 70% · no red flags · an earlier draft \(draft\.md\) \|/.test(fdRec),'final draft: the scoreboard cell marks the earlier draft; got '+(fdRec.split('\n').filter(function(l){return /^\| .*seat-1/.test(l);})[0]||''));
check(/### Round 01-final\n\nDraft read: draft\.md, an earlier draft \(the newest is draft-2\.md\)\./.test(fdRec),'final draft: the round names the draft it read and marks it earlier');
var fdCell=(JSON.parse(node('render-state.js',['--run',fd]).stdout).rounds.filter(function(r){return r.round==='01-final';})[0]||{}).cells;
fdCell=fdCell&&fdCell['seat-1'];
check(!!fdCell&&fdCell.draft==='draft.md'&&fdCell.earlier===true,'final draft: the state names the draft and marks it earlier; got '+JSON.stringify(fdCell&&{draft:fdCell.draft,earlier:fdCell.earlier,text:fdCell.text}));
// A draft's hash recomputed (item 4): the record prints the hash of draft.md as it stands and says it changed.
var dh=node('new-run.js',['--readers','1','--draft','draft.md','--name','draft-hash','--model','Test Model']).stdout.trim();
var dhWas=require('crypto').createHash('sha256').update(fs.readFileSync(path.join(dh,'draft.md'))).digest('hex');
fs.writeFileSync(path.join(dh,'draft.md'),'Dear board, an edit by hand.\n');
var dhNow=require('crypto').createHash('sha256').update(fs.readFileSync(path.join(dh,'draft.md'))).digest('hex');
node('render-record.js',['--run',dh]);
var dhRec=fs.readFileSync(path.join(dh,'record.md'),'utf8');
check(dhRec.indexOf('draft.md (sha256 '+dhNow.slice(0,12)+'…, changed since it was stored, which was '+dhWas.slice(0,12)+'…; ')>=0,'draft hash: the record prints the file\'s hash and says it changed; got '+(dhRec.split('\n').filter(function(l){return l.indexOf('**Drafts:**')===0;})[0]||''));
// A reader's prose never becomes plugin status (the outside rating of 23bf809): an answer whose lines read like the short
// form's own (a Crew line, a Seats line, a scoreboard row, the two headings) is the seat's writing, and the short form
// is cut from the lines the plugin made, never found by searching the record.
(function(){
  var pr=node('new-run.js',['--readers','1','--draft','draft.md','--brief','brief.md','--name','prose','--model','Test Model']).stdout.trim();
  node('packet.js',['--run',pr,'--round','01-sparring','--seat','seat-1']);
  // A critique round: the answer's first line is the seat's own, and here it reads like the plugin's Seats line.
  var fake='**Seats:** every provider keyed, the seat says.\nThe ask lands.\n\n**Crew:** a crew the seat made up.\n\n| seat-9 | 10/10 |\n';
  fs.writeFileSync(path.join(pr,'rounds','01-sparring','seat-1.answer.md'),fake);
  node('check-answer.js',[path.join(pr,'rounds','01-sparring','seat-1.answer.md'),'--run',pr]);
  var sh=node('render-record.js',['--run',pr,'--short']).stdout;
  check(sh.indexOf('a crew the seat made up')<0&&sh.indexOf('every provider keyed')<0&&sh.indexOf('seat-9')<0,'short form: a reader\'s lines that read like status stay in the answer; got '+JSON.stringify(sh.slice(0,400)));
  check(/^\*\*Crew:\*\* Test Model \(Anthropic\), seat-1\./m.test(sh)&&/^\| Seat \|/.test(sh)&&/\| .*seat-1 \| critique/.test(sh),'short form: the plugin\'s own crew line and its scoreboard row stand; got '+JSON.stringify(sh.slice(0,600)));
  fs.rmSync(pr,{recursive:true,force:true});
})();

fs.rmSync(proj,{recursive:true,force:true});

// The draft a round read is held by its hash (the sweep after the cross-read of 71841b4): packet.built logs the
// draft's sha256, so a draft edited by hand after a round read it says so on that round's draft line and on the
// final reads, never claiming the round read the words the file holds now.
(function(){
  var dp=fs.mkdtempSync(path.join(os.tmpdir(),'cw-record-draft-'));
  function nd(script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:dp,encoding:'utf8'}); }
  fs.writeFileSync(path.join(dp,'draft.md'),'Dear board, buy the company.\n');
  var drun=nd('new-run.js',['--draft','draft.md','--name','draft-bytes','--model','Test Model']).stdout.trim();
  ['seat-1','seat-2'].forEach(function(s){ nd('packet.js',['--rate','--run',drun,'--round','01-sparring','--seat',s]); });
  write(path.join(drun,'rounds','01-sparring','seat-1.answer.md'),'RATING: 8/10\nThe ask lands.\n');
  write(path.join(drun,'rounds','01-sparring','seat-2.answer.md'),'RATING: 4/10\nThe board will ask for numbers.\n');
  ['seat-1','seat-2'].forEach(function(s){ ['sn','redflag'].forEach(function(m){ nd('packet.js',['--run',drun,'--round','02-final','--seat',s,'--final',m]); }); write(path.join(drun,'rounds','02-final',s+'.sn.answer.md'),'S/N RATIO: 70%\nThe vote line carries it.\n'); write(path.join(drun,'rounds','02-final',s+'.redflag.answer.md'),'NO RED FLAGS\nNothing to distrust.\n'); });
  var line=JSON.parse(fs.readFileSync(path.join(drun,'log.jsonl'),'utf8').split('\n').filter(Boolean).filter(function(l){ return /"packet.built"/.test(l); })[0]);
  check(line.draft_sha256===require('crypto').createHash('sha256').update(fs.readFileSync(path.join(drun,'draft.md'))).digest('hex'),'draft bytes: packet.built should log the sha256 of the draft it read; got '+line.draft_sha256);
  fs.writeFileSync(path.join(drun,'draft.md'),'Dear board, buy the company now.\n');
  nd('render-record.js',['--run',drun]);
  var drec=fs.readFileSync(path.join(drun,'record.md'),'utf8');
  check(/Draft read: draft\.md, changed since this round read it\./.test(drec),'draft bytes: the round line should say the draft changed since the round read it');
  var fc=require(path.join(scripts,'lib.js')).runState(drun).rounds.filter(function(r){ return r.round==='02-final'; })[0];
  var cellText=fc&&fc.cells&&fc.cells['seat-1']&&fc.cells['seat-1'].text;
  nd('render-board.js',['--run',drun]);
  check(/02-final read draft\.md, the newest draft\. draft\.md changed since it was read\./.test(fs.readFileSync(path.join(drun,'board.html'),'utf8')),'draft bytes: the board\'s final note should say the draft changed since it was read');
  check(/draft\.md, changed since it was read/.test(String(cellText)),'draft bytes: the final cell should say the draft changed since it was read; got '+cellText);
})();

// A packet rebuilt after its answer never fails the answer (Astra's rating of e447d34, finding 9): a sound critique
// to a round built with no rating, then the packet rebuilt with --rerate, read as a failed read whose first line was
// not the rating line, under a round line that still said no rating. The answer is held to the packet it was written
// to: the record's row and the state's cell say critique, a second check of the same bytes is OK critique, and the
// next answer, written after the rebuild, is held to the rating the rebuilt packet asks for.
(function(){
  var rp=fs.mkdtempSync(path.join(os.tmpdir(),'cw-record-rebuilt-'));
  function nr(script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:rp,encoding:'utf8'}); }
  fs.writeFileSync(path.join(rp,'draft.md'),'We meet on Friday.\n');
  var rrun=nr('new-run.js',['--readers','1','--draft','draft.md','--no-brief','--name','rebuilt','--model','Test Model']).stdout.trim();
  nr('packet.js',['--run',rrun,'--round','01-battle','--seat','seat-1']);
  var ra=path.join(rrun,'rounds','01-battle','seat-1.answer.md');
  fs.writeFileSync(ra,'The ask is weak.\n');
  var c1=nr('check-answer.js',[ra,'--run',rrun]);
  check(/: OK critique/.test(c1.stdout),'rebuilt, the ground: the critique should pass its first check; got '+c1.stdout.trim());
  nr('packet.js',['--run',rrun,'--round','01-battle','--seat','seat-1','--rerate']);
  var row=nr('render-record.js',['--run',rrun,'--short']).stdout.split('\n').filter(function(l){ return /seat-1 \|/.test(l); })[0]||'';
  check(/\| critique \|/.test(row)&&!/failed read/.test(row),'rebuilt: the record holds the answer to the packet it was written to, critique, never a failed read; got '+row);
  var cell=require(path.join(scripts,'lib.js')).runState(rrun).rounds.filter(function(r){ return r.round==='01-battle'; })[0];
  var ct=cell&&cell.cells&&cell.cells['seat-1']&&cell.cells['seat-1'].text;
  check(/critique/.test(String(ct))&&!/failed/.test(String(ct)),'rebuilt: the state\'s cell says critique; got '+ct);
  var c2=nr('check-answer.js',[ra,'--run',rrun]);
  check(/: OK critique/.test(c2.stdout),'rebuilt: a second check of the same bytes is held to the packet they answered; got '+c2.stdout.trim());
  fs.writeFileSync(ra,'The ask is still weak.\n');
  var c3=nr('check-answer.js',[ra,'--run',rrun]);
  check(/is being asked again/.test(c3.stdout)&&/rating line/.test(c3.stdout),'rebuilt: an answer written after the rerate is held to the rating it asks for; got '+c3.stdout.trim());
  fs.rmSync(rp,{recursive:true,force:true});
})();

// The same words written again after the rebuild are a new answer (card 625, row W1-2). A round asked for a rating with
// one question, and the answer was checked. The packet was built again with another question and no rating, and a reader
// wrote the same bytes again: the checker scored "OK rating 6/10" in a round that asked for none, under the first question.
// A file that stands as the rebuild found it keeps the packet it was written to, checked before the rebuild or not; a
// file written since, in the same words, is held to the packet in force, on that check and on every surface after it.
(function(){
  var rp=fs.mkdtempSync(path.join(os.tmpdir(),'cw-record-rewritten-')), RATED='RATING: 6/10\nNo.\n', n=0;
  function nr(script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:rp,encoding:'utf8'}); }
  function logOf(run){ return fs.readFileSync(path.join(run,'log.jsonl'),'utf8').split('\n').filter(Boolean).map(function(l){ return JSON.parse(l); }); }
  function again(p,text){ fs.writeFileSync(p,text); var t=new Date(Date.now()+2000*(++n)); fs.utimesSync(p,t,t); }   // a write at a later instant
  function head(r){ return r.stdout.split('\n')[0]; }
  function rowOf(run){ return nr('render-record.js',['--run',run,'--short']).stdout.split('\n').filter(function(l){ return /seat-1 \|/.test(l); })[0]||''; }
  fs.writeFileSync(path.join(rp,'draft.md'),'We meet on Friday.\n'); fs.writeFileSync(path.join(rp,'q1.md'),'Can this be funded?\n'); fs.writeFileSync(path.join(rp,'q2.md'),'Is the date clear?\n');
  function begin(name){
    var run=nr('new-run.js',['--readers','1','--draft','draft.md','--no-brief','--name',name,'--model','Test Model']).stdout.trim(), a=path.join(run,'rounds','01-battle','seat-1.answer.md');
    nr('packet.js',['--run',run,'--round','01-battle','--seat','seat-1','--rerate','--fq','q1.md']); fs.writeFileSync(a,RATED);
    check(/: OK rating 6\/10/.test(head(nr('check-answer.js',[a,'--run',run]))),'written again, the ground ('+name+'): the rated answer passes its first check');
    nr('packet.js',['--run',run,'--round','01-battle','--seat','seat-1','--fq','q2.md']);
    return {run:run,a:a,check:function(){ return head(nr('check-answer.js',[a,'--run',run])); }};
  }
  var x=begin('rewritten'), kept=x.check();
  check(/: OK rating 6\/10/.test(kept)&&/\| 6\/10 \|/.test(rowOf(x.run)),'written again: a file that stands as the rebuild found it keeps the rating it was asked for; got '+kept);
  again(x.a,RATED); var fresh=x.check(), line=logOf(x.run).filter(function(e){ return e.event==='answer.checked'; }).pop();
  check(/: OK critique, no rating this round/.test(fresh),'written again: the same bytes written after the rebuild are held to the packet in force, which asks for no rating; got '+fresh);
  check(line.contract==='critique'&&line.rating===null&&line.packet_sha256===require('crypto').createHash('sha256').update(fs.readFileSync(path.join(x.run,'rounds','01-battle','seat-1.packet.md'))).digest('hex'),'written again: the log line names the packet in force; got '+JSON.stringify({contract:line.contract,rating:line.rating}));
  var row=rowOf(x.run); nr('render-record.js',['--run',x.run]); var rec=fs.readFileSync(path.join(x.run,'record.md'),'utf8').split('## What was sent')[0];
  check(/\| critique \|/.test(row)&&!/6\/10/.test(row)&&/Is the date clear\?/.test(rec)&&!/Can this be funded\?/.test(rec),'written again: the scoreboard shows no rating and the record the question in force; got '+row);
  check(/: OK critique/.test(x.check()),'written again: a later check of the file as it stands follows the same packet');
  nr('packet.js',['--run',x.run,'--round','01-battle','--seat','seat-1','--rerate','--fq','q1.md']);
  check(/: OK critique/.test(x.check())&&/\| critique \|/.test(rowOf(x.run)),'written again: a rebuild after it binds the answer that stands to the packet it replaced');
  // An answer on disk and not yet checked when its packet is built again is held to the packet it was written to.
  var u=nr('new-run.js',['--readers','1','--draft','draft.md','--no-brief','--name','unchecked','--model','Test Model']).stdout.trim(), ua=path.join(u,'rounds','01-battle','seat-1.answer.md');
  nr('packet.js',['--run',u,'--round','01-battle','--seat','seat-1']); fs.writeFileSync(ua,'The ask is weak.\n'); nr('packet.js',['--run',u,'--round','01-battle','--seat','seat-1','--rerate']);
  var uc=head(nr('check-answer.js',[ua,'--run',u]));
  check(/: OK critique/.test(uc)&&/\| critique \|/.test(rowOf(u)),'written again, the case the binding protects: an answer not yet checked when its packet is built again is held to the packet it was written to; got '+uc);
  // A rebuild an older version logged carries no instant: a file last written by the time of its line stood then.
  var o=begin('older'); fs.writeFileSync(path.join(o.run,'log.jsonl'),logOf(o.run).map(function(e){ if(e.event==='packet.built')delete e.answer_mtime; return JSON.stringify(e)+'\n'; }).join(''));
  var ok=o.check(); again(o.a,RATED); var of=o.check();
  check(/: OK rating 6\/10/.test(ok)&&/: OK critique, no rating this round/.test(of),'written again, a rebuild an older version logged: the file as it stood keeps its packet, and one written after the rebuild\'s line is a new answer; got '+ok+' / '+of);
  fs.rmSync(rp,{recursive:true,force:true});
})();

// One final round reads one draft (Astra's rating of e447d34, finding 10): the S/N packet read draft.md, a revision
// came, the red-flag packet read draft-2.md, and the board said the round read draft-2.md, the newest, while the
// record said draft.md, an earlier one. The round's first final packet fixes its draft: the red-flag packet reads
// draft.md too, both surfaces say so, and a --draft naming draft-2.md is refused. A round already mixed on disk
// (its log written that way here) names both drafts on every surface, never one of them.
(function(){
  var fp=fs.mkdtempSync(path.join(os.tmpdir(),'cw-record-final-'));
  function nf(script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:fp,encoding:'utf8'}); }
  fs.writeFileSync(path.join(fp,'draft.md'),'We meet on Friday.\n');
  fs.writeFileSync(path.join(fp,'rev.md'),'The event has been cancelled.\n');
  var frun=nf('new-run.js',['--readers','1','--draft','draft.md','--no-brief','--name','final','--model','Test Model']).stdout.trim();
  var f=path.join(frun,'rounds','01-final','seat-1');
  nf('packet.js',['--run',frun,'--seat','seat-1','--round','01-final','--final','sn']);
  fs.writeFileSync(f+'.sn.answer.md','S/N RATIO: 95%\nEvery word earns its place.\n');
  nf('add-draft.js',['--run',frun,'--file','rev.md','--stage','battle']);
  var refused=nf('packet.js',['--run',frun,'--seat','seat-1','--round','01-final','--final','redflag','--draft','draft-2.md']);
  check(refused.status===2&&/one final round reads one draft/.test(refused.stderr),'final draft: a --draft other than the round\'s is refused; got '+refused.status+' '+refused.stderr.trim());
  var held=nf('packet.js',['--run',frun,'--seat','seat-1','--round','01-final','--final','redflag']);
  // The packet step says so (lpi-ops-17's cross-read of #288, note 3): a final read built after a revision, inside a
  // started final round, reads the round's draft, and one line on stderr names it and the newer draft.
  check(held.status===0&&/^Round 01-final reads draft\.md, the draft its first final packet read; draft-2\.md is newer, and its final reads are a new final round\.$/m.test(held.stderr),'final draft: the packet step names the round\'s draft and the newer one; got '+JSON.stringify(held.stderr));
  var rfLine=fs.readFileSync(path.join(frun,'log.jsonl'),'utf8').trim().split('\n').map(JSON.parse).filter(function(e){ return e.event==='packet.built'&&e.mode==='final-redflag'; }).pop()||{};
  check(rfLine.draft==='draft.md'&&/We meet on Friday\./.test(fs.readFileSync(f+'.redflag.packet.md','utf8'))&&!/cancelled/.test(fs.readFileSync(f+'.redflag.packet.md','utf8')),'final draft: the red-flag packet reads the draft the round\'s first final packet read; got '+rfLine.draft);
  fs.writeFileSync(f+'.redflag.answer.md','NO RED FLAGS\nNone.\n');
  nf('render-board.js',['--run',frun]); nf('render-record.js',['--run',frun]);
  var bnote=(/<p class="note">01-final read [^<]*<\/p>/.exec(fs.readFileSync(path.join(frun,'board.html'),'utf8'))||[''])[0];
  var rline=(/Draft read: [^\n]*/.exec(fs.readFileSync(path.join(frun,'record.md'),'utf8'))||[''])[0];
  check(bnote==='<p class="note">01-final read draft.md, an earlier draft; the newest is draft-2.md.</p>','final draft: the board names the one draft the round read; got '+bnote);
  check(/^Draft read: draft\.md, an earlier draft \(the newest is draft-2\.md\)\./.test(rline),'final draft: the record names the same draft; got '+rline);
  // A round mixed on disk: the red-flag line rewritten to name draft-2.md, as a run built before the hold reads.
  var lp=path.join(frun,'log.jsonl'), sha2=require('crypto').createHash('sha256').update(fs.readFileSync(path.join(frun,'draft-2.md'))).digest('hex');
  fs.writeFileSync(lp,fs.readFileSync(lp,'utf8').trim().split('\n').map(function(l){ var e=JSON.parse(l); if(e.event==='packet.built'&&e.mode==='final-redflag'){ e.draft='draft-2.md'; e.draft_sha256=sha2; } return JSON.stringify(e); }).join('\n')+'\n');
  nf('render-board.js',['--run',frun]); nf('render-record.js',['--run',frun]);
  var html=fs.readFileSync(path.join(frun,'board.html'),'utf8'), rec=fs.readFileSync(path.join(frun,'record.md'),'utf8');
  var mnote=(/<p class="note">01-final read [^<]*<\/p>/.exec(html)||[''])[0];
  check(/01-final read draft\.md and draft-2\.md: its reads judged two drafts/.test(mnote),'mixed final: the board names both drafts; got '+mnote);
  check(/Draft read: draft\.md and draft-2\.md, two drafts in one final round/.test(rec),'mixed final: the record names both drafts; got '+(/Draft read: [^\n]*/.exec(rec)||[''])[0]);
  check(/two drafts: S\/N read draft\.md, red flags read draft-2\.md/.test(rec),'mixed final: the scoreboard cell names each read\'s draft; got '+(/\| [^\n]*S\/N 95%[^\n]*/.exec(rec)||[''])[0]);
  fs.rmSync(fp,{recursive:true,force:true});
})();

// A packet built again is a new ask: its first answer gets a first check (card 625, row R4). A seat is sent back once, and
// on its second check a missing rewrite or label is a note and an overrun is cut. The count was kept for the answer file,
// whatever packet the seat was sent: after one failed check, a packet built again with a rewrite asked took its first
// answer, with no rewrite in it, as "accepted without its rewrite on the second check". A failed check counts only under
// the version of the packet it read (answer.checked's packet_sha256), in the checker and on every page (lib.liveCheck).
(function(){
  var rp=fs.mkdtempSync(path.join(os.tmpdir(),'cw-record-newask-')), n=0, crypto=require('crypto');
  function nr(script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:rp,encoding:'utf8'}); }
  function logOf(run){ return fs.readFileSync(path.join(run,'log.jsonl'),'utf8').split('\n').filter(Boolean).map(function(l){ return JSON.parse(l); }); }
  function again(p,text){ fs.writeFileSync(p,text); var t=new Date(Date.now()+2000*(++n)); fs.utimesSync(p,t,t); }   // a write at a later instant
  function rowOf(run){ return nr('render-record.js',['--run',run,'--short']).stdout.split('\n').filter(function(l){ return /seat-1 \|/.test(l); })[0]||''; }
  function words(k){ return 'The ask comes late in it. '.repeat(k/6).trim()+'\n'; }
  fs.writeFileSync(path.join(rp,'draft.md'),'We meet on Friday.\n'); fs.writeFileSync(path.join(rp,'q1.md'),'Can this be funded?\n'); fs.writeFileSync(path.join(rp,'q2.md'),'Is the date clear?\n'); fs.writeFileSync(path.join(rp,'rw.md'),'Rewrite the draft with the hour in it.\n');
  var SENT_BACK=/is being asked again/, STAYS=/still does not keep to the form/, NO_RW=/accepted without its rewrite on the second check/;
  // One seat, one round; the first packet as asked, then a first answer that fails its check (a 7, or the text given).
  function begin(name,first,failing){
    var run=nr('new-run.js',['--readers','1','--draft','draft.md','--no-brief','--name',name,'--model','Test Model']).stdout.trim(), a=path.join(run,'rounds','01-battle','seat-1.answer.md');
    var x={run:run,a:a,
      build:function(args){ var r=nr('packet.js',['--run',run,'--round','01-battle','--seat','seat-1'].concat(args)); check(r.status===0,'a new ask ('+name+'): the packet builds: '+r.stderr); },
      write:function(text){ again(a,text); var r=nr('check-answer.js',[a,'--run',run]); return {code:r.status,first:r.stdout.split('\n')[0],sum:JSON.parse(r.stdout.split('\n')[1])}; },
      check:function(){ var r=nr('check-answer.js',[a,'--run',run]); return {code:r.status,first:r.stdout.split('\n')[0],sum:JSON.parse(r.stdout.split('\n')[1])}; }};
    x.build(first);
    var f=x.write(failing||'RATING: 7/10\nNo.\n'); check(f.code===1&&SENT_BACK.test(f.first),'a new ask, the ground ('+name+'): the first answer fails its check and the seat is sent back; got '+f.first);
    return x;
  }
  // A1, the row: a rewrite asked by the packet built again. Its first answer holds none: sent back. Its second: a note.
  var a1=begin('rewrite',['--rerate','--fq','q1.md']); check(a1.write('RATING: 6/10\nNo.\n').code===0,'a new ask: the second answer to the first packet passes');
  a1.build(['--fq','rw.md']);
  var f1=a1.write('It needs the hour first.\n');
  check(f1.code===1&&SENT_BACK.test(f1.first)&&!NO_RW.test(f1.first)&&f1.sum.reasons.some(function(r){ return /^no rewrite/.test(r); })&&f1.sum.section_notes.length===0,'a new ask: the first answer to a packet built again with a rewrite asked, holding none, is sent back, not accepted on a second check; got '+f1.first);
  // The pages after that check say what the checker said: a failed read (lib.liveCheck, the same count).
  var row1=rowOf(a1.run), cell1=JSON.parse(nr('render-state.js',['--run',a1.run]).stdout).rounds[0].cells['seat-1'];
  check(/failed read/.test(row1)&&cell1.kind==='failed','a new ask: the scoreboard and the state show the read the checker sent back as a failed read; got '+row1+' / '+cell1.kind);
  var s1=a1.write('It still needs the hour first.\n');
  check(s1.code===0&&NO_RW.test(s1.first)&&/critique · no rewrite/.test(rowOf(a1.run)),'a new ask: the second answer to that packet, still with no rewrite, is accepted with the note; got '+s1.first);
  // A7: a packet built a third time is a new ask again.
  a1.build(['--fq','rw.md']);
  var t1=a1.write('The hour is missing.\n');
  check(t1.code===1&&SENT_BACK.test(t1.first),'a new ask: each build counts its own failures, so the first answer to a third build is sent back; got '+t1.first);
  // A2: an overrun. The first answer to the packet built again is sent back with the target and the file is not touched;
  // the second overrun under that packet is cut.
  var a2=begin('overrun',['--rerate','--fq','q1.md']); a2.build(['--fq','q2.md']);
  var long1=words(522), o1=a2.write(long1);
  check(o1.code===1&&/ran too long, so this reader is being asked again for a shorter one/.test(o1.first)&&o1.sum.truncated===null&&fs.readFileSync(a2.a,'utf8')===long1,'a new ask: a first overrun under a packet built again is sent back and the file is as the seat wrote it; got '+o1.first);
  var o2=a2.write(words(516));
  check(o2.code===0&&/truncated at 500 words on the second overrun/.test(o2.first),'a new ask: the second overrun under that packet is cut; got '+o2.first);
  // A6: a fallback (seat-fallback.js). The first model's answer fails its check, the seat falls back to another model and its
  // packet is built again: the new model's first answer, an overrun, is sent back with the target, and the file is not cut.
  var a6=begin('fallback',['--rerate','--fq','q1.md']), fb6=nr('seat-fallback.js',['--run',a6.run,'--round','01-battle','--seat','seat-1','--to','Test Model Two','--reason','the model is not offered']);
  check(fb6.status===0&&/Fallback recorded: seat-1 fell back from Test Model to Test Model Two/.test(fb6.stdout),'a new ask, the ground (fallback): the fallback is recorded; got exit '+fb6.status+' '+fb6.stderr+fb6.stdout);
  a6.build(['--rerate','--fq','q1.md']);
  var long6='RATING: 6/10\n'+words(522), o6=a6.write(long6);
  check(o6.code===1&&/^seat-1 Test Model Two finished round 01-battle: the answer ran too long, so this reader is being asked again for a shorter one$/.test(o6.first)&&o6.sum.truncated===null&&fs.readFileSync(a6.a,'utf8')===long6,'a new ask: after a fallback the new model\'s first overrun is sent back, named by the new model, and the file is as it wrote it; got '+o6.first);
  var s6=a6.write('RATING: 6/10\n'+words(516));
  check(s6.code===0&&/truncated at 500 words on the second overrun/.test(s6.first),'a new ask: the new model\'s second overrun is cut; got '+s6.first);
  // A3: the two labels, in a sharing round built again.
  var a3run=nr('new-run.js',['--readers','1','--draft','draft.md','--no-brief','--name','labels','--model','Test Model']).stdout.trim(), a3first=path.join(a3run,'rounds','01-sparring','seat-1.answer.md'), a3a=path.join(a3run,'rounds','02-battle','seat-1.answer.md');
  nr('packet.js',['--run',a3run,'--round','01-sparring','--seat','seat-1']); fs.writeFileSync(a3first,'The date is clear.\n'); nr('check-answer.js',[a3first,'--run',a3run]);
  function a3build(args){ nr('packet.js',['--run',a3run,'--round','02-battle','--seat','seat-1','--session-model','Test Model'].concat(args)); }
  function a3write(text){ again(a3a,text); var r=nr('check-answer.js',[a3a,'--run',a3run]); return {code:r.status,first:r.stdout.split('\n')[0]}; }
  a3build(['--rerate']); check(a3write('RATING: 7/10\n\nAnswer\n\nNo.\n\nTo the crew\n\nNothing.\n').code===1,'a new ask, the ground (labels): the 7 fails');
  a3build([]);
  var l1=a3write('The date is clear and the hour is not.\n');
  check(l1.code===1&&SENT_BACK.test(l1.first),'a new ask: a first answer without its two labels, to a sharing packet built again, is sent back; got '+l1.first);
  var l2=a3write('The date is clear. The hour is not.\n');
  check(l2.code===0&&/accepted without its two sections on the second check/.test(l2.first),'a new ask: its second answer without them is accepted with the note; got '+l2.first);
  // A4, as it was: one packet, never built again. The second answer with no rewrite is a note.
  var a4=begin('same',['--fq','rw.md'],'It needs the hour first.\n'), k4=a4.write('It still needs the hour first.\n');
  check(k4.code===0&&NO_RW.test(k4.first),'one packet, as it was: the second answer with no rewrite is accepted with the note; got '+k4.first);
  // A5, as it was: the packet is built again while the failed answer stands and nobody writes. The file is still the answer
  // to the version it was written to, and its next check is that version's second: an overrun is cut where it stands.
  var long5='RATING: 6/10\n'+words(522), a5=begin('stands',['--rerate','--fq','q1.md'],long5); a5.build(['--fq','q2.md']);
  var k5=a5.check();
  check(k5.code===0&&/OK rating 6\/10/.test(k5.first)&&k5.sum.truncated&&k5.sum.truncated.after==='unchanged'&&/with no second answer written/.test(k5.first),'a failed answer that stands when its packet is built again is still held to its own packet, and its second check cuts it as before; got '+k5.first);
  var a5b=begin('stands-7',['--rerate','--fq','q1.md']); a5b.build(['--fq','q2.md']);
  var k5b=a5b.check();
  check(k5b.code===1&&STAYS.test(k5b.first),'a failed 7 that stands when its packet is built again stays a failed read on its second check, as before; got '+k5b.first);
  // A8, as it was: a log from before the packet's version was logged with a check counts a failure by the file's name.
  var a8=begin('older',['--rerate','--fq','q1.md']);
  fs.writeFileSync(path.join(a8.run,'log.jsonl'),logOf(a8.run).map(function(e){ if(e.event==='answer.checked')delete e.packet_sha256; return JSON.stringify(e)+'\n'; }).join(''));
  a8.build(['--fq','rw.md']);
  var k8=a8.write('It needs the hour first.\n');
  check(k8.code===0&&NO_RW.test(k8.first),'a failed check an older version logged, with no packet version, counts by the file\'s name, as it did; got '+k8.first);
  // A9: a reply the add-on cut (crew.answered with truncated) is a second answer, that reply alone. A later reply to a
  // packet built again gets a first check.
  var a9run=nr('new-run.js',['--readers','1','--draft','draft.md','--no-brief','--name','addon','--model','Test Model']).stdout.trim(), a9a=path.join(a9run,'rounds','01-battle','seat-1.answer.md'), CUT='The date is clear.\n';
  function a9check(){ var r=nr('check-answer.js',[a9a,'--run',a9run]); return {code:r.status,first:r.stdout.split('\n')[0]}; }
  nr('packet.js',['--run',a9run,'--round','01-battle','--seat','seat-1','--fq','rw.md']); again(a9a,CUT);
  fs.appendFileSync(path.join(a9run,'log.jsonl'),JSON.stringify({ts:new Date().toISOString(),event:'crew.answered',round:'01-battle',seat:'seat-1',file:'rounds/01-battle/seat-1.answer.md',answer_sha256:crypto.createHash('sha256').update(CUT).digest('hex'),read:'rating',truncated:{at:500,words_returned:520,words_kept:4,cut_at:'sentence'}})+'\n');
  var k9=a9check();
  check(k9.code===0&&NO_RW.test(k9.first),'the reply the add-on cut is a second answer, as it was: a missing rewrite is a note; got '+k9.first);
  nr('packet.js',['--run',a9run,'--round','01-battle','--seat','seat-1','--fq','rw.md']); again(a9a,'The hour is missing.\n');
  var k9b=a9check();
  check(k9b.code===1&&SENT_BACK.test(k9b.first),'a later reply, to a packet built again, is not the reply the add-on cut: its first check sends it back; got '+k9b.first);
  fs.rmSync(rp,{recursive:true,force:true});
})();

failures.forEach(function(f){console.log('FAIL '+f);});
console.log((failures.length?'record_check: '+failures.length+' failure(s), ':'record_check: all passed, ')+passes+' checks');
process.exit(failures.length?1:0);
