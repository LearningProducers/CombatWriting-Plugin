// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// fallback_check.js: a fresh reader's start that fell to another model is recorded, and every
// result says when (issue 194, the founder's rule of 2026-11-10: when a limit is hit the seat
// goes to the fallback and the run records when, so the work after that point can be reviewed).
// Before it, a start the host's tool refused left no trace in the run's log.
//
// Runs the REAL new-run.js, packet.js, seat-fallback.js, render-record.js, render-board.js and
// render-state.js from plugins/combat-writing/scripts, and the REAL hooks/seat-scope.js, in a
// throwaway project under the OS temp folder. Invented model names only. Pins:
//   - seat-fallback.js --to "<model>": one seat.fallback line on the log (seat, round, from, to,
//     start named, the reason on one line, the line's own ts), the seat's record rewritten
//     (model, start named, a source note that opens with the fallback and carries new-run.js's
//     named wording, which lib.seatStart reads as named even without the start field), one
//     printed line naming the fallback, its time and how to start the seat now.
//   - seat-fallback.js --to session: to is the run's session_model, start session, the record's
//     source note carries the session wording and never "model named at start"; --to naming the
//     session's own model in any case is --to session; a run that recorded no session model
//     logs to null, the record reads model unreported, the line says "the session's own model".
//   - Refused with exit 2, nothing appended and seats.json untouched: a seat the run does not
//     hold, an outside seat, a missing --to, --reason, --seat or --run, an unquoted model name,
//     a round that is no round folder name or that the run does not hold, a fallback to the
//     session's own model for a seat already on it, a fallback to the model the record names.
//   - lib.modelsLine: after the not-on-the-session's-model sentence, one sentence per fresh
//     reader that fell back, its latest fallback, "<seat> fell back from <from> to <to> at
//     <YYYY-MM-DD HH:MM UTC>: <reason>."; printed also when every fresh reader is now on the
//     session's model; an earlier fallback of the same seat is not repeated; a seat id an
//     outside seat now holds is skipped; a reason ending in a period gets one; a reason past
//     lib.FALLBACK_REASON_SHOWN characters is cut at a word with an ellipsis while the log line
//     keeps it whole. Null with no fallback and every reader on the session's model.
//   - The four surfaces carry the line: the short form, record.md, the board's strip and Run
//     details, the state's models_line.
//   - The hook allows the new start: after a fallback to the session's own model, the start
//     call with no model passes and one with a model is denied; after a fallback to a named
//     model, the start call with a model passes and one with none is denied.
//   - The script carries the Shield header, requires fs, path and lib.js alone, names no model;
//     the sparring and battle skills carry the fallback sentence and the command; the rules
//     skill's script table has its row.
//   - The session's own model is the newest the log holds: after the person changed it, --to that names the model the
//     run started on is a named model, started by its name, and --to that names the model the session is on now, or
//     --to session, starts the seat with no model passed; through the log line, the record, the start hook, the packet
//     built again and the Models line. The host says the model it runs on now at the fallback too (--session-model),
//     which stands over the log; with unknown, only the word session is the session. Generated cases, at the end of this file.
//   - A fallback takes over one read: when a seat has two reads in a round (the two final reads, an answer and its
//     second pass), the line names the read the new model takes over, and the other read keeps the model that wrote
//     it in lib.seatAt, on the checker's line, in the record and on the board's card, whose second read names its own
//     model when that is another; a card of one model reads as it did. A line with no read speaks for both, as
//     before. With no --read the script records what the log proves (the one read not finished; both when no reader
//     started, on a host that measures starts), asks when it cannot know (exit 2, nothing written, the three answers
//     named) and refuses an answer the log contradicts (a finished read; one read while the other's reader has no
//     measured start). A read is finished by a passed check held to its packet as last built, until a start of its
//     reader is logged after that check; a packet built again takes no start away. Generated cases, at the end of this file.
//   - An outside seat whose provider returned another model id later: each answer is named by the id its own
//     crew.answered line holds (the line that holds the answer's hash), in lib.seatAt and the record; an answer
//     that line does not hold is named by the seat as it stands; the scoreboard row over the seat's ratings
//     names each id in order, in the record and on the board.
// Run from the repository root:   node tests/fallback_check.js
// Exit 0 on pass, 1 on any failure, one line per failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var root=path.resolve(__dirname,'..');
var plugin=path.join(root,'plugins','combat-writing');
var scripts=path.join(plugin,'scripts');
var hook=path.join(plugin,'hooks','seat-scope.js');
var lib=require(path.join(scripts,'lib.js'));
var failures=[], checks=0;
function check(ok,msg){ checks+=1; if(!ok)failures.push(msg); }
function read(p){ return fs.readFileSync(p,'utf8'); }
var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-fallback-'));
function node(script,args){ if(script==='packet.js'&&args.indexOf('--session-model')<0)args=args.concat(['--session-model',JSON.parse(fs.readFileSync(path.join(args[args.indexOf('--run')+1],'seats.json'),'utf8')).seats[0].model]); // the session stays on its model
  return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:proj,encoding:'utf8'}); }
function logOf(run){ return read(path.join(run,'log.jsonl')).trim().split('\n').map(function(l){return JSON.parse(l);}); }
function seatsOf(run){ return JSON.parse(read(path.join(run,'seats.json'))).seats; }
function fallbacks(run){ return logOf(run).filter(function(e){return e.event==='seat.fallback';}); }
function fb(run,args){ return node('seat-fallback.js',['--run',run].concat(args)); }
var have=fs.existsSync(path.join(scripts,'seat-fallback.js'));
check(have,'scripts/seat-fallback.js: the script is missing');
// lib's parts for the fallback: a lib without them fails here by name, and every check below still runs.
check(typeof lib.seatFallbacks==='function'&&typeof lib.fallbackWords==='function'&&typeof lib.SOURCE_NAMED==='string'&&typeof lib.SOURCE_SESSION==='string'&&lib.FALLBACK_REASON_SHOWN>0,'lib.js: seatFallbacks, fallbackWords, SOURCE_NAMED, SOURCE_SESSION and FALLBACK_REASON_SHOWN should be exported');
var seatFallbacks=typeof lib.seatFallbacks==='function'?lib.seatFallbacks:function(){ return []; };
var fallbackWords=typeof lib.fallbackWords==='function'?lib.fallbackWords:function(){ return ''; };
function src(seat){ return String((seat||{}).source||''); }
fs.writeFileSync(path.join(proj,'draft.md'),'Dear board,\n\nBuy the company. The ask lands in the first line.\n');
var SM='Test Session Model';
function newRun(name,extra){ return node('new-run.js',['--draft','draft.md','--no-brief','--stage','sparring','--name',name].concat(extra||['--session-model',SM,'--model-2','Test Model B'])).stdout.trim(); }

// The run: seat-1 on the session's model, seat-2 named. One round, both packets built.
var run=newRun('fall');
['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--rate','--run',run,'--round','01-sparring','--seat',s]); });
check(lib.modelsLine(seatsOf(run),logOf(run))==='Not on this session\'s model ('+SM+'): seat-2 on Test Model B.','before any fallback: the Models line names seat-2 alone, got '+lib.modelsLine(seatsOf(run),logOf(run)));

