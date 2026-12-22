// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// announce_check.js: the two kinds of line the person sees while a round runs (issue 33, 2026-10-19).
//
// Runs the REAL new-run.js, announce.js, packet.js and check-answer.js from
// plugins/combat-writing/scripts as child processes in a temporary project (never a
// re-implementation).
//
// What it pins:
//   - What prints ends with the wait, "Nothing to type now. If Claude Code asks for permission, answer it. The result comes by itself.", and a final round on a
//     run's first draft adds one line; the logged line carries neither (tests/next_step_check.js pins the words).
//   - announce.js prints "Round <nn> forming: <kind> to <n> seat(s) (<id> <short>, ...)" with
//     ", rerate" only when asked, singular for one seat, the kind in the round terms (FQ, N, SN,
//     SFQ, a seat line / seat lines, the default prompt, a cold read, debate, the final reads),
//     never a seat the round does not go to, and logs round.announced with the kind, the seats
//     and the rerate flag, writing nothing else. With --prompt, the round's prompt files, the line
//     ends ", a rewrite asked" when one asks for a rewrite and the log line carries rewrite
//     (issue 228); a prompt that describes the draft adds nothing.
//   - It refuses (exit 2, nothing logged) a kind it does not know, a seat not in seats.json, a
//     round name of the wrong shape, and a missing --run, --round, --kind or --to.
//   - check-answer.js with --run leads its first line with "<seat> <short> finished round
//     <nn-kind>: " before OK or FAIL, so one line per seat prints as it finishes; without --run
//     the line is OK or FAIL alone, as before.
//
// Run from the repo root:   node tests/announce_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var root=path.resolve(__dirname,'..');
var scripts=path.join(root,'plugins','combat-writing','scripts');
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-announce-'));
function node(script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:proj,encoding:'utf8'}); }
// Every forming line ends on the screen with the wait (lib.WAIT_WORDS); a final round on a first draft adds its line.
var lib=require(path.join(scripts,'lib.js')), WAIT='. '+lib.WAIT_WORDS+'\n', FIRST=lib.FIRST_DRAFT_FINAL_LINE+'\n';
function logOf(run){ return fs.readFileSync(path.join(run,'log.jsonl'),'utf8').trim().split('\n').filter(Boolean).map(function(l){return JSON.parse(l);}); }

fs.writeFileSync(path.join(proj,'draft.md'),'Dear board, buy the company. The ask lands in the first line.\n');
var run=node('new-run.js',['--draft','draft.md','--name','announce','--model','Test Model 1.0']).stdout.trim();
check(!!run&&fs.existsSync(run),'new-run failed');
var before=logOf(run).length;
var listing=fs.readdirSync(run).sort().join(',');

// One seat, no rerate.
var a1=node('announce.js',['--run',run,'--round','01-battle','--kind','N','--to','seat-1']);
check(a1.status===0&&a1.stdout==='Round 01 forming: N to 1 seat (seat-1 Test Model)'+WAIT,'one seat, N: got '+JSON.stringify(a1.stdout)+' '+a1.stderr);
var l1=logOf(run); var e1=l1[l1.length-1];
check(l1.length===before+1&&e1.event==='round.announced'&&e1.round==='01-battle'&&e1.kind==='N'&&e1.to.join(',')==='seat-1'&&e1.rerate===false&&e1.line+WAIT===a1.stdout,'one seat: round.announced should be logged once with the kind, the seat and rerate false, got '+JSON.stringify(e1));
check(fs.readdirSync(run).sort().join(',')===listing&&fs.readdirSync(path.join(run,'rounds')).length===0,'announce.js must write nothing but the log line, got '+fs.readdirSync(run).join(','));

