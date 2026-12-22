// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// seat-scope.js: the seat's reach. It also runs after a start of an agent, to place the reader (THE START'S RESULT, at
// placeStarted). A PreToolUse hook on four tools, the two a seat holds (Read
// and Write, the tools agents/seat.md declares; the host gives a seat no other) and the two names
// of the tool that starts an agent (hooks.json's matcher, issue 255). A fresh
// reader (the `seat` agent, agent_type `cw:seat`, its one name: THE READER'S NAME, below) has
// Read and Write and no other tool by its agent file's `tools:` line, which the host applies. Of
// the calls this hook is asked about, it holds a reader to two files, its own packet and its own
// answer file for reading and that answer file alone for writing, each judged on the resolved
// path, and refuses a reader the tool that starts an agent; any other file and any path the hook
// cannot place is denied. Every other caller, the host and any other agent, is left alone but for
// one call, the one that starts a seat (below): the hook prints nothing and exits 0 (THE FILTER,
// IN NODE, below).
//
// THE READER'S NAME (issue 261). The plugin's reader is `cw:seat`: the host names a plugin's
// agent by the plugin's name, a colon and the agent's (its documentation's rule, and measured:
// agent_type `cw:seat` on the reader's own calls, subagent_type `cw:seat` at its start, and a
// start by the bare name `seat` answered "Agent type 'seat' not found" where the person has no
// agent of that name). An agent named `seat` is therefore the person's own, and this hook does
// not judge it: until this rule the bare name was taken for the reader.
//
// THE FILTER, IN NODE (the outside rating of 23bf809). The command in hooks.json is
// `node "${CLAUDE_PLUGIN_ROOT}/hooks/seat-scope.js"` and nothing else: no shell filter before it,
// no variable and no program inline, so the portal reads one command. This file reads the input
// and judges only the two kinds of call named above; every other call it lets through at once,
// silent, exit 0. Every Read, Write and start of an agent therefore starts one Node process:
// measured on one Mac, about 30 ms a call, where the shell filter it replaces cost about 5.
//
// The two files, and why no more: the packet carries the draft, the brief, the reader and the
// other seats' answers of the round before, written into it by packet.js, and names no file by
// path, so a path inside it is the draft's own words and never a grant. Everything else in the
// run folder (the draft and the brief as files, seats.json, the log, another seat's packet, and
// another seat's answer to the round in progress) stays closed to a seat the hook has placed, so
// that no seat reads another's new answer before giving its own is held here from that moment
// and not by the seat's instructions alone; what the hook trusts until then is said below. The
// answer file is open to a read because the Write tool refuses to replace a file its caller has
// not read, and a seat sent back once rewrites its answer.
//
// How the hook places the seat: by a record of its own, never by a transcript. The host starts a
// seat with a task of two lines, `Packet: <path>` and `Answer file: <path>` (the sparring and
// battle skills), and this hook judges that start call (below). When it allows the start it
// writes one small file in the plugin's data folder, the folder the host names in
// CLAUDE_PLUGIN_DATA: <data>/seat-scope/<session_id>/start-<time>-<pid>.json, holding the seat's
// id, the run folder, the packet and the answer file, each as a resolved path, and the time. No
// text of the task, the draft or the brief is in it but what those paths carry: the task's two
// paths, resolved, and in them the run folder's own name, which the commands make from the
// first words of the draft, or of the brief when a run starts from the brief alone (the script,
// handed no name, uses the draft's file name, or the brief's when no draft is given). A seat's
// own calls carry its agent id and
// no task (measured on the Claude Code version in PROVED_ON below, the one constant the reason
// and the tests read; the live proof is tests/seat_scope_live.js), so the seat is bound to its
// record by the result of that start, which carries its id beside the task (THE START'S RESULT, at placeStarted; measured
// on the real host: for a start in the background it comes before the seat's first call), and, where no such result has
// come yet, by its first call that names one of its two files: a seat with no record of its own
// that reads the packet, or reads or writes the answer file, of a start still waiting in its
// session takes that start, which becomes its record, agent-<agent_id>.json, and every later
// call of that seat is judged by it. One rename takes the start, so two seats never take one;
// the seat's record is then created and never replaced, so a seat that has a record never takes
// another. What the first call is trusted on: a seat with no record takes whichever waiting
// start of its session its call names, so until it is placed the hook trusts the seat to name
// its own. Until a seat has been allowed a call it has read no packet: it has read the plugin's
// agent file, the host's task and what the host hands every agent it starts. The task is the
// host's writing: a seat sent back is started with the checker's reason in its task, and a
// reason is the checker's own words and the numbers it measured, with no word of the answer
// that failed (checkAnswer in scripts/lib.js). And one seat with no record has read a packet: a
// seat whose record is gone, removed after its 30 days or left under a session id the host no
// longer uses. It is refused every call but a read of the packet, or a read or write of the
// answer file, of a start then waiting in its session, which it would take as any seat with no
// record does; the skills start a fresh seat for every read and message none. No data folder, no record, a record the hook cannot read, a symlink to another file, a path that does not exist, malformed input: denied,
// with the reason, so a seat the hook cannot place does nothing rather than anything.
//
// When the records end: a session's folder of records is removed by a later start of a seat,
// in any session, and by every session start (hooks/session-start.js runs this file's own
// sweep, sweepAll, at the foot of this file's functions), once 30 days have passed since the
// last start or first call in it, at most 20 folders at one start: 30 days is the least a record
// stays, and it stays on only while no session starts with the plugin on. The hook removes its own record
// files there and the folder when nothing else is in it. A link is never a folder of the hook's:
// one standing where the folder of records or a session's folder should be is not written
// through, read through or entered, and a record that is a link is left where it is.
//
// When the hook itself cannot run: hooks.json carries no onFailure field on this hook's entry, so
// a command that cannot start (no Node on the PATH) or that runs past its timeout is an error the
// host reports and passes: the call goes on, the person's and a seat's alike. That is the cost,
// named: with no Node no command of the plugin runs and nothing of the person's is stopped; on a
// timeout one seat call goes unjudged. A seat needs a packet, and a packet is built by a Node
// script, so with no Node no seat is seated.
//
// A fault inside this file's own code is never left to the host: it is caught
// below and answered here, a refusal for a seat's call and for the start of a seat, silence and
// exit 0 for every other caller.
//
// THE PLAIN LINE (issue 261). A refusal whose cause is the shape of what the host handed the
// hook, and not what a reader asked for, also carries one line for the person (systemMessage):
// input that does not parse, a reader's call with no agent id or no file named, no start of the
// reader on the hook's record, a fault in this file. PROVED_ON names the version the reach was
// last proved on, and a later host may hand the hook something else; until this rule the person
// learned that from a reader's refusal, if the host relayed it. The line is said with each such
// refusal: the hook keeps no note of having said it, because a refused call writes nothing.
//
// How a seat starts: the one judgment on a caller that is not a seat. The call that starts a
// fresh reader is the Agent tool (Task, its earlier name, is judged the same way) with
// subagent_type `cw:seat`, its prompt opening
// with the same two lines, and a model choice only when one is passed (the shape read from a
// real session's hook input on the Claude Code version in START_READ_ON below). The hook resolves the packet to its run folder, takes the seat id from the
// packet's file name, reads that seat's record in the run's seats.json and holds the call to
// the record's `start` (the rule of lib.seatStart in scripts/lib.js, mirrored here so the hook
// requires nothing but fs and path; tests/seat_scope_check.js keeps the two equal): a record
// that says `session` is started with no model choice, so the agent file's model: inherit
// leaves the seat on the session's own model; a record that says `named` is started with one.
// The model passed is not compared to the record's name: the host records the name it reports
// and passes the tool's own choice string, and the two differ by design. A start the hook
// cannot place (no task lines, a packet outside a run's rounds folder, an answer file outside
// the run or not its packet's own, no seats.json, no record for the seat) and the start of an outside seat, which goes
// through the add-on and never the agent tool, are denied with the reason, and so is a start
// whose record the hook cannot keep (no data folder named, or one it cannot write in): a seat
// whose start is not on record could not be placed by it, so it is not started. Any other call of
// those two tools, and every other tool from a caller that is not a seat, is untouched.
//
// Output on deny: one JSON line, hookSpecificOutput.permissionDecision "deny" with the reason
// (and, for a refusal of THE PLAIN LINE's kind, a systemMessage beside it), exit 0 (the documented form). On allow: nothing, exit 0, so the session's own permission
// rules still apply. The hook reads the hook input, its own records and the file system, and
// opens no transcript; it writes its records in the plugin's data folder and, for a packet another reader took, one line in the
// run's log (THE START'S RESULT), calls
// nothing, reads one environment variable, CLAUDE_PLUGIN_DATA, and never prints a path from
// inside the draft.
// Input that does not parse is denied when it names the reader, as the caller or as the agent
// to start, or holds the reader's name between double quotes anywhere, and ignored otherwise.
// A fault in the hook's own code is answered by who the input says is calling, the parsed input
// when the fault falls after it was read and the raw input before: refused for a seat and for
// the start of a seat, silence and exit 0 for every other caller.