// The start call the host makes, fed to the real hook, which puts an allowed start on record in
// the plugin's data folder (issue 241): a folder of this test's own, beside the project.
var hookData=fs.mkdtempSync(path.join(os.tmpdir(),'cw-fallback-data-'));
function startCall(seatId,model){
  var pk=path.join(run,'rounds','01-sparring',seatId+'.packet.md'), an=path.join(run,'rounds','01-sparring',seatId+'.answer.md');
  var ti={description:'a seat reads',prompt:'Packet: '+pk+'\nAnswer file: '+an+'\nRead the packet, write your answer to the answer file, reply with one line.',subagent_type:'cw:seat'};
  if(model!==undefined)ti.model=model;
  var r=cp.spawnSync(process.execPath,[hook],{input:JSON.stringify({session_id:'s',transcript_path:path.join(proj,'s.jsonl'),cwd:proj,hook_event_name:'PreToolUse',tool_name:'Agent',tool_input:ti}),encoding:'utf8',cwd:proj,env:Object.assign({},process.env,{CLAUDE_PLUGIN_DATA:hookData})});
  var reason=''; try{ reason=JSON.parse(r.stdout).hookSpecificOutput.permissionDecisionReason; }catch(e){}
  return {status:r.status,out:r.stdout.trim(),reason:reason};
}
function passes(name,r){ check(r.status===0&&r.out==='',name+': the hook should allow the start with no output, got '+JSON.stringify(r.out)); }
function refuses(name,r,re){ check(r.status===0&&re.test(r.reason),name+': the hook should deny the start, got '+JSON.stringify(r.out)); }
passes('before any fallback, seat-2 with a model',startCall('seat-2','a-choice-string'));
refuses('before any fallback, seat-2 with no model',startCall('seat-2'),/seat-2's record names Test Model B; start seat-2 again and pass that model/);

// A fallback to a named model.
var REASON1='the tool does not offer Test Model B.';
var f1=fb(run,['--seat','seat-2','--to','Test Model C','--reason','  the tool does not\noffer Test Model B. ','--round','01-sparring']);
check(f1.status===0&&f1.stderr==='','--to a model: exit '+f1.status+' '+f1.stderr.slice(0,160));
var l1=fallbacks(run), e1=l1[0]||{};
check(l1.length===1&&e1.seat==='seat-2'&&e1.round==='01-sparring'&&e1.from==='Test Model B'&&e1.to==='Test Model C'&&e1.start==='named'&&e1.reason===REASON1&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(e1.ts||''),'--to a model: one seat.fallback line with seat, round, from, to, start named, the reason on one line and the ts, got '+JSON.stringify(l1));
check(JSON.stringify(Object.keys(e1))==='["ts","event","seat","round","from","to","start","reason"]','--to a model: the log line\'s fields, got '+JSON.stringify(Object.keys(e1)));
var s1=seatsOf(run);
check(s1.length===2&&s1[1].id==='seat-2'&&s1[1].model==='Test Model C'&&s1[1].start==='named'&&s1[1].company==='Anthropic'&&/^fell back from Test Model B \(seat-fallback\.js; the log's seat\.fallback line holds when and why\); /.test(src(s1[1]))&&src(s1[1]).indexOf(String(lib.SOURCE_NAMED))>0,'--to a model: the record is rewritten (model, start named, the source note), got '+JSON.stringify(s1[1]));
check(JSON.stringify(s1[0])===JSON.stringify(seatsOf(newRun('same'))[0]),'--to a model: seat-1\'s record is untouched, got '+JSON.stringify(s1[0]));
check(lib.seatStart(s1[1])==='named'&&lib.seatStart({id:'seat-2',model:s1[1].model,source:src(s1[1])})==='named','--to a model: lib.seatStart reads the record as named, with and without the start field');
var when1=lib.whenUtc(e1.ts||new Date().toISOString());
check(/^\d{4}-\d\d-\d\d \d\d:\d\d UTC$/.test(when1),'the when is UTC to the minute, got '+when1);
var W1='seat-2 fell back from Test Model B to Test Model C at '+when1+': the tool does not offer Test Model B.';
check(f1.stdout==='Fallback recorded: '+W1+' Build seat-2\'s packet again, then start it with Test Model C as the agent tool\'s model choice.\n','--to a model: the printed line, got '+JSON.stringify(f1.stdout));
var ML1='Not on this session\'s model ('+SM+'): seat-2 on Test Model C. '+W1;
check(lib.modelsLine(s1,logOf(run))===ML1,'modelsLine after a fallback to a model: both sentences, got '+lib.modelsLine(s1,logOf(run)));
passes('after a fallback to a model, the start with a model',startCall('seat-2','another-choice-string'));
refuses('after a fallback to a model, the start with no model',startCall('seat-2'),/seat-2's record names Test Model C; start seat-2 again and pass that model/);

// A fallback to the session's own model: the line still prints with every reader on the session's model.
var f2=fb(run,['--seat','seat-2','--to','session','--reason','a usage limit was hit']);
check(f2.status===0&&f2.stderr==='','--to session: exit '+f2.status+' '+f2.stderr.slice(0,160));
var l2=fallbacks(run), e2=l2[1]||{};
check(l2.length===2&&e2.seat==='seat-2'&&e2.round===null&&e2.from==='Test Model C'&&e2.to===SM&&e2.start==='session'&&e2.reason==='a usage limit was hit','--to session: the log line (round null, from the model the record named, to the session\'s model, start session), got '+JSON.stringify(e2));
var s2=seatsOf(run);
check(s2[1].model===SM&&s2[1].start==='session'&&/^fell back from Test Model C /.test(src(s2[1]))&&src(s2[1]).indexOf(String(lib.SOURCE_SESSION))>0&&!/model named at start/.test(src(s2[1])),'--to session: the record is rewritten (the session\'s model, start session, the session wording), got '+JSON.stringify(s2[1]));
check(lib.seatStart({id:'seat-2',model:SM,source:src(s2[1])})==='session','--to session: lib.seatStart reads the source note as session without the start field');
var W2='seat-2 fell back from Test Model C to '+SM+' at '+lib.whenUtc(e2.ts||new Date().toISOString())+': a usage limit was hit.';
check(f2.stdout==='Fallback recorded: '+W2+' Build seat-2\'s packet again, then start it with no model choice.\n','--to session: the printed line, got '+JSON.stringify(f2.stdout));
check(lib.modelsLine(s2,logOf(run))===W2,'modelsLine: a fallback is named when every fresh reader is on the session\'s model, the latest alone, got '+lib.modelsLine(s2,logOf(run)));
passes('after a fallback to the session\'s model, the start with no model',startCall('seat-2'));
refuses('after a fallback to the session\'s model, the start with a model',startCall('seat-2','a-choice-string'),/seat-2's record says it runs on the session's own model; start seat-2 again with no model choice/);

// The four surfaces.
var short=node('render-record.js',['--run',run,'--short']).stdout.split('\n');
var iCrew=short.findIndex(function(l){return l.indexOf('**Crew:**')===0;}), iMod=short.indexOf('**Models:** '+W2), iKey=short.findIndex(function(l){return l.indexOf('Seat key:')===0;});
check(short[0].indexOf('| Seat |')===0&&iCrew>0&&iMod>iCrew&&iMod<iKey,'short form: the Models line carries the fallback between the crew line and the seat key, got '+JSON.stringify({crew:iCrew,models:iMod,key:iKey}));
check(read(path.join(run,'record.md')).indexOf('**Models:** '+W2)>=0,'record: carries the fallback on the Models line');
node('render-board.js',['--run',run]);
var board=read(path.join(run,'board.html'));
check(board.indexOf('<p class="round models"><b>Models</b> · '+lib.escapeHtml(W2)+'</p>')>=0&&board.indexOf('<strong>Models:</strong> '+lib.escapeHtml(W2))>=0,'board: the strip and Run details carry the fallback');
var st=JSON.parse(node('render-state.js',['--run',run]).stdout);
check(st.models_line===W2&&st.seats[1].start==='session','state: models_line carries the fallback and seat-2 starts session, got '+JSON.stringify(st.models_line));

// --to naming the session's own model is --to session; seat-1 falls to a named model.
var runN=newRun('named');
var f3=fb(runN,['--seat','seat-2','--to','test session MODEL','--reason','not offered']);
var e3=fallbacks(runN)[0]||{};
check(f3.status===0&&e3.to===SM&&e3.start==='session'&&seatsOf(runN)[1].start==='session'&&seatsOf(runN)[1].model===SM&&/with no model choice\.$/.test(f3.stdout.trim()),'--to the session\'s model by name: read as session, got '+JSON.stringify(e3)+' '+f3.stderr);
var f4=fb(runN,['--seat','seat-1','--to','Test Model D','--reason','a limit on the session model']);
var sN=seatsOf(runN);
check(f4.status===0&&sN[0].model==='Test Model D'&&sN[0].start==='named'&&(fallbacks(runN)[1]||{}).from===SM,'seat-1 falls to a named model, got '+JSON.stringify(sN[0])+' '+f4.stderr);
var mlN=lib.modelsLine(sN,logOf(runN))||'';
check(mlN.indexOf('Not on this session\'s model ('+SM+'): seat-1 on Test Model D. seat-1 fell back from '+SM+' to Test Model D at ')===0&&/ seat-2 fell back from Test Model B to Test Session Model at [^:]+:\d\d UTC: not offered\.$/.test(mlN),'modelsLine: one sentence per seat that fell back, in seat order, got '+mlN);

// A run that recorded no session model.
var runL=newRun('legacy',['--model','Test Model A','--model-2','Test Model B']);
var f5=fb(runL,['--seat','seat-2','--to','session','--reason','not offered']);
var e5=fallbacks(runL)[0]||{};
check(f5.status===0&&e5.to===null&&e5.start==='session'&&seatsOf(runL)[1].model===lib.MODEL_UNREPORTED&&/^Fallback recorded: seat-2 fell back from Test Model B to the session's own model at /.test(f5.stdout),'no session model on the run: to is null and the line says the session\'s own model, got '+JSON.stringify(e5)+' '+f5.stdout+f5.stderr);

// Refusals: exit 2, nothing appended, seats.json untouched.
var runR=newRun('refuse');
node('packet.js',['--rate','--run',runR,'--round','01-sparring','--seat','seat-1']);
var sj=JSON.parse(read(path.join(runR,'seats.json')));
sj.seats.push({id:'seat-3',model:'Outside Model',company:'Example',provider:'example',served_by:'Example',source:'test fixture: an outside seat as the add-on would register it'});
fs.writeFileSync(path.join(runR,'seats.json'),JSON.stringify(sj,null,2)+'\n');
var before={log:read(path.join(runR,'log.jsonl')),seats:read(path.join(runR,'seats.json'))};
function refused(name,args,re){
  var r=fb(runR,args);
  check(r.status===2&&r.stdout===''&&re.test(r.stderr),name+': should be refused with exit 2, got exit '+r.status+' '+(r.stderr||r.stdout).slice(0,160));
  check(read(path.join(runR,'log.jsonl'))===before.log&&read(path.join(runR,'seats.json'))===before.seats,name+': a refusal writes nothing');
}
refused('a seat the run does not hold',['--seat','seat-9','--to','session','--reason','x'],/no seat-9 in this run \(it seats seat-1, seat-2, seat-3\)/);
refused('an outside seat',['--seat','seat-3','--to','session','--reason','x'],/seat-3 is an outside seat: the add-on starts it, and an outside seat that fails is shown as missing; only a fresh reader falls back/);
refused('no --to',['--seat','seat-2','--reason','x'],/usage: seat-fallback\.js --run <run folder> --seat <seat-1\|seat-2> --to session\|"<model name>" --reason "<one line>" \[--round <nn-kind> \[--read sn\|redflag\|answer\|crew\|both\]\] \[--session-model "<the session's model now>"\]/);
refused('no --reason',['--seat','seat-2','--to','session'],/usage: seat-fallback\.js/);
refused('no --seat',['--to','session','--reason','x'],/usage: seat-fallback\.js/);
refused('an unquoted model name',['--seat','seat-2','--to','Test','Model','C','--reason','x'],/a word outside the flags: Model C; quote a model name or a reason of more than one word/);
refused('a round that is no round name',['--seat','seat-2','--to','session','--reason','x','--round','../x'],/--round takes a round folder name/);
fs.mkdirSync(path.join(runR,'rounds','02-battle-2'),{recursive:true});
before={log:read(path.join(runR,'log.jsonl')),seats:read(path.join(runR,'seats.json'))};
// This one case leans on a file's mode bits, and root is not held by them: as root the write
// goes through and the fallback is recorded. It is skipped for root alone, with a printed line.
if(typeof process.getuid==='function'&&process.getuid()===0)console.log('skip a seats.json that cannot be written: the user is root, and root is not held by a file\'s mode bits (2 checks not run; run as any other user to run them)');
else{
  fs.chmodSync(path.join(runR,'seats.json'),0o444);
  refused('a seats.json that cannot be written',['--seat','seat-2','--to','session','--reason','x','--round','02-battle-2'],/the run's seats\.json cannot be written \(.*seats\.json\); nothing is recorded/);
  fs.chmodSync(path.join(runR,'seats.json'),0o644);
}
var badTs=lib.fallbackWords({seat:'seat-2',from:'Test Model B',to:'Test Model C',ts:'not a date',reason:'x'});
check(badTs==='seat-2 fell back from Test Model B to Test Model C: x.','fallbackWords: a line whose time is no date is said without a time, never a throw, got '+badTs);
refused('a round the run does not hold',['--seat','seat-2','--to','session','--reason','x','--round','09-battle'],/no round 09-battle in this run/);
refused('the session\'s model for a seat already on it',['--seat','seat-1','--to','session','--reason','x'],/seat-1 already starts on the session's own model; there is no model under it to fall to/);
refused('the model the record already names',['--seat','seat-2','--to','test model b','--reason','x'],/seat-2 already starts on Test Model B; name the model it falls to, or session/);
var noRun=node('seat-fallback.js',['--seat','seat-2','--to','session','--reason','x']);
check(noRun.status===2&&/usage: seat-fallback\.js/.test(noRun.stderr),'no --run: refused with the usage');
var notRun=node('seat-fallback.js',['--run',path.join(proj,'nowhere'),'--seat','seat-2','--to','session','--reason','x']);
check(notRun.status===2&&/no seats\.json in /.test(notRun.stderr),'a folder with no seats.json: refused');
check(fb(runR,['--seat','seat-2','--to','session','--reason','x','--round','01-sparring']).status===0&&(fallbacks(runR)[0]||{}).round==='01-sparring','a round the run holds is accepted and logged');

// lib.modelsLine and its parts, on records and log lines written here.
var T='2026-11-10T14:05:59.000Z';
var seatsU=[{id:'seat-1',model:SM,company:'Anthropic',start:'session'},{id:'seat-2',model:SM,company:'Anthropic',start:'session'},{id:'seat-3',model:'Outside Model',company:'Example',provider:'example'}];
var created={event:'run.created',session_model:SM};
check(lib.modelsLine(seatsU,[created])===null,'modelsLine: null with no fallback and every reader on the session\'s model');
var logU=[created,
  {ts:'2026-11-10T13:00:00.000Z',event:'seat.fallback',seat:'seat-2',round:null,from:'Test Model B',to:'Test Model C',start:'named',reason:'first'},
  {ts:T,event:'seat.fallback',seat:'seat-2',round:'02-battle',from:'Test Model C',to:SM,start:'session',reason:'second.'},
  {ts:T,event:'seat.fallback',seat:'seat-3',round:null,from:'x',to:'y',start:'named',reason:'an outside seat\'s id'}];
check(lib.modelsLine(seatsU,logU)==='seat-2 fell back from Test Model C to '+SM+' at 2026-11-10 14:05 UTC: second.','modelsLine: the latest fallback per seat, UTC to the minute, one period, an outside seat\'s id skipped, got '+lib.modelsLine(seatsU,logU));
check(typeof lib.seatFallbacks==='function'&&seatFallbacks(seatsU,logU).length===1&&seatFallbacks(seatsU,[created]).length===0&&seatFallbacks(null,null).length===0,'lib.seatFallbacks: the latest per fresh reader, none with no line');
var long='the tool refused the start '+new Array(40).join('again and ')+'again';
var cut=fallbackWords({ts:T,seat:'seat-2',from:'A Model',to:null,reason:long});
check(long.length>lib.FALLBACK_REASON_SHOWN&&cut.indexOf('seat-2 fell back from A Model to the session\'s own model at 2026-11-10 14:05 UTC: the tool refused the start again and')===0&&/ (?:again|and)…$/.test(cut)&&cut.length<lib.FALLBACK_REASON_SHOWN+110,'lib.fallbackWords: a long reason is cut at a word with an ellipsis, a null to is the session\'s own model, got '+cut);
var runC=newRun('longreason');
check(fb(runC,['--seat','seat-2','--to','session','--reason',long]).status===0&&(fallbacks(runC)[0]||{}).reason===long,'the log line keeps a long reason whole');

// A fallback never renames the author of an answer already given (Astra's rating of e447d34, finding 1): seats.json
// holds the seat as it starts next, and every surface named each earlier answer from it, so Beta's answer of round
// 01 stood under Gamma's name once seat-2 fell to Gamma. An answer is named by the packet it was checked against,
// and by a fallback logged after that packet and before the check: seat-2's round-02 packet is built on Gamma, a
// second fallback to Delta follows, and the answer seat-2 then gives is Delta's.
var runH=newRun('history',['--session-model','Test Alpha','--model-2','Test Beta']);
function ans(round,seat,text){ var p=path.join(runH,'rounds',round,seat+'.answer.md'); fs.writeFileSync(p,text); return node('check-answer.js',[p,'--run',runH]); }
fs.writeFileSync(path.join(proj,'sn.md'),'Answer each other on the ask.\n');
['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--rate','--run',runH,'--seat',s,'--round','01-sparring']); });
ans('01-sparring','seat-1','RATING: 5/10\nAlpha found the ask late.\n');
ans('01-sparring','seat-2','RATING: 6/10\nBeta saw no specific ask.\n');
check(fb(runH,['--seat','seat-2','--to','Test Gamma','--reason','a usage limit was hit']).status===0,'history, the ground: the fallback to Test Gamma should be recorded');
node('render-board.js',['--run',runH]);
var fig=(/<figure [^>]*data-seat="seat-2"[^]*?<\/figure>/.exec(read(path.join(runH,'board.html')))||[''])[0];
check(/<figcaption>— Test Beta \(Anthropic\), seat-2 <span class="seat">· round 01-sparring/.test(fig),'history: the board names seat-2\'s round-01 read by Test Beta, who gave it; got '+(/<figcaption>[^]*?<\/figcaption>/.exec(fig)||[''])[0]);
var pk1=read(node('packet.js',['--run',runH,'--seat','seat-1','--round','02-battle','--sn','sn.md']).stdout.trim());
check(/### Test Beta \(Anthropic\), seat-2\n\n=== ANSWER BEGIN [0-9a-f]{12} ===\nRATING: 6\/10\nBeta saw no specific ask\./.test(pk1),'history: a packet built after the fallback labels seat-2\'s round-01 answer Test Beta; got '+JSON.stringify((/### [^\n]*seat-2[^\n]*/.exec(pk1)||[''])[0]));
node('packet.js',['--run',runH,'--seat','seat-2','--round','02-battle','--sn','sn.md']);
check(fb(runH,['--seat','seat-2','--to','Test Delta','--reason','Gamma did not start','--round','02-battle']).status===0,'history, the ground: the second fallback, to Test Delta, should be recorded');
ans('02-battle','seat-2','Delta read the ask in the second line.\n');
node('render-record.js',['--run',runH]);
var recH=read(path.join(runH,'record.md'));
check(/#### Test Beta \(Anthropic\), seat-2\n\nRATING: 6\/10\nBeta saw no specific ask\./.test(recH),'history: the record names Beta above Beta\'s answer; got '+JSON.stringify((/#### [^\n]*\n\nRATING: 6\/10\nBeta saw/.exec(recH)||['(not found)'])[0]));
check(/#### Test Delta \(Anthropic\), seat-2\n\nDelta read the ask/.test(recH),'history: the record names Delta above the answer given after the second fallback, its packet built on Gamma; got '+JSON.stringify((/#### [^\n]*\n\nDelta read/.exec(recH)||['(not found)'])[0]));
// The scoreboard row names every model the seat answered under (lpi-ops-17's cross-read of #288, note 1): the row held
// Beta's round-01 rating under the seat's model now. A seat that answered under one model keeps its plain label.
var rowH=recH.split('\n').filter(function(l){ return /^\| [^|]*seat-2 \|/.test(l); })[0]||'';
check(/^\| Test Beta, then Test Delta \(Anthropic\), seat-2 \|/.test(rowH),'history: the record\'s scoreboard row names Beta, then Delta; got '+rowH);
check(/^\| Test Alpha \(Anthropic\), seat-1 \|/.test(recH.split('\n').filter(function(l){ return /^\| [^|]*seat-1 \|/.test(l); })[0]||''),'history: a seat that never fell back keeps its plain label');
node('render-board.js',['--run',runH]);
check(/<tr><td>Test Beta, then Test Delta \(Anthropic\), seat-2<\/td>/.test(read(path.join(runH,'board.html'))),'history: the board\'s scoreboard row names Beta, then Delta');

// An outside seat whose provider returned another model id later (the outside audit of 06e091e): the add-on
// rewrites the seat's record to the id each call returned, so every earlier answer read as the later id's. An
// outside seat's answer is named by the id its own crew.answered line holds, the line that holds the answer's hash.
(function(){
  var cr=require('crypto');
  var runO=newRun('outside-id',['--session-model',SM,'--readers','1']);
  var sf=path.join(runO,'seats.json'), sj=JSON.parse(read(sf));
  sj.seats.push({id:'seat-2',model:'vendor/model-a',company:'Vendor',provider:'test-fixture',source:'test fixture: an outside seat'});
  fs.writeFileSync(sf,JSON.stringify(sj,null,2)+'\n');
  function answered(round,returned,text){
    var rel='rounds/'+round+'/seat-2.answer.md';
    node('packet.js',['--run',runO,'--round',round,'--seat','seat-1']); node('packet.js',['--run',runO,'--round',round,'--seat','seat-2']);
    fs.writeFileSync(path.join(runO,'rounds',round,'seat-1.answer.md'),'RATING: 8/10\nThe ask lands.\n');
    fs.writeFileSync(path.join(runO,rel),text);
    // What the add-on does on an answer: the seat's record follows the id returned, and the line holds both.
    var now=JSON.parse(read(sf)), requested=now.seats[1].model; now.seats[1].model=returned; fs.writeFileSync(sf,JSON.stringify(now,null,2)+'\n');
    fs.appendFileSync(path.join(runO,'log.jsonl'),JSON.stringify({ts:new Date().toISOString(),event:'crew.answered',round:round,seat:'seat-2',company:'Vendor',model_requested:requested,model_returned:returned,model_changed:returned!==requested,file:rel,answer_sha256:cr.createHash('sha256').update(fs.readFileSync(path.join(runO,rel))).digest('hex'),read:'rating'})+'\n');
  }
  answered('01-sparring','vendor/model-a','RATING: 4/10\nRound one, written by model a.\n');
  answered('02-sparring','vendor/model-b','RATING: 4/10\nRound two, written by model b.\n');
  var seatO=JSON.parse(read(sf)).seats[1];
  check(seatO.model==='vendor/model-b','outside id, the ground: the seat\'s record follows the id returned last, got '+seatO.model);
  check(lib.seatAt(runO,'01-sparring',seatO).model==='vendor/model-a'&&lib.seatAt(runO,'02-sparring',seatO).model==='vendor/model-b','outside id: each answer is named by the id returned with it, got '+lib.seatAt(runO,'01-sparring',seatO).model+' and '+lib.seatAt(runO,'02-sparring',seatO).model);
  node('render-record.js',['--run',runO]);
  var recO=read(path.join(runO,'record.md'));
  check(/#### vendor\/model-a \(Vendor\), seat-2\n\nRATING: 4\/10\nRound one/.test(recO)&&/#### vendor\/model-b \(Vendor\), seat-2\n\nRATING: 4\/10\nRound two/.test(recO),'outside id: the record names model-a over round one and model-b over round two; got '+JSON.stringify(recO.match(/#### vendor[^\n]*/g)));
  // The scoreboard row (the outside audit of 0667c74): the row holds the seat's ratings across rounds, and it read
  // the later id alone, so model-a's rating stood under model-b's name. The row names each id, in order.
  check(recO.indexOf('| vendor/model-a, then vendor/model-b (Vendor), seat-2 |')>=0,'outside id: the record\'s scoreboard row names model-a, then model-b; got '+JSON.stringify(recO.split('\n').filter(function(l){return /^\| .*seat-2 \|/.test(l);})));
  node('render-board.js',['--run',runO]);
  check(/<tr><td>vendor\/model-a, then vendor\/model-b \(Vendor\), seat-2<\/td>/.test(read(path.join(runO,'board.html'))),'outside id: the board\'s scoreboard row names model-a, then model-b');
  // An answer written over after the line (another hash) is not that line's answer: the seat stands as it is.
  fs.writeFileSync(path.join(runO,'rounds','01-sparring','seat-2.answer.md'),'RATING: 4/10\nWritten over by hand.\n');
  check(lib.seatAt(runO,'01-sparring',seatO).model==='vendor/model-b','outside id: an answer the line does not hold is named by the seat as it stands');
})();

// The script itself; the skills.
if(have){
  var src=read(path.join(scripts,'seat-fallback.js'));
  check(src.split('\n')[0]==='// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0','seat-fallback.js: no Shield header on line 1');
  var code=src.replace(/\/\/.*$/gm,'');
  var reqs=(code.match(/require\(['"][^'"]+['"]\)/g)||[]).map(function(r){return r.replace(/require\(['"]|['"]\)/g,'');}).sort();
  check(reqs.join()==='./lib.js,fs,path'&&!/child_process|\bfetch\(|https?:\/\/|process\.env/.test(code),'seat-fallback.js: requires fs, path and lib.js alone, spawns nothing, fetches nothing, reads no environment: '+reqs.join());
  check(!/claude-(?!plugin)|\b(opus|sonnet|haiku|fable)\b/i.test(code),'seat-fallback.js: no model name in the code');
}
['battle','sparring'].forEach(function(s){
  var skill=read(path.join(plugin,'skills',s,'SKILL.md'));
  check(/A start your agent tool refuses or does not offer \(the model is not offered, a usage limit is hit\) falls to the next most capable model it offers, else to this session's own: run `node \$\{CLAUDE_PLUGIN_ROOT\}\/scripts\/seat-fallback\.js --run <run folder> --seat <seat> --to "<that model>" --reason "<one line, in plain words>" --round <round> --session-model "<the model this session runs on now>"` \(`--to session` for this session's own model\) before you start the seat again/.test(skill),s+': the fallback sentence and the command');
  check(/The plugin's hook holds each start to the seat's record/.test(skill),s+': the hook holds each start');
});
var rules=read(path.join(plugin,'skills','combat-writing','SKILL.md'));
check(/\| `\$\{CLAUDE_PLUGIN_ROOT\}\/scripts\/seat-fallback\.js --run <folder> --seat seat-1\\\|seat-2 --to session\\\|"<model>" --reason "<one line>" \[--round <nn-kind> \[--read sn\\\|redflag\\\|answer\\\|crew\\\|both\]\] --session-model "<the model this session runs on now>"` \| Records that a fresh reader's start fell to another model\./.test(rules)&&/`--read` says which the new model takes over: every reader of the seat that starts after the fallback is the new model's/.test(rules)&&/when the other read's reader has started and was not lost, and build that packet alone again; pass `--read both` otherwise \(both were lost, or one was lost and the other had not started\)\. Without `--read` the script records only what the log proves/.test(rules)&&/or both when, on a host that measures starts, the hook measured no start of either reader; otherwise/.test(rules)&&/otherwise it records nothing and asks\. It refuses an answer the log contradicts, with the reason\./.test(rules),'rules skill: the seat-fallback.js row, with --read');

// A FALLBACK TAKES OVER ONE READ (the outside rating of bf4590b: a fallback recorded for one of a seat's two final reads
// put the new model's name over the other). After a fallback the seat's record names the new model, so every reader of the
// seat that starts from then on is the new model's; a read stays the first model's only when its reader had started and
// was not lost, or had finished. Generated cases over a seat's two reads of one round, the two final reads and an answer
// with its second pass. Each read stands, when the fallback is recorded, in one of six places: its reader not started;
// started and lost; started and going on; written and not yet checked; checked (finished); checked, then started again and
// lost, which opens the read again. Every pair with a read to take over, on a host that measures starts and on one that
// measures nothing (the sixth place on a measuring host alone: the start after the check is what the log holds of it). In each case the script records what the log proves
// (one read not finished: that read; two not finished and no reader started, on a measuring host: both), asks when it
// cannot know (exit 2, nothing written, the three answers named) and refuses an answer the log contradicts; the host then
// answers with the truth of the case and follows the printed line. Held: every read is named by the model that wrote it,
// by lib.seatAt, the checker's line, the record and the board's card, and no read is said to be unmeasured.
(function(){
  var result=path.join(plugin,'hooks','show-result.js'), g=0, snFile=path.join(proj,'sn.txt'); fs.writeFileSync(snFile,'Where do you agree?\n');
  var HEAD={sn:'S/N (how much of the draft does work)',redflag:'Red flags (factual errors and contradictions)'}, REC={sn:' — S/N ratio',redflag:' — red flags'};
  var TEXT={sn:'S/N RATIO: 80%\nWORDS-sn one loose line.\n',redflag:'NO RED FLAGS\nWORDS-redflag clean.\n',answer:'WORDS-answer the ask lands.\n',crew:'WORDS-crew I part with alpha.\n'};
  var KINDS={final:{round:'01-final',reads:['sn','redflag']},pass:{round:'01-battle',reads:['answer','crew']}};
  var PLACE={N:'not started',L:'started and lost',G:'started and going on',W:'written, not checked',C:'checked',S:'checked, then started again and lost'};
  function fileOf(read,seat){ return (seat||'seat-2')+(read==='answer'?'':'.'+read); }
  function build(run,round,seat,read){ var r=node('packet.js',['--run',run,'--round',round,'--seat',seat].concat(read==='crew'?['--crew']:read==='answer'?['--sn',snFile]:['--final',read])); check(r.status===0,'packet.js '+round+' '+seat+' '+read+': exit '+r.status+' '+r.stderr.slice(0,200)); }
  // The host started a reader: the result hook's own event, with the model the host resolved.
  function started(run,round,read,model,seat){
    var pk=path.join(run,'rounds',round,fileOf(read,seat)+'.packet.md');
    var r=cp.spawnSync(process.execPath,[result],{input:JSON.stringify({cwd:proj,hook_event_name:'PostToolUse',tool_name:'Agent',tool_input:Object.assign({subagent_type:'cw:seat',prompt:'Packet: '+pk+'\nAnswer file: '+pk.replace('.packet.','.answer.')},seat?{}:{model:model}),tool_response:{status:'async_launched',resolvedModel:model}}),encoding:'utf8'});
    check(r.status===0,'the result hook on a start: exit '+r.status+' '+r.stderr.slice(0,200));
  }
  function put(run,round,read,seat,text){ fs.writeFileSync(path.join(run,'rounds',round,fileOf(read,seat)+'.answer.md'),text||TEXT[read]); }
  function chk(run,round,read,seat){ return node('check-answer.js',[path.join(run,'rounds',round,fileOf(read,seat)+'.answer.md'),'--run',run]).stdout.split('\n')[0]; }
  function fall(run,round,more){ return fb(run,['--seat','seat-2','--to','gamma','--reason','a limit','--round',round].concat(more||[])); }
  function card(run){ node('render-board.js',['--run',run]); return (/<figure[^>]*data-seat="seat-2"[\s\S]*?<\/figure>/.exec(read(path.join(run,'board.html')))||[''])[0]; }
  function fresh(){ return newRun('read'+(++g),['--session-model','alpha','--model-2','beta']); }
  function at(run,round,r){ return lib.seatAt(run,round,seatsOf(run)[1],fileOf(r)+'.answer.md').model; }
  function note(run,round,r){ return lib.startNote(run,round,seatsOf(run)[1],fileOf(r)+'.answer.md'); }
  function ask(round,reads){ return 'seat-2 has two reads in '+round+' that are not finished, and the log cannot say which the new model takes over; nothing is recorded. Say which: --read '+reads[0]+' or --read '+reads[1]+' when the other read\'s reader has started and was not lost, --read both otherwise (both were lost, or one was lost and the other had not started)'; }
  // A refusal writes nothing: no log line, the record untouched, nothing on stdout.
  function refusal(run,more,round){ var n=logOf(run).length, s=read(path.join(run,'seats.json')), f=fall(run,round,more); f.clean=f.status===2&&f.stdout===''&&logOf(run).length===n&&read(path.join(run,'seats.json'))===s; return f; }
  // A card whose two final reads ran on one model, as it read before a read could be named: byte for byte.
  function oneModelCard(model){ return '<figure class="frame critique co-anthropic" data-seat="seat-2"><span class="suit">Anthropic</span><span class="badge critique">S/N 80% · no red flags</span><blockquote>WORDS-sn one loose line.</blockquote><figcaption>— '+model+' (Anthropic), seat-2 <span class="seat">· round 01-final</span></figcaption><div class="full"><div class="read"><p><strong>'+HEAD.sn+'</strong></p><p>S/N RATIO: 80%<br>WORDS-sn one loose line.</p><p><strong>'+HEAD.redflag+'</strong></p><p>NO RED FLAGS<br>WORDS-redflag clean.</p></div><button type="button" class="fold" aria-expanded="false">+ The full final reads (12 words)</button></div></figure>'; }

  function one(kind,places,measures,rebuilt){
    var K=KINDS[kind], round=K.round, reads=K.reads, place={}; place[reads[0]]=places[0]; place[reads[1]]=places[1];
    var name='['+kind+'; '+reads.map(function(r){ return 'the '+r+' read '+PLACE[place[r]]; }).join(', ')+'; '+(measures?'a host that measures starts':'a host that measures nothing')+(rebuilt?'':'; started again on the same packet')+'] ';
    var run=fresh(), lines={};
    function before(r){ var p=place[r]; if(p!=='N'&&measures)started(run,round,r,'beta'); if(p==='W'||p==='C')put(run,round,r); if(p==='C')lines[r]=chk(run,round,r);
      if(p==='S'){ put(run,round,r,undefined,TEXT[r].replace('WORDS','FIRST')); var k=chk(run,round,r); check(k.indexOf('seat-2 beta finished round '+round+': OK')===0,name+'the ground: the '+r+' read\'s first answer passes its check, got '+k); started(run,round,r,'beta'); } }
    if(kind==='pass'){ // the first pass of both seats, then the second pass's packets
      ['seat-1','seat-2'].forEach(function(s){ build(run,round,s,'answer'); }); if(measures)started(run,round,'answer','alpha','seat-1'); put(run,round,'answer','seat-1'); chk(run,round,'answer','seat-1');
      before('answer'); ['seat-1','seat-2'].forEach(function(s){ build(run,round,s,'crew'); }); before('crew');
    }else{ // seat-1's S/N read starts first, so a measuring host has measured a start in this run
      if(measures){ build(run,round,'seat-1','sn'); started(run,round,'sn','alpha','seat-1'); }
      reads.forEach(function(r){ build(run,round,'seat-2',r); }); reads.forEach(before);
    }
    // The truth of the case: the new model takes over each read whose reader had not started or was lost.
    var takes=reads.filter(function(r){ return place[r]==='N'||place[r]==='L'||place[r]==='S'; }), open=reads.filter(function(r){ return place[r]!=='C'; });
    var aStart=measures&&open.some(function(r){ return place[r]!=='N'; }), wrote={}; reads.forEach(function(r){ wrote[r]=takes.indexOf(r)>=0?'gamma':'beta'; });
    // An answer the log contradicts is refused with its reason.
    reads.forEach(function(r){ if(place[r]!=='C')return; var f=refusal(run,['--read',r],round); check(f.clean&&f.stderr.indexOf('--read '+r+' names a read that is finished: its answer passed its check, and the new model does not take it over; nothing is recorded')>=0,name+'--read '+r+', a finished read: refused with the reason, nothing written; got exit '+f.status+' '+f.stderr+f.stdout); });
    var lost=reads.filter(function(r){ return place[r]==='L'||place[r]==='S'; })[0], unstarted=reads.filter(function(r){ return place[r]==='N'; })[0];
    if(measures&&lost&&unstarted){ var f4=refusal(run,['--read',lost],round); check(f4.clean&&f4.stderr.indexOf('--read '+lost+' leaves the '+unstarted+' read to its own reader, and the log shows no start of that reader: it would start on the new model too; nothing is recorded. Answer --read both')>=0,name+'--read '+lost+' while the other reader has not started: refused with the reason, nothing written; got exit '+f4.status+' '+f4.stderr+f4.stdout); }
    // No --read: what the log proves, or the question.
    var asked=open.length===2&&!(measures&&!aStart), f;
    if(asked){ f=refusal(run,[],round); check(f.clean&&f.stderr.indexOf(ask(round,reads))>=0,name+'no --read: the script asks, exit 2, the three answers named, nothing written; got exit '+f.status+' '+f.stderr+f.stdout); f=fall(run,round,['--read',takes.length===2?'both':takes[0]]); }
    else f=fall(run,round);
    var line=fallbacks(run).pop()||{}, want=takes.length===1?takes[0]:undefined;
    check(f.status===0&&line.read===want&&line.to==='gamma',name+(asked?'the host\'s answer':'no --read, one call')+': the log line '+(want?'names the '+want+' read':'names no read and speaks for both')+'; got exit '+f.status+' '+f.stderr+JSON.stringify(line));
    check(f.stdout.indexOf(want?'Build seat-2\'s packet for that read again ('+fileOf(want)+'.packet.md), and no other packet of the seat, then start it with gamma as the agent tool\'s model choice.':' Build seat-2\'s packet again, then start it with gamma as the agent tool\'s model choice.')>0,name+'the printed line names '+(want?'the one packet to build again':'no one packet')+', got '+f.stdout);
    // The host follows the line: the reads the new model takes over start on it; a reader going on writes; every answer is checked.
    takes.forEach(function(r){ if(rebuilt)build(run,round,'seat-2',r); if(measures)started(run,round,r,'gamma'); put(run,round,r); });
    reads.forEach(function(r){ if(place[r]==='G')put(run,round,r); });
    reads.forEach(function(r){ if(!lines[r])lines[r]=chk(run,round,r); });
    reads.forEach(function(r){
      check(at(run,round,r)===wrote[r],name+'the '+r+' read is named by the model that wrote it, '+wrote[r]+', got '+at(run,round,r));
      check(note(run,round,r)===null,name+'the '+r+' read: nothing is said to be unmeasured or another model\'s, got '+note(run,round,r));
      check(lines[r].indexOf('seat-2 '+wrote[r]+' finished round '+round+': OK')===0&&!/easured/.test(lines[r]),name+'the checker\'s line for the '+r+' read names '+wrote[r]+', got '+lines[r]);
    });
    if(kind!=='final'||!measures)return;
    node('render-record.js',['--run',run]); var rec=read(path.join(run,'record.md')), c=card(run);
    reads.forEach(function(r){ var h='#### '+wrote[r]+' (Anthropic), seat-2'+REC[r]+'\n\n'+TEXT[r].split('\n')[0]; check(rec.indexOf(h)>=0,name+'record: the '+r+' read stands under '+wrote[r]+'\'s name with no note between, got '+(rec.match(/^#### .*seat-2.*$/gm)||[]).join(' | ')); });
    // The card: the S/N read is the one quoted, so the line under the quote is its model's; the red-flag read's heading names
    // its own model when that is another, and a card of one model is byte for byte the card as it was.
    if(wrote.sn===wrote.redflag)check(c===oneModelCard(wrote.sn),name+'board: both reads are '+wrote.sn+'\'s, and the card is byte for byte a card of one model, got '+c);
    else check(c.indexOf('<blockquote>WORDS-sn one loose line.</blockquote><figcaption>— '+wrote.sn+' (Anthropic), seat-2 ')>0&&c.indexOf('<p><strong>'+HEAD.sn+'</strong></p><p>S/N RATIO: 80%')>0&&c.indexOf('<p><strong>'+HEAD.redflag+' · '+wrote.redflag+' (Anthropic), seat-2</strong></p><p>NO RED FLAGS')>0,name+'board: the line under the quoted S/N read names '+wrote.sn+' and the red-flag read\'s heading names '+wrote.redflag+', got '+c.slice(0,1000));
  }
  var ALL=['N','L','G','W','C','S'], takesOver=function(p){ return p==='N'||p==='L'||p==='S'; };
  ALL.forEach(function(a){ ALL.forEach(function(b){ if(!takesOver(a)&&!takesOver(b))return; [true,false].forEach(function(m){ if(m||(a!=='S'&&b!=='S'))one('final',[a,b],m,true); }); }); });
  [['N','W'],['W','N'],['L','G'],['G','L'],['N','N'],['L','L'],['L','N'],['C','L'],['S','N'],['W','S']].forEach(function(p){ one('final',p,true,false); });
  // An answer and its second pass: the answer stands before the second pass's packet is built.
  ['W','C'].forEach(function(a){ ['N','L'].forEach(function(b){ [true,false].forEach(function(m){ one('pass',[a,b],m,true); }); }); });

  var R='01-final';
  // The ground: no fallback, both final reads on one model. The card reads as it did, byte for byte.
  var g0=fresh(); ['sn','redflag'].forEach(function(r){ build(g0,R,'seat-2',r); started(g0,R,r,'beta'); put(g0,R,r); chk(g0,R,r); });
  check(card(g0)===oneModelCard('beta'),'two final reads on one model, no fallback: the card is byte for byte the card as it was, got '+card(g0));
  // A read whose check sent its reader back is not finished: with the other read checked, it is the read taken over.
  var h1=fresh(); ['sn','redflag'].forEach(function(r){ build(h1,R,'seat-2',r); started(h1,R,r,'beta'); }); put(h1,R,'redflag'); chk(h1,R,'redflag'); put(h1,R,'sn',undefined,'No first line here.\n'); var sentBack=chk(h1,R,'sn');
  var fh=fall(h1,R); check(/is being asked again/.test(sentBack)&&fh.status===0&&fallbacks(h1).pop().read==='sn','a read whose check sent it back, its reader then lost: not finished, so it is the read taken over; got '+sentBack+' / exit '+fh.status+' '+fh.stderr);
  // A read checked, its packet built again, its new reader lost: the check was of the build before, so the read is not finished.
  var i1=fresh(); ['sn','redflag'].forEach(function(r){ build(i1,R,'seat-2',r); started(i1,R,r,'beta'); put(i1,R,r); chk(i1,R,r); }); build(i1,R,'seat-2','sn'); started(i1,R,'sn','beta');
  var fi=fall(i1,R); check(fi.status===0&&fallbacks(i1).pop().read==='sn','a read checked, its packet built again, its new reader lost: not finished, so it is the read taken over; got exit '+fi.status+' '+fi.stderr+JSON.stringify(fallbacks(i1).pop()));
  // The same, and the first answer, still in the file, is checked again after the rebuild: that check passes and is held to
  // the build before, so it finishes nothing. With the other reader not started, two reads are not finished and one started: asked.
  var m1=fresh(); build(m1,R,'seat-1','sn'); started(m1,R,'sn','alpha','seat-1'); ['sn','redflag'].forEach(function(r){ build(m1,R,'seat-2',r); }); started(m1,R,'sn','beta'); put(m1,R,'sn'); chk(m1,R,'sn');
  build(m1,R,'seat-2','sn'); started(m1,R,'sn','beta'); var again=chk(m1,R,'sn'), fm=refusal(m1,[],R);
  check(/: OK S\/N 80%/.test(again)&&fm.clean&&fm.stderr.indexOf(ask(R,['sn','redflag']))>=0,'a passed check of the answer to the build before, logged after the rebuild, finishes nothing: the script asks; got '+again+' / exit '+fm.status+' '+fm.stderr);
  check(fall(m1,R,['--read','both']).status===0&&!('read' in fallbacks(m1).pop()),'and --read both records the line with no read');
  ['sn','redflag'].forEach(function(r){ build(m1,R,'seat-2',r); started(m1,R,r,'gamma'); put(m1,R,r,undefined,TEXT[r].replace('WORDS','GAMMA')); chk(m1,R,r); });
  ['sn','redflag'].forEach(function(r){ check(at(m1,R,r)==='gamma'&&note(m1,R,r)===null,'after --read both there, the '+r+' read is gamma\'s with nothing said to be unknown, got '+at(m1,R,r)+' | '+note(m1,R,r)); });
  // A packet built again takes no start away: the S/N reader starts on beta and is lost, its packet is built again and its
  // reader starts again on beta, which the hook logs no second line for, and runs. The red-flag start is then refused. Asked;
  // --read redflag is taken, and beta's running reader keeps its name.
  var n1=fresh(); ['sn','redflag'].forEach(function(r){ build(n1,R,'seat-2',r); }); started(n1,R,'sn','beta'); build(n1,R,'seat-2','sn'); started(n1,R,'sn','beta');
  var fn=refusal(n1,[],R), startsN=logOf(n1).filter(function(e){ return e.event==='seat.model'&&e.seat==='seat-2'; }).length;
  check(startsN===1&&fn.clean&&fn.stderr.indexOf(ask(R,['sn','redflag']))>=0,'a start, the packet built again, a second start on the same model (one line in the log): the script asks; got '+startsN+' line(s), exit '+fn.status+' '+fn.stderr);
  check(fall(n1,R,['--read','redflag']).status===0&&fallbacks(n1).pop().read==='redflag','and --read redflag is taken there');
  build(n1,R,'seat-2','redflag'); started(n1,R,'redflag','gamma'); put(n1,R,'redflag'); put(n1,R,'sn'); chk(n1,R,'sn'); chk(n1,R,'redflag');
  check(at(n1,R,'sn')==='beta'&&at(n1,R,'redflag')==='gamma'&&note(n1,R,'sn')===null&&note(n1,R,'redflag')===null,'and the running reader keeps its name: S/N beta, red flags gamma, got '+[at(n1,R,'sn'),at(n1,R,'redflag'),note(n1,R,'sn'),note(n1,R,'redflag')].join(' | '));
  // A line written before reads were named holds none: it is read as it was, and speaks for every read not yet checked.
  var k1=fresh(); ['sn','redflag'].forEach(function(r){ build(k1,R,'seat-2',r); }); started(k1,R,'sn','beta'); put(k1,R,'sn'); fall(k1,R,['--read','redflag']); started(k1,R,'redflag','gamma'); put(k1,R,'redflag'); chk(k1,R,'sn'); chk(k1,R,'redflag');
  check(at(k1,R,'sn')==='beta','the ground for the old line: with the read named, the S/N read is beta\'s');
  var lp=path.join(k1,'log.jsonl'); fs.writeFileSync(lp,read(lp).split('\n').map(function(l){ if(!l)return l; var e=JSON.parse(l); if(e.event==='seat.fallback')delete e.read; return JSON.stringify(e); }).join('\n'));
  check(at(k1,R,'sn')==='gamma'&&/is not known/.test(note(k1,R,'sn')||''),'a fallback line with no read, as an earlier version wrote it, speaks for every read of the seat in its round, got '+at(k1,R,'sn'));
  // A seat with one packet in the round takes no read: one final read run alone.
  var o1=fresh(); build(o1,R,'seat-2','sn'); started(o1,R,'sn','beta'); var fo=fall(o1,R);
  check(fo.status===0&&!('read' in fallbacks(o1).pop())&&/ Build seat-2's packet again, then start it with gamma /.test(fo.stdout),'one packet of the seat in the round: no read is asked or named, and the printed line is as it was; got exit '+fo.status+' '+fo.stderr+fo.stdout);
  var hits=typeof lib.fallbackHits==='function'?lib.fallbackHits:function(){ return null; }; // a lib without it fails here by name
  check(hits({event:'seat.fallback',seat:'seat-2',round:null,to:'x'},'seat-2','03-final','sn')===true&&hits({event:'seat.fallback',seat:'seat-2',round:R,read:'sn'},'seat-2','03-final','sn')===false&&hits({event:'seat.fallback',seat:'seat-2',round:R,read:'sn'},'seat-1',R,'sn')===false&&hits({event:'seat.fallback',seat:'seat-2',round:R,read:'redflag'},'seat-2',R,'sn')===false&&hits({event:'seat.fallback',seat:'seat-2',round:R,read:'other'},'seat-2',R,'sn')===true,'lib.fallbackHits: a line with no round speaks for every round, a line of another round, seat or read for none, and a read it does not know is no read');
  // --read is held to the round: refused with nothing written.
  var g2=fresh(); ['sn','redflag'].forEach(function(r){ build(g2,R,'seat-2',r); });
  [[['--seat','seat-2','--to','gamma','--reason','x','--read','sn'],/--read names one read of a round; pass --round with it/],
   [['--seat','seat-2','--to','gamma','--reason','x','--round',R,'--read','crew'],/--read is sn, redflag or both in round 01-final/],
   [['--seat','seat-2','--to','gamma','--reason','x','--round',R,'--read'],/--read is sn, redflag or both in round 01-final/]].forEach(function(c){
    var n2=logOf(g2).length, s2=read(path.join(g2,'seats.json')), r=fb(g2,c[0]); check(r.status===2&&c[1].test(r.stderr)&&logOf(g2).length===n2&&read(path.join(g2,'seats.json'))===s2,'--read '+c[0].slice(6).join(' ')+': refused with exit 2 and nothing written, got exit '+r.status+' '+r.stderr);
  });
})();

// THE SESSION'S MODEL NOW, IN A FALLBACK (the outside rating of bf4590b: after the person changed the session's model, a
// fallback to the model the run started on was taken as a fallback to the session, so the seat started on the new model
// with the old one's name on the fallback). Generated cases: where the session stands (never changed, changed once,
// changed and changed back, changed while both readers are named at their start so no seat follows it) and what --to
// names (the model the run started on, the model the session is on now, the word session, a third model). In each, the
// session's own model is the newest the log holds: --to that names it, or the word, starts the seat with no model
// passed; any other name is a named model, started by that name. Held through the next start and the result: the
// line printed, the log line, the record, the start hook, the packet built again and the Models line.
(function(){
  var g=0, fq=path.join(proj,'fq-session.txt'); fs.writeFileSync(fq,'Is the ask clear?\n');
  function build(run,round,now){ ['seat-1','seat-2'].forEach(function(s){ var r=node('packet.js',['--run',run,'--round',round,'--seat',s,'--session-model',now].concat(round==='01-sparring'?['--rate']:['--fq',fq])); check(r.status===0,'packet.js '+round+' '+s+' on '+now+': exit '+r.status+' '+r.stderr.slice(0,200)); }); }
  function startOf(run,round,model){
    var pk=path.join(run,'rounds',round,'seat-2.packet.md'), ti={description:'a seat reads',prompt:'Packet: '+pk+'\nAnswer file: '+pk.replace('.packet.','.answer.')+'\nRead the packet, write your answer to the answer file, reply with one line.',subagent_type:'cw:seat'};
    if(model!==undefined)ti.model=model;
    var r=cp.spawnSync(process.execPath,[hook],{input:JSON.stringify({session_id:'s',transcript_path:path.join(proj,'s.jsonl'),cwd:proj,hook_event_name:'PreToolUse',tool_name:'Agent',tool_input:ti}),encoding:'utf8',cwd:proj,env:Object.assign({},process.env,{CLAUDE_PLUGIN_DATA:hookData})});
    return r.status===0&&r.stdout.trim()==='';
  }
  // Each: the models the session ran on, round by round, and the crew's picks.
  var SESSIONS={'never changed':{on:['alpha']},'changed once':{on:['alpha','delta']},'changed and changed back':{on:['alpha','delta','alpha']},'changed, both readers named at their start':{on:['alpha','delta'],named:true}};
  Object.keys(SESSIONS).forEach(function(where){
    ['alpha','delta','session','gamma','ALPHA'].forEach(function(to){
      var S=SESSIONS[where], now=S.on[S.on.length-1], name='['+where+', the session on '+now+'; --to '+to+'] ';
      var run=newRun('sess'+(++g),['--session-model','alpha','--model-2','beta'].concat(S.named?['--model','epsilon']:[])), round=null;
      S.on.forEach(function(m,i){ round=i?'0'+(i+1)+'-battle':'01-sparring'; build(run,round,m); });
      check(lib.sessionModelOf(logOf(run))===now,name+'the log holds the session\'s newest model, got '+lib.sessionModelOf(logOf(run)));
      var toSession=to==='session'||to.toLowerCase()===now, model=toSession?now:to, n0=fallbacks(run).length;
      var f=fb(run,['--seat','seat-2','--to',to,'--round',round,'--reason','beta is not offered']), e=fallbacks(run)[n0]||{};
      check(f.status===0&&e.to===model&&e.start===(toSession?'session':'named')&&e.from==='beta',name+'the log line: to '+model+', start '+(toSession?'session':'named')+'; got exit '+f.status+' '+f.stderr+JSON.stringify(e));
      check(f.stdout.indexOf(' fell back from beta to '+model+' at ')>0&&f.stdout.indexOf(', then start it '+(toSession?'with no model choice':'with '+model+' as the agent tool\'s model choice')+'.')>0,name+'the printed line says the model and how to start, got '+f.stdout);
      var rec=seatsOf(run)[1]; check(rec.model===model&&rec.start===(toSession?'session':'named'),name+'the record: '+model+', '+(toSession?'session':'named')+'; got '+JSON.stringify([rec.model,rec.start]));
      check(startOf(run,round,toSession?undefined:'a-choice-string')&&!startOf(run,round,toSession?'a-choice-string':undefined),name+'the start hook allows the start '+(toSession?'with no model and denies one with a model':'with a model and denies one with none'));
      var p=node('packet.js',['--run',run,'--round',round,'--seat','seat-2','--fq',fq,'--session-model',now]), text=read(path.join(run,'rounds',round,'seat-2.packet.md'));
      check(p.status===0&&text.indexOf('You are '+model+' (Anthropic), seat-2.')>=0,name+'the packet built again names '+model+', got '+(/^You are [^.]*\./m.exec(text)||[''])[0]);
      var ml=lib.modelsLine(seatsOf(run),logOf(run),run)||'', off=!toSession?'seat-2 on '+model:null;
      check(ml.indexOf(' fell back from beta to '+model+' at ')>0&&(off?ml.indexOf('Not on this session\'s model ('+now+'): ')===0&&ml.indexOf(off)>0:ml.indexOf('seat-2 on ')<0),name+'the Models line names the session\'s model now and '+(off||'seat-2 on no other model')+', got '+ml);
    });
  });
  // The host says the model it runs on now at the fallback too (--session-model): the log learns it only when a packet is
  // built, and the person can change it after the round's packets are. Generated: what the log holds (the model the run
  // started on, or a change), what the host says at the fallback (nothing, the other model, unknown) and what --to names.
  // What the host says stands over the log; with unknown no name is the session's, and only the word session is.
  [{log:'alpha',says:[undefined,'delta','unknown']},{log:'delta',says:[undefined,'alpha','unknown']}].forEach(function(L){
    L.says.forEach(function(say){ ['alpha','delta','session','gamma'].forEach(function(to){
      var name='[the log holds '+L.log+', the host says '+(say===undefined?'nothing':say)+' at the fallback; --to '+to+'] ';
      var run=newRun('said'+(++g),['--session-model','alpha','--model-2','beta']); build(run,'01-sparring','alpha'); var round='01-sparring'; if(L.log!=='alpha'){ round='02-battle'; build(run,round,L.log); }
      var session=say===undefined?L.log:say==='unknown'?null:say, toSession=to==='session'||to===session, model=toSession?session:to;
      var f=fb(run,['--seat','seat-2','--to',to,'--round',round,'--reason','beta is not offered'].concat(say===undefined?[]:['--session-model',say])), e=fallbacks(run).pop()||{}, rec=seatsOf(run)[1];
      check(f.status===0&&e.to===model&&e.start===(toSession?'session':'named'),name+'the log line: to '+model+', start '+(toSession?'session':'named')+'; got exit '+f.status+' '+f.stderr+JSON.stringify(e));
      check(f.stdout.indexOf(', then start it '+(toSession?'with no model choice':'with '+model+' as the agent tool\'s model choice')+'.')>0,name+'the printed line says how to start, got '+f.stdout);
      check(rec.start===(toSession?'session':'named')&&rec.model===(model||lib.MODEL_UNREPORTED),name+'the record: '+(model||'no model reported')+', '+(toSession?'session':'named')+'; got '+JSON.stringify([rec.model,rec.start]));
    }); });
  });
})();

fs.rmSync(proj,{recursive:true,force:true}); fs.rmSync(hookData,{recursive:true,force:true});
if(failures.length){ failures.forEach(function(f){console.log('FAIL '+f);}); console.log('fallback_check: '+failures.length+' failure(s), '+checks+' checks'); process.exit(1); }
console.log('fallback_check: all passed ('+checks+' checks)');
