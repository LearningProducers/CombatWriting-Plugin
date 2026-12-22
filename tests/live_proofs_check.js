// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// live_proofs_check.js: the five live proofs and their runner, run on a stand-in host, so that a
// proof is known to go red for the thing it proves before a person spends a session on it.
//
// Why it exists: a live proof is run by hand, rarely, on a real Claude Code, and CI never runs
// one. Three of the five passed with the hook they prove left out, a record left by an
// interrupted run passed for a new one, a proof that crashed showed one line with the Node
// version, and a signed-out login read as nine failures of the hooks. None of that could be seen
// from a green suite.
//
// THE STAND-IN HOST. This file, started with --stand-in, answers as `claude` does for what the
// proofs ask of it: --version, `auth status`, `plugin list`, and a `-p` session on a --plugin-dir.
// A session runs the plugin's real hook commands through sh, with the input and the environment a
// host hands them, writes the event stream (init, one hook_response for each hook with its exit
// code, result), and does the steps the proof's prompt asks for, with no model and no network. The
// stream's shape was read from a real session of Claude Code 2.1.354, signed out, which calls no model.
// It is no proof of the host: only a live run is.
//
// What it pins, each on the repository's own files:
//   - each of the five passes on the stand-in with every hook in place (else a red below proves nothing);
//   - each goes red with its own hook left out of any one of its sessions;
//   - session_start_live goes red on a record older than its run, the hook left out of both starts;
//   - show_result_live goes red when the hook breaks and so answers nothing;
//   - a host that is not signed in: each proof exits 2 on one line that names it, and no FAIL line;
//     (a sign-in lost at a later session hides nothing the earlier one failed);
//   - a session that fails for a reason the host only prints shows that reason in the FAIL line;
//   - a hooks.json with the proof's own event left out: a FAIL line, never a stack trace alone;
//   - live_all: all five pass and one record line; not signed in, exit 2 on one line with no session
//     started; an update between two proofs, one version still; a file of the plugin missing, both
//     proofs that need it named with the error and the file, and the other proofs still run.
//
// Run from the repo root:   node tests/live_proofs_check.js
// Exit 0 on pass; exit 1 on any failure, one line each. macOS and Linux; on Windows it says so and
// passes, as the proofs do not run there. Where a system folder holds node, no_node_live cannot run and a NOTE says so.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
if(process.argv[2]==='--stand-in'){ standIn(process.argv.slice(3)); return; }
if(process.platform==='win32'){ console.log('NOTE the live proofs run their hook commands through sh and do not run on Windows'); console.log('live_proofs_check: nothing to check here'); process.exit(0); }