var fs=require('fs'), path=require('path');

// The Claude Code version the live proof last ran on (tests/seat_scope_live.js). One copy.
var PROVED_ON='2.1.353';
// The Claude Code version the start call's shape was read on, from a real session's hook input. One copy.
var START_READ_ON='2.1.353';
var START_TOOLS=['Agent','Task'];
// The plugin's reader, by its one name: the plugin's name, a colon, the agent file's name. One copy.
var SEAT_TYPE='cw:seat';
var SEAT_TOOLS=['Read','Write'];
var ISSUES='github.com/LearningProducers/CombatWriting-Plugin/issues';
// The hook's own records: where, how long, and the only names it writes or removes there.
var DATA=process.env.CLAUDE_PLUGIN_DATA||'';
var KEPT_IN='seat-scope';
var KEPT_DAYS=30;
var SWEPT_AT_ONCE=20;
// A call's wait for another call of the same seat that is taking a start at that moment: a look
// every WAIT_MS until WAIT_FOR ms have passed since the first, then one more.
var WAIT_MS=10, WAIT_FOR=500;
var ID=/^[A-Za-z0-9_-]{1,128}$/;
var START_FILE=/^start-[0-9a-z]+-\d+\.json$/;
var RECORD_FILE=/^(?:start|agent|claim)-[A-Za-z0-9_-]+\.json$/;
// THE PLAIN LINE: said to the person when a reader is refused for a cause that is the shape of what the host handed the hook.
var SHAPE_LINE='Combat Writing: Claude Code handed the plugin\'s fence a call it could not place, so a fresh reader was refused. The fence was last proved on Claude Code '+PROVED_ON+', and a later version may hand it something else. Your own work is not stopped, and outside seats through the add-on still answer. Run `claude --version` and report the version at '+ISSUES+'.';
var SEAT_PACKET=/^(seat-\d+)\.(?:[a-z0-9-]+\.)?packet\.md$/;
// THE ANSWER'S OWN PACKET: a packet's one answer file, beside it, its name the packet's with
// `.packet.md` made `.answer.md` (seat-1.packet.md to seat-1.answer.md, seat-1.crew.packet.md to
// seat-1.crew.answer.md, and the same for `sn` and `redflag`). A start that names any other answer
// file is refused before it goes on record, and a record that holds any other is no record, so a
// reader never writes the answer of another seat, another round or another pass.
function answerOf(packet){ return path.join(path.dirname(packet),path.basename(packet).replace(/\.packet\.md$/,'.answer.md')); }

