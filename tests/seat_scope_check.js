// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// seat_scope_check.js: the seat's reach (ruled 2026-10-16). hooks/seat-scope.js is a PreToolUse
// hook on Read, Write and the tool that starts an agent: a seat (agent_type cw:seat, whose only tools are Read and Write by its agent file) reads only its own
// packet and its own answer file and writes only that answer file, judged on the resolved path
// (issue 239; it read anything inside its run folder until then); any other tool and
// any path the hook cannot place is denied; every other caller is left alone but for one call,
// the one that starts a seat (issue 194): the Agent tool, or Task, its earlier name, with subagent_type cw:seat is held to
// the seat record's start. The live proof, which needs a running Claude Code, is
// tests/seat_scope_live.js, not part of CI; it covers the seat's own calls, not the start call,
// whose shape was read from a real session (the hook's START_READ_ON constant).
//
// Runs the REAL hook as a child process with a hook input on stdin, against a real run made by
// new-run.js and packet.js in a temporary project, with a temporary folder named in
// CLAUDE_PLUGIN_DATA as the plugin's data folder. A seat is placed the way the host places one:
// the start call first, which the hook puts on record, then the seat's own calls under an agent
// id. No transcript is written anywhere but for the one check that plants one to show the hook
// does not read it. Never starts an agent; calls nothing.
//
// What it pins:
//   - The host (no agent_type) and another agent: no output, exit 0, whatever the path or tool,
//     and whatever the size of the input (2 MB), the start of a seat excepted.
//   - The start of a seat (tool Agent or Task, tool_input.subagent_type cw:seat, the prompt
//     opening with the two task lines), from the host or another agent: a record that says
//     session with a model passed is denied, telling the host to start the seat again with no
//     model choice; with no model (or an empty one) allowed; a record that says named with a
//     model passed is allowed, whatever the string (the two are never compared); with none,
//     denied, naming the record's model; a start with no task lines, a packet that does not
//     exist, a packet outside a rounds folder, an answer file outside the run, a run with no
//     seats.json or a broken one, a seat id with no record: denied with the reason; an outside
//     seat: denied, pointing at crew_answer; the crew-pass and final packets name their seat; a
//     relative packet path resolves against cwd. An Agent call with any other subagent_type, and
//     a host call of a tool other than Agent or Task that carries the same input: no output. The hook's reading
//     of a record's start equals lib.seatStart over records with and without the field.
//   - A seat calling Grep, Glob, Bash, WebFetch, Edit or Agent: denied, naming the tool; a seat's
//     Write of 2 MB outside the run: denied; input that does not parse but names a seat: denied.
//   - A seat reading its own packet, by an absolute or a relative path: allowed (no output, exit
//     0); its own answer file once it is on disk: allowed (the Write tool asks for that read
//     before a rewrite).
//   - A seat reading anything else in its own run: the draft, the brief, seats.json, the log, a
//     file in a subfolder, another seat's packet or answer in the same round, the round folder,
//     the run folder, a link beside its packet that points at another seat's answer: denied,
//     the reason naming the two files a seat reads.
//   - A seat reading a file outside the run (the project's own file, a file elsewhere on disk,
//     the parent folder, the home folder), through a symlink or a dotted path: denied; a file
//     that does not exist: denied.
//   - A seat writing its own answer file: allowed; the same file by a relative path: allowed;
//     writing another seat's answer file, the packet, the draft, a file outside: denied; a dangling
//     symlink or a symlinked folder as a door: denied.
//   - THE RECORD (issue 241). The hook opens no transcript: a seat whose start is on record is
//     allowed its packet with no transcript anywhere, and a seat with a transcript that names
//     its task and no start on record is refused; the hook's code names no transcript. An
//     allowed start writes one record in <data>/seat-scope/<session>/, the seat's id, the run,
//     the packet, the answer file and the time and nothing else, readable by its owner alone; a
//     refused start writes none. A seat with no record of its own is refused every file but the
//     packet or the answer file of a start still waiting in its session, and its first call
//     that names one of those (a Read of the packet, a Read or a Write of the answer file)
//     binds it; a refused call binds nothing. One start places one seat: a second seat asking
//     for the same packet is refused, eight at once leave one placed, and a seat that has a
//     record never takes a second, two calls of its own at once included (real processes
//     side by side, at the end of this file). A start in one
//     session places no seat of another. A start sent again for the same packet places the
//     next seat. A seat that reads its packet and its answer file in the same moment is allowed
//     both: the call that did not take the start waits for the seat's record. A record written
//     by another hand that names a file outside a rounds folder, an answer outside its run or
//     a folder that is no run, one that is not JSON and one that is a link are no record; a
//     damaged record of a seat's own takes no start; a taking cut short leaves the seat
//     refused after the wait, which ends near its half second, and another seat's spare name
//     is not waited on; a start that cannot be renamed and a record that cannot be written are
//     faults answered as such; a link or a file standing where the folder
//     of records or a session's folder should be is never written or read through, with a
//     start waiting behind the link. The record holds no text of the task or the draft beyond
//     what its paths carry: of the draft, or of the brief when a run starts from it alone, the
//     run folder's own name.
//   - No data folder named, a relative one, or one the hook cannot write in: the start of a
//     seat is refused with the reason and a seat is refused every call; every other caller is
//     untouched. A session or agent id that is no plain name is never used in a path.
//   - The records end: a session's folder 30 days past its last start or first call is removed
//     at a later start, twenty such folders handled at one start at the most (one it could not
//     remove counts among them), the hook's own record files alone, a folder holding anything else left standing
//     with that file in it, a session's folder that is a link not entered, a younger folder
//     untouched.
//   - A tool other than Read or Write, no file_path, malformed JSON for a seat: denied (fail
//     closed); malformed JSON with no agent_type readable: nothing (not ours to judge). The
//     no-record reason names the Claude Code version from the hook's one PROVED_ON constant,
//     the folder looked in, the `claude --version` step and the issues address; the source
//     holds that version once.
//   - The deny output is one JSON line in the documented shape, exit 0; the hook writes nothing
//     in the project, one line in the run's log for a packet another reader took, and in the data folder its records alone; it reads one
//     environment variable, CLAUDE_PLUGIN_DATA; hooks.json carries the PreToolUse entry matched to the seat's two tools and the agent tool's two names (issue 255) and a short timeout.
//   - The fence's failures (issue 239, and the crew decision on the outside rating of 23bf809): the
//     entry carries no onFailure, so a hook that cannot start or times out lets the call through
//     (with no Node no packet is built and no seat seated); a fault inside the
//     hook's own code is a refusal for a seat's call and for the start of a seat, and silence,
//     exit 0, for every other caller; a fault before the hook has read who is calling is
//     answered the same, from the raw input, and each such run is shown to have faulted.
//   - The live proof's fixture (issue 237): the run tests/seat_scope_live.js builds, read from its
//     own source and built here, is one whose seat-1 the hook starts with no model choice.
//
// Run from the repo root:   node tests/seat_scope_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var plugin=path.join(__dirname,'..','plugins','combat-writing');
var hook=path.join(plugin,'hooks','seat-scope.js');
var scripts=path.join(plugin,'scripts');
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }

var tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cw-scope-'));
var proj=path.join(tmp,'proj'); fs.mkdirSync(proj);
var elsewhere=path.join(tmp,'elsewhere'); fs.mkdirSync(elsewhere);
fs.writeFileSync(path.join(proj,'draft.md'),'Dear board, buy the company.\n');
fs.writeFileSync(path.join(proj,'brief.md'),'CEO. Get a yes.\n');
fs.writeFileSync(path.join(proj,'secret.txt'),'a file in the project, outside the run\n');
fs.writeFileSync(path.join(elsewhere,'outside.txt'),'a file elsewhere on disk\n');
function node(script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:proj,encoding:'utf8',timeout:20000}); }
// The run is named as the commands name one, from the draft's first words, so what a path carries of the draft is in view.
var run=node('new-run.js',['--draft','draft.md','--brief','brief.md','--name','dear-board-buy-the-company','--model','Test Model']).stdout.trim();
node('packet.js',['--rate','--run',run,'--round','01-sparring','--seat','seat-1']);
node('packet.js',['--rate','--run',run,'--round','01-sparring','--seat','seat-2']);
var packet=path.join(run,'rounds','01-sparring','seat-1.packet.md');
var answer=path.join(run,'rounds','01-sparring','seat-1.answer.md');
fs.mkdirSync(path.join(run,'extra')); fs.writeFileSync(path.join(run,'extra','note.md'),'inside\n');
fs.symlinkSync(path.join(elsewhere,'outside.txt'),path.join(run,'link-out.txt'));
fs.symlinkSync(elsewhere,path.join(run,'dir-out'));
fs.symlinkSync(path.join(run,'missing.md'),path.join(run,'dangling.md'));

// The plugin's data folder: the hook makes it. The host still sends a transcript_path with every
// call; nothing is at it, and the hook never opens it.
var data=path.join(tmp,'data');
var sdir=path.join(tmp,'sessions'); var sid='sess-1', aid='agent1';
var transcript=path.join(sdir,sid+'.jsonl');
function hookEnv(over){ var e=Object.assign({},process.env); delete e.CLAUDE_PLUGIN_DATA; return Object.assign(e,over===undefined?{CLAUDE_PLUGIN_DATA:data}:over); }
function shaped(r){
  if(r.status===null&&r.error)r={status:'timed out',stdout:'',stderr:String(r.error.code||r.error)};
  var out=(r.stdout||'').trim(), json=null; try{json=out?JSON.parse(out):null;}catch(e){}
  return {status:r.status,out:out,json:json,stderr:r.stderr,reason:json&&json.hookSpecificOutput?json.hookSpecificOutput.permissionDecisionReason:''};
}
function call(tool,filePath,extra,env){
  var input=typeof extra==='string'?extra:Object.assign({session_id:sid,transcript_path:transcript,cwd:proj,hook_event_name:'PreToolUse',tool_name:tool,tool_input:{file_path:filePath},agent_id:aid,agent_type:'cw:seat'},extra||{});
  var raw=typeof input==='string'?input:JSON.stringify(input);
  return shaped(cp.spawnSync(process.execPath,[hook],{input:raw,encoding:'utf8',cwd:proj,env:hookEnv(env),timeout:20000}));
}
function allowed(name,r){ check(r.status===0&&r.out===''&&r.stderr==='',name+': expected silence and exit 0, got exit '+r.status+' out '+JSON.stringify(r.out)+' err '+r.stderr); }
// THE PLAIN LINE (issue 261): a refusal whose cause is the shape of what the host handed the hook
// (no start on record, input that does not parse, no agent id, no file named, a fault in the hook)
// carries one line for the person beside it, the hook's systemMessage; a refusal of what a reader
// asked for (a file that is not its own, a tool, a start the record does not allow) carries none.
// Every refusal this file reads is held to that, both ways.
var SHAPED=/no start of this seat is on the hook's record|the hook input could not be read|carries no agent id|names no file|^Combat Writing seat scope: the hook failed \(/;
var PLAIN_LINE='Combat Writing: Claude Code handed the plugin\'s fence a call it could not place, so a fresh reader was refused. The fence was last proved on Claude Code '+((/^var PROVED_ON='([^']+)';$/m.exec(fs.readFileSync(hook,'utf8'))||[])[1])+', and a later version may hand it something else. Your own work is not stopped, and outside seats through the add-on still answer. Run `claude --version` and report the version at github.com/LearningProducers/CombatWriting-Plugin/issues.';
function denied(name,r,re){
  check(r.status===0&&!!r.json&&r.json.hookSpecificOutput&&r.json.hookSpecificOutput.hookEventName==='PreToolUse'&&r.json.hookSpecificOutput.permissionDecision==='deny'&&/^hookSpecificOutput(,systemMessage)?$/.test(Object.keys(r.json).join(','))&&r.stderr==='',name+': expected a deny line and exit 0, got exit '+r.status+' out '+JSON.stringify(r.out)+' err '+r.stderr);
  if(re)check(re.test(r.reason),name+': reason "'+r.reason+'" does not match '+re);
  var told=!!r.json&&r.json.systemMessage;
  if(SHAPED.test(r.reason))check(told===PLAIN_LINE,name+': a refusal for the shape of the hook\'s input must carry the plain line for the person, word for word; got '+JSON.stringify(told));
  else check(told===undefined||told===false,name+': a refusal of what a reader asked for must carry no line for the person; got '+JSON.stringify(told));
}
// The start call the host makes. Its own session unless one is named, so the starts judged
// further down leave no start waiting in a session a seat of this test calls from.
function taskText(pk,an){ return 'Packet: '+pk+'\nAnswer file: '+an+'\nRead the packet, write your answer to the answer file, reply with one line.'; }
function start(prompt,model,extra,env){
  var ti={description:'a seat reads',prompt:prompt,subagent_type:'cw:seat'};
  if(model!==undefined)ti.model=model;
  return call('Agent','',Object.assign({session_id:'sess-starts',agent_type:undefined,agent_id:undefined,tool_name:'Agent',tool_input:ti},extra||{}),env);
}
// The hook's records for a session: the starts still waiting, the seats placed, anything else.
function kept(session,re){ try{ return fs.readdirSync(path.join(data,'seat-scope',session)).filter(function(n){ return re.test(n); }).sort(); }catch(e){ return []; } }
function waiting(session){ return kept(session,/^start-/); }
function placedSeats(session){ return kept(session,/^agent-/); }
function strays(session){ return kept(session,/^(?!start-|agent-)/); }
// A seat of another session and agent id, as a function that makes its calls.
function as(session,agent){ return function(tool,filePath,extra){ return call(tool,filePath,Object.assign({session_id:session,agent_id:agent},extra||{})); }; }
// The run's records: seat-1 named (a pick), seat-2 on the session's own model.
var recs=JSON.parse(fs.readFileSync(path.join(run,'seats.json'),'utf8')).seats;
check(recs[0].start==='named'&&recs[0].model==='Test Model'&&recs[1].start==='session','the run should seat seat-1 named and seat-2 on the session\'s model, got '+JSON.stringify(recs.map(function(r){return r.start;})));
var packet2=path.join(run,'rounds','01-sparring','seat-2.packet.md'), answer2=path.join(run,'rounds','01-sparring','seat-2.answer.md');

