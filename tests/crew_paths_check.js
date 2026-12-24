// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// crew_paths_check.js: the add-on reads and writes only regular files inside the run folder, and
// on Windows it refuses the key file by name.
//
// Why it exists. The add-on took a run folder from a tool call and read the packet, read and wrote
// seats.json, appended to log.jsonl and wrote the answer by joining names to it, with no look at
// what stood at those names: a link in a packet's place sent whatever file it pointed at to a
// provider, and a link in an answer's place wrote the provider's reply over whatever it pointed at.
// And the key file's owner-only check reads mode bits Windows does not report.
//
// What it pins, each on a staged copy of the add-on started the way the manifest starts it, with
// every provider's address moved to a fake server on localhost and an invented key:
//   - A plain packet is answered: one request, the answer file written. The test's own ground.
//   - A packet that is a link to a file outside the run is refused: no request at all, the outside
//     file unchanged, no answer file, and the reason names a link.
//   - A round folder that is a link to a folder outside the run is refused the same way, the reason
//     naming a place outside the run folder.
//   - An answer file that is a link to a file outside the run is refused before anything is sent:
//     no request, the outside file unchanged.
//   - A packet that is a hard link to a file outside the run (a second name, which lstat reads as a
//     regular file) is refused: no request, the outside text in no request. An answer file that is
//     a hard link to a file outside the run is refused before anything is sent, and the outside
//     file keeps every byte (a write that truncated before its check would empty it).
//   - Each refusal above runs on a server started for it, so a red reads as a request sent or a
//     file changed, never as a call that timed out behind an earlier request's window.
//   - The race, in this process: lstat made to report a lone regular file for one name, once, as a
//     swap between the look and the open would. A hard-linked answer is refused on the open file
//     with every outside byte kept; a hard-linked packet is refused with nothing read; a symbolic
//     link is refused at the open, which follows no link, for that reason (ELOOP or the wall's
//     words). A write the system cuts short once (fs.writeSync made to write half, once) still
//     lands whole. A dangling link in the place of seats.json or log.jsonl is refused by the wall,
//     never read as a missing file or an empty log. Absence is ENOENT or ENOTDIR alone: an lstat
//     refused for another reason (EACCES) is thrown, never read as an empty log.
//   - seats.json as a link is refused by crew_register, and the file it points at is unchanged.
//   - log.jsonl as a link: the add-on's own append refuses it and the file it points at is unchanged.
//   - The key file on Windows: with the platform read as win32, a key file that is owner-only on
//     this system is refused whole, the reason saying it is not read on Windows and naming the
//     masked prompt's command; on this system the same file is read.
//
// Run from the repo root:   node tests/crew_paths_check.js
// Exit 0 on pass; exit 1 on any failure, one printed line per failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process'), http=require('http');
var root=path.join(__dirname,'..');
var crewDir=path.join(root,'plugins','combat-writing-crew');
var scripts=path.join(root,'plugins','combat-writing','scripts');
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function read(p){ return fs.readFileSync(p,'utf8'); }
var tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cw-paths-'));
var proj=path.join(tmp,'project'); fs.mkdirSync(proj);
var outside=path.join(tmp,'outside'); fs.mkdirSync(outside);
var home=path.join(tmp,'home'); fs.mkdirSync(home);
var KEY='invented-paths-key-0001', CALL_MS=10000;

var requests=[];
var fake=http.createServer(function(req,res){
  var chunks=[]; req.on('data',function(c){chunks.push(c);}); req.on('end',function(){
    var body=null; try{ body=chunks.length?JSON.parse(Buffer.concat(chunks).toString('utf8')):null; }catch(e){}
    requests.push({method:req.method,url:req.url,body:body});
    res.writeHead(200,{'Content-Type':'application/json'});
    if(req.method==='GET')return res.end(JSON.stringify({data:[{id:'openai/gpt-oss-120b',owned_by:'OpenAI',created:100,context_window:131072,max_completion_tokens:32768,active:true},{id:'qwen/qwen-test-27b',owned_by:'Alibaba Cloud',created:300,context_window:131072,max_completion_tokens:40960,active:true}]}));
    res.end(JSON.stringify({id:'c1',model:body&&body.model,choices:[{message:{role:'assistant',content:'RATING: 8/10\nThe ask lands.\n'},finish_reason:'stop'}],usage:{prompt_tokens:10,completion_tokens:5,total_tokens:15}}));
  });
});
function posts(){ return requests.filter(function(q){ return q.method==='POST'; }).length; }

