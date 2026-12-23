// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// rewrite_check.js: the Contract follows the prompt (issue 103, 2026-10-27). Decided: a seat
// answers what the prompt asks, a question with its answer, and does not open on a verdict of the
// draft; and a prompt that asks for a rewrite gets the rewrite, with a short rationale and a reply
// to the crew after it.
//
// What it pins, with the REAL scripts in a temporary run:
//   - packet.js: an N that asks for a rewrite carries REWRITE_LINE and no verdict sentence (prompted
//     and rewrite true on the packet.built line); a sharing SFQ with a question carries the prompted
//     sections line and PROMPT_FIRST_LINE; the same with --rerate puts the rating line first, then the
//     prompted sections line and the rewrite line; a plain sharing round with no prompt keeps the
//     sections line and the critique sentence. No packet asks for a verdict.
//   - lib: asksRewrite reads an order and never a description (issue 228: the eight prompts of the
//     issue's comment, on the function and on real packets); rewriteOf cuts the fence; rewriteReasons names a missing
//     fence, an empty one and text before it (the rating line allowed, and ignored where none was asked);
//     verdictLine frames a rewrite by its opening with the greeting line skipped.
//   - check-answer.js: an answer with no fence on a rewrite round FAILs the first check and is noted
//     on the second; a fenced answer is OK with rewrite true on the log line.
//   - An empty fence is no rewrite: lib.hasRewrite, the checker's rewrite false, and the state, the
//     board's badge and cell and the record marking a missing or empty rewrite "no rewrite".
//   - render-board.js: the Rewrite badge, the opening framed, the whole rewrite under the frame.
//   - The add-on: the two mirrored lines equal the plugin's; packetRules reads rewrite and
//     verdict_first; the server's system line says the fence.
//   - A rewrite has room (card 625, row W1-4): when a rewrite is asked the packet's cap is the draft's words plus the room
//     the rest of the answer takes, never under the round's own cap; a full rewrite of a long draft passes its first check
//     and stands on the record whole; with no rewrite asked, and for a short draft, the cap is what it was.
//   - The text: the seat agent, the battle, rules and help skills, CLAUDE.md.
//
// Run from the repo root:   node tests/rewrite_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var root=path.join(__dirname,'..');
var plugin=path.join(root,'plugins','combat-writing');
var scripts=path.join(plugin,'scripts');
var lib=require(path.join(scripts,'lib.js'));
var crewLib=require(path.join(root,'plugins','combat-writing-crew','crew-lib.js'));
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function read(p){ return fs.readFileSync(p,'utf8'); }
function skill(name){ return read(path.join(plugin,'skills',name,'SKILL.md')); }

var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-rewrite-'));
function node(script,args){ if(script==='packet.js'&&args.indexOf('--session-model')<0)args=args.concat(['--session-model','Test Model']); // the session stays on its model
  return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:proj,encoding:'utf8',timeout:20000}); } // a script that hangs is stopped and fails its check
function logOf(run){ return read(path.join(run,'log.jsonl')).trim().split('\n').map(function(l){return JSON.parse(l);}); }
function packetLine(run,round,seat){ return logOf(run).filter(function(e){return e.event==='packet.built'&&e.round===round&&e.seat===seat;}).pop(); }
function contractOf(packetPath){ var t=read(packetPath); return t.slice(t.indexOf('## Contract'),t.indexOf('## The draft')>0?t.indexOf('## The draft'):undefined); }
function write(p,t){ fs.writeFileSync(p,t); }

fs.writeFileSync(path.join(proj,'draft.md'),'Dana,\n\nBuy the company before the quarter closes.\n');
var mk=node('new-run.js',['--draft','draft.md','--name','rewrite','--stage','battle','--no-brief','--model','Test Model']);
check(mk.status===0,'new-run: '+mk.stderr);
var run=mk.stdout.trim();
var sj=JSON.parse(read(path.join(run,'seats.json')));
sj.seats.push({id:'seat-2',model:'openai/gpt-oss-120b',company:'OpenAI',served_by:'Groq',provider:'groq',slot:'groq-a',source:'test fixture'});
sj.seats.push({id:'seat-3',model:'qwen/qwen3.8-27b',company:'Alibaba',served_by:'Groq',provider:'groq',slot:'groq-b',source:'test fixture'});
write(path.join(run,'seats.json'),JSON.stringify(sj,null,2)+'\n');

// 1. The verbs that ask.
check(lib.asksRewrite('Rewrite my most recent revision applying your critique to make it ready to send.')&&lib.asksRewrite('redraft the close')&&lib.asksRewrite('Please re-write it')&&lib.asksRewrite('write it tighter')&&lib.asksRewrite('Revise the ask.'),'asksRewrite: the rewrite words');
check(!lib.asksRewrite('Who was Queen Elizabeth?')&&!lib.asksRewrite('Is this ready to send?')&&!lib.asksRewrite("the writer's voice is off")&&!lib.asksRewrite(''),'asksRewrite: a question, a judgment and a near word are not a rewrite');

// 2. An N that asks for a rewrite: the rewrite line, no verdict sentence, no sections (a first round).
write(path.join(proj,'n.md'),'Rewrite the close so it asks for the vote.\n');
['seat-1','seat-2','seat-3'].forEach(function(s){ var r=node('packet.js',['--run',run,'--round','01-battle','--seat',s,'--n','n.md']); check(r.status===0,'01-battle packet '+s+': '+r.stderr); });
var p1=contractOf(path.join(run,'rounds','01-battle','seat-1.packet.md'));
var l1=packetLine(run,'01-battle','seat-1');
check(p1.indexOf(lib.REWRITE_LINE+' Under 500 words.')>=0&&p1.indexOf(lib.NO_RATING_LINE)>=0&&!/your verdict on the draft/.test(p1)&&p1.indexOf(lib.PROMPT_FIRST_LINE)<0&&p1.indexOf(lib.SECTIONS_LINE)<0,'rewrite N: the rewrite line in the Contract, no verdict sentence, no sections; got '+p1.slice(0,300));
check(l1.prompted===true&&l1.rewrite===true&&l1.sections===false,'rewrite N: prompted and rewrite true on the packet line: '+JSON.stringify({prompted:l1.prompted,rewrite:l1.rewrite,sections:l1.sections}));
check(lib.rewriteSent(run,'01-battle',path.join(run,'rounds','01-battle','seat-1.answer.md'))===true,'rewriteSent reads the packet line');

