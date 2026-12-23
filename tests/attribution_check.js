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
//   - A name and an id are compared by whole words and numbers: the short name a host's agent tool takes is its id's.
//   - Two starts before a check leave the answer's model unsaid, unless both ran on one or a fallback says which.
//   - A run that measured nothing says so once; a read nobody measured in a run that did is named. A log line written before reads were named says it does not know which.
//   - Each checked answer is bound to its own start: a restart that wrote nothing gets no credit for the text the first
//     start left, a second start that wrote the same words did write them, and a replacement no model was reported for
//     is said to be unknown, never the model before it.
//   - A new model in a seat is never told another model's answer or rating is its own, on a packet built before or after
//     the change, and no surface shows a change of number across two models; one model in the seat keeps its own number.
//   - THE SESSION'S MODEL NOW: the person changed it between two rounds, and the first packet after names the reader by the
//     model the host passes (--session-model), states no other model's number and hands over nothing to hold. The same
//     model in another spelling is no change. With "unknown", no packet says which model reads it; left
//     out after an earlier round, the packet is refused with what to pass, and nothing is written. A seat
//     named at its start and an outside seat keep their name and their number. Every packet command in the skills passes it.
//   - Two seats on one model are said to be one model, read twice, on the crew line of every surface.
//   - A change of model is said once: by the fallback's sentence when there is one.
//   - A copied rewrite is named by the label it was sent under, and the mismatch rides with it.
//   - A seat's own two passes stand in the next packet each in its own fence, the second under the line that names the
//     model that wrote it when that is another (a fallback, or a change of the session's model, between the passes),
//     with its own measured start: no model is handed another's second pass under its own name, or its own under another's.
//   - The option word (`rate`, `rerate`) before a seat's short name is read against the names the last result showed: after a
//     change of the session's model, `rerate alpha: ...` still asks the seat the result called alpha for a rating, in every
//     packet of the round and on the forming line, before the packets or after. The new model's name asks too.
//   - THE SESSION'S MODEL NOW, the newest the log holds (lib.sessionModelOf): the forming line, told the model as packet.js
//     is (--session-model), names the seats on the session as the round's packets will and reads the option words against
//     both names before any packet is built, and writes nothing but its own log line; the Models line and the state name
//     the model the session is on now, also after it changed to the second reader's model or changed back; the change is
//     logged once also when both readers are named at their start. Every forming-line command in the skills passes it.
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
function packet(run,round,seat,more){ if(!more||more.indexOf('--session-model')<0)more=(more||[]).concat(['--session-model','alpha']); // the session stays on its model
  var r=node('packet.js',['--run',run,'--round',round,'--seat',seat].concat(more||[])); check(r.status===0,'packet.js '+round+' '+seat+' '+(more||[]).join(' ')+': exit '+r.status+' '+r.stderr.slice(0,200)); }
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
check(count(b3,'mismatch">'+lib.escapeHtml(E)+'</p>')===1&&count(b3,'mismatch">'+lib.escapeHtml(D)+'</p>')===2,'board: each final read on the card says its own model');
var M3='Not on this session\'s model (alpha): seat-2 on beta. Measured at the start: seat-2 started on gamma, not beta as recorded (2 reads); seat-2 started on delta, not beta as recorded (2 reads); seat-2 started on epsilon, not beta as recorded (1 read); record.md says it at each read.';
check(modelsOf(short(a))===M3,'short form: more than three reads of a state are counted, each model named, nothing said twice, got '+modelsOf(short(a)));

// 3. Two reads of a round on one model: two lines; one read started twice on it: one line.
var b=newRun(); packet(b,RF,'seat-2',['--final','sn']); packet(b,RF,'seat-2',['--final','redflag']);
start(b,RF,'seat-2.sn','beta','beta'); start(b,RF,'seat-2.redflag','beta','beta'); start(b,RF,'seat-2.redflag','beta','beta');
check(JSON.stringify(starts(b).map(function(e){ return [e.read,e.model]; }))==='[["sn","beta"],["redflag","beta"]]','the hook: one line per read and none twice, got '+JSON.stringify(starts(b)));

// 4. A read sent back once and started again on another model, then a start that wrote nothing.
var d=newRun(); packet(d,R1,'seat-2',['--rate']);
start(d,R1,'seat-2','gamma','beta'); var bad=answer(d,R1,'seat-2','No rating line here.\n');
start(d,R1,'seat-2','delta','beta'); var good=answer(d,R1,'seat-2','RATING: 5/10\nThin.\n');
check(bad.indexOf('is being asked again')>0&&bad.indexOf(G)>0&&good.indexOf('OK')>0&&good.indexOf(D)>0,'a second start: each check names the start that wrote what it read, got '+bad+' / '+good);
start(d,R1,'seat-2','epsilon','beta');
var r4=record(d), u4=under(r4,'#### beta (Anthropic), seat-2');
check(u4.indexOf(D)>=0&&u4.indexOf('epsilon')<0,'a start after the check that wrote nothing is not the answer\'s model, got '+u4.slice(0,300));
check((r4.match(/^- seat-2, round 01-sparring: started on (gamma|delta|epsilon);/gm)||[]).length===3,'record: every start is listed, none written over');

// 4b. Two starts between two checks: which one wrote the answer is not known, unless both ran on one model or a
// fallback between them says which took over. A start on the same model after a check is a line of its own.
var UN='Measured in this round: seat-2 started on gamma and on delta; which start gave this answer is not known, and beta is the name as recorded.';
var e1=newRun(); packet(e1,R1,'seat-2',['--rate']); start(e1,R1,'seat-2','gamma','beta'); start(e1,R1,'seat-2','delta','beta');
var ce=answer(e1,R1,'seat-2','RATING: 8/10\nThe ask lands.\n');
check(ce.indexOf(UN)>0,'two starts before the first check: both named, neither chosen, got '+ce);
check(modelsOf(short(e1))==='Not on this session\'s model (alpha): seat-2 on beta. Which start gave which read, the log does not say: seat-2 started on gamma and on delta (01-sparring).','two starts before the first check: the Models line says it once, got '+modelsOf(short(e1)));
start(e1,R1,'seat-2','epsilon','beta');
check(node('check-answer.js',[path.join(e1,'rounds',R1,'seat-2.answer.md'),'--run',e1]).stdout.indexOf(UN)>0,'the same words checked again after a third start: the first check still binds them');
var e2=newRun(); packet(e2,R1,'seat-2',['--rate']); start(e2,R1,'seat-2','gamma','beta'); start(e2,R1,'seat-2','gamma[1m]','beta');
check(answer(e2,R1,'seat-2','RATING: 8/10\nThe ask lands.\n').indexOf(G)>0,'two starts on one model: that model is the answer\'s');
var e3=newRun(); packet(e3,R1,'seat-2',['--rate']); start(e3,R1,'seat-2','gamma','beta');
check(node('seat-fallback.js',['--run',e3,'--seat','seat-2','--to','delta','--reason','gave no answer','--round',R1]).status===0,'seat-fallback.js: exit 0');
start(e3,R1,'seat-2','delta','delta'); var c3b=answer(e3,R1,'seat-2','RATING: 8/10\nThe ask lands.\n');
check(c3b.indexOf('seat-2 delta finished')===0&&!/easured/.test(c3b),'a fallback between two starts: the reader that took over is named, got '+c3b);
var e4=newRun(); packet(e4,R1,'seat-2',['--rate']); start(e4,R1,'seat-2','gamma','beta'); answer(e4,R1,'seat-2','No rating.\n'); start(e4,R1,'seat-2','gamma','beta'); start(e4,R1,'seat-2','delta','beta');
check(answer(e4,R1,'seat-2','RATING: 8/10\nThe ask lands.\n').indexOf(UN)>0,'a second start on the same model after a check is on the log, so a third on another leaves the answer\'s model unsaid');

