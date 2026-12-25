// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// no_node_check.js: what the plugin's hooks do on a machine with no Node on the PATH (issue 255),
// now that every command in hooks.json is one plain line, `node "${CLAUDE_PLUGIN_ROOT}/hooks/<file>.js"`
// (the outside rating of 23bf809: the shell filter of issue 261 is gone, and the filtering is the
// scripts' own, in Node).
//
// The rule it holds: with no Node nothing of the person's own work is stopped. No hook entry carries
// onFailure "block", so a command that cannot start is an error the host reports and passes: the
// person's Read, Write, agent start and shell command go on. No command of the plugin runs either,
// so no seat can be seated: its packet is built by a Node script. The cost, named: a start of an
// agent named for the plugin's reader on such a machine is not judged; it reads no packet, because
// no packet was built.
//
// What it pins:
//   - hooks.json: the fence's entry is matched to `Read|Write|Agent|Task`, the seat's two tools
//     (agents/seat.md, `tools: Read, Write`) and the two names of the tool that starts an agent
//     (START_TOOLS in hooks/seat-scope.js). No entry carries onFailure.
//   - Every command, run the way the host runs it on macOS and Linux (`sh -c`, with
//     ${CLAUDE_PLUGIN_ROOT} put in), on a PATH that holds no `node`: it exits with neither 0 nor 2
//     (2 is the code a hook uses to stop a call) and prints nothing on standard output, so it hands
//     the host no decision, for the person's call and for the reader's alike.
//   - The same commands on the PATH this test runs on: the session start hands the ready line;
//     the fence passes the person's Read with no word and refuses a reader's Grep in the script's
//     own words; the result hook is silent on a command that ran no script.
//
// macOS and Linux; on Windows the host runs a hook's command in Git Bash, and this test skips.
// Run from the repo root:   node tests/no_node_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var root=path.join(__dirname,'..'), plugin=path.join(root,'plugins','combat-writing');
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
if(process.platform==='win32'){ console.log('no_node_check: skipped on Windows (the commands are run through sh)'); process.exit(0); }

var hooks=JSON.parse(fs.readFileSync(path.join(plugin,'hooks','hooks.json'),'utf8')).hooks;
var all=[]; Object.keys(hooks).forEach(function(ev){ (hooks[ev]||[]).forEach(function(en){ (en.hooks||[]).forEach(function(h){ all.push({event:ev,entry:en,hook:h}); }); }); });
function commandOf(ev,re){ return all.filter(function(c){ return c.event===ev&&re.test(String(c.hook.command)); })[0]||null; }
var start=commandOf('SessionStart',/session-start\.js/), fence=commandOf('PreToolUse',/seat-scope\.js/);
var results=all.filter(function(c){ return c.event==='PostToolUse'; });
check(!!start&&!!fence&&results.length===3,'hooks.json: expected a SessionStart command on session-start.js, a PreToolUse command on seat-scope.js and three PostToolUse commands (the result hook twice, the fence after a start)');