// 3. The fence: rewriteOf, rewriteReasons, verdictLine.
var fenced='=== REWRITE BEGIN ===\nDana,\n\nVote yes before Friday: the deal dies at the quarter close.\n\nThe rest holds.\n=== REWRITE END ===\n\nThe old close never asked for the vote; this one does in its first line.\n';
var rw=lib.rewriteOf(fenced);
check(!!rw&&rw.text==='Dana,\n\nVote yes before Friday: the deal dies at the quarter close.\n\nThe rest holds.'&&rw.begin_at===0&&rw.end_at===6,'rewriteOf cuts the fence: '+JSON.stringify(rw));
check(lib.rewriteOf('No fence here.\n')===null&&!!lib.rewriteOf('**=== REWRITE BEGIN ===**\nx\n`=== REWRITE END ===`\n'),'rewriteOf: none without the fence; markdown marks around a fence line are dropped');
check(lib.rewriteReasons(fenced,'critique').length===0,'rewriteReasons: a fenced answer has none');
check(/^no rewrite: the task asked for one/.test(lib.rewriteReasons('Not ready. Here is my view.\n','critique')[0]),'rewriteReasons: no fence');
check(lib.rewriteReasons('=== REWRITE BEGIN ===\n\n=== REWRITE END ===\nwhy\n','critique')[0]==='the rewrite fence is empty','rewriteReasons: empty fence');
check(lib.rewriteReasons('Not ready as written.\n\n'+fenced,'critique')[0]==='text before the rewrite: nothing goes before it; the rewrite opens the answer','rewriteReasons: a verdict before the fence on an unrated round');
check(lib.rewriteReasons('RATING: 8/10\n'+fenced,'rating').length===0&&lib.rewriteReasons('RATING: 8/10\nShips with this.\n'+fenced,'rating')[0]==='text before the rewrite: only the rating line goes before it','rewriteReasons: the rating line allowed when rated, nothing more');
check(lib.rewriteReasons('RATING: 8/10\n'+fenced,'critique').length===0,'rewriteReasons: a RATING line where none was asked is ignored, not text before the rewrite');
check(lib.rewriteReasons('RATING: 8/10\nAnswer\n'+fenced+'To the crew\nx\n','rating').length===0&&lib.rewriteReasons('RATING: 8/10\nAnswer\nShips with this.\n'+fenced+'To the crew\nx\n','rating').length===1,'rewriteReasons: with the labels, the rewrite opens the Answer');
check(lib.verdictLine(fenced,'critique')==='Vote yes before Friday: the deal dies at the quarter close.','verdictLine frames the rewrite by its opening, the greeting skipped; got '+JSON.stringify(lib.verdictLine(fenced,'critique')));

// 4. The checker: no fence fails once, noted on the second check; a fenced answer is OK.
var f1=path.join(run,'rounds','01-battle','seat-1.answer.md');
write(f1,'Not ready as written. The close pleads instead of asking.\n');
var k1=node('check-answer.js',[f1,'--run',run]);
check(k1.status===1&&/"reasons":\["no rewrite: the task asked for one/.test(k1.stdout),'first check without the fence fails with the reason; got '+k1.stdout.split('\n')[0]);
var k2=node('check-answer.js',[f1,'--run',run]);
var c2=logOf(run).filter(function(e){return e.event==='answer.checked'&&e.round==='01-battle'&&e.seat==='seat-1';}).pop();
check(k2.status===0&&c2.ok===true&&c2.rewrite===false&&c2.section_notes.length===1&&/^no rewrite/.test(c2.section_notes[0]),'second check accepts and notes the missing fence; got '+JSON.stringify({status:k2.status,ok:c2.ok,rewrite:c2.rewrite,notes:c2.section_notes}));
var f2=path.join(run,'rounds','01-battle','seat-2.answer.md');
write(f2,fenced);
var k3=node('check-answer.js',[f2,'--run',run]);
var c3=logOf(run).filter(function(e){return e.event==='answer.checked'&&e.round==='01-battle'&&e.seat==='seat-2';}).pop();
check(k3.status===0&&c3.ok===true&&c3.rewrite===true&&c3.section_notes.length===0,'a fenced answer is OK with rewrite true; got '+JSON.stringify({status:k3.status,rewrite:c3.rewrite,notes:c3.section_notes}));
var k4=node('check-answer.js',[path.join(proj,'loose.md'),'--contract','critique','--rewrite']);
check(k4.status===2||k4.status===1,'--rewrite without a run holds the fence (a missing file or a missing fence fails): status '+k4.status);

// 5. The board: the badge, the framed opening, the whole rewrite under the frame.
var rb=node('render-board.js',['--run',run]);
check(rb.status===0,'render-board: '+rb.stderr);
var html=read(path.join(run,'board.html'));
var fr2=/<figure class="frame[^"]*" data-seat="seat-2">([^]*?)<\/figure>/.exec(html);
check(!!fr2&&/<span class="badge critique">Rewrite<\/span>/.test(fr2[1]),'board: seat-2 carries the Rewrite badge; got '+(fr2?fr2[1].slice(0,200):'no frame'));
check(!!fr2&&/<blockquote>Vote yes before Friday: the deal dies at the quarter close\.<\/blockquote>/.test(fr2[1]),'board: the frame quotes the rewrite\'s opening');
check(!!fr2&&/<div class="read rewrite"><p class="meta">The rewrite, in full:<\/p>[^]*?Vote yes before Friday[^]*?The rest holds\.[^]*?<\/div>/.test(fr2[1]),'board: the whole rewrite sits under the frame');
var fr1=/<figure class="frame[^"]*" data-seat="seat-1">([^]*?)<\/figure>/.exec(html);
check(!!fr1&&/<span class="badge critique">Critique<span class="mark">no rewrite<\/span><\/span>/.test(fr1[1])&&fr1[1].indexOf('read rewrite')<0,'board: a seat that gave no rewrite keeps the critique badge, marked no rewrite, and no rewrite block; got '+(fr1?(/<span class="badge[^]*?<\/span><\/span>|<span class="badge[^]*?<\/span>/.exec(fr1[1])||[''])[0]:'no frame'));
// A rewrite asked and not given is shown as missing (card 625): the second check accepts the read, and the
// mark says the rewrite is not there, on the scoreboard cell and in the state, never on a seat that gave one.
var st5=lib.runState(run), cells5=st5.rounds.filter(function(r){return r.round==='01-battle';})[0];
var cell1=cells5&&cells5.cells?cells5.cells['seat-1']:null, cell2=cells5&&cells5.cells?cells5.cells['seat-2']:null;
check(!!cell1&&cell1.rewrite_missing===true&&/no rewrite/.test(cell1.mark)&&!!cell2&&cell2.rewrite_missing===false&&!/no rewrite/.test(cell2.mark),'state: the cell of a seat that gave no rewrite carries rewrite_missing and the mark; got '+JSON.stringify(cell1&&{m:cell1.rewrite_missing,mark:cell1.mark})+' '+JSON.stringify(cell2&&{m:cell2.rewrite_missing,mark:cell2.mark}));
check(/<td class="num critique"><span class="critique"[^>]*>critique<\/span><br><span class="mark">no rewrite<\/span><\/td>/.test(html),'board: the scoreboard cell of the seat with no rewrite says no rewrite');
check(lib.SCOREBOARD_LEGEND.indexOf('No rewrite means the task asked for a rewrite and the answer holds none.')>=0,'the legend says what the no rewrite mark means');
check(node('render-record.js',['--run',run]).status===0&&/\| critique · no rewrite \|/.test(read(path.join(run,'record.md')))&&(read(path.join(run,'record.md')).match(/no rewrite/g)||[]).length===1,'record: the scoreboard cell of the seat with no rewrite says no rewrite, once');
// The phrase the badge and the round line carried is gone from the page (issue 189).
check(html.indexOf('no rating asked')<0,'board: no "no rating asked" anywhere on the page');
// The fence lines leave the page (issue 108): not in the fold.
var fold2=(/<div class="full"><div class="read">[^]*?<button type="button" class="fold" aria-expanded="false">\+ The full[^]*?<\/button><\/div>/.exec(fr2[1])||[''])[0];
check(fold2.length>0&&fold2.indexOf('REWRITE BEGIN')<0&&fold2.indexOf('REWRITE END')<0&&!/Vote yes before Friday/.test(fold2),'board: the read on the card carries the critique without the rewrite\'s lines or its fences; the rewrite block above is the one copy (Part 118)');
var fa=read(path.join(run,'rounds','01-battle','seat-2.answer.md'));
check(fa.indexOf(lib.REWRITE_BEGIN)>=0&&fa.indexOf(lib.REWRITE_END)>=0,'the file keeps the fence lines for the checker');

