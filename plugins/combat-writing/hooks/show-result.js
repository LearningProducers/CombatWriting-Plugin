// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// show-result.js: the result shown by the plugin itself (issue 70). A PostToolUse
// hook on the Bash tool and on the tool that starts an agent (THE MEASURED MODEL, below, the
// one thing it does after a start). When the host's command ran `render-record.js --short` on a real run, the hook
// renders the short form from that run (THE RESULT IS RENDERED HERE, below) and puts it on the person's
// screen as the plugin's own message, through the hook's systemMessage, the field the terminal
// shows the person (the one hook of the plugin that uses it: the session-start hook hands its
// line to the host as context and prints nothing, issue 165); no host relays it,
// so a host that narrates instead of printing changes nothing the person sees. When the command
// ran `open-board.js`, the hook shows the opener's line as printed; where the shell could not open
// the board (Claude Code's sandbox has no Launch Services, measured 2026-10-24), that line already
// carries the board's path, and for an opener that started and failed the command that opens it by
// hand. Only a line in one of open-board.js's three forms that names a run's own board.html counts
// as the opener's line (THE OPENER'S LINE, below). One command may carry several of the scripts.
//
// THE HOOK DOES NOT ACT FOR THE SANDBOX. It opens nothing. Before cw 0.9.47 it opened the board
// with the system opener, outside the sandbox, where the sandboxed shell could not. Now the board
// is a local file whose path is on the screen. The plugin renders no voice (the board speaks
// nothing; the computer's own read-aloud reads it).
// The one script it starts, render-record.js, runs with --short --print: it prints the short form
// and writes nothing, no record.md and no log line, so the hook writes nothing in a run the
// sandboxed shell could not write.
//
// THE OPENER'S LINE. A command's output can carry any line, so a line that starts "Board:" is the
// opener's line only when it is one of the three forms open-board.js prints and the path in it is
// a run's own board.html: the board.html of the open-board.js segment's literal --run path, a real
// run folder, when the command names one so; else, when the hook cannot place the command's run
// (a shell variable, a tilde, an escaped space, a relative path after a cd), the board.html of a
// real run folder, the path absolute. For that, and for that alone, the hook reads a folder a line
// of the output names: its entries and its seats.json, as it reads the command's run (THE REAL RUN),
// to learn whether it is a run; it shows nothing of what it read. Any other "Board:" line is passed over,
// and the latest line that counts is shown. The reason and the command in the line are shown as
// printed: the hook cannot tell the script's own print from a line the command echoed in the same form.
//
// Measured before this hook (2026-10-26, three rounds on cw 0.8.1 to 0.8.5): the host folded
// the scripts' output into collapsed shell lines and narrated, and a hook that refused the Next
// picker until the host printed (hooks/host-output.js, issues 60 and 68) could not make it
// print: it produced red refusals and the host waited out the loop cap. Retired by this hook.
//
// THE FILTER, IN NODE (the outside rating of 23bf809). The two commands in hooks.json that run
// this file are `node "${CLAUDE_PLUGIN_ROOT}/hooks/show-result.js"` and nothing else: no shell
// filter before it. The file reads the input and is silent on every call that names no result
// script it acts on (render-record.js --short, open-board.js) and no start of the plugin's reader.
// Every shell command and every start of an agent therefore starts one Node process: measured on
// one Mac, about 30 ms a call, where the shell filter cost about 5.
// What follows is unchanged: this file still asks whether the command ran a script on a real run.
//
// THE REAL RUN (issue 235). The hook runs outside the sandbox the host's shell runs in, so what
// it acts on is held to one thing: a real run folder. A command counts only when the segment that
// names one of the scripts also carries a --run value (a backslash at a line's end joins the two
// lines first): a command that only mentions a script's name gets no message, no context and no act.
// Nor does one that names neither a real run folder nor the plugin's own folder (THE PLUGIN'S OWN COMMAND, at namesPlugin):
// a script of the same name in the person's own project is not the plugin's.
// The run a command names is its literal --run path, or the one plain assignment of the variable
// that stands there (THE ASSIGNED RUN, at assignedPath); any other token holding `$` or a backtick is no
// path. A relative one is placed under the hook input's working folder, and is no path when that
// is no string). A real run folder is a directory that holds seats.json and log.jsonl as plain
// files, the first a small JSON object with at least one seat, and nothing but plain files and
// plain folders in it, in its rounds folder and in each round's folder: no symbolic link, no file
// with a second name (a hard link), no pipe and no device, because the script the hook starts
// reads those files outside the sandbox and a link is a file from anywhere. At most
// RUN_ENTRIES_MAX entries are read across the three levels; more is no run.
//   - The context and the short form. Both take the run from the command's path: the host is handed
//     the context only when the command names a real run folder that way.
//   - The board's path for a silenced opener: the open-board.js segment's own literal --run path,
//     a real run folder, and board.html a plain file there. A path in the output is shown only
//     inside the opener's line, and only when it names a real run's own board (THE OPENER'S LINE).
//   - The measured model. The line is written only to the log of a real run folder, the run
//     being the folder the task's `Packet:` line places the seat's packet in.
//   Named and not cured: the checks are made before the act, and a folder changed between the
//   check and the act is not seen; a folder inside a round's folder is not looked into, and no
//   script reads there.
//
// THE RESULT IS RENDERED HERE. A call's output can carry any text: a seat's answer printed beside
// the result, laid out as one. So the short form never comes from the output: the hook runs the
// plugin's own render-record.js on the run the command's literal --run path names and shows what
// it prints, whole. A call whose output was hidden, cut or mixed with other text shows the same result.
// A run the hook cannot place (a variable it cannot read, a folder that is no run) gets one line that
// says so and asks for the call again with the folder written in full (the skills tell the host the same),
// and a render that failed or ran past RECORD_WAIT_MS gets a line of its own. Neither carries a word of
// the output, and with neither is the host handed a context: no result is on the screen. A silenced open-board.js is answered
// with the board's path, unless the short form already names it.
//
// THE MEASURED MODEL (issue 255: with no transcript read): the name a fresh reader carries in
// the run is the host's word, written by new-run.js from what the host said, and nothing in the
// run measured it. The host hands a PostToolUse hook each start of an agent with what the start
// returned, and for the plugin's own reader (subagent_type `cw:seat`, the tool named
// Agent or Task) that holds the model the host resolved for the reader, the documented field
// tool_response.resolvedModel, after a background start (the skills' way) and after a
// foreground one. The hook reads four things of that start and nothing else of it: the
// reader's type; the opening of the task (tool_input.prompt, its first TASK_CHARS characters),
// for the `Packet:` line the plugin's own skill wrote there; the model choice the host passed
// (tool_input.model); and the resolved model. Of the hook input around the start it reads
// the event's name, the tool's name and the working folder, as it does for a shell command. It never reads the reply a foreground start
// carries, the output file a background start names, or any count. It opens no transcript and
// no file Claude Code keeps: the hook input's transcript_path is never read.
//
// The seat and the round come from the packet's place, <run>/rounds/<round>/<seat>.packet.md
// and the read from the packet's own name (the answer, the second pass, `crew`, or a final read, `sn` or `redflag`), the path placed under the hook
// input's working folder when it is written relative, and no path when that is no string. The
// run must be a real run folder (THE REAL RUN), the round a round of it, the packet a plain
// file there, and the run's seats.json must hold the seat with no provider: an outside seat is
// another company's model, named by its own API, and is never measured here.
//
// It appends one line to the run's log, `seat.model` {seat, round, read, model, passed, at: "start",
// by: "hook"}: model is the id the host resolved, passed the model choice or null, and `meta:
// false` rides when a choice was passed that is no model id, so "none passed" is never said of
// a choice nobody could read. An id is taken only when it is of the class a model id is
// written in (MODEL_ID_RE: letters, digits, dot, dash, underscore, slash, colon, square
// brackets, at most 120, no space and no line break): a resolved model that is anything else
// means no line. Nothing is written twice: a log whose latest seat.model line for that seat,
// round and read holds the same model, with no check of that read's answer after it, is left as it is. The hook prints nothing for it and tells
// the host nothing. A start the hook cannot place (another agent, a task with no Packet line,
// a folder that is no run) means no line and no word: the run keeps the recorded name.
//
// What the line is, and is not: the model the reader started on, as the host resolved it. It
// is not read from the reader's replies, so a change of model inside one reader's turn is not
// seen, and the session's own model is not measured: the run keeps the host's word for that.
// A log written by an earlier version of this hook holds lines without `at`, read from a
// seat's transcript; the scripts still read them and say where each was read.
//
// Every read of the measurement goes through one reader (bytesOf): the file is opened without blocking and must
// be a regular file, so a pipe or a device in a file's place is passed over and never waited
// on, and the read is capped: 64 KiB for the run's seats.json (one over the cap is passed
// over), the last 8 MiB of the run's log for the line already there. The `Packet:` line is
// read by splitting and trimming, never by a pattern that can backtrack, and is no path past
// 4,096 characters.
//
// Named and not cured: two starts of one seat landing at the same instant can each write the
// line (the same model twice, which the results say once). The start call's
// shape was read from a real session on the Claude Code version in STARTED_READ_ON, and the
// field is in the host's hooks reference.
//
// THE SWITCH (issue 216). The Next picker has an off switch kept per project,
// <project>/combat-writing/picker.json, written by scripts/picker.js alone. The context this
// hook hands the host after a round used to end "then open the Next picker" in every project,
// against the skill's own paragraph where the picker is off. The hook now reads the file: the
// project comes from the command's literal --run path (<project>/combat-writing/runs/<run>/),
// the file is read through the bounded reader, and with the picker off the context says to
// print the text Next line and open no picker. No file, a file that is no regular file or is
// over SMALL_BYTES, a file that does not parse, any value but off and a run folder that is not
// under <project>/combat-writing/runs/ all read as on, and the context ends as it always has.
// A run the hook cannot place (written with a tilde, or in a variable it cannot read) gets no context
// at all (THE REAL RUN). pickerOff mirrors lib.readPicker, so the hook still requires fs, path and child_process
// alone; tests/show_result_check.js holds the two equal on the same files. The hook never
// writes the file.
//
// THE CHAMPION'S OPENER (the installed run of cw 0.9.44). The champion skill runs open-board.js
// alone after shipped and closes with the text Next line, never the picker. An opener call
// alone (no short form in the command) on a run whose log's newest round or champion
// line is a champion line gets the champion's context: print nothing from the opener, close with
// the line champion.js --next prints, open no picker. Any other opener call alone keeps the
// round's context, as a host may split a round's scripts across calls.
//
// Silent (no output, exit 0) on any other event, tool or command, and on input it cannot read.
// It reads the hook input and, from the run folder, the names and kinds of its entries, seats.json
// (its seats, and one seat's record), what the seat's packet is, the names and kinds of a
// round folder's entries, the log's seat.model lines, its last round or champion line, and what
// board.html is; from the project the run sits in, combat-writing/picker.json (THE SWITCH);
// it opens no file outside the run and its project but the plugin's own scripts, and the folder an
// opener's line names when the command's run cannot be placed (THE OPENER'S LINE), read the same way; it writes one log
// line to the run per start of a seat it measured, and nothing else; it spawns the plugin's own
// render-record.js, with --short --print so it writes nothing, and nothing else, and opens nothing; it reads no environment variable. The
// version in PROVED_ON is the Claude Code version the hook's input shape and the message's display
// were measured on; the checklist row records the live pass.

