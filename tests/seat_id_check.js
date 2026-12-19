// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// seat_id_check.js: A SEAT'S ID IS seat-N, AND ONLY A ROUND'S OWN FILES ARE READ. A seat's id
// becomes a file's name in the round folders (its packet, its answer, its recording), so the
// seats file's reader keeps only the seats whose id is seat-N, the form packet.js demands of
// --seat and the only form new-run.js and the add-on write. The log names each packet's file;
// the reader of a round's task takes only that file's base name, and only when it is a seat's
// packet name, joined to the round's own folder.
//
// Runs the REAL new-run.js, render-record.js, render-board.js and speak.js against a fixture run
// in a temporary project, with a stand-in speech engine first on the child's PATH (the shape of
// tests/speak_check.js) and the child started as a Mac by a file node loads before the script.
//
// What it pins:
//   1. Both copies of holdSeats (scripts/lib.js and the add-on's crew-lib.js) drop a seat whose
//      id is not seat-N (an id with a path in it, a number, a missing id) and keep seat-1, seat-12.
//   2. lib.readSeats on a run whose seats.json holds such a seat returns the crew without it.
//   3. render-record.js and render-board.js on that run hold no word of a file outside the run
//      folder that such an id would name.
//   4. speak.js on that run writes no recording outside the round folder.
//   5. lib.roundTask reads the round's task from the round's own packet: a packet.built line whose
//      file names a path outside the round is read by its base name in the round folder, and a
//      name that is no seat's packet name falls back to the round folder's first packet.
//
// Run from the repo root:   node tests/seat_id_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var root=path.join(__dirname,'..'), scripts=path.join(root,'plugins','combat-writing','scripts');
var lib=require(path.join(scripts,'lib.js')), crew=require(path.join(root,'plugins','combat-writing-crew','crew-lib.js'));
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function J(x){ return JSON.stringify(x); }
function read(p){ return fs.readFileSync(p,'utf8'); }
function write(p,t){ fs.mkdirSync(path.dirname(p),{recursive:true}); fs.writeFileSync(p,t); }

var tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cw-seat-id-'));
var proj=path.join(tmp,'proj'); fs.mkdirSync(proj);
function node(script,args,env){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:proj,encoding:'utf8',env:Object.assign({},process.env,env||{})}); }

// ---- 1. Both copies of holdSeats -------------------------------------------------------------
var BAD=['../../../escape','seat-1/../x','seat-x','2','seat-1.md','',null];
[['lib.js',lib],['crew-lib.js',crew]].forEach(function(pair){
  var seats=[{id:'seat-1',model:'Test Model'},{id:'seat-12',model:'Test Model'}].concat(BAD.map(function(b){ return {id:b,model:'Test Model'}; })).concat([{model:'Test Model'}]);
  var kept=pair[1].holdSeats({seats:seats}).seats.map(function(s){ return s.id; });
  check(J(kept)===J(['seat-1','seat-12']),pair[0]+' holdSeats should keep seat-1 and seat-12 alone: '+J(kept));
});

// A fixture run: one fresh reader from new-run.js, a seat with an id that is a path added by hand,
// and a file beside the run folder that such an id would name, holding a marker.
write(path.join(proj,'draft.md'),'Dana,\n\nOne line of the draft.\n');
var made=node('new-run.js',['--readers','1','--draft','draft.md','--name','seatid','--model','Test Model']);
var run=made.stdout.trim();
check(made.status===0&&fs.existsSync(path.join(run,'seats.json')),'new-run.js should make the fixture run: '+made.stderr.slice(0,200));
var MARK='MARKER-OUTSIDE-THE-RUN-4471';
var sj=JSON.parse(read(path.join(run,'seats.json')));
sj.seats.push({id:'../../../escape',model:'Test Model',company:'Anthropic',provider:'test-fixture',source:'test fixture'});
write(path.join(run,'seats.json'),JSON.stringify(sj,null,2)+'\n');
var rd=path.join(run,'rounds','01-battle');
write(path.join(rd,'seat-1.answer.md'),'Not send-ready: the opener is a compliment.\n');
var outside=path.join(run,'..');
write(path.join(outside,'escape.answer.md'),'RATING: 9/10\n'+MARK+'\n');

