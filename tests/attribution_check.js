// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// attribution_check.js: which model gave which read. One read has one measurement, and wherever a seat's label
// stands beside an answer, a measured model that is not the label's is said, in the words of one function.
//
// Runs the REAL new-run.js, packet.js, check-answer.js, render-record.js, render-board.js and render-state.js,
// and the REAL hooks/show-result.js on the start call as the host hands it, in a throwaway project under the OS
// temp folder. Invented model names only. Pins:
//   - The hook writes one seat.model line per read (`read`: answer, crew, sn or redflag), also when two reads of
//     one round started on the same model, and writes nothing twice for one read.
//   - A mismatch is said on the checker's line, the short form, the record, the board, the state and the next
//     packet; the label, seats.json and the packet's heading stay the recorded name; a reader on its label's
//     model gets no word.
//   - An answer and its second pass, the two final reads, and a first and a second start of one read each keep
//     their own model. A start logged after an answer's check did not write that answer.
//   - A read with no measurement says so. A log line written before reads were named says it does not know which.
//   - A copied rewrite is named by the label it was sent under, and the mismatch rides with it.
// Run from the repository root:   node tests/attribution_check.js
// Exit 0 on pass, 1 on any failure, one line per failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var plugin=path.resolve(__dirname,'..','plugins','combat-writing'), scripts=path.join(plugin,'scripts');
var lib=require(path.join(scripts,'lib.js'));
var tmp=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'cw-attribution-')));
var checks=0, failures=[];
function check(ok,what){ checks++; if(!ok)failures.push(what); }
function read(p){ return fs.readFileSync(p,'utf8'); }
function count(text,s){ return text.split(s).length-1; }
function node(script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:tmp,encoding:'utf8'}); }
fs.writeFileSync(path.join(tmp,'draft.md'),'Dear board,\n\nBuy the company this week. The price is low and the team is ready to move.\n\nYours.\n');
fs.writeFileSync(path.join(tmp,'sn.txt'),'Where do you agree?\n');

