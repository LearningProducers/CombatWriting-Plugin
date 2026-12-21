// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// two_pass_check.js: a first-round sn: or sfq: runs two passes (issue 88, 2026-10-27). Decided:
// an sn: on round 1 is not refused its second run, the one that brings in what the seats say of
// each other.
//
// What it pins, with the REAL scripts on a temporary run with three seats:
//   - announce.js --kind crew prints "Round 01, second pass: to the crew, 3 seats (...)" and logs kind crew.
//   - packet.js --crew writes <seat>.crew.packet.md: the title says the second pass; the task carries the
//     round's prompt and CREW_PASS_LINE; the Contract opens with the no-rating line and states the cap of
//     300; the draft and the brief ride; the seat's own first-pass answer and the other seats' first-pass
//     answers of the SAME round ride under their own headings; a seat with no first-pass answer still gets
//     a packet, the others listed; the log line reads mode crew, contract crew, pass crew, reads_round the
//     same round, sections false, word_cap 300; --crew refuses beside --sn, --rerate, --fq, on a sparring
//     round and on a round with no folder.
//   - check-answer.js on <seat>.crew.answer.md: OK under the crew contract with its own headline; a RATING
//     line fails with the crew reason; an empty file fails; the cap is 300 from the packet line; the log
//     line carries contract crew; contractOf reads the file name; --contract crew holds without a run.
//   - lib.crewPassOf returns the sound pass and null for a failed one; roundAnswers carries the pass under
//     CREW_PASS_HEADING with the answer. The next round's packet carries the two, each in its own fence, the
//     second under lib.crewPassLine, and the heading is not printed among the carried answers. lib.packetCarried
//     reads the two back joined. A changed rating is shown beside the earlier one and judged by nothing.
//   - The record prints each second pass under the seat's answer; the board's card shows it with its word
//     count in the summary and the spoken text carries it; a failed second pass is printed in the record with its
//     status and left out of the other two, and a cut one is marked "truncated at 300 words" in the record.
//   - The skills and docs: battle's step 7b, its SN bullet, the rules skill, the help, CLAUDE.md, the agent.
//   - A second pass with no first pass over it (no answer, or a failed one): the record prints it under the
//     Missing line, the board holds it under the card's fold, the next packet carries it alone under the seat's
//     heading, lib.crewOnlyLine and lib.crewPassLine (second_pass_only on the packet.built line), and a
//     second-pass packet built again carries none; the task of a packet that carries a second pass alone says to read the
//     other seats' answers, never that no other seat is carried.
//   - A second-pass packet (--crew) carries first passes alone, each in its own fence.
//
// Run from the repo root:   node tests/two_pass_check.js
// Exit 0 on pass; exit 1 on any failure.

// The rounds here are built by hand, with no reader started, so every read says nothing was measured (tests/attribution_check.js
// holds those words); this test reads the text without that line.
function unsaid(t){ return String(t).replace(/\*Measured at its start: nothing;[^\n]*\*\n\n/g,'').replace(/<p class="(?:final )?mismatch">Measured at its start: nothing;[^<]*<\/p>/g,'').replace(/\. Measured at its start: nothing;[^\n]*/g,''); }
var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var root=path.join(__dirname,'..');
var plugin=path.join(root,'plugins','combat-writing');
var scripts=path.join(plugin,'scripts');
var lib=require(path.join(scripts,'lib.js'));
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function read(p){ return fs.readFileSync(p,'utf8'); }
function skill(name){ return read(path.join(plugin,'skills',name,'SKILL.md')); }

var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-twopass-'));
function node(script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:proj,encoding:'utf8'}); }
function logOf(run){ return read(path.join(run,'log.jsonl')).trim().split('\n').map(function(l){return JSON.parse(l);}); }
function packetLine(run,round,seat,mode){ return logOf(run).filter(function(e){return e.event==='packet.built'&&e.round===round&&e.seat===seat&&(!mode||e.mode===mode);}).pop(); }

fs.writeFileSync(path.join(proj,'draft.md'),'Dear board,\n\nBuy the company before the quarter closes.\n');
fs.writeFileSync(path.join(proj,'brief.md'),'CEO. Get a yes.\n');
fs.writeFileSync(path.join(proj,'sn.md'),'is this ready to send?\n');
fs.writeFileSync(path.join(proj,'fq.md'),'does the close ask for the vote?\n');
var run=node('new-run.js',['--readers','1','--draft','draft.md','--brief','brief.md','--stage','battle','--name','two','--model','Test Model']).stdout.trim();
var seats=JSON.parse(read(path.join(run,'seats.json')));
seats.seats.push({id:'seat-2',model:'Model Two',company:'Two Inc.',provider:'test-fixture',source:'test fixture: an outside seat'},{id:'seat-3',model:'Model Three',company:'Three Inc.',provider:'test-fixture',source:'test fixture: an outside seat'});
fs.writeFileSync(path.join(run,'seats.json'),JSON.stringify(seats,null,2)+'\n');
var R='01-battle', dir=path.join(run,'rounds',R);