// 4c. One name and one id: the short names a host's agent tool takes, a display name, a date, a bracketed tail, a
// provider's prefix. Another version, another word and a word's letters are another model.
[['name','maker-name-5-6',1],['Name 5.6','maker-name-5-6',1],['Maker Name 5.6','maker-name-5-6',1],['name','maker-name-5-6[1m]',1],['Name 5.6 (1M context)','maker-name-5-6[1m]',1],['Name 4.5','maker-name-4-5-20251001',1],['name','maker-name-4-5-20251001',1],['maker-name-5-6','us.house.maker-name-5-6-v1:0',1],['us.house.maker-name-5-6-v1:0','maker-name-5-6',1],['House Maker Name 5.6','maker-name-5-6',1],
 ['Name 5.5','maker-name-5-6',0],['Name 5','maker-name-5-6',0],['Name 5','maker-name-4-5',0],['other','maker-name-5-6',0],['nam','maker-name-5-6',0],['Name 5.6','maker-name-5-60',0],['Name 5.5','name',0]].forEach(function(p){
  var log=[{event:'seat.model',seat:'seat-2',round:R1,read:'answer',model:p[1],passed:null,at:'start'}], note=lib.startNote(tmp,R1,{id:'seat-2',model:p[0],company:'Anthropic'},null,log);
  check(p[2]?note===null:/ not .* as recorded; /.test(note||''),'"'+p[0]+'" and '+p[1]+': '+(p[2]?'one model, no word':'another model, said')+', got '+note);
});
if(lib.startNote(tmp,R1,{id:'seat-2',model:'name-5',company:'Anthropic'},null,[{event:'seat.model',seat:'seat-2',round:R1,read:'answer',model:'name-5-mini',passed:null,at:'start'}])===null)check(/^Id: KL-name$/m.test(read(path.join(__dirname,'..','docs','known-limits.md'))),'docs/known-limits.md must name KL-name while an id that adds a word is taken as the name\'s');
var t0=Date.now(); lib.startNote(tmp,R1,{id:'seat-2',model:new Array(200001).join('[x]')+'y',company:'Anthropic'},null,[{event:'seat.model',seat:'seat-2',round:R1,read:'answer',model:'a',passed:null,at:'start'}]);
check(Date.now()-t0<2000,'a very long name is compared in a moment, took '+(Date.now()-t0)+' ms');

// 4e. A name with no version: the Models line gives the id measured in the round shown, and nothing else does.
function crewRun(second){ return node('new-run.js',['--draft','draft.md','--no-brief','--stage','sparring','--name','run'+(++n),'--session-model','alpha','--model-2',second]).stdout.trim(); }
function onLine(who){ return 'Not on this session\'s model (alpha): seat-2 on '+who+'.'; }
var v1=crewRun('name'); packet(v1,R1,'seat-2',['--rate']); start(v1,R1,'seat-2','maker-name-5-6','name');
var cv=answer(v1,R1,'seat-2','RATING: 8/10\nThe ask lands.\n'), sv=short(v1);
check(modelsOf(sv)===onLine('name (maker-name-5-6)'),'a name with no version: the Models line gives the measured id beside it, got '+modelsOf(sv));
check(!/maker-name/.test(cv)&&count(sv,'maker-name')===1&&!/maker-name/.test(read(path.join(v1,'seats.json'))),'a name with no version: the label stays as it is everywhere else');
packet(v1,R2,'seat-2',['--sfq',path.join(tmp,'sn.txt')]);
check(modelsOf(short(v1))===onLine('name'),'a name with no version, a round where the seat was not measured: nothing beside it, got '+modelsOf(short(v1)));
start(v1,R2,'seat-2','maker-name-5-7','name');
check(modelsOf(short(v1)).indexOf(onLine('name (maker-name-5-7)'))===0,'a name with no version, a later round: that round\'s id, got '+modelsOf(short(v1)));
var v2=crewRun('Name 5.6'); packet(v2,R1,'seat-2',['--rate']); start(v2,R1,'seat-2','maker-name-5-6','name'); answer(v2,R1,'seat-2','RATING: 8/10\nThe ask lands.\n');
check(modelsOf(short(v2))===onLine('Name 5.6'),'a name that carries its version gets nothing more, got '+modelsOf(short(v2)));
var v3=crewRun('name'); packet(v3,RF,'seat-2',['--final','sn']); packet(v3,RF,'seat-2',['--final','redflag']); start(v3,RF,'seat-2.sn','maker-name-5-6','name'); start(v3,RF,'seat-2.redflag','maker-name-5-7','name');
check(modelsOf(short(v3)).indexOf(onLine('name (maker-name-5-6 and maker-name-5-7)'))===0,'two final reads on two versions of one name: both ids, got '+modelsOf(short(v3)));

// 4d. A host that reports nothing: one sentence for the run, the same for one round or five, and nothing beside a label.
var h=newRun(), NOTE='This host did not report which model each seat started on; the names are as recorded.';
check(modelsOf(short(h)).indexOf('host')<0,'no answer yet: nothing is said of a measurement');
var heard=[];
['01-sparring','02-battle','03-battle','04-battle','05-battle'].forEach(function(r,i){
  ['seat-1','seat-2'].forEach(function(s){ packet(h,r,s,i?['--sfq',path.join(tmp,'sn.txt')]:['--rate']); });
  ['seat-1','seat-2'].forEach(function(s){ heard.push(answer(h,r,s,i?'Answer\n\nThe close is weak in '+r+'.\n\nTo the crew\n\nThe other is right.\n':'RATING: 6/10\nThe price is claimed.\n')); });
  check(modelsOf(short(h))==='Not on this session\'s model (alpha): seat-2 on beta. '+NOTE,'nothing measured, '+r+': one sentence, got '+modelsOf(short(h)));
});
packet(h,'06-battle','seat-1',['--sn',path.join(tmp,'sn.txt')]);
check(!/started on|host did not/.test(heard.join('\n')+read(path.join(h,'rounds','06-battle','seat-1.packet.md'))),'nothing measured: no word on the checker\'s lines and none in the packet');
check(count(record(h),NOTE)===1&&!/Measured at its start/.test(record(h)+board(h)),'nothing measured: the record says it once, and nothing beside a label');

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