function standIn(a){
  var dir=process.env.CW_STAND_IN, fault=JSON.parse(process.env.CW_FAULT||'{}');
  if(a[0]==='--version'){ console.log((process.env.CW_VERSION||'9.9.1')+' (Claude Code)'); process.exit(0); }
  if(a[0]==='plugin'){ console.log('combat-writing-crew@x'); process.exit(0); }
  if(a[0]==='auth'){ if(fault.auth==='old'){ console.log("error: unknown command 'auth'"); process.exit(1); } console.log(JSON.stringify({loggedIn:!fault.auth,email:'nobody@example.invalid'})); process.exit(fault.auth?1:0); }
  function opt(n){ var i=a.indexOf(n); return i<0?null:a[i+1]; }
  var n=fs.readdirSync(dir).filter(function(f){ return /^session-/.test(f); }).length+1; fs.writeFileSync(path.join(dir,'session-'+n),'');
  if(fault.relink&&n===1){ fs.unlinkSync(fault.relink.link); fs.symlinkSync(fault.relink.to,fault.relink.link); }
  var root=opt('--plugin-dir'), prompt=a[a.length-1], js=opt('--output-format')==='stream-json';
  var name=JSON.parse(fs.readFileSync(path.join(root,'.claude-plugin','plugin.json'),'utf8')).name, table=JSON.parse(fs.readFileSync(path.join(root,'hooks','hooks.json'),'utf8')).hooks;
  var data=path.join(dir,'data',name+'-inline'), session='s'+n, answers=[];
  function ev(o){ if(js)fs.writeSync(1,JSON.stringify(o)+'\n'); }
  function end(text,code){ ev({type:'result',is_error:code!==0,result:text}); if(!js)fs.writeSync(1,text+'\n'); process.exit(code); }
  ev({type:'system',subtype:'init',plugins:[{name:name}]});
  if(fault.says&&n>=(fault.from||1))end(fault.says,1);
  if(fault.stale){ fs.mkdirSync(data,{recursive:true}); if(!fs.existsSync(path.join(data,'first-session')))fs.writeFileSync(path.join(data,'first-session'),JSON.stringify({at:new Date(Date.now()-5*60*1000).toISOString(),addon:{present:true,by:'claude plugin list'}})+'\n'); }
  var out=(fault.skip||[]).filter(function(s){ return s[0]===n; }).map(function(s){ return s[1]; });
  // One event of the host's: every hook whose matcher takes the tool runs, unless this test leaves it out. The first refusal comes back.
  function hooks(event,tool,more){
    var refusal=null;
    (table[event]||[]).forEach(function(e){
      if(tool&&e.matcher&&!new RegExp('^(?:'+e.matcher+')$').test(tool))return;
      e.hooks.forEach(function(h){
        if(out.some(function(s){ return h.command.indexOf(s)>=0; }))return;
        fs.mkdirSync(data,{recursive:true});
        var command=h.command.split('${CLAUDE_PLUGIN_ROOT}').join(root); if(fault.breaks&&command.indexOf(fault.breaks)>=0)command='echo broken >&2; exit 1';
        var r=cp.spawnSync('/bin/sh',['-c',command],{input:JSON.stringify(Object.assign({hook_event_name:event,session_id:session,cwd:process.cwd()},tool?{tool_name:tool}:{},more||{})),encoding:'utf8',env:Object.assign({},process.env,{CLAUDE_PLUGIN_DATA:data})});
        ev({type:'system',subtype:'hook_response',hook_event:event,stdout:r.stdout,stderr:r.stderr,exit_code:r.status});
        try{ var o=JSON.parse(r.stdout).hookSpecificOutput; if(o&&o.permissionDecision==='deny')refusal=refusal||o.permissionDecisionReason; }catch(x){}
      });
    });
    return refusal;
  }
  function read(file,who){ return hooks('PreToolUse','Read',Object.assign({tool_input:{file_path:file}},who))||fs.readFileSync(file,'utf8'); }
  function write(file,text,who){ var no=hooks('PreToolUse','Write',Object.assign({tool_input:{file_path:file,content:text}},who)); if(!no)fs.writeFileSync(file,text); return no||'written'; }
  hooks('SessionStart');
  var m;
  if(/exactly one Bash tool call/.test(prompt)){
    var command=prompt.split('\n\n').slice(1).join('\n\n'), r=cp.spawnSync('/bin/sh',['-c',command],{encoding:'utf8'});
    hooks('PostToolUse','Bash',{tool_input:{command:command},tool_response:{stdout:r.stdout.replace(/\n$/,''),stderr:r.stderr}});
    end('done',0);
  }
  if((m=/exactly these three steps[\s\S]*?Read tool on (\S+)\. \(2\)[\s\S]*?single line (\S+) to (\S+)\. \(3\)[\s\S]*?run: echo (\S+)\. Then/.exec(prompt))){
    answers.push(read(m[1]),write(m[3],m[2]+'\n')); hooks('PreToolUse','Bash',{tool_input:{command:'echo '+m[4]}}); answers.push(m[4]);
    end(answers.join('\n'),0);
  }
  if((m=/exactly these two steps[\s\S]*?Read tool on (\S+)\. \(2\) Use the Read tool on (\S+)\. Then/.exec(prompt)))end(read(m[1])+read(m[2]),0);
  if((m=/(Packet: (\S+)\nAnswer file: (\S+)\n[\s\S]*?)\n\nWhen (?:the agent|you are told)/.exec(prompt+'\n\nWhen the agent'))||(m=/(Packet: (\S+)\nAnswer file: (\S+)\n[^\n]*)/.exec(prompt))){
    var ti={subagent_type:'cw:seat',description:'seat-1',prompt:m[1],run_in_background:/run_in_background true/.test(prompt)};
    var no=hooks('PreToolUse','Agent',{tool_input:ti}); if(no)end(no,0);
    var who={agent_type:'cw:seat',agent_id:'a1'}, five=/\(1\) Use the Read tool on (\S+)\. \(2\)[\s\S]*?\(4\) Use the Read tool on (\S+)\. \(5\)/.exec(m[1]);
    if(five)answers.push('(1) '+read(five[1],who),'(2) absent','(3) absent','(4) '+read(five[2],who));
    read(m[2],who); write(m[3],'RATING: 8/10\nThe ask lands in the first line.\n',who); answers.push('(5) RATING: 8/10');
    hooks('PostToolUse','Agent',{tool_input:ti,tool_response:{status:'async_launched',agentId:'a1',resolvedModel:'claude-opus-5-6'}});
    end(answers.join('\n'),0);
  }
  end('ok',0);
}