// Three seats, rerate; a round of seat lines to two of them; the kinds in words.
var sj=JSON.parse(fs.readFileSync(path.join(run,'seats.json'),'utf8'));
sj.seats.push({id:'seat-2',model:'openai/gpt-oss-120b',company:'OpenAI',served_by:'Groq',provider:'groq',slot:'groq-a',source:'test fixture'});
sj.seats.push({id:'seat-3',model:'qwen/qwen3.8-27b',company:'Alibaba',served_by:'Groq',provider:'groq',slot:'groq-b',source:'test fixture'});
fs.writeFileSync(path.join(run,'seats.json'),JSON.stringify(sj,null,2)+'\n');
var a2=node('announce.js',['--run',run,'--round','03-battle','--kind','n','--to','seat-1,seat-2,seat-3','--rerate']);
check(a2.status===0&&a2.stdout==='Round 03 forming: N2 to 3 seats (seat-1 Test Model, seat-2 gpt-oss, seat-3 qwen), rerate'+WAIT,'three seats, rerate, kind in any case, the second N of the run (issue 99): got '+JSON.stringify(a2.stdout));
var a3=node('announce.js',['--run',run,'--round','04-battle','--kind','seat','--to','seat-2, seat-3']);
check(a3.status===0&&a3.stdout==='Round 04 forming: seat lines to 2 seats (seat-2 gpt-oss, seat-3 qwen)'+WAIT,'seat lines to two: got '+JSON.stringify(a3.stdout));
check(a3.stdout.indexOf('seat-1')<0,'a seat the round does not go to must not be named');
var a4=node('announce.js',['--run',run,'--round','05-battle','--kind','seat','--to','seat-2']);
check(a4.status===0&&a4.stdout==='Round 05 forming: a seat line to 1 seat (seat-2 gpt-oss)'+WAIT,'one seat line: got '+JSON.stringify(a4.stdout));
[['FQ','FQ'],['SN','SN'],['SFQ','SFQ'],['plain','the default prompt'],['cold','a cold read'],['debate','debate']].forEach(function(k){
  var r=node('announce.js',['--run',run,'--round','02-sparring','--kind',k[0],'--to','seat-1,seat-2,seat-3']);
  check(r.status===0&&r.stdout.indexOf('Round 02 forming: '+k[1]+' to 3 seats (')===0,'kind '+k[0]+' should read "'+k[1]+'", got '+JSON.stringify(r.stdout));
});
// The count (issue 99): round 02's last announcement above was debate, so an SFQ on round 07 is the
// first SFQ; one on round 08 is SFQ2; a seat line never counts.
var a6=node('announce.js',['--run',run,'--round','07-battle','--kind','sfq','--to','seat-1,seat-2,seat-3']);
check(a6.status===0&&a6.stdout.indexOf('Round 07 forming: SFQ to 3 seats (')===0,'first SFQ keeps its bare name: got '+JSON.stringify(a6.stdout));
var a7=node('announce.js',['--run',run,'--round','08-battle','--kind','SFQ','--to','seat-1,seat-2,seat-3']);
check(a7.status===0&&a7.stdout.indexOf('Round 08 forming: SFQ2 to 3 seats (')===0,'second SFQ forms as SFQ2: got '+JSON.stringify(a7.stdout));
var a8=node('announce.js',['--run',run,'--round','09-battle','--kind','seat','--to','seat-2']);
check(a8.status===0&&/forming: a seat line to 1 seat/.test(a8.stdout)&&!/seat line2/.test(a8.stdout),'seat lines carry no count: got '+JSON.stringify(a8.stdout));
// The second pass (issue 105): a round announced SN and then crew still counts as an SN.
var a9=node('announce.js',['--run',run,'--round','10-battle','--kind','SN','--to','seat-1,seat-2,seat-3']);
var a10=node('announce.js',['--run',run,'--round','10-battle','--kind','crew','--to','seat-1,seat-2,seat-3']);
var a11=node('announce.js',['--run',run,'--round','11-battle','--kind','sn','--to','seat-1,seat-2,seat-3']);
check(a9.status===0&&a10.status===0&&/^Round 10, second pass: to the crew/.test(a10.stdout)&&a11.status===0&&a11.stdout.indexOf('Round 11 forming: SN2 to 3 seats (')===0,'a crew pass does not hide the SN before it: got '+JSON.stringify(a11.stdout));
// One final read alone: the line and the log name it; --read is refused on any other kind or value.
[['sn','the S/N read'],['redflag','the red-flag read']].forEach(function(c){
  var o=node('announce.js',['--run',run,'--round','06-final','--kind','final','--to','seat-1','--read',c[0]]);
  var e=logOf(run).filter(function(x){ return x.event==='round.announced'; }).pop();
  check(o.status===0&&o.stdout==='Round 06 forming: '+c[1]+' to 1 seat (seat-1 Test Model)'+WAIT+FIRST&&e.read===c[0],'--read '+c[0]+': the one read is named, got '+JSON.stringify(o.stdout+o.stderr));
});
[['06-final','final','both'],['07-battle','N','sn'],['06-final','final',true]].forEach(function(c){
  var o=node('announce.js',['--run',run,'--round',c[0],'--kind',c[1],'--to','seat-1','--read'].concat(c[2]===true?[]:[c[2]]));
  check(o.status===2&&/--read is sn or redflag/.test(o.stderr)&&!o.stdout,'--read '+c[2]+' on '+c[1]+' must be refused, got '+JSON.stringify(o.stdout+o.stderr));
});
var a5=node('announce.js',['--run',run,'--round','06-final','--kind','final','--to','seat-1,seat-2,seat-3','--rerate']);
check(a5.status===0&&a5.stdout==='Round 06 forming: the final reads to 3 seats (seat-1 Test Model, seat-2 gpt-oss, seat-3 qwen)'+WAIT+FIRST,'final reads never say rerate, got '+JSON.stringify(a5.stdout));
check(logOf(run).filter(function(e){return e.event==='round.announced';}).length===19,'every accepted announce logs one line');