// 6. A sharing SFQ with a question: the prompted sections line and the prompt-first line, no verdict clause.
write(path.join(run,'rounds','01-battle','seat-3.answer.md'),fenced);
write(path.join(proj,'q.md'),'Who was Queen Elizabeth?\n');
['seat-1','seat-2','seat-3'].forEach(function(s){ var r=node('packet.js',['--run',run,'--round','02-battle','--seat',s,'--sfq','q.md']); check(r.status===0,'02-battle packet '+s+': '+r.stderr); });
var p2=contractOf(path.join(run,'rounds','02-battle','seat-1.packet.md')), l2=packetLine(run,'02-battle','seat-1');
check(p2.indexOf(lib.SECTIONS_LINE_PROMPTED+' '+lib.PROMPT_FIRST_LINE+' Under 600 words in all.')>=0&&p2.indexOf(lib.SECTIONS_LINE)<0&&!/verdict line first/.test(p2)&&!/your verdict on the draft/.test(p2)&&p2.indexOf(lib.REWRITE_LINE)<0,'question SFQ: the prompted sections line and the prompt-first line, no verdict; got '+p2.slice(0,400));
check(l2.prompted===true&&l2.rewrite===false&&l2.sections===true,'question SFQ: prompted, no rewrite, sections on the packet line');
// The person's prompt is the task (issue 106): no default critique ask under it; the read-and-quote line stays.
var t2=read(path.join(run,'rounds','02-battle','seat-1.packet.md')); t2=t2.slice(t2.indexOf('## Your task'),t2.indexOf('## Contract'));
check(t2.indexOf('Give a new critique')<0&&t2.indexOf('overlap and where do they diverge')<0&&t2.indexOf('Answer the synthesis focus question above on the draft below.')>=0&&/Read this seat's earlier turn and the other seats' answers below before you write\./.test(t2),'question SFQ: the task carries the prompt and no default critique ask; got '+t2.slice(0,400));
check(lib.sectionsSent(run,'02-battle',path.join(run,'rounds','02-battle','seat-1.answer.md'))===true,'sectionsSent reads the prompted form');
var a2=path.join(run,'rounds','02-battle','seat-1.answer.md');
write(a2,'Answer\n\nShe was the queen of England from 1558 to 1603, the last Tudor.\n\nTo the crew\n\nopenai/gpt-oss-120b wrote "Vote yes before Friday"; I agree the ask leads.\n');
var k5=node('check-answer.js',[a2,'--run',run]);
check(k5.status===0&&/OK critique/.test(k5.stdout)&&lib.verdictLine(read(a2),'critique')==='She was the queen of England from 1558 to 1603, the last Tudor.','question SFQ: the answer as asked passes and is framed; got '+k5.stdout.split('\n')[0]);

// 7. The same with --rerate and a rewrite word: the rating line first, the prompted sections line, the rewrite line; no verdict.
write(path.join(proj,'rw.md'),'Rewrite it so the ask leads.\n');
var r3=node('packet.js',['--run',run,'--round','03-battle','--seat','seat-1','--sfq','rw.md','--rerate']);
check(r3.status===0,'03-battle packet: '+r3.stderr);
var p3=contractOf(path.join(run,'rounds','03-battle','seat-1.packet.md')), l3=packetLine(run,'03-battle','seat-1');
check(p3.indexOf(lib.RATING_FIRST_LINE)>=0&&p3.indexOf(lib.SECTIONS_LINE_PROMPTED)>=0&&p3.indexOf(lib.REWRITE_LINE)>=0&&!/verdict/i.test(p3),'rated rewrite SFQ: the rating line, the prompted sections line and the rewrite line, no verdict; got '+p3.slice(0,400));
check(l3.prompted===true&&l3.rewrite===true&&l3.contract==='rating','rated rewrite SFQ: the packet line');
var a3=path.join(run,'rounds','03-battle','seat-1.answer.md');
write(a3,'RATING: 8/10\nAnswer\n'+fenced+'\nTo the crew\n\nqwen/qwen3.8-27b wrote "The rest holds"; I agree.\n');
var k6=node('check-answer.js',[a3,'--run',run]);
check(k6.status===0&&/OK rating 8\/10/.test(k6.stdout),'rated rewrite: the rating line, the fence, the crew part pass; got '+k6.stdout.split('\n')[0]);

