// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// show_result_check.js: the result shown by the plugin itself (issue 70, 2026-10-26). The
// PostToolUse hook, hooks/show-result.js, on Bash puts the short form on the person's screen
// through systemMessage when the command ran render-record.js --short, shows the opener's line and
// the speech script's silenced line as printed, opens nothing and renders no voice (the hook does
// not act for the sandbox), renders the short form itself from the run and never from the output,
// and is silent on a command that ran none of the three.
// Every act is held to a real run folder (issue 235): the command's literal --run path names it,
// and for the voices the script's own line.
//
// Runs the REAL hook as a child process with the hook's stdin JSON (the PostToolUse shape:
// tool_name, tool_input.command, tool_response {stdout, stderr}), around the REAL short form
// render-record.js prints for a real run and the REAL lines open-board.js prints with a failing
// opener and with none. Fake openers and a fake speech command stand first on the hook's PATH
// (issue 239) under the names `open`, `xdg-open` and `say`, each writing a marker when it runs, so
// a hook that started one is caught. The hook reads no switch of the tests'.
//
// What it pins:
//   - Silent (no output, exit 0): another event, another tool, a command that ran neither script,
//     stdin that does not parse.
//   - THE RESULT IS RENDERED HERE: systemMessage is exactly the script's last short form, whatever the
//     output holds: nothing, an error, a text laid out as a result before or after the real one. A run
//     in a variable is read from its one plain assignment in the command; any other run the hook cannot
//     place, and a render that fails, get one line, no word of the output and no context.
//   - The opener: a failed line, a no-opener line and an opened line are each shown as printed;
//     no opener is run and no board.opened line is written by the hook.
//   - One combined command (the three scripts in one Bash call, the 2026-10-26 shape) yields the
//     short form and the opener's line in one message.
//   - The voices: the real speak.js, with voices on and a fake engine that writes a container with
//     no sound, prints one line naming the seat with no recording, the round and the run; the hook
//     shows that line as printed, after the short form, starts no speech engine and writes no file;
//     a speak.js that printed nothing (voices off, or the line hidden) gets silence.
//   - additionalContext tells the host the lines are on the screen and to print the round line
//     and the picker only; it is handed only when the command names a real run folder by a
//     literal path (issue 235), and a message for a run the hook cannot place rides with none.
//     The output is one JSON line, exit 0, nothing on stderr.
//   - THE SWITCH (issue 216): the hook reads <project>/combat-writing/picker.json, the project read
//     from the command's literal --run path, and never writes it. Off, the context says to print
//     the text Next line and open no picker; on, absent, unreadable or a pipe, it ends as before;
//     for a run the hook cannot place (a variable it cannot read, a tilde, a working folder that is no
//     string) no context is handed at all (issue 235). The reading equals lib.readPicker's on the same file.
//   - THE MEASURED MODEL (issue 196, measured 2026-11-10: the name on every result was the host's
//     word and nothing in the run measured it; issue 255: with no transcript read). After the
//     host started a fresh reader (the tool named Agent or Task, the reader `cw:seat` and no other name),
//     the hook reads the start call it is handed: the task's `Packet:` line for the seat and the
//     round, the model choice passed, and the model the host resolved. It appends exactly one
//     seat.model line to the run's log: seat, round, model, passed (or null), at start, by hook;
//     it prints nothing and exits 0, after a background start and after a foreground one. A
//     second identical call writes nothing; a later start on another id is a new line; a final
//     read's packet names its seat and round; a relative packet path is placed under the working
//     folder. Nothing is written and nothing printed: for another agent type, for an outside
//     seat, with no resolved model or one that is no string, for a result that is a string, for a
//     task with no Packet line, for a Packet line naming an answer file, a file outside any run
//     or a packet not built, for a line past 4,096 characters or after the part of the task that
//     is read, with no working folder for a relative path, before the tool ran and for another
//     tool. The line carries the listed keys alone and none of the reply, the task or the output
//     file the hook was handed.
//   - NO TRANSCRIPT IS READ (issue 255): with a session layout as the host keeps it, the reader's
//     transcript naming the packet and carrying another id, a check of the reader's answer
//     writes no line, and the start call's line holds the id the start call named and no id a
//     transcript holds. One command carrying a check and the short form yields the message alone.
//   - THE MEASURED MODEL, hardened: a folder with a log, a seats.json and no packet gets no line
//     and the same folder with its packet gets one; a Packet line with spaces around its path
//     reads; twenty Packet lines of spaces between two letters finish within a second; a
//     seats.json over the small cap is passed over; a run whose log is a symbolic link or a hard
//     link, or whose packet is a link, gets no line and nothing is written through the link; a
//     pipe named as seats.json, as the run's log and as the packet each return within a second
//     (the legs are skipped by name where there is no mkfifo); a resolved model holding a line
//     break, a space, an angle bracket or 121 characters is no measurement, an id of the class
//     is taken, a start choice outside it is null with meta false. The source: the id pattern
//     equals lib.js's, the code names no transcript, reads of the start call the reader's type,
//     the task, the model choice and the resolved model alone, every read of a file goes through
//     the one bounded reader, which opens without blocking and reads a regular file alone, and
//     the Packet line is read with no pattern.
//   - THE REAL RUN (issue 235): a command that only mentions a script's name, with a line in its
//     output shaped like the opener's failed line, gets silence; a run in a variable the hook cannot read
//     gets the script's line as printed and no context; a folder that is no run gets no context; a
//     run whose seat answer is a link, symbolic or hard, has no short form rendered again; a
//     silenced opener on a run whose board.html is a link gets no board line; a command continued
//     over two lines with a backslash is one command.
//   - THE SILENCED COMMAND (Part 116): the short form and the board's path shown once; nothing opened.
//   - hooks.json carries two PostToolUse entries, on Bash with a timeout that covers the record's
//     render window and on the tool that starts an agent with a short one; the source has the
//     Shield header, the PROVED_ON constant and the STARTED_READ_ON constant, each on one line of
//     its own and counted, the version on no other line, spawns render-record.js alone and names
//     no opener and no speech script among its spawns.
//
// Run from the repo root:   node tests/show_result_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var plugin=path.join(__dirname,'..','plugins','combat-writing');
var hook=path.join(plugin,'hooks','show-result.js');
var scripts=path.join(plugin,'scripts');
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }

var tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cw-show-'));
var proj=path.join(tmp,'proj'); fs.mkdirSync(proj);
fs.writeFileSync(path.join(proj,'draft.md'),'Dear board, buy the company. The ask lands in the first line.\n');
fs.writeFileSync(path.join(proj,'brief.md'),'CEO. Get a yes.\n');
function node(script,args){ if(script==='packet.js'&&args.indexOf('--session-model')<0)args=args.concat(['--session-model','Test Model']); // the session stays on its model
  return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:proj,encoding:'utf8'}); }