// A refusal. `shape` is true when the cause is the shape of what the host handed the hook and
// not what a reader asked for: the person is then told in one plain line beside the refusal
// (THE PLAIN LINE, the header).
function deny(reason,shape){
  var out={hookSpecificOutput:{hookEventName:'PreToolUse',permissionDecision:'deny',permissionDecisionReason:'Combat Writing seat scope: '+reason}};
  if(shape===true)out.systemMessage=SHAPE_LINE;
  process.stdout.write(JSON.stringify(out)+'\n');
  process.exit(0);
}
function allow(){ process.exit(0); }
function samePath(a,b){ return process.platform==='win32'?a.toLowerCase()===b.toLowerCase():a===b; }
function inside(p,dir){ var rel=path.relative(dir,p); return rel!==''&&!rel.startsWith('..')&&!path.isAbsolute(rel); }

// The resolved path of a file that must exist (a Read): realpath, or null.
function placeExisting(p,cwd){
  try{ return fs.realpathSync(path.resolve(cwd,p)); }catch(e){ return null; }
}
// The resolved path of a file that may not exist yet (a Write): its folder's realpath plus its
// name, so a symlinked folder resolves and a dangling name cannot be used as a door.
function placeTarget(p,cwd){
  var abs=path.resolve(cwd,p);
  try{ if(fs.lstatSync(abs).isSymbolicLink())return null; }catch(e){}
  try{ return path.join(fs.realpathSync(path.dirname(abs)),path.basename(abs)); }catch(e){ return null; }
}

