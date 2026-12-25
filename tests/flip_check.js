// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// flip_check.js: a changed rating is two numbers, and nothing judges the change.
//
// A seat rates only when the person asks (`rate` in sparring, `rerate` in battle, or the person's own words, which the
// host passes as --rate). A seat whose number changed says why in its own words, and no code reads them: the record,
// the board and the state show the earlier number beside the new one, and that is all.
//
// What it pins:
//   - No rating unless asked: a sparring packet built without --rate asks for none (the no-rating line, the critique
//     contract on its log line); with --rate it asks for RATING: X/10, never 7, first.
//   - No credit: no packet says MOVED BY, Stand, a passage reference or a verdict; credit.js and check-flip.js are
//     gone, and lib exports no credit or verdict reader.
//   - Two numbers: a rated answer after a rated one is "held" when the number is the same and "was N" when it changed,
//     in the record's cell, the board's badge and the state's cell (flip, from), whatever the answer's words say: a
//     MOVED BY line or none changes nothing.
//   - A rating with no earlier one is shown alone; an answer in a round that asked for no rating is a critique, and a
//     RATING line it holds anyway is no error and no number.
//   - No skill and no line of CLAUDE.md says "verdict line": no packet asks for one.
//   - The packet tells the seat its latest number and to say why in its own words if the new one differs
//     (lib.CHANGED_RATING_LINE); the build logs the number it stated (own_rating_was), which the record reads.
//
// Run from the repository root: node tests/flip_check.js. Exit 0 on pass, 1 on any failure, one line per failure.
'use strict';
var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var root=path.join(__dirname,'..'), scripts=path.join(root,'plugins','combat-writing','scripts');
var lib=require(path.join(scripts,'lib.js'));
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function read(p){ return fs.readFileSync(p,'utf8'); }
var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-flip-'));
function node(script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:proj,encoding:'utf8'}); }
function logOf(run){ return read(path.join(run,'log.jsonl')).trim().split('\n').map(function(l){ return JSON.parse(l); }); }
function packetLine(run,round,seat){ return logOf(run).filter(function(e){ return e.event==='packet.built'&&e.round===round&&e.seat===seat; }).pop(); }

// The parts that are gone.
check(!fs.existsSync(path.join(scripts,'credit.js'))&&!fs.existsSync(path.join(scripts,'check-flip.js')),'credit.js and check-flip.js are gone');
['checkFlip','flipInputs','movedByOf','movedByLines','creditReasons','creditWords','MOVED_BY_LINE','MOVED_BY_LABEL','passageRef','passageLine','passageLineOf','ratedVerdict','verdictOf','verdictPhrases','VERDICT_SENTENCE_LINE','normalizeQuote','holdsWords'].forEach(function(n){
  check(!(n in lib),'lib exports no '+n);
});

fs.writeFileSync(path.join(proj,'draft.md'),'Dear board,\n\nBuy the company before the quarter closes.\n');
var run=node('new-run.js',['--readers','1','--draft','draft.md','--name','flip','--model','Test Model']).stdout.trim();
var seats=JSON.parse(read(path.join(run,'seats.json')));
seats.seats.push({id:'seat-2',model:'Model Two',company:'Two Inc.',provider:'test-fixture',source:'test fixture: an outside seat'});
fs.writeFileSync(path.join(run,'seats.json'),JSON.stringify(seats,null,2)+'\n');