// 8. Each checked answer is bound to its own start.
var LONG=new Array(91).join('The ask lands in the first line of it. ');
function second(run){ return lib.readSeats(run).seats[1]; }
function cellOf(run,round){ var seats=lib.readSeats(run).seats; return lib.roundCell(run,seats[1],round,seats,lib.readLog(run)); }
var x=newRun(); packet(x,R1,'seat-2'); start(x,R1,'seat-2','beta','beta'); answer(x,R1,'seat-2',LONG); start(x,R1,'seat-2','gamma','beta');
function recheck(run,round,file){ return node('check-answer.js',[path.join(run,'rounds',round,file+'.answer.md'),'--run',run]).stdout.split('\n')[0]; }
var cx=recheck(x,R1,'seat-2');
check(/truncated at 500 words with no second answer written/.test(cx)&&!/gamma|second overrun/.test(cx),'a restart that wrote nothing: the cut text is the first start\'s, and the line says no second answer came, got '+cx);
check(recheck(x,R1,'seat-2').indexOf('gamma')<0&&!/easured at its start/.test(under(record(x),'#### beta (Anthropic), seat-2')),'a restart that wrote nothing: nor on a third check, nor in the record');
var x2=newRun(); packet(x2,R1,'seat-2'); start(x2,R1,'seat-2','beta','beta'); answer(x2,R1,'seat-2',LONG); start(x2,R1,'seat-2','gamma','beta');
check(answer(x2,R1,'seat-2',LONG).indexOf(G)>0&&record(x2).indexOf('*'+G+'*')>0,'the ground: a restart that did write the long text again gets the credit for it');
var y=newRun(); packet(y,RF,'seat-2',['--final','redflag']); start(y,RF,'seat-2.redflag','beta','beta'); answer(y,RF,'seat-2.redflag','NO RED FLAGS\n'); start(y,RF,'seat-2.redflag','gamma','beta');
check(answer(y,RF,'seat-2.redflag','NO RED FLAGS\n').indexOf(G)>0,'two starts with the same words: the second check names the second start');
check(recheck(y,RF,'seat-2.redflag').indexOf(G)>0&&board(y).indexOf(lib.escapeHtml(G))>0,'two starts with the same words: so does a check of the same file again, and the board');
// A log from before the write's instant was logged cannot tell the two starts: the first is named, as it was then.
var yf=path.join(y,'log.jsonl'); fs.writeFileSync(yf,logOf(y).map(function(e){ delete e.unchanged; delete e.answer_mtime; return JSON.stringify(e)+'\n'; }).join(''));
check(lib.measuredFor(y,RF,second(y),'seat-2.redflag.answer.md').models.join()==='beta','KL-writer: an older log, two starts with the same words: the first is named');
// A round an older version began: its check carries no instant, so the next check reads the time of its line. A start that
// wrote nothing gets no credit, on that check and on every one after it; one that wrote the same words again does.
function aged(run){ fs.writeFileSync(path.join(run,'log.jsonl'),logOf(run).map(function(e){ delete e.unchanged; delete e.answer_mtime; return JSON.stringify(e)+'\n'; }).join('')); }
var u1=newRun(); packet(u1,R1,'seat-2'); start(u1,R1,'seat-2','beta','beta'); answer(u1,R1,'seat-2',LONG); aged(u1); start(u1,R1,'seat-2','gamma','beta');
var c1=recheck(u1,R1,'seat-2'); recheck(u1,R1,'seat-2');
check(!/gamma|second overrun/.test(c1)&&lib.measuredFor(u1,R1,second(u1),null).models.join()==='beta','a round an older version began, a restart that wrote nothing: the answer stays the first start\'s, got '+c1);
var u4=newRun(); packet(u4,R1,'seat-2'); start(u4,R1,'seat-2','beta','beta'); answer(u4,R1,'seat-2',LONG); aged(u4); start(u4,R1,'seat-2','gamma','beta'); answer(u4,R1,'seat-2',LONG);
check(lib.measuredFor(u4,R1,second(u4),null).models.join()==='gamma','a round an older version began, a restart that wrote the same words again: it is named, got '+JSON.stringify(lib.measuredFor(u4,R1,second(u4),null)));
var u2=newRun(); packet(u2,R1,'seat-2'); start(u2,R1,'seat-2','beta','beta'); answer(u2,R1,'seat-2','Short.\n'); aged(u2); start(u2,R1,'seat-2','gamma','beta'); recheck(u2,R1,'seat-2');
answer(u2,R1,'seat-2','Other words.\n');
check(lib.measuredFor(u2,R1,second(u2),null).state==='none','a round an older version began: a start that check closed is not named for a later answer, got '+JSON.stringify(lib.measuredFor(u2,R1,second(u2),null)));
var u3=newRun(); fs.writeFileSync(path.join(tmp,'q1.txt'),'Is it short?'); fs.writeFileSync(path.join(tmp,'q2.txt'),'Is it true?');
packet(u3,R1,'seat-2',['--question','q1.txt']); start(u3,R1,'seat-2','beta','beta'); answer(u3,R1,'seat-2','Short.\n'); aged(u3); packet(u3,R1,'seat-2',['--question','q2.txt']); recheck(u3,R1,'seat-2');
check(lib.askedOf(u3,R1,'seat-2',lib.readLog(u3)).question==='Is it short?','a round an older version began: the question shown is the one the answer was given to, got '+JSON.stringify(lib.askedOf(u3,R1,'seat-2',lib.readLog(u3))));
// Another reader took this seat's packet (seat.crossed, hooks/seat-scope.js): who wrote the answer is said not to be known,
// whichever of the two lines came first, and the next start's answer is measured again.
function crossed(run){ fs.appendFileSync(path.join(run,'log.jsonl'),JSON.stringify({ts:new Date().toISOString(),event:'seat.crossed',seat:'seat-2',round:R1,read:'answer',by:'hook'})+'\n'); }
[true,false].forEach(function(first){
  var c=newRun(); packet(c,R1,'seat-2'); if(first)crossed(c); start(c,R1,'seat-2','beta','beta'); if(!first)crossed(c);
  var line=answer(c,R1,'seat-2','Short.\n'), w=lib.writerOf(c,R1,second(c),null,lib.readLog(c));
  check(/another reader took this packet, so which model wrote the answer is not known, and beta is the name as recorded\./.test(line)&&w.known===false,'a packet another reader took, the crossing logged '+(first?'before':'after')+' the start: the result must say the writer is not known, got '+line);
  check(record(c).indexOf('another reader took this packet')>0&&board(c).indexOf(lib.escapeHtml('another reader took this packet'))>0,'KL-start: a packet another reader took: the record and the board say it too');
  start(c,R1,'seat-2','beta','beta');
  check(!/not known/.test(answer(c,R1,'seat-2','Written again.\n')),'a packet another reader took: the next start of the seat is measured as any other');
});
// A crossing speaks for the read it names alone: another seat's, another round's or another read's leaves this answer measured.
[{seat:'seat-1'},{round:R2},{read:'crew'}].forEach(function(o){
  var c=newRun(); packet(c,R1,'seat-2'); start(c,R1,'seat-2','beta','beta');
  fs.appendFileSync(path.join(c,'log.jsonl'),JSON.stringify(Object.assign({ts:new Date().toISOString(),event:'seat.crossed',seat:'seat-2',round:R1,read:'answer',by:'hook'},o))+'\n');
  check(!/not known/.test(answer(c,R1,'seat-2','Short.\n')),'a crossing of '+JSON.stringify(o)+' must leave this answer\'s writer known');
});
var z=newRun(); packet(z,R1,'seat-2'); start(z,R1,'seat-2','beta','beta'); answer(z,R1,'seat-2',LONG); start(z,R1,'seat-2','a name that is no id','beta');
check(answer(z,R1,'seat-2','A short answer.\n').indexOf(none('seat-2'))>0,'a replacement no model was reported for: the answer is not the first model\'s, and the line says it is not known');