// The folder of this session's records, or why there is none.
function recordsOf(input){
  if(!DATA||!path.isAbsolute(DATA))return {why:'the host named no data folder for the plugin'};
  var sid=input.session_id;
  if(typeof sid!=='string'||!ID.test(sid))return {why:'no session id the hook will use in a path'};
  return {dir:path.join(DATA,KEPT_IN,sid)};
}
// A folder of the hook's own, there as a plain folder: a link standing in its place is not it.
function plainDir(dir){ try{ return fs.lstatSync(dir).isDirectory(); }catch(e){ return false; } }
function pause(ms){ try{ Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,ms); }catch(e){ var until=Date.now()+ms; while(Date.now()<until){} } }
// One record, read back: a plain file of the hook's own shape, a seat's packet inside the rounds
// folder of a run (a folder that holds a seats.json, a plain file) and an answer file inside
// that run, or null. A link, a file of another shape and a record that names anything else is
// no record.
function readRecord(file){
  try{
    var st=fs.lstatSync(file);
    if(!st.isFile()||st.size>65536)return null;
    var r=JSON.parse(fs.readFileSync(file,'utf8'));
    if(!r||r.v!==1||typeof r.at!=='number'||typeof r.run!=='string'||typeof r.packet!=='string'||typeof r.answer!=='string')return null;
    if(!path.isAbsolute(r.run)||!path.isAbsolute(r.packet)||!path.isAbsolute(r.answer))return null;
    if(!SEAT_PACKET.test(path.basename(r.packet))||!samePath(path.dirname(path.dirname(r.packet)),path.join(r.run,'rounds'))||!samePath(r.answer,answerOf(r.packet)))return null;
    if(!fs.lstatSync(path.join(r.run,'seats.json')).isFile())return null;
    return {v:1,at:r.at,seat:typeof r.seat==='string'?r.seat:'',run:r.run,packet:r.packet,answer:r.answer};
  }catch(e){ return null; }
}
// Folders of records no seat has started in or first called from for KEPT_DAYS: the hook's own
// record files are removed and the folder when it is then empty. Never this session's, never
// through a link, a few at a time, and a failure here never stops a start.
function sweep(base,mine){
  try{
    var cut=Date.now()-KEPT_DAYS*86400000, done=0;
    fs.readdirSync(base).some(function(name){
      if(name===mine||!ID.test(name))return false;
      var dir=path.join(base,name);
      try{
        var st=fs.lstatSync(dir);
        if(!st.isDirectory()||st.mtimeMs>cut)return false;
        fs.readdirSync(dir).forEach(function(f){
          var file=path.join(dir,f);
          if(RECORD_FILE.test(f)&&fs.lstatSync(file).isFile())fs.unlinkSync(file);
        });
        fs.rmdirSync(dir);
      }catch(e){}
      return ++done>=SWEPT_AT_ONCE;
    });
  }catch(e){}
}
// The start the hook allowed, put on record. True, or why it could not be kept.
function keep(input,rec){
  var where=recordsOf(input);
  if(!where.dir)return where.why;
  try{
    var base=path.dirname(where.dir), link='where its folder of records should be, a link or a file stands, and the hook writes through neither, in the plugin\'s data folder';
    fs.mkdirSync(base,{recursive:true,mode:0o700});
    if(!plainDir(base))return link;
    try{ fs.mkdirSync(where.dir,{mode:0o700}); }catch(e){ if(!e||e.code!=='EEXIST')throw e; }
    if(!plainDir(where.dir))return link;
    fs.writeFileSync(path.join(where.dir,'start-'+rec.at.toString(36)+'-'+process.pid+'.json'),JSON.stringify(rec)+'\n',{flag:'wx',mode:0o600});
  }catch(e){ return (e&&e.code?String(e.code):'an error')+' writing in the plugin\'s data folder'; }
  sweep(path.dirname(where.dir),path.basename(where.dir));
  return true;
}
// A seat with no record of its own, on a call that names a file: the newest start still waiting
// in its session whose packet (a Read) or answer file (a Read or a Write) is that file becomes
// the seat's record. Three steps, each one that can fail safely: the start is renamed to a name
// only this call uses, so no other seat can take it (a start already gone was taken by another
// call, and the next is tried; a rename refused for any other cause is a fault, answered as one);
// the seat's record is created, never
// replaced, so a seat that a call of its own placed a moment ago keeps that one and the start is
// given back; the spare name is removed. A hook stopped between the rename and the record leaves
// the seat with no record, judged from then on as any seat with no record is; one stopped after
// the record is written leaves the record, and beside it the spare name, which the sweep removes
// with the session's folder. A call that took nothing may have landed with another call
// of the same seat that is taking a start at that moment (a seat reading its packet and its
// answer file in one turn): the spare name carries the seat's id and stands until the seat's
// record is written, so the call waits for that record, looking every 10 ms until half a second
// has passed, then once more, and is judged by it. It waits on no other seat's spare name. A
// record that cannot be written for any cause but that it is already there is a fault: the
// start is given back and the hook answers as it answers any fault of its own. Returns the
// record, or {waiting: how many starts wait}.
function take(dir,aid,tool,placed){
  var names; try{ names=fs.readdirSync(dir); }catch(e){ return {waiting:0}; }
  var waiting=[];
  names.forEach(function(n){ if(START_FILE.test(n)){ var r=readRecord(path.join(dir,n)); if(r)waiting.push({name:n,rec:r}); } });
  var mine=path.join(dir,'agent-'+aid+'.json');
  var fits=!placed?[]:waiting.filter(function(w){ return (tool==='Read'&&samePath(placed,w.rec.packet))||samePath(placed,w.rec.answer); });
  fits.sort(function(a,b){ return b.rec.at-a.rec.at||(a.name<b.name?1:-1); });
  for(var i=0;i<fits.length;i++){
    var from=path.join(dir,fits[i].name), spare=path.join(dir,'claim-'+aid+'-'+fits[i].name.slice(6));
    try{ fs.renameSync(from,spare); }catch(e){ if(e&&e.code==='ENOENT')continue; throw e; }
    try{ fs.writeFileSync(mine,JSON.stringify(fits[i].rec)+'\n',{flag:'wx',mode:0o600}); }
    catch(e){
      var there=!!e&&e.code==='EEXIST';
      if(!there){ try{ fs.unlinkSync(mine); }catch(e2){} }
      try{ fs.renameSync(spare,from); }catch(e2){}
      if(!there)throw e;
      break;
    }
    try{ fs.unlinkSync(spare); }catch(e){}
    return fits[i].rec;
  }
  var own='claim-'+aid+'-', until=Date.now()+WAIT_FOR;
  for(;;){
    var now=readRecord(mine);
    if(now)return now;
    var taking=false;
    try{ taking=fs.readdirSync(dir).some(function(n){ return n.indexOf(own)===0&&START_FILE.test('start-'+n.slice(own.length)); }); }catch(e){}
    if(!taking||Date.now()>=until)break;
    pause(WAIT_MS);
  }
  return readRecord(mine)||{waiting:waiting.length};
}
// The words after a task line's key: the first line that opens with the key and holds anything after it, the spaces and
// tabs around them dropped (a line of spaces alone gives one space, which places nothing). Read a character at a time and by
// no pattern: a pattern that drops the spaces at a line's end took seconds on one long run of them, past the host's limit.
function taskLine(task,key){
  var lines=task.split(/[\n\r\u2028\u2029]/);
  for(var i=0;i<lines.length;i++){
    var l=lines[i], from=key.length, to=l.length;
    if(l.lastIndexOf(key,0)!==0||to===from)continue;
    while(from<to-1&&(l[from]===' '||l[from]==='\t'))from++;
    while(to>from+1&&(l[to-1]===' '||l[to-1]==='\t'))to--;
    return l.slice(from,to);
  }
  return null;
}
// THE START'S RESULT (PostToolUse on the tool that starts an agent): the task the host started a reader with, and that
// reader's id, in one input. The reader is placed on that start's record here, before a call of its own when the host
// answers a start at once, as it does for one in the background. A reader that holds another packet's record by then asked
// for that packet before this result came (a start in the foreground answers when the reader has ended): one line goes to
// the run's log on the read whose packet it took, seat.crossed {seat, round, read, by: "hook"}, and the results say which
// model wrote that answer is not known (lib.measuredFor). It says nothing to the host and stops nothing.
function placeStarted(input){
  var ti=input.tool_input, aid=input.tool_response&&input.tool_response.agentId, where=recordsOf(input);
  if(typeof ti.prompt!=='string'||typeof aid!=='string'||!ID.test(aid))return;
  if(!where.dir||!plainDir(path.dirname(where.dir))||!plainDir(where.dir))return;
  var paths=pathsOf(ti.prompt), packet=paths?placeExisting(paths.packet,typeof input.cwd==='string'&&input.cwd?input.cwd:process.cwd()):null;
  if(!packet)return;
  var held=readRecord(path.join(where.dir,'agent-'+aid+'.json'))||take(where.dir,aid,'Read',packet);
  if(!held.packet||samePath(held.packet,packet))return;
  var log=path.join(held.run,'log.jsonl'), st=fs.lstatSync(log), name=path.basename(held.packet);
  if(!st.isFile()||st.nlink!==1)return; // the log of the run and no other file: a link is a file from anywhere
  fs.appendFileSync(log,JSON.stringify({ts:new Date().toISOString(),event:'seat.crossed',seat:SEAT_PACKET.exec(name)[1],round:path.basename(path.dirname(held.packet)),read:(/^seat-\d+\.([a-z0-9-]+)\.packet\.md$/.exec(name)||[])[1]||'answer',by:'hook'})+'\n');
}
function pathsOf(task){
  var packet=taskLine(task,'Packet:'), answer=taskLine(task,'Answer file:');
  return packet&&answer?{packet:packet,answer:answer}:null;
}

