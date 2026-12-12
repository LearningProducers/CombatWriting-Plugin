// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// open_board_check.js: open-board.js opens a run's board.html with the system's own opener,
// a local file, never published, and never blocks the result (2026-10-14: the board is the
// result).
//
// Runs the REAL new-run.js, render-board.js and open-board.js from plugins/combat-writing/scripts
// as child processes in a temporary project (never a re-implementation). No browser is opened:
// the opener is a fake script or a dry run.
//
// What it pins:
//   - --dry-run prints the command it would run, the platform's opener (open on macOS,
//     cmd /c start on Windows, xdg-open elsewhere) with the board's path last, runs nothing,
//     and logs board.opened with dry_run true.
//   - --opener "<command>" runs that command with the board's path appended: a fake opener
//     (a Node script) receives the path and writes it to a file; the script prints "Board opened
//     in your browser: <path>", exits 0, and logs board.opened with ok true.
//   - An opener that does not exist: the script prints "Board: <path> (no browser opener here:
//     ENOENT; open it in any browser)", still exits 0, and logs ok false with the reason.
//   - An opener that starts and exits non-zero (issue 54: a shell with no desktop, the sandbox):
//     the script prints "Board: <path> (the opener failed: <first stderr line> (exit N); open it
//     yourself: <the command>)", still exits 0, and logs ok false with that reason; the opened
//     line is never printed over a failure.
//   - An opener still running at the deadline (a browser holding the process): the opened line,
//     exit 0 within the deadline plus a margin, and the log's reason says it was released.
//   - The Windows opener: cmd reads & | < > ^ % and a double quote in a path as its own, and
//     may split an unquoted path on , ; and =, so a board whose path holds one is never handed to it: with the platform named win32 and a
//     stand-in `cmd` first on the PATH that records its words, a run folder whose path holds &
//     starts nothing, prints "Board: <path> (no browser opener here: <the refusal>; open it in
//     any browser)", exits 0 and logs ok false with the refusal; --opener naming cmd is held the
//     same; a path holding , ; or = and no space or tab (Node leaves it unquoted) is held the
//     same, and one that also holds a space reaches cmd quoted; a
//     plain path still reaches the stand-in as cmd /c start "" <board>. The refusal's
//     pattern and words are lib.js's WIN_UNSAFE and WIN_REFUSED, the result hook's own copies
//     word for word (the hook loads no module of the plugin's, so the two are held equal here).
//   - The opener gets the local path and nothing else: no URL, no publish, no network.
//   - A run with no board.html exits 2 and names render-board.js; a missing --run exits 2.
//   - The listed plugin's scripts require child_process in open-board.js and speak.js only (the
//     speech engine, Part 81), and open-board.js spawns
//     no command but the three openers or the --opener given.
//
// Run from the repo root:   node tests/open_board_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var scripts=path.join(__dirname,'..','plugins','combat-writing','scripts');
var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-open-'));
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function node(script,argv,opts){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(argv),Object.assign({cwd:proj,encoding:'utf8'},opts||{})); }
function readLog(run){ return fs.readFileSync(path.join(run,'log.jsonl'),'utf8').trim().split('\n').filter(Boolean).map(function(l){return JSON.parse(l);}); }

fs.writeFileSync(path.join(proj,'draft.md'),'Dear board,\n\nWe should buy the company.\n');
var nr=node('new-run.js',['--draft','draft.md','--name','open','--stage','sparring','--model','Test Model 1.0']);
check(nr.status===0,'new-run: exit '+nr.status+' '+nr.stderr);
var run=nr.stdout.trim();

// No board yet: exit 2, naming render-board.js.
var none=node('open-board.js',['--run',run]);
check(none.status===2&&/render-board\.js/.test(none.stderr),'open-board with no board.html should exit 2 and name render-board.js, got '+none.status+' '+none.stderr);
check(node('open-board.js',[]).status===2,'open-board with no --run should exit 2');

var rb=node('render-board.js',['--run',run]);
check(rb.status===0,'render-board: exit '+rb.status+' '+rb.stderr);
var board=path.join(run,'board.html');

// Dry run: the platform's opener, the path last, nothing run.
var dry=node('open-board.js',['--run',run,'--dry-run']);
var expected=process.platform==='darwin'?'open '+board:process.platform==='win32'?'cmd /c start  '+board:'xdg-open '+board;
check(dry.status===0&&dry.stdout.trim()==='would run: '+expected,'dry run: expected "would run: '+expected+'", got '+JSON.stringify(dry.stdout.trim()));
var e1=readLog(run).filter(function(e){return e.event==='board.opened';}).pop();
check(e1&&e1.dry_run===true&&e1.ok===true&&e1.file==='board.html','dry run: board.opened log line wrong: '+JSON.stringify(e1));

