// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// speak_check.js: THE MAC SPEAKS THE FILES (Part 81, issue 121, 2026-10-28). speak.js renders each
// answered seat of a round to an audio file in that seat's voice with the Mac's own speech engine,
// writes rounds/<round>/voices.json for the board, logs voices.rendered, and is silent on success.
// Runs the REAL speak.js from plugins/combat-writing/scripts against a fixture run in a temporary
// project, with a fake speech command that lists voices on `-v ?` and writes the voice name
// and the text it was handed on its standard input for `-v V -o OUT`; the real `say` is never run. The fake
// reaches the script the way the real command does (issue 239): a folder first on the child's
// PATH holds it under the name `say`, and a file of this test's own, loaded by node before the
// script, starts the child as a Mac, so the script looks for the engine at all. The script reads
// no switch: no --say flag and no variable.
//
// What it pins:
//   - OFF UNTIL TURNED ON: with no project voices.json, and with one that holds a seat's voice and no
//     `on`, a render call exits 0, prints nothing, never starts the engine, writes no voices.json and
//     no file, and logs voices.skipped naming the command that turns voices on; --on writes
//     "on": true into the project's voices.json and logs voices.switched; --off removes the key and
//     keeps the seats' voices; --set on a project with voices off keeps the voice, turns them on and
//     says so.
//   - The voice list is read from the command; only Premium or Enhanced voices count; Premium ranks
//     above Enhanced, then the founder's order (Ava, Nathan, Allison), then the name; the page's
//     language first (en).
//   - seat-1 gets the first, seat-2 the next distinct, seat-3 the next; every answered seat gets a
//     file; a seat with no answer gets none; voices.json carries engine, installed, assigned, files.
//   - The text handed to the engine is the spoken form: no rewrite fence line, no bare Answer label,
//     no markdown marks; the second pass appended under its heading when the seat has one.
//   - A voice kept for a seat in <project>/combat-writing/voices.json wins when installed, and the
//     other seats take the next distinct voices around it; --set writes that file and refuses a
//     voice that is not installed Premium or Enhanced, naming the installed ones; --list prints them.
//   - A command that fails for one seat logs voices.failed for it, writes no file for it, says so on
//     stderr, and the other seats still get theirs.
//   - No quality voice installed: voices.skipped with the reason, no files, exit 0, silent.
//   - A command that cannot start: voices.skipped, exit 0.
//   - Off macOS: voices.skipped naming the platform (the child started as linux by this
//     harness's own file), exit 0, and the command on the PATH is never run.
//   - The tests' old switches are gone (issue 239): a command named by --say, or by CW_SAY in the
//     environment, is never run, on a Mac or off one; the script's code reads no environment.
//   - The log line voices.rendered carries the round, the assignment and the files.
//   - A silenced shell (Part 81.1, issue 123): a command that exits 0 and writes an MPEG-4 container
//     with no sound (ftyp and moov, duration 0, no mdat, the sandbox's output measured 2026-10-28)
//     is not a render: the files are removed, voices.json lists the seats as silenced with no
//     files, the log gets voices.silenced, and one stdout line names the seats with no recording,
//     the round and the run folder in full and says the board reads them with the browser (the
//     result hook shows that line as printed and renders nothing).
//   - A container with sound: counted, its length in seconds carried in voices.json and on the log
//     line, which says by host; `--by` is no flag the script reads.
//   - Every quality voice per seat (Part 82, issue 129): after the seat's own voice, the other voices
//     of the ranked pool as <seat>.<voice slug>.m4a, four a seat at most (a fifth never rendered),
//     voices.json's `renders` naming each voice's file, seconds, bytes and format, <seat>.m4a still
//     the seat's own voice; a failed extra voice recorded in `renders_failed` and skipped with the
//     seat's other voices kept; a seat whose own voice failed or was silenced gets no extras.
//   - The format: AAC at 48 kbps when the engine lists `aac` among its MPEG-4 data formats (the
//     render carries --data-format=aac --bit-rate=48000 and `format` says so); a refusal of the
//     flags renders the file again without them, records the refusal once (`aac_refused`), and
//     fails no seat; an engine that lists lpcm alone renders with no flags.
//
// Run from the repo root:   node tests/speak_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var root=path.join(__dirname,'..'), scripts=path.join(root,'plugins','combat-writing','scripts');
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function J(x){ return JSON.stringify(x); }
function read(p){ return fs.readFileSync(p,'utf8'); }
function write(p,t){ fs.mkdirSync(path.dirname(p),{recursive:true}); fs.writeFileSync(p,t); }
function logOf(run){ return read(path.join(run,'log.jsonl')).trim().split('\n').filter(Boolean).map(function(l){return JSON.parse(l);}); }
var tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cw-speak-'));
// The fake as `say`: a folder that holds it under that name, put first on the child's PATH. No
// fake (null) is a PATH with no `say` on it at all, an empty folder alone. The child is started as
// a Mac unless the call names another platform (FAKE_PLATFORM), by a file node loads before the script.
var asPlatform=path.join(tmp,'as-platform.js');
fs.writeFileSync(asPlatform,'Object.defineProperty(process,"platform",{value:process.env.FAKE_PLATFORM||"darwin"});\n');
var emptyBin=path.join(tmp,'empty-bin'); fs.mkdirSync(emptyBin);
function binFor(fakeFile){
  var d=fakeFile+'.bin';
  if(!fs.existsSync(d)){ fs.mkdirSync(d); fs.copyFileSync(fakeFile,path.join(d,'say')); fs.chmodSync(path.join(d,'say'),0o755); }
  return d;
}
function speak(args,env,fakeFile){
  var e=Object.assign({},process.env,{PATH:fakeFile?binFor(fakeFile)+path.delimiter+(process.env.PATH||''):emptyBin,NODE_OPTIONS:'--require '+JSON.stringify(asPlatform)},env||{});
  return cp.spawnSync(process.execPath,[path.join(scripts,'speak.js')].concat(args),{encoding:'utf8',env:e});
}
var fake=path.join(tmp,'fakesay.sh');
write(fake,'#!/bin/bash\n'
 +'if [ "$1" = "-v" ] && [ "$2" = "?" ]; then\n'
 +'  if [ -n "$FAKE_SAY_NONE" ]; then printf "Samantha            en_US    # Hello! My name is Samantha.\\nDaniel              en_GB    # Hello! My name is Daniel.\\n"; exit 0; fi\n'
 +'  printf "Samantha            en_US    # Hello! My name is Samantha.\\nAllison (Enhanced)  en_US    # Hello! My name is Allison.\\nDaniel              en_GB    # Hello! My name is Daniel.\\nAva (Premium)       en_US    # Hello! My name is Ava.\\nNathan (Enhanced)   en_US    # Hello! My name is Nathan.\\nZoe (Premium)       en_US    # Hello! My name is Zoe.\\nAmelie (Premium)    fr_CA    # Bonjour! Je m\'appelle Amelie.\\n"; exit 0; fi\n'
 +'if [ "$1" = "--file-format=m4af" ]; then if [ -n "$FAKE_SAY_AAC" ]; then printf "aac   AAC\\nlpcm  Linear PCM\\n"; else printf "lpcm  Linear PCM\\n"; fi; exit 0; fi\n'
 +'voice=""; out=""; in=""; fmt=""; br=""\n'
 +'while [ $# -gt 0 ]; do case "$1" in -v) voice="$2"; shift 2;; -o) out="$2"; shift 2;; -f) in="$2"; shift 2;; --data-format=*) fmt="$1"; shift;; --bit-rate=*) br="$1"; shift;; *) shift;; esac; done\n'
 +'if [ -n "$FAKE_SAY_FAIL_VOICE" ] && [ "$voice" = "$FAKE_SAY_FAIL_VOICE" ]; then echo "fake say: refused $voice" >&2; exit 1; fi\n'
 +'if [ -n "$FAKE_SAY_AAC_REFUSE" ] && [ -n "$fmt" ]; then echo "fake say: aac refused" >&2; exit 1; fi\n'
 +'if [ -n "$in" ]; then echo "fake say: handed a file, $in; the text comes on standard input" >&2; exit 1; fi\n'
 +'{ echo "VOICE: $voice"; if [ -n "$fmt" ]; then echo "ARGS: $fmt $br"; fi; cat; } > "$out"\n');