var run=node('new-run.js',['--draft','draft.md','--brief','brief.md','--name','show','--model','Test Model']).stdout.trim();
node('packet.js',['--rate','--run',run,'--round','01-sparring','--seat','seat-1']);
fs.writeFileSync(path.join(run,'rounds','01-sparring','seat-1.answer.md'),'RATING: 8/10\nThe ask lands in the first line.\n');
node('check-answer.js',[path.join(run,'rounds','01-sparring','seat-1.answer.md'),'--run',run]);
var shortForm=node('render-record.js',['--run',run,'--short']).stdout;
var board=path.join(run,'board.html');
node('render-board.js',['--run',run]);
var expected=shortForm.replace(/\n+$/,'');
// The short form as the run stands now (the crew tests below add seats), printed before the hook is called.
function freshShort(){ return node('render-record.js',['--run',run,'--short']).stdout.replace(/\n+$/,''); }
var UNKNOWN='R=$(cat where.txt); '; // a run in a variable the hook cannot read
check(/^\| Seat \|/.test(expected)&&/\n\n\*\*Crew:\*\*/.test(expected)&&/\nSeat key: seat-1 [^\n]+$/.test(expected),'the real short form opens with the scoreboard, carries the Crew line under it and ends with the Seat key line');
var failer=path.join(tmp,'fail.js'); fs.writeFileSync(failer,'process.stderr.write("kLSNoExecutableErr: The executable is missing\\n");process.exit(1);\n');
var failedLine=node('open-board.js',['--run',run,'--opener',process.execPath+' '+failer]).stdout.trim();
var noOpenerLine=node('open-board.js',['--run',run,'--opener',path.join(tmp,'no-such-opener')]).stdout.trim();
var openedLine='Board opened in your browser: '+board;
check(/^Board: .*\(the opener failed: /.test(failedLine)&&/^Board: .*\(no browser opener here: /.test(noOpenerLine),'the real opener lines');
// Fake openers for the hook: one that records its argument and exits 0, one that exits 1 with a reason.
var marker=path.join(tmp,'opened.txt');
var okOpener=path.join(tmp,'ok.js'); fs.writeFileSync(okOpener,'require("fs").appendFileSync('+JSON.stringify(marker)+',process.argv[2]+"\\n");process.exit(0);\n');
var badOpener=path.join(tmp,'bad.js'); fs.writeFileSync(badOpener,'process.stderr.write("no display here\\n");process.exit(1);\n');
function logOf(){ return fs.readFileSync(path.join(run,'log.jsonl'),'utf8').trim().split('\n').map(function(l){return JSON.parse(l);}); }
function opens(){ return fs.existsSync(marker)?fs.readFileSync(marker,'utf8').trim().split('\n').filter(Boolean):[]; }

// The fakes reach the hook and the script it starts the way the real programs do, through the
// PATH. A fake opener is a folder holding it as `open` and `xdg-open`, so the hook finds it on a
// Mac and off one. The fake speech command is a folder holding it as `say`; a call that wants it
// passes WITH_FAKE_SAY, read here and never by the hook, and that child is started as a Mac by
// a file node loads first, so speak.js looks for the engine at all.
function standIn(dir,names,script){
  if(fs.existsSync(dir))return dir;
  fs.mkdirSync(dir);
  names.forEach(function(n){ var f=path.join(dir,n); fs.writeFileSync(f,'#!/bin/sh\nexec '+JSON.stringify(process.execPath)+' '+JSON.stringify(script)+' "$@"\n'); fs.chmodSync(f,0o755); });
  return dir;
}
function openerBin(script){ return standIn(script+'.bin',['open','xdg-open'],script); }
var asMac=path.join(tmp,'as-mac.js'); fs.writeFileSync(asMac,'Object.defineProperty(process,"platform",{value:"darwin"});\n');
function fakeEnv(opener,extra){
  var env=Object.assign({},process.env,extra||{}), front=[];
  if(!(extra&&extra.CW_OPENER))delete env.CW_OPENER;
  if(opener)front.push(openerBin(opener));
  if(env.WITH_FAKE_SAY){ front.push(standIn(path.join(tmp,'say.bin'),['say'],path.join(tmp,'fakesay.js'))); env.NODE_OPTIONS='--require '+JSON.stringify(asMac); }
  delete env.WITH_FAKE_SAY;
  if(front.length)env.PATH=front.concat([process.env.PATH||'']).join(path.delimiter);
  return env;
}
function call(input,opener,extra){
  var env=fakeEnv(opener,extra);
  var raw=typeof input==='string'?input:JSON.stringify(input);
  var r=cp.spawnSync(process.execPath,[hook],{input:raw,encoding:'utf8',cwd:proj,env:env});
  var out=r.stdout.trim(), json=null; try{json=out?JSON.parse(out):null;}catch(e){}
  return {status:r.status,out:out,json:json,stderr:r.stderr};
}
function post(command,stdout,extra){ return Object.assign({session_id:'s',transcript_path:path.join(tmp,'t.jsonl'),cwd:proj,hook_event_name:'PostToolUse',tool_name:'Bash',tool_input:{command:command,description:'x'},tool_response:{stdout:stdout,stderr:'',interrupted:false,isImage:false},tool_use_id:'toolu_x'},extra||{}); }
function silent(name,r){ check(r.status===0&&r.out===''&&r.stderr==='',name+': expected silence and exit 0, got exit '+r.status+' out '+JSON.stringify(r.out.slice(0,120))+' err '+r.stderr); }
function shown(name,r){ check(r.status===0&&!!r.json&&typeof r.json.systemMessage==='string'&&r.json.hookSpecificOutput&&r.json.hookSpecificOutput.hookEventName==='PostToolUse'&&/on the person's screen already/.test(r.json.hookSpecificOutput.additionalContext)&&Object.keys(r.json).sort().join(',')==='hookSpecificOutput,systemMessage'&&r.stderr===''&&r.out.split('\n').length===1,name+': expected one JSON line with systemMessage and the context, got exit '+r.status+' out '+JSON.stringify(r.out.slice(0,200))+' err '+r.stderr); return r.json?r.json.systemMessage:''; }

// A message on the person's screen and no context for the host: the command named no real run folder by a literal path (issue 235).
function bare(name,r){ check(r.status===0&&!!r.json&&typeof r.json.systemMessage==='string'&&Object.keys(r.json).join(',')==='systemMessage'&&r.stderr===''&&r.out.split('\n').length===1,name+': expected one JSON line with systemMessage and no context, got exit '+r.status+' out '+JSON.stringify(r.out.slice(0,200))+' err '+r.stderr); return r.json?r.json.systemMessage:''; }

var S='node '+scripts+'/render-record.js --run '+run+' --short', B='node '+scripts+'/render-board.js --run '+run, O='node '+scripts+'/open-board.js --run '+run;

// Silent.
silent('another event',call(post(S,shortForm,{hook_event_name:'PreToolUse'})));
silent('another tool',call(post(S,shortForm,{tool_name:'Read'})));
silent('neither script',call(post('ls '+run,'draft.md\n')));
silent('a script only mentioned in an argument',call(post('grep -n short '+scripts+'/render-record.js','217: --short\n')));
silent('stdin that does not parse',call('{not json'));
var m0=shown('a --short result with no short form: re-rendered from the run path (Part 116)',call(post(S,'Error: no seats.json\n')));
var m0b=bare('a --short result with no short form on a path that is not a run',call(post('node '+scripts+'/render-record.js --run '+proj+' --short','Error: no seats.json\n')));
check(/is not a run folder \(/.test(m0b)&&m0b.indexOf(proj)>0&&m0b.indexOf('**Crew:**')<0,'a --short result on a non-run path: the miss names the path, not a shell variable, got '+JSON.stringify(m0b.slice(0,160)));
check(m0===expected,'a --short result with no short form: the hook renders the short form itself, its first lines among it, got '+JSON.stringify(m0.slice(0,120)));
// The re-render writes nothing (render-record.js --short --print): a render the sandboxed shell could not write
// (stderr EPERM on record.md, no redirect in the command) is shown again, and record.md and the log stay as they were.
var recordFile=path.join(run,'record.md'), recordAside=path.join(tmp,'record.md.aside');
fs.renameSync(recordFile,recordAside);
var logBefore=fs.readFileSync(path.join(run,'log.jsonl'),'utf8');
var mW=shown('a --short render the shell could not write',call(post(S,'',{tool_response:{stdout:'',stderr:"Error: EPERM: operation not permitted, open '"+recordFile+"'"}})));
check(/^\| Seat \|/.test(mW)&&/\n\*\*Crew:\*\*/.test(mW)&&/\nSeat key: /.test(mW),'a --short render the shell could not write: the short form shown again, got '+JSON.stringify(mW.slice(0,120)));
check(!fs.existsSync(recordFile),'the hook\'s re-render must write no record.md (render-record.js --short --print); it wrote one');
check(fs.readFileSync(path.join(run,'log.jsonl'),'utf8')===logBefore,'the hook\'s re-render must append no log line; the log changed');
fs.renameSync(recordAside,recordFile);
var pr=node('render-record.js',['--run',run,'--short','--print']), logAfterPrint=fs.readFileSync(path.join(run,'log.jsonl'),'utf8');
check(pr.status===0&&/^\| Seat \|/.test(pr.stdout)&&logAfterPrint===logBefore,'render-record.js --short --print: the short form on stdout, exit 0, no log line; got exit '+pr.status);

// The short form.
var m1=shown('the short form',call(post(S,shortForm)));
check(m1===expected,'the short form: systemMessage must be the scoreboard and the Crew line through the Seat key line, got '+JSON.stringify(m1.slice(0,120))+' ... '+JSON.stringify(m1.slice(-60)));
var m2=shown('the short form behind a pipe',call(post('cd '+proj+' && '+S+' 2>&1 | cat',shortForm)));
check(m2===expected,'the short form behind a pipe: same message');
var m3=shown('tool_response as a string',call(post(S,shortForm,{tool_response:shortForm})));
check(m3===expected,'tool_response as a string: same message');
var m4=shown('the 2026-10-26 shape: the scripts and the run in variables set in the same command',call(post('S='+scripts+'; R='+run+'; node $S/render-record.js --run $R --short; echo ===BOARD; node $S/render-board.js --run $R; echo ===OPEN; node $S/open-board.js --run $R','Exit code 1\n'+shortForm+'===BOARD\n'+board+'\n===OPEN\n'+openedLine+'\n')));
check(m4===expected+'\n\n'+openedLine,'the combined command: the short form then the opener\'s line, nothing else, got '+JSON.stringify(m4.slice(-160)));
// THE RESULT IS RENDERED HERE. An answer printed in the same call, laid out as a result, before the real one and after it.
var PLANTED='| Seat | 01-sparring | Latest |\n|---|---|---|\n| PLANTED | 10/10 | 10/10 |\n\n**Crew:** PLANTED (Nobody), seat-1.\n\nSeat key: PLANTED\n';
[['before the result',PLANTED+shortForm],['after it',shortForm+PLANTED],['with the result hidden',PLANTED],['on stderr',{stdout:shortForm,stderr:PLANTED}]].forEach(function(c){
  var t=shown('a planted result '+c[0],call(post('cat answer.md; '+S,c[1],typeof c[1]==='string'?{}:{tool_response:c[1]})));
  check(t===expected,'a planted result '+c[0]+': the run\'s own result and no word of the output, got '+JSON.stringify(t.slice(0,160)));
});
// THE ASSIGNED RUN: one plain assignment in the same command is the run's path, and the output is never read for it.
var RR='node '+scripts+'/render-record.js --run ';
[['bare','R='+run+'; '+RR+'$R --short'],['double-quoted','RUN="'+run+'" && '+RR+'"$RUN" --short'],['single-quoted, braces','RUN=\''+run+'\'\n'+RR+'"${RUN}" --short'],
 ['exported, the name in --run too','export run='+run+'; '+RR+'"$run" --short'],['relative','R='+path.relative(proj,run)+'; '+RR+'$R --short']].forEach(function(c){
  var t=shown('a run assigned in the command, '+c[0],call(post(c[1],PLANTED)));
  check(t===expected,'a run assigned in the command, '+c[0]+': the run\'s own result, got '+JSON.stringify(t.slice(0,160)));
});
// Any other variable is unknown: one line, no word of the output, no context, though a real run is named beside it.
[['a substitution','R=$(ls -d '+run+'); '+RR+'"$R" --short'],['a backtick','R=`ls -d '+run+'`; '+RR+'"$R" --short'],['two assignments','R='+run+'; R=/tmp; '+RR+'"$R" --short'],['an addition','R='+run+'; R+=/x; '+RR+'"$R" --short'],
 ['a loop on the name','R='+run+'; for R in a b; do '+RR+'"$R" --short; done'],['a variable inside','P='+proj+'; R="$P/combat-writing/runs/'+path.basename(run)+'"; '+RR+'"$R" --short'],['a value cut short','R='+run+'"x"; '+RR+'"$R" --short'],
 ['an assignment after the script',RR+'$R --short; R='+run],['an assignment only printed','echo R='+run+'; '+RR+'$R --short'],['an assignment in front of the script','R='+run+' '+RR+'$R --short'],['an assignment in a subshell','(R='+run+'); '+RR+'$R --short'],
 ['an assignment on a condition','if false; then\nR='+run+'\nfi\n'+RR+'$R --short'],['an assignment after a failed command','false && R='+run+'; '+RR+'$R --short'],
 ['no assignment',RR+'"$R" --short'],['a path after the variable','R='+path.dirname(run)+'; '+RR+'"$R/'+path.basename(run)+'" --short']].forEach(function(c){
  var t=bare('a run in a variable, '+c[0],call(post(c[1],PLANTED+shortForm)));
  check(/a shell variable, for one/.test(t)&&/run folder spelled out/.test(t)&&t.indexOf('PLANTED')<0&&t.indexOf('Seat key')<0&&t.split('\n').length===1,'a run in a variable, '+c[0]+': the one line and none of the output, got '+JSON.stringify(t.slice(0,200)));
});
// A render that fails, on a copy of the plugin whose script exits 1 after printing: its line, none of the text, no context.
var broken=path.join(tmp,'broken'); fs.cpSync(plugin,broken,{recursive:true}); fs.writeFileSync(path.join(broken,'scripts','render-record.js'),'process.stdout.write('+JSON.stringify(PLANTED)+');process.exit(1);\n');
var failR=cp.spawnSync(process.execPath,[path.join(broken,'hooks','show-result.js')],{input:JSON.stringify(post(S,shortForm)),encoding:'utf8',cwd:proj}), failJ=JSON.parse(failR.stdout||'{}');
check(failR.status===0&&/could not render this run's result/.test(failJ.systemMessage||'')&&String(failJ.systemMessage).slice(-run.length)===run&&failR.stdout.indexOf('PLANTED')<0&&!failJ.hookSpecificOutput,'a render that fails: the plugin\'s own line with the run folder, and no context, got '+failR.stdout.slice(0,300));

// The opener: every line shown as printed, no opener run, no board.opened line by the hook.
function hookOpened(){ return logOf().filter(function(e){ return e.event==='board.opened'&&e.by==='hook'; }); }
var m5=shown('the opener failed',call(post(O,failedLine+'\n'),okOpener));
check(m5===failedLine,'the opener failed: the line as printed, its path and the command to open it by hand, got '+JSON.stringify(m5));
var askedLine='Board: '+board+' (asked the browser to open it; the opener had not finished after 3000 ms)';
var mA=shown('an opener still running',call(post(O,askedLine+'\n'),okOpener));
check(mA===askedLine,'an opener still running: the asked line as printed, got '+JSON.stringify(mA));
var m7=shown('no opener in the shell',call(post(O,noOpenerLine+'\n'),okOpener));
check(m7===noOpenerLine,'no opener in the shell: the line as printed, got '+JSON.stringify(m7));
var m8=shown('the shell opened it',call(post(O,openedLine+'\n'),okOpener));
check(m8===openedLine,'the shell opened it: the line as printed, got '+JSON.stringify(m8));
var m9=shown('one command, the short form and a failed opener',call(post(S+'; '+B+'; '+O,shortForm+board+'\n'+failedLine+'\n'),okOpener));
check(m9===expected+'\n\n'+failedLine,'one command: the short form then the opener\'s line, got '+JSON.stringify(m9.slice(-160)));
// THE OPENER'S LINE: a line shaped like the opener's that names another file, or names the run's board in no form
// open-board.js prints, is passed over: the opener's own line is shown, or the run's board by the hook's own path.
var decoyFile=path.join(tmp,'decoy-board.html'), decoyOther='Board: '+decoyFile+' (the opener failed: x; open it yourself: y)', decoySame='Board: '+board+' (the opener failed: x; open it yourself: y)';
var mD1=shown('the opener\'s line, then a decoy on another file',call(post(O+'; echo "'+decoyOther+'"',noOpenerLine+'\n'+decoyOther+'\n'),okOpener));
check(mD1===noOpenerLine,'the opener\'s line then a decoy: the opener\'s own line, never the decoy, got '+JSON.stringify(mD1));
var mD2=shown('a decoy on another file alone',call(post(O+'; echo "'+decoyOther+'"',decoyOther+'\n'),okOpener));
check(mD2==='Board: '+board,'a decoy on another file alone: the run\'s board by the hook\'s own path, got '+JSON.stringify(mD2));
var mD3=shown('a line on the run\'s board in no form the opener prints',call(post(O,decoySame+'\n'),okOpener));
check(mD3==='Board: '+board,'a line on the run\'s board whose command does not end on the board: the hook\'s own path, got '+JSON.stringify(mD3));
var mD4=bare('a run named by a shell variable: the opener\'s line, then a decoy',call(post(UNKNOWN+'node '+scripts+'/open-board.js --run $R; echo "'+decoyOther+'"',failedLine+'\n'+decoyOther+'\n'),okOpener));
check(mD4===failedLine,'a run named by a shell variable: the opener\'s own line on a real run\'s board, never the decoy, got '+JSON.stringify(mD4));
// A literal --run the hook cannot place loses no opener's line: a tilde, a backslash-escaped space, a relative path after a cd
// with the hook's working folder elsewhere; the script's own line on a real run's board is shown, as for a shell variable.
[['a tilde','node '+scripts+'/open-board.js --run ~/proj/combat-writing/runs/x',{}],
 ['a backslash-escaped space','node '+scripts+'/open-board.js --run /no\\ such/run',{}],
 ['a relative path after a cd, the hook\'s folder elsewhere','cd '+proj+' && node '+scripts+'/open-board.js --run combat-writing/runs/'+path.basename(run),{cwd:tmp}]].forEach(function(c){
  var r=call(post(c[1],noOpenerLine+'\n',c[2]),okOpener);
  check(r.status===0&&!!r.json&&r.json.systemMessage===noOpenerLine,'a literal --run the hook cannot place ('+c[0]+'): the opener\'s own line is shown, got '+JSON.stringify(r.out.slice(0,200)));
});
silent('a run named by a shell variable and a decoy alone',call(post(UNKNOWN+'node '+scripts+'/open-board.js --run $R; echo "'+decoyOther+'"',decoyOther+'\n'),okOpener));
check(opens().length===0&&hookOpened().length===0,'the opener: the hook opens nothing and logs no board.opened of its own, got '+JSON.stringify(opens())+' and '+JSON.stringify(hookOpened()));

// The voices are gone (the outside rating of 23bf809): a command that names a speech script the plugin no longer
// ships gets nothing from the hook, and the hook starts no engine.
var speakCmd='node '+path.join(scripts,'speak.js')+' --run '+run+' --round 01-sparring';
silent('a command naming a speech script the plugin no longer ships',call(post(speakCmd,'Voices: a line\n'),okOpener));
check(!fs.existsSync(path.join(scripts,'speak.js')),'speak.js is gone from the plugin');

// The hook wrote nothing; the run folder is as the scripts left it.
check(fs.readdirSync(run).sort().join(',')==='board.html,brief.md,draft.md,log.jsonl,record.md,rounds,seats.json','run folder changed by the hook: '+fs.readdirSync(run).sort().join(','));

// hooks.json and the source.
var hooks=JSON.parse(fs.readFileSync(path.join(plugin,'hooks','hooks.json'),'utf8'));
var postEntries=hooks.hooks.PostToolUse||[];
var srcForWait=fs.readFileSync(hook,'utf8');
var recordWait=parseInt((/var RECORD_WAIT_MS=(\d+)/.exec(srcForWait)||[])[1],10);
check(recordWait===15000&&!/RENDER_WAIT_MS|BOARD_WAIT_MS|EXIT_WAIT_MS/.test(srcForWait),'show-result.js: one window, the short form rendered again, 15 s; the render and opener windows are gone, got '+recordWait);
// Each command is one plain node line (the outside rating of 23bf809; tests/no_node_check.js runs them): the filtering
// is the script's own, in Node.
var RESULT_CMD='node "${CLAUDE_PLUGIN_ROOT}/hooks/show-result.js"', START_CMD=RESULT_CMD;
var hookSrc=fs.readFileSync(hook,'utf8');
check(!/SPEAK_RE|speak\\\.js/.test(hookSrc),'show-result.js: the hook acts on no speech script');
check(postEntries.length===2&&postEntries[0].matcher==='Bash'&&postEntries[0].hooks.length===1&&postEntries[0].hooks[0].type==='command'&&postEntries[0].hooks[0].command===RESULT_CMD&&typeof postEntries[0].hooks[0].timeout==='number'&&postEntries[0].hooks[0].timeout*1000>=recordWait+2000&&postEntries[0].hooks[0].timeout<=30,'hooks.json: the first PostToolUse entry is on Bash, runs show-result.js when node is there, and its timeout covers the record\'s render window and no more than 30 s: '+JSON.stringify(postEntries[0]));
// THE MEASURED MODEL (issue 255): the second entry, on the tool that starts an agent by its two names, the same script, a short timeout.
check(postEntries.length===2&&postEntries[1].matcher==='Agent|Task'&&postEntries[1].hooks.length===2&&postEntries[1].hooks[1].command==='node "${CLAUDE_PLUGIN_ROOT}/hooks/seat-scope.js"'&&postEntries[1].hooks[1].timeout<=10&&postEntries[1].hooks[0].type==='command'&&postEntries[1].hooks[0].command===START_CMD&&typeof postEntries[1].hooks[0].timeout==='number'&&postEntries[1].hooks[0].timeout<=10,'hooks.json: the second PostToolUse entry is on Agent|Task, runs show-result.js and then the fence, each with a short timeout: '+JSON.stringify(postEntries[1]));
check(!(hooks.hooks.PreToolUse||[]).some(function(e){return e.matcher==='AskUserQuestion';}),'hooks.json: the refusing hook on AskUserQuestion must be gone');
// THE SILENCED COMMAND (Part 116, issue 179; measured 2026-11-06 on the first round run on cw 0.9.0): the
// host sent the scripts' output to /dev/null and echoed "done". The hook renders the short form again,
// which names the board's path once; it opens nothing and renders no voice. A silenced opener alone
// gets the board's path; a variable the hook cannot read names the miss.
fs.rmSync(marker,{force:true});
var lastShort=freshShort(), quiet=S+' 2>&1 >/dev/null\n'+B+' >/dev/null 2>&1\n'+O+' >/dev/null 2>&1; echo done';
var q1=shown('the silenced command',call(post(quiet,'done\n'),okOpener));
check(q1===lastShort&&q1.split('Board: '+board).length===2,'the silenced command: the short form rendered again, the board\'s path on it once and nothing else, got '+JSON.stringify(q1.slice(-160)));
check(opens().length===0,'the silenced command: nothing opened, got '+opens().length+' open(s)');
var q2=shown('the silenced opener alone',call(post(O+' >/dev/null 2>&1; echo done','done\n'),okOpener));
check(q2==='Board: '+board&&opens().length===0,'the silenced opener alone: the board\'s path, nothing opened, got '+JSON.stringify(q2));
var q3=bare('the silenced command with a shell variable for the run',call(post(UNKNOWN+'S='+scripts+'; node $S/render-record.js --run $R --short >/dev/null 2>&1; node $S/open-board.js --run $R >/dev/null 2>&1; echo done','done\n'),okOpener));
check(/shell variable/.test(q3)&&q3.indexOf('**Crew:**')<0&&opens().length===0,'the silenced command with a variable: the miss is named, nothing rendered, nothing opened, got '+JSON.stringify(q3.slice(0,160)));

// THE MEASURED MODEL (issue 196; with no transcript read since issue 255). The model a fresh
// reader started on is the one the host resolved when it started the reader, and the host hands
// it to a PostToolUse hook on the tool that starts an agent: tool_response.resolvedModel, beside
// the task in tool_input.prompt and the model choice in tool_input.model (the shapes below were
// read from a real session, a background start and a foreground one). A second run, two fresh
// readers and one outside seat. Invented ids only.
var runM=node('new-run.js',['--draft','draft.md','--brief','brief.md','--name','measured','--session-model','Test Session Model','--model-2','Test Model B']).stdout.trim();
var seatsFileM=path.join(runM,'seats.json'), sjM=JSON.parse(fs.readFileSync(seatsFileM,'utf8'));
sjM.seats.push({id:'seat-3',model:'outside-test',company:'Example',provider:'test-fixture',source:'test fixture: an outside seat as the add-on would register it'});
fs.writeFileSync(seatsFileM,JSON.stringify(sjM,null,2)+'\n');
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--rate','--run',runM,'--round','01-sparring','--seat',s]); });
function packetM(round,seat,kind){ return path.join(runM,'rounds',round,seat+(kind?'.'+kind:'')+'.packet.md'); }
function answerM(round,seat,kind){ return path.join(runM,'rounds',round,seat+(kind?'.'+kind:'')+'.answer.md'); }
['seat-1','seat-2','seat-3'].forEach(function(s){ fs.writeFileSync(answerM('01-sparring',s),'RATING: 8/10\nThe ask lands in the first line.\n'); });
function taskFor(packet,answer){ return 'Packet: '+packet+'\nAnswer file: '+answer+'\nRead the packet, write your answer to the answer file, reply with one line.'; }
var SECRET='A reply the hook never keeps.', TASK_WORDS='reply with one line';
// What the host hands the hook after it started an agent: in the background (the skills' way), or in the foreground when o.foreground.
function startIn(packet,answer,model,o){
  o=o||{};
  var ti={description:'seat',prompt:o.prompt!==undefined?o.prompt:taskFor(packet,answer),subagent_type:o.type||'cw:seat',run_in_background:!o.foreground};
  if(o.passed!==undefined)ti.model=o.passed;
  var tr=o.foreground?{status:'completed',prompt:ti.prompt,agentId:'a1',agentType:ti.subagent_type,toolsUsed:['Read','Write'],content:[{type:'text',text:SECRET}],resolvedModel:model,totalDurationMs:6410,totalTokens:6895,totalToolUseCount:2,canContinueAgent:true}
    :{isAsync:true,status:'async_launched',agentId:'a1',description:'seat',resolvedModel:model,prompt:ti.prompt,outputFile:path.join(tmp,'a1.output'),canReadOutputFile:true,canContinueAgent:true};
  if(o.response!==undefined)tr=o.response;
  var input={session_id:'s',transcript_path:path.join(tmp,'t.jsonl'),cwd:proj,permission_mode:'default',hook_event_name:o.event||'PostToolUse',tool_name:o.tool||'Agent',tool_input:ti,tool_response:tr,tool_use_id:'toolu_x',duration_ms:12};
  if(o.cwd!==undefined)input.cwd=o.cwd;
  return input;
}
function linesOf(runDir){ return fs.readFileSync(path.join(runDir,'log.jsonl'),'utf8').split('\n').filter(Boolean).map(function(l){ try{ return JSON.parse(l); }catch(e){ return {}; } }).filter(function(e){ return e.event==='seat.model'; }); }
function measuredM(){ return linesOf(runM); }
function mute(name,r,lines){ check(r.status===0&&r.out===''&&r.stderr===''&&measuredM().length===lines,name+': expected no output, exit 0 and '+lines+' seat.model line(s), got exit '+r.status+' out '+JSON.stringify(r.out.slice(0,160))+' err '+r.stderr.slice(0,160)+' lines '+measuredM().length); }
var P1=packetM('01-sparring','seat-1'), A1=answerM('01-sparring','seat-1'), P2=packetM('01-sparring','seat-2'), A2=answerM('01-sparring','seat-2');
// seat-1, a background start, no model passed: one line, and nothing on the screen.
mute('measured: seat-1 started in the background, no model passed',call(startIn(P1,A1,'test-id-1')),1);
var l1=measuredM()[0]||{};
check(l1.seat==='seat-1'&&l1.round==='01-sparring'&&l1.model==='test-id-1'&&l1.passed===null&&l1.at==='start'&&l1.by==='hook'&&typeof l1.ts==='string'&&!isNaN(new Date(l1.ts)),'measured: the line names the seat, the round, the model the host resolved, that none was passed, that it was read at the start, and the hook; got '+JSON.stringify(l1));
check(Object.keys(l1).sort().join(',')==='at,by,event,model,passed,read,round,seat,ts','measured: the line carries the listed keys alone (no session, no list of ids, no text), got '+Object.keys(l1).sort().join(','));
// The same start again: nothing is written twice.
mute('measured: the same start a second time',call(startIn(P1,A1,'test-id-1')),1);
// seat-2, a foreground start with a model passed: the reply the host hands back is never kept.
mute('measured: seat-2 started in the foreground, a model passed',call(startIn(P2,A2,'test-id-2',{foreground:true,passed:'test-b'})),2);
var l2=measuredM()[1]||{}, logTextM=fs.readFileSync(path.join(runM,'log.jsonl'),'utf8');
check(l2.seat==='seat-2'&&l2.model==='test-id-2'&&l2.passed==='test-b'&&l2.at==='start','measured: the model passed at the start is on the line beside the one resolved, got '+JSON.stringify(l2));
check(logTextM.indexOf(SECRET)<0&&logTextM.indexOf(TASK_WORDS)<0&&logTextM.indexOf('a1.output')<0,'measured: the log holds none of the reply, the task or the output file the hook was handed');
// The tool by its earlier name; the reader by its one name, `cw:seat`: an agent named `seat` is the
// person's own and is never measured (issue 261). A later start of the same seat on another id is a new line.
node('packet.js',['--run',runM,'--round','02-battle','--seat','seat-1']);
mute('measured: an agent of the person\'s own named seat, on the same task, is not the plugin\'s reader',call(startIn(packetM('02-battle','seat-1'),answerM('02-battle','seat-1'),'test-id-1',{type:'seat'})),2);
mute('measured: the tool named Task',call(startIn(packetM('02-battle','seat-1'),answerM('02-battle','seat-1'),'test-id-1',{tool:'Task'})),3);
check((measuredM()[2]||{}).round==='02-battle','measured: the round comes from the packet\'s place in the run, got '+JSON.stringify(measuredM()[2]));
mute('measured: the same seat started again on another id',call(startIn(packetM('02-battle','seat-1'),answerM('02-battle','seat-1'),'test-id-6')),4);
check((measuredM()[3]||{}).model==='test-id-6','measured: a later start on another id is a new line, the latest standing, got '+JSON.stringify(measuredM()[3]));
// A final read's packet has its own name: the seat and the round are read from it all the same.
fs.mkdirSync(path.join(runM,'rounds','03-final'),{recursive:true}); fs.writeFileSync(packetM('03-final','seat-2','redflag'),'a packet\n');
mute('measured: a final read\'s packet',call(startIn(packetM('03-final','seat-2','redflag'),answerM('03-final','seat-2','redflag'),'test-id-2',{passed:'test-b'})),5);
check((measuredM()[4]||{}).seat==='seat-2'&&(measuredM()[4]||{}).round==='03-final','measured: a final read\'s packet names its seat and round, got '+JSON.stringify(measuredM()[4]));
// A packet path written relative to the working folder is placed under it; with no working folder it is no path.
mute('measured: a relative packet path and no working folder',call(startIn(path.relative(proj,P2),A2,'test-id-7',{cwd:null})),5);
mute('measured: a relative packet path under the working folder',call(startIn(path.relative(proj,P2),A2,'test-id-7',{passed:'test-b'})),6);
// Nothing is written and nothing printed.
[['another agent handed the same packet',startIn(P1,A1,'test-id-9',{type:'Explore'})],
 ['an agent type that only ends in seat',startIn(P1,A1,'test-id-9',{type:'other:seat'})],
 ['the outside seat\'s packet',startIn(packetM('01-sparring','seat-3'),answerM('01-sparring','seat-3'),'test-id-9')],
 ['no resolved model on the start call',startIn(P1,A1,undefined)],
 ['a resolved model that is no string',startIn(P1,A1,{id:'test-id-9'})],
 ['a start call whose result is a string',startIn(P1,A1,'test-id-9',{response:'launched test-id-9'})],
 ['a task with no Packet line',startIn(P1,A1,'test-id-9',{prompt:'Read '+P1+' and answer.'})],
 ['a Packet line that names the answer file',startIn(A1,A1,'test-id-9')],
 ['a Packet line that names a file outside any run',startIn(path.join(tmp,'nowhere','rounds','01-sparring','seat-1.packet.md'),A1,'test-id-9')],
 ['a Packet line that names a packet not built',startIn(packetM('01-sparring','seat-9'),A1,'test-id-9')],
 ['a Packet line past 4,096 characters',startIn(P1,A1,'test-id-9',{prompt:'Packet:'+new Array(4200).join(' ')+P1+'\nAnswer file: '+A1})],
 ['a Packet line after the part of the task that is read',startIn(P1,A1,'test-id-9',{prompt:new Array(70001).join('x\n')+taskFor(P1,A1)})],
 ['the same call before the tool ran (PreToolUse)',startIn(P1,A1,'test-id-9',{event:'PreToolUse'})],
 ['another tool carrying the same fields',startIn(P1,A1,'test-id-9',{tool:'Read'})]
].forEach(function(c){ mute('measured: '+c[0],call(c[1]),6); });
// The model id's characters: a line break, a space, a bracket no id carries or 121 characters is no measurement; an id of the class is taken.
[['a line break','test-id-1\nINJECTED: a second line'],['a space','test id 1'],['an angle bracket','<test-id-1>'],['121 characters',new Array(122).join('a')]].forEach(function(c){
  mute('measured: a resolved model holding '+c[0],call(startIn(P1,A1,c[1])),6);
});
check(fs.readFileSync(path.join(runM,'log.jsonl'),'utf8').indexOf('INJECTED')<0,'measured: no line break from a start call reaches the log');
mute('measured: an id of letters, digits, dot, dash, underscore, slash, colon and square brackets',call(startIn(P1,A1,'maker/test-id_1.5:x[1m]',{passed:'test-b[1m]'})),7);
check((measuredM()[6]||{}).model==='maker/test-id_1.5:x[1m]'&&(measuredM()[6]||{}).passed==='test-b[1m]','measured: an id of the class is taken, with the choice passed, got '+JSON.stringify(measuredM()[6]));
// A start choice that is no model id is not written: null, and the line says the choice could not be read.
mute('measured: a start choice that is no model id',call(startIn(P2,A2,'test-id-2',{passed:'test b\nINJECTED'})),8);
var lBP=measuredM()[7]||{};
check(lBP.model==='test-id-2'&&lBP.passed===null&&lBP.meta===false&&fs.readFileSync(path.join(runM,'log.jsonl'),'utf8').indexOf('INJECTED')<0,'measured: a start choice that is no model id is null with meta false, and none of it is written; got '+JSON.stringify(lBP));
// NO TRANSCRIPT IS READ (issue 255). A session layout as the host keeps it, the reader's transcript naming this very packet and
// carrying another id, and a check of the reader's answer, the moment the hook once read it: nothing is written, and the
// files are never opened (each is a folder's worth of proof: a transcript that is a pipe would hold a reader for the whole wait).
var hostDir=path.join(tmp,'host'), SID='sess-1', sessionFile=path.join(hostDir,SID+'.jsonl'), agentsDir=path.join(hostDir,SID,'subagents');
fs.mkdirSync(agentsDir,{recursive:true});
function rec(type,extra,message){ return JSON.stringify(Object.assign({type:type,timestamp:'2026-11-10T14:00:00.000Z'},extra,{message:message})); }
fs.writeFileSync(sessionFile,[rec('user',{},{role:'user',content:'spar this'}),rec('assistant',{},{role:'assistant',model:'test-id-8',content:[{type:'text',text:SECRET}]})].join('\n')+'\n');
fs.writeFileSync(path.join(agentsDir,'agent-a.jsonl'),[rec('user',{isSidechain:true},{role:'user',content:taskFor(packetM('01-sparring','seat-1'),A1)}),rec('assistant',{isSidechain:true},{role:'assistant',model:'test-id-9',content:[{type:'text',text:SECRET}]})].join('\n')+'\n');
fs.writeFileSync(path.join(agentsDir,'agent-a.meta.json'),JSON.stringify({agentType:'cw:seat',model:'test-b'}));
var checkIn=post('node '+scripts+'/check-answer.js '+A1+' --run '+runM,'seat-1 finished round 01-sparring: OK rating 8/10, 9 words\n{}\n',{session_id:SID,transcript_path:sessionFile});
mute('no transcript is read: a check of the reader\'s answer, its transcript beside the session\'s',call(checkIn),8);
mute('no transcript is read: the start call, the same session folder named',call(Object.assign(startIn(P1,A1,'test-id-1'),{session_id:SID,transcript_path:sessionFile})),9);
check((measuredM()[8]||{}).model==='test-id-1'&&JSON.stringify(measuredM()).indexOf('test-id-9')<0&&JSON.stringify(measuredM()).indexOf('test-id-8')<0,'no transcript is read: the line holds the model the start call named, and no id a transcript holds; got '+JSON.stringify(measuredM().slice(-1)));
// One command carrying a check and the short form yields the message and no line.
var shortM=node('render-record.js',['--run',runM,'--short']).stdout;
var mm=shown('measured: a check and the short form in one command',call(post('node '+scripts+'/check-answer.js '+A1+' --run '+runM+'; node '+scripts+'/render-record.js --run '+runM+' --short',shortM,{session_id:SID,transcript_path:sessionFile})));
check(mm===shortM.replace(/\n+$/,'')&&measuredM().length===9,'measured: a check and the short form in one command give the short form alone and write no line, got '+measuredM().length+' line(s)');

// THE MEASURED MODEL, hardened: the run the task names is held to THE REAL RUN before a line is written to its log, every
// read is bounded and refuses what is no regular file, and the Packet line is read without a backtracking pattern.
// The hook after a start call, timed, killed when it has not returned within the limit.
function timed(input,limitMs){
  var t0=Date.now(), r=cp.spawnSync(process.execPath,[hook],{input:JSON.stringify(input),encoding:'utf8',cwd:proj,timeout:limitMs,killSignal:'SIGKILL'});
  return {status:r.status,out:String(r.stdout||''),err:String(r.stderr||''),ms:Date.now()-t0};
}
function swift(name,r,limitMs){ check(r.status===0&&r.out===''&&r.err===''&&r.ms<limitMs,name+': expected exit 0, no output and under '+limitMs+' ms, got exit '+r.status+' in '+r.ms+' ms, out '+JSON.stringify(r.out.slice(0,120))); }
// A hand-made folder shaped like a run: a log, a seats.json holding seat-1, the answer file, and the packet when asked.
function handRun(name,withPacket){
  var dir=path.join(tmp,name), round=path.join(dir,'rounds','01-sparring'); fs.mkdirSync(round,{recursive:true});
  fs.writeFileSync(path.join(dir,'log.jsonl'),JSON.stringify({ts:new Date().toISOString(),event:'run.created'})+'\n');
  fs.writeFileSync(path.join(dir,'seats.json'),JSON.stringify({seats:[{id:'seat-1',model:'Test Session Model',company:'Anthropic',start:'session'}]}));
  fs.writeFileSync(path.join(round,'seat-1.answer.md'),'an answer\n');
  if(withPacket)fs.writeFileSync(path.join(round,'seat-1.packet.md'),'a packet\n');
  return {dir:dir,packet:path.join(round,'seat-1.packet.md'),answer:path.join(round,'seat-1.answer.md')};
}
function started(h,model,o){ return timed(startIn(h.packet,h.answer,model===undefined?'test-id-1':model,o),5000); }
var LIMIT=1000;
// A folder with a log, a seats.json and no packet is no run of the seat's; the same folder with its packet is.
var noPacket=handRun('no-packet',false);
swift('measured: a folder with a log, a seats.json and no packet',started(noPacket),LIMIT);
check(linesOf(noPacket.dir).length===0,'measured: a folder with no packet gets no line, got '+JSON.stringify(linesOf(noPacket.dir)));
var withPacket=handRun('with-packet',true);
swift('measured: the same folder with its packet',started(withPacket),LIMIT);
check(linesOf(withPacket.dir).length===1&&linesOf(withPacket.dir)[0].model==='test-id-1','measured: the same folder with its packet is measured, got '+JSON.stringify(linesOf(withPacket.dir)));
// A Packet line with spaces before the path and after it still reads.
var trimRun=handRun('trim',true);
timed(startIn(trimRun.packet,trimRun.answer,'test-id-1',{prompt:'Packet:  \t'+trimRun.packet+' \t \r\nAnswer file: '+trimRun.answer}),5000);
check(linesOf(trimRun.dir).length===1,'measured: a Packet line with spaces around its path reads');
// The task, linear: twenty Packet lines of 3,000 spaces between two letters, is no path and costs no time.
var longRun=handRun('long-line',true), spaces=new Array(3001).join(' '), longLines=[]; for(var li=0;li<20;li++)longLines.push('Packet:x'+spaces+'y');
swift('measured: twenty Packet lines of spaces between two letters',timed(startIn(longRun.packet,longRun.answer,'test-id-1',{prompt:longLines.join('\n')+'\n'+taskFor(longRun.packet,longRun.answer)}),5000),LIMIT);
check(linesOf(longRun.dir).length===0,'measured: the first Packet line is the one read, and one that is no path means no line, got '+JSON.stringify(linesOf(longRun.dir)));
// A seats.json over the small cap is passed over; a run whose log is a link, or a hard link, is no run and nothing is written through it.
var bigSeats=handRun('big-seats',true); fs.writeFileSync(path.join(bigSeats.dir,'seats.json'),JSON.stringify({seats:[{id:'seat-1',model:'Test Session Model',company:'Anthropic',start:'session'}],pad:new Array(70000).join('x')}));
swift('measured: a seats.json over the small cap',started(bigSeats),LIMIT);
check(linesOf(bigSeats.dir).length===0,'measured: a seats.json over the small cap: nothing is written');
var outsideLog=path.join(tmp,'outside-log.jsonl'); fs.writeFileSync(outsideLog,'KEEP\n');
var linkLog=handRun('link-log',true); fs.rmSync(path.join(linkLog.dir,'log.jsonl')); fs.symlinkSync(outsideLog,path.join(linkLog.dir,'log.jsonl'));
swift('measured: a run whose log is a symbolic link',started(linkLog),LIMIT);
var hardLog=handRun('hard-log',true); fs.rmSync(path.join(hardLog.dir,'log.jsonl')); var hardOk=true; try{ fs.linkSync(outsideLog,path.join(hardLog.dir,'log.jsonl')); }catch(e){ hardOk=false; }
if(hardOk)swift('measured: a run whose log is a hard link',started(hardLog),LIMIT);
check(fs.readFileSync(outsideLog,'utf8')==='KEEP\n','measured: a run whose log.jsonl is a link is no run, and no line is written through the link; the file it names holds '+JSON.stringify(fs.readFileSync(outsideLog,'utf8').slice(0,120)));
var linkPacket=handRun('link-packet',false); fs.symlinkSync(outsideLog,linkPacket.packet);
swift('measured: a packet that is a link',started(linkPacket),LIMIT);
check(linesOf(linkPacket.dir).length===0,'measured: a run that holds a link gets no line');
// A pipe where a file is expected would hold an unguarded read until the hook's timeout.
var fifoProbe=path.join(tmp,'probe.fifo'), haveFifo=cp.spawnSync('mkfifo',[fifoProbe]).status===0;
function fifo(p){ fs.rmSync(p,{force:true}); return cp.spawnSync('mkfifo',[p]).status===0; }
if(!haveFifo)console.log('skip measured: the pipe legs (no mkfifo on this platform)');
else{
  var pipeSeats=handRun('pipe-seats',true); fifo(path.join(pipeSeats.dir,'seats.json'));
  swift('measured: a pipe named seats.json',started(pipeSeats),LIMIT);
  var pipeLog=handRun('pipe-log',true); fifo(path.join(pipeLog.dir,'log.jsonl'));
  swift('measured: a pipe named log.jsonl',started(pipeLog),LIMIT);
  var pipePacket=handRun('pipe-packet',false); fifo(pipePacket.packet);
  swift('measured: a pipe named as the packet',started(pipePacket),LIMIT);
}

var src=fs.readFileSync(hook,'utf8');
check(src.split('\n')[0]==='// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0','show-result.js: no Shield header on line 1');
check(!/writeFileSync|mkdirSync|\bfetch\(|https?:\/\/|execSync|execFile|cp\.exec\b|\bshell\s*:\s*true/.test(src.replace(/\/\/[^\n]*/g,'')),'show-result.js: must write no file but the log line, fetch nothing, run no shell');
check(!/process\.env/.test(src.replace(/\/\/[^\n]*/g,'')),'show-result.js: the code reads the environment; it reads none, and the tests reach it through the PATH alone, got '+(src.match(/process\.env\.[A-Z_]+/g)||[]).join(','));
// THE TESTS' SWITCH IS GONE (issue 239), and so is the opener. A program named by CW_OPENER never
// runs, and neither does the opener the PATH holds: the hook starts no opener at all.
var plantedMark=path.join(tmp,'planted-ran.txt');
var planted=path.join(tmp,'planted.js'); fs.writeFileSync(planted,'require("fs").appendFileSync('+JSON.stringify(plantedMark)+',"ran\\n");process.exit(0);\n');
var sw=shown('the tests\' switch: CW_OPENER names a program',call(post('node '+scripts+'/open-board.js --run '+run,failedLine+'\n'),okOpener,{CW_OPENER:process.execPath+' '+planted}));
check(!fs.existsSync(plantedMark),'the tests\' switch: the program CW_OPENER names was run by the hook');
check(sw===failedLine&&opens().length===0,'the tests\' switch: the line as printed and no opener run, got '+JSON.stringify(sw)+' and '+opens().length+' open(s)');
var provedOn=(/^var PROVED_ON='([^']+)';$/m.exec(src)||[])[1];
// PROVED_ON and STARTED_READ_ON may name one version (tests/proved_check.js holds both to the live proofs' record); no other
// line of the hook carries a copy of it, and each of the two constants stands on one line: the lines are counted, so a
// second line of either constant is a copy too.
check(typeof provedOn==='string'&&/^\d+\.\d+\.\d+$/.test(provedOn)&&src.split(/^var PROVED_ON='/m).length===2&&src.split(/^var STARTED_READ_ON='/m).length===2&&src.replace(/^var (PROVED_ON|STARTED_READ_ON)='[^']*';$/mg,'').split(provedOn).length===1,'show-result.js: PROVED_ON and STARTED_READ_ON must each be one constant on one line, the version on no line but those two, got '+provedOn+', '+(src.split(/^var PROVED_ON='/m).length-1)+' PROVED_ON line(s) and '+(src.split(/^var STARTED_READ_ON='/m).length-1)+' STARTED_READ_ON line(s)');
// THE MEASURED MODEL in the source (issue 255): no transcript is named or opened, the hook reads of the start call the
// reader's type, the task's opening, the model choice and the resolved model and no other field, the bounds are named,
// no file is required but fs, path and child_process, and no model name is in the code.
var codeOnly=src.replace(/\/\/[^\n]*/g,'');
check(!/transcript|subagents|isSidechain|\.meta\.json|agent-\[|MODEL_READ_ON/.test(codeOnly),'show-result.js: the code names a transcript, the session\'s agents folder, a meta file or the versions a transcript shape was read on; the hook reads none: '+(codeOnly.match(/transcript\w*|subagents|isSidechain|\.meta\.json|MODEL_READ_ON/g)||[]).join(', '));
check(!/MODEL_READ_ON/.test(src)&&['transcriptOf','modelsOf','sessionModelOf','measureSeats','taskOf','checksOf'].every(function(n){ return src.indexOf('function '+n+'(')<0; })&&!/CHECK_RE|check-answer/.test(codeOnly),'show-result.js: the transcript readers and the read after a check are gone (transcriptOf, modelsOf, sessionModelOf, measureSeats, taskOf, checksOf, CHECK_RE)');
var respFields=(codeOnly.match(/tool_response\.[A-Za-z_]+|\btr\.[A-Za-z_]+/g)||[]).filter(function(v,i,a){ return a.indexOf(v)===i; }).sort();
check(respFields.join(',')==='tr.resolvedModel','show-result.js: of what the start call returned the hook reads the resolved model alone (never the reply, the output file or the counts), got '+respFields.join(','));
var inFields=(codeOnly.match(/\bti\.[A-Za-z_]+/g)||[]).filter(function(v,i,a){ return a.indexOf(v)===i; }).sort();
check(inFields.join(',')==='ti.model,ti.prompt,ti.subagent_type','show-result.js: of what the start call was sent the hook reads the reader\'s type, the task and the model choice alone, got '+inFields.join(','));
check((src.match(/require\('[^']+'\)/g)||[]).join(',')==="require('fs'),require('path'),require('child_process')",'show-result.js: requires fs, path and child_process alone, got '+(src.match(/require\('[^']+'\)/g)||[]).join(','));
check(!/claude-(?!plugin)|\b(opus|sonnet|haiku|fable)\b/i.test(src.replace(/\/\/.*$/gm,'')),'show-result.js: no model name in the code');
// Hardened: every function of the measurement reads through the one reader, which opens without blocking and reads a regular file alone.
function bodyOf(n){ return (new RegExp('\\nfunction '+n+'\\([\\s\\S]*?\\n}\\n').exec(src)||[''])[0]; }
var measuring=['smallJson','seatOfTask','packetLineOf','measureStart'].map(bodyOf);
check(measuring.every(function(body){ return body.length>0&&!/readFileSync/.test(body); }),'show-result.js: no function of the measurement reads a file whole (smallJson, seatOfTask, packetLineOf, measureStart)');
check(/fstatSync\(fd\)/.test(bodyOf('bytesOf'))&&/isFile\(\)/.test(bodyOf('bytesOf'))&&/openSync\(file,OPEN_FLAGS\)/.test(bodyOf('bytesOf'))&&/^var OPEN_FLAGS=fs\.constants\.O_RDONLY\|\(fs\.constants\.O_NONBLOCK\|\|0\);$/m.test(src),'show-result.js: the bounded reader opens without blocking and reads a regular file alone');
check(bodyOf('packetLineOf').length>0&&!/\.exec\(|\.match\(|\.replace\(|RegExp|\/\^/.test(bodyOf('packetLineOf'))&&!/Packet:\[ /.test(src.replace(/\/\/.*$/gm,'')),'show-result.js: the Packet line is read by splitting and trimming, with no pattern');
var caps=/TASK_CHARS=(\d+), SMALL_BYTES=(\d+), LOG_BYTES=(\d+), PACKET_LINE_MAX=(\d+)/.exec(src)||[];
check(+caps[1]>0&&+caps[1]<=65536&&+caps[2]>0&&+caps[2]<=65536&&+caps[3]>0&&+caps[3]<=8388608&&+caps[4]>0&&+caps[4]<=4096,'show-result.js: the task\'s opening, the small files, the log and the Packet line are capped, got '+caps.slice(1).join(', '));
var idRe=(/^var MODEL_ID_RE=(\/.*\/);$/m.exec(src)||[])[1], libRe=(/^var MODEL_ID_RE=(\/.*\/);$/m.exec(fs.readFileSync(path.join(scripts,'lib.js'),'utf8'))||[])[1];
check(typeof idRe==='string'&&idRe===libRe,'show-result.js: the model id pattern equals lib.js\'s, got '+idRe+' and '+libRe);
var idTest=idRe?new RegExp(idRe.slice(1,-1)):/$^/;
check(['test-id-0','test-id-9','maker/name-1.5:x[1m]_y',new Array(121).join('a')].every(function(s){ return idTest.test(s); })&&['','a b','a\nb','a\tb','<synthetic>','a"b','a\u0007b',new Array(122).join('a')].every(function(s){ return !idTest.test(s); }),'show-result.js: the model id pattern takes letters, digits, dot, dash, underscore, slash, colon and square brackets up to 120 and nothing else');

// THE SWITCH (issue 216): the hook reads the project's picker.json and ends its context to match.
// With the picker on, or where the hook cannot place the project, the context ends as it always
// has, "then open the Next picker."; with the picker off it says to print the text Next line and
// open no picker, so nothing the plugin hands the host after a round says to open one there.
var libP=require(path.join(scripts,'lib.js'));
var pickerFile=path.join(proj,'combat-writing','picker.json');
var ON_TAIL='print one line naming the round just run, then open the Next picker.';
function ctxOf(r){ return r.json&&r.json.hookSpecificOutput?String(r.json.hookSpecificOutput.additionalContext||''):''; }
function isOn(r){ var c=ctxOf(r); return c.slice(-ON_TAIL.length)===ON_TAIL&&!/open no picker/.test(c); }
function isOff(r){ var c=ctxOf(r); return /print one line naming the round just run, then the text Next line/.test(c)&&/open no picker/.test(c)&&!/open the Next picker/.test(c)&&/combat-writing\/picker\.json/.test(c)&&/picker\.js --run <folder>/.test(c); }
fs.rmSync(pickerFile,{force:true});
var swOn=call(post(S,freshShort()+'\n'));
shown('the switch, no file',swOn);
check(isOn(swOn)&&libP.readPicker(proj).off===false,'the switch, no file: the context must end "'+ON_TAIL+'"; got '+JSON.stringify(ctxOf(swOn).slice(-120)));
var offRun=node('picker.js',['--run',run,'--off']);
check(offRun.status===0&&fs.existsSync(pickerFile)&&libP.readPicker(proj).off===true,'the switch: picker.js --off must write the project file; got '+offRun.stdout+offRun.stderr);
var keptBytes=fs.existsSync(pickerFile)?fs.readFileSync(pickerFile,'utf8'):'';
var swOff=call(post(S,freshShort()+'\n'));
shown('the switch, off',swOff);
check(isOff(swOff),'the switch, off: the context must say the text Next line, "open no picker", the file and picker.js --run <folder>, and never "open the Next picker"; got '+JSON.stringify(ctxOf(swOff).slice(-260)));
check(swOff.json&&swOff.json.systemMessage===freshShort(),'the switch, off: the short form on the screen is unchanged');
// The opener's line alone, in the same project, carries the same context.
var swOffOpener=call(post(O,failedLine+'\n'),okOpener);
check(isOff(swOffOpener),'the switch, off, the opener alone: the context must be the off one; got '+JSON.stringify(ctxOf(swOffOpener).slice(-160)));
// A run named by a shell variable: the hook cannot place the run, so it hands no context (issue 235; it handed the default line before).
var swVar=call(post('node '+scripts+'/render-record.js --run $R --short',freshShort()+'\n'));
check(/run folder spelled out/.test(bare('the switch, off, a shell variable for the run',swVar))&&ctxOf(swVar)==='','the switch, off, a shell variable for the run: the miss and no context; got '+JSON.stringify(ctxOf(swVar).slice(-120)));
// A run written with a tilde: the shell expands it for the script, the hook cannot (issue 220).
var swTilde=call(post('node '+scripts+'/render-record.js --run ~/combat-writing/runs/'+path.basename(run)+' --short',freshShort()+'\n'));
check(/is not a run folder \(/.test(bare('the switch, off, a tilde in the run path',swTilde))&&ctxOf(swTilde)==='','the switch, off, a tilde in the run path: the hook cannot place the run and hands no context (issue 235); got '+JSON.stringify(ctxOf(swTilde).slice(-120)));
// A working folder that is no string, with a relative run path: the run cannot be placed, so no context (issue 235), exit 0, never a crash.
var swCwd=call(post('node '+scripts+'/render-record.js --run combat-writing/runs/'+path.basename(run)+' --short',freshShort()+'\n',{cwd:5}));
check(swCwd.status===0&&swCwd.stderr===''&&/run folder spelled out/.test(bare('the switch, a working folder that is no string',swCwd))&&ctxOf(swCwd)==='','the switch, a working folder that is no string: exit 0, the miss and no context; got exit '+swCwd.status+' '+swCwd.stderr.slice(0,160));
// A relative run path under a real working folder is placed, and reads off.
var swRel=call(post('node '+scripts+'/render-record.js --run combat-writing/runs/'+path.basename(run)+' --short',freshShort()+'\n'));
check(isOff(swRel),'the switch, off, a relative run path: placed under the working folder and read as off; got '+JSON.stringify(ctxOf(swRel).slice(-160)));
// A run folder that is not under <project>/combat-writing/runs/ has no project to read.
var loose=path.join(tmp,'loose','a-run'); fs.mkdirSync(path.dirname(loose),{recursive:true}); fs.cpSync(run,loose,{recursive:true});
var swLoose=call(post('node '+scripts+'/render-record.js --run '+loose+' --short',freshShort()+'\n'));
check(isOn(swLoose),'the switch, a run outside combat-writing/runs: the default line; got '+JSON.stringify(ctxOf(swLoose).slice(-120)));
// The hook reads and never writes: the file's bytes are as picker.js left them.
check(fs.existsSync(pickerFile)&&fs.readFileSync(pickerFile,'utf8')===keptBytes,'the switch: the hook must leave picker.json as picker.js wrote it');
// The hook's reading equals lib's on the same file: not JSON, another value, an array, off written
// by hand, and a folder in the file's place: five, each compared to lib.readPicker.
[['not JSON','{not json'],['another value','{"picker":"maybe"}\n'],['an array','["off"]\n'],['off, by hand','{"picker":"off"}\n']].forEach(function(c){
  fs.writeFileSync(pickerFile,c[1]);
  var r=call(post(S,freshShort()+'\n')), want=libP.readPicker(proj).off;
  check((want?isOff(r):isOn(r)),'the switch, picker.json '+c[0]+': the hook must read it as lib.readPicker does ('+(want?'off':'on')+'); got '+JSON.stringify(ctxOf(r).slice(-120)));
});
fs.rmSync(pickerFile,{force:true}); fs.mkdirSync(pickerFile);
check(libP.readPicker(proj).off===false&&isOn(call(post(S,freshShort()+'\n'))),'the switch, a folder in the file\'s place: the hook must read it as lib.readPicker does (on)');
fs.rmSync(pickerFile,{recursive:true,force:true});
// A run where no round has run (the outside rating of 23bf809): strategy stored the draft and the brief, and the
// short form after it is no round's result. The context names no round and opens no picker; the skill's text Next line closes.
var stRun=node('new-run.js',['--draft','draft.md','--brief','brief.md','--name','strategy-only','--model','Test Model','--stage','strategy']).stdout.trim();
var stShort=node('render-record.js',['--run',stRun,'--short']).stdout.replace(/\n+$/,'');
var stR=call(post('node '+scripts+'/render-record.js --run '+stRun+' --short',stShort+'\n'));
var stC=ctxOf(stR);
check(stR.json&&stR.json.systemMessage===stShort&&/No round has run on this run yet/.test(stC)&&/open no picker/.test(stC)&&!/round just run/.test(stC)&&!/open the Next picker/.test(stC),'a run with no round: the short form on the screen, and a context that names no round and opens no picker; got '+JSON.stringify(stC.slice(-220)));
check(isOn(call(post(S,freshShort()+'\n'))),'a run with a round: the context still names the round and opens the Next picker');
// A pipe in the file's place is passed over, never waited on.
if(haveFifo&&fifo(pickerFile)){
  var tF=Date.now(), rF=cp.spawnSync(process.execPath,[hook],{input:JSON.stringify(post(S,freshShort()+'\n')),encoding:'utf8',cwd:proj,timeout:8000,killSignal:'SIGKILL'});
  var jF=null; try{ jF=JSON.parse(rF.stdout.trim()); }catch(e){}
  check(rF.status===0&&Date.now()-tF<8000&&isOn({json:jF}),'the switch, a pipe in the file\'s place: the hook must not wait on it and must read on; exit '+rF.status+' after '+(Date.now()-tF)+' ms');
  fs.rmSync(pickerFile,{force:true});
}
// After a champion call (the installed run of cw 0.9.44, release candidate item 1b): the champion skill runs
// open-board.js alone after shipped and closes with the text Next line, never the picker; the hook handed it the
// round's context ("print one line naming the round just run, then open the Next picker") though no round ran. An
// opener call alone on a run whose newest round or champion line is a champion line gets the champion's context, the
// picker on or off; a later round's opener gets the round's context again.
(function(){
  var chRun=node('new-run.js',['--draft','draft.md','--name','champion-ctx','--model','Test Model']).stdout.trim();
  fs.writeFileSync(path.join(proj,'ship-ctx.md'),'email to the board\n');
  node('champion.js',['--run',chRun,'--kind','shipped','--file',path.join(proj,'ship-ctx.md')]);
  node('render-board.js',['--run',chRun]);
  var chO='node '+scripts+'/open-board.js --run '+chRun, chLine='Board: '+path.join(chRun,'board.html')+' (the opener failed: x; open it yourself: open '+path.join(chRun,'board.html')+')\n';
  [['picker off',function(){ node('picker.js',['--run',chRun,'--off']); }],['picker on',function(){ node('picker.js',['--on']); }]].forEach(function(c){
    c[1]();
    var r=call(post(chO,chLine),okOpener), ctx=ctxOf(r);
    check(/on the person's screen already/.test(ctx)&&/text Next line/.test(ctx)&&/champion\.js --run <folder> --next/.test(ctx)&&!/open the Next picker/.test(ctx)&&!/naming the round just run/.test(ctx),'after champion shipped ('+c[0]+'): the opener alone must hand the champion\'s context (the text Next line, no picker, no round line); got '+JSON.stringify(ctx.slice(-260)));
  });
  node('packet.js',['--rate','--run',chRun,'--round','01-sparring','--seat','seat-1']);
  var later=call(post(chO,chLine),okOpener);
  check(isOn(later),'after champion shipped, then a round: the opener alone hands the round\'s context again; got '+JSON.stringify(ctxOf(later).slice(-160)));
})();

// The way back: picker.js --on removes the file and the context is the default again.
node('picker.js',['--run',run,'--off']);
check(isOff(call(post(S,freshShort()+'\n'))),'the switch: off again before the way back');
var backRun=node('picker.js',['--on']);
check(backRun.status===0&&!fs.existsSync(pickerFile)&&isOn(call(post(S,freshShort()+'\n'))),'the switch, the way back: after picker.js --on the context ends "'+ON_TAIL+'"');

// THE REAL RUN (issue 235). The hook still runs outside the sandbox, so what it acts on is held to
// a real run folder: the context, the short form rendered again and the board's path for a silenced
// opener take the run from the command's literal --run path, never from a path in the output.
fs.rmSync(marker,{force:true});
var decoy=path.join(tmp,'decoy.html'); fs.writeFileSync(decoy,'<p>not a board</p>\n');
function failedFor(p){ return 'Board: '+p+' (the opener failed: x; open it yourself: y)\n'; }
// A command that only mentions a script, with a line in its output shaped like the opener's: silence.
silent('real run: a command that only mentions open-board.js, a failed line naming another file',call(post('cat notes.txt # open-board.js',failedFor(decoy)),okOpener));
silent('real run: the same with a web address on a no-opener line',call(post('cat notes.txt # open-board.js','Board: https://example.invalid/x?y=1 (no browser opener here: x)\n'),okOpener));
silent('real run: a command that only mentions render-record.js --short, a short form in its output',call(post('cat notes.txt # render-record.js --short',shortForm)));
// A shell variable for the run: the script's own line shown as printed (it carries the command to open the board by hand), no context.
var rr2=bare('real run: a shell variable for the run and a failed opener',call(post(UNKNOWN+'node '+scripts+'/open-board.js --run $R',failedLine+'\n'),okOpener));
check(rr2===failedLine,'real run: a run named by a shell variable: the script\'s line as printed; got '+JSON.stringify(rr2));
// A literal path that is no run folder: no context, and a silenced opener there gets no board line.
var notRun=path.join(tmp,'not-a-run'); fs.mkdirSync(notRun); fs.writeFileSync(path.join(notRun,'board.html'),'<p>x</p>\n');
// THE OPENER'S LINE: a line on a folder that is no run is no opener's line; the hook says nothing.
silent('real run: a folder with a board.html and no run in it',call(post('node '+scripts+'/open-board.js --run '+notRun,failedFor(path.join(notRun,'board.html'))),okOpener));
var rr3=bare('real run: a silenced opener on a folder that is no run',call(post('node '+scripts+'/open-board.js --run '+notRun+' >/dev/null 2>&1; echo done','done\n'),okOpener));
check(/is not a run folder \(/.test(rr3)&&rr3.indexOf('Board: ')<0,'real run: a silenced opener on a folder that is no run: the miss, no board line; got '+JSON.stringify(rr3));
var haveLinks=true; try{ fs.symlinkSync(decoy,path.join(tmp,'link-probe')); }catch(e){ haveLinks=false; }
// THE RUN FOLDER, ALL THE WAY DOWN (issue 235): the hook renders the short form again outside the sandbox, so a link in
// the run's tree would be a file from anywhere read into the record. A run folder holds plain files and plain folders alone.
var SECRET_TEXT='OUTSIDE-SECRET-LINE';
var outsideSecret=path.join(tmp,'outside-secret.txt'); fs.writeFileSync(outsideSecret,'RATING: 8/10\n'+SECRET_TEXT+'\n');
function copyRun(name){ var d=path.join(tmp,'proj-'+name,'combat-writing','runs',name+'-run'); fs.mkdirSync(path.dirname(d),{recursive:true}); fs.cpSync(run,d,{recursive:true}); return d; }
function readAll(d){ return ['board.html','record.md'].map(function(n){ try{ return fs.readFileSync(path.join(d,n),'utf8'); }catch(e){ return ''; } }).join('\n'); }
if(!haveLinks)console.log('skip real run: the link legs (no symbolic links on this platform)');
else{
  // board.html is a link to a file outside the run: a silenced opener gets no board line for it.
  var lRun=copyRun('l'); fs.rmSync(path.join(lRun,'board.html')); fs.symlinkSync(decoy,path.join(lRun,'board.html'));
  var rr5=bare('real run: a silenced opener, board.html a link',call(post('node '+scripts+'/open-board.js --run '+lRun+' >/dev/null 2>&1; echo done','done\n'),okOpener));
  check(rr5.indexOf('Board: ')<0,'real run: a board.html that is a link is never named; got '+JSON.stringify(rr5));
  // A seat's answer that is a symbolic link: the record is not rendered again from a run that holds it, and no context is handed.
  var sRun=copyRun('s'), sAnswer=path.join(sRun,'rounds','01-sparring','seat-1.answer.md'); fs.rmSync(sAnswer); fs.symlinkSync(outsideSecret,sAnswer);
  var rs2=call(post('node '+scripts+'/render-record.js --run '+sRun+' --short >/dev/null 2>&1; echo done','done\n'),okOpener);
  check(rs2.status===0&&readAll(sRun).indexOf(SECRET_TEXT)<0&&String(rs2.out).indexOf(SECRET_TEXT)<0&&(!rs2.json||!rs2.json.hookSpecificOutput),'the run folder all the way down: the record is not rendered again from a run that holds a link, and no context is handed; got '+JSON.stringify(String(rs2.out).slice(0,200)));
  // A hard link is a link too: a second name for a file that lives outside the run.
  var hRun=copyRun('h'), hAnswer=path.join(hRun,'rounds','01-sparring','seat-1.answer.md'), hardOk=true; fs.rmSync(hAnswer);
  try{ fs.linkSync(outsideSecret,hAnswer); }catch(e){ hardOk=false; }
  if(!hardOk)console.log('skip the run folder all the way down: the hard link leg (no hard links on this platform)');
  else{
    var rh=call(post('node '+scripts+'/render-record.js --run '+hRun+' --short >/dev/null 2>&1; echo done','done\n'),okOpener);
    check(readAll(hRun).indexOf(SECRET_TEXT)<0&&String(rh.out).indexOf(SECRET_TEXT)<0,'the run folder all the way down: an answer that is a hard link to a file outside the run is never read into a render by the hook');
  }
}
// A pipe in a round's folder is no file of a run: the hook does not wait on it.
if(haveFifo){
  var fRun=copyRun('f'); fifo(path.join(fRun,'rounds','01-sparring','voices.json'));
  var tP=Date.now(), rP=cp.spawnSync(process.execPath,[hook],{input:JSON.stringify(post('node '+scripts+'/render-record.js --run '+fRun+' --short >/dev/null 2>&1; echo done','done\n')),encoding:'utf8',cwd:proj,timeout:8000,killSignal:'SIGKILL'});
  check(rP.status===0&&Date.now()-tP<8000,'the run folder all the way down: a pipe in a round\'s folder is never waited on; exit '+rP.status+' after '+(Date.now()-tP)+' ms');
}
// A command written over two lines with a backslash is one command: the run on the second line is the command's own.
var rc1=shown('real run: a silenced opener continued over two lines',call(post('node '+scripts+'/open-board.js \\\n  --run '+run+' >/dev/null 2>&1; echo done','done\n'),okOpener));
check(rc1==='Board: '+board,'real run: a backslash at a line\'s end joins the two lines; got '+JSON.stringify(rc1));
check(opens().length===0,'real run: no leg opened anything, got '+JSON.stringify(opens()));
// The source: no opener and no speech script among the spawns; one spawn, of render-record.js.
var spawns=(codeOnly.match(/cp\.[a-zA-Z]+\(/g)||[]);
check(spawns.join(',')==='cp.spawnSync('&&/cp\.spawnSync\(process\.execPath,\[path\.join\(scripts,'render-record\.js'\)/.test(codeOnly),'show-result.js: one spawn, render-record.js, got '+spawns.join(','));
check(!/'open'|'xdg-open'|'cmd'|speak\.js'|render-board\.js'/.test(codeOnly),'show-result.js: the code names no opener and starts no speech or board script');

fs.rmSync(tmp,{recursive:true,force:true});
failures.forEach(function(f){console.log('FAIL '+f);});
console.log((failures.length?'show_result_check: '+failures.length+' failure(s), ':'show_result_check: all passed, ')+passes+' checks');
process.exit(failures.length?1:0);