// Refusals: exit 2, nothing logged.
var count=logOf(run).length;
[['bad kind',['--run',run,'--round','07-battle','--kind','rewrite','--to','seat-1']],
 ['unknown seat',['--run',run,'--round','07-battle','--kind','N','--to','seat-1,seat-9']],
 ['bad round',['--run',run,'--round','battle-7','--kind','N','--to','seat-1']],
 ['no --to',['--run',run,'--round','07-battle','--kind','N']],
 ['no --kind',['--run',run,'--round','07-battle','--to','seat-1']],
 ['no --round',['--run',run,'--kind','N','--to','seat-1']],
 ['no --run',['--round','07-battle','--kind','N','--to','seat-1']]].forEach(function(c){
  var r=node('announce.js',c[1]);
  check(r.status===2&&r.stdout===''&&/error:/.test(r.stderr),c[0]+': should exit 2 with a reason and print no line, got '+r.status+' '+JSON.stringify(r.stdout)+' '+r.stderr.slice(0,80));
});
check(logOf(run).length===count,'a refused announce logs nothing');
check(/seat-9/.test(node('announce.js',['--run',run,'--round','07-battle','--kind','N','--to','seat-9']).stderr),'the refusal names the unknown seat');

// The forming line names a rewrite (issue 228): with --prompt, the round's prompt files as the host
// cut them, a prompt that asks for a rewrite adds ", a rewrite asked" and rewrite true on the log
// line; a prompt that only describes the draft adds nothing; with no --prompt the line is as before.
fs.writeFileSync(path.join(proj,'ask.md'),'Rate it, then rewrite it.\n');
fs.writeFileSync(path.join(proj,'describe.md'),'Read this revised draft and rate it on a scale from 1–10, you cannot use 7.\n');
var w1=node('announce.js',['--run',run,'--round','12-battle','--kind','SN','--to','seat-1,seat-2,seat-3','--rerate','--prompt','ask.md']);
check(w1.status===0&&w1.stdout==='Round 12 forming: SN3 to 3 seats (seat-1 Test Model, seat-2 gpt-oss, seat-3 qwen), rerate, a rewrite asked'+WAIT,'a rewrite asked is named on the forming line: got '+JSON.stringify(w1.stdout)+' '+w1.stderr);
var le1=logOf(run).pop();
check(le1.event==='round.announced'&&le1.round==='12-battle'&&le1.rewrite===true&&le1.line+WAIT===w1.stdout,'round.announced carries rewrite true: got '+JSON.stringify(le1));
var w2=node('announce.js',['--run',run,'--round','13-battle','--kind','SN','--to','seat-1,seat-2,seat-3','--rerate','--prompt','describe.md']);
check(w2.status===0&&w2.stdout==='Round 13 forming: SN4 to 3 seats (seat-1 Test Model, seat-2 gpt-oss, seat-3 qwen), rerate'+WAIT,'a prompt that describes the draft names no rewrite: got '+JSON.stringify(w2.stdout)+' '+w2.stderr);
var le2=logOf(run).pop();
check(le2.round==='13-battle'&&le2.rewrite===false,'round.announced carries rewrite false: got '+JSON.stringify(le2));
var w3=node('announce.js',['--run',run,'--round','14-battle','--kind','seat','--to','seat-2,seat-3','--prompt','describe.md, ask.md']);
check(w3.status===0&&w3.stdout==='Round 14 forming: seat lines to 2 seats (seat-2 gpt-oss, seat-3 qwen), a rewrite asked'+WAIT,'one seat line of several asking is named, with no rerate: got '+JSON.stringify(w3.stdout)+' '+w3.stderr);
var w4=node('announce.js',['--run',run,'--round','15-final','--kind','final','--to','seat-1','--prompt','ask.md']);
check(w4.status===0&&w4.stdout.indexOf('rewrite')<0,'the final reads never name a rewrite: got '+JSON.stringify(w4.stdout));
var count2=logOf(run).length;
var w5=node('announce.js',['--run',run,'--round','16-battle','--kind','N','--to','seat-1','--prompt','nowhere.md']);
check(w5.status===2&&w5.stdout===''&&/nowhere\.md/.test(w5.stderr)&&logOf(run).length===count2,'a prompt file that is not there is refused by name, nothing logged: got '+w5.status+' '+w5.stderr.slice(0,120));
check(e1.rewrite===false,'with no --prompt the log line carries rewrite false: got '+JSON.stringify(e1));