// 9. Another model in the seat.
function fall(run,to){ var f=node('seat-fallback.js',['--run',run,'--seat','seat-2','--to',to,'--reason','a limit']); check(f.status===0,'seat-fallback.js: '+f.stderr); }
function rate(run,round,model,passed,n){ start(run,round,'seat-2',model,passed); answer(run,round,'seat-2','RATING: '+n+'/10\nSo it reads.\n'); }
var v=newRun(); packet(v,R1,'seat-2',['--rate']); rate(v,R1,'beta','beta',6); fall(v,'gamma'); packet(v,'02-sparring','seat-2',['--rate']);
var pv=read(path.join(v,'rounds','02-sparring','seat-2.packet.md'));
check(!/[Yy]ou wrote|[Yy]our (own |latest |earlier )/.test(pv.split('=== DRAFT BEGIN')[0])&&!/6\/10, in round/.test(pv)&&/Given in round 01-sparring by beta \(Anthropic\), seat-2\. Another model gave it/.test(pv)&&!/Hold it/.test(pv),'a new model in the seat: the packet must hand it nothing as its own');
check(!/YOUR EARLIER|what you wrote/i.test(pv),'a new model in the seat: nor in the fence or the line above it');
rate(v,'02-sparring','gamma','gamma',9); var cv=cellOf(v,'02-sparring');
check(cv.rating===9&&cv.from===null&&cv.mark==='','two models in one seat: no "was 6" beside the second one\'s number, got '+JSON.stringify([cv.text,cv.mark]));
check(!/was 6/.test(board(v)+record(v)),'two models in one seat: nor on the board or the record');
packet(v,'03-sparring','seat-2',['--rate']); check(/The latest rating in this seat was 9\/10, in round 02-sparring, by gamma \(Anthropic\), seat-2\./.test(read(path.join(v,'rounds','03-sparring','seat-2.packet.md'))),'the ground: the same model is handed its own number');
rate(v,'03-sparring','gamma','gamma',8); check(cellOf(v,'03-sparring').mark==='was 9','the ground: and its change is shown');
var mv=modelsOf(short(v)); check(count(mv,'from beta to gamma')===1&&!/where it started on beta before/.test(mv),'a change of model is said once, by the fallback\'s sentence, got '+mv);
// The last start was on a model that is not the seat's recorded one: the next can be on either, so the packet hands no earlier answer
// or number as the reader's own, and no change is shown, whichever model reads.
['beta','gamma'].forEach(function(next){
  var h=newRun(); packet(h,R1,'seat-2',['--rate']); rate(h,R1,'gamma','beta',6); packet(h,'02-sparring','seat-2',['--rate']);
  var hp=read(path.join(h,'rounds','02-sparring','seat-2.packet.md')), hb=logOf(h).filter(function(e){ return e.event==='packet.built'&&e.round==='02-sparring'; })[0];
  check(!/6\/10, in round/.test(hp)&&hb.own_rating_was==null,'recorded beta, started gamma: the next packet states no earlier number, got '+JSON.stringify(hb.own_rating_was));
  check(/Another model gave it, or the run cannot say which did/.test(hp)&&!/Hold it/.test(hp),'recorded beta, started gamma: nor is the answer the reader\'s to hold');
  rate(h,'02-sparring',next,'beta',9); check(cellOf(h,'02-sparring').rating===9&&cellOf(h,'02-sparring').from===null,'recorded beta, started gamma, then '+next+': no change of mind is shown');
});
var un=node('new-run.js',['--draft','draft.md','--no-brief','--stage','sparring','--name','unnamed']).stdout.trim(); packet(un,R1,'seat-2',['--rate']); rate(un,R1,'delta',null,6); packet(un,'02-sparring','seat-2',['--rate','--session-model','delta']);
check(/6\/10, in round 01-sparring/.test(read(path.join(un,'rounds','02-sparring','seat-2.packet.md'))),'the ground: a seat with no recorded name is handed the number of the model that started in it');
// The change can come after the packet is built: the number it stated stands under the model's name, and the change is not shown.
var t2=newRun(); packet(t2,R1,'seat-2',['--rate']); rate(t2,R1,'beta','beta',6); packet(t2,'02-sparring','seat-2',['--rate']); fall(t2,'gamma'); rate(t2,'02-sparring','gamma','gamma',9);
check(/was 6\/10, in round 01-sparring, by beta/.test(read(path.join(t2,'rounds','02-sparring','seat-2.packet.md')))&&cellOf(t2,'02-sparring').from===null,'a model that falls back after its packet was built: the packet names who rated, and no change of mind is shown');
// The label can stay while the measured model moves.
var t3=newRun(); packet(t3,R1,'seat-2',['--rate']); rate(t3,R1,'maker-beta-5','beta',6); packet(t3,'02-sparring','seat-2',['--rate']); rate(t3,'02-sparring','maker-beta-6','beta',9);
check(cellOf(t3,'02-sparring').from===null,'one label over two measured models: no change of mind is shown');
var t4=newRun(); packet(t4,R1,'seat-2',['--rate']); rate(t4,R1,'beta','beta',6); packet(t4,'02-sparring','seat-2',['--cold','--rate']); rate(t4,'02-sparring','gamma','beta',9);
check(cellOf(t4,'02-sparring').from===null,'a cold reread by another model: no change of mind is shown');
// With no start measured at all, the recorded name speaks for the seat, as before.
var t5=newRun(); [R1,'02-sparring'].forEach(function(r,i){ packet(t5,r,'seat-2',['--rate']); answer(t5,r,'seat-2','RATING: '+(i?9:6)+'/10\nSo it reads.\n'); });
check(cellOf(t5,'02-sparring').mark==='was 6','the ground: a host that measures nothing keeps the change of number');