var fs=require('fs'), path=require('path'), cp=require('child_process');

var PROVED_ON='2.1.353';
// The Claude Code version the start call's shape was read on, from a real session (THE MEASURED MODEL). One copy.
var STARTED_READ_ON='2.1.353';
var ROUND_RE=/^\d\d-[a-z][a-z0-9-]*$/, PACKET_RE=/^(seat-\d+)((?:\.[a-z]+)?)\.packet\.md$/;
// The tool that starts an agent, by its two names, and the plugin's reader, by its one (the name the host reports for it).
var START_TOOLS=['Agent','Task'];
var SEAT_TYPE='cw:seat';
// The class a model id is written in: letters, digits, dot, dash, underscore, slash, colon and
// square brackets, at most 120, no space and no line break. The rule of lib.MODEL_ID_RE in
// scripts/lib.js, mirrored here so the hook requires nothing of the plugin's; the test keeps the two equal.
var MODEL_ID_RE=/^[A-Za-z0-9._\/:\[\]-]{1,120}$/;
// The bounds of the measurement: characters read of a task, bytes read for a small JSON file and
// from the end of the run's log, characters of a Packet line.
var TASK_CHARS=65536, SMALL_BYTES=65536, LOG_BYTES=8388608, PACKET_LINE_MAX=4096;
// Opened for reading without blocking: a pipe in a file's place returns at once and is then refused by its kind.
var OPEN_FLAGS=fs.constants.O_RDONLY|(fs.constants.O_NONBLOCK||0);
var SHORT_RE=/render-record\.js\b.*--short\b/, OPENER_RE=/open-board\.js\b/;
var BOARD_RE=/render-board\.js\b/;
// The window for the render of the short form; hooks.json's timeout covers it.
var RECORD_WAIT_MS=15000;
var OPENER_LINE=/^Board(?: opened in your browser)?: /;
var scripts=path.join(__dirname,'..','scripts');
var MISS_UNKNOWN='Combat Writing: the command named the run folder in a way the plugin cannot read (a shell variable, for one), so the result is not shown here; run it again with the run folder spelled out.';
var MISS_NOT_A_RUN='Combat Writing: the command\'s --run path is not a run folder (no seats.json and log.jsonl of a run there as plain files, or a link among its files), so the result is not shown here: ';
var MISS_RENDER='Combat Writing: the plugin could not render this run\'s result, so it is not shown here. The run folder: ';
// THE REAL RUN (issue 235): a script segment counts when it carries a --run value; the entries read of a folder.
var RUN_ARG=/\s--run\s+\S/, RUN_ENTRIES_MAX=16384;
var CONTEXT_HEAD='Combat Writing: the short form and the board line are on the person\'s screen already, printed by the plugin\'s own hook as the scripts returned. Print nothing from those scripts\' output and never redirect it (no >/dev/null, no file): the hook reads the opener\'s line there; print one line naming the round just run, ';
var CONTEXT=CONTEXT_HEAD+'then open the Next picker.';
var CONTEXT_OFF=CONTEXT_HEAD+'then the text Next line, and open no picker: the Next picker is off for this project (combat-writing/picker.json; picker.js --run <folder> prints the text Next line under its first line).';
// A run where no round has run yet (strategy stored the draft and the brief, and nothing has read them): there is no
// round to name and no picker; the strategy result closes with its own text Next line.
var CONTEXT_NO_ROUND='Combat Writing: the short form is on the person\'s screen already, printed by the plugin\'s own hook as the script returned. Print nothing from the script\'s output. No round has run on this run yet, so name none and open no picker: close with the one text Next line the command\'s skill gives.';
// After a champion call the opener runs alone and the champion closes with its text Next line, never the picker.
var CONTEXT_CHAMPION='Combat Writing: the board line is on the person\'s screen already, printed by the plugin\'s own hook as the script returned. Print nothing from open-board.js\'s output and never redirect it (no >/dev/null, no file): the hook reads it; a champion call closes with the text Next line champion.js --run <folder> --next prints, and opens no picker.';