// How the record says a seat starts: the rule of lib.seatStart (scripts/lib.js), kept equal by the test.
function startOf(seat){
  if(seat.provider)return 'outside';
  if(seat.start==='session'||seat.start==='named')return seat.start;
  return /model named at start/.test(seat.source||'')?'named':'session';
}
// The call that starts a seat, from a caller that is not one: held to the seat record's start.
function judgeStart(input){
  var ti=input.tool_input;
  var cwd=typeof input.cwd==='string'&&input.cwd?input.cwd:process.cwd();
  var paths=pathsOf(typeof ti.prompt==='string'?ti.prompt:'');
  if(!paths)return deny('the call that starts a seat names no packet or answer file (its task opens with the two lines `Packet: <path>` and `Answer file: <path>`, the start call as Claude Code '+START_READ_ON+' writes it); the seat is not started');
  var packet=placeExisting(paths.packet,cwd);
  if(!packet)return deny('the packet named in the seat\'s task cannot be placed; the seat is not started');
  var runDir=path.dirname(path.dirname(packet)), m=SEAT_PACKET.exec(path.basename(packet));
  if(path.basename(runDir)!=='rounds'||!m)return deny('the packet named in the seat\'s task is not a seat\'s packet inside a run\'s rounds folder; the seat is not started');
  runDir=path.dirname(runDir);
  var answer=placeTarget(paths.answer,cwd);
  if(!answer||!inside(answer,runDir))return deny('the answer file named in the seat\'s task is not inside the run folder; the seat is not started');
  if(!samePath(answer,answerOf(packet)))return deny('the seat\'s task names an answer file that is not its packet\'s own, '+path.basename(answerOf(packet))+' beside the packet; the seat is not started');
  var seats=null;
  try{ seats=JSON.parse(fs.readFileSync(path.join(runDir,'seats.json'),'utf8')).seats; }catch(e){}
  if(!Array.isArray(seats))return deny('the run folder holds no seats.json the hook can read, so the seat\'s record cannot be placed; the seat is not started');
  var id=m[1], seat=seats.filter(function(s){ return s&&s.id===id; })[0];
  if(!seat)return deny(id+' has no record in the run\'s seats.json; the seat is not started');
  var start=startOf(seat);
  if(start==='outside')return deny(id+' is an outside seat (its record carries a provider) and is never started through the agent tool; call the add-on\'s crew_answer with the run, the round and the seat');
  var passed=typeof ti.model==='string'&&ti.model.trim()!=='';
  if(start==='session'&&passed)return deny(id+'\'s record says it runs on the session\'s own model; start '+id+' again with no model choice');
  if(start==='named'&&!passed)return deny(id+'\'s record names '+(typeof seat.model==='string'&&seat.model?seat.model:'a model')+'; start '+id+' again and pass that model as the agent tool\'s model choice');
  var kept=keep(input,{v:1,at:Date.now(),seat:id,run:runDir,packet:packet,answer:answer});
  if(kept!==true)return deny('the hook cannot keep the record of this start ('+kept+'), and a seat whose start is not on record cannot be placed by it; the seat is not started. No fresh reader can start in this session; outside seats through the add-on are not affected');
  return allow();
}