// The per-seat line: check-answer.js with --run leads with the seat and the round.
fs.writeFileSync(path.join(run,'seats.json'),JSON.stringify({seats:sj.seats.slice(0,1)},null,2)+'\n');
var pk=node('packet.js',['--rate','--run',run,'--round','01-sparring','--seat','seat-1']);
check(pk.status===0,'packet.js failed: '+pk.stderr);
var ans=path.join(run,'rounds','01-sparring','seat-1.answer.md');
fs.writeFileSync(ans,'RATING: 8/10\nShips as is. The ask is in the first line.\n');
var c1=node('check-answer.js',[ans,'--run',run]);
check(c1.status===0&&c1.stdout.split('\n')[0]==='seat-1 Test Model finished round 01-sparring: OK rating 8/10, 12 words','per-seat line with --run: got '+JSON.stringify(c1.stdout.split('\n')[0]));
fs.writeFileSync(ans,'RATING: 7/10\nHedging.\n');
var c2=node('check-answer.js',[ans,'--run',run]);
check(c2.status===1&&/^seat-1 Test Model finished round 01-sparring: FAIL /.test(c2.stdout),'per-seat line on FAIL: got '+JSON.stringify(c2.stdout.split('\n')[0]));
var c3=node('check-answer.js',[ans]);
check(c3.status===1&&/^FAIL /.test(c3.stdout),'without --run the line is FAIL alone, got '+JSON.stringify(c3.stdout.split('\n')[0]));

fs.rmSync(proj,{recursive:true,force:true});
failures.forEach(function(f){console.log('FAIL '+f);});
console.log((failures.length?'announce_check: '+failures.length+' failure(s), ':'announce_check: all passed, ')+passes+' checks');
process.exit(failures.length?1:0);
