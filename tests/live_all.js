// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// live_all.js: the five live proofs in one command, and the one line that records their pass.
// Not part of CI: each proof needs a running Claude Code on this machine and spends a few short
// model calls. Run it from a plain terminal before a release that changed a hook, and after a
// Claude Code update.
//
// Why it exists: the plugin's hooks are proved against a real session by five files of this
// folder (no_node_live, seat_scope_live, session_start_live, show_result_live, start_model_live),
// and nothing held that they were run before a release was cut: the hooks named the Claude Code
// version they were proved on, and no check compared it. Now tests/proved_check.js --release,
// the run before a release, fails when the hook files differ from the ones the last recorded
// pass ran on; CI runs it with no flag, where the difference is a NOTE line (card 625). This
// file makes the pass and prints its record.
//
// What it does: finds the Claude Code to prove once and hands every proof that one file, so an
// update that lands meanwhile cannot split the pass over two versions. Asks it once whether it
// is signed in (`claude auth status`, which calls no model) and stops there when it is not,
// before anything is spent. Then runs the five proofs one after another, each as its own
// process, names each as it starts, and prints its FAIL and measured lines and its last line; a
// proof that ends badly with no FAIL line of its own is named with its error, and all it printed
// is shown. One that fails does not stop the rest. The answer of the sign-in check holds the
// account's details, so one word of it is read, loggedIn, and none of it is printed.
// When all five exit 0 on one Claude Code version it prints one line,
//
//   LIVE-PROOFS {"claude":"<version>","hooks":"<sha256>","proofs":[...],"at":"<date>"}
//
// the record. It writes no file: the line is handed to a build session, which writes it to
// tests/live-proofs.json and moves the version constants to it in the same commit;
// tests/proved_check.js then holds the record, the constants and the hook files to each other.
// A proof that fails, or that cannot run here (exit 2), means no record line.
//
// The hash (hooksHash, also used by tests/proved_check.js): sha256 over the files a live proof
// proves against the host, in a fixed order, each as its path and its bytes: the hooks folder's
// hooks.json and four scripts, agents/seat.md, and the three files under scripts/
// the hooks load at run time (lib.js and markdown.js, which seat-stop.js
// requires, and render-record.js, which show-result.js starts). tests/proved_check.js measures
// that set from hooks.json by the require graph and fails when a file in it is missing here. The lines that hold a version
// constant (PROVED_ON, START_READ_ON, STARTED_READ_ON) are read with the version left out, so
// moving a constant to the version of a new pass does not itself ask for another pass.
//
// The proofs load this file for the reading they share (sessionOf, signedOut, broken): what a
// child session printed, whether it says to sign in, and which of its hooks could not start.
// tests/live_proofs_check.js runs the five and this file on a stand-in host, in CI.
//
// Run from the repo root:   node tests/live_all.js      (CLAUDE_BIN=<path> to pick a binary)
// Exit 0 when all five passed; exit 1 when one failed; exit 2 when one could not be run here.

var fs=require('fs'), path=require('path'), cp=require('child_process'), crypto=require('crypto');
var repo=path.join(__dirname,'..'), plugin=path.join(repo,'plugins','combat-writing');
var PROOFS=['no_node_live','seat_scope_live','session_start_live','show_result_live','start_model_live'];
var PROVED_FILES=['hooks/hooks.json','hooks/seat-scope.js','hooks/seat-stop.js','hooks/session-start.js','hooks/show-result.js','agents/seat.md','scripts/lib.js','scripts/markdown.js','scripts/render-record.js'];
var VERSION_LINE=/^(var (?:PROVED_ON|START_READ_ON|STARTED_READ_ON)=)'[^'\n]*';$/gm;
// `read` is the reader of a file by its place in the plugin folder; the test hands its own to try the rule on changed text.
function hooksHash(read){
  read=read||function(rel){ return fs.readFileSync(path.join(plugin,rel),'utf8'); };
  var h=crypto.createHash('sha256');
  PROVED_FILES.forEach(function(rel){
    var text=String(read(rel)).replace(VERSION_LINE,"$1'';");
    h.update(rel+'\n'); h.update(String(Buffer.byteLength(text))+'\n'); h.update(text);
  });
  return h.digest('hex');
}
// WHAT A CHILD SESSION PRINTED (`--output-format stream-json --include-hook-events`), read once for all five proofs.
// events: its lines as objects. reply: the last result's text. plugins: the names the host loaded, null when it named
// none. hooks(event): the answers of the hooks that ran on that event, each with stdout, stderr and exit_code. failed:
// the words of a FAIL line for a session that did not exit 0, its own reason in them: the host says some reasons on its
// error stream and some, a signed-out login among them, only in what it prints.
function sessionOf(child){
  var events=[], plain=[];
  String(child.stdout||'').split('\n').forEach(function(l){ if(!l.trim())return; try{ events.push(JSON.parse(l)); }catch(e){ plain.push(l.trim()); } });
  var result=events.filter(function(e){ return e&&e.type==='result'; }).pop(), init=events.filter(function(e){ return e&&e.type==='system'&&e.subtype==='init'; })[0];
  var reply=String(result&&result.result||'');
  var said=[child.error&&child.error.message,String(child.stderr||'').trim(),plain.slice(-3).join(' '),reply].filter(Boolean).map(function(s){ return s.replace(/\s+/g,' ').slice(0,400); });
  return {
    events:events, reply:reply,
    plugins:init&&Array.isArray(init.plugins)?init.plugins.map(function(p){ return p&&p.name; }):null,
    hooks:function(event){ return events.filter(function(e){ return e&&e.type==='system'&&e.subtype==='hook_response'&&e.hook_event===event; }); },
    failed:'exit '+child.status+(child.signal?', stopped by '+child.signal:'')+', it said: '+(said.join(' | ')||'nothing')
  };
}
// A child session that ended because Claude Code is not signed in proves nothing about a hook: the proof stops there
// with this error, and says so in one line in place of a failure for each thing the session never did.
function signedOut(child){
  if(child.status===0)return;
  var s=sessionOf(child);
  if(/\/login\b/.test(s.failed))throw {cannot:'Claude Code is not signed in, so no session ran ('+s.failed+'). Sign in with `claude auth login`, then run this again'};
}
// The hook answers that say the command could not start, for the reason `why` names: a failed exit and the words.
function broken(answers,why){ return answers.filter(function(a){ return a.exit_code!==0&&a.exit_code!==undefined&&why.test(String(a.stderr)); }); }
if(require.main!==module){ module.exports={hooksHash:hooksHash,PROOFS:PROOFS,PROVED_FILES:PROVED_FILES,sessionOf:sessionOf,signedOut:signedOut,broken:broken}; return; }