// A fake opener: a Node script that writes its arguments to a file.
var fake=path.join(proj,'fake-opener.js'), got=path.join(proj,'opened.txt');
fs.writeFileSync(fake,'require("fs").writeFileSync('+JSON.stringify(got)+',JSON.stringify(process.argv.slice(2)));\n');
var ok=node('open-board.js',['--run',run,'--opener',process.execPath+' '+fake]);
check(ok.status===0&&ok.stdout.trim()==='Board opened in your browser: '+board,'fake opener: expected the opened line, got exit '+ok.status+' '+JSON.stringify(ok.stdout.trim())+' '+ok.stderr);
var deadline=Date.now()+5000; while(!fs.existsSync(got)&&Date.now()<deadline){ cp.spawnSync(process.execPath,['-e','setTimeout(function(){},50)']); }
var argv=fs.existsSync(got)?JSON.parse(fs.readFileSync(got,'utf8')):null;
check(argv&&argv.length===1&&argv[0]===board,'fake opener: should receive the board path and nothing else, got '+JSON.stringify(argv));
var e2=readLog(run).filter(function(e){return e.event==='board.opened';}).pop();
check(e2&&e2.ok===true&&e2.dry_run===false&&e2.opener===process.execPath,'fake opener: board.opened log line wrong: '+JSON.stringify(e2));

// An opener that does not exist: the fallback line, exit 0.
var missing=node('open-board.js',['--run',run,'--opener',path.join(proj,'no-such-opener')]);
check(missing.status===0&&missing.stdout.trim()==='Board: '+board+' (no browser opener here: ENOENT; open it in any browser)','missing opener: expected the fallback line and exit 0, got '+missing.status+' '+JSON.stringify(missing.stdout.trim()));
var e3=readLog(run).filter(function(e){return e.event==='board.opened';}).pop();
check(e3&&e3.ok===false&&e3.reason==='ENOENT','missing opener: board.opened should log ok false with ENOENT, got '+JSON.stringify(e3));

// An opener that starts and fails (issue 54): the failed line with the reason and the command, exit 0, ok false.
var failing=path.join(proj,'failing-opener.js');
fs.writeFileSync(failing,'process.stderr.write("no desktop here\\nsecond line\\n");process.exit(1);\n');
var failed=node('open-board.js',['--run',run,'--opener',process.execPath+' '+failing]);
var triedLine='Board: '+board+' (the opener failed: no desktop here (exit 1); open it yourself: '+process.execPath+' '+failing+' '+board+')';
check(failed.status===0&&failed.stdout.trim()===triedLine,'failing opener: expected the failed line and exit 0, got '+failed.status+' '+JSON.stringify(failed.stdout.trim()));
check(!/opened in your browser/.test(failed.stdout),'failing opener: the opened line must never print over a failure');
var e4=readLog(run).filter(function(e){return e.event==='board.opened';}).pop();
check(e4&&e4.ok===false&&e4.reason==='no desktop here (exit 1)','failing opener: board.opened should log ok false with the first stderr line and the exit, got '+JSON.stringify(e4));

// An opener that fails with nothing on stderr: the exit code alone is the reason.
var silent=path.join(proj,'silent-opener.js');
fs.writeFileSync(silent,'process.exit(3);\n');
var quiet=node('open-board.js',['--run',run,'--opener',process.execPath+' '+silent]);
check(quiet.status===0&&quiet.stdout.trim()==='Board: '+board+' (the opener failed: exit 3; open it yourself: '+process.execPath+' '+silent+' '+board+')','silent failing opener: expected exit 3 as the reason, got '+JSON.stringify(quiet.stdout.trim()));

// An opener that never exits (a browser holding the process): opened, released, within the deadline plus a margin.
var hanging=path.join(proj,'hanging-opener.js');
fs.writeFileSync(hanging,'setTimeout(function(){},8000);\n');
var t0=Date.now();
var held=node('open-board.js',['--run',run,'--opener',process.execPath+' '+hanging]);
var took=Date.now()-t0;
check(held.status===0&&held.stdout.trim()==='Board opened in your browser: '+board,'hanging opener: expected the opened line, got '+held.status+' '+JSON.stringify(held.stdout.trim()));
check(took>=2500&&took<6000,'hanging opener: should return at the deadline (about 3 s), took '+took+' ms');
var e5=readLog(run).filter(function(e){return e.event==='board.opened';}).pop();
check(e5&&e5.ok===true&&/still running after 3000 ms; released/.test(String(e5.reason)),'hanging opener: board.opened should log ok true with the released reason, got '+JSON.stringify(e5));

