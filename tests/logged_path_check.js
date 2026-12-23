// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// logged_path_check.js: a path in a run's log is written with forward slashes on every system, because
// the readers of the log compare it with one written that way. On Windows path.relative gives
// backslashes, and a line that carries them matches no reader: the answer loses its packet.
//
// Runs the REAL scripts twice on the same words, once as they are and once under Node's own path.win32
// (a preload hands every script path.win32 as `path`, and turns the backslashes back at the door of
// `fs`, so the files land where this system can hold them), and compares the two runs. It is a stand-in
// for Windows' paths alone: no drive letter, no Windows file system, no shell. It is no proof that the
// plugin runs on Windows, and nothing here says so.
//
// What it pins:
//   - No path in the log or in state.json carries a backslash, and the two runs log the same paths.
//   - The record, its short form and state.json are the same words: a rated round, a packet rebuilt after
//     its answer was written, a second check, a second pass, a sharing round, the final reads.
//   - The add-on's paths in the log go through the same rule (crew-lib.js), the function equal to lib.js's.
// Run from the repository root: node tests/logged_path_check.js
var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var root=path.join(__dirname,'..'), scripts=path.join(root,'plugins','combat-writing','scripts'), crew=path.join(root,'plugins','combat-writing-crew');
var failures=[], checks=0; function check(ok,m){ checks++; if(!ok)failures.push(m); }
var tmp=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'cw-paths-')));
var preload=path.join(tmp,'win32.js');
fs.writeFileSync(preload,[
  "var M=require('module'),real=require('fs'),win=require('path').win32,load=M._load,shim=Object.assign({},real);",
  "function back(v){ return typeof v==='string'?v.replace(/\\\\/g,'/'):v; }",
  "Object.keys(real).forEach(function(k){ if(typeof real[k]!=='function'||!/Sync$/.test(k)||/^(write|read|close|fstat|fsync|ftruncate)Sync$/.test(k))return;",
  "  shim[k]=function(){ var a=[].slice.call(arguments); a[0]=back(a[0]); if(/^(rename|copyFile|link|symlink)Sync$/.test(k))a[1]=back(a[1]); return real[k].apply(real,a); }; });",
  "M._load=function(n){ if(n==='path')return win; if(n==='fs')return shim; if(/\\\\/.test(n))arguments[0]=back(n); return load.apply(this,arguments); };"].join('\n'));