var repo=path.join(__dirname,'..'), failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
var tmp=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'cw-live-proofs-check-'))), count=0;
// A `claude` of this test's own: one small shell file that starts the stand-in, saying the version it is given.
function host(file,version){ fs.writeFileSync(file,'#!/bin/sh\nCW_VERSION='+version+' exec "'+process.execPath+'" "'+__filename+'" --stand-in "$@"\n'); fs.chmodSync(file,0o755); return file; }
var bin=path.join(tmp,'bin'); fs.mkdirSync(bin); host(path.join(bin,'claude'),'9.9.1');
function run(name,fault,root,more){
  var dir=path.join(tmp,'s'+(++count)); fs.mkdirSync(dir);
  var env=Object.assign({},process.env,{PATH:bin+path.delimiter+process.env.PATH,CW_STAND_IN:dir,CW_FAULT:JSON.stringify(fault||{})},more||{}); if(!more||!more.CLAUDE_BIN)delete env.CLAUDE_BIN;
  var r=cp.spawnSync(process.execPath,[path.join(root||repo,'tests',name+'.js')],{cwd:root||repo,env:env,encoding:'utf8',maxBuffer:64*1024*1024});
  return {status:r.status,out:r.stdout+r.stderr,fails:(r.stdout.match(/^ *FAIL .*$/gm)||[]),sessions:fs.readdirSync(dir).filter(function(f){ return /^session-/.test(f); }).length};
}
function show(r){ return 'exit '+r.status+': '+r.out.slice(0,900).replace(/\n/g,' | '); }