// The Windows opener (cmd reads & | < > ^ % and a double quote in a path as its own, and may split
// an unquoted path on , ; and =): the platform
// named win32 by a file node loads first, and a stand-in `cmd` first on the PATH that records its words.
var lib=require(path.join(scripts,'lib.js'));
var hookSrc=fs.readFileSync(path.join(scripts,'..','hooks','show-result.js'),'utf8');
var hookUnsafe=(/\bWIN_UNSAFE=(\/[^\n]*?\/)[;,]/.exec(hookSrc)||[])[1], hookRefused=(/^var WIN_REFUSED=('(?:[^'\\]|\\.)*');$/m.exec(hookSrc)||[])[1];
var libSrc=fs.readFileSync(path.join(scripts,'lib.js'),'utf8');
var libUnsafe=(/^var WIN_UNSAFE=(\/[^\n]*?\/);$/m.exec(libSrc)||[])[1], libRefused=(/^var WIN_REFUSED=('(?:[^'\\]|\\.)*');$/m.exec(libSrc)||[])[1];
check(!!hookUnsafe&&hookUnsafe===libUnsafe&&String(lib.WIN_UNSAFE)===hookUnsafe,'lib.js must carry the result hook\'s WIN_UNSAFE character for character: '+JSON.stringify([hookUnsafe,libUnsafe]));
check(!!hookRefused&&hookRefused===libRefused&&typeof lib.WIN_REFUSED==='string'&&lib.WIN_REFUSED.length>0,'lib.js must carry the result hook\'s WIN_REFUSED word for word: '+JSON.stringify([hookRefused,libRefused]));
if(process.platform==='win32')console.log('skip the Windows opener legs (they stand in for cmd, and here cmd is real)');
else{
  var winPre=path.join(proj,'as-win32.js'); fs.writeFileSync(winPre,'Object.defineProperty(process,"platform",{value:"win32"});\n');
  var fakeBin=path.join(proj,'fakebin'), cmdLog=path.join(proj,'cmd.log'); fs.mkdirSync(fakeBin);
  fs.writeFileSync(path.join(fakeBin,'cmd'),'#!/bin/sh\nprintf \'%s\\n\' "$*" >> '+JSON.stringify(cmdLog)+'\nexit 0\n'); fs.chmodSync(path.join(fakeBin,'cmd'),0o755);
  var winEnv=Object.assign({},process.env,{PATH:fakeBin+path.delimiter+process.env.PATH});
  function asWin(r,more){ return cp.spawnSync(process.execPath,['-r',winPre,path.join(scripts,'open-board.js'),'--run',r].concat(more||[]),{cwd:proj,encoding:'utf8',env:winEnv}); }
  function cmdCalls(){ return fs.existsSync(cmdLog)?fs.readFileSync(cmdLog,'utf8').trim().split('\n').filter(Boolean):[]; }
  var w1=asWin(run);
  check(w1.status===0&&cmdCalls().length===1&&cmdCalls()[0]==='/c start  '+board,'the Windows opener: a plain path should reach cmd /c start "" <board>; got '+JSON.stringify(cmdCalls())+' '+w1.stderr);
  var ampRun=path.join(proj,'r&d','combat-writing','runs','x&y'); fs.mkdirSync(path.dirname(ampRun),{recursive:true}); fs.cpSync(run,ampRun,{recursive:true});
  var ampBoard=path.join(ampRun,'board.html');
  var w2=asWin(ampRun);
  check(w2.status===0&&cmdCalls().length===1,'the Windows opener: a board whose path holds & must never reach cmd; cmd was handed '+JSON.stringify(cmdCalls().slice(1)));
  check(w2.stdout.trim()==='Board: '+ampBoard+' (no browser opener here: '+lib.WIN_REFUSED+'; open it in any browser)','the Windows opener: the line should name the refusal and ask for any browser; got '+JSON.stringify(w2.stdout.trim()));
  var w2e=readLog(ampRun).filter(function(e){return e.event==='board.opened';}).pop();
  check(w2e&&w2e.ok===false&&w2e.reason===lib.WIN_REFUSED&&w2e.dry_run===false,'the Windows opener: board.opened should log ok false with the refusal; got '+JSON.stringify(w2e));
  var w3=asWin(ampRun,['--opener','cmd /c start ""']);
  check(w3.status===0&&cmdCalls().length===1&&w3.stdout.indexOf(lib.WIN_REFUSED)>=0,'the Windows opener: --opener naming cmd must be held the same; cmd was handed '+JSON.stringify(cmdCalls().slice(1))+' '+JSON.stringify(w3.stdout.trim()));
  var w4=asWin(ampRun,['--dry-run']);
  check(w4.status===0&&w4.stdout.indexOf(lib.WIN_REFUSED)>=0&&!/^would run:/.test(w4.stdout),'the Windows opener: a dry run must name the refusal, never a command it would not run; got '+JSON.stringify(w4.stdout.trim()));
  // cmd may also split an unquoted path on , ; and =: a board whose path holds one and no space is held
  // the same way; with a space Node quotes the path, so it reaches cmd.
  [',',';','='].forEach(function(ch,i){
    var sepRun=path.join(proj,'a'+ch+'b'+i,'combat-writing','runs','x'); fs.mkdirSync(path.dirname(sepRun),{recursive:true}); fs.cpSync(run,sepRun,{recursive:true});
    var before=cmdCalls().length, w5=asWin(sepRun);
    check(w5.status===0&&cmdCalls().length===before&&w5.stdout.indexOf(lib.WIN_REFUSED)>=0,'the Windows opener: a board whose path holds '+JSON.stringify(ch)+' must never reach cmd; cmd was handed '+JSON.stringify(cmdCalls().slice(before))+' '+JSON.stringify(w5.stdout.trim()));
    var qRun=path.join(proj,'a b'+ch+'c'+i,'combat-writing','runs','x'); fs.mkdirSync(path.dirname(qRun),{recursive:true}); fs.cpSync(run,qRun,{recursive:true});
    var before2=cmdCalls().length, w6=asWin(qRun);
    check(w6.status===0&&cmdCalls().length===before2+1&&w6.stdout.indexOf(lib.WIN_REFUSED)<0,'the Windows opener: a board whose path holds '+JSON.stringify(ch)+' and a space goes to cmd quoted; cmd was handed '+JSON.stringify(cmdCalls().slice(before2))+' '+JSON.stringify(w6.stdout.trim()));
  });
}