function segmentsOf(command){ return String(command||'').replace(/\\\r?\n/g,' ').split(/;|&&|\|\||\||\n/); } // a backslash at a line's end joins the two lines
// THE REAL RUN: a segment that names the script and carries a --run value; a mention of the name alone is no run of it.
function ran(command,re){ return segmentsOf(command).some(function(s){return re.test(s)&&RUN_ARG.test(s);}); }
// THE PLUGIN'S OWN COMMAND: a command that names no real run folder is answered only when its text holds the plugin's own
// folder, as this file's path or the host's command spells it: plain text, a backslash before a character dropped, a
// leading ~ read as any home the path could sit in, and the folder's name ending there (a folder whose name begins with
// the plugin's is another). The command is not parsed; what that gives up is KL-command in
// docs/known-limits.md.
function namesPlugin(command){
  var texts=[String(command||''),String(command||'').replace(/\\(.)/g,'$1')];
  return [path.dirname(__dirname),path.dirname(path.dirname(process.argv[1]||__filename))].some(function(own){
    var parts=own.split('/'), ways=[own].concat([2,3].filter(function(k){ return parts.length>k; }).map(function(k){ return '~/'+parts.slice(k).join('/'); }));
    return texts.some(function(t){ return ways.some(function(w){ for(var at=t.indexOf(w);at>=0;at=t.indexOf(w,at+1))if(!/[A-Za-z0-9._-]/.test(t.charAt(at+w.length)))return true; return false; }); });
  });
}
// A path as written, placed: an absolute one as it is, a relative one under the working folder when that is a string, else none.
function placed(p,cwd){ if(typeof p!=='string'||!p)return null; if(path.isAbsolute(p))return path.resolve(p); return typeof cwd==='string'&&cwd?path.resolve(cwd,p):null; }
function plainFile(p){ try{ return fs.lstatSync(p).isFile(); }catch(e){ return false; } }
function plainDir(p){ try{ return fs.lstatSync(p).isDirectory(); }catch(e){ return false; } }
// A folder's entries when every one is a plain file with one name or a plain folder: no symbolic
// link, no hard link, no pipe, no device. Null when one is anything else, when the folder cannot
// be listed, and when the entries run past what the budget has left.
function plainEntries(dir,budget){
  var list; try{ list=fs.readdirSync(dir,{withFileTypes:true}); }catch(e){ return null; }
  if(list.length>budget.left)return null;
  budget.left-=list.length;
  for(var i=0;i<list.length;i++){
    if(list[i].isDirectory())continue;
    if(!list[i].isFile())return null;
    try{ if(fs.lstatSync(path.join(dir,list[i].name)).nlink!==1)return null; }catch(e){ return null; }
  }
  return list;
}
// A real run folder: seats.json and log.jsonl as plain files, at least one seat, and plain files
// and plain folders alone in it, in its rounds folder and in each round's folder.
function isRun(dir){
  if(typeof dir!=='string'||!dir)return false;
  var budget={left:RUN_ENTRIES_MAX}, top=plainEntries(dir,budget); if(!top)return false;
  if(!plainFile(path.join(dir,'seats.json'))||!plainFile(path.join(dir,'log.jsonl')))return false;
  var rounds=path.join(dir,'rounds');
  if(top.some(function(d){ return d.name==='rounds'; })){
    if(!plainDir(rounds))return false;
    var each=plainEntries(rounds,budget); if(!each)return false;
    for(var i=0;i<each.length;i++){ if(each[i].isDirectory()&&!plainEntries(path.join(rounds,each[i].name),budget))return false; }
  }
  var j=smallJson(path.join(dir,'seats.json')).value;
  return !!(j&&Array.isArray(j.seats)&&j.seats.length);
}
// A round of a run: a name of the round's form and rounds/<round> a plain directory. What is in it was asked by isRun.
function isRound(runDir,round){
  if(typeof round!=='string'||!ROUND_RE.test(round))return false;
  return plainDir(path.join(runDir,'rounds'))&&plainDir(path.join(runDir,'rounds',round));
}
// The run's own board: board.html, a plain file in the run folder; null when it is anything else.
function ownBoard(runDir){ var b=path.join(runDir,'board.html'); return plainFile(b)?b:null; }
function textOf(resp){
  if(typeof resp==='string')return resp;
  if(resp&&typeof resp==='object'){ var s=typeof resp.stdout==='string'?resp.stdout:''; if(typeof resp.stderr==='string'&&resp.stderr.trim())s+=(s?'\n':'')+resp.stderr; return s; }
  return '';
}
// THE RESULT IS RENDERED HERE: the short form of a real run, whole as the plugin's own script prints it; null when it
// failed, printed nothing or ran past the window.
function renderShort(runDir){
  var r=cp.spawnSync(process.execPath,[path.join(scripts,'render-record.js'),'--run',runDir,'--short','--print'],{encoding:'utf8',timeout:RECORD_WAIT_MS});
  return r.status===0?String(r.stdout||'').replace(/\n+$/,'')||null:null;
}
// Whether the output carries a line that starts the way the opener's line does, whatever it names.
function anyOpenerLine(text){ return text.split('\n').some(function(l){ return OPENER_LINE.test(l.replace(/\r$/,'')); }); }
// THE OPENER'S LINE: the board path a line in one of open-board.js's three forms names, or null.
// Plain string reads, no pattern that can backtrack.
function openerPathOf(l){
  var OPENED='Board opened in your browser: ', HEAD='Board: ';
  if(l.indexOf(OPENED)===0)return l.slice(OPENED.length);
  if(l.indexOf(HEAD)!==0)return null;
  var rest=l.slice(HEAD.length), NO=' (no browser opener here: ', NO_END='; open it in any browser)', FAIL=' (the opener failed: ', FAIL_MID='; open it yourself: ';
  var ASKED=' (asked the browser to open it; the opener had not finished after ', ASKED_END=' ms)';
  var i=rest.indexOf(ASKED);
  if(i>0&&rest.slice(-ASKED_END.length)===ASKED_END&&/^\d+$/.test(rest.slice(i+ASKED.length,-ASKED_END.length)))return rest.slice(0,i);
  i=rest.indexOf(NO);
  if(i>0&&rest.slice(-NO_END.length)===NO_END)return rest.slice(0,i);
  i=rest.indexOf(FAIL);
  if(i>0&&rest.indexOf(FAIL_MID,i)>0&&rest.slice(-1)===')'){
    var p=rest.slice(0,i), tail=rest.slice(0,-1);
    // The command open-board.js prints ends with the board's path, quoted when it holds whitespace.
    if(tail.slice(-p.length)===p||tail.slice(-(p.length+2))==='"'+p+'"')return p;
  }
  return null;
}
// The latest line of the output that is the opener's line on the board `board` names; with no
// board (a run the hook cannot place), on a real run's own board.html at an absolute path.
function openerLineOf(text,board){
  var found=null;
  text.split('\n').forEach(function(raw){
    var l=raw.replace(/\r$/,''), p=openerPathOf(l);
    if(!p)return;
    if(board?p===board:(path.isAbsolute(p)&&path.basename(p)==='board.html'&&path.resolve(p)===p&&isRun(path.dirname(p))&&ownBoard(path.dirname(p))===p))found=l;
  });
  return found;
}
// The --run value in the command's segment that ran the script named by re, placed under the working folder when relative.
function runDirOf(command,re,cwd){
  var seg=segmentsOf(command).filter(function(x){return re.test(x)&&RUN_ARG.test(x);})[0]||'';
  var m=/--run\s+(?:"([^"]+)"|'([^']+)'|(\S+))/.exec(seg);
  var token=m?(m[1]||m[2]||m[3]):'';
  var name=(/^\$(?:\{(\w+)\}|(\w+))$/.exec(token)||[]).slice(1).filter(Boolean)[0];
  if(name)token=assignedPath(command,name);
  if(!token||/[$`]/.test(token))return null; // any other variable or a substitution is no path: the shell expanded it, the hook cannot
  return placed(token,cwd);
}
// THE ASSIGNED RUN: the value of NAME=<path> written plainly in the same command, quoted or not, as a command of its own
// before the first use of the variable, when that is the one place the command holds the name without a `$`. A second
// assignment, one that comes later, one in front of a program or behind a condition, a loop on the name or a value to
// expand is unknown: the shell may have run with another value. Nothing is expanded or run, and the path is held to
// isRun as any other.
function assignedPath(command,name){
  if((command.match(new RegExp('(?<![\\w$-]|\\$\\{)'+name+'(?!\\w)','g'))||[]).length!==1)return null;
  var before=command.slice(0,command.search(new RegExp('\\$\\{?'+name+'(?!\\w)')));
  if(/[(){}`]/.test(before)||/(?:^|[;&|\n])[ \t]*(?:if|while|until|for|case|function)\b/.test(before))return null;
  var value='(?:export[ \\t]+)?'+name+'=(?:"([^"$`\\\\]+)"|\'([^\']+)\'|([^\\s"\'$`\\\\;&|()<>]+))[ \\t]*';
  var m=new RegExp('(?:^|[;\\n])[ \\t]*'+value+'(?:[;\\n]|&&)').exec(before)||new RegExp('&&[ \\t]*'+value+'&&').exec(before);
  return m?m[1]||m[2]||m[3]:null;
}
function finish(obj){ process.stdout.write(JSON.stringify(obj)+'\n'); process.exit(0); }
function silent(){ process.exit(0); }