// 8. A plain sharing round with no prompt keeps the sections line and the critique sentence.
var r4=node('packet.js',['--run',run,'--round','04-battle','--seat','seat-1']);
check(r4.status===0,'04-battle packet: '+r4.stderr);
var p4=contractOf(path.join(run,'rounds','04-battle','seat-1.packet.md')), l4=packetLine(run,'04-battle','seat-1');
check(p4.indexOf(lib.SECTIONS_LINE+' In the Answer, your critique of the structure and content of the draft, with specific evidence from it. Under 600 words in all.')>=0&&p4.indexOf(lib.PROMPT_FIRST_LINE)<0&&l4.prompted===false&&l4.rewrite===false,'plain sharing round: the sections line and the critique sentence; got '+p4.slice(0,300));
var t4=read(path.join(run,'rounds','04-battle','seat-1.packet.md')); t4=t4.slice(t4.indexOf('## Your task'),t4.indexOf('## Contract'));
check(t4.indexOf('Give a new critique of the structure and content of the draft.')>=0,'plain sharing round: the default ask stays when no prompt came');
var t3=read(path.join(run,'rounds','03-battle','seat-1.packet.md')); t3=t3.slice(t3.indexOf('## Your task'),t3.indexOf('## Contract'));
check(t3.indexOf('Give a new critique')<0&&t3.indexOf('Answer the synthesis focus question above on the draft below, then rate the draft.')>=0,'rated SFQ: the prompt then the rating, no default ask');

// 8b. The copy check (issue 107): on a rewrite round that carries round 03's fenced rewrite, a seat handing
// it back is a copy, named on the log line, the board and the record; a seat's own new rewrite is not.
check(lib.copyShare('a b c d e f','x a b c d e f y')===1&&lib.copyShare('a b c d e f','a b x d e y')<0.5&&lib.copyShare('one two','anything')===0,'copyShare: three-word runs in common');
write(path.join(proj,'rw2.md'),'Rewrite it once more, tighter.\n');
['seat-1','seat-2'].forEach(function(s){ var r=node('packet.js',['--run',run,'--round','05-battle','--seat',s,'--sn','rw2.md']); check(r.status===0,'05-battle packet '+s+': '+r.stderr); });
var l5=packetLine(run,'05-battle','seat-2');
check(l5.reads_round==='03-battle'&&l5.carried.some(function(c){return c.seat==='seat-1';}),'05-battle carries seat-1\'s round 03 answer: '+JSON.stringify({reads:l5.reads_round,carried:l5.carried}));
var a5b=path.join(run,'rounds','05-battle','seat-2.answer.md');
write(a5b,'Answer\n=== REWRITE BEGIN ===\nDana,\n\nVote yes before Friday: the deal dies at the quarter close.\n\nThe rest holds.\n=== REWRITE END ===\nIt was already right.\n\nTo the crew\n\nTest Model wrote "Vote yes before Friday"; I kept it.\n');
var k7=node('check-answer.js',[a5b,'--run',run]);
var c7=logOf(run).filter(function(e){return e.event==='answer.checked'&&e.round==='05-battle'&&e.seat==='seat-2';}).pop();
check(k7.status===0&&/OK critique, no rating this round.*; the rewrite is a copy of Test Model's \(\d+ in 100 of its three-word runs\)/.test(k7.stdout)&&c7.copy&&c7.copy.seat==='seat-1'&&c7.copy.model==='Test Model'&&c7.copy.round==='03-battle'&&c7.copy.share>=0.6,'the copied rewrite is named on the terminal and the log line; got '+k7.stdout.split('\n')[0]+' / '+JSON.stringify(c7.copy));
var a5a=path.join(run,'rounds','05-battle','seat-1.answer.md');
write(a5a,'Answer\n=== REWRITE BEGIN ===\nDana,\n\nThe quarter closes Friday and the offer closes with it. Say yes today and the company is ours Monday.\n=== REWRITE END ===\nShorter, and the date leads.\n\nTo the crew\n\nTest Model wrote "The rest holds"; it does not.\n');
var k8=node('check-answer.js',[a5a,'--run',run]);
var c8=logOf(run).filter(function(e){return e.event==='answer.checked'&&e.round==='05-battle'&&e.seat==='seat-1';}).pop();
check(k8.status===0&&c8.copy===null&&k8.stdout.indexOf('copy of')<0,'a seat\'s own new rewrite is no copy; got '+JSON.stringify(c8.copy));
node('render-board.js',['--run',run]); node('render-record.js',['--run',run]);
var html5=read(path.join(run,'board.html'));
var f5=/<figure class="frame[^"]*" data-seat="seat-2">([^]*?)<\/figure>/.exec(html5);
check(!!f5&&/<span class="badge critique">Rewrite · a copy of Test Model's<\/span>/.test(f5[1]),'board: the copy is named on the badge; got '+(f5?(/<span class="badge[^]*?<\/span>/.exec(f5[1])||[''])[0]:'no frame'));
check(/\| 05-battle \|/.test(read(path.join(run,'record.md')))===false||/critique · copy of Test Model/.test(read(path.join(run,'record.md'))),'record: the scoreboard cell names the copy');
check(/critique · copy of Test Model/.test(read(path.join(run,'record.md'))),'record: the scoreboard carries "copy of Test Model"');
// A copy mark is checked again on the answer as it stands (the record-integrity plan, item 2): seat-2's copy
// replaced by an original rewrite loses "copy of" on the state, the board and the record, with no new check run;
// and the copy is measured against what the packet carried, so seat-1's round 03 file changed after the packet
// was built leaves the copy a copy.
var a5bCopy=read(a5b);
write(a5b,'Answer\n=== REWRITE BEGIN ===\nDana,\n\nMonday the board meets; bring one number and the signed term sheet, nothing else.\n=== REWRITE END ===\nA new frame: the meeting leads.\n\nTo the crew\n\nTest Model wrote "The rest holds"; I disagree.\n');
var cr5=lib.runState(run).rounds.filter(function(r){return r.round==='05-battle';})[0].cells['seat-2'];
node('render-board.js',['--run',run]); node('render-record.js',['--run',run]);
var f5r=/<figure class="frame[^"]*" data-seat="seat-2">([^]*?)<\/figure>/.exec(read(path.join(run,'board.html')));
check(cr5&&!cr5.copy&&String(cr5.mark).indexOf('copy of')<0,'replaced answer: the state drops the copy mark; got '+JSON.stringify(cr5&&{copy:cr5.copy,mark:cr5.mark}));
check(!!f5r&&f5r[1].indexOf('a copy of')<0,'replaced answer: the board drops the copy badge');
check(!/critique · copy of Test Model/.test(read(path.join(run,'record.md'))),'replaced answer: the record drops "copy of Test Model"');
write(a5b,a5bCopy);
var a3Was=read(a3);
write(a3,a3Was.replace(/=== REWRITE BEGIN ===[^]*?=== REWRITE END ===/,'=== REWRITE BEGIN ===\nSomething else entirely, written later.\n=== REWRITE END ==='));
var cs5=lib.runState(run).rounds.filter(function(r){return r.round==='05-battle';})[0].cells['seat-2'];
check(cs5&&cs5.copy&&cs5.copy.seat==='seat-1','source changed: the copy is measured against the packet, which carried the round 03 rewrite; got '+JSON.stringify(cs5&&cs5.copy));
write(a3,a3Was);
check(lib.rewriteCopy(run,'05-battle','seat-9','=== REWRITE BEGIN ===\nx y z\n=== REWRITE END ===\n',[],null)===null,'rewriteCopy: no packet line, no copy');