fs.chmodSync(fake,0o755);
// A fake that writes MPEG-4 containers: FAKE_M4A_SECONDS=0 a silent one (ftyp, moov with duration
// 0, no mdat), above 0 one with sound (an mdat atom and that duration).
var m4a=path.join(tmp,'m4a.js');
write(m4a,'var fs=require("fs");var out=process.argv[2],sec=parseFloat(process.argv[3]||"0");\n'
 +'function atom(t,b){var h=Buffer.alloc(8);h.writeUInt32BE(8+b.length,0);h.write(t,4,"latin1");return Buffer.concat([h,b]);}\n'
 +'var mv=Buffer.alloc(100);mv.writeUInt32BE(1000,12);mv.writeUInt32BE(Math.round(sec*1000),16);\n'
 +'var parts=[atom("ftyp",Buffer.from("M4A \\0\\0\\0\\0M4A mp42isom","latin1")),atom("moov",atom("mvhd",mv))];\n'
 +'if(sec>0)parts.push(atom("mdat",Buffer.alloc(256,1)));\n'
 +'fs.writeFileSync(out,Buffer.concat(parts));\n');
var fakeM4a=path.join(tmp,'fakesay-m4a.sh');
write(fakeM4a,'#!/bin/bash\n'
 +'if [ "$1" = "-v" ] && [ "$2" = "?" ]; then exec "'+fake+'" -v "?"; fi\n'
 +'out=""\n'
 +'while [ $# -gt 0 ]; do case "$1" in -o) out="$2"; shift 2;; -v|-f) shift 2;; *) shift;; esac; done\n'
 +'exec '+JSON.stringify(process.execPath)+' "'+m4a+'" "$out" "${FAKE_M4A_SECONDS:-0}"\n');
fs.chmodSync(fakeM4a,0o755);

// A fixture run under <project>/combat-writing/runs/ with three seats and a round of answers.
var proj=path.join(tmp,'proj'), run=path.join(proj,'combat-writing','runs','2026-10-28-1200-fixture');
write(path.join(run,'seats.json'),JSON.stringify({seats:[{id:'seat-1',model:'Test Model 1.0',company:'Anthropic'},{id:'seat-2',model:'maker/model-a',company:'Alibaba'},{id:'seat-3',model:'maker/model-b',company:'OpenAI'}]},null,2));
write(path.join(run,'draft.md'),'Dana,\n\nOne line.\n');
write(path.join(run,'log.jsonl'),JSON.stringify({ts:'2026-10-28T12:00:00.000Z',event:'run.created'})+'\n');
var rd=path.join(run,'rounds','01-battle');
write(path.join(rd,'seat-1.answer.md'),'=== REWRITE BEGIN ===\nDana,\n\nThe **rewrite** line.\n=== REWRITE END ===\n\nAnswer\n\n- The *opener* quotes his page back to him.\n## Why\nIt skims.\n');
write(path.join(rd,'seat-1.crew.answer.md'),'I agree with `maker/model-a` on the opener.\n');
write(path.join(rd,'seat-2.answer.md'),'RATING: 6/10\nNot send-ready: the opener is a compliment.\n');
// seat-3 has no answer this round