// THE MEASURED MODEL. Every read is guarded and every miss is silence: this never fails the command it follows.
function isModelId(v){ return typeof v==='string'&&MODEL_ID_RE.test(v); }
// The one reader of the measurement: a regular file only, at most `max` bytes, from the head or
// from the end. The file is opened without blocking and asked what it is before a byte is read,
// so a pipe or a device in a file's place is never waited on. {text, size, partial} or null.
function bytesOf(file,max,fromEnd){
  var fd=null;
  try{
    fd=fs.openSync(file,OPEN_FLAGS);
    var st=fs.fstatSync(fd); if(!st.isFile())return null;
    var length=Math.min(st.size,max), start=fromEnd?st.size-length:0, buf=Buffer.alloc(length), got=0, n;
    while(got<length&&(n=fs.readSync(fd,buf,got,length-got,start+got))>0)got+=n;
    return {text:buf.toString('utf8',0,got),size:st.size,partial:st.size>length};
  }catch(e){ return null; }
  finally{ if(fd!==null)try{ fs.closeSync(fd); }catch(e){} }
}
// A small JSON file, read through the same reader: {absent} when nothing is there, {refused} when
// what is there is no regular file or is over SMALL_BYTES, {unread} when it does not parse to an
// object, {value} otherwise.
function smallJson(file){
  var st; try{ st=fs.statSync(file); }catch(e){ return e&&e.code==='ENOENT'?{absent:true}:{refused:true}; }
  if(!st.isFile()||st.size>SMALL_BYTES)return {refused:true};
  var part=bytesOf(file,SMALL_BYTES,false); if(!part||part.partial)return {refused:true};
  try{ var v=JSON.parse(part.text); return v&&typeof v==='object'?{value:v}:{unread:true}; }catch(e){ return {unread:true}; }
}
// THE CHAMPION'S OPENER (the installed run of cw 0.9.44): whether the run's newest round or champion line in its log is a
// champion line, so an opener call alone after shipped is handed the champion's context, not the round's. The log is
// read through bytesOf, its last LOG_BYTES; a cut first line is passed over. Reads only.
var ROUND_EVENTS=['round.announced','packet.built','budget.measured','answer.checked','flip.checked','crew.answered','crew.failed','crew.refused'];
// No round yet: the run's whole log holds no packet.built line (a log read in part has had rounds).
function noRoundYet(runDir){
  var log=bytesOf(path.join(runDir,'log.jsonl'),LOG_BYTES,true); if(!log||log.partial)return false;
  return !log.text.split('\n').some(function(l){ try{ var e=JSON.parse(l); return !!e&&e.event==='packet.built'; }catch(x){ return false; } });
}
function championLast(runDir){
  var log=bytesOf(path.join(runDir,'log.jsonl'),LOG_BYTES,true); if(!log)return false;
  var lines=log.text.split('\n'), last=null; if(log.partial)lines.shift();
  lines.forEach(function(l){ try{ var e=JSON.parse(l), ev=e&&typeof e.event==='string'?e.event:''; if(ev.indexOf('champion.')===0||ROUND_EVENTS.indexOf(ev)>=0)last=ev; }catch(x){} });
  return !!last&&last.indexOf('champion.')===0;
}
// THE SWITCH (issue 216): whether the project a run sits in has the Next picker off. The project
// is read from the run folder alone, <project>/combat-writing/runs/<run>/, as lib.projectOfRun
// reads it; the file through smallJson, so a pipe, a folder or a large file in its place is
// passed over. Off only when the file parses to an object whose picker is "off", the rule of
// lib.readPicker. Reads only.
function pickerOff(runDir){
  var parent=path.dirname(path.resolve(runDir)), grand=path.dirname(parent);
  if(path.basename(parent)!=='runs'||path.basename(grand)!=='combat-writing')return false;
  var j=smallJson(path.join(grand,'picker.json'));
  return !!(j.value&&!Array.isArray(j.value)&&j.value.picker==='off');
}
// The path on a task's `Packet:` line: the first line that opens with the word, split and trimmed
// with string methods (no pattern that can backtrack: a pattern's cost on one long line of spaces
// was measured in seconds). A line past PACKET_LINE_MAX characters is no path.
function packetLineOf(task){
  var lines=task.split('\n');
  for(var i=0;i<lines.length;i++){
    if(lines[i].indexOf('Packet:')!==0)continue;
    if(lines[i].length>PACKET_LINE_MAX)return null;
    return lines[i].slice(7).trim()||null;
  }
  return null;
}
// The seat, the round, the read and the run a task's packet belongs to, from the packet's place in the run:
// null when the Packet line names no path, when the file is not a seat's packet two levels under
// a run's rounds folder, when that folder is no real run folder or the round no round of it,
// when the packet is no plain file there, when the run holds no record for the seat, and for an
// outside seat.
function seatOfTask(task,cwd){
  var named=packetLineOf(task), packet=named?placed(named,cwd):null; if(!packet)return null;
  var m=PACKET_RE.exec(path.basename(packet)), roundDir=path.dirname(packet), round=path.basename(roundDir), rounds=path.dirname(roundDir), run=path.dirname(rounds);
  if(!m||path.basename(rounds)!=='rounds'||!ROUND_RE.test(round))return null;
  if(!isRun(run)||!isRound(run,round)||!plainFile(packet))return null; // THE REAL RUN: the line is written to the log of a real run folder alone
  var seats=smallJson(path.join(run,'seats.json')).value;
  seats=seats&&Array.isArray(seats.seats)?seats.seats:null;
  var seat=seats?seats.filter(function(s){ return s&&s.id===m[1]; })[0]:null;
  if(!seat||seat.provider)return null;
  return {run:run,seat:m[1],round:round,read:m[2]?m[2].slice(1):'answer'};
}
// THE MEASURED MODEL: after the host started the plugin's reader, one log line with the model the
// host resolved for it. What is read of the start, and of the hook input around it, is the list
// in the header (THE MEASURED MODEL); no transcript is opened.
function measureStart(input){
  var ti=input.tool_input, tr=input.tool_response;
  if(!ti||typeof ti!=='object'||ti.subagent_type!==SEAT_TYPE||typeof ti.prompt!=='string')return;
  if(!tr||typeof tr!=='object'||Array.isArray(tr))return;
  var model=tr.resolvedModel; if(!isModelId(model))return;
  var place=seatOfTask(ti.prompt.slice(0,TASK_CHARS),typeof input.cwd==='string'&&input.cwd?input.cwd:null); if(!place)return;
  var logFile=path.join(place.run,'log.jsonl'), log=bytesOf(logFile,LOG_BYTES,true); if(!log)return;
  // Measured already means since the read's last check: a start after a check is another start, on the same model or not.
  var file='rounds/'+place.round+'/'+place.seat+(place.read==='answer'?'':'.'+place.read)+'.answer.md';
  var last=null, logLines=log.text.split('\n'); if(log.partial)logLines.shift(); // the first line of a tail is a cut one
  logLines.forEach(function(l){ if(l.indexOf('seat.model')<0&&l.indexOf('answer.checked')<0)return; try{ var e=JSON.parse(l); if(e.seat!==place.seat||e.round!==place.round)return; if(e.event==='seat.model'&&e.read===place.read)last=e; else if(e.event==='answer.checked'&&e.file===file)last=null; }catch(x){} });
  if(last&&last.model===model)return; // measured already: nothing is written twice
  var line={ts:new Date().toISOString(),event:'seat.model',seat:place.seat,round:place.round,read:place.read,model:model};
  var passed=typeof ti.model==='string'?ti.model.trim():'';
  line.passed=isModelId(passed)?passed:null;
  if(ti.model!==undefined&&ti.model!==null&&!isModelId(passed))line.meta=false; // a choice was passed that is no model id: unknown, not none
  line.at='start'; line.by='hook';
  fs.appendFileSync(logFile,JSON.stringify(line)+'\n');
}