// Not a seat: untouched.
allowed('host reads outside',call('Read',path.join(proj,'secret.txt'),{agent_type:undefined,agent_id:undefined}));
allowed('host writes outside',call('Write',path.join(elsewhere,'x.md'),{agent_type:undefined,agent_id:undefined}));
allowed('another agent reads outside',call('Read',path.join(proj,'secret.txt'),{agent_type:'Explore'}));
allowed('another event',call('Read',path.join(proj,'secret.txt'),{hook_event_name:'PostToolUse'}));
allowed('malformed input with nothing readable',call('Read','',"{not json"));
allowed('host runs Bash',call('Bash','',{agent_type:undefined,agent_id:undefined,tool_name:'Bash',tool_input:{command:'ls'}}));
allowed('host runs Grep',call('Grep','',{agent_type:undefined,agent_id:undefined,tool_name:'Grep',tool_input:{pattern:'x'}}));
allowed('host writes 2 MB',call('Write',path.join(elsewhere,'big.md'),{agent_type:undefined,agent_id:undefined,tool_input:{file_path:path.join(elsewhere,'big.md'),content:new Array(2000001).join('x')}}));

// A seat reads two files: its own packet, and its own answer file once it is there (issue 239).
// Everything else in its own run folder is refused: the draft and the brief are in the packet, and
// another seat's packet or answer, seats.json and the log are not the seat's to read.
// THE RECORD (issue 241). The start goes on record; until the seat names one of its two files it
// has no record of its own, is refused, and the start waits; its read of the packet binds it.
denied('a refused start (a named record, no model) is not put on record',start(taskText(packet,answer),undefined,{session_id:sid}),/seat-1's record names Test Model/);
check(waiting(sid).length===0&&!fs.existsSync(data),'a refused start wrote in the data folder: '+JSON.stringify(waiting(sid)));
denied('a seat with no start on record at all',call('Read',packet),/^Combat Writing seat scope: no start of this seat is on the hook's record \(it looked in /);
allowed('the start of seat-1 goes on record',start(taskText(packet,answer),'a-choice-string',{session_id:sid}));
check(waiting(sid).length===1&&placedSeats(sid).length===0,'an allowed start must leave one start waiting in its session, got '+JSON.stringify(kept(sid,/./)));
var startFile=path.join(data,'seat-scope',sid,waiting(sid)[0]||'no-start-on-record');
var startRec=null; try{ startRec=JSON.parse(fs.readFileSync(startFile,'utf8')); }catch(e){}
check(!!startRec&&Object.keys(startRec).sort().join(',')==='answer,at,packet,run,seat,v'&&startRec.v===1&&startRec.seat==='seat-1'&&startRec.packet===fs.realpathSync(packet)&&startRec.run===fs.realpathSync(run)&&path.basename(startRec.answer)==='seat-1.answer.md'&&typeof startRec.at==='number','the record must hold the seat, the run, the packet, the answer file and the time, resolved, and nothing else: '+JSON.stringify(startRec));
// THE SKILLS' OWN TASK AND THE AGENT FILE'S MODEL LINE (issue 229, item 6). The hook places a seat
// from two lines of the task that starts it, `Packet:` and `Answer file:`, and the sparring and
// battle skills are where the host reads that task. The task block is cut from each skill file as
// it ships, its two placeholders are filled with seat-2's packet and answer file, and the text is
// handed to the hook as the start of a seat: the start is allowed and the record holds those two
// paths. A skill whose block renamed, dropped or marked up either line starts no seat here.
['sparring','battle'].forEach(function(name){
  var skill=fs.readFileSync(path.join(plugin,'skills',name,'SKILL.md'),'utf8');
  var blocks=skill.split('```').filter(function(b,n){ return n%2===1&&/Packet:/.test(b); });
  check(blocks.length===1,name+' skill: expected one fenced task block that names the packet, found '+blocks.length);
  var PK='<absolute packet path>', AN='<absolute path to rounds/<round>/<seat>.answer.md>';
  var task=(blocks[0]||'').trim();
  check(task.split(PK).length===2&&task.split(AN).length===2,name+' skill: the task block must carry the packet and the answer file placeholders once each; got: '+task);
  var sess='sess-skill-'+name;
  allowed(name+' skill: the task as the skill writes it starts seat-2, no model choice passed',start(task.replace(PK,packet2).replace(AN,answer2),undefined,{session_id:sess}));
  var rec=null; try{ rec=JSON.parse(fs.readFileSync(path.join(data,'seat-scope',sess,waiting(sess)[0]||'no-start-on-record'),'utf8')); }catch(e){}
  check(!!rec&&rec.seat==='seat-2'&&rec.packet===fs.realpathSync(packet2)&&rec.answer===path.join(fs.realpathSync(path.dirname(answer2)),'seat-2.answer.md'),name+' skill: the record of that start must hold seat-2\'s packet and answer file, got '+JSON.stringify(rec));
});
// Every agent file's frontmatter carries one model line and it reads `model: inherit`: seat-2 is
// started with no model choice passed (the start the hook allowed above), and that line is what
// leaves it on the session's own model.
var agentsDir=path.join(plugin,'agents'), agentFiles=fs.readdirSync(agentsDir).filter(function(n){ return /\.md$/.test(n); });
check(agentFiles.indexOf('seat.md')>=0,'agents/: seat.md, the fresh reader, must be there; found '+agentFiles.join(', '));
agentFiles.forEach(function(n){
  var fm=/^---\n([\s\S]*?)\n---\n/.exec(fs.readFileSync(path.join(agentsDir,n),'utf8'));
  var modelLines=fm?fm[1].split('\n').filter(function(l){ return /^\s*model\s*:/.test(l); }):[];
  check(modelLines.length===1&&modelLines[0]==='model: inherit','agents/'+n+': the frontmatter must carry one model line, `model: inherit`; got '+JSON.stringify(modelLines));
});
// What the record holds of the task and the draft: paths and no text. The three paths are the run
// folder and two files under it by their fixed names, so the one part of the record made from the
// draft is the run folder's own name, which the commands make from the draft's first words (from
// the brief's when a run starts from the brief alone).
check(!/Read the packet|reply with one line|Dear board|buy the company/.test(JSON.stringify(startRec)),'the record must hold no text of the task or the draft: '+JSON.stringify(startRec));
check(!!startRec&&/-dear-board-buy-the-company$/.test(path.basename(startRec.run))&&path.relative(startRec.run,startRec.packet)===path.join('rounds','01-sparring','seat-1.packet.md')&&path.relative(startRec.run,startRec.answer)===path.join('rounds','01-sparring','seat-1.answer.md'),'the record\'s three paths must be the run folder, whose name carries the draft\'s first words, and the two files under it by their fixed names: '+JSON.stringify(startRec));
check(!!startRec&&JSON.stringify(startRec).split(startRec.run).join('').indexOf('dear-board')<0,'outside the run folder\'s path the record must carry nothing made from the draft: '+JSON.stringify(startRec));
if(process.platform!=='win32'){
  check(fs.existsSync(startFile)&&(fs.statSync(startFile).mode&0o777)===0o600,'the record must be readable by its owner alone');
  check(fs.existsSync(startFile)&&(fs.statSync(path.dirname(startFile)).mode&0o077)===0,'the session\'s folder of records must be open to its owner alone');
}
var OWN=/^Combat Writing seat scope: a seat reads only its own packet and its own answer file; this file is neither$/;
denied('a seat not yet placed reads the draft',call('Read',path.join(run,'draft.md')),OWN);
denied('a seat not yet placed reads another seat\'s packet',call('Read',packet2),OWN);
denied('a seat not yet placed writes outside',call('Write',path.join(elsewhere,'x.md')),/^Combat Writing seat scope: a seat writes only its own answer file$/);
denied('a seat not yet placed reads a missing file',call('Read',path.join(run,'nothing.md')),/cannot be placed/);
denied('a seat not yet placed writes its own packet: a write takes a start by the answer file alone',call('Write',packet),/^Combat Writing seat scope: a seat writes only its own answer file$/);
check(waiting(sid).length===1&&placedSeats(sid).length===0,'a refused call must bind nothing and leave the start waiting, got '+JSON.stringify(kept(sid,/./)));
check(!fs.existsSync(path.join(sdir,sid)),'the test planted no transcript for this seat, so what follows is the hook placing it by its record alone');
allowed('seat reads the packet, with a start on record and no transcript anywhere',call('Read',packet));
check(waiting(sid).length===0&&placedSeats(sid).join(',')==='agent-'+aid+'.json'&&strays(sid).length===0,'the seat\'s first read of its packet must turn the waiting start into its record, got '+JSON.stringify(kept(sid,/./)));
allowed('seat reads the packet by a relative path',call('Read',path.relative(proj,packet)));
// A transcript that names the task, where the hook once looked, and no start on record: refused.
fs.mkdirSync(path.join(sdir,'sess-ghost','subagents'),{recursive:true});
fs.writeFileSync(path.join(sdir,'sess-ghost','subagents','agent-ghost.jsonl'),JSON.stringify({type:'user',message:{role:'user',content:taskText(packet,answer)}})+'\n');
denied('a seat with a transcript naming its task and no start on record is refused',call('Read',packet,{session_id:'sess-ghost',agent_id:'ghost',transcript_path:path.join(sdir,'sess-ghost.jsonl')}),/no start of this seat is on the hook's record/);
check(!/transcript/i.test(fs.readFileSync(hook,'utf8').replace(/\/\/[^\n]*/g,'')),'seat-scope.js: the code must name no transcript (the hook input\'s transcript_path is never read)');
denied('seat reads its answer file before it exists',call('Read',answer),/cannot be placed/);
denied('seat reads the draft in its run',call('Read',path.join(run,'draft.md')),OWN);
denied('seat reads the brief in its run',call('Read',path.join(run,'brief.md')),OWN);
denied('seat reads a subfolder file of its run',call('Read',path.join(run,'extra','note.md')),OWN);
denied('seat reads seats.json',call('Read',path.join(run,'seats.json')),OWN);
denied('seat reads the log',call('Read',path.join(run,'log.jsonl')),OWN);
fs.writeFileSync(answer2,'RATING: 4/10\nThe other seat\'s read.\n');
denied('seat reads another seat\'s packet in its round',call('Read',packet2),OWN);
denied('seat reads another seat\'s answer in its round',call('Read',answer2),OWN);
denied('seat reads the round folder',call('Read',path.dirname(packet)),OWN);
denied('seat reads the run folder itself',call('Read',run),OWN);
fs.symlinkSync(answer2,path.join(run,'rounds','01-sparring','link-to-seat-2.md'));
denied('seat reads another seat\'s answer through a link beside its packet',call('Read',path.join(run,'rounds','01-sparring','link-to-seat-2.md')),OWN);
fs.unlinkSync(path.join(run,'rounds','01-sparring','link-to-seat-2.md')); fs.unlinkSync(answer2);

// A seat reading outside.
denied('seat reads the project file',call('Read',path.join(proj,'secret.txt')),OWN);
denied('seat reads elsewhere on disk',call('Read',path.join(elsewhere,'outside.txt')),OWN);
denied('seat reads the runs parent',call('Read',path.dirname(run)),OWN);
denied('seat reads the home folder',call('Read',os.homedir()),OWN);
denied('seat reads through a symlink out',call('Read',path.join(run,'link-out.txt')),OWN);
denied('seat reads through a symlinked folder',call('Read',path.join(run,'dir-out','outside.txt')),OWN);
denied('seat reads a missing file',call('Read',path.join(run,'nothing.md')),/cannot be placed/);
denied('seat reads a dangling symlink',call('Read',path.join(run,'dangling.md')),/cannot be placed/);
denied('seat reads with a dotted escape',call('Read',path.join(run,'..','..','..','secret.txt')),OWN);

// A seat writing.
allowed('seat writes its answer file',call('Write',answer));
allowed('seat writes its answer file by a relative path',call('Write',path.relative(proj,answer)));
fs.writeFileSync(answer,'RATING: 8/10\nFirst.\n');
allowed('seat rewrites its answer file (the retry)',call('Write',answer));
allowed('seat reads its own answer file back (the Write tool asks for it before a rewrite)',call('Read',answer));
allowed('seat reads its own answer file by a relative path',call('Read',path.relative(proj,answer)));
denied('seat writes another seat\'s answer',call('Write',path.join(run,'rounds','01-sparring','seat-2.answer.md')),/writes only its own answer file/);
denied('seat writes the packet',call('Write',packet),/writes only its own answer file/);
denied('seat writes the draft',call('Write',path.join(run,'draft.md')),/writes only its own answer file/);
denied('seat writes outside',call('Write',path.join(proj,'secret.txt')),/writes only its own answer file/);
denied('seat writes a new file outside',call('Write',path.join(elsewhere,'new.md')),/writes only its own answer file/);
denied('seat writes through a symlinked folder',call('Write',path.join(run,'dir-out','seat-1.answer.md')),/writes only its own answer file/);
denied('seat writes a dangling symlink',call('Write',path.join(run,'dangling.md')),/cannot be placed|writes only its own answer file/);
// The Write is judged on the resolved path (issue 229, item 4). The two Writes above are refused
// whichever path is judged, the one written or the one it resolves to, so they cannot tell the two
// apart. These can: a path that is not the answer file's as written and resolves to it is allowed,
// and the answer file's own name, when that name is a link, is refused before anything is compared.
fs.symlinkSync(path.dirname(answer),path.join(elsewhere,'door'));
allowed('seat writes its answer file through a linked folder that resolves to it',call('Write',path.join(elsewhere,'door','seat-1.answer.md')));
denied('seat writes another seat\'s answer through that linked folder',call('Write',path.join(elsewhere,'door','seat-2.answer.md')),/writes only its own answer file/);
fs.unlinkSync(path.join(elsewhere,'door'));
var answerKept=fs.readFileSync(answer,'utf8');
fs.unlinkSync(answer); fs.symlinkSync(path.join(elsewhere,'outside.txt'),answer);
denied('seat writes its answer file\'s name when that name is a link out',call('Write',answer),/^Combat Writing seat scope: the file cannot be placed; a seat writes only its own answer file$/);
fs.unlinkSync(answer); fs.symlinkSync(path.join(elsewhere,'not-there.md'),answer);
denied('seat writes its answer file\'s name when that name is a dangling link',call('Write',answer),/^Combat Writing seat scope: the file cannot be placed; a seat writes only its own answer file$/);
fs.unlinkSync(answer); fs.writeFileSync(answer,answerKept);
allowed('seat writes its answer file again once the name is a plain file',call('Write',answer));
check(fs.readFileSync(path.join(elsewhere,'outside.txt'),'utf8')==='a file elsewhere on disk\n'&&!fs.existsSync(path.join(elsewhere,'not-there.md')),'the linked Writes: the hook writes nothing itself, the file elsewhere is as it was');

// Fail closed.
var provedOn=(/^var PROVED_ON='([^']+)';$/m.exec(fs.readFileSync(hook,'utf8'))||[])[1];
check(typeof provedOn==='string'&&/^\d+\.\d+\.\d+$/.test(provedOn),'seat-scope.js: PROVED_ON must be one version constant on its own line, got '+provedOn);
// The version's homes are the two constant lines alone: PROVED_ON and START_READ_ON may name one version (tests/proved_check.js
// holds both to the live proofs' record), and no other line of the hook carries a copy of it.
var hookSrc=fs.readFileSync(hook,'utf8'), constLines=/^var (PROVED_ON|START_READ_ON)='[^']*';$/mg;
check(hookSrc.split(/^var PROVED_ON='/m).length===2&&hookSrc.replace(constLines,'').split(provedOn).length===1,'seat-scope.js: the version must stand in PROVED_ON, once, and on no line but the two version constants');
function rx(t){ return t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); }
var noRec=call('Read',packet,{session_id:'sess-empty',agent_id:'nobody'});
denied('seat with no start on record',noRec,new RegExp("^Combat Writing seat scope: no start of this seat is on the hook's record \\(it looked in "+rx(path.join(data,'seat-scope','sess-empty'))+"\\), so no packet can be placed and nothing is read or written\\. The hook records a seat when the agent tool starts it, and was last proved on Claude Code "+rx(provedOn)+": if the agent tool started this seat, run `claude --version` and open an issue at github\\.com/LearningProducers/CombatWriting-Plugin/issues naming the version\\. Outside seats through the add-on are not affected$"));
check(!fs.existsSync(path.join(data,'seat-scope','sess-empty')),'a seat\'s refused call must write nothing in the data folder');
denied('seat using another tool',call('Bash',packet,{tool_name:'Bash'}),/a seat uses Read and Write only; Bash is not open to it/);
['Grep','Glob','WebFetch','Edit','Agent','mcp__combat-writing-crew__crew_answer'].forEach(function(t){ denied('seat using '+t,call(t,packet,{tool_name:t,tool_input:{pattern:'x',command:'x',url:'x',file_path:packet}}),new RegExp('a seat uses Read and Write only; '+t.replace(/[^A-Za-z0-9_]/g,'.')+' is not open to it')); });
denied('seat writes 2 MB outside',call('Write',path.join(elsewhere,'big.md'),{tool_input:{file_path:path.join(elsewhere,'big.md'),content:new Array(2000001).join('x')}}),/writes only its own answer file/);
allowed('seat writes 2 MB to its answer file',call('Write',answer,{tool_input:{file_path:answer,content:new Array(2000001).join('x')}}));
denied('seat with input that does not parse',call('Read','','{"hook_event_name":"PreToolUse","tool_name":"Write","agent_type":"cw:seat"'),/hook input could not be read/);
denied('seat call with no file_path',call('Read',undefined),/names no file/);
denied('seat with a hostile agent id',call('Read',packet,{agent_id:'../../x'}),/the call carries no agent id the hook will use in a path/);
denied('seat with no agent id',call('Read',packet,{agent_id:undefined}),/the call carries no agent id the hook will use in a path/);
denied('seat with a hostile session id',call('Read',packet,{session_id:'../sess-1'}),/no start of this seat is on the hook's record \(no session id the hook will use in a path\)/);
denied('start with a hostile session id',start(taskText(packet2,answer2),undefined,{session_id:'../../x'}),/^Combat Writing seat scope: the hook cannot keep the record of this start \(no session id the hook will use in a path\), and a seat whose start is not on record cannot be placed by it; the seat is not started\./);
check(fs.readdirSync(tmp).sort().join(',')==='data,elsewhere,proj,sessions'&&fs.existsSync(data)&&fs.readdirSync(data).join(',')==='seat-scope','an id that is no plain name was used in a path, or no record was kept at all: '+fs.readdirSync(tmp).join(','));

// ONE START PLACES ONE SEAT. Two starts in one session, two seats: each takes its own, neither
// reads or writes the other's, and a seat that has a record never takes a second.
var two='sess-two', A=as(two,'seatA'), B=as(two,'seatB'), C=as(two,'seatC');
allowed('two seats: the start of seat-1',start(taskText(packet,answer),'m',{session_id:two}));
allowed('two seats: the start of seat-2',start(taskText(packet2,answer2),undefined,{session_id:two}));
check(waiting(two).length===2,'two starts must wait in the session, got '+JSON.stringify(kept(two,/./)));
allowed('two seats: A reads seat-1\'s packet and is placed',A('Read',packet));
denied('two seats: A, placed, asks for seat-2\'s packet while that start still waits',A('Read',packet2),OWN);
denied('two seats: A, placed, writes seat-2\'s answer while that start still waits',A('Write',answer2),/writes only its own answer file, /);
check(waiting(two).length===1&&placedSeats(two).join(',')==='agent-seatA.json','a placed seat must never take a second start, got '+JSON.stringify(kept(two,/./)));
allowed('two seats: B writes seat-2\'s answer file as its first call and is placed by it',B('Write',answer2));
allowed('two seats: B reads seat-2\'s packet',B('Read',packet2));
denied('two seats: B asks for seat-1\'s packet',B('Read',packet),OWN);
denied('two seats: B writes seat-1\'s answer',B('Write',answer),/writes only its own answer file, /);
denied('two seats: a third seat asks for a packet whose start is taken',C('Read',packet),/no start of this seat is on the hook's record/);
check(waiting(two).length===0&&placedSeats(two).join(',')==='agent-seatA.json,agent-seatB.json'&&strays(two).length===0,'two starts, two seats placed and nothing else, got '+JSON.stringify(kept(two,/./)));
// A start sent again for the same packet (a seat sent back once) places the next seat, and that
// seat may read the answer file first, the read the Write tool asks for before a rewrite.
allowed('sent back: seat-1 is started again',start(taskText(packet,answer),'m',{session_id:two}));
allowed('sent back: the new seat reads the answer file first and is placed by it',C('Read',answer));
allowed('sent back: the new seat rewrites the answer file',C('Write',answer));
allowed('sent back: the new seat reads the packet',C('Read',packet));
allowed('sent back: the first seat keeps its record',A('Read',packet));
// THE START'S RESULT PLACES THE READER. The host hands the hook after a start the task and the reader's id
// together, before the reader's first call when the start is in the background: the reader is on its own record by then, and
// one that asks for the other's packet is refused it. Where that result comes after the reader's calls (a start in the
// foreground), the run's log says whose packet another reader took.
function after(session,agent,pk,an,extra,env){
  var input=Object.assign({session_id:session,cwd:proj,hook_event_name:'PostToolUse',tool_name:'Agent',tool_input:{description:'a seat reads',prompt:taskText(pk,an),subagent_type:'cw:seat'},tool_response:{status:'async_launched',agentId:agent,resolvedModel:'test-model-1'}},extra||{});
  return shaped(cp.spawnSync(process.execPath,[hook],{input:JSON.stringify(input),encoding:'utf8',cwd:proj,env:hookEnv(env),timeout:20000}));
}
function crossings(){ return fs.readFileSync(path.join(run,'log.jsonl'),'utf8').split('\n').filter(function(l){ return l.indexOf('"seat.crossed"')>0; }).map(function(l){ var e=JSON.parse(l); return [e.seat,e.round,e.read].join(' '); }); }
var told='sess-told', TX=as(told,'toldX'), TY=as(told,'toldY');
start(taskText(packet,answer),'m',{session_id:told}); start(taskText(packet2,answer2),undefined,{session_id:told});
allowed('placed by the start\'s result: the hook after it is silent, seat-1',after(told,'toldX',packet,answer));
allowed('placed by the start\'s result: the hook after it is silent, seat-2',after(told,'toldY',packet2,answer2));
check(placedSeats(told).join(',')==='agent-toldX.json,agent-toldY.json'&&waiting(told).length===0&&strays(told).length===0,'placed by the start\'s result: both readers must be on record before a call of theirs, got '+JSON.stringify(kept(told,/./)));
denied('placed by the start\'s result: seat-1\'s reader that asks first for seat-2\'s packet is refused it',TX('Read',packet2),OWN);
denied('placed by the start\'s result: it cannot write seat-2\'s answer file',TX('Write',answer2),/writes only its own answer file, /);
allowed('placed by the start\'s result: it reads its own packet',TX('Read',packet)); allowed('placed by the start\'s result: it writes its own answer',TX('Write',answer));
allowed('placed by the start\'s result: seat-2\'s reader reads its own packet',TY('Read',packet2));
allowed('placed by the start\'s result: the same result again changes nothing',after(told,'toldX',packet,answer));
check(crossings().length===0&&placedSeats(told).length===2,'placed by the start\'s result: no crossing is logged where there is none, got '+JSON.stringify(crossings()));
var late='sess-late-told', LX=as(late,'lateX');
start(taskText(packet,answer),'m',{session_id:late}); start(taskText(packet2,answer2),undefined,{session_id:late});
allowed('a result that comes late: seat-1\'s reader has taken seat-2\'s packet',LX('Read',packet2));
allowed('a result that comes late: the hook after it is silent',after(late,'lateX',packet,answer,{tool_response:{status:'completed',agentId:'lateX',resolvedModel:'test-model-1'}}));
check(crossings().join('|')==='seat-2 01-sparring answer','a result that comes late: the log must say another reader took seat-2\'s packet, got '+JSON.stringify(crossings()));
// The same with the second pass, a relative packet path, and the log of the run standing as something else.
(function(){
  var log=path.join(run,'log.jsonl'), aside=path.join(elsewhere,'log-aside.jsonl'), crew=packet2.replace('.packet.md','.crew.packet.md'), crewAnswer=answer2.replace('.answer.md','.crew.answer.md'), text=fs.readFileSync(log,'utf8');
  function cross(s,theirs,theirAnswer,own){ start(taskText(packet,answer),'m',{session_id:s}); start(taskText(theirs,theirAnswer),undefined,{session_id:s}); allowed(s+': the reader has taken the other packet',as(s,'c')('Read',theirs)); allowed(s+': the hook after it is silent',after(s,'c',own||packet,answer)); }
  fs.writeFileSync(crew,'a packet\n'); cross('sess-crew-crossed',crew,crewAnswer);
  check(crossings().slice(-1)[0]==='seat-2 01-sparring crew','a crossed second pass: the line must name that read, got '+JSON.stringify(crossings()));
  fs.unlinkSync(crew); fs.writeFileSync(log,text); cross('sess-relative-crossed',packet2,answer2,path.relative(fs.realpathSync(proj),packet));
  check(fs.readFileSync(log,'utf8').length>text.length,'a crossing where the task names its packet by a relative path: the line must be written');
  [['a link',function(){ fs.symlinkSync(aside,log); }],['a file with a second name',function(){ fs.linkSync(aside,log); }],['not there',function(){}]].forEach(function(c,i){
    fs.writeFileSync(log,text); fs.renameSync(log,aside); c[1](); cross('sess-log-'+i,packet2,answer2);
    check(fs.readFileSync(aside,'utf8')===text&&(i<2||!fs.existsSync(log)),'a crossing where the run\'s log is '+c[0]+': nothing is written');
    gone(log); fs.renameSync(aside,log);
  });
  var away=path.join(elsewhere,'after-away'), door=path.join(data,'seat-scope','sess-after-door'); start(taskText(packet,answer),'m',{session_id:'sess-after-real'});
  fs.renameSync(path.join(data,'seat-scope','sess-after-real'),away); fs.symlinkSync(away,door); allowed('a session\'s folder that is a link: the hook after a start is silent',after('sess-after-door','d',packet,answer));
  check(fs.readdirSync(away).every(function(n){ return /^start-/.test(n); }),'a session\'s folder that is a link: nobody is placed through it, got '+JSON.stringify(fs.readdirSync(away))); fs.unlinkSync(door);
})();
[['an id of another shape',{tool_response:{agentId:'../x',resolvedModel:'m'}}],['no id',{tool_response:{resolvedModel:'m'}}],['no session',{session_id:'../s'}],['another agent',{tool_input:{subagent_type:'Explore',prompt:taskText(packet,answer)}}]].forEach(function(c){
  var s='sess-odd'; start(taskText(packet,answer),'m',{session_id:s});
  allowed('a start\'s result with '+c[0]+': silence',after(s,'odd',packet,answer,c[1]));
  check(placedSeats(s).length===0&&strays(s).length===0,'a start\'s result with '+c[0]+' must place nobody, got '+JSON.stringify(kept(s,/./)));
});
allowed('a start\'s result with no data folder: silence',after(told,'toldZ',packet,answer,{},{}));

// THE FIRST CALL NAMES THE OTHER'S PACKET (issue 261), where no start's result came first. A reader with no record takes
// whichever waiting start its first call names. What both readers get when the first one
// names the other's packet: the first is held to that packet and that answer file and to nothing
// of the seat it was started for; the second finds its own start taken and is refused it, and
// may take the one start left, the first reader's. No reader is ever on two records, no packet
// is ever open to two readers, and a reader that swapped can write only the answer file of the
// packet it read.
var cross='sess-cross', X=as(cross,'seatX'), Y=as(cross,'seatY');
allowed('crossed: the start of seat-1',start(taskText(packet,answer),'m',{session_id:cross}));
allowed('crossed: the start of seat-2',start(taskText(packet2,answer2),undefined,{session_id:cross}));
allowed('crossed: the reader started for seat-1 names seat-2\'s packet first, and takes that start',X('Read',packet2));
var agentHead=fs.readFileSync(path.join(__dirname,'..','plugins','combat-writing','agents','seat.md'),'utf8').split('---\n')[1]||'';
check(/^background: true$/m.test(agentHead),'agents/seat.md: a reader stays in the background even when the host asks to wait for it (background: true), so the result of its start places it before its first call');
check(/^Id: KL-start$/m.test(fs.readFileSync(path.join(__dirname,'..','docs','known-limits.md'),'utf8')),'docs/known-limits.md must name KL-start while a reader started with background tasks off takes the start whose file it asks for first');
denied('crossed: that reader, placed on seat-2, is refused seat-1\'s packet, the one it was started for',X('Read',packet),OWN);
denied('crossed: that reader is refused seat-1\'s answer file',X('Write',answer),/writes only its own answer file, /);
allowed('crossed: that reader writes seat-2\'s answer file, the answer of the packet it read',X('Write',answer2));
denied('crossed: the reader started for seat-2 finds its packet\'s start taken',Y('Read',packet2),OWN);
denied('crossed: the reader started for seat-2 cannot write seat-2\'s answer file either',Y('Write',answer2),/writes only its own answer file$/);
check(waiting(cross).length===1&&placedSeats(cross).join(',')==='agent-seatX.json','crossed: the refused reader must have taken nothing: one start still waits and one reader is placed, got '+JSON.stringify(kept(cross,/./)));
allowed('crossed: the second reader may take the one start left, seat-1\'s',Y('Read',packet));
denied('crossed: and is then held to it',Y('Read',packet2),OWN);
check(waiting(cross).length===0&&placedSeats(cross).join(',')==='agent-seatX.json,agent-seatY.json'&&strays(cross).length===0,'crossed: two starts, two readers placed, each on one record, got '+JSON.stringify(kept(cross,/./)));
// A start in one session places no seat of another.
allowed('another session: a start waits in its own session',start(taskText(packet2,answer2),undefined,{session_id:'sess-here'}));
denied('another session: a seat of another session asks for that packet',as('sess-there','x')('Read',packet2),/no start of this seat is on the hook's record/);
check(waiting('sess-here').length===1,'a seat of another session took a start: '+JSON.stringify(kept('sess-here',/./)));
// Records by another hand: a file of the hook's name that is not the hook's shape places no seat.
var planted=path.join(data,'seat-scope','sess-planted'); fs.mkdirSync(planted,{recursive:true});
var P=as('sess-planted','p');
function gone(file){ try{ fs.unlinkSync(file); }catch(e){} }
function plant(name,rec){ kept('sess-planted',/./).forEach(function(n){ gone(path.join(planted,n)); }); fs.writeFileSync(path.join(planted,name),typeof rec==='string'?rec:JSON.stringify(rec)+'\n'); }
var realRun=fs.realpathSync(run), realPacket=fs.realpathSync(packet), realAnswer=path.join(realRun,'rounds','01-sparring','seat-1.answer.md');
plant('start-a1-1.json',{v:1,at:1,seat:'seat-1',run:realRun,packet:path.join(realRun,'draft.md'),answer:realAnswer});
denied('a planted record whose packet is the draft opens no draft',P('Read',path.join(run,'draft.md')),/no start of this seat is on the hook's record/);
plant('start-a1-1.json',{v:1,at:1,seat:'seat-1',run:realRun,packet:fs.realpathSync(path.join(proj,'secret.txt')),answer:realAnswer});
denied('a planted record whose packet is a file outside any run opens nothing',P('Read',path.join(proj,'secret.txt')),/no start of this seat is on the hook's record/);
plant('start-a1-1.json',{v:1,at:1,seat:'seat-1',run:realRun,packet:realPacket,answer:path.join(fs.realpathSync(elsewhere),'seat-1.answer.md')});
denied('a planted record whose answer file is outside its run places no seat',P('Read',packet),/no start of this seat is on the hook's record/);
denied('a planted record whose answer file is outside its run opens no write there',P('Write',path.join(elsewhere,'seat-1.answer.md')),/no start of this seat is on the hook's record/);
plant('start-a1-1.json',{v:1,at:1,seat:'seat-1',run:fs.realpathSync(elsewhere),packet:realPacket,answer:path.join(fs.realpathSync(elsewhere),'seat-1.answer.md')});
denied('a planted record whose run is not the packet\'s run places no seat',P('Read',packet),/no start of this seat is on the hook's record/);
plant('start-a1-1.json','{not json');
denied('a planted record that is not JSON places no seat',P('Read',packet),/no start of this seat is on the hook's record/);
kept('sess-planted',/./).forEach(function(n){ gone(path.join(planted,n)); });
var good=path.join(tmp,'elsewhere','good-record.json'); fs.writeFileSync(good,JSON.stringify({v:1,at:1,seat:'seat-1',run:realRun,packet:realPacket,answer:realAnswer})+'\n');
fs.symlinkSync(good,path.join(planted,'start-a1-1.json'));
denied('a planted record that is a link places no seat',P('Read',packet),/no start of this seat is on the hook's record/);
kept('sess-planted',/./).forEach(function(n){ gone(path.join(planted,n)); });
fs.symlinkSync(good,path.join(planted,'agent-p.json'));
denied('a seat\'s own record that is a link is no record',P('Read',packet),/no start of this seat is on the hook's record/);
gone(path.join(planted,'agent-p.json')); gone(good);
// Three paths that agree with each other, in a folder that is no run (it holds no seats.json).
var norun=path.join(fs.realpathSync(elsewhere),'norun'); fs.mkdirSync(path.join(norun,'rounds','01-sparring'),{recursive:true});
fs.writeFileSync(path.join(norun,'rounds','01-sparring','seat-1.packet.md'),'not a packet of any run\n');
plant('start-a1-1.json',{v:1,at:1,seat:'seat-1',run:norun,packet:path.join(norun,'rounds','01-sparring','seat-1.packet.md'),answer:path.join(norun,'rounds','01-sparring','seat-1.answer.md')});
denied('a planted record whose folder is no run (no seats.json) places no seat',P('Read',path.join(norun,'rounds','01-sparring','seat-1.packet.md')),/no start of this seat is on the hook's record/);
denied('a planted record whose folder is no run opens no write there',P('Write',path.join(norun,'rounds','01-sparring','seat-1.answer.md')),/no start of this seat is on the hook's record/);
fs.symlinkSync(path.join(realRun,'seats.json'),path.join(norun,'seats.json'));
denied('a planted record whose folder holds a seats.json that is a link is no run',P('Read',path.join(norun,'rounds','01-sparring','seat-1.packet.md')),/no start of this seat is on the hook's record/);
kept('sess-planted',/./).forEach(function(n){ gone(path.join(planted,n)); });
// A seat whose own record is damaged has a record that cannot be read: it is refused, and it
// takes no start that waits, its own file standing in the way.
allowed('a damaged record: a start waits in the session',start(taskText(packet2,answer2),undefined,{session_id:'sess-planted'}));
fs.writeFileSync(path.join(planted,'agent-p.json'),'{not json');
denied('a seat whose own record is damaged takes no waiting start',P('Read',packet2),OWN);
check(waiting('sess-planted').length===1&&fs.readFileSync(path.join(planted,'agent-p.json'),'utf8')==='{not json'&&strays('sess-planted').length===0,'a seat with a damaged record must leave the waiting start and its own file as they were, got '+JSON.stringify(kept('sess-planted',/./)));
gone(path.join(planted,'agent-p.json'));
// A hook stopped between its steps leaves a spare name carrying the seat's id and no record: that
// seat is refused, after the short wait for a record that never comes, and nothing is opened.
var stillWaiting=waiting('sess-planted')[0];
check(!!stillWaiting,'the start that waited for the damaged seat\'s session is gone, so the next check has nothing to cut short');
if(!stillWaiting){ kept('sess-planted',/./).forEach(function(n){ gone(path.join(planted,n)); }); start(taskText(packet2,answer2),undefined,{session_id:'sess-planted'}); stillWaiting=waiting('sess-planted')[0]||'start-none-0.json'; fs.writeFileSync(path.join(planted,stillWaiting),fs.existsSync(path.join(planted,stillWaiting))?fs.readFileSync(path.join(planted,stillWaiting)):'{}\n'); }
var spareName='claim-p-'+stillWaiting.slice(6);
fs.renameSync(path.join(planted,stillWaiting),path.join(planted,spareName));
var slow=Date.now(), stuck=P('Read',packet2); slow=Date.now()-slow;
denied('a seat whose taking was cut short is refused, never opened',stuck,/no start of this seat is on the hook's record/);
check(slow<3000,'a seat whose taking was cut short must be answered well inside the hook\'s five seconds, took '+slow+' ms');
check(kept('sess-planted',/./).join(',')===spareName,'the spare name of a taking cut short must be left as it was, got '+JSON.stringify(kept('sess-planted',/./)));
var waited=timed(function(){ return P('Read',packet2); }), unwaited=timed(function(){ return as('sess-planted','nobody-here')('Read',packet2); });
check(waited.ms>=unwaited.ms+400&&waited.ms<unwaited.ms+1500,'the wait for a taking cut short must end near its half second: '+waited.ms+' ms, against '+unwaited.ms+' ms for a seat with nothing to wait for');
gone(path.join(planted,spareName));
// The wait is for the seat's own taking alone. Another seat's spare name, and one whose id only
// begins with this seat's id and a dash, are not this seat's: the refusal comes as fast as one
// with no spare name standing, well short of the half second a wait would add.
// Each time is the least of three runs, so one slow run on a loaded machine decides nothing.
function timed(fn){ var best=null; for(var i=0;i<3;i++){ var t=Date.now(), r=fn(), ms=Date.now()-t; if(!best||ms<best.ms)best={r:r,ms:ms}; } return best; }
var plain=timed(function(){ return P('Read',packet2); });
fs.writeFileSync(path.join(planted,'claim-other-zz-9.json'),'{}\n'); fs.writeFileSync(path.join(planted,'claim-p-b-zz-9.json'),'{}\n');
var others=timed(function(){ return P('Read',packet2); });
denied('a seat beside another seat\'s spare name is refused',others.r,/no start of this seat is on the hook's record/);
check(others.ms<plain.ms+300,'a seat must not wait on another seat\'s spare name: refused in '+others.ms+' ms, against '+plain.ms+' ms with no spare name standing');
gone(path.join(planted,'claim-other-zz-9.json')); gone(path.join(planted,'claim-p-b-zz-9.json'));
// A start the hook cannot rename, for a cause other than its being gone, is a fault of the hook's
// and is answered as one: refused with the cause, never a word about the file asked for.
if(process.platform!=='win32'&&typeof process.getuid==='function'&&process.getuid()!==0){
  allowed('a folder that cannot be written: a start waits in it first',start(taskText(packet2,answer2),undefined,{session_id:'sess-locked'}));
  var lockedDir=path.join(data,'seat-scope','sess-locked');
  check(fs.existsSync(lockedDir),'the start for the locked folder was not kept in its own session\'s folder, so the next check has nothing to lock');
  if(fs.existsSync(lockedDir))fs.chmodSync(lockedDir,0o500);
  denied('a start that cannot be renamed is a fault, answered as one',as('sess-locked','q')('Read',packet2),/^Combat Writing seat scope: the hook failed \(E[A-Z]+\); a seat does nothing the hook cannot judge$/);
  if(fs.existsSync(lockedDir))fs.chmodSync(lockedDir,0o700);
  check(waiting('sess-locked').length===1&&placedSeats('sess-locked').length===0,'a start that could not be renamed must still wait: '+JSON.stringify(kept('sess-locked',/./)));
}
// A link is never a folder of the hook's. A session's folder that is a link: no start is put on
// record through it and no seat is placed from it. The same for the folder of records itself.
var away=path.join(fs.realpathSync(elsewhere),'away'); fs.mkdirSync(away);
fs.writeFileSync(path.join(away,'start-zz-9.json'),JSON.stringify({v:1,at:9,seat:'seat-2',run:realRun,packet:fs.realpathSync(packet2),answer:path.join(realRun,'rounds','01-sparring','seat-2.answer.md')})+'\n');
fs.symlinkSync(away,path.join(data,'seat-scope','sess-linked'));
denied('a session\'s folder that is a link: the start of a seat is refused',start(taskText(packet2,answer2),undefined,{session_id:'sess-linked'}),/^Combat Writing seat scope: the hook cannot keep the record of this start \(where its folder of records should be, a link or a file stands, and the hook writes through neither, in the plugin's data folder\), and a seat whose start is not on record cannot be placed by it; the seat is not started\./);
denied('a session\'s folder that is a link: a record waiting behind it places no seat',as('sess-linked','q')('Read',packet2),/no start of this seat is on the hook's record/);
check(fs.readdirSync(away).join(',')==='start-zz-9.json','a session\'s folder that is a link was written through or changed: '+fs.readdirSync(away).join(','));
fs.unlinkSync(path.join(data,'seat-scope','sess-linked'));
var data2=path.join(fs.realpathSync(elsewhere),'data2'), away2=path.join(fs.realpathSync(elsewhere),'away2'); fs.mkdirSync(data2); fs.mkdirSync(away2);
fs.mkdirSync(path.join(away2,'sess-x'));
fs.writeFileSync(path.join(away2,'sess-x','start-zz-9.json'),JSON.stringify({v:1,at:9,seat:'seat-2',run:realRun,packet:fs.realpathSync(packet2),answer:path.join(realRun,'rounds','01-sparring','seat-2.answer.md')})+'\n');
fs.symlinkSync(away2,path.join(data2,'seat-scope'));
denied('the folder of records itself a link: the start of a seat is refused',start(taskText(packet2,answer2),undefined,{session_id:'sess-x'},{CLAUDE_PLUGIN_DATA:data2}),/a link or a file stands, and the hook writes through neither/);
denied('the folder of records itself a link: a start waiting behind it places no seat',call('Read',packet2,{session_id:'sess-x',agent_id:'q'},{CLAUDE_PLUGIN_DATA:data2}),/no start of this seat is on the hook's record/);
check(fs.readdirSync(away2).join(',')==='sess-x'&&fs.readdirSync(path.join(away2,'sess-x')).join(',')==='start-zz-9.json','the folder of records that is a link was written through or read through: '+fs.readdirSync(away2).join(',')+' / '+fs.readdirSync(path.join(away2,'sess-x')).join(','));
// A plain file standing where a session's folder should be: the same refusal, the file left.
fs.writeFileSync(path.join(data,'seat-scope','sess-file'),'x\n');
denied('a file standing where a session\'s folder should be: the start of a seat is refused',start(taskText(packet2,answer2),undefined,{session_id:'sess-file'}),/a link or a file stands, and the hook writes through neither/);
denied('a file standing where a session\'s folder should be: a seat is refused',as('sess-file','q')('Read',packet2),/no start of this seat is on the hook's record/);
check(fs.readFileSync(path.join(data,'seat-scope','sess-file'),'utf8')==='x\n','the file standing where a session\'s folder should be was changed');
gone(path.join(data,'seat-scope','sess-file'));

// NO DATA FOLDER, or one the hook cannot write in: no record can be kept, so no seat is started
// and no seat's call is allowed; every other caller is untouched.
var NOKEEP=/^Combat Writing seat scope: the hook cannot keep the record of this start \(the host named no data folder for the plugin\), and a seat whose start is not on record cannot be placed by it; the seat is not started\. No fresh reader can start in this session; outside seats through the add-on are not affected$/;
denied('no data folder named: the start of a seat is refused',start(taskText(packet2,answer2),undefined,{},{}),NOKEEP);
denied('a relative data folder is none: the start of a seat is refused',start(taskText(packet2,answer2),undefined,{},{CLAUDE_PLUGIN_DATA:'data'}),NOKEEP);
check(!fs.existsSync(path.join(proj,'data')),'a relative data folder was written in');
denied('no data folder named: a seat\'s read of its packet is refused',call('Read',packet,{},{}),/^Combat Writing seat scope: no start of this seat is on the hook's record \(the host named no data folder for the plugin\), so no packet can be placed and nothing is read or written\./);
denied('no data folder named: a seat\'s write is refused',call('Write',answer,{},{}),/no start of this seat is on the hook's record/);
allowed('no data folder named: the host\'s own call is untouched',call('Bash','',{agent_type:undefined,agent_id:undefined,tool_name:'Bash',tool_input:{command:'ls'}},{}));
allowed('no data folder named: the start of another agent type is untouched',call('Agent','',{agent_type:undefined,agent_id:undefined,tool_name:'Agent',tool_input:{description:'d',prompt:'x',subagent_type:'Explore'}},{}));
var blocked=path.join(tmp,'elsewhere','a-file-not-a-folder'); fs.writeFileSync(blocked,'x\n');
denied('a data folder the hook cannot write in: the start of a seat is refused',start(taskText(packet2,answer2),undefined,{},{CLAUDE_PLUGIN_DATA:blocked}),/^Combat Writing seat scope: the hook cannot keep the record of this start \(E[A-Z]+ writing in the plugin's data folder\), and a seat whose start is not on record cannot be placed by it; the seat is not started\./);
check(fs.readFileSync(blocked,'utf8')==='x\n','the file standing where the data folder was named must be left as it was');
fs.unlinkSync(blocked);

// THE RECORDS END. A session's folder 30 days past its last start or first call is removed at a
// later start: the hook's own files, and the folder when nothing else is in it. A session's
// folder that is a link is not entered. (The folder's own time is what the hook reads: a start
// writes a file in it and a seat's first call renames one, and each moves that time.)
var base=path.join(data,'seat-scope'), old=new Date(Date.now()-31*86400000), young=new Date(Date.now()-29*86400000);
function aged(name,files,when){ var d=path.join(base,name); fs.mkdirSync(d,{recursive:true}); files.forEach(function(f){ fs.writeFileSync(path.join(d,f),'{}\n'); }); fs.utimesSync(d,when,when); return d; }
var oldDir=aged('sess-old',['start-abc-12.json','agent-someone.json','claim-someone-abc-12.json'],old);
var mixedDir=aged('sess-mixed',['agent-someone.json','notes.txt'],old);
var youngDir=aged('sess-young',['agent-someone.json'],young);
var linkTarget=path.join(tmp,'elsewhere','linked'); fs.mkdirSync(linkTarget); fs.writeFileSync(path.join(linkTarget,'agent-someone.json'),'{}\n'); fs.utimesSync(linkTarget,old,old);
fs.symlinkSync(linkTarget,path.join(base,'sess-link'));
fs.writeFileSync(path.join(base,'a-file'),'x\n');
allowed('the records end: a later start of a seat, in another session',start(taskText(packet2,answer2),undefined,{session_id:'sess-sweeper'}));
check(!fs.existsSync(oldDir),'a session\'s records 31 days past its last start or first call must be removed at a later start');
check(fs.existsSync(mixedDir)&&fs.readdirSync(mixedDir).join(',')==='notes.txt','in an old folder that holds a file that is not the hook\'s, the hook\'s records go and that file and the folder stay: '+(fs.existsSync(mixedDir)?fs.readdirSync(mixedDir).join(','):'folder gone'));
check(fs.existsSync(path.join(youngDir,'agent-someone.json')),'a session\'s records 29 days old must stay');
check(fs.existsSync(path.join(linkTarget,'agent-someone.json'))&&fs.lstatSync(path.join(base,'sess-link')).isSymbolicLink(),'a link in the records folder must never be followed or removed');
check(fs.readFileSync(path.join(base,'a-file'),'utf8')==='x\n','a file in the records folder that is no session\'s folder must be left alone');
check(placedSeats(sid).join(',')==='agent-'+aid+'.json'&&placedSeats(two).length===3,'the records of sessions in use must stay: '+JSON.stringify(placedSeats(sid))+' '+JSON.stringify(placedSeats(two)));
fs.unlinkSync(path.join(base,'sess-link')); fs.unlinkSync(path.join(base,'a-file'));

// The start of a seat (issue 194): the host's Agent call is held to the seat record's start.
denied('start: session record, a model passed',start(taskText(packet2,answer2),'a-choice-string'),/^Combat Writing seat scope: seat-2's record says it runs on the session's own model; start seat-2 again with no model choice$/);
allowed('start: session record, no model',start(taskText(packet2,answer2)));
allowed('start: session record, an empty model is no model',start(taskText(packet2,answer2),'  '));
allowed('start: named record, a model passed (never compared to the record)',start(taskText(packet,answer),'a-choice-string'));
denied('start: named record, no model',start(taskText(packet,answer)),/^Combat Writing seat scope: seat-1's record names Test Model; start seat-1 again and pass that model as the agent tool's model choice$/);
denied('start: named record, an empty model',start(taskText(packet,answer),''),/seat-1's record names Test Model/);
allowed('start: a relative packet path',start(taskText(path.relative(proj,packet2),path.relative(proj,answer2))));
// THE READER'S ONE NAME (issue 261). The plugin's reader is `cw:seat`, the name the host reports
// for it at its start and at each of its calls (measured: a start by the bare name `seat` is
// answered by the host with "Agent type 'seat' not found" where no such agent is the person's
// own). An agent named `seat` is therefore the person's: its start is not judged, whatever it
// carries, nothing is put on record for it, and its calls are untouched.
var bareBefore=waiting('sess-bare').length;
allowed('the bare name seat: a start is the person\'s own agent, not judged',call('Agent','',{session_id:'sess-bare',agent_type:undefined,agent_id:undefined,tool_name:'Agent',tool_input:{description:'d',prompt:taskText(packet2,answer2),subagent_type:'seat'}}));
allowed('the bare name seat: a start with a model, on a packet whose record says session, is not judged either',call('Agent','',{session_id:'sess-bare',agent_type:undefined,agent_id:undefined,tool_name:'Agent',tool_input:{description:'d',prompt:taskText(packet2,answer2),subagent_type:'seat',model:'x'}}));
allowed('the bare name seat: a start with no task lines is not judged',call('Task','',{session_id:'sess-bare',agent_type:undefined,agent_id:undefined,tool_name:'Task',tool_input:{description:'d',prompt:'Do my own work.',subagent_type:'seat'}}));
check(waiting('sess-bare').length===bareBefore&&bareBefore===0,'the bare name seat: a start of the person\'s own agent must put nothing on record, got '+JSON.stringify(kept('sess-bare',/./)));
allowed('the bare name seat: a Read by the person\'s own agent, outside any run, is untouched',call('Read',path.join(proj,'secret.txt'),{agent_type:'seat',agent_id:'mine'}));
allowed('the bare name seat: a Bash call by the person\'s own agent is untouched',call('Bash','',{agent_type:'seat',agent_id:'mine',tool_name:'Bash',tool_input:{command:'ls'}}));
denied('input that does not parse but names the start of a reader is refused',call('Agent','','{"hook_event_name":"PreToolUse","tool_name":"Agent","tool_input":{"subagent_type" : "cw:seat", not json'),/^Combat Writing seat scope: the hook input could not be read; the seat is not started$/);
allowed('input that does not parse and names an agent called seat is not the reader\'s',call('Read','','{"agent_type":"seat", not json'));
// Found by the second fresh read of issue 261: a byte the host never writes, standing between the key and the name, hid the
// name from the two patterns, and the input, which does not parse, was let through. What cannot be read and holds the
// reader's name between double quotes does not pass; the same input with no such name is still not the hook's to judge.
denied('input that does not parse and holds the reader\'s name behind a stray byte is refused',call('Read','','{"hook_event_name":"PreToolUse","tool_name":"Read","agent_type":\u0001"cw:seat","tool_input":{"file_path":"/x"}}'),/^Combat Writing seat scope: the hook input could not be read and holds the reader's name; a call that cannot be read and names the reader does not pass$/);
allowed('input that does not parse and holds no reader\'s name is not the hook\'s to judge',call('Read','','{"hook_event_name":"PreToolUse","tool_name":"Read","agent_type":\u0001"Explore","tool_input":{"file_path":"/x"}}'));
denied('start: from another agent, a model on a session record',start(taskText(packet2,answer2),'x',{agent_type:'Explore',agent_id:'other'}),/start seat-2 again with no model choice/);
var readOn=(/^var START_READ_ON='([^']+)';$/m.exec(fs.readFileSync(hook,'utf8'))||[])[1];
check(typeof readOn==='string'&&/^\d+\.\d+\.\d+( to \d+\.\d+\.\d+)?$/.test(readOn)&&hookSrc.split(/^var START_READ_ON='/m).length===2&&hookSrc.replace(constLines,'').split(readOn).length===1,'seat-scope.js: START_READ_ON must be one constant on its own line, its versions on no line but the two version constants, got '+readOn);
denied('start: no Packet line',start('Read the draft and rate it.'),new RegExp('^Combat Writing seat scope: the call that starts a seat names no packet or answer file \\(its task opens with the two lines `Packet: <path>` and `Answer file: <path>`, the start call as Claude Code '+String(readOn).replace(/\./g,'\\.')+' writes it\\); the seat is not started$'));
denied('start: no prompt at all',call('Agent','',{agent_type:undefined,agent_id:undefined,tool_name:'Agent',tool_input:{subagent_type:'cw:seat'}}),/names no packet or answer file/);
// THE TASK LINES' COST (the outside rating of 23bf809): the pattern that read the two lines took time by the square of the
// spaces inside one, and past the host's five seconds the hook is stopped and the start goes on unjudged. Read inside that
// limit, the one hooks.json states, on a line of 200,000 spaces; the old pattern is stopped there every time.
var LIMIT=5000, wide=new Array(200001).join(' ');
[['the Packet line',taskText(packet2+wide+'x',answer2),/packet named in the seat's task cannot be placed/],
 ['the Answer file line',taskText(packet2,answer2+wide+'x'),/answer file/],
 ['a Packet line of spaces alone, the paths after it',taskText(wide,answer2),/names no packet or answer file|cannot be placed/]
].forEach(function(c){
  var r=cp.spawnSync(process.execPath,[hook],{input:JSON.stringify({session_id:'sess-wide',hook_event_name:'PreToolUse',cwd:proj,tool_name:'Agent',tool_input:{description:'a seat reads',prompt:c[1],subagent_type:'cw:seat'}}),encoding:'utf8',env:Object.assign({},process.env,{CLAUDE_PLUGIN_DATA:data}),timeout:LIMIT});
  var out=null; try{ out=JSON.parse(r.stdout); }catch(e){}
  check(!r.error&&!!out&&out.hookSpecificOutput.permissionDecision==='deny'&&c[2].test(out.hookSpecificOutput.permissionDecisionReason),'start: '+c[0]+' with 200,000 spaces in it must be refused inside the hook\'s five seconds; got '+(r.error?r.error.code:JSON.stringify(String(r.stdout).slice(0,200))));
});
// What the two lines may carry is as it was: spaces and tabs around a path, a CRLF end, the first line that holds anything.
[['spaces and tabs around both paths',' \t'+packet2+' \t ','\t'+answer2+'  ','\n'],['CRLF line ends',packet2,answer2,'\r\n']].forEach(function(c,i){
  allowed('start: '+c[0],start('Read this.'+c[3]+'Packet:'+c[1]+c[3]+'Answer file:'+c[2]+c[3]+'Go.',undefined,{session_id:'sess-around-'+i}));
});
allowed('start: an empty Packet line before the one with the path',start('Packet:\n'+taskText(packet2,answer2),undefined,{session_id:'sess-empty-first'}));
denied('start: a Packet line of one space before the one with the path is the line read',start('Packet: \n'+taskText(packet2,answer2),undefined,{session_id:'sess-space-first'}),/cannot be placed|not a seat's packet/);

denied('start: a packet that does not exist',start(taskText(path.join(run,'rounds','01-sparring','seat-9.packet.md'),answer)),/packet named in the seat's task cannot be placed; the seat is not started/);
denied('start: a packet outside a rounds folder',start(taskText(path.join(run,'draft.md'),answer)),/not a seat's packet inside a run's rounds folder; the seat is not started/);
denied('start: an answer file outside the run',start(taskText(packet2,path.join(elsewhere,'seat-2.answer.md'))),/answer file named in the seat's task is not inside the run folder; the seat is not started/);
// THE ANSWER'S OWN PACKET (the outside rating of 23bf809, its BLOCKER): a start whose answer file is not its packet's own
// is refused before it goes on record, so two readers can never write each other's answers and take each other's credit.
var CROSSED=/^Combat Writing seat scope: the seat's task names an answer file that is not its packet's own, seat-\d\.(?:[a-z]+\.)?answer\.md beside the packet; the seat is not started$/;
var xround=path.join(run,'rounds','02-battle'); fs.mkdirSync(xround,{recursive:true});
var xpk=path.join(xround,'seat-1.packet.md'); fs.writeFileSync(xpk,'a packet\n');
var xcrew=path.join(xround,'seat-1.crew.packet.md'); fs.writeFileSync(xcrew,'a packet\n');
[['a crossed reader: seat-1\'s packet, seat-2\'s answer',packet,answer2],
 ['a crossed reader: seat-2\'s packet, seat-1\'s answer',packet2,answer],
 ['a crossed round: round 02\'s packet, round 01\'s answer',xpk,answer],
 ['a crossed pass: the crew pass\'s packet, the first pass\'s answer',xcrew,path.join(xround,'seat-1.answer.md')],
 ['a crossed pass: the first pass\'s packet, the crew pass\'s answer',xpk,path.join(xround,'seat-1.crew.answer.md')]
].forEach(function(c){
  var sess='sess-crossed-'+c[0].replace(/[^a-z0-9]+/gi,'-');
  denied('start: '+c[0],start(taskText(c[1],c[2]),undefined,{session_id:sess}),CROSSED);
  check(waiting(sess).length===0,'start: '+c[0]+': a refused start must not go on record, got '+JSON.stringify(kept(sess,/./)));
});
// A second run folder written by hand: no seats.json, then a broken one, then records of every kind.
var fake=path.join(tmp,'fake','combat-writing','runs','hand'), fround=path.join(fake,'rounds','02-battle');
fs.mkdirSync(fround,{recursive:true});
function fpk(name){ var f=path.join(fround,name); fs.writeFileSync(f,'a packet\n'); return f; }
function fstart(seatId,model,file){ var pk=file||fpk(seatId+'.packet.md'); return start(taskText(pk,pk.replace(/\.packet\.md$/,'.answer.md')),model); }
denied('start: a run with no seats.json',fstart('seat-1'),/the run folder holds no seats\.json the hook can read, so the seat's record cannot be placed; the seat is not started/);
fs.writeFileSync(path.join(fake,'seats.json'),'{not json');
denied('start: a run with a broken seats.json',fstart('seat-1'),/holds no seats\.json the hook can read/);
var OLD87='agent configuration (model: inherit, the model named at start winning over it); the model name was supplied by the host';
var kinds=[
  {id:'seat-1',model:'Test Session Model',company:'Anthropic',start:'session',source:'x'},
  {id:'seat-2',model:'Test Model B',company:'Anthropic',start:'named',source:'x'},
  {id:'seat-3',model:'Outside Model',company:'Example',provider:'example',source:'the model field'},
  {id:'seat-4',model:'Old Model',company:'Anthropic',source:OLD87},
  {id:'seat-5',model:'Older Model',company:'Anthropic',source:'agent configuration, not an API field'},
  {id:'seat-6',model:'Odd Model',company:'Anthropic',start:'other',source:OLD87}
];
fs.writeFileSync(path.join(fake,'seats.json'),JSON.stringify({seats:kinds},null,2)+'\n');
var lib=require(path.join(scripts,'lib.js'));
kinds.forEach(function(k){
  var how=lib.seatStart(k), bare=fstart(k.id), named=fstart(k.id,'a-choice-string');
  var got=(bare.out===''?'allow':'deny')+'/'+(named.out===''?'allow':'deny');
  var want=how==='session'?'allow/deny':how==='named'?'deny/allow':'deny/deny';
  check(got===want,'start: '+k.id+' reads as '+how+' in lib.seatStart, so no model/model should be '+want+', got '+got);
});
denied('start: an outside seat',fstart('seat-3'),/^Combat Writing seat scope: seat-3 is an outside seat \(its record carries a provider\) and is never started through the agent tool; call the add-on's crew_answer with the run, the round and the seat$/);
denied('start: a seat id with no record',fstart('seat-9'),/^Combat Writing seat scope: seat-9 has no record in the run's seats\.json; the seat is not started$/);
allowed('start: the crew-pass packet names its seat',fstart('seat-1',undefined,fpk('seat-1.crew.packet.md')));
allowed('start: a packet kind with a digit and a dash names its seat',fstart('seat-1',undefined,fpk('seat-1.read-2.packet.md')));
denied('start: the tool under its earlier name, Task, is held the same way',call('Task','',{agent_type:undefined,agent_id:undefined,tool_name:'Task',tool_input:{description:'d',prompt:taskText(packet2,answer2),subagent_type:'cw:seat',model:'x'}}),/start seat-2 again with no model choice/);
allowed('start: the tool under its earlier name, a start that fits its record',call('Task','',{agent_type:undefined,agent_id:undefined,tool_name:'Task',tool_input:{description:'d',prompt:taskText(packet2,answer2),subagent_type:'cw:seat'}}));
denied('start: the final packet names its seat',fstart('seat-1','x',fpk('seat-1.sn.packet.md')),/start seat-1 again with no model choice/);
denied('start: a packet file that names no seat',fstart('seat-1',undefined,fpk('notes.packet.md')),/not a seat's packet inside a run's rounds folder/);
// Every other Agent call, and every other tool, from a caller that is not a seat: untouched.
allowed('host starts another agent type',call('Agent','',{agent_type:undefined,agent_id:undefined,tool_name:'Agent',tool_input:{description:'d',prompt:taskText(packet2,answer2),subagent_type:'Explore',model:'x'}}));
allowed('host starts an agent with no type',call('Agent','',{agent_type:undefined,agent_id:undefined,tool_name:'Agent',tool_input:{description:'d',prompt:'Read the draft.',model:'x'}}));
allowed('host calls another tool with the same input',call('Bash','',{agent_type:undefined,agent_id:undefined,tool_name:'Bash',tool_input:{command:'ls',prompt:taskText(packet2,answer2),subagent_type:'cw:seat',model:'x'}}));
allowed('host start call with no tool_input',call('Agent','',{agent_type:undefined,agent_id:undefined,tool_name:'Agent',tool_input:undefined}));

// The hook wrote nothing anywhere in the run or the project beyond what the test wrote.
var written=fs.readdirSync(run).sort().join(',');
check(written==='brief.md,dangling.md,dir-out,draft.md,extra,link-out.txt,log.jsonl,rounds,seats.json','run folder changed by the hook: '+written);
check(fs.readFileSync(answer,'utf8')==='RATING: 8/10\nFirst.\n','the hook must not touch the answer file');
check(fs.readdirSync(proj).sort().join(',')==='brief.md,combat-writing,draft.md,secret.txt','the project folder changed: '+fs.readdirSync(proj).sort().join(','));
// In the data folder: its one folder of records, a folder per session, and in each the hook's
// own three kinds of file and nothing else.
var foreign=[];
if(!fs.existsSync(path.join(data,'seat-scope')))fs.mkdirSync(path.join(data,'seat-scope'),{recursive:true}), foreign.push('(the hook kept no record at all)');
fs.readdirSync(data).forEach(function(n){ if(n!=='seat-scope')foreign.push(n); });
fs.readdirSync(path.join(data,'seat-scope')).forEach(function(sess){ if(sess==='sess-mixed')return; fs.readdirSync(path.join(data,'seat-scope',sess)).forEach(function(f){ if(!/^(?:start-[0-9a-z]+-\d+|agent-[A-Za-z0-9_-]+)\.json$/.test(f))foreign.push(sess+'/'+f); }); });
check(foreign.length===0,'the hook wrote something in the data folder that is not a record: '+foreign.join(', '));

// hooks.json carries the entry; the script is clean.
var hooks=JSON.parse(fs.readFileSync(path.join(plugin,'hooks','hooks.json'),'utf8'));
// The matcher (issue 255): the two tools a seat holds and the two names of the tool that starts an agent. A seat holds no
// other tool (agents/seat.md declares Read and Write), so the hook is asked about every call a seat can make and every start,
// and about no other call of the person's. The command is one plain node line; tests/no_node_check.js pins what follows with no Node.
var pre=hooks.hooks.PreToolUse||[];
check(pre.length===1&&pre[0].matcher==='Read|Write|Agent|Task'&&pre[0].hooks.length===1&&pre[0].hooks[0].type==='command'&&pre[0].hooks[0].command==='node "${CLAUDE_PLUGIN_ROOT}/hooks/seat-scope.js"'&&typeof pre[0].hooks[0].timeout==='number'&&pre[0].hooks[0].timeout<=10,'hooks.json: the one PreToolUse entry must be matched to Read|Write|Agent|Task and run node "${CLAUDE_PLUGIN_ROOT}/hooks/seat-scope.js" alone, with a short timeout: '+JSON.stringify(pre));
// THE FENCE'S FAILURES (issue 239; the crew decision on the outside rating of 23bf809). A hook that
// cannot start or runs past its timeout lets the call through: the entry carries no onFailure, so a
// machine with no Node stops nothing of the person's. An error inside the hook is answered by the
// hook itself, a refusal for a seat and for the start of one, silence for every other caller, so
// a crash still holds the fence.
check(pre.length===1&&pre[0].hooks[0].onFailure===undefined,'hooks.json: the seat hook\'s entry carries onFailure: with no Node it would stop every Read, Write and agent start of the person\'s: '+JSON.stringify(pre));
var breaker=path.join(tmp,'break-path.js');
fs.writeFileSync(breaker,'var p=require("path");["dirname","join"].forEach(function(k){ var real=p[k]; p[k]=function(){ if(process.env.BREAK_NOW)throw new Error("a fault inside the hook"); return real.apply(p,arguments); }; });\nprocess.stdin.on("end",function(){ process.env.BREAK_NOW="1"; });\n');
function broken(input){
  return shaped(cp.spawnSync(process.execPath,['-r',breaker,hook],{input:JSON.stringify(input),encoding:'utf8',cwd:proj,env:hookEnv(),timeout:20000}));
}
var base={session_id:sid,transcript_path:transcript,cwd:proj,hook_event_name:'PreToolUse'};
denied('a fault inside the hook, a seat\'s read',broken(Object.assign({},base,{tool_name:'Read',tool_input:{file_path:packet},agent_id:aid,agent_type:'cw:seat'})),/^Combat Writing seat scope: the hook failed \(a fault inside the hook\); a seat does nothing the hook cannot judge$/);
denied('a fault inside the hook, the start of a seat',broken(Object.assign({},base,{tool_name:'Agent',tool_input:{description:'d',prompt:taskText(packet2,answer2),subagent_type:'cw:seat'}})),/^Combat Writing seat scope: the hook failed \(a fault inside the hook\); the seat is not started$/);
// A fault BEFORE the hook has read who is calling: the first thing it does with the parsed input
// is read the event's name, so a read that throws there faults every caller's run, the host's
// included. The breaker leaves a mark when it throws, so silence is proved to be the hook's
// answer to a fault that happened, and not a run in which nothing failed.
var earlyMark=path.join(tmp,'early-fault.txt');
var early=path.join(tmp,'break-early.js');
fs.writeFileSync(early,'var real=JSON.parse,armed=false;\nJSON.parse=function(){ var v=real.apply(JSON,arguments); if(armed&&v&&typeof v==="object"&&("hook_event_name" in v)){ armed=false; Object.defineProperty(v,"hook_event_name",{get:function(){ require("fs").appendFileSync('+JSON.stringify(earlyMark)+',"threw\\n"); throw new Error("an early fault inside the hook"); }}); } return v; };\nprocess.stdin.on("end",function(){ armed=true; });\n');
function brokenEarly(input){
  try{ fs.unlinkSync(earlyMark); }catch(e){}
  var r=shaped(cp.spawnSync(process.execPath,['-r',early,hook],{input:JSON.stringify(input),encoding:'utf8',cwd:proj,env:hookEnv(),timeout:20000}));
  r.threw=fs.existsSync(earlyMark);
  return r;
}
var eh=brokenEarly(Object.assign({},base,{tool_name:'Bash',tool_input:{command:'ls'}}));
check(eh.threw,'an early fault, the host\'s call: the breaker never threw, so nothing is proved');
allowed('an early fault never reaches the host\'s own call',eh);
var ea=brokenEarly(Object.assign({},base,{tool_name:'Read',tool_input:{file_path:packet},agent_id:'x',agent_type:'Explore'}));
check(ea.threw,'an early fault, another agent\'s call: the breaker never threw, so nothing is proved');
allowed('an early fault never reaches another agent\'s call',ea);
var es=brokenEarly(Object.assign({},base,{tool_name:'Read',tool_input:{file_path:packet},agent_id:aid,agent_type:'cw:seat'}));
check(es.threw,'an early fault, a seat\'s read: the breaker never threw, so nothing is proved');
denied('an early fault, before the hook has read who calls, still refuses a seat',es,/^Combat Writing seat scope: the hook failed \(an early fault inside the hook\); a seat does nothing the hook cannot judge$/);
var et=brokenEarly(Object.assign({},base,{tool_name:'Agent',tool_input:{description:'d',prompt:taskText(packet2,answer2),subagent_type:'cw:seat'}}));
check(et.threw,'an early fault, the start of a seat: the breaker never threw, so nothing is proved');
denied('an early fault, before the hook has read who calls, still refuses the start of a seat',et,/^Combat Writing seat scope: the hook failed \(an early fault inside the hook\); the seat is not started$/);
// A record the hook cannot write, for a cause other than its being there already (a full disk),
// is a fault answered as one: the seat is refused with the cause, the start is given back and
// waits, and no half-written record or spare name is left. The stand-in writes the first bytes of
// the record and then fails, as a disk that fills in mid-write does, so a record left half
// written would stand in the folder and fail the check below.
var full=path.join(tmp,'break-full.js');
fs.writeFileSync(full,'var fs=require("fs"),p=require("path"),real=fs.writeFileSync;fs.writeFileSync=function(f){ if(/^agent-/.test(p.basename(String(f)))){ real.call(fs,f,"{\\"v\\":1,\\"at\\":",{flag:"wx"}); var e=new Error("no space left on device"); e.code="ENOSPC"; throw e; } return real.apply(fs,arguments); };\n');
allowed('a full disk: a start goes on record',start(taskText(packet2,answer2),undefined,{session_id:'sess-full'}));
var fullRun=shaped(cp.spawnSync(process.execPath,['-r',full,hook],{input:JSON.stringify(Object.assign({},base,{session_id:'sess-full',tool_name:'Read',tool_input:{file_path:packet2},agent_id:'f',agent_type:'cw:seat'})),encoding:'utf8',cwd:proj,env:hookEnv(),timeout:20000}));
denied('a record that cannot be written is a fault, answered as one',fullRun,/^Combat Writing seat scope: the hook failed \(ENOSPC\); a seat does nothing the hook cannot judge$/);
check(waiting('sess-full').length===1&&placedSeats('sess-full').length===0&&strays('sess-full').length===0,'after a record that could not be written the start must wait again and nothing else must stand: '+JSON.stringify(kept('sess-full',/./)));
allowed('a full disk: the same seat is placed once the record can be written',as('sess-full','f')('Read',packet2));
// THEN ONCE MORE. A call that waits for its own seat's record looks every 10 ms until half a
// second has passed, and then looks one last time. The state is set by hand: the start stands
// under the seat's spare name and the seat has no record. The stand-in lets the hook look once
// inside the wait and find nothing; then, as the hook checks whether its seat is still taking,
// it writes the seat's record and moves the clock past the half second. No look inside the
// wait is left, so the last look alone can find the record. The stand-in leaves a mark, so an
// allowed read is shown to be the last look's and not a run in which nothing was planted.
var sessL='sess-last', dirL=path.join(data,'seat-scope',sessL);
allowed('the last look: a start goes on record',start(taskText(packet2,answer2),undefined,{session_id:sessL}));
var stL=waiting(sessL)[0]||'start-none-0.json', recL='{}';
try{ recL=fs.readFileSync(path.join(dirL,stL),'utf8'); }catch(e){}
try{ fs.renameSync(path.join(dirL,stL),path.join(dirL,'claim-late-'+stL.slice(6))); }catch(e){}
var lastLook=path.join(tmp,'break-last-look.js'), lastMark=path.join(tmp,'last-look.txt');
fs.writeFileSync(lastLook,'var fs=require("fs"),real=fs.readdirSync,now=Date.now,skew=0,looks=0;\nDate.now=function(){ return now()+skew; };\nfs.readdirSync=function(d){ var out=real.apply(fs,arguments); if(String(d)==='+JSON.stringify(dirL)+'&&++looks===2){ fs.writeFileSync('+JSON.stringify(path.join(dirL,'agent-late.json'))+','+JSON.stringify(recL)+',{flag:"wx"}); skew=600000; fs.appendFileSync('+JSON.stringify(lastMark)+',"planted\\n"); } return out; };\n');
var lastRun=shaped(cp.spawnSync(process.execPath,['-r',lastLook,hook],{input:JSON.stringify(Object.assign({},base,{session_id:sessL,tool_name:'Read',tool_input:{file_path:packet2},agent_id:'late',agent_type:'cw:seat'})),encoding:'utf8',cwd:proj,env:hookEnv(),timeout:20000}));
check(fs.existsSync(lastMark),'the last look: the stand-in never planted the record, so nothing is proved');
allowed('the last look: a record written as the wait ends is found by the look after it',lastRun);
// TWENTY AT A START. One start of a seat handles twenty sessions' folders that have stood their
// 30 days, at the most, and removes the records of each it can; the next start removes up to
// twenty more. A data folder of its own, 23 old sessions: twenty go, then the other three.
var data3=path.join(tmp,'data3'), base3=path.join(data3,'seat-scope');
for(var k=0;k<23;k++){ var od=path.join(base3,'old-'+k); fs.mkdirSync(od,{recursive:true}); fs.writeFileSync(path.join(od,'agent-x.json'),'{}\n'); fs.utimesSync(od,old,old); }
function oldLeft(){ return fs.readdirSync(base3).filter(function(n){ return /^old-/.test(n); }).length; }
allowed('twenty at a start: the first later start',start(taskText(packet2,answer2),undefined,{session_id:'sess-a'},{CLAUDE_PLUGIN_DATA:data3}));
check(oldLeft()===3,'one start must remove the records of twenty old sessions and leave the other three, left '+oldLeft());
allowed('twenty at a start: the next start',start(taskText(packet2,answer2),undefined,{session_id:'sess-b'},{CLAUDE_PLUGIN_DATA:data3}));
check(oldLeft()===0,'the next start must remove the rest, left '+oldLeft());
// THE LIVE PROOF'S FIXTURE (issue 237). tests/seat_scope_live.js is not run by CI, so nothing
// read the run it builds, and a rule the hook gained after the proof was written left the proof
// starting no seat, unseen. The arguments the live proof hands new-run.js are read from its own
// source and the same run is built here: the start the proof asks for, seat-1 with no model
// choice and the task the proof writes, must be one the hook allows. A later rule the fixture
// does not meet fails here.
var liveSrc=fs.readFileSync(path.join(__dirname,'seat_scope_live.js'),'utf8');
var liveArgsText=(/node\('new-run\.js',(\[[^\]]*\])\)/.exec(liveSrc)||[])[1], liveArgs=null;
try{ liveArgs=JSON.parse(String(liveArgsText).replace(/'/g,'"')); }catch(e){}
check(Array.isArray(liveArgs)&&liveArgs.indexOf('--draft')>=0,'the live proof\'s fixture: tests/seat_scope_live.js must hand new-run.js one literal list of arguments this check can read, got '+JSON.stringify(liveArgsText));
if(Array.isArray(liveArgs)){
  var liveProj=path.join(tmp,'live-proj'); fs.mkdirSync(liveProj);
  fs.writeFileSync(path.join(liveProj,'draft.md'),'Dear board,\n\nBuy the company. It is cheap.\n\nYours.\n');
  var liveRun=cp.spawnSync(process.execPath,[path.join(scripts,'new-run.js')].concat(liveArgs),{cwd:liveProj,encoding:'utf8',timeout:20000}).stdout.trim();
  cp.spawnSync(process.execPath,[path.join(scripts,'packet.js'),'--run',liveRun,'--round','01-sparring','--seat','seat-1'],{cwd:liveProj,encoding:'utf8',timeout:20000});
  var livePacket=path.join(liveRun,'rounds','01-sparring','seat-1.packet.md'), liveAnswer=path.join(liveRun,'rounds','01-sparring','seat-1.answer.md');
  check(!!liveRun&&fs.existsSync(livePacket),'the live proof\'s fixture: its arguments must build a run with seat-1\'s packet, got '+JSON.stringify(liveRun));
  var liveStart=start('Packet: '+livePacket+'\nAnswer file: '+liveAnswer+'\nThis is a measurement run.');
  check(liveStart.status===0&&liveStart.out===''&&liveStart.stderr==='','the live proof\'s fixture: the hook must allow the start the live proof asks for (seat-1, no model choice); it refused with: '+JSON.stringify(liveStart.reason||liveStart.out));
  check(/'Packet: '\+packet\+'\\nAnswer file: '\+answer\+'\\n/.test(liveSrc),'the live proof\'s fixture: the task the live proof writes must open with the Packet and Answer file lines the hook reads');
}

var src=fs.readFileSync(hook,'utf8'), code=src.replace(/\/\/[^\n]*/g,'');
check(src.split('\n')[0]==='// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0','seat-scope.js: no Shield header on line 1');
check(!/child_process|\bfetch\(|https?:\/\/|process\.argv/.test(code),'seat-scope.js: must spawn nothing, fetch nothing and read no argument');
check((code.match(/appendFileSync\([^;]*;/g)||[]).length===1&&/appendFileSync\(log,JSON\.stringify\(\{ts:[^;]*event:'seat\.crossed'/.test(code),'seat-scope.js: the one line it adds to a file is seat.crossed, in the run\'s log');
check((code.match(/process\.env\.?[A-Za-z_\[]*/g)||[]).join(',')==='process.env.CLAUDE_PLUGIN_DATA','seat-scope.js: reads one environment variable, CLAUDE_PLUGIN_DATA, once: '+(code.match(/process\.env\.?[A-Za-z_\[]*/g)||[]).join(','));
check((code.match(/require\('[^']+'\)/g)||[]).join(',')==="require('fs'),require('path')",'seat-scope.js: requires fs and path alone');
// THE SENTENCES A FRESH READ CORRECTED. Each said more than the code does, in a comment, a
// refusal, a test's own comment, the plan or the record of the rulings. None may stand in a file
// a reader takes for the current word: every .md and .js file at the root, under docs/, under
// plugins/ and under tests/, the frozen archive of the plan excepted. A comment's line breaks
// and its slashes are dropped before the search, so a sentence wrapped over two lines is found.
// STALE-BEGIN (this block names the sentences, so it is cut from the text searched)
var STALE=[
  ['no new look once','the wait looks one last time after its half second'],
  ['reads and writes nothing','a seat with no record takes a waiting start it names'],
  ['handed no name, uses the draft\'s file name)','a run from a brief alone takes the brief\'s file name'],
  ['else from the draft\'s file name.','a run from a brief alone takes the brief\'s file name'],
  ['stopped between the steps leaves','only a stop before the record is written leaves the seat with none'],
  ['the rest go at the next','the next start removes up to twenty more'],
  [/days past its last start(?! or first call)/,'a seat\'s first call moves the folder\'s time too'],
  ['names a file is answered after that wait','a call that takes a start is answered before the wait'],
  ['every call but one that names a file of a start','a write that names a waiting start\'s packet is refused'],
  ['can quote the first 80 characters','a check\'s reason quotes no word of the answer']
];
// STALE-END
var repoRoot=path.join(__dirname,'..');
function textFiles(dir,deep){
  var out=[];
  fs.readdirSync(dir,{withFileTypes:true}).forEach(function(d){
    var p=path.join(dir,d.name);
    if(d.isDirectory()){ if(deep&&d.name!=='node_modules'&&d.name[0]!=='.')out=out.concat(textFiles(p,true)); }
    else if(d.isFile()&&/\.(md|js)$/.test(d.name)&&d.name!=='PLAN_ARCHIVE.md')out.push(p);
  });
  return out;
}
var searched=textFiles(repoRoot,false).concat(textFiles(path.join(repoRoot,'docs'),true),textFiles(path.join(repoRoot,'plugins'),true),textFiles(path.join(repoRoot,'tests'),true));
check(searched.length>60&&searched.some(function(f){ return path.basename(f)==='PLAN.md'; })&&searched.some(function(f){ return f===hook; }),'the sentences: the search must cover the plan and the hook, got '+searched.length+' files');
searched.forEach(function(f){
  var t=fs.readFileSync(f,'utf8');
  if(f===__filename)t=t.replace(/\/\/ STALE-BEGIN[\s\S]*?\/\/ STALE-END/,'');
  var flat=t.replace(/\n[ \t]*\/\/ ?/g,' ').replace(/\s+/g,' ');
  STALE.forEach(function(s){
    var found=typeof s[0]==='string'?flat.indexOf(s[0])>=0:s[0].test(flat);
    check(!found,path.relative(repoRoot,f)+' still says "'+(typeof s[0]==='string'?s[0]:String(s[0]))+'", where '+s[1]);
  });
});

// AT ONCE. The claim is one rename, so calls that land together cannot share a start. Eight seats
// ask for one waiting packet in the same moment: one is placed. One seat makes two calls in the
// same moment, each naming the packet of a different waiting start: it is placed by one, and the
// other start still waits for its own seat. Run as real processes side by side.
function together(inputs){
  return Promise.all(inputs.map(function(input){ return new Promise(function(done){
    var c=cp.spawn(process.execPath,[hook],{cwd:proj,env:hookEnv(),timeout:20000}), out='';
    c.stdout.on('data',function(d){ out+=d; }); c.on('close',function(status){ done({status:status,out:out.trim()}); });
    c.stdin.end(JSON.stringify(input));
  }); }));
}
function seatInput(session,agent,tool,file){ return {session_id:session,transcript_path:transcript,cwd:proj,hook_event_name:'PreToolUse',tool_name:tool,tool_input:{file_path:file},agent_id:agent,agent_type:'cw:seat'}; }
var rounds=[0,1,2,3,4];
allowed('at once: one start waits for eight seats',start(taskText(packet,answer),'m',{session_id:'sess-eight'}));
rounds.forEach(function(i){
  allowed('at once: seat-1\'s start, pair '+i,start(taskText(packet,answer),'m',{session_id:'sess-pair-'+i}));
  allowed('at once: seat-2\'s start, pair '+i,start(taskText(packet2,answer2),undefined,{session_id:'sess-pair-'+i}));
});
var boths=[0,1,2,3,4,5,6,7,8,9,10,11];
boths.forEach(function(i){ allowed('at once: seat-1\'s start, its own two files, pair '+i,start(taskText(packet,answer),'m',{session_id:'sess-both-'+i})); });
together([0,1,2,3,4,5,6,7].map(function(i){ return seatInput('sess-eight','racer'+i,'Read',packet); })).then(function(rs){
  var let_in=rs.filter(function(r){ return r.status===0&&r.out===''; }).length, refused=rs.filter(function(r){ return r.status===0&&/"permissionDecision":"deny"/.test(r.out); }).length;
  check(let_in===1&&refused===7,'at once: eight seats asked for one waiting packet; one must be placed and seven refused, got '+let_in+' placed and '+refused+' refused');
  check(waiting('sess-eight').length===0&&placedSeats('sess-eight').length===1&&strays('sess-eight').length===0,'at once: one record must stand for the one start, got '+JSON.stringify(kept('sess-eight',/./)));
  return rounds.reduce(function(chain,i){ return chain.then(function(){
    return together([seatInput('sess-pair-'+i,'twin','Read',packet),seatInput('sess-pair-'+i,'twin','Read',packet2)]).then(function(pair){
      var ok=pair.filter(function(r){ return r.status===0&&r.out===''; }).length;
      check(ok===1,'at once, pair '+i+': one seat asked for two waiting packets in the same moment; one call must be allowed, got '+ok);
      check(waiting('sess-pair-'+i).length===1&&placedSeats('sess-pair-'+i).join(',')==='agent-twin.json'&&strays('sess-pair-'+i).length===0,'at once, pair '+i+': the seat must hold one record and the other start must still wait, got '+JSON.stringify(kept('sess-pair-'+i,/./)));
      var left=null; try{ left=JSON.parse(fs.readFileSync(path.join(data,'seat-scope','sess-pair-'+i,waiting('sess-pair-'+i)[0]),'utf8')); }catch(e){}
      var mine=null; try{ mine=JSON.parse(fs.readFileSync(path.join(data,'seat-scope','sess-pair-'+i,'agent-twin.json'),'utf8')); }catch(e){}
      check(!!left&&!!mine&&left.packet!==mine.packet,'at once, pair '+i+': the start still waiting must be the one the seat did not take');
    });
  }); },Promise.resolve());
}).then(function(){
  // One seat, two calls in the same moment, each naming one of ITS OWN two files, the packet and
  // the answer file of one waiting start (a seat sent back opens that way: both files are on
  // disk). One call takes the start; the other must wait for the seat's record and be judged by
  // it, never refused a file that is the seat's own.
  return boths.reduce(function(chain,i){ return chain.then(function(){
    return together([seatInput('sess-both-'+i,'both','Read',packet),seatInput('sess-both-'+i,'both','Read',answer)]).then(function(pair){
      var ok=pair.filter(function(r){ return r.status===0&&r.out===''; }).length;
      check(ok===2,'at once, its own two files, pair '+i+': one seat read its packet and its answer file in the same moment; both are its own and both must be allowed, got '+ok+' allowed: '+pair.map(function(r){ return r.out.slice(0,200); }).join(' | '));
      check(waiting('sess-both-'+i).length===0&&placedSeats('sess-both-'+i).join(',')==='agent-both.json'&&strays('sess-both-'+i).length===0,'at once, its own two files, pair '+i+': the seat must hold the one record and nothing else must stand, got '+JSON.stringify(kept('sess-both-'+i,/./)));
    });
  }); },Promise.resolve());
}).then(function(){
  // The wait itself, with no luck in it. The state a call meets when another call of its seat is
  // taking a start is set by hand: the start under the seat's spare name, no record yet. The
  // hook is started on the seat's read of its packet; 350 ms later this test does what the other
  // call would, writes the seat's record and removes the spare name. The hook must have waited
  // and must allow the read. (On a machine that takes longer than 350 ms to start the hook this
  // check proves nothing and does not fail; the pairs above hold the same thing by another road.)
  var sess='sess-wait', dir=path.join(data,'seat-scope',sess);
  allowed('the wait: a start goes on record',start(taskText(packet,answer),'m',{session_id:sess}));
  var st=waiting(sess)[0]||'start-none-0.json', rec='{}';
  try{ rec=fs.readFileSync(path.join(dir,st),'utf8'); }catch(e){}
  var spare=path.join(dir,'claim-waiter-'+st.slice(6));
  try{ fs.renameSync(path.join(dir,st),spare); }catch(e){}
  var began=Date.now();
  setTimeout(function(){ try{ fs.writeFileSync(path.join(dir,'agent-waiter.json'),rec,{flag:'wx'}); fs.unlinkSync(spare); }catch(e){} },350);
  return together([seatInput(sess,'waiter','Read',packet)]).then(function(rs){
    var took=Date.now()-began;
    check(rs[0].status===0&&rs[0].out==='','the wait: a call that lands while its own seat\'s start is being taken must wait for the seat\'s record and be allowed, got '+rs[0].out.slice(0,220));
    check(took>=340,'the wait: the hook answered in '+took+' ms, before the record was written, so it did not wait');
  });
}).catch(function(e){ failures.push('at once: the check itself failed: '+(e&&e.stack||e)); }).then(function(){
  fs.rmSync(tmp,{recursive:true,force:true});
  failures.forEach(function(f){console.log('FAIL '+f);});
  console.log((failures.length?'seat_scope_check: '+failures.length+' failure(s), ':'seat_scope_check: all passed, ')+passes+' checks');
  process.exit(failures.length?1:0);
});