// 10. Two seats on one model.
var ONE='seat-1 and seat-2 are the same model, read twice.';
var d1=node('new-run.js',['--draft','draft.md','--no-brief','--stage','sparring','--name','same','--session-model','alpha','--model-2','alpha']).stdout.trim(); packet(d1,R1,'seat-1');
check((/^\*\*Crew:\*\* .*$/m.exec(record(d1))||[''])[0].indexOf(ONE)>0&&short(d1).indexOf(ONE)>0&&board(d1).indexOf(ONE)>0&&JSON.parse(node('render-state.js',['--run',d1]).stdout).crew_line.indexOf(ONE)>0,'two seats on one model: the crew line says so on the record, the short form, the board and the state');
check(lib.readSeats(d1).seats.length===2,'two seats on one model: both stay');
var d2=newRun(); packet(d2,R1,'seat-1'); packet(d2,R1,'seat-2'); check(record(d2).indexOf('the same model')<0,'the ground: two models are not one');
start(d2,R1,'seat-1','maker-alpha-5'); start(d2,R1,'seat-2','maker-alpha-5','beta'); check(record(d2).indexOf(ONE)>0,'two labels over one measured model: the crew line says it is one');

// The session's model, changed between two rounds. Seat-1 is on the session, seat-2 on beta by name, seat-3 is outside.
var SPELT=['alpha-5-6','Alpha 5.6 (1M context)','maker-alpha-5-6'];
function changed(now,more){
  var run=node('new-run.js',['--draft','draft.md','--no-brief','--stage','sparring','--name','run'+(++n),'--session-model','alpha-5-6','--model-2','beta']).stdout.trim();
  var f=path.join(run,'seats.json'), d=JSON.parse(read(f)); d.seats.push({id:'seat-3',model:'zeta-1',company:'Zeta',provider:'zeta',served_by:'Zeta',source:'the model field of the API reply'}); fs.writeFileSync(f,JSON.stringify(d));
  ['seat-1','seat-2','seat-3'].forEach(function(x){ packet(run,R1,x,['--rate','--session-model','alpha-5-6']); });
  start(run,R1,'seat-1','alpha-5-6'); start(run,R1,'seat-2','beta','beta');
  ['seat-1','seat-2','seat-3'].forEach(function(x){ answer(run,R1,x,'RATING: 8/10\nThe ask lands.\n'); });
  return {run:run,told:function(round,seat,pass){ var say=pass||now; node('packet.js',['--run',run,'--round',round,'--seat',seat,'--rerate'].concat(more||[],say?['--session-model',say]:[])); return read(path.join(run,'rounds',round,seat+'.packet.md')); }};
}
function plain(t){ var m=/Fence mark: `([0-9a-f]+)`/.exec(t)||/=== DRAFT BEGIN (\S+) ===/.exec(t); return m?t.split(m[1]).join('MARK'):t; }
var OWNS='Hold it or revise it', NUMBER='The latest rating in this seat was 8/10';
var moved=changed('gamma-5-6'), m1=moved.told(R2,'seat-1');
check(m1.indexOf('# Packet for gamma-5-6 (Anthropic), seat-1')===0&&m1.indexOf('You are gamma-5-6 (Anthropic), seat-1. The crew in this run: gamma-5-6 (Anthropic), seat-1; beta')>0,'a changed session: the reader is named by its own model, got '+m1.slice(0,260));
check(m1.indexOf(NUMBER)<0&&m1.indexOf(OWNS)<0&&m1.indexOf('by alpha-5-6 (Anthropic), seat-1. Another model gave it')>0,'a changed session: the earlier number is not stated and the answer is the other model\'s');
[['seat-2','You are beta (Anthropic), seat-2.'],['seat-3','You are zeta-1 (Zeta, served by Zeta), seat-3.']].forEach(function(x){ var t=moved.told(R2,x[0]); check(t.indexOf(x[1])>0&&t.indexOf(NUMBER)>0&&t.indexOf(OWNS)>0,'a changed session: '+x[0]+' keeps its name, its number and its answer'); });
var seatsNow=JSON.parse(read(path.join(moved.run,'seats.json'))).seats.map(function(x){ return x.model; }).join(), told=logOf(moved.run).filter(function(e){ return e.event==='session.model'; });
check(seatsNow==='gamma-5-6,beta,zeta-1'&&told.length===1&&told[0].from['seat-1']==='alpha-5-6'&&told[0].to==='gamma-5-6','a changed session: the seat on it is recorded on the new model, once, and no other, got '+seatsNow+' '+JSON.stringify(told));
// It stays changed: the new model's own answer is its own, and named by it. Then back to the first, which owns neither.
start(moved.run,R2,'seat-1','gamma-5-6'); answer(moved.run,R2,'seat-1','RATING: 6/10\nAnswer\n\nThin.\n\nTo the crew\n\nFine.\n');
check(record(moved.run).indexOf('| alpha-5-6, then gamma-5-6 (Anthropic), seat-1 | 8/10 | 6/10 |')>0&&short(moved.run).indexOf('Seat key: seat-1 gamma')>0,'the scoreboard names each model that rated, in order, with no change of mind shown, and the seat key the one that reads now');
var stays=moved.told('03-battle','seat-1'), back=moved.told('03-battle','seat-1','alpha-5-6'), third=moved.told('03-battle','seat-1','delta-1');
check(stays.indexOf('was 6/10, in round '+R2+', by gamma-5-6 (Anthropic), seat-1')>0&&stays.indexOf(OWNS)>0,'it stays changed: the new model holds its own answer');
[[back,'alpha-5-6'],[third,'delta-1']].forEach(function(x){ check(x[0].indexOf('You are '+x[1]+' (Anthropic), seat-1.')>0&&x[0].indexOf('The latest rating')<0&&x[0].indexOf(OWNS)<0&&x[0].indexOf('by gamma-5-6 (Anthropic), seat-1. Another')>0,'changed again, to '+x[1]+': it owns nobody\'s number'); });
// No change, in any spelling: one packet, the reader's own number in it. Not known: no model is said to read it.
var same=SPELT.map(function(x){ var c=changed(x), before=read(path.join(c.run,'seats.json')), t=plain(c.told(R2,'seat-1')); check(read(path.join(c.run,'seats.json'))===before,'no change ('+x+'): seats.json byte for byte what it was'); return t; });
check(same.every(function(t){ return t===same[0]; })&&same[0].indexOf('You are alpha-5-6 (Anthropic), seat-1. The crew')>0&&same[0].indexOf(NUMBER)>0&&same[0].indexOf(OWNS)>0,'the same model in three spellings is no change, and keeps its number');
['unknown'].forEach(function(x){ var u=changed(x), t=u.told(R2,'seat-1'), o=u.told(R2,'seat-2');
  check(!/You are alpha|You are unknown|Packet for alpha/.test(t)&&t.indexOf('You are seat-1. The run cannot say which model reads this packet')>0&&t.indexOf(NUMBER)<0&&t.indexOf(OWNS)<0,'the model not known ('+x+'): the packet claims none, and hands over no number, got '+t.slice(0,300));
  check(o.indexOf('You are beta (Anthropic), seat-2.')>0&&o.indexOf(NUMBER)>0,'the model not known ('+x+'): a seat named at its start keeps its name and number'); });