var seatMd=fs.readFileSync(path.join(plugin,'agents','seat.md'),'utf8');
var seatTools=((/^tools:\s*(.+)$/m.exec(seatMd)||[])[1]||'').split(',').map(function(s){ return s.trim(); }).filter(Boolean);
var scopeSrc=fs.readFileSync(path.join(plugin,'hooks','seat-scope.js'),'utf8');
var startTools=[]; try{ startTools=JSON.parse(((/^var START_TOOLS=(\[[^\]]*\]);$/m.exec(scopeSrc)||[])[1]||'[]').replace(/'/g,'"')); }catch(e){}
check(seatTools.join(',')==='Read,Write','agents/seat.md: the seat declares the tools Read and Write alone; found '+JSON.stringify(seatTools));
check(startTools.length===2,'seat-scope.js: START_TOOLS names the two names of the tool that starts an agent; found '+JSON.stringify(startTools));
check(!!fence&&fence.entry.matcher===seatTools.concat(startTools).join('|'),'hooks.json: the fence\'s entry must be matched to "'+seatTools.concat(startTools).join('|')+'", found '+JSON.stringify(fence&&fence.entry.matcher));
all.forEach(function(c){ check(c.hook.onFailure===undefined,'hooks.json: the '+c.event+' hook carries onFailure '+JSON.stringify(c.hook.onFailure)+': with no Node it would stop the person\'s own calls'); });

function which(name){ var dirs=(process.env.PATH||'').split(path.delimiter); for(var i=0;i<dirs.length;i++){ var p=path.join(dirs[i],name); try{ fs.accessSync(p,fs.constants.X_OK); if(fs.statSync(p).isFile())return p; }catch(e){} } return null; }
var sh=fs.existsSync('/bin/sh')?'/bin/sh':which('sh');
var tmp=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'cw-no-node-')));
try{
  var empty=path.join(tmp,'bin'); fs.mkdirSync(empty);
  var data=path.join(tmp,'data'); fs.mkdirSync(data);
  function run(c,input,pathVar){
    var cmd=String(c.hook.command).split('${CLAUDE_PLUGIN_ROOT}').join(plugin);
    var env={PATH:pathVar,HOME:tmp,CLAUDE_PLUGIN_ROOT:plugin,CLAUDE_PLUGIN_DATA:data};
    return cp.spawnSync(sh,['-c',cmd],{input:input,env:env,encoding:'utf8',timeout:20000});
  }
  var own={session_id:'s1',hook_event_name:'PreToolUse',tool_name:'Read',tool_input:{file_path:path.join(tmp,'notes.md')},cwd:tmp};
  var reader={session_id:'s1',hook_event_name:'PreToolUse',agent_id:'a1',agent_type:'cw:seat',tool_name:'Grep',tool_input:{pattern:'x'},cwd:tmp};
  var readerStart={session_id:'s1',hook_event_name:'PreToolUse',tool_name:'Agent',tool_input:{subagent_type:'cw:seat',prompt:'Packet: x\nAnswer file: y'},cwd:tmp};
  var shell={session_id:'s1',hook_event_name:'PostToolUse',tool_name:'Bash',tool_input:{command:'ls'},tool_response:{stdout:'a'},cwd:tmp};
  var startIn={session_id:'s1',hook_event_name:'SessionStart',source:'startup',cwd:tmp};

  // No Node on the PATH: no decision handed to the host, whoever calls.
  [[start,startIn,'the session start'],[fence,own,'the fence on the person\'s Read'],[fence,reader,'the fence on a reader\'s call'],[fence,readerStart,'the fence on a reader\'s start']]
    .concat(results.map(function(c){ return [c,shell,'the result hook ('+c.entry.matcher+')']; }))
    .forEach(function(t){
      if(!t[0])return;
      var r=run(t[0],JSON.stringify(t[1]),empty);
      check(r.status!==0&&r.status!==2&&!(r.stdout||'').trim(),'no Node, '+t[2]+': expected an exit that is neither 0 nor 2 and nothing on standard output (no decision for the host), got exit '+r.status+' '+JSON.stringify((r.stdout||'').slice(0,120)));
    });

  // Node on the PATH: each command runs its script.
  var here=process.env.PATH||'';
  if(start){ var s0=run(start,JSON.stringify(startIn),here); var o={}; try{ o=JSON.parse(s0.stdout); }catch(e){} check(s0.status===0&&/Combat Writing ready\./.test(((o.hookSpecificOutput||{}).additionalContext)||''),'with Node, the session start hands the ready line: exit '+s0.status+' '+JSON.stringify((s0.stdout||'').slice(0,160))); }
  if(fence){
    var f1=run(fence,JSON.stringify(own),here); check(f1.status===0&&!(f1.stdout||'').trim()&&!(f1.stderr||'').trim(),'with Node, the fence passes the person\'s Read with no word: exit '+f1.status+' '+JSON.stringify((f1.stdout||'')+(f1.stderr||'')));
    var f2=run(fence,JSON.stringify(reader),here); var d={}; try{ d=JSON.parse(f2.stdout); }catch(e){}
    check(f2.status===0&&(d.hookSpecificOutput||{}).permissionDecision==='deny','with Node, the fence refuses a reader\'s Grep: exit '+f2.status+' '+JSON.stringify((f2.stdout||'').slice(0,160)));
  }
  results.forEach(function(c){ var r=run(c,JSON.stringify(shell),here); check(r.status===0&&!(r.stdout||'').trim(),'with Node, the result hook ('+c.entry.matcher+') is silent on a command that ran no script: exit '+r.status+' '+JSON.stringify((r.stdout||'').slice(0,120))); });
}finally{ fs.rmSync(tmp,{recursive:true,force:true}); }

if(failures.length){ failures.forEach(function(f){ console.log('FAIL '+f); }); console.log('no_node_check: '+failures.length+' failure(s), '+passes+' checks'); process.exit(1); }
console.log('no_node_check: all passed, '+passes+' checks');
