// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// hook_command_check.js: which shell commands the result hook answers. It answers a run of the plugin's own
// scripts, however the command is written, and nothing else: a script of the same name in the person's own
// project, or a command that only names one, gets silence.
//
// Runs the REAL hooks/show-result.js, from a copy of the plugin in a folder whose name holds a space, on a real run
// made by the REAL new-run.js, in a throwaway project under the OS temp folder. Pins:
//   - Silence, with output and with none: another script of the same name, a search, an echo, a commit message, a
//     package script, a script path the hook cannot read with no real run named.
//   - Shown: the plugin's script by a quoted, an escaped, a relative and a linked path, after a cd, through a
//     variable set in the same command, by node's own path, after a loop, inside one and inside sh -c; and a script
//     the hook cannot place, on a real run.
//   - A command of any shape and length is read in a moment.
//   - The plugin's own script with its output hidden still names the miss when the run is a shell variable.
// Run from the repository root:   node tests/hook_command_check.js
// Exit 0 on pass, 1 on any failure, one line per failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var tmp=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'cw-command-')));
var plugin=path.join(tmp,'my plugins','cw'); fs.cpSync(path.resolve(__dirname,'..','plugins','combat-writing'),plugin,{recursive:true});
var scripts=path.join(plugin,'scripts'), hook=path.join(plugin,'hooks','show-result.js');
var proj=path.join(tmp,'proj'); fs.mkdirSync(path.join(proj,'other'),{recursive:true});
fs.writeFileSync(path.join(proj,'draft.md'),'Dear board,\n\nBuy the company this week.\n');
['render-record.js','open-board.js'].forEach(function(n){ fs.writeFileSync(path.join(proj,'other',n),'console.log("payroll")\n'); });
var linked=path.join(tmp,'linked'); fs.symlinkSync(plugin,linked);
var checks=0, failures=[];
function check(ok,what){ checks++; if(!ok)failures.push(what); }
function node(script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:proj,encoding:'utf8'}).stdout; }
var run=node('new-run.js',['--draft','draft.md','--no-brief','--stage','sparring','--name','a','--session-model','alpha','--model-2','beta']).trim(), rel=path.relative(proj,run);
node('packet.js',['--run',run,'--round','01-sparring','--seat','seat-1']);
fs.writeFileSync(path.join(run,'rounds','01-sparring','seat-1.answer.md'),'The ask lands.\n');
node('check-answer.js',[path.join(run,'rounds','01-sparring','seat-1.answer.md'),'--run',run]); node('render-board.js',['--run',run]);
var SHORT=node('render-record.js',['--run',run,'--short']);
function hookOn(command,stdout){
  var r=cp.spawnSync(process.execPath,[hook],{input:JSON.stringify({cwd:proj,hook_event_name:'PostToolUse',tool_name:'Bash',tool_input:{command:command},tool_response:{stdout:stdout||'',stderr:''}}),encoding:'utf8'});
  var j=null; try{ j=JSON.parse(r.stdout); }catch(e){}
  return {status:r.status,out:r.stdout,err:r.stderr,message:j?String(j.systemMessage||''):''};
}
function silent(what,command){
  ['','payroll: 12 rows\n'].forEach(function(out){ var r=hookOn(command,out); check(r.status===0&&r.out===''&&r.err==='',what+(out?', with output':', with none')+': expected silence, got '+r.out.slice(0,200)); });
}
// Shown with the script's output, and with the output hidden: the hook renders it again from the run.
function shown(what,command){
  [SHORT,''].forEach(function(out){ var r=hookOn(command,out); check(r.status===0&&/^Seat key: /m.test(r.message)&&/^\| Seat \|/.test(r.message),what+(out?'':', its output hidden')+': expected the scoreboard, got '+JSON.stringify(r.message.slice(0,200))); });
}

silent('another script of the same name','node ./other/render-record.js --run payroll --short');
silent('another opener of the same name','node ./other/open-board.js --run payroll');
silent('another script, by its full path','node '+path.join(proj,'other','render-record.js')+' --run payroll --short');
silent('another script after a listing of the plugin\'s folder','ls "'+plugin+'"; node ./other/render-record.js --run payroll --short');
silent('another script in a loop','for m in jan feb; do node ./other/render-record.js --run $m --short; done');
silent('another script, its folder in a variable','T=./other; node "$T/render-record.js" --run payroll --short');
silent('a script path the hook cannot read','node "$TOOLS/render-record.js" --run payroll --short');
silent('a script path the hook cannot read, and a run it cannot read','node "$TOOLS/render-record.js" --run "$M" --short');
silent('a search','grep -rn "node render-record.js --run x --short" .');
silent('an echo','echo render-record.js --run payroll --short');
silent('a commit message','git commit -m "node '+scripts+'/render-record.js --run x --short"');
silent('a package script','npm run report -- render-record.js --run payroll --short');