// 8c. The seat's own earlier turn is never a copy (issue 229, item 3): seat-1 hands back, word for
// word, the rewrite it gave in round 03. Its round 05 packet carries no answer of its own, so the
// check finds no copy; and where a packet line does name the seat among the carried, lib.rewriteCopy
// leaves the seat's own answer out. The control tells the two cases apart: the same text, checked
// against the same carried answer for another seat, is a copy.
var own5='Answer\n=== REWRITE BEGIN ===\n'+lib.rewriteOf(read(a3)).text+'\n=== REWRITE END ===\nI stand on my round 03 rewrite.\n\nTo the crew\n\nTest Model wrote "The rest holds"; it does.\n';
check(lib.rewriteOf(own5).text===lib.rewriteOf(read(a3)).text&&lib.copyShare(lib.rewriteOf(own5).text,lib.rewriteOf(read(a3)).text)===1,'own turn: the fixture hands back round 03\'s rewrite word for word');
write(a5a,own5);
var k9=node('check-answer.js',[a5a,'--run',run]);
var c9=logOf(run).filter(function(e){return e.event==='answer.checked'&&e.round==='05-battle'&&e.seat==='seat-1';}).pop();
check(k9.status===0&&/OK critique/.test(k9.stdout)&&c9.copy===null&&k9.stdout.indexOf('copy of')<0,'own turn: a seat handing back its own round 03 rewrite is no copy; got '+k9.stdout.split('\n')[0]+' / '+JSON.stringify(c9.copy));
check(packetLine(run,'05-battle','seat-1').carried.every(function(c){return c.seat!=='seat-1';})&&packetLine(run,'05-battle','seat-2').carried.every(function(c){return c.seat!=='seat-2';}),'own turn: no packet line names the seat itself among the carried');
var seats5=lib.readSeats(run).seats||[];
var ownLog=logOf(run).concat([{event:'packet.built',round:'05-battle',seat:'seat-1',reads_round:'03-battle',carried:[{seat:'seat-1',round:'03-battle'}]}]);
check(lib.rewriteCopy(run,'05-battle','seat-1',own5,seats5,ownLog)===null,'own turn: rewriteCopy leaves out a carried answer that is the seat\'s own; got '+JSON.stringify(lib.rewriteCopy(run,'05-battle','seat-1',own5,seats5,ownLog)));
var otherLog=logOf(run).concat([{event:'packet.built',round:'05-battle',seat:'seat-2',reads_round:'03-battle',carried:[{seat:'seat-1',round:'03-battle'}]}]);
var ctl=lib.rewriteCopy(run,'05-battle','seat-2',own5,seats5,otherLog);
check(!!ctl&&ctl.seat==='seat-1'&&ctl.round==='03-battle'&&ctl.share===1,'own turn, the control: the same text against the same carried answer is a copy for another seat; got '+JSON.stringify(ctl));

// 9. The add-on.
check(crewLib.SECTIONS_LINE_PROMPTED===lib.SECTIONS_LINE_PROMPTED&&crewLib.REWRITE_LINE===lib.REWRITE_LINE,'the add-on\'s mirrored lines equal the plugin\'s');
var r1=crewLib.packetRules(read(path.join(run,'rounds','01-battle','seat-1.packet.md')));
var r2=crewLib.packetRules(read(path.join(run,'rounds','02-battle','seat-1.packet.md')));
var r3r=crewLib.packetRules(read(path.join(run,'rounds','03-battle','seat-1.packet.md')));
check(r1.rewrite===true&&r1.sections===false&&r2.sections===true&&r2.rewrite===false&&r3r.sections===true&&r3r.rewrite===true&&[r1,r2,r3r].every(function(r){return !('verdict_first' in r);}),'packetRules reads rewrite and sections, and no verdict: '+JSON.stringify([r1,r2,r3r]));
var server=read(path.join(root,'plugins','combat-writing-crew','server.js'));
check(/var rewrite=rules\.rewrite\?' The task asks for a rewrite: write it in full between a line holding only === REWRITE BEGIN === and a line holding only === REWRITE END ===, before anything else in your answer but the rating line when one is asked; then your rationale, under 120 words\. Your rewrite is your own: one that repeats another seat\\'s rewrite is recorded as a copy\.':'';/.test(server)&&!/verdict/.test(server),'the server\'s system line says the fence and names no verdict');