// The one Claude Code all five prove: the file itself, behind the link an update moves.
function find(name){ var dirs=(process.env.PATH||'').split(path.delimiter); for(var i=0;i<dirs.length;i++){ var p=path.join(dirs[i],name); try{ fs.accessSync(p,fs.constants.X_OK); if(fs.statSync(p).isFile())return p; }catch(e){} } return null; }
var claude=process.env.CLAUDE_BIN||find('claude')||'claude';
try{ claude=fs.realpathSync(claude); }catch(e){}
var there=cp.spawnSync(claude,['--version'],{encoding:'utf8',timeout:60000});
if(there.status!==0){ console.log('live_all: cannot run Claude Code ('+claude+'): '+String(there.error&&there.error.message||there.stderr||'exit '+there.status).trim().split('\n')[0]+'. No proof was started.'); process.exit(2); }
// The sign-in, asked once, before a model is called. Only a plain "no" stops the run: a version that cannot answer is said and passed over.
var status=cp.spawnSync(claude,['auth','status','--json'],{encoding:'utf8',timeout:60000}), loggedIn=null;
try{ loggedIn=JSON.parse(status.stdout).loggedIn; }catch(e){}
if(loggedIn===false){ console.log('live_all: Claude Code is not signed in, so no proof was started and nothing was spent. Sign in with `claude auth login`, then run this again.'); process.exit(2); }
if(loggedIn!==true)console.log('measured: `claude auth status` gave no answer this file can read (exit '+status.status+'), so the sign-in was not checked first');

var results=[], versions=[];
PROOFS.forEach(function(name){
  console.log('running '+name+' ...');
  var r=cp.spawnSync(process.execPath,[path.join(__dirname,name+'.js')],{cwd:repo,env:Object.assign({},process.env,{CLAUDE_BIN:claude}),encoding:'utf8',maxBuffer:64*1024*1024});
  var out=String(r.stdout||'')+String(r.stderr||''), lines=out.trim().split('\n'), last=lines[lines.length-1]||'';
  var v=(/on Claude Code (\d+\.\d+\.\d+)/.exec(last)||[])[1]||null;
  if(v)versions.push(v);
  results.push({name:name,status:r.status,version:v});
  lines.filter(function(l){ return /^(FAIL|measured:)/.test(l); }).forEach(function(l){ console.log('  '+l); });
  // Ended badly and no FAIL line says why: the error's own line, named, then all the proof printed.
  if(r.status!==0&&r.status!==2&&!/^FAIL/m.test(out)){
    var why=lines.filter(function(l){ return /^\s*(?:Uncaught )?[A-Za-z]*Error\b/.test(l); })[0];
    console.log('  FAIL '+name+' stopped before it could report: '+(why?why.trim():r.error?r.error.message:r.signal?'stopped by '+r.signal:'exit '+r.status+' and no error line')+'. All it printed:');
    lines.forEach(function(l){ console.log('    | '+l); });
    return;
  }
  console.log(last||(name+': no output, exit '+r.status));
});
var passed=results.filter(function(r){ return r.status===0; }), cannot=results.filter(function(r){ return r.status===2; });
var one=versions.filter(function(v,i,a){ return a.indexOf(v)===i; });
console.log('');
if(passed.length===PROOFS.length&&one.length===1&&versions.length===PROOFS.length){
  console.log('LIVE-PROOFS '+JSON.stringify({claude:one[0],hooks:hooksHash(),proofs:PROOFS,at:new Date().toISOString().slice(0,10)}));
  console.log('All five passed. Hand the line above to the build session: it is the record tests/proved_check.js reads.');
  process.exit(0);
}
console.log('live_all: '+passed.length+' of '+PROOFS.length+' passed'+(cannot.length?', '+cannot.length+' could not run here ('+cannot.map(function(r){ return r.name; }).join(', ')+')':'')+(one.length>1?', on more than one Claude Code version ('+one.join(', ')+')':'')+'. No record line: a record is a pass of all five on one version.');
process.exit(cannot.length&&passed.length+cannot.length===PROOFS.length?2:1);
