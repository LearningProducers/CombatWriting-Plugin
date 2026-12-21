// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// proved_check.js: the hooks were proved live before this change is released (issue 261).
// The plugin's hooks are proved against a real Claude Code session by the five live proofs of
// this folder, which CI cannot run. Until this check, a hook could change and a release be cut
// with no proof run: the hooks named the version they were last proved on, and nothing compared
// it. Now a pass of the five on one Claude Code version is a record, tests/live-proofs.json, one
// line that tests/live_all.js prints, and this check holds three things to each other: the
// record, the hook files, and the version constants.
//
// What it pins:
//   - tests/live-proofs.json is there and whole: the Claude Code version, the hash of the hook
//     files the pass ran on, the five proofs by name, the date.
//   - The hash in the record is the hash of the hook files as they stand (hooksHash in
//     tests/live_all.js: hooks.json, no-node.json, the four hook scripts, agents/seat.md, and
//     scripts/lib.js, scripts/markdown.js and scripts/render-record.js, which the hooks load).
//     Run with --release, before a release, a hook file changed since the recorded pass fails
//     this check, with the command to run. Run with no argument, as CI runs it on every pull
//     request and every push to main, the same change prints one NOTE line and fails nothing:
//     the live proofs are run once before each release, never after every merge (card 625,
//     the pick of 2026-12-20). Any other argument fails, so a misspelt --release is never read
//     as a plain run. The cost of covering scripts/: lib.js changes far more often than the
//     hooks, so most releases will ask for one live pass by hand before the --release run is
//     green.
//   - CI's checks job runs every check with no argument, so the release leg stays out of it:
//     every line of .github/workflows/checks.yml that starts a check with node "$f" holds
//     nothing else, no line names proved_check, and none holds --release.
//   - The flag reaches the verdict. On a copy of the tree, the record is read as JSON and
//     written back with its hooks field set: first to a hash that differs from the files' own,
//     then to the files' own. With the first, this check run as a program fails with --release
//     on the stale record's own line and passes with a NOTE line without it; tests/run_all.js
//     with --release fails the check on that line, and without it shows the NOTE right under
//     the check's ok line; run_all refuses a misspelt flag, and a bad value after a second
//     --profile, with its own line and no test run. With the second, --release passes. (The
//     copy's own run skips this leg: CW_PROVED_COPY is set on it, so a shell that already
//     carries that variable skips it too.)
//   - The hash covers every file the hooks load at run time (card 625, DONE WHEN 11). The set is
//     measured, never listed by hand: from each file hooks/hooks.json runs, each require( with
//     no space before the bracket, holding a literal that starts ./ or ../, and each
//     path.join(<name>,'<file>.js') whose file name holds letters, digits, _ and - and no dot,
//     that names a file of the plugin, the literal in single or double quotes, followed through
//     each file found; a line that is a comment, a // line or a /* */ block opening a line, is
//     read as no code. A file
//     in that set missing from PROVED_FILES fails, and so does a file in PROVED_FILES the set no
//     longer holds, agents/seat.md alone excepted (the host loads it to start a reader; no hook
//     does).
//   - The version constants name the record's version: PROVED_ON and START_READ_ON in
//     hooks/seat-scope.js, PROVED_ON and STARTED_READ_ON in hooks/show-result.js, PROVED_ON in
//     tests/session_start_live.js.
//   - The hash's own rule: a version constant moved changes nothing; any other byte of a hook
//     file changed, a file left out, or two files' text swapped, changes it.
//   - Every *_live.js file of this folder is one of the five the runner runs, and the reverse.
//
// What it does not pin, said so that its pass is read for what it is:
//   - That the five ran. The record's hash is one anyone can compute from the ten files with no
//     proof run, so this check cannot tell a line written after a pass from one written with
//     none: that the five ran is the word of whoever ran them.
//   - A file a hook reaches by a path the graph cannot read: a require or a script named
//     through a variable, a computed name, or a program outside the plugin. The graph reads
//     literals alone, in the two shapes above; a hook that loads a file another way (a space
//     before require's bracket, a dot inside a started script's name) leaves it out of the set. A comment
//     after code on the same line is read as code, so a require named there joins the set and
//     fails the check, loudly, until the list or the comment changes.
//   - That a release was preceded by a --release run. CI's tag job still makes a GitHub Release
//     on every merge that moves a version; the release this run is for is the one taken to the
//     directory, and running it is a step of that release.
//   - The Claude Code on the machine. The record is compared to the files, never to a host: a
//     Claude Code newer than the record's version leaves this check passing.
//
// Run from the repo root:   node tests/proved_check.js [--release]
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path');
var root=path.join(__dirname,'..'), plugin=path.join(root,'plugins','combat-writing');
var live=require('./live_all.js');
var failures=[], passes=0, notes=[];
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
var args=process.argv.slice(2), RELEASE=args.length===1&&args[0]==='--release';
check(args.length===0||RELEASE,'proved_check takes one argument, --release, or none; it was given '+JSON.stringify(args));
var RUN='run `node tests/live_all.js` from a plain terminal and hand its LIVE-PROOFS line to a build session, which writes it to tests/live-proofs.json and moves the version constants to it';