// 10. The text.
var agent=read(path.join(plugin,'agents','seat.md')), battle=skill('battle'), rules_=skill('combat-writing'), help=skill('help'), claude=read(path.join(root,'CLAUDE.md')), rulings=read(path.join(root,'RULINGS.md')), readme=read(path.join(plugin,'README.md'));
check(/Answer the task in the packet first, in the order it asks, and as it asks/.test(agent)&&/Give no verdict on the draft and no call on whether it is ready to send unless the task asks for one\./.test(agent)&&/A rewrite asked for goes first, in full, between the fence lines the Contract names/.test(agent),'seat.md says the prompt rules the shape');
check(/The Contract follows the prompt \(issue 103; issue 106/.test(battle)&&/The Contract follows the prompt \(issue 103\):/.test(rules_)&&/\*\*Your prompt rules the shape\*\*/.test(help)&&new RegExp('^- Battle \\(the `battle` command\\):[^\\n]* Held by: [^\\n]*tests/rewrite_check\\.js','m').test(claude)&&/The Contract follows the prompt \(issue 103/.test(rulings)&&/an asked rewrite comes first, in full, under a Rewrite badge/.test(readme),'the skills, RULINGS.md (the rule with its issue, issue 224) and the README say it, and CLAUDE.md\'s Battle bullet names this check (issue 226)');

// 11. An order asks, a description does not (issue 228): the eight prompts of the issue's comment and
// the four of its table, each with the result given there, on the function and on a real packet.
var ASKS=['Rewrite it.','Please rewrite the opening.','Rate it, then rewrite it.','Rewrite the opening paragraph.'];
var DESCRIBES=['Read this revised draft and rate it.','Is this draft a clear answer to the brief?','Did I write the ask too late?','Read this rewrite and rate it.'];
ASKS.forEach(function(t){ check(lib.asksRewrite(t)===true,'issue 228: "'+t+'" asks for a rewrite; asksRewrite said '+lib.asksRewrite(t)); });
DESCRIBES.forEach(function(t){ check(lib.asksRewrite(t)===false,'issue 228: "'+t+'" asks for no rewrite; asksRewrite said '+lib.asksRewrite(t)); });
// The round that was lost: an sn: with rerate whose prompt calls the draft "revised".
var LOST='Read this revised draft and rate it on a scale from 1–10, you cannot use 7. Explain your reasoning with evidence.';
check(lib.asksRewrite(LOST)===false,'issue 228: the prompt of the lost round asks for no rewrite');
// A rewrite asked in the middle of a sentence keeps working; a refusal of one, and the words that only describe, ask for none.
['I think you should rewrite the opening.','Can you rewrite the close?','Tell me what is weak, and redraft the ask.','I want a rewrite of the close.','Give me your rewrite.','Draft me a shorter close.','How would you write the opening?'].forEach(function(t){ check(lib.asksRewrite(t)===true,'issue 228: "'+t+'" asks for a rewrite'); });
['Critique it; do not rewrite it.','Don\'t rewrite anything, just rate it.','Is the rewritten close better?','Which of the rewrites is the strongest?','Rate my revised opening.','The draft the board saw was longer.','Did the writer rework the close?'].forEach(function(t){ check(lib.asksRewrite(t)===false,'issue 228: "'+t+'" asks for no rewrite'); });
// The same eight through packet.js, each as an n: of its own round in a run of its own.
fs.writeFileSync(path.join(proj,'draft228.md'),'Dana,\n\nBuy the company before the quarter closes.\n');
var mk228=node('new-run.js',['--draft','draft228.md','--name','order','--stage','battle','--no-brief','--model','Test Model']);
check(mk228.status===0,'issue 228 new-run: '+mk228.stderr);
var run228=mk228.stdout.trim();
ASKS.concat(DESCRIBES).forEach(function(t,i){
  var round=('0'+(i+1)).slice(-2)+'-battle', want=i<ASKS.length;
  write(path.join(proj,'p228.md'),t+'\n');
  var r=node('packet.js',['--run',run228,'--round',round,'--seat','seat-1','--n','p228.md']);
  var c=r.status===0?contractOf(path.join(run228,'rounds',round,'seat-1.packet.md')):'';
  var l=r.status===0?packetLine(run228,round,'seat-1'):{};
  check(r.status===0&&(c.indexOf(lib.REWRITE_LINE)>=0)===want&&l.rewrite===want,'issue 228 packet: "'+t+'" should build a packet '+(want?'with':'with no')+' rewrite line; rewrite on the log line is '+l.rewrite+' '+r.stderr);
});
// The lost round as it was sent, sn: with --rerate: a rating packet with no rewrite line.
write(path.join(proj,'p228.md'),LOST+'\n');
var rl=node('packet.js',['--run',run228,'--round','09-battle','--seat','seat-1','--sn','p228.md','--rerate']);
var cl=rl.status===0?contractOf(path.join(run228,'rounds','09-battle','seat-1.packet.md')):'';
check(rl.status===0&&cl.indexOf(lib.REWRITE_LINE)<0&&/RATING: X\/10/.test(cl)&&packetLine(run228,'09-battle','seat-1').rewrite===false,'issue 228: the lost round builds a rating packet with no rewrite line '+rl.stderr);

// An empty fence is no rewrite (card 625): one decision, lib.hasRewrite, for the checker, the state, the board
// and the record. A fresh run, one rewrite round, seat-1 hands back the two fence lines with nothing between.
var mkE=node('new-run.js',['--draft','draft.md','--name','empty-fence','--stage','battle','--no-brief','--model','Test Model']);
var runE=mkE.stdout.trim();
['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',runE,'--round','01-battle','--seat',s,'--n','n.md']); });
var emptyFence='=== REWRITE BEGIN ===\n\n=== REWRITE END ===\nThe close pleads instead of asking.\n';
check(typeof lib.hasRewrite==='function'&&lib.hasRewrite(emptyFence)===false&&lib.hasRewrite(fenced)===true&&lib.hasRewrite('No fence here.')===false,'hasRewrite: an empty fence is no rewrite, a filled one is');
check(lib.checkAnswer(emptyFence,500,'critique',{rewrite:true}).rewrite===false,'checkAnswer: an empty fence reports rewrite false');
var fE=path.join(runE,'rounds','01-battle','seat-1.answer.md');
write(fE,emptyFence);
node('check-answer.js',[fE,'--run',runE]); node('check-answer.js',[fE,'--run',runE]);
var cE=logOf(runE).filter(function(e){return e.event==='answer.checked'&&e.seat==='seat-1';}).pop();
check(cE&&cE.ok===true&&cE.rewrite===false,'check-answer: an empty fence is logged rewrite false on the accepted second check; got '+JSON.stringify(cE&&{ok:cE.ok,rewrite:cE.rewrite}));
var cellE=lib.runState(runE).rounds.filter(function(r){return r.round==='01-battle';})[0].cells['seat-1'];
check(cellE.rewrite_missing===true&&/no rewrite/.test(cellE.mark)&&cellE.rewrite===null,'state: an empty fence is marked no rewrite, the rewrite null; got '+JSON.stringify({m:cellE.rewrite_missing,mark:cellE.mark,rw:cellE.rewrite}));
node('render-board.js',['--run',runE]); node('render-record.js',['--run',runE]);
var hE=read(path.join(runE,'board.html'));
check(/<td class="num critique"><span class="critique"[^>]*>critique<\/span><br><span class="mark">no rewrite<\/span><\/td>/.test(hE)&&/<span class="badge critique">Critique<span class="mark">no rewrite<\/span><\/span>/.test(hE),'board: an empty fence shows Critique, marked no rewrite, on the card and the scoreboard');
check(/\| critique · no rewrite \|/.test(read(path.join(runE,'record.md'))),'record: an empty fence is marked no rewrite');