// 0. OFF UNTIL TURNED ON. The fake engine marks every call it gets, so a call while voices are off is caught.
var offMark=path.join(tmp,'off-ran');
var offFake=path.join(tmp,'fakesay-off.sh');
write(offFake,'#!/bin/bash\necho "$@" >> "'+offMark+'"\nexec "'+fake+'" "$@"\n'); fs.chmodSync(offFake,0o755);
var prefsFile=path.join(proj,'combat-writing','voices.json');
function offLeg(name){
  var skippedBefore=logOf(run).filter(function(e){return e.event==='voices.skipped';}).length;
  var r=speak(['--run',run,'--round','01-battle'],null,offFake);
  var sk=logOf(run).filter(function(e){return e.event==='voices.skipped';});
  check(r.status===0&&r.stdout===''&&r.stderr===''&&!fs.existsSync(offMark)&&!fs.existsSync(path.join(rd,'voices.json'))&&fs.readdirSync(rd).filter(function(f){return /\.m4a$/.test(f);}).length===0,'off ('+name+'): exit 0, silent, no engine started, no voices.json and no file: '+J([r.status,r.stdout,r.stderr,fs.existsSync(offMark)]));
  check(sk.length===skippedBefore+1&&sk[sk.length-1].reason==='voices are off for this project; speak.js --run <folder> --on turns them on'&&sk[sk.length-1].round==='01-battle','off ('+name+'): one voices.skipped line naming the command that turns voices on: '+J(sk.slice(-1)));
}
offLeg('no project voices.json');
write(prefsFile,JSON.stringify({'seat-2':'Zoe (Premium)'},null,2)+'\n');
offLeg('a seat\'s voice kept and no on');
var ron=speak(['--run',run,'--on'],null,offFake);
check(ron.status===0&&/^Voices on for this project from the next round/.test(ron.stdout)&&J(JSON.parse(read(prefsFile)))===J({'seat-2':'Zoe (Premium)',on:true})&&!fs.existsSync(offMark),'--on: writes "on": true beside the kept voice, says so and starts no engine: '+J([ron.status,ron.stdout,ron.stderr,read(prefsFile)]));
check(logOf(run).some(function(e){return e.event==='voices.switched'&&e.on===true;}),'--on: logs voices.switched on');
var roff=speak(['--run',run,'--off'],null,offFake);
check(roff.status===0&&/^Voices off for this project/.test(roff.stdout)&&J(JSON.parse(read(prefsFile)))===J({'seat-2':'Zoe (Premium)'}),'--off: removes the key and keeps the seats\' voices: '+J([roff.stdout,read(prefsFile)]));
offLeg('after --off');
var rboth=speak(['--run',run,'--on','--off'],null,offFake);
check(rboth.status===2&&/--on or --off, not both/.test(rboth.stderr),'--on and --off together: refused: '+J([rboth.status,rboth.stderr]));
var rsetOn=speak(['--run',run,'--set','seat-2','Zoe'],null,offFake);
check(rsetOn.status===0&&rsetOn.stdout==='Voice kept: seat-2 reads in Zoe (Premium) from the next round (combat-writing/voices.json); voices are on for this project now (--off turns them off).\n'&&JSON.parse(read(prefsFile)).on===true,'--set on a project with voices off: keeps the voice and turns voices on, and says so: '+J([rsetOn.stdout,read(prefsFile)]));
fs.rmSync(offMark,{force:true});
// The cleanup of an earlier version's text file runs with voices off too: it starts no engine and writes nothing.
var offTmp=path.join(tmp,'off-tmp'); fs.mkdirSync(offTmp);
var offStale=path.join(offTmp,'cw-speak-4242-seat-1.txt'), offNew=path.join(offTmp,'cw-speak-4243-seat-2.txt');
write(offStale,'left behind\n'); write(offNew,'left behind\n');
var offLong=new Date(Date.now()-16*60*1000); fs.utimesSync(offStale,offLong,offLong);
write(prefsFile,JSON.stringify({'seat-2':'Zoe (Premium)'},null,2)+'\n');
var roffTmp=speak(['--run',run,'--round','01-battle'],{TMPDIR:offTmp},offFake);
check(roffTmp.status===0&&roffTmp.stdout===''&&!fs.existsSync(offMark)&&J(fs.readdirSync(offTmp).sort())===J(['cw-speak-4243-seat-2.txt']),'off: the cleanup still removes a text file an earlier version left sixteen minutes ago and leaves a newer one, with no engine started: '+J([roffTmp.status,fs.readdirSync(offTmp),fs.existsSync(offMark)]));
// The switch before the project's first run: --root alone, no run folder, no log line.
var fresh=path.join(tmp,'fresh-project'); fs.mkdirSync(fresh);
var rRootOn=speak(['--root',fresh,'--on'],null,offFake), freshPrefs=path.join(fresh,'combat-writing','voices.json');
check(rRootOn.status===0&&/^Voices on for this project/.test(rRootOn.stdout)&&fs.existsSync(freshPrefs)&&JSON.parse(read(freshPrefs)).on===true&&!fs.existsSync(offMark),'--root --on with no run: writes "on": true in the project\'s voices.json: '+J([rRootOn.status,rRootOn.stdout,rRootOn.stderr]));
var rRootOff=speak(['--root',fresh,'--off'],null,offFake);
var freshAfter=fs.existsSync(freshPrefs)?read(freshPrefs):null;
check(rRootOff.status===0&&/^Voices off for this project/.test(rRootOff.stdout)&&freshAfter!==null&&J(JSON.parse(freshAfter))===J({}),'--root --off with no run: removes the key: '+J([rRootOff.status,rRootOff.stderr,freshAfter]));
var rNone=speak(['--on'],null,offFake);
check(rNone.status===2&&/--run <run folder> or --root <project> is required/.test(rNone.stderr),'--on with neither --run nor --root: refused with the two ways named: '+J([rNone.status,rNone.stderr]));
fs.rmSync(offMark,{force:true});
write(prefsFile,JSON.stringify({on:true},null,2)+'\n');
// The skipped lines the legs above wrote: the counts below are of the lines after them.
var K=logOf(run).filter(function(e){return e.event==='voices.skipped';}).length;