var SHIPPED=['server.js','crew-lib.js','providers.json','README.md','LICENSE.md','NOTICE'];
function stage(base){
  var dir=path.join(tmp,'addon'); fs.mkdirSync(path.join(dir,'.claude-plugin'),{recursive:true});
  SHIPPED.forEach(function(f){ fs.copyFileSync(path.join(crewDir,f),path.join(dir,f)); });
  fs.copyFileSync(path.join(crewDir,'.claude-plugin','plugin.json'),path.join(dir,'.claude-plugin','plugin.json'));
  var table=JSON.parse(read(path.join(crewDir,'providers.json')));
  table.providers.forEach(function(p){ p.base_url=base; });
  fs.writeFileSync(path.join(dir,'providers.json'),JSON.stringify(table,null,2));
  return dir;
}
var manifest=JSON.parse(read(path.join(crewDir,'.claude-plugin','plugin.json')));
function start(dir){
  var srv=manifest.mcpServers['combat-writing-crew'];
  var env={PATH:process.env.PATH,HOME:home};
  Object.keys(srv.env).forEach(function(k){ env[k]=srv.env[k].replace(/\$\{user_config\.([a-z_]+)\}/g,function(_,o){ return o==='groq_api_key'?KEY:''; }); });
  var args=srv.args.map(function(a){ return a.replace('${CLAUDE_PLUGIN_ROOT}',dir); });
  var child=cp.spawn(process.execPath,args,{cwd:proj,env:env,stdio:['pipe','pipe','pipe']});
  var pending={}, nextId=1, buf='';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data',function(d){buf+=d;var lines=buf.split('\n');buf=lines.pop();lines.forEach(function(l){var m;try{m=JSON.parse(l);}catch(e){return;}if(m.method==='elicitation/create'){child.stdin.write(JSON.stringify({jsonrpc:'2.0',id:m.id,result:{action:'accept',content:{choice:'Yes, this time'}}})+'\n');return;}if(m.id!==undefined&&pending[m.id]){pending[m.id](m);delete pending[m.id];}});});
  child.stderr.on('data',function(){});
  // A call never waits past CALL_MS, and a server that exits releases every call still waiting, so the test cannot hang.
  var exited=false;
  child.on('exit',function(){ exited=true; Object.keys(pending).forEach(function(id){ pending[id]({timeout:'the server exited'}); delete pending[id]; }); });
  function rpc(method,params){ return new Promise(function(resolve){ if(exited)return resolve({timeout:'the server exited'}); var id=nextId++; var t=setTimeout(function(){ if(pending[id]){ delete pending[id]; resolve({timeout:'no reply in '+CALL_MS+' ms'}); } },CALL_MS); pending[id]=function(m){ clearTimeout(t); resolve(m); }; child.stdin.write(JSON.stringify({jsonrpc:'2.0',id:id,method:method,params:params||{}})+'\n'); }); }
  function call(name,a){ return rpc('tools/call',{name:name,arguments:a||{}}).then(function(m){var text=m.result&&m.result.content&&m.result.content[0]&&m.result.content[0].text;var obj=null;try{obj=JSON.parse(text);}catch(e){}return {raw:JSON.stringify(m),isError:!!(m.result&&m.result.isError),data:obj||{}};}); }
  function stop(){ return new Promise(function(resolve){ if(exited)return resolve(); child.on('exit',resolve); child.stdin.end(); setTimeout(function(){ child.kill(); },CALL_MS); }); }
  return rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{elicitation:{}},clientInfo:{name:'crew_paths_check',version:'1'}}).then(function(){
    child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n');
    return {call:call,stop:stop};
  });
}
function node(script,a){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(a),{cwd:proj,encoding:'utf8'}); }
var runCount=0;
function newRun(){
  runCount++;
  fs.writeFileSync(path.join(proj,'draft-'+runCount+'.md'),'Dear board, buy the company. The ask lands in the first line.\n');
  return node('new-run.js',['--draft','draft-'+runCount+'.md','--name','paths-'+runCount,'--model','Test Model']).stdout.trim();
}
function packet(run,round){ return node('packet.js',['--run',run,'--round',round,'--seat','seat-2']); }
function outsideFile(name,text){ var p=path.join(outside,name); fs.writeFileSync(p,text); return p; }