var left=changed(), lr=node('packet.js',['--run',left.run,'--round',R2,'--seat','seat-1','--rerate']);
check(lr.status!==0&&lr.stderr.trim().split('\n').length===1&&/--session-model/.test(lr.stderr)&&/unknown/.test(lr.stderr)&&!fs.existsSync(path.join(left.run,'rounds',R2)),'left out after an earlier round: refused in one line that says what to pass, nothing written, got '+lr.status+' '+lr.stderr);
['seat-2','seat-3'].forEach(function(x){ check(left.told(R2,x).indexOf(NUMBER)>0,'left out: '+x+' does not move with the session, and its packet is built with its number'); });
check(plain(left.told('02-debate','seat-1','alpha-5-6')).indexOf(NUMBER)>0,'given again: the reader has its number back');
fs.readdirSync(path.join(plugin,'skills')).forEach(function(k){ read(path.join(plugin,'skills',k,'SKILL.md')).split('\n').forEach(function(l){ if(/scripts\/packet\.js --run/.test(l))check(/--session-model/.test(l),'skills/'+k+': a packet command that does not pass the session\'s model: '+l.slice(0,140)); }); });

// 11. A seat's own two passes, each under the model that wrote it (card 625, row W1-1).
var B1='01-battle', B2='02-battle', SN=['--sn',path.join(tmp,'sn.txt')], PLAINLY='This seat\'s second pass, written after it read the other seats.';
function byLine(model){ return 'This seat\'s second pass, written by '+model+' (Anthropic) after it read the other seats. The seat changed models between the two passes.'; }
function ownBlock(run,round,seat){ var t=read(path.join(run,'rounds',round,seat+'.packet.md')), i=t.indexOf('\n## This seat\'s earlier turn'), j=t.indexOf('\n## The other seats\' answers'); return i<0?'':t.slice(i,j<0?t.length:j); }
function fenced(block){ var out=[], re=/^=== EARLIER ANSWER BEGIN [0-9a-f]{12} ===\n([\s\S]*?)\n=== EARLIER ANSWER END [0-9a-f]{12} ===$/gm, m; while((m=re.exec(block))!==null)out.push(m[1]); return out; }
function firstPass(run){ ['seat-1','seat-2'].forEach(function(s){ packet(run,B1,s,SN); }); start(run,B1,'seat-1','alpha'); start(run,B1,'seat-2','beta','beta'); answer(run,B1,'seat-1','ALPHA-FIRST the price is claimed.\n'); answer(run,B1,'seat-2','BETA-FIRST the ask lands.\n'); }
function secondPass(run,session,one,two,passed){ ['seat-1','seat-2'].forEach(function(s){ packet(run,B1,s,['--crew','--session-model',session]); }); start(run,B1,'seat-1.crew',one); start(run,B1,'seat-2.crew',two,passed);
  answer(run,B1,'seat-1.crew','ONE-SECOND I hold.\n'); answer(run,B1,'seat-2.crew','TWO-SECOND I part with alpha.\n'); }
// A fallback between the two passes: the new model's second pass is named as its own, apart from the first model's answer.
var k1=newRun(); firstPass(k1);
check(node('seat-fallback.js',['--run',k1,'--seat','seat-2','--to','gamma','--reason','a limit','--round',B1]).status===0,'seat-fallback.js between the two passes: exit 0');
secondPass(k1,'alpha','alpha','gamma','gamma'); packet(k1,B2,'seat-1',SN); packet(k1,B2,'seat-2',SN);
var o2=ownBlock(k1,B2,'seat-2'), f2=fenced(o2);
check(f2.length===2&&f2[0]==='BETA-FIRST the ask lands.'&&f2[1]==='TWO-SECOND I part with alpha.','a fallback between the passes: the seat\'s own block holds each pass in its own fence, got '+JSON.stringify(f2));
check(between(o2,byLine('gamma'),'BETA-FIRST','TWO-SECOND')&&o2.indexOf('by beta (Anthropic), seat-2. Another model gave it')>0&&o2.indexOf(OWNS)<0,'a fallback between the passes: the second pass is named as gamma\'s, under the first pass named as beta\'s, got '+o2.slice(0,700));
// The ground: one model wrote both, and the line names nobody.
var o1=ownBlock(k1,B2,'seat-1'), f1=fenced(o1);
check(f1.length===2&&f1[1]==='ONE-SECOND I hold.'&&between(o1,PLAINLY,'ALPHA-FIRST','ONE-SECOND')&&o1.indexOf('changed models')<0&&o1.indexOf(OWNS)>0,'the ground: one model in the seat for both passes, two fences and no model named over the second, got '+o1.slice(0,700));
// The session's model changed between the two passes: the same, for the seat that follows the session.
var k2=newRun(); firstPass(k2); secondPass(k2,'gamma','gamma','beta','beta'); packet(k2,B2,'seat-1',SN.concat(['--session-model','gamma']));
var o3=ownBlock(k2,B2,'seat-1');
check(between(o3,byLine('gamma'),'ALPHA-FIRST','ONE-SECOND')&&o3.indexOf('by alpha (Anthropic), seat-1. Another model gave it')>0,'the session\'s model changed between the passes: the second pass is named as the new model\'s, got '+o3.slice(0,700));
// The label stayed and the measured start moved: the second pass has its own measured line, over it.
var k3=newRun(); firstPass(k3); secondPass(k3,'alpha','alpha','delta','beta'); packet(k3,B2,'seat-2',SN);
var o4=ownBlock(k3,B2,'seat-2');
check(fenced(o4).length===2&&between(o4,D,PLAINLY,'TWO-SECOND')&&count(o4,'started on')===1,'a second pass started on another model than its label: its measured line stands over it in the seat\'s own block, got '+o4.slice(0,700));