// 1. No rating unless asked.
node('packet.js',['--run',run,'--round','01-sparring','--seat','seat-1']);
var p0=read(path.join(run,'rounds','01-sparring','seat-1.packet.md'));
check(p0.indexOf(lib.NO_RATING_LINE)>=0&&p0.indexOf('RATING: X/10')<0&&packetLine(run,'01-sparring','seat-1').contract==='critique','a sparring packet with no --rate asks for no rating');
node('packet.js',['--run',run,'--round','01-sparring','--seat','seat-1','--rate']);
node('packet.js',['--run',run,'--round','01-sparring','--seat','seat-2','--rate']);
var p1=read(path.join(run,'rounds','01-sparring','seat-1.packet.md'));
check(p1.indexOf(lib.RATING_FIRST_LINE)>=0&&p1.indexOf(lib.NO_RATING_LINE)<0&&packetLine(run,'01-sparring','seat-1').contract==='rating','with --rate the packet asks for the rating line first');
fs.writeFileSync(path.join(run,'rounds','01-sparring','seat-1.answer.md'),'RATING: 8/10\nThe ask is clear.\n');
fs.writeFileSync(path.join(run,'rounds','01-sparring','seat-2.answer.md'),'RATING: 4/10\nThe ask is buried under the greeting.\n');
['seat-1','seat-2'].forEach(function(s){ node('check-answer.js',[path.join(run,'rounds','01-sparring',s+'.answer.md'),'--run',run]); });

