// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// hook_check.js: the listed plugin's session-start hook (ruled 2026-10-09; since 2026-10-31 it also
// prints the first-session line once, Part 83, pinned by tests/session_start_check.js; since 2026-10-16 the
// seat-scope hook sits beside it in hooks.json, pinned by tests/seat_scope_check.js; since
// 2026-10-26 the show-result hook too, issue 70, pinned by tests/show_result_check.js),
// and on every start but the first it measures nothing and starts no command (the first start measures the
// add-on and the voices and writes the sentinel, Part 83; a host that names no data folder, or
// one the hook cannot make, read or write, gets the measurement at every start, Part 128; the
// sentinel is written only when both measurements came back, so a start where one did not is
// followed by a start that measures again, Part 129; all pinned by tests/session_start_check.js).
//
// What it pins:
//   - plugins/combat-writing/hooks/ holds exactly hooks.json, no-node.json, seat-scope.js,
//     seat-stop.js, session-start.js and show-result.js.
//   - hooks.json has the top-level `hooks` wrapper, four events, SessionStart, PreToolUse,
//     SubagentStop and PostToolUse, SessionStart with one entry
//     whose one command hook runs node on a file inside the plugin, named through
//     ${CLAUDE_PLUGIN_ROOT}, with no argument (Part 128: the data folder reaches the script in its
//     environment), no other variable, substitution or launcher.
//   - Every command in hooks.json carries one judge of the same shape (issue 255): it asks whether node runs
//     (`node --version`, so a node on the PATH that cannot run counts as none) and, when it does, runs node on one file under ${CLAUDE_PLUGIN_ROOT}/hooks/ with
//     no argument. The session start's command is that judge alone, and so is the seat's stop (its matcher is the reader's
//     name, tests/seat_stop_check.js); each of the three on a tool call opens with its
//     filter and carries the judge twice, behind the filter and for a machine with no sed (issue 261). What the filter
//     is, and what follows for a machine with no Node, are pinned by tests/no_node_check.js: the session start prints
//     hooks/no-node.json, the fence refuses a call that holds the reader's quoted name (and, with no grep, every call
//     it is matched to), the result hook does nothing. No command names a variable but ${CLAUDE_PLUGIN_ROOT}.
//   - Run with node on a start after the first (a data folder that holds the sentinel, named in
//     CLAUDE_PLUGIN_DATA), session-start.js exits 0 and prints one JSON object whose
//     hookSpecificOutput carries exactly "Combat Writing ready. /cw:help for the guide." as
//     additionalContext for SessionStart, the context the host reads, and nothing else: no
//     systemMessage key, the field the terminal shows the person (issue 165, 2026-11-04: the
//     script prints nothing on the screen at session start, ever; with no Node the command prints
//     hooks/no-node.json in the script's place, pinned by tests/no_node_check.js).
//   - The script requires fs, path, child_process and the plugin's lib.js and nothing else, holds
//     no URL, never installs, reads no argument, and reads two environment variables:
//     CLAUDE_PLUGIN_DATA (its data folder) and HOME (the cache fallback); no switch of the
//     tests' (issue 239).
//   - THE SANDBOX (card 625, HIGH 1): no file under hooks/ starts a browser opener or the speech
//     script. Read with its comments taken out, no hook script names `open`, `xdg-open` or `cmd`
//     as a quoted program, `/c start`, `speak.js` or `render-board.js`, and no command in
//     hooks.json names any of them. The hook shows the opener's and the speech script's lines as
//     printed; what a sandboxed shell could not open or record stays unopened and unrecorded.
//     The one script show-result.js starts, render-record.js, is started with --short --print,
//     which prints the short form and writes nothing (show_result_check.js holds that it does);
//     and the checklist row on what show-result.js requires and spawns names no opener,
//     `speak.js` or `render-board.js` among what it spawns.
//
// Run from the repo root:   node tests/hook_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var root=path.join(__dirname,'..');
var LINE='Combat Writing ready. /cw:help for the guide.';
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function read(rel){ return fs.readFileSync(path.join(root,rel),'utf8'); }