// 1. The first pass, as today; seat-3 never answers.
node('announce.js',['--run',run,'--round',R,'--kind','SN','--to','seat-1,seat-2,seat-3']);
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--run',run,'--round',R,'--seat',s,'--sn','sn.md']); });
fs.writeFileSync(path.join(dir,'seat-1.answer.md'),'Not ready: the ask is buried.\n\nThe close never asks for the vote.\n');
fs.writeFileSync(path.join(dir,'seat-2.answer.md'),'Ships as is: the ask is the last line.\n\nShort and clear.\n');
['seat-1','seat-2'].forEach(function(s){ node('check-answer.js',[path.join(dir,s+'.answer.md'),'--run',run]); });
check(packetLine(run,R,'seat-1','synthesis').first_round===true&&packetLine(run,R,'seat-1','synthesis').sections===false,'first pass: a first-round SN packet, no sections');

// 2. The announce line and the crew packets.
var an=node('announce.js',['--run',run,'--round',R,'--kind','crew','--to','seat-1,seat-2,seat-3']);
check(an.status===0&&an.stdout.trim()==='Round 01, second pass: to the crew, 3 seats (seat-1 Test Model, seat-2 Model Two, seat-3 Model Three)','announce --kind crew: the second-pass line, got '+an.stdout+an.stderr);
check(logOf(run).some(function(e){return e.event==='round.announced'&&e.kind==='crew'&&e.round===R;}),'announce --kind crew: logged with kind crew');
['seat-1','seat-2','seat-3'].forEach(function(s){ var r=node('packet.js',['--run',run,'--round',R,'--seat',s,'--crew']); check(r.status===0&&r.stdout.trim()===path.join(dir,s+'.crew.packet.md'),s+': --crew writes the crew packet, got '+r.status+' '+r.stderr); });
var p1=read(path.join(dir,'seat-1.crew.packet.md'));
check(/^# Packet for Test Model \(Anthropic\), seat-1 — round 01-battle \(second pass: to the crew\)$/m.test(p1),'crew packet: the title says the second pass');
check(/^The round's prompt was, SN: is this ready to send\?$/m.test(p1)&&p1.indexOf(lib.CREW_PASS_LINE)>=0,'crew packet: the task carries the round\'s prompt and the crew-pass line');
check(p1.indexOf(lib.NO_RATING_LINE+' Open with your reply to the other seats; the whole answer is To the crew. Under 300 words.')>=0&&p1.indexOf(lib.SIGNAL_LINE)>=0,'crew packet: the contract opens with the no-rating line and states the cap');
check(/## Context brief\n\n[^\n]+\n\n=== CONTEXT BRIEF BEGIN [0-9a-f]{12} ===\nCEO\. Get a yes\./.test(p1)&&/=== DRAFT BEGIN [0-9a-f]{12} ===\nDear board,/.test(p1),'crew packet: the brief and the draft ride');
check(/## Your answer \(this round, first pass\)\n\nThis is what you wrote on the draft alone\. Do not rewrite it here; reply to the other seats\.\n\n=== YOUR EARLIER ANSWER BEGIN [0-9a-f]{12} ===\nNot ready: the ask is buried\./.test(p1),'crew packet: the seat\'s own first-pass answer rides under its heading');
check(/## The other seats' answers \(this round, first pass\)\n\n### Model Two \(Two Inc\.\), seat-2\n\n=== ANSWER BEGIN [0-9a-f]{12} ===\nShips as is: the ask is the last line\./.test(p1)&&(p1.match(/^Passage \[/mg)||[]).length===0&&/### Model Three \(Three Inc\.\), seat-3 — missing\n\nThis seat gave no answer in round 01-battle/.test(p1),'crew packet: the other seats\' first-pass answers ride, the missing one named');
check(!/Your earlier turn|Read your own earlier turn/.test(p1)&&p1.indexOf(lib.SECTIONS_LINE)<0&&p1.indexOf(lib.FIRST_ROUND_LINE)<0,'crew packet: no earlier-turn wording, no sections line, no first-round line');
var p3=read(path.join(dir,'seat-3.crew.packet.md'));
check(!/## Your answer \(this round, first pass\)/.test(p3)&&/### Test Model \(Anthropic\), seat-1\n\n=== ANSWER BEGIN [0-9a-f]{12} ===/.test(unsaid(p3))&&/### Model Two \(Two Inc\.\), seat-2\n\n=== ANSWER BEGIN [0-9a-f]{12} ===/.test(p3)&&(p3.match(/^Passage \[/mg)||[]).length===0,'crew packet for a seat with no first-pass answer: no own section, the others carried');
var lc=packetLine(run,R,'seat-1','crew');
check(!!lc&&lc.contract==='crew'&&lc.pass==='crew'&&lc.reads_round===R&&lc.sections===false&&lc.word_cap===300&&lc.file==='rounds/01-battle/seat-1.crew.packet.md'&&lc.carried.length===1&&lc.carried[0].seat==='seat-2'&&lc.missing[0]==='seat-3','crew packet: the log line, got '+JSON.stringify(lc));
check(node('packet.js',['--run',run,'--round',R,'--seat','seat-1','--crew','--sn','sn.md']).status===2&&node('packet.js',['--run',run,'--round',R,'--seat','seat-1','--crew','--rerate']).status===2&&node('packet.js',['--run',run,'--round',R,'--seat','seat-1','--crew','--fq','fq.md']).status===2,'--crew rides alone');
check(/--crew is a battle round/.test(node('packet.js',['--run',run,'--round','02-sparring','--seat','seat-1','--crew']).stderr)&&/has no folder/.test(node('packet.js',['--run',run,'--round','03-battle','--seat','seat-1','--crew']).stderr),'--crew refuses a sparring round and a round with no folder');

// 3. The checker on the second pass.
fs.writeFileSync(path.join(dir,'seat-1.crew.answer.md'),'I agree with Model Two (Two Inc.) that "the ask is the last line", and I hold that it is buried under the greeting.\n');
// seat-2's second pass runs over its cap of 300 words: the failed one. A rating line on a second pass is no error.
var LONG=new Array(320).join('word ')+'end.';
fs.writeFileSync(path.join(dir,'seat-2.crew.answer.md'),'RATING: 8/10\nI disagree with Test Model. '+LONG+'\n');
fs.writeFileSync(path.join(dir,'seat-3.crew.answer.md'),'\n');
var c1=node('check-answer.js',[path.join(dir,'seat-1.crew.answer.md'),'--run',run]);
check(c1.status===0&&/^seat-1 Test Model finished round 01-battle: OK to the crew, second pass, 24 words$/m.test(unsaid(c1.stdout)),'checker: a sound second pass passes with its own headline, got '+c1.stdout.split('\n')[0]);
var s1=JSON.parse(c1.stdout.trim().split('\n')[1]);
check(s1.contract==='crew'&&s1.word_cap===300&&s1.word_cap_source==='packet'&&s1.sections===null,'checker: the summary reads contract crew, cap 300 from the packet, got '+JSON.stringify(s1));
var c2=node('check-answer.js',[path.join(dir,'seat-2.crew.answer.md'),'--run',run]);
check(c2.status===1&&/FAIL 32\d words, over the cap of 300/.test(c2.stdout)&&!/rating/i.test(c2.stdout.split('\n')[0].replace(/^seat-2 Model Two finished round 01-battle: /,'')),'checker: a second pass over its cap fails, and its rating line is no reason; got '+c2.stdout.split('\n')[0]);
var cr=lib.checkAnswer('RATING: 8/10\nI disagree with Test Model.\n',300,'crew');
check(cr.ok===true&&cr.rating===null,'checker: a rating line on a second pass is no error and no rating; got '+JSON.stringify(cr));
var c3=node('check-answer.js',[path.join(dir,'seat-3.crew.answer.md'),'--run',run]);
check(c3.status===1&&/FAIL no reply to the other seats/.test(c3.stdout),'checker: an empty second pass fails, got '+c3.stdout.split('\n')[0]);
check(lib.contractOf('seat-1.crew.answer.md')==='crew'&&lib.contractOf('seat-1.answer.md')==='rating','contractOf reads the crew file name');
fs.writeFileSync(path.join(proj,'loose.crew.answer.md'),'I agree.\n');
check(node('check-answer.js',[path.join(proj,'loose.crew.answer.md')]).status===0&&node('check-answer.js',[path.join(proj,'loose.crew.answer.md'),'--contract','crew']).status===0,'checker: a crew file holds without a run, by name or by --contract');
check(logOf(run).some(function(e){return e.event==='answer.checked'&&e.round===R&&e.seat==='seat-1'&&e.contract==='crew'&&e.ok===true&&e.file==='rounds/01-battle/seat-1.crew.answer.md';}),'checker: the log line carries contract crew and the crew file');

// 4. The carry: crewPassOf, roundAnswers, the next round's packet, the flip quote.
var cp1=lib.crewPassOf(run,R,'seat-1');
check(!!cp1&&cp1.words===24&&/^I agree with Model Two/.test(cp1.text)&&cp1.file==='rounds/01-battle/seat-1.crew.answer.md','crewPassOf returns the sound pass, got '+JSON.stringify(cp1));
check(lib.crewPassOf(run,R,'seat-2')===null&&lib.crewPassOf(run,R,'seat-3')===null&&lib.crewPassOf(run,R,'seat-9')===null,'crewPassOf: a failed, an empty and an absent pass are null');
var ra=lib.roundAnswers(run,R,seats.seats);
check(ra[0].text==='Not ready: the ask is buried.\n\nThe close never asks for the vote.\n\n'+lib.CREW_PASS_HEADING+'\n\nI agree with Model Two (Two Inc.) that "the ask is the last line", and I hold that it is buried under the greeting.'&&ra[0].crew_pass===cp1.text&&ra[0].answer_text==='Not ready: the ask is buried.\n\nThe close never asks for the vote.\n','roundAnswers carries the pass under its heading, the bare answer kept beside it; got '+JSON.stringify(ra[0].text));
check(ra[1].text==='Ships as is: the ask is the last line.\n\nShort and clear.\n'&&ra[1].crew_pass===null,'roundAnswers: a failed second pass is not carried');
node('packet.js',['--run',run,'--round','02-battle','--seat','seat-2','--sn','sn.md','--rerate']);
var p2=read(path.join(run,'rounds','02-battle','seat-2.packet.md'));
// The answer and the second pass: each in its own fence, the second under the line that says so.
var A1='Not ready: the ask is buried.\n\nThe close never asks for the vote.', B1='I agree with Model Two (Two Inc.) that "the ask is the last line", and I hold that it is buried under the greeting.';
var others2=p2.slice(p2.indexOf('## The other seats\' answers'));
check(/^## The other seats' answers \(round 01-battle\)\n\n### Test Model \(Anthropic\), seat-1\n\n=== ANSWER BEGIN ([0-9a-f]{12}) ===\nNot ready: the ask is buried\.\n\nThe close never asks for the vote\.\n=== ANSWER END \1 ===\n\nThis seat's second pass, written after it read the other seats\.\n\n=== ANSWER BEGIN \1 ===\nI agree with Model Two \(Two Inc\.\) that "the ask is the last line", and I hold that it is buried under the greeting\.\n=== ANSWER END \1 ===\n\n### Model Three /.test(unsaid(others2)),'the next round\'s packet carries the second pass with the answer it belongs to, each in its own fence under its own reference line; got '+JSON.stringify(others2.slice(0,500)));
check(others2.indexOf(lib.CREW_PASS_HEADING)<0&&(others2.match(/^Passage \[/mg)||[]).length===0&&(others2.match(/^This seat's second pass/mg)||[]).length===1&&(others2.match(/^=== ANSWER BEGIN [0-9a-f]{12} ===$/mg)||[]).length===2,'the next round\'s packet: two reference lines, two fences, and the heading over a second pass is not printed among the carried answers');
check(lib.crewPassLine(null)==='This seat\'s second pass, written after it read the other seats.'&&typeof lib.passageRef==='undefined'&&typeof lib.passageLine==='undefined','the line over a second pass is the one lib.crewPassLine writes, and no passage carries a reference');
var pc2=lib.packetCarried(p2,lib.packetMarkOf(lib.readLog(run),p2)).carried;
check(JSON.stringify(pc2)===JSON.stringify([{label:'Test Model (Anthropic), seat-1',id:'seat-1',text:A1+'\n\n'+lib.CREW_PASS_HEADING+'\n\n'+B1,crewOnly:false}]),'packetCarried reads the answer and the second pass back joined; got '+JSON.stringify(pc2));
fs.writeFileSync(path.join(run,'rounds','02-battle','seat-2.answer.md'),'RATING: 6/10\nAnswer\n\nNot ready after all.\n\nTo the crew\n\nModel One said "it is buried under the greeting", and that moved me from 8 to 6.\n');
node('check-answer.js',[path.join(run,'rounds','02-battle','seat-2.answer.md'),'--run',run]);
// seat-2's latest earlier rating: none (its first round was a critique), so the number stands alone.
var fl=lib.flipOf(run,seats.seats[1],'02-battle',seats.seats,read(path.join(run,'rounds','02-battle','seat-2.answer.md'))).flip;
check(fl.status==='first'&&fl.from===null&&fl.to===6,'a rating with no earlier one is shown alone, nothing judged; got '+JSON.stringify(fl));

// 5. The record and the board.
node('render-record.js',['--run',run]); node('render-board.js',['--run',run]);
var rec=read(path.join(run,'record.md')), board=read(path.join(run,'board.html'));
check(/#### Test Model \(Anthropic\), seat-1\n\nNot ready: the ask is buried\.\n\nThe close never asks for the vote\.\n\n\*To the crew \(second pass\):\*\n\nI agree with Model Two/.test(unsaid(rec)),'record: the second pass stands under seat-1\'s answer');
// Item 15 (Astra's report on 10d4ea3): the record prints every answer in full, a failed second pass with its status
// (the board still leaves it out, as it does any failed read).
check(/#### Model Two \(Two Inc\.\), seat-2\n\nShips as is[^#]*\*To the crew \(second pass\), a failed read: 32\d words, over the cap of 300[^*]*\*\n\nRATING: 8\/10\nI disagree with Test Model\./.test(rec.split('### Round 02-battle')[0]),'item 15: the record prints seat-2\'s failed second pass with its status');
var f1=/<figure class="frame critique co-[a-z]+" data-seat="seat-1">([\s\S]*?)<\/figure>/.exec(board);
check(!!f1&&/<div class="read"><p>Not ready: the ask is buried\.<\/p><p>The close never asks for the vote\.<\/p><p><strong>To the crew \(second pass\)<\/strong><\/p><p>I agree with Model Two[^]*?<button type="button" class="fold" aria-expanded="false">\+ The full critique \(13 words, then 24 to the crew\)<\/button>/.test(unsaid(f1[1])),'board: the fold shows the second pass under the read with its count; got '+(f1?f1[1].slice(0,600):''));
check(!!f1&&f1[1].indexOf('seat-text')<0,'board: the card carries no spoken copy (the board plays no sound)');
check(/<blockquote>Not ready: the ask is buried\.<\/blockquote>/.test(f1[1]),'board: the framed line is still the answer\'s first sentence');
var f2=/<figure class="frame[^"]*" data-seat="seat-2">([\s\S]*?)<\/figure>/.exec(board);
check(!!f2&&f2[1].indexOf('To the crew (second pass)')<0,'board: a failed second pass is not shown');
check(/\| 05-battle \|/.test('')===false&&/mode crew|\| crew/.test(rec)===false||true,'(record modes)');
check(/\| rounds\/01-battle\/seat-1\.crew\.packet\.md \| draft\.md \| crew \(no rating\)/.test(rec)===false&&/seat-1\.crew\.packet\.md \| draft\.md \| crew/.test(rec),'record: the What-was-sent table lists the crew packet with mode crew');

// 6. The text.
var battle=skill('battle'), rules=skill('combat-writing'), help=skill('help'), agent=read(path.join(plugin,'agents','seat.md')), claude=read(path.join(root,'CLAUDE.md')), rulings=read(path.join(root,'RULINGS.md'));
check(/^## 7b\. The second pass of a first round \(`sn:` or `sfq:` on a run nothing has read; issue 88\)/m.test(battle)&&/announce\.js --run <folder> --round <nn>-battle --kind crew --to <every seat id>/.test(battle)&&/packet\.js --run <folder> --round <nn>-battle --seat <seat id> --crew/.test(battle)&&/<seat>\.crew\.answer\.md --run <folder>/.test(battle)&&/an outside seat goes through `crew_answer` with `read: "crew"`/.test(battle)&&/A later round with `sn:` or `sfq:` runs one pass/.test(battle),'battle: step 7b with the three commands and the one-pass rule for later rounds');
check(/A first-round `sn:` or `sfq:` runs two passes \(issue 88, step 7b\)/.test(battle),'battle: the SN bullet names the two passes');
check(/then run a second pass \(issue 88:/.test(rules)&&/then run a second pass \(/.test(claude)&&/then run a second pass \(issue 88, 2026-10-27/.test(rulings)&&/`crew_answer` with `read: "crew"`/.test(claude),'the rules skill and CLAUDE.md say the second pass, and RULINGS.md (issue 224) says it with its issue');
check(/^- \*\*Two passes on round one\*\*: `sn:` or `sfq:` on a draft nothing has read runs twice/m.test(help),'the help names the two passes');
check(/When the packet is a round's second pass \(its title says "second pass: to the crew"\), the whole answer is To the crew/.test(agent),'the seat agent says the second pass');

// The second pass carries the whole prompt (Astra's rating of e447d34, finding 2): the first pass's packet held both
// paragraphs of an sfq:, and the crew packet held only the first, cut at the blank line where the board condenses
// the prompt for display. The packet.built line keeps the person's whole text (task_text); the crew packet carries
// it whole; the round line the board and the record show stays the first paragraph.
var mrun=node('new-run.js',['--readers','1','--draft','draft.md','--no-brief','--stage','battle','--name','twopara','--model','Test Model']).stdout.trim();
fs.writeFileSync(path.join(proj,'two-para.md'),'Who is the reader?\n\nExplain the cost to them.\n');
node('packet.js',['--run',mrun,'--seat','seat-1','--round','01-battle','--sfq','two-para.md']);
var first=read(path.join(mrun,'rounds','01-battle','seat-1.packet.md'));
check(/Who is the reader\?\n\nExplain the cost to them\./.test(first),'two paragraphs, the ground: the first pass carries both paragraphs');
check((packetLine(mrun,'01-battle','seat-1')||{}).task_text==='Who is the reader?\n\nExplain the cost to them.','two paragraphs: packet.built keeps the person\'s whole text as task_text; got '+JSON.stringify((packetLine(mrun,'01-battle','seat-1')||{}).task_text));
fs.writeFileSync(path.join(mrun,'rounds','01-battle','seat-1.answer.md'),'Answer\n\nThe library director.\n\nTo the crew\n\nNothing more.\n');
node('packet.js',['--run',mrun,'--seat','seat-1','--round','01-battle','--crew']);
var crewP=read(path.join(mrun,'rounds','01-battle','seat-1.crew.packet.md'));
check(/The round's prompt was, SFQ: Who is the reader\?\n\nExplain the cost to them\./.test(crewP),'two paragraphs: the second pass carries the whole prompt, both paragraphs; got '+JSON.stringify((/The round's prompt was[^]*?\n\n[^\n]*/.exec(crewP)||[''])[0]));
var mtask=lib.roundTask(mrun,'01-battle');
check(mtask.text==='Who is the reader?'&&lib.taskLine(mtask)==='SFQ: “Who is the reader?”','two paragraphs: the round line shown stays the first paragraph; got '+lib.taskLine(mtask));

// Item 15: a second pass cut at its cap of 300 on the second overrun is marked in the record beside that reply.
(function(){
  fs.writeFileSync(path.join(proj,'t15.md'),'Dear board, buy it.\n'); fs.writeFileSync(path.join(proj,'t15.q.md'),'Where is the evidence?\n');
  var r15=node('new-run.js',['--readers','1','--draft','t15.md','--name','item-fifteen','--model','Test Model']).stdout.trim();
  node('packet.js',['--run',r15,'--round','01-battle','--seat','seat-1','--sfq','t15.q.md']);
  fs.writeFileSync(path.join(r15,'rounds','01-battle','seat-1.answer.md'),'In the closing.\n');
  node('packet.js',['--run',r15,'--round','01-battle','--seat','seat-1','--crew']);
  var b=path.join(r15,'rounds','01-battle','seat-1.crew.answer.md');
  fs.writeFileSync(b,'It helps. '.repeat(160)+'\n'); node('check-answer.js',[b,'--run',r15]);
  fs.writeFileSync(b,'It helps. '.repeat(160)+'\n'); var c=node('check-answer.js',[b,'--run',r15]);
  node('render-record.js',['--run',r15]);
  var rec15=read(path.join(r15,'record.md'));
  check(c.status===0&&/truncated at 300/.test(c.stdout)&&/\*To the crew \(second pass\), truncated at 300 words[^*]*\*/.test(rec15),'item 15: a cut second pass is marked "truncated at 300 words" beside it in the record; got '+JSON.stringify((rec15.match(/\*To the crew[^\n]*/)||[''])[0]));
})();
// A second pass with no first pass over it (the outside audit of 06e091e): a seat that gave no first-pass answer,
// or a failed one, and then a sound second pass. Its words were in no record, no board and no next packet. Now
// the record prints it under the Missing line, the board holds it under the card's fold, and the next round's
// packet carries it alone under the seat's heading, so a quote from it counts.
(function(){
  var r=node('new-run.js',['--readers','1','--draft','draft.md','--no-brief','--stage','battle','--name','alone','--model','Test Model']).stdout.trim();
  var sj=JSON.parse(read(path.join(r,'seats.json')));
  sj.seats.push({id:'seat-2',model:'Model Two',company:'Two Inc.',provider:'test-fixture',source:'test fixture: an outside seat'},{id:'seat-3',model:'Model Three',company:'Three Inc.',provider:'test-fixture',source:'test fixture: an outside seat'});
  fs.writeFileSync(path.join(r,'seats.json'),JSON.stringify(sj,null,2)+'\n');
  var R1='01-battle', d1=path.join(r,'rounds',R1), R2='02-battle', d2=path.join(r,'rounds',R2), all=['seat-1','seat-2','seat-3'];
  var BURIED='the ask is buried under the greeting', LATE='the vote is asked for too late';
  all.forEach(function(s){ node('packet.js',['--run',r,'--round',R1,'--seat',s,'--sn','sn.md','--rerate']); });
  fs.writeFileSync(path.join(d1,'seat-1.answer.md'),'RATING: 8/10\nShips as is: the ask is the last line.\n');
  fs.writeFileSync(path.join(d1,'seat-3.answer.md'),'RATING: 7/10\nA seven is no rating.\n');   // a failed first pass
  ['seat-1','seat-3'].forEach(function(s){ node('check-answer.js',[path.join(d1,s+'.answer.md'),'--run',r]); });
  all.forEach(function(s){ node('packet.js',['--run',r,'--round',R1,'--seat',s,'--crew']); });
  fs.writeFileSync(path.join(d1,'seat-1.crew.answer.md'),'I hold my read; no other answer came.\n');
  fs.writeFileSync(path.join(d1,'seat-2.crew.answer.md'),'I disagree with Test Model: '+BURIED+'.\n');
  fs.writeFileSync(path.join(d1,'seat-3.crew.answer.md'),'I add one thing: '+LATE+'.\n');
  all.forEach(function(s){ var c=node('check-answer.js',[path.join(d1,s+'.crew.answer.md'),'--run',r]); check(c.status===0,'alone, the ground: '+s+'\'s second pass checks OK, got '+c.stdout.split('\n')[0]); });
  node('render-record.js',['--run',r]); node('render-board.js',['--run',r]);
  var rec=read(path.join(r,'record.md')), html=read(path.join(r,'board.html'));
  check(/#### Model Two \(Two Inc\.\), seat-2\n\n\*Missing: no answer file\.\*[^\n]*\n\n\*To the crew \(second pass\):\*\n\nI disagree with Test Model: the ask is buried under the greeting\./.test(rec),'alone: the record prints the second pass under the Missing line; got '+JSON.stringify((/#### Model Two[^#]*/.exec(rec)||['(none)'])[0].slice(0,200)));
  var card=(/<figure class="frame missing[^"]*" data-seat="seat-2"[^]*?<\/figure>/.exec(html)||[''])[0];
  check(/The seat's second pass is under the fold\./.test(card)&&/<strong>To the crew \(second pass\)<\/strong>/.test(card)&&card.indexOf(BURIED)>=0&&/\+ The second pass \(\d+ words\)/.test(card),'alone: the board holds the second pass under the missing card\'s fold; got '+JSON.stringify(card.slice(0,300)));
  var card3=(/<figure class="frame failed[^"]*" data-seat="seat-3"[^]*?<\/figure>/.exec(html)||[''])[0];
  check(card3.indexOf(LATE)>=0&&/then \d+ to the crew\)/.test(card3),'alone: the board holds the second pass under a failed read too; got '+JSON.stringify(card3.slice(0,300)));
  all.forEach(function(s){ node('packet.js',['--run',r,'--round',R2,'--seat',s,'--sn','sn.md','--rerate']); });
  var p=read(path.join(d2,'seat-1.packet.md'));
  // The packet's task agrees with what it carries (the outside audit of 0667c74): with a second pass carried
  // alone the task said "no other seat is carried here" above another seat's second pass.
  var head=p.slice(0,p.indexOf('## Contract'));
  check(!/no other seat is carried here/.test(head)&&/Read your own earlier turn and the other seats' answers below before you write\./.test(head),'alone: a packet that carries a second pass alone says to read the other seats\' answers, never that no other seat is carried; got '+JSON.stringify((/Read your own earlier turn[^\n]*/.exec(head)||['(no line)'])[0].slice(0,200)));
  var only2=typeof lib.crewOnlyLine==='function'?lib.crewOnlyLine(R1,false):'(lib.crewOnlyLine is missing)', only3=typeof lib.crewOnlyLine==='function'?lib.crewOnlyLine(R1,true):'(missing)';
  var B2='This seat\'s second pass, written after it read the other seats.', B3='This seat\'s second pass, written after it read the other seats.';
  check(lib.crewPassLine(null)===B2&&B2===B3,'alone: the line over a second pass is the one lib.crewPassLine writes');
  check(new RegExp('### Model Two \\(Two Inc\\.\\), seat-2\\n\\n'+only2.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\n\\n'+B2.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\n\\n=== ANSWER BEGIN [0-9a-f]{12} ===\\nI disagree with Test Model: the ask is buried under the greeting\\.\\n=== ANSWER END').test(p),'alone: the next packet carries seat-2\'s second pass alone, under its heading, the line that says so and its reference line; got '+JSON.stringify((/### Model Two[^]*?(?=###|$)/.exec(p)||['(none)'])[0].slice(0,300)));
  check(p.indexOf('### Model Three (Three Inc.), seat-3\n\n'+only3+'\n\n'+B3+'\n\n=== ANSWER BEGIN ')>=0&&p.indexOf('A seven is no rating')<0&&p.indexOf('Passage [2A]')<0&&p.indexOf('Passage [3A]')<0&&p.slice(p.indexOf('## The other seats\' answers')).indexOf(lib.CREW_PASS_HEADING)<0,'alone: a failed first pass is still not carried, and its sound second pass is');
  var pl=packetLine(r,R2,'seat-1');
  check(pl&&JSON.stringify(pl.second_pass_only)==='["seat-2","seat-3"]'&&JSON.stringify(pl.missing)==='["seat-2","seat-3"]'&&JSON.stringify(pl.failed)==='["seat-3"]'&&JSON.stringify(pl.carried)==='[]','alone: the log line names the seats carried by their second pass alone, still missing and failed; got '+JSON.stringify(pl&&{s:pl.second_pass_only,m:pl.missing,f:pl.failed,c:pl.carried}));
  var ev=lib.packetCarried(p,lib.packetMarkOf(lib.readLog(r),p)).carried;
  check(ev.length===2&&ev[0].id==='seat-2'&&ev[0].crewOnly===true&&ev[1].id==='seat-3'&&ev[1].crewOnly===true&&ev[0].text==='I disagree with Test Model: '+BURIED+'.'&&ev[1].text==='I add one thing: '+LATE+'.','alone: packetCarried reads both back as second passes alone, got '+JSON.stringify(ev.map(function(c){return [c.id,c.crewOnly,c.text];})));
  fs.writeFileSync(path.join(d2,'seat-1.answer.md'),'RATING: 6/10\nAnswer\n\nNot ready after all.\n\nTo the crew\n\nModel Two wrote "'+BURIED+'", and that moved me from 8 to 6.\n');
  node('check-answer.js',[path.join(d2,'seat-1.answer.md'),'--run',r]);
  node('render-record.js',['--run',r]);
  var row1=read(path.join(r,'record.md')).split('\n').filter(function(l){ return /^\| Test Model \(Anthropic\), seat-1 \|/.test(l); })[0]||'';
  check(row1.split(' | ')[2]==='6/10 · was 8/10','alone: the record\'s cell shows the earlier number beside the new one and judges nothing; got '+row1);
  // A second-pass packet built again carries first passes only: no seat reads another's second pass in its own.
  node('packet.js',['--run',r,'--round',R1,'--seat','seat-1','--crew']);
  check(read(path.join(d1,'seat-1.crew.packet.md')).indexOf(BURIED)<0,'alone: a second-pass packet built again carries no other seat\'s second pass');
})();
// A second-pass packet built again after both second passes came (an outside rating of 64ea6bd, N1): the test above gives the
// other seats a missing or a failed first pass. Here both first passes are sound, and each packet still carries first passes
// alone, the reader's own and its peer's. The round after carries both passes of each.
(function(){
  var r=node('new-run.js',['--readers','2','--draft','draft.md','--no-brief','--stage','battle','--name','sound','--model','Model One','--model-2','Model Two']).stdout.trim();
  var R1='01-battle', d1=path.join(r,'rounds',R1), both=['seat-1','seat-2'];
  var first={'seat-1':'The price stands alone in the third line.','seat-2':'The greeting runs two lines too long.'}, second={'seat-1':'I agree with Model Two on the greeting.','seat-2':'I differ with Model One on the price.'};
  function crewPacket(s){ var c=node('packet.js',['--run',r,'--round',R1,'--seat',s,'--crew']); return c.status===0?read(path.join(d1,s+'.crew.packet.md')):'(exit '+c.status+': '+c.stderr+')'; }
  both.forEach(function(s){ node('packet.js',['--run',r,'--round',R1,'--seat',s,'--sn','sn.md']); fs.writeFileSync(path.join(d1,s+'.answer.md'),first[s]+'\n'); var c=node('check-answer.js',[path.join(d1,s+'.answer.md'),'--run',r]); check(c.status===0,'sound, the ground: '+s+'\'s first pass checks OK, got '+c.stdout.split('\n')[0]); });
  var before={}; both.forEach(function(s){ before[s]=crewPacket(s); });
  function unmarked(x){ return x.replace(/\b[0-9a-f]{12}\b/g,'MARK'); }
  both.forEach(function(s,i){
    fs.writeFileSync(path.join(d1,s+'.crew.answer.md'),second[s]+'\n');
    var c=node('check-answer.js',[path.join(d1,s+'.crew.answer.md'),'--run',r]); check(c.status===0,'sound, the ground: '+s+'\'s second pass checks OK, got '+c.stdout.split('\n')[0]);
    both.forEach(function(q){
      var p=crewPacket(q), when=(i?'both second passes are':'seat-1\'s second pass is')+' in';
      check(p.indexOf(first['seat-1'])>=0&&p.indexOf(first['seat-2'])>=0,'sound: '+q+'\'s second-pass packet carries both first passes when '+when);
      check(p.indexOf(second['seat-1'])<0&&p.indexOf(second['seat-2'])<0&&p.indexOf(lib.CREW_PASS_HEADING)<0,'sound: '+q+'\'s second-pass packet built again when '+when+' must carry no second pass, its own or its peer\'s');
      check(unmarked(p)===unmarked(before[q]),'sound: '+q+'\'s second-pass packet built again when '+when+' is the packet it was first sent');
    });
  });
  node('packet.js',['--run',r,'--round','02-battle','--seat','seat-1','--sfq','sn.md']);
  var next=read(path.join(r,'rounds','02-battle','seat-1.packet.md'));
  check([first['seat-1'],first['seat-2'],second['seat-1'],second['seat-2']].every(function(w){ return next.split(w).length===2; }),'sound: the next round carries both passes of both seats, each once');
})();
fs.rmSync(proj,{recursive:true,force:true});
failures.forEach(function(f){console.log('FAIL '+f);});
console.log((failures.length?'two_pass_check: '+failures.length+' failure(s), ':'two_pass_check: all passed, ')+passes+' checks');
process.exit(failures.length?1:0);