function runOnce(win){
  var proj=path.join(tmp,win?'win':'posix'); fs.mkdirSync(proj);
  function write(f,t){ fs.writeFileSync(path.join(proj,f),t); }
  function node(script,args,may){
    if(script==='packet.js')args=args.concat(['--session-model','Test Model 1.0']); // the session stays on its model
    var r=cp.spawnSync(process.execPath,(win?['-r',preload]:[]).concat([path.join(scripts,script)],args),{cwd:proj,encoding:'utf8',timeout:20000});
    check(may||r.status===0,(win?'path.win32: ':'')+script+' '+args.slice(2).join(' ')+': exit '+r.status+' '+(r.stderr||r.stdout).slice(0,300));
    return r;
  }
  write('draft.md','Dear board,\n\nBuy it. The ask lands in the first line.\n'); write('rev.md','Dear board,\n\nBuy it now. The ask lands in the first line.\n'); write('brief.md','A CEO, one page.\n'); write('sfq.md','Where is it weak?\n'); write('sn.md','Read each other.\n');
  var made=node('new-run.js',['--draft','draft.md','--brief','brief.md','--name','letter','--model','Test Model 1.0']).stdout.trim().replace(/\\/g,'/');
  var run=path.join(proj,'combat-writing','runs',path.posix.basename(made)), rel=function(r,s){ return path.join(run,'rounds',r,s); };
  var LONG='RATING: 6/10\n'+new Array(900).join('word ')+'\n', GOOD='RATING: 8/10\n"The ask lands" and the close still waits.\n';
  ['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',run,'--round','01-sparring','--seat',s,'--rate']); });
  // seat-1: a first answer over the cap, checked and refused, then a second, checked. seat-2: an answer, then its packet rebuilt.
  fs.writeFileSync(rel('01-sparring','seat-1.answer.md'),LONG); node('check-answer.js',[rel('01-sparring','seat-1.answer.md'),'--run',run],true);
  fs.writeFileSync(rel('01-sparring','seat-1.answer.md'),GOOD); node('check-answer.js',[rel('01-sparring','seat-1.answer.md'),'--run',run]);
  fs.writeFileSync(rel('01-sparring','seat-2.answer.md'),GOOD.replace('8','6')); node('check-answer.js',[rel('01-sparring','seat-2.answer.md'),'--run',run]);
  node('packet.js',['--run',run,'--round','01-sparring','--seat','seat-2']);
  node('add-draft.js',['--run',run,'--file','rev.md']);
  ['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',run,'--round','02-battle','--seat',s,'--sn','sn.md']); fs.writeFileSync(rel('02-battle',s+'.answer.md'),'Answer\nThe close waits.\nTo the crew\nNone.\n'); node('check-answer.js',[rel('02-battle',s+'.answer.md'),'--run',run]); });
  node('packet.js',['--run',run,'--round','02-battle','--seat','seat-1','--crew']); fs.writeFileSync(rel('02-battle','seat-1.crew.answer.md'),'I agree with seat-2: "The close waits."\n'); node('check-answer.js',[rel('02-battle','seat-1.crew.answer.md'),'--run',run]);
  node('packet.js',['--run',run,'--round','03-battle','--seat','seat-1','--sfq','sfq.md']); fs.writeFileSync(rel('03-battle','seat-1.answer.md'),'Answer\nThe close.\nTo the crew\nNone.\n'); node('check-answer.js',[rel('03-battle','seat-1.answer.md'),'--run',run]);
  [['sn','S/N RATIO: 70%\nSignal: the ask. Noise: the close.\n'],['redflag','NO RED FLAGS\nNothing stands out.\n']].forEach(function(f){ node('packet.js',['--run',run,'--round','04-final','--seat','seat-1','--final',f[0]]); fs.writeFileSync(rel('04-final','seat-1.'+f[0]+'.answer.md'),f[1]); node('check-answer.js',[rel('04-final','seat-1.'+f[0]+'.answer.md'),'--run',run]); });
  var short=node('render-record.js',['--run',run,'--short']).stdout; node('render-record.js',['--run',run]); var state=node('render-state.js',['--run',run]).stdout;
  var log=fs.readFileSync(path.join(run,'log.jsonl'),'utf8').trim().split('\n').map(function(l){ return JSON.parse(l); });
  // The run's name holds the minute it was made in, and the two runs can fall in two minutes.
  // The run folder's own absolute path is said to the person as their system writes it: the same place, in either form.
  var native=made.replace(/\//g,'\\'), escaped=JSON.stringify(native).slice(1,-1);
  function plain(t){ return t.split(escaped).join('RUN').split(native).join('RUN').replace(/RUN\\+/g,'RUN/').split(made).join('RUN').split(run).join('RUN').split(proj).join('PROJ').split(path.posix.basename(made)).join('RUN-ID').replace(/\d{4}-\d\d-\d\d[T ]\d\d:\d\d(:\d\d(\.\d+)?)?Z?/g,'WHEN').replace(/\b[0-9a-f]{12,64}\b/g,'HASH'); }
  return {log:log,short:plain(short),record:plain(fs.readFileSync(path.join(run,'record.md'),'utf8')),state:plain(state)};
}
var posix=runOnce(false), win=runOnce(true);
function paths(log){ var out=[]; log.forEach(function(e,i){ (function walk(o,at){ Object.keys(o||{}).forEach(function(k){ var v=o[k]; if(typeof v==='string'&&/^(file|answer|kept|packet|vault)$/.test(k))out.push(i+' '+e.event+' '+at+k+': '+v); else if(v&&typeof v==='object')walk(v,at+k+'.'); }); })(e,''); }); return out.map(function(l){ return l.replace(/\.[0-9a-f]{12}\.md$/,'.HASH.md'); }); }
var pw=paths(win.log), pp=paths(posix.log);
check(pp.some(function(l){ return / kept: rounds\/01-sparring\/seat-2\.packet\.HASH\.md$/.test(l); })&&pp.some(function(l){ return / answer: rounds\/01-sparring\/seat-2\.answer\.md$/.test(l); }),'the ground: the run must rebuild a packet with an answer beside it');
check(pp.filter(function(l){ return /answer\.checked file: rounds\/(04-final\/seat-1\.(sn|redflag)|02-battle\/seat-1\.crew|03-battle\/seat-1)\.answer\.md$/.test(l); }).length===4,'the ground: the run must check the two final reads, a second pass and a sharing round');
var slashed=pw.filter(function(l){ return l.indexOf('\\')>=0; });
check(slashed.length===0,'path.win32: '+slashed.length+' logged paths carry a backslash, the first '+JSON.stringify(slashed.slice(0,3)));
check(pw.join('\n')===pp.join('\n'),'path.win32: the log must name the same paths as the run on this system');
['short','record','state'].forEach(function(k){
  var a=posix[k].split('\n'), b=win[k].split('\n'), at=a.findIndex(function(l,i){ return l!==b[i]; });
  check(posix[k]===win[k],'path.win32: the '+k+' differs, first at line '+(at+1)+': '+JSON.stringify(String(b[at]).slice(0,220))+' for '+JSON.stringify(String(a[at]).slice(0,220)));
});
// The rule itself, given Windows' paths, and the add-on's copy of it.
var lib=require(path.join(scripts,'lib.js')), crewLib=require(path.join(crew,'crew-lib.js'));
[['lib.js',lib],['crew-lib.js',crewLib]].forEach(function(p){
  var f=p[1].loggedPath; if(typeof f!=='function')return check(false,p[0]+': no loggedPath');
  check(f('C:\\w\\run','C:\\w\\run\\rounds\\01-sparring\\seat-1.packet.md',path.win32)==='rounds/01-sparring/seat-1.packet.md',p[0]+': loggedPath gives forward slashes for a Windows path');
  check(f('/w/run','/w/run/rounds/01-sparring/a\\b.md',path.posix)==='rounds/01-sparring/a\\b.md',p[0]+': a backslash in a name on this system is the name\'s own');
});
check(String(lib.loggedPath)===String(crewLib.loggedPath),'crew-lib.js: loggedPath is lib.js\'s, word for word');
['plugins/combat-writing/scripts/packet.js','plugins/combat-writing-crew/server.js'].forEach(function(f){
  var bad=fs.readFileSync(path.join(root,f),'utf8').split('\n').filter(function(l){ return /(file|answer|packet|kept)\s*[:=]\s*path\.relative\(/.test(l); });
  check(bad.length===0,f+': '+bad.length+' line(s) log path.relative as it comes');
});
fs.rmSync(tmp,{recursive:true,force:true});
failures.forEach(function(f){ console.log('FAIL '+f); });
console.log((failures.length?'logged_path_check: '+failures.length+' failure(s), ':'logged_path_check: all passed, ')+checks+' checks');
process.exit(failures.length?1:0);