// 1. The plain render
// NO TEXT FILE (issue 261). The text a seat's voice reads was written to a file in the system's
// temporary folder and removed at the script's end, so a render stopped early left it there. It
// goes to the engine on standard input now: the child is given a temporary folder of its own
// (TMPDIR), and nothing is ever written in it, whether the render ends or is stopped half way.
// A file an earlier version left is removed at the next render once it is fifteen minutes old;
// a newer one (a render of an earlier version still running) and any other file are left alone.
var ownTmp=path.join(tmp,'own-tmp'); fs.mkdirSync(ownTmp);
function inTmp(){ return fs.readdirSync(ownTmp).sort(); }
var staleOld=path.join(ownTmp,'cw-speak-4242-seat-1.txt'), staleNew=path.join(ownTmp,'cw-speak-4243-seat-2.txt'), notOurs=path.join(ownTmp,'cw-speak-notes.txt');
[staleOld,staleNew,notOurs].forEach(function(f){ write(f,'left behind\n'); });
var long=new Date(Date.now()-16*60*1000); fs.utimesSync(staleOld,long,long); fs.utimesSync(notOurs,long,long);
// A render stopped half way (the hook's window): the stand-in engine never returns, the script is killed, and the temporary folder is as it was.
var hang=path.join(tmp,'fakesay-hang.sh');
write(hang,'#!/bin/bash\nif [ "$1" = "-v" ] && [ "$2" = "?" ]; then exec "'+fake+'" -v "?"; fi\nif [ "$1" = "--file-format=m4af" ]; then exec "'+fake+'" "$@"; fi\nsleep 30\n'); fs.chmodSync(hang,0o755);
var rh=cp.spawnSync(process.execPath,[path.join(scripts,'speak.js'),'--run',run,'--round','01-battle'],{encoding:'utf8',timeout:1500,env:Object.assign({},process.env,{PATH:binFor(hang)+path.delimiter+(process.env.PATH||''),NODE_OPTIONS:'--require '+JSON.stringify(asPlatform),TMPDIR:ownTmp})});
check(!!rh.error&&rh.error.code==='ETIMEDOUT'&&J(inTmp())===J(['cw-speak-4243-seat-2.txt','cw-speak-notes.txt']),'no text file: a render stopped half way must leave nothing in the temporary folder; stopped: '+J(rh.error&&rh.error.code)+', the folder holds '+J(inTmp()));
var r1=speak(['--run',run,'--round','01-battle'],{TMPDIR:ownTmp},fake);
check(J(inTmp())===J(['cw-speak-4243-seat-2.txt','cw-speak-notes.txt']),'no text file: a render must write nothing in the temporary folder, remove a text file an earlier version left sixteen minutes ago, and leave a newer one and any other file; the folder holds '+J(inTmp()));
check(!/os\.tmpdir\(\)[^;]*writeFileSync|writeFileSync\([^)]*tmpdir|'-f'/.test(read(path.join(scripts,'speak.js'))),'no text file: speak.js must hand the engine no file of text (`-f`) and write none in the temporary folder');
check(r1.status===0&&r1.stdout===''&&r1.stderr==='','render: exit 0 and silent: '+J([r1.status,r1.stdout,r1.stderr]));
var vj=JSON.parse(read(path.join(rd,'voices.json')));
check(J(vj.installed)===J(['Ava (Premium)','Zoe (Premium)','Nathan (Enhanced)','Allison (Enhanced)']),'render: installed ranks Premium first, then the founder order, English only: '+J(vj.installed));
check(vj.assigned['seat-1']==='Ava (Premium)'&&vj.assigned['seat-2']==='Zoe (Premium)'&&vj.assigned['seat-3']==='Nathan (Enhanced)','render: seats take the first, second and third distinct voices: '+J(vj.assigned));
check(vj.files['seat-1']==='seat-1.m4a'&&vj.files['seat-2']==='seat-2.m4a'&&!vj.files['seat-3']&&fs.existsSync(path.join(rd,'seat-1.m4a'))&&fs.existsSync(path.join(rd,'seat-2.m4a'))&&!fs.existsSync(path.join(rd,'seat-3.m4a')),'render: a file per answered seat, none for the seat with no answer: '+J(vj.files));
var f1=read(path.join(rd,'seat-1.m4a'));
check(/^VOICE: Ava \(Premium\)\n/.test(f1),'render: seat-1 rendered in Ava: '+f1.slice(0,40));
check(f1.indexOf('REWRITE BEGIN')<0&&f1.indexOf('REWRITE END')<0&&!/\nAnswer\n/.test(f1)&&f1.indexOf('**')<0&&f1.indexOf('*opener*')<0&&f1.indexOf('## ')<0&&f1.indexOf('- The')<0&&/The rewrite line\./.test(f1)&&/The opener quotes his page back to him\./.test(f1)&&/\nWhy\n/.test(f1),'render: the spoken text drops the fence, the Answer label and the markdown marks: '+J(f1));
check(/To the crew \(second pass\)\.\n\nI agree with maker\/model-a on the opener\./.test(f1),'render: the second pass rides under its heading, marks dropped: '+J(f1));
var lr=logOf(run).filter(function(e){return e.event==='voices.rendered';});
check(lr.length===1&&lr[0].round==='01-battle'&&lr[0].assigned['seat-1']==='Ava (Premium)'&&lr[0].files['seat-2']==='seat-2.m4a'&&typeof lr[0].ms==='number','render: the log line carries the round, the assignment and the files: '+J(lr));
// Part 82: every quality voice for every answered seat, the seat's own first, as <seat>.<slug>.m4a.
// The recording holds the answer it spoke (the sweep after the cross-read of 71841b4): voices.json keeps the
// sha256 of each seat's answer file, and of its second pass when there is one, so the board can tell a
// recording of an answer written over since.
var shaOf=function(f){ return require('crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex'); };
check(vj.spoken&&vj.spoken['seat-1']&&vj.spoken['seat-1'].answer_sha256===shaOf(path.join(rd,'seat-1.answer.md'))&&vj.spoken['seat-1'].crew_sha256===(fs.existsSync(path.join(rd,'seat-1.crew.answer.md'))?shaOf(path.join(rd,'seat-1.crew.answer.md')):null),'render: voices.json should keep the sha256 of the answer each recording spoke; got '+J(vj.spoken));
var r1a=vj.renders&&vj.renders['seat-1']||{}, r1b=vj.renders&&vj.renders['seat-2']||{};
check(J(Object.keys(r1a))===J(['Ava (Premium)','Zoe (Premium)','Nathan (Enhanced)','Allison (Enhanced)'])&&r1a['Ava (Premium)'].file==='seat-1.m4a'&&r1a['Zoe (Premium)'].file==='seat-1.zoe-premium.m4a'&&r1a['Nathan (Enhanced)'].file==='seat-1.nathan-enhanced.m4a'&&r1a['Allison (Enhanced)'].file==='seat-1.allison-enhanced.m4a','renders: seat-1 has every quality voice, its own first, the files named by slug: '+J(r1a));
check(J(Object.keys(r1b))===J(['Zoe (Premium)','Ava (Premium)','Nathan (Enhanced)','Allison (Enhanced)'])&&r1b['Zoe (Premium)'].file==='seat-2.m4a'&&r1b['Ava (Premium)'].file==='seat-2.ava-premium.m4a'&&!vj.renders['seat-3'],'renders: seat-2 has its own voice first and the rest in rank order; the unanswered seat none: '+J(r1b));
check(/^VOICE: Zoe \(Premium\)\n/.test(read(path.join(rd,'seat-1.zoe-premium.m4a')))&&/^VOICE: Allison \(Enhanced\)\n/.test(read(path.join(rd,'seat-2.allison-enhanced.m4a'))),'renders: the extra files are rendered in their voices with the same text');
check(vj.format==='lpcm'&&r1a['Zoe (Premium)'].format==='lpcm'&&typeof r1a['Zoe (Premium)'].bytes==='number'&&r1a['Zoe (Premium)'].bytes>0&&typeof vj.bytes['seat-1']==='number'&&J(vj.renders_failed)==='{}'&&!vj.aac_refused&&read(path.join(rd,'seat-1.m4a')).indexOf('ARGS:')<0,'renders: the engine lists no aac, so the format is lpcm with no flags, bytes recorded, nothing failed: '+J([vj.format,vj.bytes,vj.renders_failed]));
check(lr[0].renders&&lr[0].renders['seat-1']&&lr[0].renders['seat-1']['Nathan (Enhanced)'].file==='seat-1.nathan-enhanced.m4a'&&lr[0].format==='lpcm'&&lr[0].aac_refused===null,'renders: the log line carries the renders and the format');
// The cap: a fifth English quality voice is never rendered.
var fiveFake=path.join(tmp,'fakesay-five.sh');
write(fiveFake,'#!/bin/bash\nif [ "$1" = "-v" ] && [ "$2" = "?" ]; then "'+fake+'" -v "?"; printf "Evan (Enhanced)     en_US    # Hello! My name is Evan.\\n"; exit 0; fi\nexec "'+fake+'" "$@"\n');
fs.chmodSync(fiveFake,0o755);
var rcap=speak(['--run',run,'--round','01-battle'],null,fiveFake);
var vjcap=JSON.parse(read(path.join(rd,'voices.json')));
check(rcap.status===0&&vjcap.installed.length===5&&Object.keys(vjcap.renders['seat-1']).length===4&&Object.keys(vjcap.renders['seat-2']).length===4&&!vjcap.renders['seat-1']['Evan (Enhanced)']&&!fs.existsSync(path.join(rd,'seat-1.evan-enhanced.m4a')),'the cap: four voices a seat at most, the fifth never rendered: '+J([vjcap.installed,Object.keys(vjcap.renders['seat-1'])]));
// AAC: when the engine lists aac among its MPEG-4 data formats the render carries the flags and the
// format says so; when the engine refuses the flags, the file is rendered again without them, the
// refusal recorded once, and the format reads lpcm.
var raac=speak(['--run',run,'--round','01-battle'],{FAKE_SAY_AAC:'1'},fake);
var vjaac=JSON.parse(read(path.join(rd,'voices.json')));
check(raac.status===0&&vjaac.format==='aac 48 kbps'&&vjaac.renders['seat-1']['Ava (Premium)'].format==='aac 48 kbps'&&/\nARGS: --data-format=aac --bit-rate=48000\n/.test(read(path.join(rd,'seat-1.m4a')))&&/\nARGS: --data-format=aac --bit-rate=48000\n/.test(read(path.join(rd,'seat-2.nathan-enhanced.m4a')))&&!vjaac.aac_refused,'aac: listed by the engine, so every render carries the flags and the format says aac: '+J([vjaac.format,vjaac.aac_refused]));
var rref=speak(['--run',run,'--round','01-battle'],{FAKE_SAY_AAC:'1',FAKE_SAY_AAC_REFUSE:'1'},fake);
var vjref=JSON.parse(read(path.join(rd,'voices.json')));
check(rref.status===0&&rref.stderr===''&&vjref.aac_refused==='fake say: aac refused'&&vjref.renders['seat-1']['Ava (Premium)'].format==='lpcm'&&vjref.renders['seat-2']['Nathan (Enhanced)'].format==='lpcm'&&vjref.files['seat-1']==='seat-1.m4a'&&read(path.join(rd,'seat-1.m4a')).indexOf('ARGS:')<0&&J(vjref.failed)==='{}','aac refused: rendered again without the flags, the refusal recorded, no seat failed: '+J([vjref.aac_refused,vjref.failed,rref.stderr]));
check(logOf(run).filter(function(e){return e.event==='voices.rendered';}).pop().aac_refused==='fake say: aac refused','aac refused: on the log line');