// ---- 2. readSeats ----------------------------------------------------------------------------
var ids=lib.readSeats(run).seats.map(function(s){ return s.id; });
check(ids.indexOf('../../../escape')<0&&ids.indexOf('seat-1')>=0,'lib.readSeats should drop the seat whose id is a path: '+J(ids));

// ---- 3. The record and the board -------------------------------------------------------------
var rec=node('render-record.js',['--run',run]);
check(rec.status===0,'render-record.js should render the run: '+rec.stderr.slice(0,200));
check(fs.existsSync(path.join(run,'record.md'))&&read(path.join(run,'record.md')).indexOf(MARK)<0,'the record holds the text of a file outside the run folder');
var brd=node('render-board.js',['--run',run]);
check(brd.status===0,'render-board.js should render the run: '+brd.stderr.slice(0,200));
check(fs.existsSync(path.join(run,'board.html'))&&read(path.join(run,'board.html')).indexOf(MARK)<0,'the board holds the text of a file outside the run folder');

// ---- 4. The voices ---------------------------------------------------------------------------
var asPlatform=path.join(tmp,'as-platform.js');
write(asPlatform,'Object.defineProperty(process,"platform",{value:"darwin"});\n');
var bin=path.join(tmp,'bin'), say=path.join(bin,'say');
write(say,'#!/bin/bash\n'
 +'if [ "$1" = "-v" ] && [ "$2" = "?" ]; then printf "Ava (Premium)       en_US    # Hello! My name is Ava.\\nZoe (Premium)       en_US    # Hello! My name is Zoe.\\n"; exit 0; fi\n'
 +'if [ "$1" = "--file-format=m4af" ]; then printf "lpcm  Linear PCM\\n"; exit 0; fi\n'
 +'out=""\n'
 +'while [ $# -gt 0 ]; do case "$1" in -o) out="$2"; shift 2;; -v) shift 2;; *) shift;; esac; done\n'
 +'cat > "$out"\n');
fs.chmodSync(say,0o755);
// Voices are off until a project turns them on; this leg measures a render, so the fixture's project turns them on.
write(path.join(run,'..','..','voices.json'),JSON.stringify({on:true})+'\n');
var spk=node('speak.js',['--run',run,'--round','01-battle'],{PATH:bin+path.delimiter+(process.env.PATH||''),NODE_OPTIONS:'--require '+J(asPlatform)});
check(spk.status===0,'speak.js should run on the fixture: '+spk.stderr.slice(0,200));
check(fs.existsSync(path.join(rd,'seat-1.m4a')),'speak.js should voice seat-1 (the stand-in engine ran): '+J(fs.existsSync(rd)?fs.readdirSync(rd):[]));
var strays=fs.readdirSync(outside).filter(function(n){ return /\.m4a$/.test(n); });
check(strays.length===0,'speak.js wrote a recording outside the round folder: '+J(strays));

// ---- 5. The round's task is read from the round's own packet ---------------------------------
var r2=path.join(run,'rounds','02-battle');
write(path.join(r2,'seat-1.packet.md'),'# Packet\n\n## Your task\n\nN: the round\'s own task.\n\n## Contract\n\nRATING line.\n');
var elsewhere=path.join(outside,'seat-1.packet.md');
write(elsewhere,'# Packet\n\n## Your task\n\nN: '+MARK+'\n\n## Contract\n\nRATING line.\n');
function taskWith(file){
  var log=[{event:'packet.built',round:'02-battle',seat:'seat-1',file:file}];
  return lib.roundTask(run,'02-battle',log).text||'';
}
var t1=taskWith(path.relative(run,elsewhere));
check(t1.indexOf(MARK)<0&&t1.indexOf('the round\'s own task')>=0,'roundTask read a packet outside the round folder: '+J(t1));
var t2=taskWith('rounds/02-battle/notes.txt');
check(t2.indexOf('the round\'s own task')>=0,'a log file name that is no seat\'s packet should fall back to the round folder\'s first packet: '+J(t2));
var t3=taskWith('rounds/02-battle/seat-1.packet.md');
check(t3.indexOf('the round\'s own task')>=0,'the round\'s own packet named in the log should be read: '+J(t3));

fs.rmSync(tmp,{recursive:true,force:true});
failures.forEach(function(f){ console.log('FAIL '+f); });
console.log('seat_id_check: '+passes+' passed, '+failures.length+' failed');
process.exit(failures.length?1:0);