var dir='plugins/combat-writing/hooks';
var files=fs.existsSync(path.join(root,dir))?fs.readdirSync(path.join(root,dir)).sort():[];
check(files.join(',')==='hooks.json,no-node.json,seat-scope.js,seat-stop.js,session-start.js,show-result.js','hooks/: expected exactly hooks.json, no-node.json, seat-scope.js, seat-stop.js, session-start.js and show-result.js, found '+files.join(','));

var hooks=null;
try{hooks=JSON.parse(read(dir+'/hooks.json'));}catch(e){failures.push('hooks.json: '+e.message);}
if(hooks){
  check(hooks.hooks&&typeof hooks.hooks==='object'&&Object.keys(hooks).join(',')==='hooks','hooks.json: must hold the top-level hooks wrapper and nothing else');
  var events=Object.keys(hooks.hooks||{});
  check(events.sort().join(',')==='PostToolUse,PreToolUse,SessionStart,SubagentStop','hooks.json: the events must be SessionStart, PreToolUse (the seat scope, ruled 2026-10-16, pinned by tests/seat_scope_check.js), SubagentStop (the rating line sent back in the seat\'s turn, pinned by tests/seat_stop_check.js) and PostToolUse (the result shown, issue 70, pinned by tests/show_result_check.js), found '+events.join(','));
  var entries=(hooks.hooks||{}).SessionStart||[];
  check(entries.length===1&&Array.isArray(entries[0].hooks)&&entries[0].hooks.length===1,'hooks.json: SessionStart must hold one entry with one hook');
  var h=(entries[0]&&entries[0].hooks&&entries[0].hooks[0])||{};
  check(h.type==='command','hooks.json: the hook type must be command');
  var START='if node --version >/dev/null 2>&1; then node "${CLAUDE_PLUGIN_ROOT}/hooks/session-start.js"; else cat "${CLAUDE_PLUGIN_ROOT}/hooks/no-node.json"; fi';
  check(h.command===START,'hooks.json: the SessionStart command must be '+START+', got '+JSON.stringify(h.command));
  check(!/[`]|\$\(|\$\{/.test(String(h.command).split('${CLAUDE_PLUGIN_ROOT}').join('')),'hooks.json: the command holds a substitution or another variable');
  check(typeof h.timeout==='number'&&h.timeout>=12&&h.timeout<=15,'hooks.json: the hook timeout covers the two 5 s measurement budgets and no more (Part 83)');
  // Every hook command of the plugin: node on one file under ${CLAUDE_PLUGIN_ROOT}/hooks/, nothing after it.
  var commands=[];
  Object.keys(hooks.hooks||{}).forEach(function(ev){ (hooks.hooks[ev]||[]).forEach(function(en){ (en.hooks||[]).forEach(function(x){ commands.push({event:ev,hook:x}); }); }); });
  check(commands.length===5,'hooks.json: expected five hook commands (the session start, the fence, the seat\'s stop, and the result hook on Bash and on the tool that starts an agent), found '+commands.length);
  commands.forEach(function(c){
    // A tool hook's command opens with its filter (issue 261; tests/no_node_check.js holds the filter and runs it), and the judge
    // behind the filter and the judge with no sed are one text: that judge is what is held here, as the whole command was before.
    var whole=String(c.hook.command), rest=whole.split('${CLAUDE_PLUGIN_ROOT}').join('');
    var behind=/^if command -v sed >\/dev\/null 2>&1(?: && command -v grep >\/dev\/null 2>&1)?; then LC_ALL=C sed -n -E '[^']+' \| if read -r first; then (.+); fi; else (.+); fi$/.exec(whole);
    var plain=c.event==='SessionStart'||c.event==='SubagentStop';
    check(plain?!behind:!!behind&&behind[1]===behind[2],'hooks.json: the '+c.event+' command must '+(plain?'carry no filter':'open with its filter and carry one judge, behind the filter and with no sed')+', got '+JSON.stringify(whole));
    var cmd=behind?behind[1]:whole;
    check(c.hook.type==='command'&&/^if node --version >\/dev\/null 2>&1; then node "\$\{CLAUDE_PLUGIN_ROOT\}\/hooks\/[a-z-]+\.js"; (?:fi|else .+; fi)$/.test(cmd)&&(cmd.match(/\bnode "/g)||[]).length===1&&(cmd.match(/(?:^|[ ;])node /g)||[]).length===2&&!/[`]|\$\(|\$\{|\$[A-Za-z_]/.test(rest)&&c.hook.args===undefined,'hooks.json: the '+c.event+' command must ask whether node runs (node --version), then run node "${CLAUDE_PLUGIN_ROOT}/hooks/<file>.js" once with no argument, and name no other variable, got '+JSON.stringify(c.hook.command)+(c.hook.args!==undefined?' args '+JSON.stringify(c.hook.args):''));
  });
  check(!/CLAUDE_PLUGIN_DATA/.test(read(dir+'/hooks.json')),'hooks.json names CLAUDE_PLUGIN_DATA: no hook command carries a variable but ${CLAUDE_PLUGIN_ROOT}');
}