// The source: child_process in open-board.js alone, no network, no URL, only the three openers.
var src=fs.readFileSync(path.join(scripts,'open-board.js'),'utf8');
check(!/\b(https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(src)&&!/require\(['"](https?|net|dgram)['"]\)/.test(src)&&!/\bfetch\(/.test(src),'open-board.js: must make no network call');
check(/cmd='open'/.test(src)&&/cmd='xdg-open'/.test(src)&&/cmd='cmd'/.test(src),'open-board.js: the three openers must be named');
// Part 81 (issue 121): speak.js is the second ruled exception, for the Mac's speech engine alone; it
// too makes no network call and names no address.
fs.readdirSync(scripts).filter(function(n){return /\.js$/.test(n)&&n!=='open-board.js'&&n!=='speak.js';}).forEach(function(n){
  check(!/require\(['"]child_process['"]\)/.test(fs.readFileSync(path.join(scripts,n),'utf8')),n+': only open-board.js and speak.js may require child_process');
});
var speakSrc=fs.readFileSync(path.join(scripts,'speak.js'),'utf8');
check(!/\b(https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(speakSrc)&&!/require\(['"](https?|net|dgram)['"]\)/.test(speakSrc)&&!/\bfetch\(/.test(speakSrc),'speak.js: must make no network call');
var speakCode=speakSrc.replace(/\/\/[^\n]*/g,'');
check((speakCode.match(/\bcp\.[A-Za-z]+\(/g)||[]).join()==='cp.spawnSync('&&/cp\.spawnSync\('say',/.test(speakCode),'speak.js: runs the speech engine by its name, `say`, in one place, and nothing else (issue 239: no command given by a flag or a variable)');

failures.forEach(function(f){ process.stdout.write('FAIL '+f+'\n'); });
process.stdout.write('open_board_check: '+(failures.length?failures.length+' failure(s), ':'all passed, ')+(passes+failures.length)+' checks\n');
process.exit(failures.length?1:0);