// 2. --list and --set
var rl=speak(['--list'],null,fake);
check(rl.status===0&&rl.stdout==='Voices the board would use, best first: Ava (Premium) · Zoe (Premium) · Nathan (Enhanced) · Allison (Enhanced)\n','--list: the installed quality voices, best first: '+J(rl.stdout));
var rs=speak(['--run',run,'--set','seat-1','Allison'],null,fake);
check(rs.status===0&&/^Voice kept: seat-1 reads in Allison \(Enhanced\) from the next round \(combat-writing\/voices\.json\)\.\n$/.test(rs.stdout),'--set: keeps the voice by its base name and says so: '+J([rs.status,rs.stdout,rs.stderr]));
check(J(JSON.parse(read(path.join(proj,'combat-writing','voices.json'))))===J({on:true,'seat-1':'Allison (Enhanced)'}),'--set: writes the project file, voices still on: '+read(path.join(proj,'combat-writing','voices.json')));
check(logOf(run).some(function(e){return e.event==='voices.set'&&e.seat==='seat-1'&&e.voice==='Allison (Enhanced)';}),'--set: logs voices.set in the run');
var rbad=speak(['--run',run,'--set','seat-1','Daniel'],null,fake);
check(rbad.status===2&&/"Daniel" is not an installed Premium or Enhanced voice\. Installed: Ava \(Premium\), Zoe \(Premium\), Nathan \(Enhanced\), Allison \(Enhanced\)/.test(rbad.stderr),'--set: refuses a stock voice and names the installed ones: '+J(rbad.stderr));
// the kept voice wins and the others go around it
write(path.join(rd,'seat-3.answer.md'),'RATING: 8/10\nShips as is.\n');
var r2=speak(['--run',run,'--round','01-battle'],null,fake);
var vj2=JSON.parse(read(path.join(rd,'voices.json')));
check(r2.status===0&&vj2.assigned['seat-1']==='Allison (Enhanced)'&&vj2.assigned['seat-2']==='Ava (Premium)'&&vj2.assigned['seat-3']==='Zoe (Premium)','kept voice: seat-1 Allison by the project file, the others the next distinct from the top: '+J(vj2.assigned));
check(/^VOICE: Allison \(Enhanced\)\n/.test(read(path.join(rd,'seat-1.m4a')))&&vj2.files['seat-3']==='seat-3.m4a','kept voice: the file is rendered in it and the third seat now has a file');