var n=0;
function newRun(){ return node('new-run.js',['--draft','draft.md','--no-brief','--stage','sparring','--name','run'+(++n),'--session-model','alpha','--model-2','beta']).stdout.trim(); }
function packet(run,round,seat,more){ var r=node('packet.js',['--run',run,'--round',round,'--seat',seat].concat(more||[])); check(r.status===0,'packet.js '+round+' '+seat+' '+(more||[]).join(' ')+': exit '+r.status+' '+r.stderr.slice(0,200)); }
function start(run,round,file,model,passed){
  var pk=path.join(run,'rounds',round,file+'.packet.md');
  var ti={subagent_type:'cw:seat',prompt:'Packet: '+pk+'\nAnswer file: '+pk.replace('.packet.','.answer.'),run_in_background:true}; if(passed)ti.model=passed;
  var r=cp.spawnSync(process.execPath,[path.join(plugin,'hooks','show-result.js')],{input:JSON.stringify({cwd:tmp,hook_event_name:'PostToolUse',tool_name:'Agent',tool_input:ti,tool_response:{status:'async_launched',resolvedModel:model}}),encoding:'utf8'});
  check(r.status===0&&r.stdout===''&&r.stderr==='','the hook on a start: silent, exit 0');
}
function answer(run,round,file,text){
  var p=path.join(run,'rounds',round,file+'.answer.md'); fs.writeFileSync(p,text);
  return node('check-answer.js',[p,'--run',run]).stdout.split('\n')[0];
}
function logOf(run){ return read(path.join(run,'log.jsonl')).split('\n').filter(Boolean).map(function(l){ return JSON.parse(l); }); }
function starts(run){ return logOf(run).filter(function(e){ return e.event==='seat.model'; }); }
function record(run){ node('render-record.js',['--run',run]); return read(path.join(run,'record.md')); }
function board(run){ node('render-board.js',['--run',run]); return read(path.join(run,'board.html')); }
function short(run){ return node('render-record.js',['--run',run,'--short','--print']).stdout; }
function modelsOf(text){ return (/^\*\*Models:\*\* (.*)$/m.exec(text)||[])[1]||''; }
// The part of the record under one heading, up to the next heading.
function under(text,heading){ var i=text.indexOf('\n'+heading+'\n'); if(i<0)return ''; var rest=text.slice(i+heading.length+2), j=rest.search(/\n#{1,4} /); return j<0?rest:rest.slice(0,j); }
function other(seat,got,shown,passed){ return 'Measured at its start: '+seat+' started on '+got+', not '+shown+' as recorded; '+(passed?'passed at start: '+passed:'none passed at start')+'.'; }
function none(seat){ return 'Measured at its start: nothing; which model '+seat+' started on is not known, and beta is the name as recorded.'; }
var R1='01-sparring', R2='02-battle', R3='04-final', RF='01-final';
var REWRITE='Buy the company this week, because the price is low and the team is ready to move at once.';

// 1. A mismatch, on every surface.
var a=newRun(), seatsBefore=read(path.join(a,'seats.json')), G=other('seat-2','gamma','beta','beta');
packet(a,R1,'seat-1',['--rate']); packet(a,R1,'seat-2',['--rate']);
start(a,R1,'seat-1','alpha'); start(a,R1,'seat-2','gamma','beta');
var c1=answer(a,R1,'seat-1','RATING: 6/10\nThe price is claimed, never shown.\n'), c2=answer(a,R1,'seat-2','RATING: 8/10\nThe ask lands in the first line.\n');
check(c2.indexOf('seat-2 beta finished round '+R1+': OK rating 8/10')===0&&c2.indexOf(G)>0,'checker: the mismatch stands on the line that names the label, got '+c2);
check(!/easured/.test(c1),'checker: a reader on its label\'s model gets no word, got '+c1);
var s1=modelsOf(short(a)), M1='Measured at the start: seat-2 started on gamma, not beta as recorded ('+R1+').';
check(s1==='Not on this session\'s model (alpha): seat-2 on beta. '+M1,'short form: the Models line says the mismatch, got '+s1);
var r1=record(a);
check(modelsOf(r1)===s1&&under(r1,'#### beta (Anthropic), seat-2').indexOf('*'+G+'*')>=0,'record: the Models line and the line under the label');
check(!/easured/.test(under(r1,'#### alpha (Anthropic), seat-1')),'record: no word under seat-1\'s label');
var b1=board(a);
check(b1.indexOf('<p class="final mismatch">'+lib.escapeHtml(G)+'</p>')>0&&b1.indexOf('<b>Models</b> · '+lib.escapeHtml(s1))>0,'board: the card and the strip say the mismatch');
var state=JSON.parse(node('render-state.js',['--run',a]).stdout);
check(state.models_line===s1,'state: models_line is the same line, got '+state.models_line);
packet(a,R2,'seat-1',['--sfq',path.join(tmp,'sn.txt')]);
function between(text,part,from,to){ var i=text.indexOf(from), k=text.indexOf(part,i), j=text.indexOf(to,i); return i>=0&&k>i&&k<j; }
var pk=read(path.join(a,'rounds',R2,'seat-1.packet.md')), HEAD='### beta (Anthropic), seat-2\n';
check(between(pk,G,HEAD,'The ask lands')&&count(pk,'started on')===1,'packet: the mismatch stands between the label and the answer, once');
var carried=lib.packetCarried(pk);
check(carried&&carried.carried.length===1&&carried.carried[0].label==='beta (Anthropic), seat-2'&&!/easured/.test(carried.carried[0].text),'packet: read back, the label is the recorded one and the line is no part of the answer');

// A battle round's second pass on a third model.
packet(a,R2,'seat-2',['--sfq',path.join(tmp,'sn.txt')]); start(a,R2,'seat-1','alpha'); start(a,R2,'seat-2','gamma','beta');
answer(a,R2,'seat-1','Answer\n\nThe close is weak.\n\nTo the crew\n\nbeta is right on the ask.\n'); answer(a,R2,'seat-2','Answer\n\nThe middle sags.\n\nTo the crew\n\nalpha misses the price.\n');
packet(a,R2,'seat-2',['--crew']); start(a,R2,'seat-2.crew','delta','beta');
var c3=answer(a,R2,'seat-2.crew','I part with alpha: the close is not weak.\n'), D=other('seat-2','delta','beta','beta');
check(c3.indexOf(D)>0&&c3.indexOf('gamma')<0,'checker: a second pass on a third model names that one alone, got '+c3);
check(read(path.join(a,'seats.json'))===seatsBefore,'seats.json: byte for byte what it was');
packet(a,'03-battle','seat-1',['--sn',path.join(tmp,'sn.txt')]);
var pk3=read(path.join(a,'rounds','03-battle','seat-1.packet.md'));
check(between(pk3,G,HEAD,'The middle sags')&&between(pk3,D,'This seat\'s second pass','I part with alpha')&&count(pk3,'started on')===2,'packet: the answer and its second pass each have their own line, over them');
var r2=under(record(a).split('### Round '+R2)[1]||'','#### beta (Anthropic), seat-2');
check(between(r2,G,'','The middle sags')&&between(r2,D,'The middle sags','I part with alpha'),'record: the answer and its second pass each under their own model');
check(board(a).indexOf('<p class="mismatch">'+lib.escapeHtml(D)+'</p>')>0,'board: the second pass has its own line in the fold');
var M2='Measured at the start: seat-2 started on gamma, not beta as recorded ('+R1+', '+R2+'); seat-2 started on delta, not beta as recorded ('+R2+' second pass).';
check(modelsOf(short(a)).indexOf(M2)>0,'short form: both models of the round, got '+modelsOf(short(a)));

// 2. The two final reads, each on its own model.
packet(a,R3,'seat-2',['--final','sn']); packet(a,R3,'seat-2',['--final','redflag']);
start(a,R3,'seat-2.sn','delta','beta'); start(a,R3,'seat-2.redflag','epsilon','beta');
var E=other('seat-2','epsilon','beta','beta');
var c4=answer(a,R3,'seat-2.sn','S/N RATIO: 80%\nTight.\n'), c5=answer(a,R3,'seat-2.redflag','NO RED FLAGS\nClean.\n');
check(c4.indexOf(D)>0&&c5.indexOf(E)>0,'checker: each final read names its own model, got '+c4+' / '+c5);
var r3=record(a), sn=under(r3,'#### beta (Anthropic), seat-2 — S/N ratio'), rf=under(r3,'#### beta (Anthropic), seat-2 — red flags');
check(sn.indexOf(D)>=0&&sn.indexOf('epsilon')<0&&rf.indexOf(E)>=0&&rf.indexOf('delta')<0,'record: delta under the S/N read, epsilon under the red flags');
['01-sparring: started on gamma;','02-battle: started on gamma;','02-battle, second pass: started on delta;','04-final, S/N read: started on delta;','04-final, red-flag read: started on epsilon;'].forEach(function(l){ check(r3.indexOf('\n- seat-2, round '+l)>0,'record: one measured line per read, each named: "seat-2, round '+l+'"'); });
var b3=board(a);
check(b3.indexOf('<p class="mismatch">'+lib.escapeHtml(E)+'</p>')>0&&count(b3,'<p class="mismatch">'+lib.escapeHtml(D)+'</p>')===2,'board: each final read\'s fold says its own model');
check(modelsOf(short(a)).indexOf('seat-2 started on delta, not beta as recorded ('+R2+' second pass, '+R3+' S/N read); seat-2 started on epsilon, not beta as recorded ('+R3+' red-flag read).')>0,'short form: every read under its own model, got '+modelsOf(short(a)));

// 3. Two reads of a round on one model: two lines; one read started twice on it: one line.
var b=newRun(); packet(b,RF,'seat-2',['--final','sn']); packet(b,RF,'seat-2',['--final','redflag']);
start(b,RF,'seat-2.sn','beta','beta'); start(b,RF,'seat-2.redflag','beta','beta'); start(b,RF,'seat-2.redflag','beta','beta');
check(JSON.stringify(starts(b).map(function(e){ return [e.read,e.model]; }))==='[["sn","beta"],["redflag","beta"]]','the hook: one line per read and none twice, got '+JSON.stringify(starts(b)));

// 4. A read sent back once and started again on another model, then a start that wrote nothing.
var d=newRun(); packet(d,R1,'seat-2',['--rate']);
start(d,R1,'seat-2','gamma','beta'); var bad=answer(d,R1,'seat-2','No rating line here.\n');
start(d,R1,'seat-2','delta','beta'); var good=answer(d,R1,'seat-2','RATING: 5/10\nThin.\n');
check(bad.indexOf('FAIL')>0&&bad.indexOf(G)>0&&good.indexOf('OK')>0&&good.indexOf(D)>0,'a second start: each check names the start that wrote what it read, got '+bad+' / '+good);
start(d,R1,'seat-2','epsilon','beta');
var r4=record(d), u4=under(r4,'#### beta (Anthropic), seat-2');
check(u4.indexOf(D)>=0&&u4.indexOf('epsilon')<0,'a start after the check that wrote nothing is not the answer\'s model, got '+u4.slice(0,300));
check((r4.match(/^- seat-2, round 01-sparring: started on (gamma|delta|epsilon);/gm)||[]).length===3,'record: every start is listed, none written over');

// 5. A read with no measurement says so.
var u=newRun(); packet(u,R1,'seat-1'); packet(u,R1,'seat-2'); start(u,R1,'seat-1','alpha');
answer(u,R1,'seat-1','The price is claimed.\n'); var c6=answer(u,R1,'seat-2','The ask lands.\n');
check(c6.indexOf(none('seat-2'))>0,'checker: a read nobody measured says so, got '+c6);
var su=modelsOf(short(u)), ru=record(u);
check(/ Not measured at the start: seat-2 \(01-sparring\)\.$/.test(su),'short form: the read nobody measured is named, got '+su);
check(under(ru,'#### beta (Anthropic), seat-2').indexOf(none('seat-2'))>=0&&board(u).indexOf(lib.escapeHtml(none('seat-2')))>0,'record and board: the read nobody measured says so');
packet(u,R2,'seat-1',['--sfq',path.join(tmp,'sn.txt')]);
check(read(path.join(u,'rounds',R2,'seat-1.packet.md')).indexOf(none('seat-2'))>0,'packet: the read nobody measured says so');

// 6. A log from before reads were named: what it holds is said, and which read it was is not guessed.
var o=newRun(); packet(o,RF,'seat-2',['--final','sn']); packet(o,RF,'seat-2',['--final','redflag']);
['delta','epsilon'].forEach(function(m){ fs.appendFileSync(path.join(o,'log.jsonl'),JSON.stringify({ts:'2026-12-01T10:00:00.000Z',event:'seat.model',seat:'seat-2',round:RF,model:m,passed:'beta',at:'start',by:'hook'})+'\n'); });
var c7=answer(o,RF,'seat-2.sn','S/N RATIO: 80%\nTight.\n');
check(c7.indexOf('Measured in this round: seat-2 started on delta and on epsilon; which start gave this answer is not known, and beta is the name as recorded.')>0,'an older log: both models, and which read is not guessed, got '+c7);
check(/ Which start gave which read, the log does not say: seat-2 started on delta and on epsilon \(01-final S\/N read\)\./.test(modelsOf(short(o))),'an older log: the Models line says the same, got '+modelsOf(short(o)));

// 7. A copied rewrite names the label it was sent under, with the mismatch.
var w=newRun(); fs.writeFileSync(path.join(tmp,'q.txt'),'Rewrite the draft.\n');
['seat-1','seat-2'].forEach(function(s){ packet(w,R1,s,['--question',path.join(tmp,'q.txt')]); });
start(w,R1,'seat-1','alpha'); start(w,R1,'seat-2','gamma','beta');
var RW=lib.REWRITE_BEGIN+'\n'+REWRITE+'\n'+lib.REWRITE_END+'\nShorter.\n';
answer(w,R1,'seat-1',lib.REWRITE_BEGIN+'\nHold the vote until the numbers are in and the seller has answered.\n'+lib.REWRITE_END+'\nSlower.\n'); answer(w,R1,'seat-2',RW);
fs.writeFileSync(path.join(tmp,'q2.txt'),'Rewrite the draft again.\n');
packet(w,R2,'seat-1',['--sfq',path.join(tmp,'q2.txt')]); start(w,R2,'seat-1','alpha');
var c8=answer(w,R2,'seat-1',lib.SECTION_LABELS?'Answer\n'+RW+'\nTo the crew\n\nbeta is right.\n':RW);
check(/the rewrite is a copy of beta's/.test(c8)&&c8.indexOf(G)>0,'checker: a copy is named by the label and the mismatch rides with it, got '+c8);

fs.rmSync(tmp,{recursive:true,force:true});
failures.forEach(function(f){ console.log('FAIL '+f); });
console.log((failures.length?'attribution_check: '+failures.length+' failure(s), ':'attribution_check: all passed, ')+checks+' checks');
process.exit(failures.length?1:0);