// The second check names the defect by its kind (the record-integrity plan, item 6): an answer that carries its
// two sections but no rewrite fence fails its first check; on the second it is accepted, and the line names the
// rewrite, never the two sections.
var nk=node('new-run.js',['--readers','1','--draft','draft.md','--name','note-kind','--model','Test Model']).stdout.trim();
node('packet.js',['--run',nk,'--round','01-battle','--seat','seat-1','--n','rw.md']);
write(path.join(nk,'rounds','01-battle','seat-1.answer.md'),'Not ready: the ask is buried.\n');
node('check-answer.js',[path.join(nk,'rounds','01-battle','seat-1.answer.md'),'--run',nk]);
node('packet.js',['--run',nk,'--round','02-battle','--seat','seat-1','--sn','rw.md']);
var nkA=path.join(nk,'rounds','02-battle','seat-1.answer.md');
write(nkA,'Answer\n\nNot ready: the ask is still buried.\n\nTo the crew\n\nNothing more.\n');
var nk1=node('check-answer.js',[nkA,'--run',nk]);
check(nk1.status===1&&/"reasons":\["[^"]*rewrite/i.test(nk1.stdout),'note kind, the ground: no fence fails the first check on the rewrite; got '+nk1.stdout.split('\n')[0]);
var nk2=node('check-answer.js',[nkA,'--run',nk]);
var nkLine=nk2.stdout.split('\n')[0];
check(nk2.status===0&&nkLine.indexOf('without its two sections')<0&&/accepted without its rewrite on the second check/.test(nkLine),'note kind: the second check names the missing rewrite, never the two sections; got '+nkLine);
// 12. The author's refusal stands and an adverb leaves the order standing (Astra's rating of e447d34, finding 5): "Do not
// try to rewrite this." built a packet that asked for a rewrite and failed the seat's critique for carrying none, and
// "Can you completely rewrite this?" asked for none. A refusal in the verb's own clause asks for none; a clause after a
// punctuation mark or and, but, then, so or or is a clause of its own.
['Do not try to rewrite this.','I do not want you to rewrite it.',"Please don't rewrite anything; just rate it.",'Never rewrite the greeting.','I do not want a rewrite.'].forEach(function(t){ check(lib.asksRewrite(t)===false,'finding 5: "'+t+'" asks for no rewrite; asksRewrite said '+lib.asksRewrite(t)); });
['Can you completely rewrite this?','Please fully rewrite the close.','Only rewrite the close.','Do not cut the ask; rewrite the close.','Keep the facts, and rewrite the opening.','Do not cut the ask and rewrite the close.'].forEach(function(t){ check(lib.asksRewrite(t)===true,'finding 5: "'+t+'" asks for a rewrite; asksRewrite said '+lib.asksRewrite(t)); });
// An order with no punctuation before it (the outside audit's N10, three rechecks open): "please" opens the order's
// own clause when a statement stands before it, so the statement's "not" refuses nothing; after a word that leads
// into the verb or refuses it, "please" opens nothing.
['It is not working please rewrite it','This is not good please rewrite the opening','not sure it works please rewrite it','It does not land, so please rewrite it'].forEach(function(t){ check(lib.asksRewrite(t)===true,'an order after a statement: "'+t+'" asks for a rewrite'); });
['do not please rewrite it','Please do not rewrite this','I do not want you to please rewrite it','Never rewrite it please','No please rewrite nothing'].forEach(function(t){ check(lib.asksRewrite(t)===false,'a refusal with please: "'+t+'" asks for no rewrite'); });
fs.writeFileSync(path.join(proj,'norw.md'),'Do not try to rewrite this.\n');
var nr=node('new-run.js',['--readers','1','--draft','draft.md','--no-brief','--name','norewrite','--model','Test Model']).stdout.trim();
node('packet.js',['--run',nr,'--seat','seat-1','--round','01-battle','--n','norw.md']);
var nrA=path.join(nr,'rounds','01-battle','seat-1.answer.md');
fs.writeFileSync(nrA,'The opening needs evidence.\n');
var nrC=node('check-answer.js',[nrA,'--run',nr]);
check(nrC.status===0&&/OK critique/.test(nrC.stdout),'finding 5: a critique to "Do not try to rewrite this." passes with no rewrite; got '+nrC.stdout.split('\n')[0]);
// A REWRITE HAS ROOM (card 625, row W1-4). A rewrite was asked "in full" under "Under 500 words": a full rewrite of an
// 850-word draft failed its first check, was cut inside its fence on the second and read "no rewrite". What a rewrite needs
// is the draft's words plus 150 (100 more in a sharing round), and the cap is the smallest whose sent-back target is that.
(function(){
  function words(n){ var o=[]; for(var i=0;i<n;i++)o.push('w'+i+(i%12===11?'.':'')); return o.join(' ')+'.'; }
  function capLine(p){ return (/Under (\d+) words( in all)?\./.exec(contractOf(p))||[])[1]; }
  write(path.join(proj,'rw-n.md'),'Rewrite the draft so it is ready to send.\n'); write(path.join(proj,'plain-n.md'),'Is the ask clear?\n');
  function begin(n,name){ write(path.join(proj,name+'.md'),words(n)+'\n'); return node('new-run.js',['--readers','1','--draft',name+'.md','--no-brief','--stage','battle','--name',name,'--model','Test Model']).stdout.trim(); }
  function built(r,round,more){ var p=node('packet.js',['--run',r,'--round',round,'--seat','seat-1'].concat(more)); check(p.status===0,'room: packet.js '+more.join(' ')+': '+p.stderr); return {path:path.join(r,'rounds',round,'seat-1.packet.md'),line:packetLine(r,round,'seat-1')}; }
  function answer(r,round,text){ var a=path.join(r,'rounds',round,'seat-1.answer.md'); write(a,text); return node('check-answer.js',[a,'--run',r]); }
  function fenced(n,why){ return lib.REWRITE_BEGIN+'\n'+words(n)+'\n'+lib.REWRITE_END+'\n\n'+words(why)+'\n'; }
  var long=begin(850,'room-long'), k=built(long,'01-battle',['--n','rw-n.md']);
  check(capLine(k.path)==='1250'&&k.line.word_cap===1250&&contractOf(k.path).indexOf(lib.REWRITE_LINE+' Under 1250 words.')>=0&&lib.retryTarget(1250)===1000&&lib.retryTarget(1249)<1000,'room: an 850-word draft and a rewrite asked: the cap is 1250, the smallest whose sent-back target holds the draft\'s words and the room (1000); got '+capLine(k.path)+' / '+k.line.word_cap);
  // Over the cap, the reader is sent back with a target that still holds the rewrite in full, and the second answer stands.
  var over=answer(long,'01-battle',fenced(1200,119)), sent=JSON.parse(over.stdout.split('\n')[1]).reasons.join(' ');
  check(over.status===1&&/over the cap of 1250; write it again under 1000 words/.test(sent),'room: an answer over the cap is sent back with a target that holds a rewrite of the draft\'s length in full, 1000 for 850 words; got '+sent);
  var full=answer(long,'01-battle',fenced(850,119)), fl=logOf(long).filter(function(e){ return e.event==='answer.checked'; }).pop();
  check(full.status===0&&/: OK critique/.test(full.stdout)&&fl.rewrite===true&&fl.truncated===null&&fl.word_cap===1250,'room: a full rewrite of the draft\'s length, with a rationale of 119 words, stands uncut; got '+full.stdout.split('\n')[0]);
  var row=node('render-record.js',['--run',long,'--short']).stdout.split('\n').filter(function(l){ return /seat-1 \|/.test(l); })[0]||''; node('render-record.js',['--run',long]);
  check(!/no rewrite|truncated/.test(row)&&read(path.join(long,'record.md')).indexOf('w849.')>=0,'room: the scoreboard marks nothing and the record holds the rewrite to its last word; got '+row);
  // With a rating asked, the rating line fits too; in a sharing round the To the crew section keeps its room.
  var rated=built(long,'02-battle',['--n','rw-n.md','--rerate']), ra=answer(long,'02-battle','RATING: 8/10\n'+fenced(850,119));
  check(rated.line.word_cap===1250&&ra.status===0&&/: OK rating 8\/10/.test(ra.stdout),'room: the same with a rating asked, passed on its first check; got '+ra.stdout.split('\n')[0]);
  var shared=built(long,'03-battle',['--sn','rw-n.md']);
  check(shared.line.shares===true&&shared.line.word_cap===1375&&capLine(shared.path)==='1375'&&lib.retryTarget(1375)===1100,'room: a sharing round keeps the 100 words it gives the To the crew section (target 1100, cap 1375); got '+shared.line.word_cap);
  // What stays as it was: no rewrite asked, a short draft, and --word-cap. The cap grows from the first draft that needs it.
  check(built(long,'04-battle',['--n','plain-n.md']).line.word_cap===500,'room: no rewrite asked of the long draft: the cap is the round\'s own');
  var short=begin(250,'room-short'), sk=built(short,'01-battle',['--n','rw-n.md']);
  check(sk.line.word_cap===500&&contractOf(sk.path).indexOf(lib.REWRITE_LINE+' Under 500 words.')>=0,'room: a 250-word draft keeps the round\'s own cap, 500, whose target of 400 holds it; got '+sk.line.word_cap);
  // Six sizes, a read alone and a sharing round: the sent-back target holds the rewrite in full with its two fence lines, the
  // rewrite with all its room is under the cap, and the cap is the smallest that does both or the round's own.
  [230,250,251,300,400,850,3000].forEach(function(d){
    var r=begin(d,'room-'+d), alone=built(r,'01-battle',['--n','rw-n.md']); write(path.join(r,'rounds','01-battle','seat-1.answer.md'),fenced(5,5));
    var sharing=built(r,'02-battle',['--sn','rw-n.md']);
    [[alone,500,150,'a read alone'],[sharing,600,250,'a sharing round']].forEach(function(x){
      var c=x[0].line.word_cap, need=d+x[2], smallest=lib.retryTarget(x[1])>=need?x[1]:(function(){ var n=need; while(lib.retryTarget(n)<need)n++; return n; })();
      check(c===smallest&&c>=x[1]&&lib.retryTarget(c)>=d+8&&need<=c&&capLine(x[0].path)===String(c),'room: '+d+' words, '+x[3]+': the cap holds the rewrite and its room, and so does its sent-back target; got cap '+c+', target '+lib.retryTarget(c)+', wanted '+smallest);
    });
    if(d===250)check(alone.line.word_cap===500&&sharing.line.word_cap===625,'room: 250 words keeps the round\'s own cap in a read alone and passes it in a sharing round; got '+alone.line.word_cap+' / '+sharing.line.word_cap);
    if(d===230)check(alone.line.word_cap===500&&sharing.line.word_cap===600,'room: 230 words keeps the round\'s own cap in both; got '+alone.line.word_cap+' / '+sharing.line.word_cap);
    if(d===251)check(alone.line.word_cap===502,'room: the cap grows from the first draft that needs it, 251 words; got '+alone.line.word_cap);
  });
  check(built(long,'05-battle',['--n','rw-n.md','--word-cap','400']).line.word_cap===400,'room: --word-cap still wins');
})();
fs.rmSync(proj,{recursive:true,force:true});
if(failures.length){ console.log('rewrite_check: '+failures.length+' failure(s), '+(passes+failures.length)+' checks'); failures.forEach(function(f){console.log('FAIL '+f);}); process.exit(1); }
console.log('rewrite_check: all passed, '+passes+' checks');