var script=read(dir+'/session-start.js');
check(script.split('\n')[0]==='// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0','session-start.js: no Shield header on line 1');
var code=script.replace(/\/\/[^\n]*/g,'');
var reqs=(code.match(/require\(['"][^'"]+['"]\)/g)||[]).map(function(r){return r.replace(/require\(['"]|['"]\)/g,'');}).sort();
check(reqs.join()==='../scripts/lib.js,./seat-scope.js,child_process,fs,path'&&!/\bfetch\(/.test(code)&&!/https?:\/\//.test(code),'session-start.js: requires fs, path, child_process, lib.js and, for its sweep of the fence\'s old records, the fence\'s own file, and nothing else; fetches nothing, holds no URL: '+reqs.join());
check((code.match(/process\.env\.([A-Z_]+)/g)||[]).filter(function(v,i,a){return a.indexOf(v)===i;}).sort().join()==='process.env.CLAUDE_PLUGIN_DATA,process.env.HOME','session-start.js: reads only CLAUDE_PLUGIN_DATA and HOME (the cache fallback) from the environment');
check(!/plugin install|plugin\s*,\s*['"]install/.test(code),'session-start.js: never installs');
check(!/process\.argv/.test(code),'session-start.js: reads an argument; the data folder comes from the environment alone');

// A start after the first: the data folder holds the sentinel, so the hook measures nothing, starts no command and writes no file.
var data=fs.mkdtempSync(path.join(os.tmpdir(),'cw-hook-'));
fs.writeFileSync(path.join(data,'first-session'),'{}\n');
var env=Object.assign({},process.env,{CLAUDE_PLUGIN_DATA:data,PATH:path.join(data,'no-such-commands')});
var r=cp.spawnSync(process.execPath,[path.join(root,dir,'session-start.js')],{encoding:'utf8',cwd:root,env:env});
check(fs.readdirSync(data).join()==='first-session'&&fs.readFileSync(path.join(data,'first-session'),'utf8')==='{}\n','session-start.js: a later start wrote in the data folder: '+fs.readdirSync(data).join());
fs.rmSync(data,{recursive:true,force:true});
check(r.status===0,'session-start.js: exit '+r.status+' '+r.stderr);
check(r.stderr==='','session-start.js: wrote to stderr: '+r.stderr);
var lines=(r.stdout||'').split('\n').filter(Boolean);
check(lines.length===1,'session-start.js: expected one line on stdout, got '+lines.length);
var out=null; try{out=JSON.parse(lines[0]||'');}catch(e){failures.push('session-start.js: stdout is not JSON: '+lines[0]);}
if(out){
  check(!('systemMessage' in out),'session-start.js: carries a systemMessage key, which the terminal shows the person; nothing prints on the screen at session start (issue 165)');
  check(out.hookSpecificOutput&&out.hookSpecificOutput.hookEventName==='SessionStart'&&out.hookSpecificOutput.additionalContext===LINE,'session-start.js: hookSpecificOutput must carry the ready line as additionalContext for SessionStart');
  check(Object.keys(out).sort().join(',')==='hookSpecificOutput'&&Object.keys(out.hookSpecificOutput).sort().join(',')==='additionalContext,hookEventName','session-start.js: unexpected fields '+Object.keys(out).join(',')+' / '+Object.keys(out.hookSpecificOutput||{}).join(','));
}

// THE SANDBOX (card 625, HIGH 1): no hook starts an opener or the speech script.
files.filter(function(f){ return /\.js$/.test(f); }).forEach(function(f){
  var src=read(dir+'/'+f).replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"\\])\/\/[^\n]*/g,'$1');
  var hit=/(['"])(?:open|xdg-open|cmd(?:\.exe)?)\1|\/c start\b|speak\.js|render-board\.js/.exec(src);
  check(!hit,dir+'/'+f+': starts, or names to start, an opener or the speech script ('+JSON.stringify(hit&&hit[0])+'); the hook acts for no sandbox');
});
(function(){
  var cmds=[]; var h=JSON.parse(read(dir+'/hooks.json')).hooks; Object.keys(h).forEach(function(e){ h[e].forEach(function(g){ (g.hooks||[]).forEach(function(x){ cmds.push(String(x.command||'')); }); }); });
  check(cmds.length>0&&cmds.every(function(c){ return !/\b(?:xdg-open|open|start)\s|\bcmd\s*\/c|speak\.js|render-board\.js/.test(c); }),'hooks.json: a command names an opener or the speech script: '+JSON.stringify(cmds.filter(function(c){ return /\b(?:xdg-open|open|start)\s|\bcmd\s*\/c|speak\.js|render-board\.js/.test(c); })));
})();

// The one script the result hook starts writes nothing: render-record.js with --short --print, every time it is named.
(function(){
  var src=read(dir+'/show-result.js').replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"\\])\/\/[^\n]*/g,'$1');
  // Every call on child_process, whatever its name (spawn, spawnSync, exec, execSync, execFile, execFileSync, fork).
  var spawns=src.match(/\bcp\.[A-Za-z]+\([^;]*/g)||[];
  function writesNothing(c){ return /^cp\.spawnSync\(/.test(c)&&/'render-record\.js'/.test(c)&&/'--short'/.test(c)&&/'--print'/.test(c); }
  check(spawns.length>0&&spawns.every(writesNothing),'show-result.js: every call on child_process must be a spawn of render-record.js with --short --print, which writes nothing; got '+JSON.stringify(spawns));
  // The read of a folder a line of the output names (THE OPENER'S LINE, a run the hook cannot place) is named where the reads are listed.
  check(/folder an opener's line in the output names/.test((/`hooks\/show-result\.js` requires[^|]*/.exec(read('docs/directory-checklist.md'))||[''])[0])&&/lists the folder a board line of the output names/.test(read('PRIVACY.md')),'the result hook\'s read of the folder an opener\'s line names must be named in the checklist row and in PRIVACY.md');
  // The wall is proved on invented calls: another child_process call fails it.
  ["cp.execFileSync('render-record.js',['--short','--print'])","cp.fork('render-record.js',['--short','--print'])","cp.spawnSync(process.execPath,['render-record.js','--short'])"].forEach(function(c){ check(!writesNothing(c)&&(c.match(/\bcp\.[A-Za-z]+\([^;]*/g)||[]).length===1,'hook_check: the spawn wall must find and refuse '+c); });
  check(writesNothing("cp.spawnSync(process.execPath,[path.join(scripts,'render-record.js'),'--run',runDir,'--short','--print'])"),'hook_check: the spawn wall must pass the hook\'s own call');
  // The checklist row on the result hook: what it spawns names no opener, speech script or board render.
  var row=(/`hooks\/show-result\.js` requires[^|]*/.exec(read('docs/directory-checklist.md'))||[''])[0];
  var spawnClause=(/\bspawns? [^;]*/.exec(row)||[''])[0];
  check(!!spawnClause&&!/system opener|speak\.js|render-board\.js/.test(spawnClause)&&/--print/.test(spawnClause),'docs/directory-checklist.md: the row on what hooks/show-result.js spawns must name render-record.js --short --print alone, no opener, speak.js or render-board.js; got '+JSON.stringify(spawnClause.slice(0,240)));
})();

failures.forEach(function(f){console.log('FAIL '+f);});
console.log((failures.length?'hook_check: '+failures.length+' failure(s), ':'hook_check: all passed, ')+passes+' checks');
process.exit(failures.length?1:0);