// The sweep, for the session start (hooks/session-start.js requires this file for it and nothing
// else of it runs there): every session's folder past its days, none of them this caller's.
if(require.main!==module){
  module.exports={sweepAll:function(dataDir){ if(typeof dataDir==='string'&&path.isAbsolute(dataDir)&&plainDir(path.join(dataDir,KEPT_IN)))sweep(path.join(dataDir,KEPT_IN),null); },KEPT_IN:KEPT_IN,KEPT_DAYS:KEPT_DAYS,SWEPT_AT_ONCE:SWEPT_AT_ONCE,
    // For hooks/seat-stop.js: a seat's record, found and read by the one rule this file keeps.
    SEAT_TYPE:SEAT_TYPE,ID:ID,recordsOf:recordsOf,readRecord:readRecord,plainDir:plainDir};
  return;
}
// A fault in this file's own code is answered here and never left to the host, whose onFailure
// "block" would stop the call whoever made it: a refusal for a seat and for the start of one,
// silence for every other caller. `who` is set as soon as the input says who is calling; a
// fault before that is answered from the raw input, read by the first two tests of input that
// does not parse (the reader as the caller, the reader as the agent to start), so a seat is
// refused however early the fault falls.
var who=null, raw='';
// Input that does not parse, read for who is calling: the reader's own call, and the start of a reader.
var NAMES_SEAT=/"agent_type"\s*:\s*"cw:seat"/, NAMES_START=/"subagent_type"\s*:\s*"cw:seat"/;
process.on('uncaughtException',function(e){
  var why='the hook failed ('+(e&&e.code?String(e.code):String(e&&e.message||e).split('\n')[0].slice(0,120))+')';
  var w=who||(NAMES_SEAT.test(raw)?'seat':NAMES_START.test(raw)?'start':null);
  if(w==='seat')return deny(why+'; a seat does nothing the hook cannot judge',true);
  if(w==='start')return deny(why+'; the seat is not started',true);
  process.exit(0);
});