// 3. One seat's render fails
var r3=speak(['--run',run,'--round','01-battle'],{FAKE_SAY_FAIL_VOICE:'Ava (Premium)'},fake);
var vj3=JSON.parse(read(path.join(rd,'voices.json')));
check(r3.status===0&&!vj3.files['seat-2']&&vj3.failed['seat-2']==='fake say: refused Ava (Premium)'&&vj3.files['seat-1']==='seat-1.m4a'&&vj3.files['seat-3']==='seat-3.m4a'&&!fs.existsSync(path.join(rd,'seat-2.m4a')),'a failed seat: no file, the reason recorded, the others rendered: '+J(vj3));
check(/voice file for seat-2 not rendered: fake say: refused Ava \(Premium\); the board reads that seat with the browser/.test(r3.stderr),'a failed seat: named on stderr: '+J(r3.stderr));
check(J(Object.keys(vj3.renders['seat-1']))===J(['Allison (Enhanced)','Zoe (Premium)','Nathan (Enhanced)'])&&vj3.renders_failed['seat-1']['Ava (Premium)']==='fake say: refused Ava (Premium)'&&!vj3.renders['seat-2']&&!fs.existsSync(path.join(rd,'seat-1.ava-premium.m4a')),'a failed extra voice: recorded in renders_failed and skipped, the seat keeps its other voices; a seat whose own voice failed gets no extras: '+J([vj3.renders['seat-1']&&Object.keys(vj3.renders['seat-1']),vj3.renders_failed]));
check(logOf(run).some(function(e){return e.event==='voices.rendered'&&e.failed&&e.failed['seat-2'];}),'a failed seat: on the log line');

// 3b. The reason is the engine's own, whatever the pipe did (the review of 1908b99: under load the reason read
// EPIPE). An engine that refuses a voice exits before it has read its text; with a text longer than a pipe holds,
// the call carries a pipe error beside the engine's exit every time, and the reason recorded is still the
// engine's words. One word of 300,000 letters is one word to every cap.
var shortAnswer=read(path.join(rd,'seat-2.answer.md'));
write(path.join(rd,'seat-2.answer.md'),'RATING: 6/10\nNot send-ready: '+'a'.repeat(300000)+'.\n');
var r3b=speak(['--run',run,'--round','01-battle'],{FAKE_SAY_FAIL_VOICE:'Ava (Premium)'},fake);
var vj3b=JSON.parse(read(path.join(rd,'voices.json')));
check(r3b.status===0&&vj3b.failed['seat-2']==='fake say: refused Ava (Premium)','a refusal before the text is read: the reason is the engine\'s words, never the pipe\'s error: '+J(vj3b.failed));
check(/voice file for seat-2 not rendered: fake say: refused Ava \(Premium\);/.test(r3b.stderr)&&!/EPIPE/.test(r3b.stderr),'a refusal before the text is read: stderr names the engine\'s words: '+J(r3b.stderr.slice(0,300)));
write(path.join(rd,'seat-2.answer.md'),shortAnswer);

