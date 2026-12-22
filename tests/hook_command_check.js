// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// hook_command_check.js: which shell commands the result hook answers. A command that runs a script of the plugin's
// name counts when it names a real run folder or the plugin's own folder; any other gets silence.
//
// Runs the REAL hooks/show-result.js, from a copy of the plugin in a folder whose name holds a space, on a real run
// made by the REAL new-run.js, in a throwaway project under the OS temp folder. Pins:
//   - Silence, with output and with none: another script of the same name, a search, an echo, a commit message, a
//     package script.
//   - Shown: the plugin's script by a quoted, an escaped and a linked path, after a loop and inside one, and another
//     copy of the script on a real run.
//   - The plugin's own folder with a run the hook cannot place: the miss named, and never a word of the output.
//   - What plain text gives up is on the known-limits page (KL-command). A long command is read in a moment.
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
function hookOn(command,stdout,at){
  var r=cp.spawnSync(process.execPath,[at||hook],{input:JSON.stringify({cwd:proj,hook_event_name:'PostToolUse',tool_name:'Bash',tool_input:{command:command},tool_response:{stdout:stdout||'',stderr:''}}),encoding:'utf8'});
  var j=null; try{ j=JSON.parse(r.stdout); }catch(e){}
  return {status:r.status,out:r.stdout,err:r.stderr,message:j?String(j.systemMessage||''):''};
}
function silent(what,command){
  ['','payroll: 12 rows\n'].forEach(function(out){ var r=hookOn(command,out); check(r.status===0&&r.out===''&&r.err==='',what+(out?', with output':', with none')+': expected silence, got '+r.out.slice(0,200)); });
}
// Shown with the script's output, and with the output hidden: the hook renders it from the run either way.
function shown(what,command){
  [SHORT,''].forEach(function(out){ var r=hookOn(command,out); check(r.status===0&&/^Seat key: /m.test(r.message)&&/^\| Seat \|/.test(r.message),what+(out?'':', its output hidden')+': expected the scoreboard, got '+JSON.stringify(r.message.slice(0,200))); });
}

silent('another script of the same name','node ./other/render-record.js --run payroll --short');
silent('another opener of the same name','node ./other/open-board.js --run payroll');
silent('another script, by its full path','node '+path.join(proj,'other','render-record.js')+' --run payroll --short');
silent('another script in a loop','for m in jan feb; do node ./other/render-record.js --run $m --short; done');
silent('a script in a folder whose name begins with the plugin\'s','node "'+plugin+'-other/scripts/render-record.js" --run payroll --short');
silent('a search','grep -rn "node render-record.js --run x --short" .');
silent('an echo','echo render-record.js --run payroll --short');
silent('a commit message','git commit -m "node render-record.js --run x --short"');
silent('a package script','npm run report -- render-record.js --run payroll --short');
var F=hookOn('node ./other/render-record.js --run payroll --short',SHORT);
check(F.status===0&&F.out==='','another script that prints a scoreboard of its own: silence, got '+F.out.slice(0,200));