// The runner and the folder agree on which files are live proofs.
var onDisk=fs.readdirSync(__dirname).filter(function(n){ return /_live\.js$/.test(n); }).map(function(n){ return n.replace(/\.js$/,''); }).sort();
check(onDisk.join(',')===live.PROOFS.slice().sort().join(','),'tests/live_all.js runs '+live.PROOFS.join(', ')+'; the folder holds '+onDisk.join(', ')+': the two must be the same files');
// KL-stop: the stop hook is hashed into the record, and no live proof runs it. While no *_live.js file names
// SubagentStop, the known limit and the README's hook row must say so, so the record is not read as a proof of it.
var stopProved=onDisk.some(function(n){ return /SubagentStop/.test(fs.readFileSync(path.join(__dirname,n+'.js'),'utf8')); });
if(!stopProved){
  var kl=fs.readFileSync(path.join(__dirname,'..','docs','known-limits.md'),'utf8'), rm=fs.readFileSync(path.join(__dirname,'..','README.md'),'utf8');
  var stopRow=(/^\| `SubagentStop` \|[^\n]*/m.exec(rm)||[''])[0];
  check(/\nId: KL-stop\n/.test(kl)&&/no live proof/.test(kl.slice(kl.indexOf('Id: KL-stop'))),'KL-stop: no live proof runs the stop hook, and docs/known-limits.md must say so under KL-stop');
  check(/no live proof/i.test(stopRow),'KL-stop: no live proof runs the stop hook, and the README\'s SubagentStop row must say so');
}