// 12. The option word and a seat's short name, after a change of the session's model (card 625, row W1-3).
fs.writeFileSync(path.join(tmp,'ask.txt'),'Can this be funded?\n');
function typed(text){ var f=path.join(tmp,'typed'+(++n)+'.md'); fs.writeFileSync(f,text+'\n'); return f; }
function forming(run,round,to,f){ return node('announce.js',['--run',run,'--round',round,'--kind','seat','--to',to,'--args',f,'--prompt',path.join(tmp,'ask.txt')]).stdout.split('\n')[0]; }
function lineTo(run,round,seat,f,now){ var r=node('packet.js',['--run',run,'--round',round,'--seat',seat,'--args',f,'--question',path.join(tmp,'ask.txt'),'--session-model',now]); check(r.status===0,'packet.js with --args, '+round+' '+seat+': exit '+r.status+' '+r.stderr.slice(0,200)); return logOf(run).filter(function(e){ return e.event==='packet.built'&&e.round===round&&e.seat===seat; }).pop()||{}; }
var w3=changed('gamma-5-6').run, t3=typed('rerate alpha: Can this be funded?\nseat-2: And you?');
check(short(w3).indexOf('Seat key: seat-1 alpha')>0,'the ground: the last result called seat-1 alpha');
var said=forming(w3,R2,'seat-1,seat-2',t3), l1=lineTo(w3,R2,'seat-1',t3,'gamma-5-6'), l2=lineTo(w3,R2,'seat-2',t3,'gamma-5-6');
check(/, rerate$/.test(said)&&l1.contract==='rating'&&l1.rate_by==='option word'&&l1.model==='gamma-5-6','a changed session: `rerate <the name the result showed>:` asks the seat for its rating, and the packet names the new model; got '+JSON.stringify([said,l1.contract,l1.model]));
check(l2.contract==='rating','a changed session: the round\'s next packet, built after the seat was renamed, reads the same words the same way; got '+l2.contract);
check(/, rerate$/.test(forming(w3,R2,'seat-1,seat-2',t3)),'a changed session: the forming line run again after the packets still says the rating was asked');
check(lineTo(w3,R2,'seat-1',t3,'gamma-5-6').contract==='rating','a changed session: the same packet built again still asks for the rating');
var moved3=logOf(w3).filter(function(e){ return e.event==='session.model'; });
check(moved3.length===1&&moved3[0].recorded&&moved3[0].recorded['seat-1']==='alpha-5-6','a changed session: the log line keeps the name the seat\'s record held; got '+JSON.stringify(moved3));
// Sparring's `rate` takes the same road.
var w4=changed('gamma-5-6').run, t4=typed('rate alpha: Can this be funded?');
check(lineTo(w4,'02-sparring','seat-1',t4,'gamma-5-6').contract==='rating'&&lineTo(w4,'02-sparring','seat-1',t4,'gamma-5-6').contract==='rating','a changed session, sparring: `rate <the name the result showed>:` asks for the rating, on the first build and the next');
// The new model's name asks too: a person who has just changed the model can type it. The packet reads the words against
// both rosters, in battle and in sparring, for each packet of the round; the forming line, called here with no
// --session-model (section 13 passes it), cannot know the new name before
// the round's first packet, and agrees with the packet once that packet is built.
var w5=changed('gamma-5-6').run, t5=typed('rerate gamma: Can this be funded?\nseat-2: And you?'), before5=forming(w5,R2,'seat-1,seat-2',t5);
var n1=lineTo(w5,R2,'seat-1',t5,'gamma-5-6'), n2=lineTo(w5,R2,'seat-2',t5,'gamma-5-6');
check(n1.contract==='rating'&&n2.contract==='rating'&&lineTo(w5,R2,'seat-1',t5,'gamma-5-6').contract==='rating','a changed session: `rerate <the new model\'s name>:` asks for the rating in every packet of the round; got '+JSON.stringify([n1.contract,n2.contract]));
check(!/rerate/.test(before5)&&/, rerate$/.test(forming(w5,R2,'seat-1,seat-2',t5)),'a changed session, the new name: the forming line cannot know it before the first packet, and says the rating once that packet is built; got '+before5);
var w7=changed('gamma-5-6').run, t7=typed('rate gamma: Can this be funded?');
check(lineTo(w7,'02-sparring','seat-1',t7,'gamma-5-6').contract==='rating'&&lineTo(w7,'02-sparring','seat-2',t7,'gamma-5-6').contract==='rating','a changed session, sparring: `rate <the new model\'s name>:` asks for the rating in every packet of the round');
// A word that is neither name, before or after the change, is text as it was.
var w8=changed('gamma-5-6').run, t8=typed('rerate delta: Can this be funded?');
check(!/rerate/.test(forming(w8,R2,'seat-1',t8))&&lineTo(w8,R2,'seat-1',t8,'gamma-5-6').contract==='critique'&&!/rerate/.test(forming(w8,R2,'seat-1',t8)),'a changed session: a word that names no seat, before the change or after it, asks for nothing');
// A seat whose record held no name was called by its company, and still is for the words of that round.
var w6=node('new-run.js',['--draft','draft.md','--no-brief','--stage','sparring','--name','noname']).stdout.trim(), t6=typed('rerate anthropic: Can this be funded?');
packet(w6,R1,'seat-1',['--rate','--session-model','unknown']); start(w6,R1,'seat-1','delta-1'); answer(w6,R1,'seat-1','RATING: 6/10\nThin.\n');
check(lineTo(w6,R2,'seat-1',t6,'epsilon-2').contract==='rating'&&lineTo(w6,R2,'seat-1',t6,'epsilon-2').contract==='rating'&&lib.readSeats(w6).seats[0].model==='epsilon-2','a seat with no recorded name: the company the result called it by still names it after the session moved; got '+JSON.stringify(logOf(w6).filter(function(e){ return e.event==='session.model'; })));