var own=path.join(scripts,'render-record.js'), esc=own.replace(/[\\ ]/g,'\\$&'), tail=' --run "'+run+'" --short';
shown('a double-quoted path','node "'+own+'"'+tail);
shown('a single-quoted path','node \''+own+'\''+tail);
shown('an escaped path','node '+esc+tail);
shown('a linked path','node '+linked+'/scripts/render-record.js'+tail);
shown('a relative run','node "'+own+'" --run '+rel+' --short');
shown('after a loop','for s in seat-1 seat-2; do node "'+scripts+'/check-answer.js" "'+run+'/rounds/01-sparring/$s.answer.md" --run "'+run+'"; done; node "'+own+'"'+tail);
shown('inside a loop','for r in "'+run+'"; do node "'+own+'"'+tail+'; done');
shown('another copy of the script, on a real run','node "'+path.resolve(__dirname,'..','plugins','combat-writing','scripts','render-record.js')+'"'+tail);
// The plugin's own folder in the command, and a run the hook cannot place: the miss is named, with an output and with none.
function named(what,command,re){ var r=hookOn(command,''); check(re.test(r.message),what+': the miss is named, got '+JSON.stringify(r.message.slice(0,200))); r=hookOn(command,SHORT); check(re.test(r.message)&&!/Seat key: /.test(r.message),what+', its output printed: the miss and none of the output, got '+JSON.stringify(r.message.slice(0,200))); }
var VARIABLE=/named the run folder in a way the plugin cannot read \(a shell variable, for one\)/;
named('a run in a variable','node "'+own+'" --run "$R" --short',VARIABLE);
named('a run in a variable, an escaped path','node '+esc+' --run "$R" --short',VARIABLE);
named('a run in a variable, the scripts\' folder in another set beside it','S="'+scripts+'"; node "$S/render-record.js" --run "$R" --short',VARIABLE);
named('the plugin\'s own script on a folder that is no run','node "'+own+'" --run payroll --short',/--run path is not a run folder/);
// The host names the plugin by a linked folder, in its hook command and in the scripts' alike.
var viaLink=hookOn('node '+linked+'/scripts/render-record.js --run "$R" --short','',path.join(linked,'hooks','show-result.js'));
check(VARIABLE.test(viaLink.message),'the plugin installed behind a link: its own path is known as the host spells it, got '+JSON.stringify(viaLink.message.slice(0,200)));
// A leading ~: the hook is not told the home folder, so a plugin at /<a>/<b>/<rest> is known as ~/<rest>, and at /<a>/<rest>.
named('a leading ~','node ~/'+plugin.split('/').slice(3).join('/').replace(/[\\ ]/g,'\\$&')+'/scripts/render-record.js --run "$R" --short',VARIABLE);
var V=hookOn('node "'+path.join(scripts,'open-board.js')+'" --run "'+run+'"','');
check(V.message==='Board: '+path.join(run,'board.html'),'the plugin\'s own opener: the board\'s path, got '+JSON.stringify(V.message));
// One call that prints the result and then an answer's words: the message is the same as the result's alone.
var LINES='\n\n**Seats:** A line from an answer.\n**Models:** Another.\nSeat key: from an answer\n';
var after=hookOn('node "'+own+'"'+tail+'; cat answer.md',SHORT+LINES), alone=hookOn('node "'+own+'"'+tail,SHORT);
check(alone.message!==''&&after.message===alone.message,'an answer printed after the result is no part of the message, got '+JSON.stringify(after.message.slice(-300)));
check(hookOn('node "'+own+'"'+tail+'; node "'+own+'"'+tail,SHORT+'\n'+SHORT).message===alone.message,'the result printed twice in one call: shown once');
// KL-command, both ways, so a change of the code fails here and never leaves the page false in silence.
var quoted=hookOn('git commit -m "node '+own+' --run x --short"',''), hidden=hookOn('node "$S/render-record.js" --run "$R" --short',SHORT);
if(quoted.message!==''&&hidden.out==='')check(/^Id: KL-command$/m.test(fs.readFileSync(path.join(__dirname,'..','docs','known-limits.md'),'utf8')),'docs/known-limits.md must name KL-command while a quoted call is answered and a call in two variables is not');

// A long command is read once through: no shape of it takes the hook long.
[['assignments','A=1 ',60000],['a variable','$A',60000],['quotes','"\'"',60000],['backslashes','\\',60001],['dollars','${',60000],['loops','for A in ',20000],['one name','R ',60000]].forEach(function(c){
  var t0=Date.now(), r=hookOn('A='+'x'.repeat(4000)+'; '+c[1].repeat(c[2])+'; node ./other/render-record.js --run '+(c[0]==='one name'?'$R':'payroll')+' --short',''), ms=Date.now()-t0;
  check(r.status===0&&r.err===''&&ms<3000,'a long command of '+c[0]+': expected a quiet answer in under 3 s, got exit '+r.status+' in '+ms+' ms '+r.err.slice(0,120));
});

fs.rmSync(tmp,{recursive:true,force:true});
failures.forEach(function(f){ console.log('FAIL '+f); });
console.log((failures.length?'hook_command_check: '+failures.length+' failure(s), ':'hook_command_check: all passed, ')+checks+' checks');
process.exit(failures.length?1:0);