process.stdin.setEncoding('utf8');
process.stdin.on('data',function(c){ raw+=c; });
process.stdin.on('end',function(){
  var input;
  try{ input=JSON.parse(raw); }catch(e){
    // Not readable: a seat's call and the start of a seat are denied all the same; anything else is not ours to judge.
    if(NAMES_SEAT.test(raw))return deny('the hook input could not be read; a seat does nothing the hook cannot judge',true);
    if(NAMES_START.test(raw))return deny('the hook input could not be read; the seat is not started',true);
    // Neither, and the reader's name stands in it between double quotes all the same (a byte the host never writes, standing
    // between a key and the name, hides the name from the two patterns above): what cannot be read and names the reader does not pass.
    if(raw.indexOf('"'+SEAT_TYPE+'"')>=0)return deny('the hook input could not be read and holds the reader\'s name; a call that cannot be read and names the reader does not pass',true);
    return allow();
  }
  if(input&&input.hook_event_name==='PostToolUse'){
    // After a start: silence whatever happens, a fault included. What it could not place is judged at the reader's first call.
    who='after';
    if(START_TOOLS.indexOf(input.tool_name)>=0&&input.tool_input&&input.tool_input.subagent_type===SEAT_TYPE){ try{ placeStarted(input); }catch(e){} }
    return allow();
  }
  if(!input||input.hook_event_name!=='PreToolUse')return allow();
  if(input.agent_type!==SEAT_TYPE){
    // The host or another agent: one judgment, the call that starts a seat; everything else untouched.
    var ti=input.tool_input;
    if(START_TOOLS.indexOf(input.tool_name)>=0&&ti&&typeof ti==='object'&&ti.subagent_type===SEAT_TYPE){ who='start'; return judgeStart(input); }
    return allow();
  }
  // From here on the caller is a seat: anything the hook cannot place is denied.
  who='seat';
  var tool=input.tool_name;
  if(SEAT_TOOLS.indexOf(tool)<0)return deny('a seat uses '+SEAT_TOOLS.join(' and ')+' only; '+tool+' is not open to it');
  var cwd=typeof input.cwd==='string'&&input.cwd?input.cwd:process.cwd();
  var aid=input.agent_id, where=recordsOf(input);
  if(where.dir&&(typeof aid!=='string'||!ID.test(aid)))return deny('the call carries no agent id the hook will use in a path; nothing is read or written',true);
  var target=input.tool_input&&typeof input.tool_input.file_path==='string'?input.tool_input.file_path:null;
  if(where.dir&&!target)return deny('the call names no file; nothing is read or written',true);
  // The file the call names, resolved: a Read's must exist; a Write's may not yet. The resolved
  // path is what is compared, so a link beside the packet that points at another file is that
  // other file. The file asked for is never named in a reason: its path may be the draft's words.
  var placed=!target?null:tool==='Read'?placeExisting(target,cwd):placeTarget(target,cwd);
  var held=!!where.dir&&plainDir(path.dirname(where.dir))&&plainDir(where.dir);
  var rec=held?readRecord(path.join(where.dir,'agent-'+aid+'.json')):null;
  if(!rec&&held)rec=take(where.dir,aid,tool,placed);
  if(!rec||rec.waiting===0)return deny('no start of this seat is on the hook\'s record ('+(where.dir?'it looked in '+where.dir:where.why)+'), so no packet can be placed and nothing is read or written. The hook records a seat when the agent tool starts it, and was last proved on Claude Code '+PROVED_ON+': if the agent tool started this seat, run `claude --version` and open an issue at '+ISSUES+' naming the version. Outside seats through the add-on are not affected',true);
  var packet=rec.packet||null, answer=rec.answer||null;
  if(tool==='Read'){
    // Two files and no other: the packet, and the answer file once it is on disk.
    if(!placed)return deny('the file cannot be placed (it does not exist, or its path cannot be resolved); a seat reads only its own packet and its own answer file');
    if(packet&&(samePath(placed,packet)||samePath(placed,answer)))return allow();
    return deny('a seat reads only its own packet and its own answer file; this file is neither');
  }
  if(!placed)return deny('the file cannot be placed; a seat writes only its own answer file');
  if(!answer||!samePath(placed,answer))return deny('a seat writes only its own answer file'+(answer?', '+answer:''));
  return allow();
});