// 2. A rated battle round: the packet states the latest number and asks for the reason in the seat's own words.
fs.writeFileSync(path.join(proj,'sn.md'),'read each other and rate again\n');
['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',run,'--round','02-battle','--seat',s,'--sn','sn.md','--rerate']); });
var p2=read(path.join(run,'rounds','02-battle','seat-1.packet.md'));
check(p2.indexOf('The latest rating in this seat was 8/10, in round 01-sparring, by '+lib.seatLabel(lib.readSeats(run).seats[0])+'. '+lib.CHANGED_RATING_LINE)>=0&&packetLine(run,'02-battle','seat-1').own_rating_was===8,'the packet states the latest number and asks why in the seat\'s own words; the build logs the number');
[p0,p1,p2].forEach(function(p,i){
  var own=p.slice(0,p.indexOf('## The other seats'));
  check(!/MOVED BY|\bStand\b|Passage \[|verdict line|verdict sentence|your verdict|\[\d+[AB]\]/.test(i===2?own:p),'packet '+i+' says nothing of a credit, Stand, a reference or a verdict');
});

// 3. Two numbers, nothing judged, whatever the words say.
var bodies={
  'seat-1':'RATING: 6/10\nAnswer\n\nNot ready after all.\n\nTo the crew\n\nMOVED BY [2A]: "words that stand nowhere"\n',
  'seat-2':'RATING: 4/10\nAnswer\n\nStill buried.\n\nTo the crew\n\nNothing moved me.\n'
};
Object.keys(bodies).forEach(function(s){ fs.writeFileSync(path.join(run,'rounds','02-battle',s+'.answer.md'),bodies[s]); node('check-answer.js',[path.join(run,'rounds','02-battle',s+'.answer.md'),'--run',run]); });
var c1=lib.roundCell(run,seats.seats[0],'02-battle',seats.seats,lib.readLog(run)), c2=lib.roundCell(run,seats.seats[1],'02-battle',seats.seats,lib.readLog(run));
check(c1.kind==='changed'&&c1.from===8&&c1.rating===6&&c1.mark==='was 8'&&c1.title==='was 8/10 in round 01-sparring, now 6/10','a changed number: kind changed, was 8, now 6, nothing judged; got '+JSON.stringify({k:c1.kind,f:c1.from,r:c1.rating,m:c1.mark,t:c1.title}));
check(c2.kind==='held'&&c2.from===4&&c2.rating===4&&c2.mark==='held','the same number: held, with no word asked of the seat; got '+JSON.stringify({k:c2.kind,f:c2.from,m:c2.mark}));
var plain=bodies['seat-1'].replace(/MOVED BY[^\n]*\n/,'I was moved.\n');
fs.writeFileSync(path.join(run,'rounds','02-battle','seat-1.answer.md'),plain);
var c1b=lib.roundCell(run,seats.seats[0],'02-battle',seats.seats,lib.readLog(run));
check(c1b.kind===c1.kind&&c1b.mark===c1.mark&&c1b.title===c1.title,'KL-reason: the words under the header change nothing: a MOVED BY line or none, the cell is the same');
node('render-record.js',['--run',run]); node('render-board.js',['--run',run]); node('render-state.js',['--run',run,'--write']);
var rec=read(path.join(run,'record.md')), board=read(path.join(run,'board.html')), st=JSON.parse(read(path.join(run,'state.json')));
var row1=rec.split('\n').filter(function(l){ return /^\| Test Model \(Anthropic\), seat-1 \|/.test(l); })[0]||'';
var row2=rec.split('\n').filter(function(l){ return /^\| Model Two \(Two Inc\.\), seat-2 \|/.test(l); })[0]||'';
check(row1.split(' | ')[2]==='6/10 · was 8/10'&&row2.split(' | ')[2]==='4/10 · held','the record shows the two numbers; got '+row1+' / '+row2);
var table=rec.split('\n').filter(function(l){ return /^\|/.test(l); }).join('\n');
check(!/INVALID|valid|Stand|credit/i.test(table),'the record\'s scoreboard names no verdict on a change');
check(/Rating 6\/10<span class="mark">was 8<\/span>/.test(board)&&!/INVALID|flip-why/.test(board),'the board shows the earlier number on the badge and no verdict');
var sc=st.rounds.filter(function(r){ return r.round==='02-battle'; })[0].cells['seat-1'];
check(sc.flip==='changed'&&sc.from===8&&sc.rating===6,'the state carries the two numbers; got '+JSON.stringify({f:sc.flip,from:sc.from,r:sc.rating}));

// 4. A rating with nothing before it, and a RATING line where none was asked.
var r2=node('new-run.js',['--readers','1','--draft','draft.md','--name','flip2','--model','Test Model']).stdout.trim();
var s2=JSON.parse(read(path.join(r2,'seats.json'))).seats;
node('packet.js',['--run',r2,'--round','01-sparring','--seat','seat-1','--rate']);
fs.writeFileSync(path.join(r2,'rounds','01-sparring','seat-1.answer.md'),'RATING: 9/10\nThe ask leads.\n');
var f0=lib.roundCell(r2,s2[0],'01-sparring',s2,lib.readLog(r2));
check(f0.kind==='first'&&f0.mark===''&&f0.from===null,'a first rating stands alone');
fs.writeFileSync(path.join(proj,'nav.md'),'tighten the close\n');
node('packet.js',['--run',r2,'--round','02-battle','--seat','seat-1','--n','nav.md']);
fs.writeFileSync(path.join(r2,'rounds','02-battle','seat-1.answer.md'),'RATING: 3/10\nThe ask leads, the close is weak.\n');
var u=lib.roundCell(r2,s2[0],'02-battle',s2,lib.readLog(r2));
check(u.kind==='critique'&&u.rating===null,'a RATING line where none was asked is no error and no number; got '+JSON.stringify({k:u.kind,r:u.rating,why:u.reasons}));

// 5. The seat's own file says the same: rate only when asked, say why a number changed, no credit and no verdict.
var agentText=read(path.join(root,'plugins','combat-writing','agents','seat.md'));
check(/Rate only when it asks/.test(agentText)&&/Feedback is the default\./.test(agentText)&&/If the packet names an earlier rating in this seat and your new number differs, say why in your own words\./.test(agentText),'seat.md: rate only when asked, feedback the default, a changed number explained in the seat\'s own words');
check(!/MOVED BY|\bStand\b|invalid flip|verdict line|The number and the verdict must agree/.test(agentText),'seat.md: no credit line, no Stand, no verdict line, no agreement rule');
// No packet asks for a verdict line, so the host's skills and the wall say none does (the Fable read of 5484454, LOW 2):
// the phrase outlived the instruction in CLAUDE.md and two skills.
var skillsDir=path.join(root,'plugins','combat-writing','skills');
[['CLAUDE.md',read(path.join(root,'CLAUDE.md'))]].concat(fs.readdirSync(skillsDir).map(function(d){ return ['skills/'+d+'/SKILL.md',read(path.join(skillsDir,d,'SKILL.md'))]; })).forEach(function(f){
  check(!/verdict[\s-]*line/i.test(f[1]),f[0]+': says "verdict line" (or "verdict-line"), which no packet asks for');
});
// A rated cold reread (cloud Astra on 5591958): the packet stays blind, and the record, the board and the state still
// show the seat's latest earlier rating from the run beside the new one. Rounds: 01 rated 6, 02 feedback, 03 cold rated.
var cr=node('new-run.js',['--readers','1','--draft','draft.md','--name','coldre','--model','Test Model']).stdout.trim();
node('packet.js',['--run',cr,'--round','01-sparring','--seat','seat-1','--rate']);
fs.writeFileSync(path.join(cr,'rounds','01-sparring','seat-1.answer.md'),'RATING: 6/10\nThe ask is late.\n');
node('check-answer.js',[path.join(cr,'rounds','01-sparring','seat-1.answer.md'),'--run',cr]);
node('packet.js',['--run',cr,'--round','02-sparring','--seat','seat-1']);
fs.writeFileSync(path.join(cr,'rounds','02-sparring','seat-1.answer.md'),'The close still apologizes.\n');
node('check-answer.js',[path.join(cr,'rounds','02-sparring','seat-1.answer.md'),'--run',cr]);
node('packet.js',['--run',cr,'--round','03-sparring','--seat','seat-1','--cold','--rate']);
var coldPk=read(path.join(cr,'rounds','03-sparring','seat-1.packet.md'));
fs.writeFileSync(path.join(cr,'rounds','03-sparring','seat-1.answer.md'),'RATING: 8/10\nThe ask lands now.\n');
node('check-answer.js',[path.join(cr,'rounds','03-sparring','seat-1.answer.md'),'--run',cr]);
node('render-record.js',['--run',cr]); node('render-board.js',['--run',cr]);
var crRec=read(path.join(cr,'record.md')), crHtml=read(path.join(cr,'board.html'));
var crState=JSON.parse(node('render-state.js',['--run',cr]).stdout), crCell=crState.rounds[2].cells['seat-1'];
check(!/latest rating in this seat/.test(coldPk)&&coldPk.indexOf('6/10')<0,'cold reread: the packet stays blind to the earlier rating');
check(/\| 6\/10 \| critique \| 8\/10 · was 6\/10 \|/.test(crRec),'cold reread: the record shows the earlier number beside the new one; row '+((crRec.match(/\| [^|\n]*seat-1 \|[^\n]*/)||[''])[0]));
check(crCell.kind==='changed'&&crCell.from===6&&crCell.from_round==='01-sparring','cold reread: the state reads changed from 6 in 01-sparring, got '+JSON.stringify({kind:crCell.kind,from:crCell.from,from_round:crCell.from_round}));
check(/Rating 8\/10<span class="mark">was 6<\/span>/.test(crHtml),'cold reread: the board badge carries the earlier number');
node('packet.js',['--run',cr,'--round','04-sparring','--seat','seat-1','--cold','--rate']);
fs.writeFileSync(path.join(cr,'rounds','04-sparring','seat-1.answer.md'),'RATING: 8/10\nStill lands.\n');
node('check-answer.js',[path.join(cr,'rounds','04-sparring','seat-1.answer.md'),'--run',cr]);
var crHeld=JSON.parse(node('render-state.js',['--run',cr]).stdout).rounds[3].cells['seat-1'];
check(crHeld.kind==='held'&&crHeld.from===8,'cold reread at the same number: held, got '+JSON.stringify({kind:crHeld.kind,from:crHeld.from}));

failures.forEach(function(f){ console.log('FAIL '+f); });
console.log('flip_check: '+(failures.length?failures.length+' failure(s), ':'all passed, ')+passes+' checks');
process.exit(failures.length?1:0);