// 4. No quality voice installed
var r4=speak(['--run',run,'--round','01-battle'],{FAKE_SAY_NONE:'1'},fake);
var sk=logOf(run).filter(function(e){return e.event==='voices.skipped';});
check(r4.status===0&&r4.stdout===''&&sk.length===K+1&&/no voice named Premium or Enhanced is installed/.test(sk[K].reason)&&sk[K].installed===2,'no quality voice: skipped with the reason and the count, silent: '+J([r4.status,sk]));

// 5. A command that cannot start
var r5=speak(['--run',run,'--round','01-battle'],null,null);
var sk5=logOf(run).filter(function(e){return e.event==='voices.skipped';});
check(r5.status===0&&sk5.length===K+2&&/could not start/.test(sk5[K+1].reason),'a command that cannot start: skipped, exit 0: '+J([r5.status,sk5[K+1]]));

// 6. Off macOS: the platform named, and the `say` on the PATH never run
var ranMark=path.join(tmp,'recorder-ran');
var recorder=path.join(tmp,'recorder.sh');
write(recorder,'#!/bin/bash\necho "$@" >> "'+ranMark+'"\nexec "'+fake+'" "$@"\n'); fs.chmodSync(recorder,0o755);
var r6=speak(['--run',run,'--round','01-battle'],{FAKE_PLATFORM:'linux'},recorder);
var sk6=logOf(run).filter(function(e){return e.event==='voices.skipped';});
check(r6.status===0&&sk6.length===K+3&&/not macOS/.test(sk6[K+2].reason)&&!fs.existsSync(ranMark),'off macOS: skipped naming the platform, exit 0, no command run: '+J([r6.status,r6.stderr,sk6[K+2],fs.existsSync(ranMark)]));

// 6b. THE TESTS' SWITCHES ARE GONE (issue 239). --say and CW_SAY each named a command the script
// ran as the speech engine, on any platform, so whoever could set a variable where the script runs
// chose a program it started. Neither is
// read now: off a Mac nothing runs, and on a Mac the engine is the `say` the PATH holds.
var r6b=speak(['--run',run,'--round','01-battle','--say',recorder],{FAKE_PLATFORM:'linux',CW_SAY:recorder},null);
var sk6b=logOf(run).filter(function(e){return e.event==='voices.skipped';});
check(r6b.status===0&&!fs.existsSync(ranMark)&&sk6b.length===K+4&&/not macOS/.test(sk6b[K+3].reason),'the switches: a command named by --say and by CW_SAY must never run off a Mac: '+J([r6b.status,fs.existsSync(ranMark),sk6b[K+3]]));
var r6c=speak(['--run',run,'--round','01-battle','--say',recorder],{CW_SAY:recorder},fake);
check(r6c.status===0&&!fs.existsSync(ranMark)&&/^VOICE: /.test(read(path.join(rd,'seat-2.m4a'))),'the switches: on a Mac the engine is the `say` on the PATH, never the command --say or CW_SAY names: '+J([r6c.status,fs.existsSync(ranMark)]));
var speakCode=read(path.join(scripts,'speak.js')).replace(/\/\/[^\n]*/g,'');
check(!/process\.env/.test(speakCode)&&!/args\.say\b/.test(speakCode),'speak.js: the code reads the environment or a --say flag; the tests reach it through the PATH alone');

// 7. Usage
var r7=speak(['--round','01-battle'],null,fake);
check(r7.status===2&&/--run is required/.test(r7.stderr),'usage: --run required');
var r8=speak(['--run',run],null,fake);
check(r8.status===2&&/--round is required/.test(r8.stderr),'usage: --round required');

// 8. A silenced shell: the container has no sound
write(path.join(rd,'seat-2.answer.md'),'RATING: 6/10\nNot send-ready: the opener is a compliment.\n');
fs.readdirSync(rd).filter(function(f){return /\.m4a$/.test(f);}).forEach(function(f){ fs.unlinkSync(path.join(rd,f)); }); // the earlier scenarios' files
var renderedBefore9=logOf(run).filter(function(e){return e.event==='voices.rendered';}).length;
var r9=speak(['--run',run,'--round','01-battle'],{FAKE_M4A_SECONDS:'0'},fakeM4a);
var vj9=JSON.parse(read(path.join(rd,'voices.json')));
check(r9.status===0&&r9.stdout==='Voices: the speech engine wrote no sound in this shell (a sandbox); no recording for seat-1, seat-2, seat-3 in round 01-battle of '+run+'; the board reads those seats with the browser.\n'&&r9.stderr==='','silenced: one stdout line naming the seats with no recording, the round and the run folder: '+J([r9.status,r9.stdout,r9.stderr]));
check(J(vj9.files)==='{}'&&J(vj9.silenced)===J(['seat-1','seat-2','seat-3'])&&J(vj9.failed)==='{}'&&vj9.assigned['seat-1']==='Allison (Enhanced)','silenced: voices.json lists the seats as silenced with no files, the assignment kept: '+J(vj9));
check(!fs.existsSync(path.join(rd,'seat-1.m4a'))&&!fs.existsSync(path.join(rd,'seat-2.m4a'))&&!fs.existsSync(path.join(rd,'seat-3.m4a')),'silenced: the silent files are removed');
check(J(vj9.renders)==='{}'&&fs.readdirSync(rd).filter(function(f){return /\.m4a$/.test(f);}).length===0,'silenced: no extra voice is tried for a seat whose own voice was silenced, no file left: '+J(fs.readdirSync(rd).filter(function(f){return /\.m4a$/.test(f);})));
var ls9=logOf(run).filter(function(e){return e.event==='voices.silenced';});
check(ls9.length===1&&ls9[0].round==='01-battle'&&J(ls9[0].seats)===J(['seat-1','seat-2','seat-3'])&&ls9[0].by==='host'&&typeof ls9[0].ms==='number','silenced: the log line voices.silenced with the seats and by host: '+J(ls9));
check(logOf(run).filter(function(e){return e.event==='voices.rendered';}).length===renderedBefore9,'silenced: no voices.rendered line for a round nothing rendered');