// 13. The session's model now, in the three places that spoke of the model the run started on (the outside rating of
// bf4590b): the forming line, which is printed before the round's first packet and is told the model as packet.js is
// (--session-model); the Models line; and the log, which holds the change also when no seat follows the session.
function formingNow(run,round,to,f,now){ return node('announce.js',['--run',run,'--round',round,'--kind','seat','--to',to,'--args',f,'--prompt',path.join(tmp,'ask.txt')].concat(now?['--session-model',now]:[])).stdout.trim().split('\n'); }
// The new model's name, typed before any packet of the round: the forming line and the packet agree, in sparring and in battle.
[['02-sparring','rate',', rate'],[R2,'rerate',', rerate']].forEach(function(c){
  var w=changed('gamma-5-6').run, t=typed(c[1]+' gamma: Can this be funded?'), seatsBefore=read(path.join(w,'seats.json')), linesBefore=logOf(w).length;
  var said=formingNow(w,c[0],'seat-1',t,'gamma-5-6');
  check(said.length===1&&said[0].indexOf('(seat-1 gamma)')>0&&said[0].slice(-c[2].length)===c[2],c[0]+', the new model\'s name before the first packet: the forming line names the seat by the model the session runs on now and says the rating, got '+said.join(' || '));
  check(read(path.join(w,'seats.json'))===seatsBefore&&logOf(w).length===linesBefore+1&&logOf(w).pop().event==='round.announced','the forming line writes its own log line and nothing else: the record and the session.model line are the packet\'s to write');
  check(lineTo(w,c[0],'seat-1',t,'gamma-5-6').contract==='rating',c[0]+': the packet asks for the rating the forming line said');
  // The name the last result showed still asks, and a word that names no seat asks nothing, on the line as in the packet.
  var w2=changed('gamma-5-6').run, old=formingNow(w2,c[0],'seat-1',typed(c[1]+' alpha: Can this be funded?'),'gamma-5-6'), none=formingNow(w2,c[0],'seat-1',typed(c[1]+' delta: Can this be funded?'),'gamma-5-6');
  check(old[0].slice(-c[2].length)===c[2]&&old.length===1,c[0]+', the name the last result showed: it still asks on the forming line, got '+old.join(' || '));
  check(!/, re?rate$/.test(none[0])&&(c[1]==='rate'?none[1]===lib.RATE_AS_TEXT_LINE:none.length===1),c[0]+', a word that names no seat: no rating on the forming line, as in the packet, got '+none.join(' || '));
  // The same model in another spelling, the host that cannot tell, and the flag left out: the names stand as recorded.
  var w3=changed('gamma-5-6').run, t3=typed(c[1]+' alpha: Can this be funded?');
  ['Alpha 5.6 (1M context)','unknown',null].forEach(function(now){ var l=formingNow(w3,c[0],'seat-1',t3,now); check(l[0].indexOf('(seat-1 alpha)')>0&&l[0].slice(-c[2].length)===c[2],c[0]+', --session-model '+now+': the seat keeps the recorded name on the forming line, got '+l[0]); });
});
// A seat named at its start and an outside seat do not move with the session on the forming line either.
var w9=changed('gamma-5-6').run, l9=node('announce.js',['--run',w9,'--round',R2,'--kind','plain','--to','seat-1,seat-2,seat-3','--session-model','gamma-5-6']).stdout.trim();
check(l9.indexOf('(seat-1 gamma, seat-2 beta, seat-3 zeta)')>0,'the forming line after a change: the seat on the session is renamed, the named seat and the outside seat are not, got '+l9);
// Every forming-line command in the skills passes the session's model.
fs.readdirSync(path.join(plugin,'skills')).forEach(function(k){ read(path.join(plugin,'skills',k,'SKILL.md')).split('\n').forEach(function(l){ if(/announce\.js --run/.test(l))check(/announce\.js --run [^`\n]*--session-model "<the model this session runs on now>"/.test(l),'skills/'+k+': a forming-line command that does not pass --session-model: '+l.slice(0,160)); }); });

// The Models line and the state name the model the session is on now.
function sessionOf(run){ return lib.sessionModelOf(logOf(run)); }
var y1=newRun(); packet(y1,R1,'seat-1',['--rate']); packet(y1,R1,'seat-2',['--rate']); answer(y1,R1,'seat-1','RATING: 6/10\nThin.\n'); answer(y1,R1,'seat-2','RATING: 8/10\nThe ask lands.\n');
check(sessionOf(y1)==='alpha'&&modelsOf(short(y1)).indexOf('Not on this session\'s model (alpha): seat-2 on beta.')===0,'the ground: a session that never changed is the one the run started on');
packet(y1,R2,'seat-1',['--session-model','delta']); packet(y1,R2,'seat-2',['--session-model','delta']);
check(sessionOf(y1)==='delta'&&modelsOf(short(y1)).indexOf('Not on this session\'s model (delta): seat-2 on beta.')===0&&modelsOf(short(y1)).indexOf('(alpha)')<0,'a changed session: the Models line names the model the session is on now, got '+modelsOf(short(y1)));
check(JSON.parse(node('render-state.js',['--run',y1]).stdout).session_model==='delta','a changed session: the state\'s session_model is the newest');
// Changed to the second reader's own model: no reader is off the session's model, and the crew line says they are one.
packet(y1,'03-battle','seat-1',['--session-model','beta']); packet(y1,'03-battle','seat-2',['--session-model','beta']);
check(sessionOf(y1)==='beta'&&!/Not on this session's model/.test(modelsOf(short(y1)))&&short(y1).indexOf('seat-1 and seat-2 are the same model, read twice.')>0,'a session changed to the second reader\'s model: the Models line names no reader as off it, got '+modelsOf(short(y1)));
// Changed back: the newest stands, not the first and not the one before.
packet(y1,'04-battle','seat-1',['--session-model','alpha']); packet(y1,'04-battle','seat-2',['--session-model','alpha']);
check(sessionOf(y1)==='alpha'&&modelsOf(short(y1)).indexOf('Not on this session\'s model (alpha): seat-2 on beta.')===0,'a session changed back: the newest model stands, got '+modelsOf(short(y1)));
check(logOf(y1).filter(function(e){ return e.event==='session.model'; }).length===3,'three changes, three session.model lines: the second packet of a round logs none');

// Both readers named at their start: no seat follows the session, and the log still holds its change, once.
var y2=node('new-run.js',['--draft','draft.md','--no-brief','--stage','sparring','--name','run'+(++n),'--session-model','alpha','--model','epsilon','--model-2','beta']).stdout.trim();
packet(y2,R1,'seat-1',['--rate']); packet(y2,R1,'seat-2',['--rate']);
check(logOf(y2).filter(function(e){ return e.event==='session.model'; }).length===0,'both readers named, the session unchanged: no session.model line');
['Alpha','unknown'].forEach(function(now){ packet(y2,R2,'seat-1',['--session-model',now]); });
check(logOf(y2).filter(function(e){ return e.event==='session.model'; }).length===0&&sessionOf(y2)==='alpha','both readers named: the same model in another spelling, and a host that cannot tell, are no change');
var seats2=read(path.join(y2,'seats.json')); packet(y2,R2,'seat-1',['--session-model','delta']); packet(y2,R2,'seat-2',['--session-model','delta']);
var lines2=logOf(y2).filter(function(e){ return e.event==='session.model'; });
check(lines2.length===1&&lines2[0].to==='delta'&&lines2[0].round===R2&&JSON.stringify(lines2[0].from)==='{}'&&read(path.join(y2,'seats.json'))===seats2,'both readers named, the session changed: one session.model line with no seat moved, and the record untouched; got '+JSON.stringify(lines2));
check(sessionOf(y2)==='delta'&&(lib.modelsLine(lib.readSeats(y2).seats,logOf(y2),y2)||'').indexOf('Not on this session\'s model (delta): seat-1 on epsilon, seat-2 on beta.')===0,'both readers named, the session changed: the Models line names the model the session is on now, got '+lib.modelsLine(lib.readSeats(y2).seats,logOf(y2),y2));
// A run that recorded no session model logs no change of one, as before.
var y3=node('new-run.js',['--draft','draft.md','--no-brief','--stage','sparring','--name','run'+(++n),'--model','epsilon','--model-2','beta']).stdout.trim(); packet(y3,R1,'seat-1',['--rate','--session-model','delta']);
check(sessionOf(y3)===null&&logOf(y3).filter(function(e){ return e.event==='session.model'; }).length===0,'a run that recorded no session model: nothing is logged as a change of it');
// lib.sessionModelOf by itself: the newest line that names a model; a line that names none changes nothing.
check(lib.sessionModelOf([])===null&&lib.sessionModelOf([{event:'run.created',session_model:'a'},{event:'session.model',to:'b'},{event:'session.model',to:''},{event:'session.model'},{event:'run.created',session_model:'z'}])==='b'&&lib.sessionModelOf([{event:'session.model',to:'c'}])==='c','lib.sessionModelOf: run.created, then the newest session.model line that names a model');
var saidOf=typeof lib.sessionSaid==='function'?lib.sessionSaid:function(){ return undefined; }; // a lib without it fails here by name
check(saidOf(' delta ')==='delta'&&saidOf('Unknown')===null&&saidOf(lib.MODEL_UNREPORTED)===null&&saidOf(true)===null&&saidOf(undefined)===null,'lib.sessionSaid: the model the host names, null for unknown or nothing');

fs.rmSync(tmp,{recursive:true,force:true});
failures.forEach(function(f){ console.log('FAIL '+f); });
console.log((failures.length?'attribution_check: '+failures.length+' failure(s), ':'attribution_check: all passed, ')+checks+' checks');
process.exit(failures.length?1:0);