// THE HOOKS' LOAD GRAPH (card 625, DONE WHEN 11). `read(rel)` gives a plugin file's text, or null when it
// is not there; the test hands its own to try the rule on changed text.
function hookLoaded(read){
  var seen={}, order=[];
  function visit(rel){
    if(seen[rel])return; seen[rel]=true; order.push(rel);
    if(!/\.js$/.test(rel))return;
    var src=read(rel); if(src===null)return;
    src=src.replace(/^[ \t]*\/\*[\s\S]*?\*\//gm,'').replace(/^[ \t]*\/\/.*$/gm,'');
    var dir=path.posix.dirname(rel), m, req=/require\(\s*(['"])(\.{1,2}\/(?:(?!\1)[^\n])+)\1\s*\)/g, run=/path\.join\(\s*[A-Za-z_$][\w$]*\s*,\s*(['"])([A-Za-z0-9_-]+\.js)\1\s*\)/g;
    while((m=req.exec(src)))visit(path.posix.normalize(path.posix.join(dir,m[2])));
    while((m=run.exec(src)))['scripts/','hooks/'].forEach(function(f){ if(read(f+m[2])!==null)visit(f+m[2]); });
  }
  var hj=read('hooks/hooks.json')||'', start=/\$\{CLAUDE_PLUGIN_ROOT\}\/([A-Za-z0-9_.\/-]+?\.(?:json|js))(?![A-Za-z0-9])/g, s;
  visit('hooks/hooks.json');
  while((s=start.exec(hj)))visit(s[1]);
  return order.sort();
}
function plainRead(rel){ try{ return fs.readFileSync(path.join(plugin,rel),'utf8'); }catch(e){ return null; } }
var loaded=hookLoaded(plainRead);
loaded.forEach(function(rel){ check(live.PROVED_FILES.indexOf(rel)>=0,'hooksHash: '+rel+' is loaded by the hooks at run time (measured from hooks/hooks.json by the require graph) and is missing from PROVED_FILES in tests/live_all.js; a change to it would leave this check passing'); });
function notLoaded(list,set){ return list.filter(function(rel){ return rel!=='agents/seat.md'&&set.indexOf(rel)<0; }); }
notLoaded(live.PROVED_FILES,loaded).forEach(function(rel){ check(false,'hooksHash: '+rel+' is in PROVED_FILES and no hook loads it any more; take it out, or name why it stays'); });
check(notLoaded(live.PROVED_FILES.concat(['scripts/packet.js']),loaded).join(',')==='scripts/packet.js','the load graph: a file in PROVED_FILES that no hook loads, scripts/packet.js added to the list, must be named, and agents/seat.md never');
// The graph's own rule, tried on text of the test's own: it must reach the files the hooks load today by both roads,
// and a require or a started script added to a hook must reach a new file.
check(['hooks/seat-scope.js','scripts/lib.js','scripts/markdown.js','scripts/render-record.js'].every(function(r){ return loaded.indexOf(r)>=0; }),'the load graph: from hooks/hooks.json it must reach hooks/seat-scope.js (required by the hooks), scripts/lib.js and scripts/markdown.js (required) and scripts/render-record.js (started); it reached '+loaded.join(', '));
function withText(rel,add){ return function(r){ return r===rel?plainRead(r)+add:plainRead(r); }; }
check(hookLoaded(withText('hooks/seat-stop.js',"\nrequire('../scripts/packet.js');")).indexOf('scripts/packet.js')>=0,'the load graph: a require of ../scripts/packet.js added to hooks/seat-stop.js must reach scripts/packet.js');
check(hookLoaded(withText('scripts/markdown.js',"\nrequire('./announce.js');")).indexOf('scripts/announce.js')>=0,'the load graph: a require added to scripts/markdown.js, two steps from a hook, must reach the file it names');
check(hookLoaded(withText('hooks/show-result.js',"\ncp.spawnSync(process.execPath,[path.join(scripts,'render-board.js')]);")).indexOf('scripts/render-board.js')>=0,'the load graph: a script started by path.join(scripts,\'render-board.js\') in hooks/show-result.js must reach scripts/render-board.js');
// Double quotes are literals too; a comment is no code.
check(hookLoaded(withText('hooks/session-start.js','\nvar meta=require("../scripts/packet.js");')).indexOf('scripts/packet.js')>=0,'the load graph: a require in double quotes, require("../scripts/packet.js") added to hooks/session-start.js, must reach scripts/packet.js');
check(hookLoaded(withText('hooks/show-result.js','\ncp.spawnSync(process.execPath,\n  [path.join(scripts,"render-state.js"),\'--run\',runDir]);')).indexOf('scripts/render-state.js')>=0,'the load graph: a script started by path.join(scripts,"render-state.js") in double quotes in hooks/show-result.js must reach scripts/render-state.js');
check(hookLoaded(withText('hooks/session-start.js',"\n// require('../scripts/budget.js');\n  // cp.spawnSync(process.execPath,[path.join(scripts,'render-state.js')]);")).every(function(r){ return r!=='scripts/budget.js'&&r!=='scripts/render-state.js'; }),'the load graph: a require or a started script on a // comment line must not join the set');
check(hookLoaded(withText('hooks/session-start.js',"\n/* the old road:\n   require('../scripts/budget.js');\n*/")).indexOf('scripts/budget.js')<0,'the load graph: a require inside a /* */ block opening a line must not join the set');

// The hash's own rule, tried on text of the test's own.
function reader(change){ return function(rel){ var t=fs.readFileSync(path.join(plugin,rel),'utf8'); return change?change(rel,t):t; }; }
var now=live.hooksHash();
check(/^[0-9a-f]{64}$/.test(now)&&now===live.hooksHash(reader(null)),'hooksHash: a sha256 in hex, the same on two reads');
check(now===live.hooksHash(reader(function(rel,t){ return t.replace(/^var PROVED_ON='[^']*';$/m,"var PROVED_ON='9.9.9';").replace(/^var START_READ_ON='[^']*';$/m,"var START_READ_ON='9.9.9';").replace(/^var STARTED_READ_ON='[^']*';$/m,"var STARTED_READ_ON='9.9.9';"); })),'hooksHash: moving a version constant must not change the hash');
live.PROVED_FILES.forEach(function(file){
  check(now!==live.hooksHash(reader(function(rel,t){ return rel===file?t+' ':t; })),'hooksHash: one byte added to '+file+' must change the hash');
});
check(now!==live.hooksHash(reader(function(rel,t){ return rel==='hooks/seat-scope.js'?t.replace("var SEAT_TYPE='cw:seat';","var SEAT_TYPE='cw:seat' ;"):t; })),'hooksHash: a change on a line that holds no version constant must change the hash');
var a=live.PROVED_FILES[2], b=live.PROVED_FILES[4];
check(now!==live.hooksHash(reader(function(rel,t){ return rel===a?fs.readFileSync(path.join(plugin,b),'utf8'):rel===b?fs.readFileSync(path.join(plugin,a),'utf8'):t; })),'hooksHash: two files\' text swapped must change the hash');
check(live.PROVED_FILES.slice(0,7).join(',')==='hooks/hooks.json,hooks/no-node.json,hooks/seat-scope.js,hooks/seat-stop.js,hooks/session-start.js,hooks/show-result.js,agents/seat.md'&&fs.readdirSync(path.join(plugin,'hooks')).sort().join(',')==='hooks.json,no-node.json,seat-scope.js,seat-stop.js,session-start.js,show-result.js','hooksHash: the files hashed are every file of the hooks folder and the agent file; the folder holds '+fs.readdirSync(path.join(plugin,'hooks')).sort().join(','));

// THE RELEASE LEG (card 625, the pick of 2026-12-20): a stale record fails a --release run and is a NOTE on any
// other. `stale` is the verdict on two hashes; the test tries it on values of its own.
function stale(recordHash,filesHash,release){
  if(recordHash===filesHash)return {fail:false,note:null};
  var line='the hook files changed since the live proofs last passed: the record holds '+String(recordHash).slice(0,12)+', the files hash to '+String(filesHash).slice(0,12);
  return release?{fail:true,note:line}:{fail:false,note:line+'; this fails a release run (node tests/proved_check.js --release) until a new pass is recorded'};
}
check(stale('a'.repeat(64),'b'.repeat(64),true).fail===true&&stale('a'.repeat(64),'b'.repeat(64),false).fail===false&&!!stale('a'.repeat(64),'b'.repeat(64),false).note&&stale('a'.repeat(64),'a'.repeat(64),true).fail===false&&stale('a'.repeat(64),'a'.repeat(64),false).note===null,'the release leg: two hashes that differ must fail a --release run and only print a NOTE on a plain run; two that agree must do neither');
var workflow=fs.readFileSync(path.join(root,'.github','workflows','checks.yml'),'utf8');
// Every start of a check: a node line naming $f holds `node "$f" || rc=1` and nothing else; no line names
// proved_check, so it runs through the loop alone; no line holds --release.
function workflowStrays(text){ return text.split('\n').filter(function(l){ return /proved_check|--release/.test(l)||(/\bnode\b.*\$\{?f\b/.test(l)&&!/^\s+node "\$f" \|\| rc=1$/.test(l)); }); }
check(/^\s+for f in tests\/\*_check\.js; do$/m.test(workflow)&&/^\s+node "\$f" \|\| rc=1$/m.test(workflow)&&workflowStrays(workflow).length===0,'.github/workflows/checks.yml: CI must run every check as node "$f" with no argument, name proved_check nowhere and never hold --release, so the stale record fails a release run and not every merge; these lines stray: '+JSON.stringify(workflowStrays(workflow)));
check(['          mode=release\n          node tests/proved_check.js --"$mode" || rc=1','            node "$f" --"$mode" || rc=1','            node $f --release || rc=1','          echo --release'].every(function(add){ return workflowStrays(workflow+'\n'+add+'\n').length>0; }),'the workflow guard: a run of proved_check by name, an argument after node "$f", node $f with --release, and --release on a line of its own must each be named');

// THE FLAG REACHES THE VERDICT: the check and the runner run as programs on a copy of the tree whose record is stale.
if(!process.env.CW_PROVED_COPY){
  var os=require('os'), cp=require('child_process'), tmp=fs.mkdtempSync(path.join(os.tmpdir(),'proved-'));
  try{
    var copy=function(rel){ fs.cpSync(path.join(root,rel),path.join(tmp,rel),{recursive:true}); };
    ['tests/proved_check.js','tests/live_all.js','tests/run_all.js','docs/known-limits.md','README.md','.github/workflows/checks.yml','plugins/combat-writing/hooks','plugins/combat-writing/agents','plugins/combat-writing/scripts'].forEach(copy);
    onDisk.forEach(function(n){ copy('tests/'+n+'.js'); });
    // The record read as JSON, its hooks field set: whatever its spacing, a stale one differs from the files' own hash.
    var realText=fs.readFileSync(path.join(__dirname,'live-proofs.json'),'utf8');
    var setHooks=function(text,h){ var r=JSON.parse(text); r.hooks=h; return JSON.stringify(r)+'\n'; }, withHooks=function(h){ return setHooks(realText,h); };
    var spaced=JSON.stringify(JSON.parse(realText),null,2), z='f'.repeat(64);
    check(JSON.parse(setHooks(spaced,z)).hooks===z&&JSON.parse(setHooks(realText,z)).hooks===z,'the copy\'s record: its hooks field must be set whatever the record\'s spacing');
    var staleHash=now.slice(0,-1)+(now.slice(-1)==='0'?'1':'0'), staleRecord=withHooks(staleHash);
    var env=Object.assign({},process.env,{CW_PROVED_COPY:'1'});
    var go=function(script,a){ var r=cp.spawnSync(process.execPath,[path.join(tmp,'tests',script)].concat(a),{cwd:tmp,encoding:'utf8',env:env,timeout:120000}); return {code:r.status,out:(r.stdout||'')+(r.stderr||'')}; };
    fs.writeFileSync(path.join(tmp,'tests','live-proofs.json'),staleRecord);
    var r1=go('proved_check.js',['--release']), r2=go('proved_check.js',[]);
    check(staleHash!==now&&r1.code===1&&/^FAIL the hook files changed since the live proofs/m.test(r1.out),'the release run: proved_check.js --release on a stale record must exit 1 naming the stale record; it exited '+r1.code+'\n'+r1.out);
    check(r2.code===0&&/^NOTE the hook files changed since the live proofs/m.test(r2.out),'the plain run: proved_check.js with no flag on a stale record must exit 0 with a NOTE line; it exited '+r2.code+'\n'+r2.out);
    var r3=go('run_all.js',['--release','--no-screen','--no-validate']), r4=go('run_all.js',['--no-screen','--no-validate']);
    // The check's failure is the stale record's own line, under the check's FAIL line: a flag handed on misspelt fails on another line.
    check(r3.code===1&&/^FAIL tests\/proved_check\.js \(exit 1\)\n\s+FAIL the hook files changed since the live proofs/m.test(r3.out)&&!/takes one argument/.test(r3.out),'the release run: run_all.js --release on a stale record must hand the flag on, the check failing on the stale record\'s own line; it exited '+r3.code+'\n'+r3.out);
    check(r4.code===0&&/^ok   tests\/proved_check\.js\n\s+NOTE the hook files changed since the live proofs/m.test(r4.out),'the plain run: run_all.js with no flag on a stale record must exit 0 with the NOTE line right under the check\'s ok line; it exited '+r4.code+'\n'+r4.out);
    // The documented command, `node tests/run_all.js --release` and no other flag: the copy holds no screen/ and its PATH no uv
    // or claude, so the checks alone run, and the flag must reach proved_check without --no-screen or --no-validate beside it.
    var bare=Object.assign({},env,{PATH:path.join(tmp,'no-tools')});
    var r5=cp.spawnSync(process.execPath,[path.join(tmp,'tests','run_all.js'),'--release'],{cwd:tmp,encoding:'utf8',env:bare,timeout:120000}), out5=(r5.stdout||'')+(r5.stderr||'');
    check(r5.status===1&&/^FAIL tests\/proved_check\.js \(exit 1\)\n\s+FAIL the hook files changed since the live proofs/m.test(out5),'the release run: run_all.js --release alone on a stale record must hand the flag on, the check failing on the stale record\'s own line; it exited '+r5.status+'\n'+out5);
    // A refused argument: run_all's own line first, and no test's line at all.
    [['--relese','--no-screen','--no-validate'],['--profile','directory','--profile','--relese','--no-screen','--no-validate'],['--profile','directory','--profile']].forEach(function(a){
      var r=go('run_all.js',a);
      check(r.code===1&&/^FAIL (?:run_all takes |--profile takes )/.test(r.out)&&!/^(?:ok   |FAIL )(?:tests|screen)\//m.test(r.out),'run_all.js '+a.join(' ')+': must be refused with its own line before any test runs; it exited '+r.code+'\n'+r.out);
    });
    // A fresh record, the real record with its hooks field set to the hash of the copy's own files: the release run passes it.
    fs.writeFileSync(path.join(tmp,'tests','live-proofs.json'),withHooks(now));
    var r6=go('proved_check.js',['--release']);
    check(r6.code===0&&!/^NOTE /m.test(r6.out),'the release run: proved_check.js --release on a record of the files as they stand must pass with no NOTE; it exited '+r6.code+'\n'+r6.out);
  } finally { fs.rmSync(tmp,{recursive:true,force:true}); }
}

// The record.
var recordFile=path.join(__dirname,'live-proofs.json'), record=null, raw=null;
try{ raw=fs.readFileSync(recordFile,'utf8'); record=JSON.parse(raw); }catch(e){}
check(raw!==null,'tests/live-proofs.json is not there: no pass of the five live proofs is on record for these hooks; '+RUN);
if(raw!==null){
  var whole=!!record&&typeof record==='object'&&!Array.isArray(record)&&Object.keys(record).sort().join(',')==='at,claude,hooks,proofs'&&/^\d+\.\d+\.\d+$/.test(String(record.claude))&&/^[0-9a-f]{64}$/.test(String(record.hooks))&&Array.isArray(record.proofs)&&record.proofs.join(',')===live.PROOFS.join(',')&&/^\d{4}-\d\d-\d\d$/.test(String(record.at));
  check(whole,'tests/live-proofs.json must be the one line tests/live_all.js prints: the Claude Code version, the hash of the hook files, the five proofs by name and the date; it holds '+String(raw).slice(0,300));
  if(whole){
    var v=stale(record.hooks,now,RELEASE);
    if(v.fail)check(false,v.note+' (on Claude Code '+record.claude+', '+record.at+'); '+RUN);
    else{ passes++; if(v.note)notes.push(v.note+' (last pass on Claude Code '+record.claude+', '+record.at+')'); }
    [['plugins/combat-writing/hooks/seat-scope.js','PROVED_ON'],['plugins/combat-writing/hooks/seat-scope.js','START_READ_ON'],['plugins/combat-writing/hooks/show-result.js','PROVED_ON'],['plugins/combat-writing/hooks/show-result.js','STARTED_READ_ON'],['tests/session_start_live.js','PROVED_ON']].forEach(function(c){
      var v=((new RegExp("^var "+c[1]+"='([^']*)';$",'m')).exec(fs.readFileSync(path.join(root,c[0]),'utf8'))||[])[1];
      check(v===record.claude,c[0]+': '+c[1]+' is '+JSON.stringify(v)+'; the live proofs last passed on Claude Code '+record.claude+', and the constant names that version');
    });
  }
}

failures.forEach(function(f){console.log('FAIL '+f);});
notes.forEach(function(n){console.log('NOTE '+n);});
console.log((failures.length?'proved_check: '+failures.length+' failure(s), ':'proved_check: all passed, ')+passes+' checks'+(RELEASE?', the release run':''));
process.exit(failures.length?1:0);
