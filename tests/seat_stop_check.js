// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// seat_stop_check.js: the rating line, sent back inside the seat's own turn. hooks/seat-stop.js is a
// SubagentStop hook matched to the plugin's reader alone; when a seat whose packet asked for a
// rating ends its turn with no answer file or a first line that is not the rating line, it answers
// `decision: "block"` with the reason, once.
//
// Runs the REAL hooks as child processes against a real run made by new-run.js and packet.js in a
// temporary project, with a temporary data folder named in CLAUDE_PLUGIN_DATA. The seat is placed
// the way the host places one: hooks/seat-scope.js judges the start call and the seat's first
// Read, which writes the record seat-stop.js reads. Starts no agent; calls nothing outside.
//
// What it pins:
//   - hooks.json: one SubagentStop entry, matcher `^cw:seat$`, a command that starts
//     hooks/seat-stop.js only when node runs, a short timeout, and no onFailure block.
//   - A rated packet: no answer file, an empty first line, a first line that is no rating line,
//     a lower-case one, 7, 11, a rating line with words after it: each blocks once, the reason
//     the checker's own first-line words plus the answer file's path and the line to write,
//     and no word of the answer.
//   - A rated packet with `RATING: 8/10` first: silence. The cap, the sections and the rewrite
//     are not judged here: an answer far over the cap with a good first line is silence.
//   - `stop_hook_active` true: silence, whatever the answer.
//   - A packet that asked for no rating (sparring without --rate): silence, with or without a
//     rating line, and with no answer file.
//   - Another agent type, the bare name `seat`, another event, no agent id, an agent id of
//     another shape, a seat with no record, no data folder, input that does not parse: silence.
//
// Run from the repository root: node tests/seat_stop_check.js. Exit 0 on pass, 1 on any failure, one line per failure.
'use strict';
var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var plugin=path.join(__dirname,'..','plugins','combat-writing');
var scope=path.join(plugin,'hooks','seat-scope.js'), stop=path.join(plugin,'hooks','seat-stop.js');
var scripts=path.join(plugin,'scripts');
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }

// hooks.json's entry.
var hooks=JSON.parse(fs.readFileSync(path.join(plugin,'hooks','hooks.json'),'utf8')).hooks;
var ss=hooks.SubagentStop||[];
check(ss.length===1&&ss[0].matcher==='^cw:seat$','hooks.json: one SubagentStop entry matched to ^cw:seat$; got '+JSON.stringify(ss.map(function(e){ return e.matcher; })));
var h=ss[0]&&ss[0].hooks&&ss[0].hooks[0]||{};
check(h.type==='command'&&/^if node --version >\/dev\/null 2>&1; then node "\$\{CLAUDE_PLUGIN_ROOT\}\/hooks\/seat-stop\.js"; fi$/.test(h.command||''),'hooks.json: the SubagentStop command starts seat-stop.js only when node runs; got '+h.command);
check(typeof h.timeout==='number'&&h.timeout<=10,'hooks.json: the SubagentStop hook has a short timeout');
check(!('onFailure' in h),'hooks.json: a failed stop hook must never hold the seat (no onFailure)');

var tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cw-stop-'));
var proj=path.join(tmp,'proj'); fs.mkdirSync(proj);
fs.writeFileSync(path.join(proj,'draft.md'),'Dear board, buy the company.\n');
fs.writeFileSync(path.join(proj,'brief.md'),'CEO. Get a yes.\n');
function node(script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:proj,encoding:'utf8',timeout:20000}); }
var run=node('new-run.js',['--draft','draft.md','--brief','brief.md','--name','dear-board','--model','Test Model']).stdout.trim();
var data=path.join(tmp,'data');
function env(over){ var e=Object.assign({},process.env); delete e.CLAUDE_PLUGIN_DATA; return Object.assign(e,over===undefined?{CLAUDE_PLUGIN_DATA:data}:over); }
function spawn(file,input,envOver){
  var raw=typeof input==='string'?input:JSON.stringify(input);
  var r=cp.spawnSync(process.execPath,[file],{input:raw,encoding:'utf8',cwd:proj,env:env(envOver),timeout:20000});
  var out=(r.stdout||'').trim(), json=null; try{ json=out?JSON.parse(out):null; }catch(e){}
  return {status:r.status,out:out,json:json,stderr:r.stderr||''};
}
// Place a seat: the start call (seat-1 is named on Test Model, so its start passes that model), then its
// first Read of the packet, both through seat-scope.
function place(round,seat,sid,aid,rate,model){
  node('packet.js',(rate?['--rate']:[]).concat(['--run',run,'--round',round,'--seat',seat]));
  var packet=path.join(run,'rounds',round,seat+'.packet.md'), answer=path.join(run,'rounds',round,seat+'.answer.md');
  var task='Packet: '+packet+'\nAnswer file: '+answer+'\nRead the packet, write your answer to the answer file, reply with one line.';
  var s=spawn(scope,{session_id:sid,cwd:proj,hook_event_name:'PreToolUse',tool_name:'Agent',tool_input:Object.assign({description:'a seat reads',prompt:task,subagent_type:'cw:seat'},model?{model:model}:{})});
  var r=spawn(scope,{session_id:sid,cwd:proj,hook_event_name:'PreToolUse',tool_name:'Read',tool_input:{file_path:packet},agent_id:aid,agent_type:'cw:seat'});
  check(s.out===''&&r.out==='','placing '+seat+' in '+round+': the start and the first Read must pass seat-scope; got '+s.out+' / '+r.out);
  return answer;
}
function stopOf(sid,aid,extra,envOver){ return spawn(stop,Object.assign({session_id:sid,cwd:proj,hook_event_name:'SubagentStop',stop_hook_active:false,agent_id:aid,agent_type:'cw:seat',agent_transcript_path:path.join(tmp,'none.jsonl'),last_assistant_message:'Done.'},extra||{}),envOver); }
function silent(name,r){ check(r.status===0&&r.out===''&&r.stderr==='',name+': expected silence and exit 0, got exit '+r.status+' out '+JSON.stringify(r.out)+' err '+r.stderr); }
function blocked(name,r,re,answer){
  check(r.status===0&&!!r.json&&r.json.decision==='block'&&Object.keys(r.json).join(',')==='decision,reason'&&r.stderr==='',name+': expected one block line and exit 0, got exit '+r.status+' out '+JSON.stringify(r.out)+' err '+r.stderr);
  var reason=r.json&&r.json.reason||'';
  check(re.test(reason),name+': the reason "'+reason+'" does not match '+re);
  check(reason.indexOf(answer)>=0&&/with its first line exactly `RATING: X\/10`, X a whole number from 1 to 10, never 7, nothing else on that line, then your answer\.$/.test(reason),name+': the reason must name the answer file and the line to write; got '+reason);
  check(reason.indexOf('SECRETWORD')<0,name+': the reason must quote no word of the answer');
}