var raw='';
process.stdin.setEncoding('utf8');
process.stdin.on('data',function(c){ raw+=c; });
process.stdin.on('end',function(){
  var input;
  try{ input=JSON.parse(raw); }catch(e){ return silent(); }
  if(!input||input.hook_event_name!=='PostToolUse')return silent();
  // THE MEASURED MODEL: after a start of an agent, one log line when it is the plugin's reader; no output; a miss or a fault is silence.
  if(START_TOOLS.indexOf(input.tool_name)>=0){ try{ measureStart(input); }catch(e){} return silent(); }
  if(input.tool_name!=='Bash')return silent();
  var command=input.tool_input&&input.tool_input.command;
  var cwd=typeof input.cwd==='string'&&input.cwd?input.cwd:null;
  // THE REAL RUN: a script counts when its segment carries a --run value; a mention of its name is no run of it.
  var wantShort=ran(command,SHORT_RE), wantOpener=ran(command,OPENER_RE);
  if(!wantShort&&!wantOpener)return silent();
  var text=textOf(input.tool_response);
  // THE REAL RUN: the run the command names by a literal path, and whether it is a real run folder.
  // The context is handed only then (THE SWITCH decides how it ends); a run the hook cannot place gets none.
  var named=runDirOf(command,SHORT_RE,cwd)||runDirOf(command,OPENER_RE,cwd)||runDirOf(command,BOARD_RE,cwd);
  var runDir=named&&isRun(named)?named:null;
  if(!runDir&&!namesPlugin(command))return silent(); // a script of the same name in the person's own project, or a mention
  var parts=[];
  var shortForm=wantShort&&runDir?renderShort(runDir):null;
  // A result that was asked for and is not on the screen: the host is not told that it is.
  var context=runDir&&(shortForm||!wantShort)?(!wantShort&&championLast(runDir)?CONTEXT_CHAMPION:noRoundYet(runDir)?CONTEXT_NO_ROUND:pickerOff(runDir)?CONTEXT_OFF:CONTEXT):null;
  // THE OPENER'S LINE: on the open-board.js segment's own run when the command names it by a literal path.
  var openRun=wantOpener?runDirOf(command,OPENER_RE,cwd):null, openBoard=openRun&&isRun(openRun)?ownBoard(openRun):null;
  var openerLine=wantOpener?openerLineOf(text,openBoard):null;
  // The miss, in the plugin's own words: a result with no run to render it from, a render that failed, or an opener
  // that printed no line for a run the hook cannot place.
  if(shortForm)parts.push(shortForm);
  else if(!runDir&&(wantShort||!anyOpenerLine(text)))parts.push(named?MISS_NOT_A_RUN+named:MISS_UNKNOWN);
  else if(wantShort)parts.push(MISS_RENDER+runDir);
  // The board: the opener's line as printed (THE OPENER'S LINE). The hook opens nothing: where the
  // shell could not open the board, the line carries its path. When the output holds no opener's
  // line on the run's own board, the run's own board.html is named by its path, the run being the
  // open-board.js segment's own literal --run path and a real run folder, unless the short form
  // already names it.
  if(openerLine)parts.push(openerLine);
  else if(wantOpener){
    var line=openBoard?'Board: '+openBoard:null;
    if(line&&parts.join('\n').split('\n').indexOf(line)<0)parts.push(line);
  }
  if(!parts.length)return silent();
  var out={systemMessage:parts.join('\n\n')};
  if(context)out.hookSpecificOutput={hookEventName:'PostToolUse',additionalContext:context};
  finish(out);
});