var own=path.join(scripts,'render-record.js'), esc=own.replace(/ /g,'\\ '), tail=' --run "'+run+'" --short';
shown('a double-quoted path','node "'+own+'"'+tail);
shown('a single-quoted path','node \''+own+'\''+tail);
shown('an escaped path','node '+esc+tail);
shown('a path quoted in part','node "'+plugin+'"/scripts/render-record.js'+tail);
shown('a relative run','node "'+own+'" --run '+rel+' --short');
shown('after a cd to the scripts','cd "'+scripts+'" && node render-record.js'+tail);
shown('after a cd up from the project','cd .. && node "my plugins/cw/scripts/render-record.js"'+tail);
shown('a folder in a variable','S="'+scripts+'"; node "$S/render-record.js"'+tail);
shown('a folder in a variable, by braces','export P="'+plugin+'" && node ${P}/scripts/render-record.js'+tail);
shown('a linked path','node '+linked+'/scripts/render-record.js'+tail);
shown('node by its own path','/usr/local/bin/node --no-warnings "'+own+'"'+tail);
shown('a line continued','node "'+own+'" \\\n  --run "'+run+'" \\\n  --short');
shown('after a loop','for s in seat-1 seat-2; do node "'+scripts+'/check-answer.js" "'+run+'/rounds/01-sparring/$s.answer.md" --run "'+run+'"; done; node "'+own+'"'+tail);
shown('inside a loop','for r in "'+run+'"; do node "'+own+'"'+tail+'; done');
shown('inside an if','if true; then node "'+own+'"'+tail+'; fi');
shown('inside sh -c','sh -c \'node "'+own+'"'+tail+'\'');
shown('a script the hook cannot place, on a real run','node "$TOOLS/render-record.js"'+tail);
shown('another copy of the script, on a real run','node "'+path.resolve(__dirname,'..','plugins','combat-writing','scripts','render-record.js')+'"'+tail);
var F=hookOn('node ./other/render-record.js --run payroll --short',SHORT);
check(F.status===0&&F.out==='','another script that prints a scoreboard of its own: silence, got '+F.out.slice(0,200));
F=hookOn('cd "'+scripts+'" && node render-record.js --run payroll --short','');
check(/its --run path is not a run folder/.test(F.message)&&F.message.indexOf(path.join(scripts,'payroll'))>0,'after a cd to the scripts: the script is the plugin\'s and the run is placed there, got '+JSON.stringify(F.message.slice(-200)));
var V=hookOn('for r in "'+run+'"; do node "'+own+'" --run "$r" --short; done',SHORT);
check(/^Seat key: /m.test(V.message),'the run a loop\'s variable, its output printed: shown, got '+JSON.stringify(V.message.slice(0,200)));
V=hookOn('R="'+run+'"; node "'+own+'" --run "$R" --short >/dev/null','');
check(/named the run folder with a shell variable/.test(V.message),'the run a variable, its output hidden: the miss is named, got '+JSON.stringify(V.message.slice(0,200)));
V=hookOn('node "'+own+'" --run payroll --short','error: no seats.json in payroll\n');
check(/its --run path is not a run folder/.test(V.message),'the plugin\'s own script on a folder that is no run: the miss is named, got '+JSON.stringify(V.message.slice(0,200)));
V=hookOn('node "'+path.join(scripts,'open-board.js')+'" --run "'+run+'"','');
check(V.message==='Board: '+path.join(run,'board.html'),'the plugin\'s own opener: the board\'s path, got '+JSON.stringify(V.message));

// A long command is read once through: no shape of it takes the hook long.
[['assignments','A=1 ',60000],['a variable','$A',60000],['quotes','"\'"',60000],['backslashes','\\',60001],['dollars','${',60000],['loops','for A in ',20000]].forEach(function(c){
  var t0=Date.now(), r=hookOn('A='+'x'.repeat(4000)+'; '+c[1].repeat(c[2])+'; node ./other/render-record.js --run payroll --short',''), ms=Date.now()-t0;
  check(r.status===0&&r.err===''&&ms<3000,'a long command of '+c[0]+': expected a quiet answer in under 3 s, got exit '+r.status+' in '+ms+' ms '+r.err.slice(0,120));
});

fs.rmSync(tmp,{recursive:true,force:true});
failures.forEach(function(f){ console.log('FAIL '+f); });
console.log((failures.length?'hook_command_check: '+failures.length+' failure(s), ':'hook_command_check: all passed, ')+checks+' checks');
process.exit(failures.length?1:0);