// Each leg that expects a refusal runs on a server of its own, started for it and stopped after it,
// so no earlier request's per-minute window stands in its way: on code that does not refuse, the
// leg reads red because a request was sent or a file changed, never because a call timed out.
var dir;
async function onFresh(fn){ var t=await start(dir); try{ return await fn(t); }finally{ await t.stop(); } }

async function main(){
  await new Promise(function(r){ fake.listen(0,'127.0.0.1',r); });
  dir=stage('http://127.0.0.1:'+fake.address().port+'/v1');
  var r, run, before, target, pk;

  // The ground: a plain packet is answered.
  run=newRun();
  await onFresh(async function(s){
    r=await s.call('crew_register',{run:run});
    check(!r.isError&&(r.data.added||[]).some(function(x){ return x.id==='seat-2'; }),'the test\'s ground: crew_register should seat an outside seat-2, got '+r.raw.slice(0,300));
    packet(run,'01-sparring');
    before=posts();
    r=await s.call('crew_answer',{run:run,round:'01-sparring',seat:'seat-2'});
    check(!r.isError&&r.data.ok===true&&posts()===before+1&&fs.existsSync(path.join(run,'rounds','01-sparring','seat-2.answer.md')),'a plain packet should be answered with one request and an answer file, got '+r.raw.slice(0,300));
  });

  // A packet that is a link to a file outside the run.
  target=outsideFile('private.md','PRIVATE OUTSIDE TEXT\n');
  packet(run,'02-sparring');
  pk=path.join(run,'rounds','02-sparring','seat-2.packet.md');
  fs.unlinkSync(pk); fs.symlinkSync(target,pk);
  before=posts();
  r=await onFresh(function(s){ return s.call('crew_answer',{run:run,round:'02-sparring',seat:'seat-2'}); });
  check(r.isError&&/not a regular file \(a link or a folder\)/.test(r.raw),'a packet that is a link should be refused, the reason naming a link, got '+r.raw.slice(0,300));
  check(posts()===before&&requests.every(function(q){ return JSON.stringify(q.body||'').indexOf('PRIVATE OUTSIDE TEXT')<0; }),'a packet that is a link: nothing should be sent, and the outside text should reach no request');
  check(read(target)==='PRIVATE OUTSIDE TEXT\n'&&!fs.existsSync(path.join(run,'rounds','02-sparring','seat-2.answer.md')),'a packet that is a link: the outside file should be unchanged and no answer written');
  fs.unlinkSync(pk);

  // A round folder that is a link to a folder outside the run.
  var away=path.join(outside,'round'); fs.mkdirSync(away);
  packet(run,'03-sparring');
  var roundDir=path.join(run,'rounds','03-sparring');
  fs.copyFileSync(path.join(roundDir,'seat-2.packet.md'),path.join(away,'seat-2.packet.md'));
  fs.rmSync(roundDir,{recursive:true}); fs.symlinkSync(away,roundDir);
  before=posts();
  r=await onFresh(function(s){ return s.call('crew_answer',{run:run,round:'03-sparring',seat:'seat-2'}); });
  check(r.isError&&/resolves outside the run folder/.test(r.raw)&&posts()===before&&!fs.existsSync(path.join(away,'seat-2.answer.md')),'a round folder that is a link outside the run should be refused before any request, got '+r.raw.slice(0,300));
  fs.unlinkSync(roundDir);

  // An answer file that is a link to a file outside the run.
  target=outsideFile('answer-target.md','KEEP ME\n');
  packet(run,'04-sparring');
  fs.symlinkSync(target,path.join(run,'rounds','04-sparring','seat-2.answer.md'));
  before=posts();
  r=await onFresh(function(s){ return s.call('crew_answer',{run:run,round:'04-sparring',seat:'seat-2'}); });
  check(r.isError&&/not a regular file/.test(r.raw)&&posts()===before&&read(target)==='KEEP ME\n','an answer file that is a link should be refused before anything is sent and the file it points at left as it was, got '+r.raw.slice(0,300)+' / outside now '+JSON.stringify(read(target)));
  fs.unlinkSync(path.join(run,'rounds','04-sparring','seat-2.answer.md'));

  // A packet that is a hard link to a file outside the run.
  target=outsideFile('hard-private.md','HARD OUTSIDE TEXT\n');
  packet(run,'05-sparring');
  pk=path.join(run,'rounds','05-sparring','seat-2.packet.md');
  fs.unlinkSync(pk); fs.linkSync(target,pk);
  before=posts();
  r=await onFresh(function(s){ return s.call('crew_answer',{run:run,round:'05-sparring',seat:'seat-2'}); });
  check(r.isError&&/more than one name \(a hard link\)/.test(r.raw)&&posts()===before&&requests.every(function(q){ return JSON.stringify(q.body||'').indexOf('HARD OUTSIDE TEXT')<0; }),'a packet that is a hard link to an outside file should be refused with no request, the reason naming a hard link, got '+r.raw.slice(0,300));

  // An answer file that is a hard link to a file outside the run.
  target=outsideFile('hard-answer.md','KEEP EVERY BYTE\n');
  packet(run,'06-sparring');
  fs.linkSync(target,path.join(run,'rounds','06-sparring','seat-2.answer.md'));
  before=posts();
  r=await onFresh(function(s){ return s.call('crew_answer',{run:run,round:'06-sparring',seat:'seat-2'}); });
  check(r.isError&&/more than one name \(a hard link\)/.test(r.raw)&&posts()===before&&read(target)==='KEEP EVERY BYTE\n','an answer file that is a hard link to an outside file should be refused before anything is sent and the outside file kept byte for byte, got '+r.raw.slice(0,300)+' / outside now '+JSON.stringify(read(target)));

  // seats.json as a link.
  run=newRun();
  target=outsideFile('seats.json',read(path.join(run,'seats.json')));
  fs.unlinkSync(path.join(run,'seats.json')); fs.symlinkSync(target,path.join(run,'seats.json'));
  var seatsBefore=read(target);
  r=await onFresh(function(s){ return s.call('crew_register',{run:run}); });
  check(r.isError&&/seats\.json is not a regular file/.test(r.raw)&&read(target)===seatsBefore,'seats.json as a link should be refused by crew_register and the file it points at left as it was, got '+r.raw.slice(0,300));

  // log.jsonl as a link: the add-on's own append refuses it.
  var lib=require(path.join(crewDir,'crew-lib.js'));
  run=newRun();
  target=outsideFile('log.jsonl','');
  fs.unlinkSync(path.join(run,'log.jsonl')); fs.symlinkSync(target,path.join(run,'log.jsonl'));
  var thrown=null; try{ lib.appendLog(run,{event:'test'}); }catch(e){ thrown=e.message; }
  check(!!thrown&&/log\.jsonl is not a regular file/.test(thrown)&&read(target)==='','log.jsonl as a link: the append should be refused and the file it points at left empty, got '+thrown);

  // The race: a name that passed the check when it was looked at and is a link when it is opened.
  // lstat is made to report a lone regular file for that one name, once, as a swap between the look
  // and the open would; the open file's own check, and the open that follows no link, must refuse.
  var raceDir=path.join(run,'rounds','07-race'); fs.mkdirSync(raceDir,{recursive:true});
  var lone=path.join(raceDir,'lone.md'); fs.writeFileSync(lone,'one name\n');
  function raced(victim,fn){
    var realLstat=fs.lstatSync, thrownHere=null;
    fs.lstatSync=function(p){ if(p===victim){ fs.lstatSync=realLstat; return realLstat(lone); } return realLstat.apply(fs,arguments); };
    try{ fn(); }catch(e){ thrownHere=e.message; }finally{ fs.lstatSync=realLstat; }
    return thrownHere;
  }
  // A hard-linked answer, swapped in after the look: the write must refuse and cut no byte.
  target=outsideFile('race-hard-answer.md','RACE KEEP EVERY BYTE\n');
  var victim=path.join(raceDir,'seat-2.answer.md'); fs.linkSync(target,victim);
  thrown=raced(victim,function(){ lib.writeRunText(run,victim,'OVERWRITTEN\n',false); });
  check(!!thrown&&/more than one name \(a hard link\)/.test(thrown)&&read(target)==='RACE KEEP EVERY BYTE\n','a hard-linked answer swapped in after the look should be refused on the open file and the outside file kept byte for byte, got '+thrown+' / outside now '+JSON.stringify(read(target)));
  // A hard-linked packet, swapped in after the look: the read must refuse.
  target=outsideFile('race-hard-packet.md','RACE OUTSIDE TEXT\n');
  victim=path.join(raceDir,'seat-2.packet.md'); fs.linkSync(target,victim);
  var got=null; thrown=raced(victim,function(){ got=lib.readRunText(run,victim); });
  check(!!thrown&&/more than one name \(a hard link\)/.test(thrown)&&got===null,'a hard-linked packet swapped in after the look should be refused on the open file and nothing read, got '+thrown+' / read '+JSON.stringify(got));
  // A symbolic link swapped in after the look: the open must not follow it.
  target=outsideFile('race-sym-answer.md','RACE KEEP ME\n');
  victim=path.join(raceDir,'seat-3.answer.md'); fs.symlinkSync(target,victim);
  thrown=raced(victim,function(){ lib.writeRunText(run,victim,'OVERWRITTEN\n',false); });
  check(!!thrown&&/ELOOP|not a regular file/.test(thrown)&&read(target)==='RACE KEEP ME\n','a symbolic link swapped in after the look should be refused at the open, the reason ELOOP or the wall\'s words, and the file it points at left as it was, got '+thrown+' / outside now '+JSON.stringify(read(target)));
  // Every byte lands when the system writes fewer than asked: fs.writeSync is made to write half
  // of what it is handed, once, as a short write would; a write that reads no count stops there.
  var long='x'.repeat(300000)+'\n', realWrite=fs.writeSync, shorted=false;
  fs.writeSync=function(fd,b){
    if(!shorted){
      shorted=true;
      if(typeof b==='string')return realWrite.call(fs,fd,b.slice(0,Math.floor(b.length/2)));
      if(Buffer.isBuffer(b)){ var off=arguments[2]||0, len=arguments[3]===undefined?b.length-off:arguments[3]; return realWrite.call(fs,fd,b,off,Math.floor(len/2)); }
    }
    return realWrite.apply(fs,arguments);
  };
  try{ lib.writeRunText(run,path.join(raceDir,'long.md'),long,false); }finally{ fs.writeSync=realWrite; }
  check(shorted&&read(path.join(raceDir,'long.md'))===long,'a write the system cut short once should still land whole, got '+read(path.join(raceDir,'long.md')).length+' of '+long.length+' characters');

  // A dangling link in the place of seats.json or log.jsonl: the wall names a link, never a missing file.
  run=newRun();
  fs.unlinkSync(path.join(run,'seats.json')); fs.symlinkSync(path.join(outside,'no-such-seats.json'),path.join(run,'seats.json'));
  thrown=null; try{ lib.readSeats(run); }catch(e){ thrown=e.message; }
  check(!!thrown&&/seats\.json is not a regular file/.test(thrown)&&!fs.existsSync(path.join(outside,'no-such-seats.json')),'a dangling link in the place of seats.json should be refused by the wall, the reason naming a link, got '+thrown);
  fs.unlinkSync(path.join(run,'log.jsonl')); fs.symlinkSync(path.join(outside,'no-such-log.jsonl'),path.join(run,'log.jsonl'));
  thrown=null; var logRead=null; try{ logRead=lib.readLog(run); }catch(e){ thrown=e.message; }
  check(!!thrown&&/log\.jsonl is not a regular file/.test(thrown)&&logRead===null,'a dangling link in the place of log.jsonl should be refused by the wall, not read as an empty log, got '+(thrown||JSON.stringify(logRead)));

  // Absence is ENOENT or ENOTDIR alone (card 625): any other lstat error (a folder the add-on may not
  // search, EACCES) is thrown, so an unreadable log never reads as an empty one.
  run=newRun();
  var realLstat=fs.lstatSync, logName=path.join(run,'log.jsonl');
  fs.lstatSync=function(p){ if(String(p)===logName){ var e=new Error('EACCES: permission denied, lstat \''+p+'\''); e.code='EACCES'; throw e; } return realLstat.apply(fs,arguments); };
  thrown=null; logRead=null; try{ logRead=lib.readLog(run); }catch(e){ thrown=e.message; }finally{ fs.lstatSync=realLstat; }
  check(!!thrown&&/EACCES/.test(thrown)&&logRead===null,'an lstat refused for log.jsonl should be thrown, not read as an empty log, got '+(thrown||JSON.stringify(logRead)));
  check(lib.standsIn(path.join(run,'no-such-file'))===false&&lib.standsIn(path.join(run,'seats.json','below'))===false&&lib.standsIn(path.join(run,'seats.json'))===true,'standsIn: a missing name and a name under a file read as absent; a file stands');

  // The key file on Windows.
  var keyDir=path.join(tmp,'keyhome','.combat-writing'); fs.mkdirSync(keyDir,{recursive:true}); fs.chmodSync(keyDir,0o700);
  var keyFile=path.join(keyDir,'keys'); fs.writeFileSync(keyFile,'GROQ_API_KEY=from-the-file\n'); fs.chmodSync(keyFile,0o600);
  process.env.CW_CREW_KEY_FILE=keyFile;
  var here=lib.readKeyFile();
  check(here.refused===null&&here.keys.GROQ_API_KEY==='from-the-file','the test\'s ground: an owner-only key file is read on this system, got '+JSON.stringify(here.refused));
  var real=Object.getOwnPropertyDescriptor(process,'platform');
  Object.defineProperty(process,'platform',{value:'win32'});
  var win; try{ win=lib.readKeyFile(); }finally{ Object.defineProperty(process,'platform',real); }
  check(Object.keys(win.keys).length===0&&/is not read on Windows/.test(win.refused||'')&&(win.refused||'').indexOf(lib.CONFIGURE_COMMAND)>=0&&(win.refused||'').indexOf('from-the-file')<0,'on Windows the key file should be refused whole, the reason saying it is not read on Windows and naming '+lib.CONFIGURE_COMMAND+', got '+JSON.stringify(win));
  delete process.env.CW_CREW_KEY_FILE;
}

main().catch(function(e){ failures.push('the test threw: '+(e&&e.stack||e)); }).then(function(){
  fake.close();
  fs.rmSync(tmp,{recursive:true,force:true});
  failures.forEach(function(f){console.log('FAIL '+f);});
  console.log((failures.length?'crew_paths_check: '+failures.length+' failure(s), ':'crew_paths_check: all passed, ')+passes+' checks');
  process.exit(failures.length?1:0);
});