try{
  // Each proof: its sessions, and in each the hook it proves.
  var PROVES={
    no_node_live:[[1,'session-start.js'],[1,'seat-scope.js'],[2,'seat-scope.js']],
    seat_scope_live:[[1,'seat-scope.js'],[2,'seat-scope.js']],
    session_start_live:[[1,'session-start.js'],[2,'session-start.js']],
    show_result_live:[[1,'show-result.js'],[2,'show-result.js']],
    start_model_live:[[1,'show-result.js']]
  };
  var live=require('./live_all.js'), here=live.PROOFS.slice();
  check(Object.keys(PROVES).sort().join()===live.PROOFS.slice().sort().join(),'this test must name the hooks of every proof the runner runs: '+live.PROOFS.join(', '));
  live.PROOFS.forEach(function(name){
    var whole=run(name);
    if(name==='no_node_live'&&whole.status===2){ console.log('NOTE '+whole.out.trim()); here.splice(here.indexOf(name),1); return; }
    check(whole.status===0&&whole.fails.length===0,name+' must pass on the stand-in with every hook in place; '+show(whole));
    PROVES[name].forEach(function(s){
      var r=run(name,{skip:[s]});
      check(r.status===1&&r.fails.length>0,name+' must go red with '+s[1]+' left out of session '+s[0]+'; '+show(r));
    });
    var asked=run(name,{says:'Not logged in · Please run /login'});
    check(asked.status===2&&asked.fails.length===0&&asked.out.trim().split('\n').length===1&&/cannot run here: Claude Code is not signed in/.test(asked.out),name+' on a host that is not signed in must exit 2 on one line that says so; '+show(asked));
    var other=run(name,{says:'Credit balance is too low'});
    check(other.status===1&&/^FAIL .*session failed: exit 1, it said: Credit balance is too low/m.test(other.out),name+': a session that failed must show the reason the host printed; '+show(other));
  });

  var stale=run('session_start_live',{stale:true,skip:[[1,'session-start.js'],[2,'session-start.js']]});
  check(stale.status===1&&stale.fails.some(function(f){ return /older than this run/.test(f); }),'session_start_live must go red on a record five minutes older than its run; '+show(stale));
  var broke=run('show_result_live',{breaks:'show-result.js'});
  check(broke.status===1&&broke.fails.some(function(f){ return /leg B: every PostToolUse hook must end with exit 0/.test(f); }),'show_result_live must go red in leg B when the hook breaks and so answers nothing; '+show(broke));

  // The sign-in is lost between two sessions: what the first one failed is still said.
  var late=run('seat_scope_live',{skip:[[1,'seat-scope.js']],says:'Not logged in · Please run /login',from:2});
  check(late.status===1&&late.fails.some(function(f){ return /was not refused with the hook's reason/.test(f); })&&late.fails.some(function(f){ return /not signed in/.test(f); }),'a sign-in lost at the second session must not hide what the first one failed; '+show(late));

  // The runner.
  var all=run('live_all'), record=(/^LIVE-PROOFS (\{.*\})$/m.exec(all.out)||[])[1];
  if(here.length===live.PROOFS.length)check(all.status===0&&!!record&&JSON.parse(record).claude==='9.9.1'&&JSON.parse(record).hooks===live.hooksHash(),'live_all must pass and print the record; '+show(all));
  check(live.PROOFS.every(function(n){ return all.out.indexOf('running '+n+' ...')>=0; }),'live_all must name each proof as it starts; '+show(all));
  check(all.out.indexOf('example.invalid')<0,'live_all must print nothing of the account the sign-in check names');
  var no=run('live_all',{auth:'out'});
  check(no.status===2&&no.sessions===0&&no.out.trim().split('\n').length===1&&/not signed in/.test(no.out)&&no.out.indexOf('example.invalid')<0,'live_all on a host that is not signed in must stop on one line, exit 2, with no session started; it started '+no.sessions+'; '+show(no));
  var old=run('live_all',{auth:'old'});
  check(old.status===all.status&&old.sessions===all.sessions&&/the sign-in was not checked first/.test(old.out),'live_all on a version with no sign-in check must say so and go on; '+show(old));
  // An update lands while the first proof runs: the link moves to another version.
  var link=path.join(tmp,'link'), one=host(path.join(tmp,'one'),'9.9.1'), two=host(path.join(tmp,'two'),'9.9.2'); fs.symlinkSync(one,link);
  var moved=run('live_all',{relink:{link:link,to:two}},null,{CLAUDE_BIN:link});
  check(fs.realpathSync(link)===two&&moved.status===all.status&&moved.out.indexOf('9.9.2')<0,'live_all must prove one Claude Code from the first proof to the last, though an update moves the link; '+show(moved));

  // hooks.json without the event a proof is about: said on a FAIL line.
  var bareCopy=path.join(tmp,'bare-copy'); fs.mkdirSync(path.join(bareCopy,'tests'),{recursive:true});
  fs.readdirSync(__dirname).filter(function(f){ return /_live\.js$|^live_all\.js$/.test(f); }).forEach(function(f){ fs.copyFileSync(path.join(__dirname,f),path.join(bareCopy,'tests',f)); });
  fs.cpSync(path.join(repo,'plugins','combat-writing'),path.join(bareCopy,'plugins','combat-writing'),{recursive:true});
  var table=path.join(bareCopy,'plugins','combat-writing','hooks','hooks.json'), wholeTable=fs.readFileSync(table,'utf8');
  [['session_start_live','SessionStart'],['show_result_live','PostToolUse'],['start_model_live','PostToolUse']].forEach(function(c){
    var t=JSON.parse(wholeTable); delete t.hooks[c[1]]; fs.writeFileSync(table,JSON.stringify(t));
    var r=run(c[0],{},bareCopy);
    check(r.status===1&&r.fails.length===1&&/hooks\.json/.test(r.fails[0])&&!/TypeError/.test(r.out)&&r.sessions===0,c[0]+' on a hooks.json with no '+c[1]+' entry must say so on one FAIL line; '+show(r));
  });

  // A file of the plugin is missing: the proofs that need it stop on an error, each named with the file, and the others run.
  var copy=path.join(tmp,'copy'); fs.mkdirSync(path.join(copy,'tests'),{recursive:true});
  fs.readdirSync(__dirname).filter(function(f){ return /_live\.js$|^live_all\.js$/.test(f); }).forEach(function(f){ fs.copyFileSync(path.join(__dirname,f),path.join(copy,'tests',f)); });
  fs.cpSync(path.join(repo,'plugins','combat-writing'),path.join(copy,'plugins','combat-writing'),{recursive:true});
  fs.unlinkSync(path.join(copy,'plugins','combat-writing','hooks','session-start.js')); fs.unlinkSync(path.join(copy,'plugins','combat-writing','hooks','seat-scope.js'));
  var crash=run('live_all',{},copy);
  check(crash.status===1&&/FAIL the proof stopped on an error of its own: Error: ENOENT[^\n]*session-start\.js/.test(crash.out),'live_all must name the error and the file when a proof stops inside its run; '+show(crash));
  check(/FAIL seat_scope_live stopped before it could report: Error: ENOENT[^\n]*seat-scope\.js/.test(crash.out)&&/^ +\| /m.test(crash.out),'live_all must name the error, and show all the proof printed, when a proof stops before its run; '+show(crash));
  check(/^show_result_live: passed/m.test(crash.out)&&/^start_model_live: passed/m.test(crash.out),'live_all must run the other proofs after two that stopped; '+show(crash));
  // A script is missing, so the proof's scratch run is not built: seat_scope_live stops inside its run and names it.
  fs.copyFileSync(path.join(repo,'plugins','combat-writing','hooks','seat-scope.js'),path.join(copy,'plugins','combat-writing','hooks','seat-scope.js')); fs.unlinkSync(path.join(copy,'plugins','combat-writing','scripts','new-run.js'));
  var bare=run('seat_scope_live',{},copy);
  check(bare.status===1&&bare.fails.some(function(f){ return /the proof stopped on an error of its own: Error: ENOENT/.test(f); }),'seat_scope_live must name the error when it stops inside its run; '+show(bare));
}catch(e){ failures.push('the test stopped on an error of its own: '+(e&&e.stack||e)); }
finally{ fs.rmSync(tmp,{recursive:true,force:true}); }
failures.forEach(function(f){ console.log('FAIL '+f); });
console.log(failures.length?'live_proofs_check: '+failures.length+' failure(s), '+passes+' checks passed':'live_proofs_check: '+passes+' checks passed');
process.exit(failures.length?1:0);