// A rated packet.
var rated=place('01-sparring','seat-1','sess-1','agentA',true,'Test Model');
blocked('no answer file',stopOf('sess-1','agentA'),/your packet asks for a rating, and no answer file is written\./,rated);
var cases=[
  ['an empty first line','\nSECRETWORD the draft is long.\n',/first line is empty; the rating line must come first/],
  ['a first line that is no rating line','SECRETWORD The opening works.\nMore.\n',/first line is not the rating line/],
  ['a lower-case rating line','rating: 8/10\nSECRETWORD reasons.\n',/first line opens as a rating line and is not one/],
  ['a 7','RATING: 7/10\nSECRETWORD reasons.\n',/rating is 7; 7 is forbidden, commit to 6 or 8/],
  ['an 11','RATING: 11/10\nSECRETWORD reasons.\n',/rating 11 is outside 1 to 10/],
  ['words after the rating','RATING: 8/10 SECRETWORD\nreasons.\n',/first line opens as a rating line and is not one/]
];
cases.forEach(function(c){ fs.writeFileSync(rated,c[1]); blocked(c[0],stopOf('sess-1','agentA'),c[2],rated); });
fs.writeFileSync(rated,'RATING: 8/10\nThe ask lands in the first paragraph.\n');
silent('a good rating line',stopOf('sess-1','agentA'));
fs.writeFileSync(rated,'RATING: 6/10\n'+new Array(2001).join('word ')+'\n');
silent('a good rating line over the cap (the cap is the checker\'s)',stopOf('sess-1','agentA'));
fs.writeFileSync(rated,'The opening works.\n');
silent('stop_hook_active: the seat was sent back once already',stopOf('sess-1','agentA',{stop_hook_active:true}));

// A packet that asked for no rating.
var open=place('01-sparring','seat-2','sess-2','agentB',false);
silent('no rating asked, no answer file',stopOf('sess-2','agentB'));
fs.writeFileSync(open,'The opening works.\n');
silent('no rating asked, a critique',stopOf('sess-2','agentB'));
fs.writeFileSync(open,'RATING: 7/10\nThe opening works.\n');
silent('no rating asked, an unasked rating line (code ignores it)',stopOf('sess-2','agentB'));

// Not the hook's to judge.
fs.writeFileSync(rated,'The opening works.\n');
silent('another agent type',stopOf('sess-1','agentA',{agent_type:'Explore'}));
silent('the bare name seat (the person\'s own agent)',stopOf('sess-1','agentA',{agent_type:'seat'}));
silent('another event',stopOf('sess-1','agentA',{hook_event_name:'Stop'}));
silent('no agent id',stopOf('sess-1','agentA',{agent_id:undefined}));
silent('an agent id of another shape',stopOf('sess-1','agentA',{agent_id:'../agentA'}));
silent('a seat with no record',stopOf('sess-1','agentZ'));
silent('a seat of another session',stopOf('sess-9','agentA'));
silent('no data folder named',stopOf('sess-1','agentA',{},{}));
silent('input that does not parse',spawn(stop,'{"hook_event_name":"SubagentStop","agent_type":"cw:seat",'));
// The same rated seat, judged again with its fault in place: still one block (nothing is kept between calls).
blocked('the fault still in place on a later stop',stopOf('sess-1','agentA'),/first line is not the rating line/,rated);

fs.rmSync(tmp,{recursive:true,force:true});
failures.forEach(function(f){ console.log('FAIL '+f); });
console.log(failures.length?'seat_stop_check: '+failures.length+' failed':'seat_stop_check: all passed, '+passes+' checks');
process.exit(failures.length?1:0);
