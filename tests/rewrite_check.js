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
//   - Whose words a copy is made of (8d): before the share is taken, the author's runs (every draft the run held
//     when the round's first packet was built; the brief, the reader and the prompt as the packet carried them) and the seat's own (the first writer: the runs of its
//     earlier answers that no other reader's answer shown to it before held) are set aside; the share is over the runs
//     left, and under five left nothing is judged. On rounds of runs the test makes: the author's sentence kept, a held rewrite,
//     a copy handed back once, twice and three times, quoted in To the crew, passed through a round that carried
//     nothing and through a second pass, the tie, a long and a short close, the draft unchanged, an earlier draft, the
//     brief's and the prompt's words, an answer file changed after its round. On generated rewrites whose every count
//     is known before the code runs: each mark is the rule's, and a mark the old measure did not make falls in one
//     named class.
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
write(a3,'RATING: 8/10\nAnswer\n=== REWRITE BEGIN ===\nDana,\n\nSay yes by Friday, or the offer is gone when the quarter ends.\n\nNothing else in the note changes.\n=== REWRITE END ===\n\nThe vote leads, and the deadline stands beside it.\n\nTo the crew\n\nqwen/qwen3.8-27b wrote "The rest holds"; I agree.\n');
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
write(a5b,'Answer\n=== REWRITE BEGIN ===\nDana,\n\nSay yes by Friday, or the offer is gone when the quarter ends.\n\nNothing else in the note changes.\n=== REWRITE END ===\nIt was already right.\n\nTo the crew\n\nTest Model wrote "Vote yes before Friday"; I kept it.\n');
var k7=node('check-answer.js',[a5b,'--run',run]);
var c7=logOf(run).filter(function(e){return e.event==='answer.checked'&&e.round==='05-battle'&&e.seat==='seat-2';}).pop();
check(k7.status===0&&/OK critique, no rating this round.*; the rewrite is a copy of Test Model's \(\d+ in 100 of its new three-word runs\)/.test(k7.stdout)&&c7.copy&&c7.copy.seat==='seat-1'&&c7.copy.model==='Test Model'&&c7.copy.round==='03-battle'&&c7.copy.share>=0.6,'the copied rewrite is named on the terminal and the log line; got '+k7.stdout.split('\n')[0]+' / '+JSON.stringify(c7.copy));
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

// 8d. Whose words a copy is made of. A rewrite is measured against each other reader's answer its packet carried, and
// first two kinds of three-word runs are set aside: the author's (every draft the run held when the round's first packet was built; the brief, the reader and the
// prompt as the packet carried them) and the seat's own, the runs of its earlier answers that no other reader's answer
// shown to it before held (the first writer). The share is over the runs left; with fewer than five left nothing is judged.
// The histories below are rounds of runs the test makes with the real scripts: `n` puts a prompt to both seats with
// nothing shared, `sn` shares.
var C_OPEN='Join our free Saturday reading club at West Library from noon to two.', C_DRAFT=C_OPEN+' Bring a friend.\n';
var C_RR='Readers of every age meet at West Library each Saturday, noon to two, and the door is open.';
var C_QQ='Come to West Library on Saturday at noon for the free reading club, and stay as long as you like.';
var C_CLOSE='Bring a neighbor who has never been inside before.', C_ASK='Keep the opening sentence exactly as it is. Rewrite only the closing sentence.';
var cN=0;
function cRun(extra,draft){ var d='copy-'+(++cN)+'.md'; write(path.join(proj,d),draft||C_DRAFT); var r=node('new-run.js',['--draft',d,'--name','copy-'+cN,'--stage','battle','--model','Test Alpha','--model-2','Test Beta'].concat(extra||['--no-brief'])); check(r.status===0,'copy run '+cN+': '+r.stderr); return r.stdout.trim().split('\n').pop(); }
function cFence(t){ return '=== REWRITE BEGIN ===\n'+t+'\n=== REWRITE END ==='; }
// One round. answers: {seat: {rw, prose, crew}}; a sharing round's answer carries the two labels. Returns each seat's copy as its last check logged it.
function cRound(runDir,round,flag,prompt,answers,second){
  var pf='copy-prompt-'+(++cN)+'.md', out={}; write(path.join(proj,pf),prompt+'\n');
  Object.keys(answers).forEach(function(s){ var r=node('packet.js',['--run',runDir,'--round',round,'--seat',s,flag,pf,'--session-model','Test Alpha']); check(r.status===0,'copy packet '+round+' '+s+': '+r.stderr); });
  var labels=fs.readFileSync(path.join(runDir,'rounds',round,Object.keys(answers)[0]+'.packet.md'),'utf8').indexOf('each opened by a line holding only its label')>=0;
  Object.keys(answers).forEach(function(s){ var a=answers[s], body=(a.rw?cFence(a.rw)+'\n':'')+(a.prose||'It reads plainly.')+'\n', f=path.join(runDir,'rounds',round,s+'.answer.md');
    write(f,labels?'Answer\n'+body+'\nTo the crew\n'+(a.crew||'No question.')+'\n':body);
    var k=node('check-answer.js',[f,'--run',runDir]); if(k.status===1)k=node('check-answer.js',[f,'--run',runDir]);
    check(k.status===0,'copy check '+round+' '+s+': '+k.stdout.split('\n')[0]);
    out[s]=logOf(runDir).filter(function(e){ return e.event==='answer.checked'&&e.round===round&&e.seat===s; }).pop().copy; out[s+' line']=k.stdout.split('\n')[0]; });
  if(second)Object.keys(second).forEach(function(s){ var r=node('packet.js',['--run',runDir,'--round',round,'--seat',s,'--crew','--session-model','Test Alpha']); check(r.status===0,'copy second-pass packet '+s+': '+r.stderr);
    var f=path.join(runDir,'rounds',round,s+'.crew.answer.md'); write(f,second[s]+'\n'); check(node('check-answer.js',[f,'--run',runDir]).status===0,'copy second pass '+s); });
  return out;
}
function isCopyOf(c,seat){ return !!c&&c.seat===seat&&c.share>=0.6; }
function marks(runDir){ return JSON.stringify(lib.runState(runDir).rounds.map(function(r){ return Object.keys(r.cells).map(function(s){ return r.round+' '+s+' '+(r.cells[s].copy?r.cells[s].copy.seat+' '+r.cells[s].copy.share:'none'); }); })); }
// The author's own sentence, kept: a reader that keeps the opening and writes its own close is no copy of a reader who quoted the opening.
var cA=cRun(); cRound(cA,'01-battle','--n','Say what works.',{'seat-1':{prose:'The close is flat.'},'seat-2':{prose:'The opening works: "'+C_OPEN+'" Keep it.'}});
var rA=cRound(cA,'02-battle','--sfq',C_ASK,{'seat-1':{rw:C_OPEN+' Bring a neighbor.'},'seat-2':{rw:C_OPEN+' Come with someone who has never been.'}});
check(rA['seat-1']===null&&rA['seat-2']===null&&rA['seat-1 line'].indexOf('copy of')<0,'the author\'s opening kept and an own close: no copy of the reader who quoted the opening; got '+JSON.stringify(rA['seat-1'])+' / '+rA['seat-1 line']);
node('render-board.js',['--run',cA]); node('render-record.js',['--run',cA]);
check(read(path.join(cA,'board.html')).indexOf('a copy of')<0&&read(path.join(cA,'record.md')).indexOf('copy of')<0,'the board and the record name no copy there');
// Both directions: one reader holds its own earlier rewrite, the other writes its own close.
var cB=cRun(); cRound(cB,'01-battle','--n','Rewrite the closing sentence.',{'seat-1':{rw:C_OPEN+' Bring a neighbor.'},'seat-2':{prose:'The opening works: "'+C_OPEN+'" Keep it.'}});
var rB=cRound(cB,'02-battle','--sfq',C_ASK,{'seat-1':{rw:C_OPEN+' Bring a neighbor.'},'seat-2':{rw:C_OPEN+' Come with someone new.'}});
check(rB['seat-1']===null&&rB['seat-2']===null,'a reader that holds its own rewrite and a reader with its own close: neither is a copy; got '+JSON.stringify([rB['seat-1'],rB['seat-2']]));
// A real copy stays caught, round after round, and the reader it was taken from is never the copier.
var cC=cRun(); cRound(cC,'01-battle','--n','Rewrite the whole piece.',{'seat-1':{rw:C_RR},'seat-2':{rw:C_QQ}});
var rC2=cRound(cC,'02-battle','--sn','Rewrite it again, your best.',{'seat-1':{rw:C_RR},'seat-2':{rw:C_RR}});
check(isCopyOf(rC2['seat-2'],'seat-1')&&rC2['seat-2'].share===1&&rC2['seat-1']===null,'the other reader\'s rewrite handed back word for word is a copy, and its writer is none; got '+JSON.stringify([rC2['seat-1'],rC2['seat-2']]));
check(/the rewrite is a copy of Test Alpha's \(100 in 100 of its new three-word runs\)/.test(rC2['seat-2 line']),'the check\'s line says what was measured: '+rC2['seat-2 line']);
var rC3=cRound(cC,'03-battle','--sn','Rewrite it once more.',{'seat-1':{rw:C_RR},'seat-2':{rw:C_RR}});
check(rC3['seat-1']===null,'the reader that was copied holds its own rewrite: it is no copy of the reader that copied it; got '+JSON.stringify(rC3['seat-1']));
check(isCopyOf(rC3['seat-2'],'seat-1'),'the copy handed back a second time is still a copy; got '+JSON.stringify(rC3['seat-2']));
var rC4=cRound(cC,'04-battle','--sn','Rewrite it one more time.',{'seat-1':{rw:C_RR},'seat-2':{rw:C_RR}});
check(rC4['seat-1']===null&&isCopyOf(rC4['seat-2'],'seat-1'),'and a third time, a round further on; got '+JSON.stringify([rC4['seat-1'],rC4['seat-2']]));
// An answer file changed after its round moves no mark of a later round: the check reads what the packets carried, by
// the bytes the log holds, and no answer file of an earlier round. (The round a changed file belongs to is read again as
// the file stands, as before.)
function marksOf(runDir,round){ return marks(runDir).split('],[').filter(function(x){ return x.indexOf(round)>=0; }).join(''); }
var mC=marksOf(cC,'04-battle'), wasC={};
['seat-1','seat-2'].forEach(function(s){ ['01-battle','02-battle','03-battle'].forEach(function(r){ var f=path.join(cC,'rounds',r,s+'.answer.md'); wasC[f]=read(f); }); });
Object.keys(wasC).filter(function(f){ return f.indexOf('seat-2')>=0; }).forEach(function(f){ write(f,cFence(C_QQ)+'\nWritten later.\n'); });
check(marksOf(cC,'04-battle')===mC,'another reader\'s earlier answers changed after their rounds move no later mark; got '+marksOf(cC,'04-battle'));
Object.keys(wasC).forEach(function(f){ write(f,f.indexOf('seat-1')>=0?cFence(C_QQ)+'\nWritten later.\n':wasC[f]); });
check(marksOf(cC,'04-battle')===mC,'a seat\'s own earlier answers changed after their rounds move no later mark; got '+marksOf(cC,'04-battle'));
Object.keys(wasC).forEach(function(f){ write(f,wasC[f]); });
check(/04-battle seat-2 seat-1 1/.test(mC)&&/04-battle seat-1 none/.test(mC)&&/03-battle seat-1 none/.test(marks(cC))&&/03-battle seat-2 seat-1 1/.test(marks(cC)),'the marks of that run, as written: the copier is marked and the reader copied is not; got '+marks(cC));
// The history the copy fixture of 8b stood on before: one reader writes a rewrite in round one, the other quotes it in
// round two and writes the same rewrite in round three, and the first writes its own words again after that. The reader
// that wrote the words first is no copy, in any round; the reader that took them is one.
var cQ=cRun(); cRound(cQ,'01-battle','--n','Rewrite the whole piece.',{'seat-1':{prose:'It needs a day and an hour.'},'seat-2':{rw:C_RR}});
cRound(cQ,'02-battle','--sn','Say which rewrite you would send.',{'seat-1':{prose:'I would send it.',crew:'Test Beta wrote: "'+C_RR+'" I agree.'},'seat-2':{rw:C_RR,prose:'I hold mine.'}});
var rQ3=cRound(cQ,'03-battle','--sn','Rewrite it so the day leads.',{'seat-1':{rw:C_RR},'seat-2':{rw:C_QQ}});
var rQ4=cRound(cQ,'04-battle','--sn','Rewrite it once more, tighter.',{'seat-1':{rw:C_RR},'seat-2':{rw:C_RR}});
check(rQ4['seat-2']===null,'the reader that wrote the words first, writing them again after the other took them, is no copy; got '+JSON.stringify(rQ4['seat-2']));
check(isCopyOf(rQ3['seat-1'],'seat-2')&&rQ3['seat-2']===null,'the reader that took the words is a copy of their writer in the round it took them; got '+JSON.stringify([rQ3['seat-1'],rQ3['seat-2']]));
// A rewrite quoted in To the crew, then handed back.
var cE=cRun(); cRound(cE,'01-battle','--n','Rewrite the whole piece.',{'seat-1':{rw:C_RR},'seat-2':{rw:C_QQ}});
cRound(cE,'02-battle','--sn','Rewrite it again.',{'seat-1':{rw:C_RR},'seat-2':{rw:C_QQ,crew:'Test Alpha wrote: "'+C_RR+'" I would not.'}});
var rE=cRound(cE,'03-battle','--sn','Rewrite it once more.',{'seat-1':{rw:C_RR},'seat-2':{rw:C_RR}});
check(isCopyOf(rE['seat-2'],'seat-1')&&rE['seat-1']===null,'a rewrite quoted in To the crew and handed back a round later is a copy; got '+JSON.stringify([rE['seat-1'],rE['seat-2']]));
// The same, passed through a round that carried nothing.
var cF=cRun(); cRound(cF,'01-battle','--n','Rewrite the whole piece.',{'seat-1':{rw:C_RR},'seat-2':{rw:C_QQ}});
cRound(cF,'02-battle','--sn','Rewrite it again.',{'seat-1':{rw:C_RR},'seat-2':{rw:C_QQ,crew:'Test Alpha wrote: "'+C_RR+'" I would not.'}});
var rF3=cRound(cF,'03-battle','--n','Rewrite it alone, nothing shared.',{'seat-1':{rw:C_RR},'seat-2':{rw:C_RR}});
var rF=cRound(cF,'04-battle','--sn','Rewrite it once more.',{'seat-1':{rw:C_RR},'seat-2':{rw:C_RR}});
check(rF3['seat-2']===null&&isCopyOf(rF['seat-2'],'seat-1')&&rF['seat-1']===null,'a copy written down in a round that carried nothing is no reader\'s own a round later; got '+JSON.stringify([rF3['seat-2'],rF['seat-1'],rF['seat-2']]));
// The same, passed through the second pass of a first round.
var cG=cRun(); cRound(cG,'01-battle','--sn','Rewrite the whole piece.',{'seat-1':{rw:C_RR},'seat-2':{rw:C_QQ}},{'seat-1':'I keep mine.','seat-2':'Test Alpha wrote: "'+C_RR+'" I would not.'});
var rG=cRound(cG,'02-battle','--sn','Rewrite it again.',{'seat-1':{rw:C_RR},'seat-2':{rw:C_RR}});
check(isCopyOf(rG['seat-2'],'seat-1')&&rG['seat-1']===null,'a rewrite quoted in a second pass and handed back the next round is a copy; got '+JSON.stringify([rG['seat-1'],rG['seat-2']]));
// The tie: the same sentence written by both in the same pass is each one's own.
var cH=cRun(); cRound(cH,'01-battle','--n','Rewrite the whole piece.',{'seat-1':{rw:C_RR},'seat-2':{rw:C_RR}});
var rH=cRound(cH,'02-battle','--sn','Rewrite it again.',{'seat-1':{rw:C_RR},'seat-2':{rw:C_RR}});
check(rH['seat-1']===null&&rH['seat-2']===null,'the same rewrite written by both in the same pass, then held by both: neither is a copy; got '+JSON.stringify([rH['seat-1'],rH['seat-2']]));
// A long close handed back on the author's sentences is a copy; a three-word close leaves too few runs to judge.
var cI=cRun(); cRound(cI,'01-battle','--n','Rewrite the closing sentence.',{'seat-1':{rw:C_OPEN+' '+C_CLOSE},'seat-2':{rw:C_OPEN+' Come with someone new.'}});
var rI=cRound(cI,'02-battle','--sfq',C_ASK,{'seat-1':{rw:C_OPEN+' '+C_CLOSE},'seat-2':{rw:C_OPEN+' '+C_CLOSE}});
check(isCopyOf(rI['seat-2'],'seat-1')&&rI['seat-2'].share===1&&rI['seat-1']===null,'a nine-word close handed back on the author\'s opening is a copy; got '+JSON.stringify([rI['seat-1'],rI['seat-2']]));
var cL=cRun(); cRound(cL,'01-battle','--n','Rewrite the closing sentence.',{'seat-1':{rw:C_OPEN+' Bring a neighbor.'},'seat-2':{rw:C_OPEN+' Come with someone new.'}});
var rL=cRound(cL,'02-battle','--sfq',C_ASK,{'seat-1':{rw:C_OPEN+' Bring a neighbor.'},'seat-2':{rw:C_OPEN+' Bring a neighbor.'}});
check(rL['seat-2']===null,'a three-word close handed back leaves one run: under five nothing is judged; got '+JSON.stringify(rL['seat-2']));
// A light rewrite handed back whole: two small insertions into the author's sentences leave five runs, all the other
// reader's. It is a copy. (Five is the floor because of this: such a rewrite is what a reader most often hands in.)
var C_LIGHT='Join our free Saturday reading club at West Library, every week from noon to two. Bring a friend along.';
var cT=cRun(); cRound(cT,'01-battle','--n','Rewrite it lightly.',{'seat-1':{rw:C_LIGHT},'seat-2':{rw:C_QQ}});
var rT=cRound(cT,'02-battle','--sn','Rewrite it again.',{'seat-1':{rw:C_LIGHT},'seat-2':{rw:C_LIGHT}});
check(isCopyOf(rT['seat-2'],'seat-1')&&rT['seat-2'].share===1&&rT['seat-1']===null,'a light rewrite, five new runs, handed back whole is a copy; got '+JSON.stringify([rT['seat-1'],rT['seat-2']]));
// The edge of the floor, measured and named: two readers make the same one-word change inside the draft, and one of them
// adds two words at the draft's end. Three of its five runs left are the other reader's: 60 in 100, a copy by the rule.
var C_ONE='Join our weekly Saturday reading club at West Library from noon to two. Bring a friend.';
var cU=cRun(); cRound(cU,'01-battle','--n','Rewrite it lightly.',{'seat-1':{rw:C_ONE},'seat-2':{rw:C_QQ}});
var rU=cRound(cU,'02-battle','--sn','Rewrite it again.',{'seat-1':{rw:C_ONE},'seat-2':{rw:C_ONE.replace('Bring a friend.','Bring a friend along today.')}});
check(isCopyOf(rU['seat-2'],'seat-1')&&rU['seat-2'].share===0.6&&rU['seat-1']===null,'the same one-word change and two words of its own at the end: three of five runs left, a copy at 60 in 100; got '+JSON.stringify(rU['seat-2']));
var rU3=cRound(cU,'03-battle','--sn','Rewrite it once more.',{'seat-1':{rw:C_ONE},'seat-2':{rw:C_ONE.replace('Bring a friend.','Do bring a friend along today.')}});
check(rU3['seat-2']===null,'one word more of its own, three of six runs left: no copy; got '+JSON.stringify(rU3['seat-2']));
// The author's draft handed back unchanged holds no run of another reader's.
var cM=cRun(); cRound(cM,'01-battle','--n','Rewrite the closing sentence.',{'seat-1':{rw:C_OPEN+' Bring a neighbor.'},'seat-2':{prose:'It is fine as it is.'}});
var rM=cRound(cM,'02-battle','--sfq',C_ASK,{'seat-1':{rw:C_OPEN+' Bring a neighbor.'},'seat-2':{rw:C_DRAFT.trim()}});
check(rM['seat-2']===null,'the author\'s draft handed back unchanged is no copy; got '+JSON.stringify(rM['seat-2']));
// A mark the measure makes where the old one made none, the one such class: a reader keeps sentences that are not the
// other reader's and takes its new words from that reader's answer, which does not hold those sentences.
var cJ=cRun(); cRound(cJ,'01-battle','--n','How should it close?',{'seat-1':{prose:'Close with this: '+C_CLOSE},'seat-2':{prose:'Name who should come.'}});
var rJ=cRound(cJ,'02-battle','--sfq',C_ASK,{'seat-1':{rw:C_OPEN+' Come and meet the readers of your street.'},'seat-2':{rw:C_OPEN+' '+C_CLOSE}});
check(isCopyOf(rJ['seat-2'],'seat-1')&&rJ['seat-1']===null,'the author\'s opening kept and the other reader\'s close taken whole: a copy; got '+JSON.stringify([rJ['seat-1'],rJ['seat-2']]));
var cK=cRun(); cRound(cK,'01-battle','--n','How should it close?',{'seat-1':{prose:'Close with this: Bring a neighbor who has never been inside.'},'seat-2':{prose:'Name who should come.'}});
var rK=cRound(cK,'02-battle','--sfq',C_ASK,{'seat-1':{rw:C_OPEN+' Come and meet the readers of your street.'},'seat-2':{rw:C_OPEN+' Bring a neighbor who has never come before.'}});
check(isCopyOf(rK['seat-2'],'seat-1')&&rK['seat-2'].share===0.67&&/\(67 in 100 of its new three-word runs\)/.test(rK['seat-2 line']),'four of the six runs left taken from the other reader\'s close: a copy, and the line says 67 in 100 of its new runs; got '+JSON.stringify(rK['seat-2'])+' / '+rK['seat-2 line']);
// The author's earlier draft: a sentence the author cut, put back by a reader, is the author's, whoever quoted it.
var C_CUT=C_OPEN+' Doors open half an hour early for coffee. Bring a friend.';
var cO=cRun(null,C_CUT+'\n'); cRound(cO,'01-battle','--n','Say what works.',{'seat-1':{prose:'I would keep all of it: "'+C_CUT+'"'},'seat-2':{prose:'The middle sentence can go.'}});
write(path.join(proj,'copy-draft-2.md'),C_DRAFT); check(node('add-draft.js',['--run',cO,'--file','copy-draft-2.md']).status===0,'a second draft, the middle sentence cut');
var rO=cRound(cO,'02-battle','--sfq','Rewrite it as you would send it.',{'seat-1':{rw:C_OPEN+' Come and meet the readers of your street.'},'seat-2':{rw:C_CUT}});
check(rO['seat-2']===null,'a sentence of the author\'s earlier draft put back is the author\'s: no copy of the reader who quoted it; got '+JSON.stringify(rO['seat-2']));
// A draft added after a packet was built was not the author's text when the seat read it: the drafts set aside are the
// ones the run held when that packet was built. So a rewrite the person adopts as the next draft keeps its mark in the
// round that copied it, and is the author's from the next packet on. The adoption stands at each of its places: before the
// sharing round's packets, between a packet and its answer, and after the round; then in the round after it.
var C_ASKED='Can we close this month?\n', C_TAKEN='Sign the supply contract before the new prices start on Monday morning.';
['before the packets','before the answer','after the round','after the round, no line in the log'].forEach(function(when,w){
  var r=cRun(null,C_ASKED), d='copy-adopted-'+w+'.md'; write(path.join(proj,d),C_TAKEN+' We will send the invoice.\n');
  function adopt(){ if(w===3)write(path.join(r,'draft-2.md'),read(path.join(proj,d))); else check(node('add-draft.js',['--run',r,'--file',d]).status===0,'adopted ('+when+'): add-draft'); }
  cRound(r,'01-battle','--n','Rewrite it.',{'seat-1':{rw:'Could the warehouse ship a smaller first order in spring?'},'seat-2':{rw:C_TAKEN}});
  if(w===0)adopt();
  var got;
  if(w===1){
    write(path.join(proj,'copy-again.md'),'Rewrite it again.\n');
    check(node('packet.js',['--run',r,'--round','02-battle','--seat','seat-1','--sfq','copy-again.md']).status===0,'adopted ('+when+'): packet');
    adopt();
    var f=path.join(r,'rounds','02-battle','seat-1.answer.md'); write(f,'Answer\n'+cFence(C_TAKEN)+'\nIt is clear.\n\nTo the crew\nI take it.\n'); node('check-answer.js',[f,'--run',r]);
    got=logOf(r).filter(function(e){ return e.event==='answer.checked'&&e.round==='02-battle'; }).pop().copy;
  }else got=cRound(r,'02-battle','--sfq','Rewrite it again.',{'seat-1':{rw:C_TAKEN},'seat-2':{rw:'Our buyers need the old price held until Friday to decide.'}})['seat-1'];
  check(w===0?got===null:isCopyOf(got,'seat-2')&&got.share===1,'adopted ('+when+'): the check\'s copy; got '+JSON.stringify(got));
  if(w>1)adopt();
  function cell(){ return lib.runState(r).rounds.filter(function(x){ return x.round==='02-battle'; })[0].cells['seat-1']; }
  check(w===0?cell().copy===null:isCopyOf(cell().copy,'seat-2')&&/copy of Test Beta/.test(cell().mark),'adopted ('+when+'): the state keeps the mark the check made; got '+JSON.stringify([cell().copy,cell().mark]));
  node('render-record.js',['--run',r]); node('render-board.js',['--run',r]);
  check(/critique · copy of Test Beta \|/.test(read(path.join(r,'record.md')))===(w!==0)&&/Rewrite · a copy of Test Beta's/.test(read(path.join(r,'board.html')))===(w!==0),'adopted ('+when+'): the record and the board keep the mark');
  if(w===2){
    var next=cRound(r,'03-battle','--sfq','Rewrite it once more.',{'seat-1':{rw:C_TAKEN},'seat-2':{rw:C_TAKEN}});
    check(next['seat-1']===null&&next['seat-2']===null,'adopted: from the next packet on the text is the author\'s, and handing it back is no copy; got '+JSON.stringify([next['seat-1'],next['seat-2']]));
    check(isCopyOf(cell().copy,'seat-2'),'adopted: a later round leaves the mark of the round that copied');
  }
});
// The cut is the round's first packet, whatever comes after it: a packet of the round built again once the adopted draft
// stands (another reader's, or this seat's own) moves nothing, and check-answer.js names the copy itself. No file's time
// is read: the run copied elsewhere, every file given one time, then the draft the oldest, gives the same marks.
['before the answer','after the answer'].forEach(function(when,w){
  var r=cRun(null,C_ASKED), d='copy-rebuilt-'+w+'.md', f=path.join(r,'rounds','02-battle','seat-1.answer.md'); write(path.join(proj,d),C_TAKEN+' We will send the invoice.\n');
  cRound(r,'01-battle','--n','Rewrite it.',{'seat-1':{rw:'Could the warehouse ship a smaller first order in spring?'},'seat-2':{rw:C_TAKEN}});
  write(path.join(proj,'copy-rebuilt.md'),'Rewrite it again.\n');
  function build(s){ var b=node('packet.js',['--run',r,'--round','02-battle','--seat',s,'--sfq','copy-rebuilt.md']); check(b.status===0,'rebuilt ('+when+'): packet '+s+' '+b.stderr); }
  function answer(){ write(f,'Answer\n'+cFence(C_TAKEN)+'\nIt is clear.\n\nTo the crew\nI take it.\n'); return node('check-answer.js',[f,'--run',r]).stdout; }
  build('seat-1'); build('seat-2'); if(w)answer();
  check(node('add-draft.js',['--run',r,'--file',d]).status===0,'rebuilt ('+when+'): add-draft');
  build('seat-1'); build('seat-2'); if(w)fs.unlinkSync(f);
  var said=answer(), got=logOf(r).filter(function(e){ return e.event==='answer.checked'&&e.round==='02-battle'; }).pop().copy;
  check(packetLine(r,'02-battle','seat-1').draft==='draft.md'&&isCopyOf(got,'seat-2')&&got.share===1&&/copy/i.test(said),'rebuilt ('+when+'): the packet built again after the draft was adopted still reads draft.md, and check-answer.js names the copy; got '+JSON.stringify([got,said]));
  function marks(run){ return JSON.stringify(lib.runState(run).rounds.map(function(x){ return ['seat-1','seat-2'].map(function(s){ return [x.cells[s].copy,x.cells[s].mark]; }); })); }
  var want=marks(r), moved=path.join(proj,'moved-'+w), t=new Date('2026-01-01T00:00:00Z'); fs.cpSync(r,moved,{recursive:true});
  (function same(p){ if(fs.statSync(p).isDirectory())fs.readdirSync(p).forEach(function(n){ same(path.join(p,n)); }); fs.utimesSync(p,t,t); })(moved);
  var one=marks(moved); fs.utimesSync(path.join(moved,'draft-2.md'),new Date(0),new Date(0)); var two=marks(moved);
  check(/copy of Test Beta/.test(want)&&one===want&&two===want,'rebuilt ('+when+'): a copied run whose files hold other times gives the same marks; got '+[want,one,two].join(' | '));
});
// A packet built on an older draft by name: every draft the run held then is the author's, the newer one too.
(function(){
  var r=cRun(null,C_ASKED); write(path.join(proj,'copy-newer.md'),C_TAKEN+'\n'); check(node('add-draft.js',['--run',r,'--file','copy-newer.md']).status===0,'older draft named: add-draft');
  cRound(r,'01-battle','--n','Say what works.',{'seat-1':{prose:'The ask.'},'seat-2':{prose:'Keep this: "'+C_TAKEN+'"'}});
  write(path.join(proj,'copy-older.md'),'Rewrite it.\n');
  check(node('packet.js',['--run',r,'--round','02-battle','--seat','seat-1','--sfq','copy-older.md','--draft','draft.md']).status===0,'older draft named: packet');
  var l=packetLine(r,'02-battle','seat-1'), f=path.join(r,'rounds','02-battle','seat-1.answer.md'); write(f,'Answer\n'+cFence(C_TAKEN)+'\nIt is clear.\n\nTo the crew\nNone.\n'); node('check-answer.js',[f,'--run',r]);
  var c=logOf(r).filter(function(e){ return e.event==='answer.checked'&&e.round==='02-battle'; }).pop().copy;
  check(l.draft==='draft.md'&&c===null,'a packet built on draft.md while the run held draft-2.md: the text of draft-2.md is the author\'s; got '+JSON.stringify([l.draft,c]));
})();
// The brief's words and the prompt's words are the author's too.
write(path.join(proj,'copy-brief.md'),'Every letter of ours closes with this line: Members bring one guest free of charge every single month.\n');
var cP=cRun(['--brief','copy-brief.md']); cRound(cP,'01-battle','--n','Say what works.',{'seat-1':{prose:'Keep "'+C_OPEN+'" and close as the brief asks: "Members bring one guest free of charge every single month."'},'seat-2':{prose:'The close is flat.'}});
var rP=cRound(cP,'02-battle','--sfq','Rewrite it. End with "See you on Saturday at noon sharp, rain or shine."',{'seat-1':{rw:'Come along. See you on Saturday at noon sharp, rain or shine.'},'seat-2':{rw:C_OPEN+' Members bring one guest free of charge every single month.'}});
var rP3=cRound(cP,'03-battle','--sfq','Rewrite it. End with "See you on Saturday at noon sharp, rain or shine."',{'seat-1':{rw:'Come along. See you on Saturday at noon sharp, rain or shine.'},'seat-2':{rw:'Do join us. See you on Saturday at noon sharp, rain or shine.'}});
check(rP['seat-2']===null,'the brief\'s own line in a rewrite is the author\'s: no copy of the reader who quoted the brief; got '+JSON.stringify(rP['seat-2']));
check(rP3['seat-2']===null&&rP3['seat-1']===null,'the words the prompt gave, used by both, are the author\'s; got '+JSON.stringify([rP3['seat-1'],rP3['seat-2']]));
// The measure itself, on generated rewrites of words that stand in one place each, so every count is known before the code
// runs: `ka` sentences of the author's kept and `ko` of the seat's own (eight words each, six runs), `m` words taken from
// the other reader in one stretch (m-2 runs), `j` new words of the seat's. The source holds the kept sentences or not.
function gWords(p,n){ var w=[]; for(var i=1;i<=n;i++)w.push(p+'x'+i); return w; }
function gRuns(t){ var w=t.split(/\s+/).filter(Boolean), o=Object.create(null); for(var i=0;i+3<=w.length;i++)o[w.slice(i,i+3).join(' ')]=true; return o; }
var gBuilt=0, gWrong=[], gNew=0, gLost=0;
[0,1,3].forEach(function(ka){ [0,1].forEach(function(ko){ [0,1,2,3,4,5,6,7,8,9,10,12,16].forEach(function(m){ [0,1,2,3,4,5,6,8,12].forEach(function(j){ [true,false].forEach(function(srcKept){ [true,false].forEach(function(srcOwn){
  var kept=[], aside=Object.create(null), src=['other','filler'];
  for(var a=1;a<=ka;a++){ var s=gWords('author'+a,8); kept=kept.concat(s); Object.assign(aside,gRuns(s.join(' '))); if(srcKept)src=src.concat(s,['gap'+a]); }
  for(var o=1;o<=ko;o++){ var z=gWords('own'+o,8); kept=kept.concat(z); Object.assign(aside,gRuns(z.join(' '))); if(srcOwn)src=src.concat(z,['hole'+o]); }
  var taken=gWords('taken',m), rewrite=kept.concat(taken,gWords('fresh',j)).join(' '), source=src.concat(taken,['tail','end']).join(' ');
  var total=Math.max(0,kept.length+m+j-2), left=total-6*(ka+ko), found=Math.max(0,m-2); if(total===0)left=0;
  var want=left>=5&&found/left>=0.6, got=lib.copyShare(rewrite,source,aside)>=lib.COPY_SHARE, before=lib.copyShare(rewrite,source)>=lib.COPY_SHARE; gBuilt++;
  if(got!==want)gWrong.push('ka '+ka+' ko '+ko+' m '+m+' j '+j+' source holds the kept '+srcKept+'/'+srcOwn+': '+found+' of '+left+' left, wanted '+want+', got '+got);
  // A mark where the measure of all runs made none: only when the reader kept sentences the source does not hold.
  if(want&&!before){ gNew++; if(!((ka>0&&!srcKept)||(ko>0&&!srcOwn)))gWrong.push('a new mark outside the one class: ka '+ka+' ko '+ko+' m '+m+' j '+j+' '+srcKept+'/'+srcOwn); }
  if(!want&&before)gLost++;
}); }); }); }); }); });
check(gBuilt>2000&&!gWrong.length&&gNew>0&&gLost>0,'the measure on '+gBuilt+' generated rewrites: each mark is the rule\'s ('+gNew+' made where the old measure made none, each in the one named class; '+gLost+' no longer made); '+gWrong.length+' wrong, the first: '+gWrong[0]);
check(lib.COPY_FLOOR===5&&lib.copyShare('a b c d e f','a b c d e f',Object.create(null))===0&&lib.copyShare('a b c d e f g','a b c d e f g',Object.create(null))===1,'under five runs left nothing is judged; at five the share is taken');
check(/\(its new three-word runs in common, 60 in 100 or more of five or more is a copy\)/.test(skill('battle')),'the battle skill says what the copy check measures');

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
  function begin(n,name){ write(path.join(proj,name+'.md'),words(n)+'\n'); return node('new-run.js',['--draft',name+'.md','--no-brief','--stage','battle','--name',name,'--model','Test Model']).stdout.trim(); }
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