// 9. A container with sound (a --by flag is no flag: the line still says by host)
var r10=speak(['--run',run,'--round','01-battle','--by','hook'],{FAKE_M4A_SECONDS:'38.25'},fakeM4a);
var vj10=JSON.parse(read(path.join(rd,'voices.json')));
check(r10.status===0&&r10.stdout===''&&r10.stderr===''&&J(vj10.files)===J({'seat-1':'seat-1.m4a','seat-2':'seat-2.m4a','seat-3':'seat-3.m4a'})&&J(vj10.silenced)==='[]','with sound: every seat has a file, silent and quiet: '+J([r10.status,r10.stdout,r10.stderr,vj10.files,vj10.silenced]));
check(vj10.seconds['seat-1']===38.3&&vj10.seconds['seat-3']===38.3,'with sound: the length in seconds read from the container, one decimal: '+J(vj10.seconds));
var lr10=logOf(run).filter(function(e){return e.event==='voices.rendered';}).pop();
check(lr10.by==='host'&&lr10.seconds['seat-2']===38.3&&lr10.files['seat-2']==='seat-2.m4a','with sound: the log line carries by host and the seconds: '+J(lr10));
check(Object.keys(vj10.renders['seat-1']).length===4&&vj10.renders['seat-1']['Zoe (Premium)'].seconds===38.3&&fs.existsSync(path.join(rd,'seat-1.zoe-premium.m4a')),'with sound: the extra voices are rendered with their seconds: '+J(vj10.renders['seat-1']));

fs.rmSync(tmp,{recursive:true,force:true});
// The spoken text keeps what the words mean (Astra's item 12, on the voice): a code span is read whole, its
// backticks dropped and its marks kept ("`2**10`" is "2**10", never "210"), a literal run is no emphasis
// ("2**10" stays), and a balanced emphasis pair still goes.
var slib=require(path.join(scripts,'lib.js'));
[['Use `2**10` seats.','Use 2**10 seats.'],['Call `__init__` first.','Call __init__ first.'],['The seats are 2**10 in all.','The seats are 2**10 in all.'],['The close is **soft** and *late*.','The close is soft and late.'],['Keep a_snake_case_word.','Keep a_snake_case_word.']].forEach(function(c){
  check(slib.spokenPlain(c[0])===c[1],'spoken text: '+JSON.stringify(c[0])+' should read '+JSON.stringify(c[1])+', got '+JSON.stringify(slib.spokenPlain(c[0])));
});
// A code span with backticks inside it keeps them, and a long run of backticks with no partner is read at once
// (the cross-read of a2a59d2: the voice's reader kept its own copy of a pattern that reread such a run once for
// every character of it and every length under it; 4,000 backticks took 6.2 s and 8,000 took 49 s). Each run is
// timed in a process of its own under a limit, so a stall fails here and never holds the suite.
[['Read ``a`b`` aloud.','Read a`b aloud.'],['Odd ```x`` run.','Odd `x run.'],['A lone ` mark and `one` span.','A lone  mark and one span.'],['Keep `*stars*` and drop *these*.','Keep *stars* and drop these.']].forEach(function(c){
  check(slib.spokenPlain(c[0])===c[1],'spoken text, code spans: '+JSON.stringify(c[0])+' should read '+JSON.stringify(c[1])+', got '+JSON.stringify(slib.spokenPlain(c[0])));
});
[['8,000 backticks',"'`'.repeat(8000)"],['200,000 backticks',"'`'.repeat(200000)"],['200,000 backticks after a letter each',"'a`'.repeat(100000)"],['runs of every length up to 600',"(function(){ var o=''; for(var q=1;q<=600;q++)o+='`'.repeat(q)+'a'; return o; })()"]].forEach(function(c){
  var src='var lib=require('+JSON.stringify(path.join(scripts,'lib.js'))+'); var t=Date.now(); var out=lib.spokenPlain("RATING: 4/10\\nThe ask hides. "+'+c[1]+',"I hold. "+'+c[1]+'); process.stdout.write(String(Date.now()-t)+" "+(out.indexOf("`")<0?"clean":"backticks left"));';
  var r=cp.spawnSync(process.execPath,['-e',src],{encoding:'utf8',timeout:20000});
  var parts=String(r.stdout||'').split(' ');
  check(r.status===0&&parseInt(parts[0],10)<5000&&parts.slice(1).join(' ')==='clean','spoken text, '+c[0]+': read at once with every backtick dropped; got status '+r.status+(r.error?' '+r.error.code:'')+', '+JSON.stringify(r.stdout)+' '+String(r.stderr||'').slice(0,200));
});
if(failures.length){ console.log('speak_check: '+failures.length+' failure(s), '+(passes+failures.length)+' checks'); failures.forEach(function(f){console.log('  FAIL '+f);}); }
else console.log('speak_check: all passed, '+passes+' checks');
process.exit(failures.length?1:0);
