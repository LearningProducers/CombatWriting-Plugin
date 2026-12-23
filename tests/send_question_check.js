// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// send_question_check.js: no draft goes to an outside company before the person says yes.
//
// Runs a copy of the REAL add-on server over stdio against a fake provider on localhost, as a host that shows the
// dialog (or does not), on runs the REAL new-run.js and packet.js make.
// What it pins:
//   - crew_register asks once, naming each company once, with the two choices, before any seat joins.
//   - "Yes, this time" seats and sends, for that run alone: the next run asks again, a company that gets a key later is
//     asked about on its own, and closing that question leaves the first yes standing.
//   - "No, Claude only" and a declined dialog keep both fresh readers, send nothing and are not asked again in that run.
//   - A no ends every yes before it in that run, whatever company its question named, and the result names them all.
//   - A dialog closed with no choice, a choice of other words, an error, and a host that shows no dialog: nothing seated,
//     nothing sent, and the next crew_register asks again.
//   - crew_answer sends nothing without a yes, whatever seats.json holds (a run made by an older version).
//   - The question stands for two minutes. Then the host is told to drop it, the call comes back with nobody seated, a yes
//     that comes later sends nothing, no choice is kept, and the next round asks again. An answer in time ends the limit.
//   - Every choice is at most 47 characters, what a real screen showed of a longer one before it cut, however many companies
//     the question names; the kept one says "on this computer" inside them.
//   - "Yes, and never ask again on this computer" is for the companies its question names, and is one file in the data folder the host names, their
//     ids and the date alone: a second project is sent to with no question for those, and a company whose key came later is
//     asked about, there and then added. Offered only where that folder is named; kept nowhere else; crew_ask_again turns
//     the question on again, and the add-on's own words to the host name it beside the sentence a person says.
//   - A no in a run ends every kept choice for that run, whatever company it named. Only a yes given in that run, for that
//     company, sends after it.
//   - The last act before each request asks once more: a no, or a choice taken back, while a packet waits stops it.
//   - That file is a yes only as it was written: missing, empty, cut short, unreadable, a link, a folder, another date, a
//     word more or a byte less, it asks. A choice that cannot be saved is a yes for the run, and the result says so.
//   - A tool call the host cancels takes its question with it: a late yes seats nobody.
// Run from the repository root:   node tests/send_question_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process'), http=require('http');
var root=path.join(__dirname,'..'), scripts=path.join(root,'plugins','combat-writing','scripts');
var failures=[], passes=0, CALL_MS=8000;
function check(c,m){ if(c)passes++; else failures.push(m); }
var tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cw-ask-')), proj=path.join(tmp,'proj'), dir=path.join(tmp,'crew');
fs.mkdirSync(proj); fs.cpSync(path.join(root,'plugins','combat-writing-crew'),dir,{recursive:true});
var YES='Yes, this time', NO='No, Claude only', sent=[], busy={};
var ALWAYS='Yes, and never ask again on this computer', SCREEN=47;
var fake=http.createServer(function(req,res){
  var b=''; req.on('data',function(d){b+=d;}); req.on('end',function(){
    res.setHeader('content-type','application/json');
    if(req.headers.authorization==='Bearer test-key-gone'){ res.statusCode=503; return res.end('{}'); }
    if(req.method==='GET')return res.end(JSON.stringify({data:[{id:'qwen/qwen3-32b',owned_by:'Alibaba Cloud',context_window:131072,created:2,active:true},{id:'openai/gpt-oss-120b',owned_by:'OpenAI',context_window:131072,created:1,active:true},{id:'grok-4',owned_by:'xai',context_window:131072,created:1},{id:'gpt-5.1',owned_by:'openai',context_window:131072,created:1},{id:'mistral-large-latest',owned_by:'mistralai',context_window:131072,created:1}]}));
    sent.push(b);
    // A provider that is full: the first request of a run named in busy is told to come back.
    var full=Object.keys(busy).filter(function(t){ return busy[t]&&b.indexOf(t)>=0; })[0];
    if(full){ busy[full]=0; res.statusCode=429; res.setHeader('retry-after','0.6'); return res.end(JSON.stringify({error:{message:'Rate limit reached, try again soon'}})); }
    res.end(JSON.stringify({model:JSON.parse(b).model,choices:[{message:{content:'The ask lands.'},finish_reason:'stop'}],usage:{}}));
  });
});
// say: what the person does with each dialog, in order; the last one repeats. null leaves it open. caps null: a host with no dialog.
function host(say,keys,caps,cwd){
  var env={PATH:process.env.PATH,HOME:tmp,CW_CREW_GROQ_KEY:'test-key-one'}; Object.assign(env,keys||{});
  var c=cp.spawn(process.execPath,[path.join(dir,'server.js')],{cwd:cwd||proj,env:env,stdio:['pipe','pipe','ignore']}), buf='', wait={}, n=1, asked=[], dropped=[];
  function put(o){ c.stdin.write(JSON.stringify(Object.assign({jsonrpc:'2.0'},o))+'\n'); }
  c.stdout.on('data',function(d){ buf+=d; var l=buf.split('\n'); buf=l.pop(); l.forEach(function(x){ var m=JSON.parse(x);
    if(m.method==='elicitation/create'){ asked.push(m); var a=say[Math.min(asked.length,say.length)-1]; if(a)put(Object.assign({id:m.id},a)); }
    else if(m.method==='notifications/cancelled')dropped.push(m.params.requestId);
    else if(wait[m.id]){ wait[m.id](m); delete wait[m.id]; } }); });
  function rpc(method,params){ return new Promise(function(ok){ var id=n++; wait[id]=ok; setTimeout(function(){ if(wait[id]){ delete wait[id]; ok({}); } },CALL_MS).unref(); put({id:id,method:method,params:params}); }); }
  var h={asked:asked,dropped:dropped,put:put,last:function(){ return n-1; },call:function(name,a){ return rpc('tools/call',{name:name,arguments:a}).then(function(m){ var t=((m.result||{}).content||[{}])[0].text; try{ return JSON.parse(t); }catch(e){ return {}; } }); },stop:function(){ c.stdin.end(); }};
  return rpc('initialize',{protocolVersion:'2025-11-25',capabilities:caps===null?{}:caps||{elicitation:{form:{}}},clientInfo:{name:'t',version:'1'}}).then(function(m){ h.says=(m.result||{}).instructions||''; return h; });
}
function pick(c){ return {result:{action:'accept',content:{choice:c}}}; }
var runs=0;
function newRun(at){ at=at||proj; var d='d'+(++runs)+'.md'; fs.writeFileSync(path.join(at,d),'Dear board, buy company number '+runs+' now.\n'); return cp.spawnSync(process.execPath,[path.join(scripts,'new-run.js'),'--draft',d,'--name','r'+runs,'--model','Test Model'],{cwd:at,encoding:'utf8'}).stdout.trim(); }
// The requests that carried this run's draft; the legs run side by side.
function sentOf(run){ var t=/company number \d+ now/.exec(fs.readFileSync(path.join(run,'draft.md'),'utf8'))[0]; return sent.filter(function(b){ return b.indexOf(t)>=0; }).length; }
function seats(run){ return JSON.parse(fs.readFileSync(path.join(run,'seats.json'),'utf8')).seats; }
function outside(run){ return seats(run).filter(function(s){ return s.provider; }).map(function(s){ return s.provider; }).join(); }
function twoReaders(run){ return seats(run).map(function(s){ return s.id+(s.provider||''); }).join()==='seat-1,seat-2'; }
function packet(run,round,seat){ cp.spawnSync(process.execPath,[path.join(scripts,'packet.js'),'--run',run,'--round',round,'--seat',seat],{cwd:proj}); }
function questions(h){ return h.asked.map(function(a){ return a.params.message; }).join(' '); }
var XAI={CW_CREW_XAI_KEY:'test-key-two'};

async function yes(){
  var run=newRun(), h=await host([pick(YES)]), before, r=await h.call('crew_register',{run:run}), p=(h.asked[0]||{params:{requestedSchema:{properties:{choice:{}}}}}).params;
  check(h.asked.length===1&&p.message==='Send this draft to Groq?'&&JSON.stringify(p.requestedSchema.properties.choice.enum)===JSON.stringify([YES,NO]),'yes: one question naming the company once with its choices, got '+JSON.stringify(h.asked));
  check((r.added||[]).length===2&&!r.not_sent&&outside(run)==='groq,groq','yes: both seats join, got '+outside(run));
  packet(run,'01-sparring','seat-2'); packet(run,'02-sparring','seat-3'); before=sentOf(run);
  var a=await h.call('crew_answer',{run:run,round:'01-sparring',seat:'seat-2'}), b=await h.call('crew_answer',{run:run,round:'02-sparring',seat:'seat-3'});
  check(a.ok&&b.ok&&sentOf(run)===before+2,'yes: every round of the run is sent, got '+JSON.stringify([a,b]));
  await h.call('crew_register',{run:run}); check(h.asked.length===1,'yes: the same run is not asked again');
  var run2=newRun(); await h.call('crew_register',{run:run2}); check(h.asked.length===2,'yes: the next run is asked'); h.stop();
  // A second company gets a key in the middle of the run. Its question closed with no choice leaves the first yes standing; a no ends that yes too.
  var h2=await host([{result:{action:'cancel'}},pick(NO)],XAI), r2=await h2.call('crew_register',{run:run});
  check(questions(h2)==='Send this draft to xAI?'&&(r2.not_sent||{}).answer==='none'&&r2.not_sent.companies.join()==='xAI'&&outside(run)==='groq,groq','a company added later is asked about on its own, got '+questions(h2)+' '+JSON.stringify(r2.not_sent));
  packet(run,'03-sparring','seat-2'); packet(run,'04-sparring','seat-2'); before=sentOf(run);
  check((await h2.call('crew_answer',{run:run,round:'03-sparring',seat:'seat-2'})).ok&&sentOf(run)===before+1,'no choice about the second company leaves the first yes standing');
  r2=await h2.call('crew_register',{run:run}); a=await h2.call('crew_answer',{run:run,round:'04-sparring',seat:'seat-2'});
  check((r2.not_sent||{}).answer==='no'&&r2.not_sent.companies.join()==='Groq,xAI'&&outside(run)==='groq,groq','Claude only names every company it stops, the crew as it was, got '+JSON.stringify(r2.not_sent)+' '+outside(run));
  check(a.ok===false&&a.not_sent==='no'&&/you chose not to send/.test(a.reason)&&sentOf(run)===before+1,'Claude only about the second company ends the first yes too, got '+JSON.stringify(a));
  await h2.call('crew_register',{run:run}); check(h2.asked.length===2,'and nobody is asked about either again, asked '+h2.asked.length); h2.stop();
}
// Groq said yes to, then its model list does not come while the person says no about xAI: Groq is stopped and named all the same.
async function unlisted(){
  var run=newRun(), h=await host([pick(YES)]); await h.call('crew_register',{run:run}); h.stop();
  var h2=await host([pick(NO)],Object.assign({},XAI,{CW_CREW_GROQ_KEY:'test-key-gone'})), r=await h2.call('crew_register',{run:run}); h2.stop();
  check((r.not_sent||{}).answer==='no'&&r.not_sent.companies.slice().sort().join()==='Groq,xAI','a company whose list did not come is named, got '+JSON.stringify(r.not_sent));
  var h3=await host([pick(YES)]); packet(run,'01-sparring','seat-2'); var a=await h3.call('crew_answer',{run:run,round:'01-sparring',seat:'seat-2'});
  check(a.ok===false&&a.not_sent==='no'&&sentOf(run)===0,'and it gets nothing when it is back, got '+JSON.stringify(a)); h3.stop();
}
// Groq is full, and the person says no about xAI while the packet waits.
async function lastStep(){
  var run=newRun(), t=/company number \d+ now/.exec(fs.readFileSync(path.join(run,'draft.md'),'utf8'))[0], h=await host([pick(YES)]); await h.call('crew_register',{run:run}); packet(run,'01-sparring','seat-2');
  busy[t]=1; var call=h.call('crew_answer',{run:run,round:'01-sparring',seat:'seat-2'});
  for(var i=0;i<200&&!sentOf(run);i++)await new Promise(function(ok){ setTimeout(ok,10); });
  fs.appendFileSync(path.join(run,'log.jsonl'),JSON.stringify({ts:new Date().toISOString(),event:'crew.consent',answer:'no',providers:['xai'],companies:['xAI']})+'\n');
  var a=await call;
  check(a.ok===false&&a.not_sent==='no'&&/was not sent again/.test(a.reason)&&sentOf(run)===1,'a no while the packet waits: no second request, sent '+sentOf(run)+', got '+JSON.stringify(a)); h.stop();
}
async function no(name,answer,kept){
  var run=newRun(), h=await host([answer],XAI), before=sentOf(run), r=await h.call('crew_register',{run:run});
  check(questions(h)==='Send this draft to Groq and xAI?','one question names both companies, got '+questions(h));
  check(twoReaders(run)&&r.not_sent&&r.not_sent.answer===(kept?'no':'none')&&r.not_sent.companies.join()==='Groq,xAI',name+': both fresh readers stay, got '+JSON.stringify(r.not_sent)+' '+JSON.stringify(seats(run).map(function(s){return s.id+(s.provider||'');})));
  await h.call('crew_register',{run:run});
  check(h.asked.length===(kept?1:2)&&twoReaders(run)&&sentOf(run)===before,name+': a second registration '+(kept?'does not ask':'asks again')+' and seats nobody, asked '+h.asked.length); h.stop();
}
async function noDialog(){
  await Promise.all([null,{elicitation:{url:{}}}].map(async function(caps){
    var run=newRun(), h=await host([pick(YES)],null,caps), r=await h.call('crew_register',{run:run});
    check(h.asked.length===0&&twoReaders(run)&&r.not_sent&&r.not_sent.answer==='none','a host with no dialog: nothing seated, got '+JSON.stringify(r)); h.stop();
  }));
}
// An outside seat already in seats.json, as an older version left it, and no answer in the log.
async function older(){
  var run=newRun(), f=path.join(run,'seats.json'), sj=JSON.parse(fs.readFileSync(f,'utf8')), before;
  sj.seats[1]={id:'seat-2',model:'qwen/qwen3-32b',company:'Alibaba',served_by:'Groq',provider:'groq',slot:'groq-b'}; fs.writeFileSync(f,JSON.stringify(sj));
  packet(run,'01-sparring','seat-2'); before=sentOf(run);
  var h=await host([pick(NO)]), a=await h.call('crew_answer',{run:run,round:'01-sparring',seat:'seat-2'});
  check(a.ok===false&&a.missing===true&&a.not_sent==='none'&&/nobody has said yes/.test(a.reason)&&sentOf(run)===before&&!fs.existsSync(path.join(run,'rounds','01-sparring','seat-2.answer.md')),'a seat with no yes behind it: nothing sent, got '+JSON.stringify(a));
  await h.call('crew_register',{run:run}); a=await h.call('crew_answer',{run:run,round:'01-sparring',seat:'seat-2'});
  check(h.asked.length===1&&a.ok===false&&a.not_sent==='no'&&sentOf(run)===before,'the same seat after a no: nothing sent, got '+JSON.stringify(a)); h.stop();
}
// The limit docs/known-limits.md names: the wall reads the log, so a yes written there by hand is believed.
async function forged(){
  var run=newRun(), f=path.join(run,'seats.json'), sj=JSON.parse(fs.readFileSync(f,'utf8')), before;
  sj.seats[1]={id:'seat-2',model:'qwen/qwen3-32b',company:'Alibaba',served_by:'Groq',provider:'groq',slot:'groq-b'}; fs.writeFileSync(f,JSON.stringify(sj));
  fs.appendFileSync(path.join(run,'log.jsonl'),JSON.stringify({ts:new Date().toISOString(),event:'crew.consent',answer:'run',providers:['groq'],companies:['Groq']})+'\n');
  packet(run,'01-sparring','seat-2'); before=sentOf(run);
  var h=await host([pick(NO)]), a=await h.call('crew_answer',{run:run,round:'01-sparring',seat:'seat-2'});
  check(a.ok&&h.asked.length===0&&sentOf(run)===before+1,'KL-consent: a yes written into the log by hand is believed; when this changes, the limit goes, got '+JSON.stringify(a)); h.stop();
}
async function cancelled(){
  var run=newRun(), h=await host([null]); h.call('crew_register',{run:run});
  for(var i=0;i<100&&!h.asked.length;i++)await new Promise(function(r){ setTimeout(r,30); });
  h.put({method:'notifications/cancelled',params:{requestId:h.last()}}); h.put(Object.assign({id:(h.asked[0]||{}).id},pick(YES)));
  await h.call('crew_list',{});
  check(h.asked.length===1&&twoReaders(run)&&!/crew\.consent/.test(fs.readFileSync(path.join(run,'log.jsonl'),'utf8')),'a cancelled call: a late yes seats nobody'); h.stop();
}
// The two minutes pass in half a second: a file loaded before the server shortens that one wait and no other.
async function limit(){
  var pre=path.join(tmp,'short.js'); fs.writeFileSync(pre,"var t=setTimeout; global.setTimeout=function(f,ms){ return t(f,ms===120000?500:ms); };\n");
  var d=dataDir(), env={CLAUDE_PLUGIN_DATA:d,NODE_OPTIONS:'--require '+JSON.stringify(pre)}, run=newRun(), h=await host([null,pick(YES)],env), r=await h.call('crew_register',{run:run});
  check(h.asked.length===1&&h.dropped.join()===h.asked[0].id&&twoReaders(run)&&(r.not_sent||{}).answer==='none','KL-question: nobody answers: the question is dropped and the call comes back with nobody seated, got '+JSON.stringify([h.dropped,r.not_sent]));
  h.put(Object.assign({id:(h.asked[0]||{}).id},pick(ALWAYS))); packet(run,'01-sparring','seat-2');
  var a=await h.call('crew_answer',{run:run,round:'01-sparring',seat:'seat-2'}), log=fs.readFileSync(path.join(run,'log.jsonl'),'utf8');
  check(!a.ok&&sentOf(run)===0&&twoReaders(run)&&!/"answer":"(run|no)"/.test(log)&&!fs.readdirSync(d).length,'the limit: a yes that comes later sends nothing and is kept nowhere, got '+JSON.stringify(a));
  await h.call('crew_register',{run:run});
  check(h.asked.length===2&&h.asked[1].id!==h.asked[0].id&&outside(run)==='groq,groq','KL-question: the next round asks again, and its yes seats them, got '+outside(run));
  await new Promise(function(ok){ setTimeout(ok,900); });
  check(h.dropped.length===1,'the limit: an answer in time ends it, and nothing is dropped after'); h.stop();
}
var folders=0;
function dataDir(){ var d=path.join(tmp,'data-'+(++folders)); fs.mkdirSync(d); return d; }
function kept(d){ return path.join(d,'send-without-asking.json'); }
function good(ids){ return '{"never_ask_about":["'+ids.join('","')+'"],"since":"2026-12-22T06:00:00.000Z"}\n'; }
var GOOD=good(['groq']);
function ids(d){ try{ return JSON.parse(fs.readFileSync(kept(d),'utf8')).never_ask_about.join(); }catch(e){ return 'none'; } }
async function always(){
  var d=dataDir(), run=newRun(), h=await host([pick(ALWAYS)],{CLAUDE_PLUGIN_DATA:d}), r=await h.call('crew_register',{run:run});
  // What the host's model is told at the start: without it, a real one promised to ask and called nothing, and the kept choice stood.
  check(/"ask me again before sending to outside models"/.test(h.says)&&/call crew_ask_again/.test(h.says),'the add-on tells the host which words turn the question on again, got '+h.says);
  check(h.asked.length===1&&h.asked[0].params.requestedSchema.properties.choice.enum.join('|')===[YES,ALWAYS,NO].join('|'),'never ask again: the three choices in order, got '+JSON.stringify(h.asked));
  check(outside(run)==='groq,groq'&&!r.never_ask_again&&fs.readdirSync(d).join()==='send-without-asking.json','never ask again: seated, and one file in the data folder, got '+fs.readdirSync(d));
  var text=fs.existsSync(kept(d))?fs.readFileSync(kept(d),'utf8'):'';
  check(/^\{"never_ask_about":\["groq"\],"since":"[0-9TZ:.-]+"\}\n$/.test(text)&&!/test-key|board/.test(text),'never ask again: the company and the date alone, got '+text); h.stop();
  // Four companies: the question names each, and no choice grows past what the screen shows.
  var many=await host([{result:{action:'cancel'}}],Object.assign({CLAUDE_PLUGIN_DATA:dataDir(),CW_CREW_OPENAI_KEY:'test-key-3',CW_CREW_MISTRAL_KEY:'test-key-4'},XAI)); await many.call('crew_register',{run:newRun()});
  var said=many.asked[0]?many.asked[0].params:{message:'',requestedSchema:{properties:{choice:{enum:[]}}}}, offered=said.requestedSchema.properties.choice.enum; many.stop();
  check(['Groq','xAI','OpenAI','Mistral AI'].every(function(n){ return said.message.indexOf(n)>0; })&&offered.length===3&&offered.every(function(c){ return c.length<=SCREEN; })&&/never ask again.* on this computer$/.test(offered[1]),'the choices are whole on the screen, 47 characters at most, the scope inside, got '+JSON.stringify([said.message,offered]));
  // Another project, the same company: no question, and the packet goes.
  var two=path.join(tmp,'two'); fs.mkdirSync(two); var both=Object.assign({CLAUDE_PLUGIN_DATA:d},XAI);
  var run2=newRun(two), h2=await host([pick(NO)],{CLAUDE_PLUGIN_DATA:d},undefined,two); await h2.call('crew_register',{run:run2}); packet(run2,'01-sparring','seat-2');
  var a=await h2.call('crew_answer',{run:run2,round:'01-sparring',seat:'seat-2'});
  check(h2.asked.length===0&&outside(run2)==='groq,groq'&&a.ok&&sentOf(run2)===1,'never ask again: a second project is sent to with no question, asked '+h2.asked.length+', got '+JSON.stringify(a)); h2.stop();
  // A company whose key came later is asked about on its own; closing that question leaves the kept company seated.
  var run3=newRun(two), h3=await host([{result:{action:'cancel'}},pick(ALWAYS),pick(NO)],both,undefined,two), r3=await h3.call('crew_register',{run:run3});
  check(questions(h3)==='Send this draft to xAI?'&&outside(run3)==='groq,groq'&&(r3.not_sent||{}).answer==='none'&&r3.not_sent.companies.join()==='xAI','a company added later is asked about, whatever is kept, got '+questions(h3)+' '+outside(run3)+' '+JSON.stringify(r3.not_sent));
  await h3.call('crew_register',{run:run3}); check(outside(run3)==='groq,groq,xai'&&ids(d)==='groq,xai','its own never ask again joins the one kept before, got '+outside(run3)+' '+ids(d));
  var run4=newRun(two); await h3.call('crew_register',{run:run4}); check(h3.asked.length===2&&outside(run4)==='groq,groq,xai','both kept: the next run is not asked, asked '+h3.asked.length);
  // Asked again.
  packet(run4,'01-sparring','seat-2'); var on=await h3.call('crew_ask_again',{}); check(on.asking===true&&!fs.existsSync(kept(d)),'crew_ask_again removes the choice, got '+JSON.stringify(on));
  var a2=await h3.call('crew_answer',{run:run4,round:'01-sparring',seat:'seat-2'}); check(a2.ok===false&&sentOf(run4)===0,'asked again: a run with no answer of its own sends nothing more, got '+JSON.stringify(a2));
  var run5=newRun(); await h3.call('crew_register',{run:run5}); check(h3.asked.length===3&&twoReaders(run5),'asked again: the next run asks');
  fs.writeFileSync(kept(d),good(['groq','xai'])); await h3.call('crew_register',{run:run5}); check(twoReaders(run5)&&h3.asked.length===3,'a run that holds a no sends nothing, whatever is kept');
  check((await h3.call('crew_ask_again',{})).asking===true&&(await h3.call('crew_ask_again',{})).asking===true,'crew_ask_again with nothing kept is no error'); h3.stop();
}
// An outside seat put in seats.json by hand, so the send itself is tried and not only the seating.
function seatXai(run){ var f=path.join(run,'seats.json'), sj=JSON.parse(fs.readFileSync(f,'utf8')); sj.seats[1]={id:'seat-2',model:'grok-4',company:'xAI',served_by:'xAI',provider:'xai',slot:'xai'}; fs.writeFileSync(f,JSON.stringify(sj)); packet(run,'01-sparring','seat-2'); }
// A no in a run, and kept choices from elsewhere.
async function noWins(){
  // The no named Groq alone. Then both companies are kept from another project, and xAI's key arrives: xAI is asked about.
  var d=dataDir(), run=newRun(), h=await host([pick(NO)],{CLAUDE_PLUGIN_DATA:d}); await h.call('crew_register',{run:run}); h.stop();
  fs.writeFileSync(kept(d),good(['groq','xai'])); seatXai(run);
  var h2=await host([{result:{action:'cancel'}}],Object.assign({CLAUDE_PLUGIN_DATA:d},XAI)), a=await h2.call('crew_answer',{run:run,round:'01-sparring',seat:'seat-2'});
  check(a.ok===false&&a.not_sent==='none'&&sentOf(run)===0,'a no to Groq, xAI kept elsewhere: nothing goes to xAI, got '+JSON.stringify(a));
  await h2.call('crew_register',{run:run}); check(questions(h2)==='Send this draft to xAI?','a no to Groq, xAI kept elsewhere: xAI is asked about, got '+questions(h2)); h2.stop();
  // A no to Groq, then never ask again for xAI in the same run: xAI joins, Groq stays refused.
  var d3=dataDir(), run3=newRun(), h3=await host([pick(NO)],{CLAUDE_PLUGIN_DATA:d3}); await h3.call('crew_register',{run:run3}); h3.stop();
  var h4=await host([pick(ALWAYS)],Object.assign({CLAUDE_PLUGIN_DATA:d3},XAI)); await h4.call('crew_register',{run:run3}); packet(run3,'01-sparring','seat-2');
  var b=await h4.call('crew_answer',{run:run3,round:'01-sparring',seat:'seat-2'});
  check(outside(run3)==='xai'&&ids(d3)==='xai'&&b.ok&&sentOf(run3)===1,'a no to Groq, then never ask again for xAI: xAI alone joins and is sent to, got '+outside(run3)+' '+ids(d3)+' '+JSON.stringify(b)); h4.stop();
  // Groq is kept and xAI alone is on the screen: "Claude only" is said of the run, so Groq is out too and is not asked about.
  var d5=dataDir(), run5=newRun(); fs.writeFileSync(kept(d5),GOOD); var h5=await host([pick(NO)],Object.assign({CLAUDE_PLUGIN_DATA:d5},XAI)), r5=await h5.call('crew_register',{run:run5});
  check(questions(h5)==='Send this draft to xAI?'&&twoReaders(run5)&&(r5.not_sent||{}).answer==='no'&&r5.not_sent.companies.join()==='Groq,xAI','Claude only ends the kept yes for the run, got '+outside(run5)+' '+JSON.stringify(r5.not_sent));
  await h5.call('crew_register',{run:run5}); check(h5.asked.length===1&&twoReaders(run5)&&ids(d5)==='groq','that run is not asked again, and what is kept for other runs stays, asked '+h5.asked.length+' '+ids(d5)); h5.stop();
  // The same with the choice made in this very run: never ask again for Groq, then xAI's key, then Claude only. Groq already sits in the run and gets nothing more.
  var d7=dataDir(), run7=newRun(), h7=await host([pick(ALWAYS)],{CLAUDE_PLUGIN_DATA:d7}); await h7.call('crew_register',{run:run7}); packet(run7,'01-sparring','seat-2');
  var first=await h7.call('crew_answer',{run:run7,round:'01-sparring',seat:'seat-2'}); h7.stop();
  var h8=await host([pick(NO)],Object.assign({CLAUDE_PLUGIN_DATA:d7},XAI)), r8=await h8.call('crew_register',{run:run7}); packet(run7,'02-sparring','seat-2');
  var next=await h8.call('crew_answer',{run:run7,round:'02-sparring',seat:'seat-2'});
  check(first.ok&&questions(h8)==='Send this draft to xAI?'&&(r8.not_sent||{}).companies&&r8.not_sent.companies.join()==='Groq,xAI'&&next.ok===false&&next.not_sent==='no'&&sentOf(run7)===1,'never ask again in this run, then Claude only: nothing more goes to Groq, sent '+sentOf(run7)+', got '+JSON.stringify([r8.not_sent,next]));
  await h8.call('crew_register',{run:run7}); check(h8.asked.length===1&&ids(d7)==='groq','and the run is not asked about Groq again, asked '+h8.asked.length); h8.stop();
  // A run whose log is gone cannot show that it holds no no.
  var run6=newRun(), h6=await host([{result:{action:'cancel'}}],{CLAUDE_PLUGIN_DATA:d5}); fs.unlinkSync(path.join(run6,'log.jsonl')); await h6.call('crew_register',{run:run6});
  check(h6.asked.length===1&&twoReaders(run6),'a run with no log: a kept choice does not count, asked '+h6.asked.length); h6.stop();
}
// Groq is full, and the kept choice behind its packet is taken back while it waits.
async function takenBack(){
  var d=dataDir(), run=newRun(); fs.writeFileSync(kept(d),GOOD);
  var h=await host([pick(NO)],{CLAUDE_PLUGIN_DATA:d}), t=/company number \d+ now/.exec(fs.readFileSync(path.join(run,'draft.md'),'utf8'))[0]; await h.call('crew_register',{run:run}); packet(run,'01-sparring','seat-2');
  busy[t]=1; var call=h.call('crew_answer',{run:run,round:'01-sparring',seat:'seat-2'});
  for(var i=0;i<200&&!sentOf(run);i++)await new Promise(function(ok){ setTimeout(ok,10); });
  await h.call('crew_ask_again',{}); var a=await call;
  check(h.asked.length===0&&a.ok===false&&a.not_sent==='none'&&/was not sent again/.test(a.reason)&&sentOf(run)===1,'the kept choice taken back while the packet waits: no second request, sent '+sentOf(run)+', got '+JSON.stringify(a)); h.stop();
}
// Every shape but the exact one asks. The first leg is the ground: the exact shape does not.
async function broken(){
  var sound=path.join(tmp,'good.json'); fs.writeFileSync(sound,GOOD);
  var shapes=[['the exact shape',function(p){ fs.writeFileSync(p,GOOD); },0],['missing',function(){}],['empty',function(p){ fs.writeFileSync(p,''); }],['cut short',function(p){ fs.writeFileSync(p,GOOD.slice(0,40)); }],['its last byte gone',function(p){ fs.writeFileSync(p,GOOD.slice(0,-1)); }],
    ['unreadable',function(p){ fs.writeFileSync(p,GOOD); fs.chmodSync(p,0); }],['a link to a good file',function(p){ fs.symlinkSync(sound,p); }],['a second name of a good file',function(p){ fs.writeFileSync(p+'.x',GOOD); fs.linkSync(p+'.x',p); }],['a folder',function(p){ fs.mkdirSync(p); }],
    ['another word',function(p){ fs.writeFileSync(p,GOOD.replace('never','always')); }],['another company',function(p){ fs.writeFileSync(p,good(['xai'])); }],['no company',function(p){ fs.writeFileSync(p,good([''])); }],['one company twice',function(p){ fs.writeFileSync(p,good(['groq','groq'])); }],['companies out of order',function(p){ fs.writeFileSync(p,good(['xai','groq'])); }],['every company at once',function(p){ fs.writeFileSync(p,'{"send_to_outside_models":"always","since":"2026-12-22T06:00:00.000Z"}\n'); }],['a date that is none',function(p){ fs.writeFileSync(p,GOOD.replace('-12-22','-13-45')); }],['a field more',function(p){ fs.writeFileSync(p,GOOD.replace('"since"','"to":"Groq","since"')); }],['text after it',function(p){ fs.writeFileSync(p,GOOD+'x'); }],['a yes in plain words',function(p){ fs.writeFileSync(p,'yes\n'); }]];
  if(process.getuid&&process.getuid()===0)shapes=shapes.filter(function(s){ return s[0]!=='unreadable'; });
  await Promise.all(shapes.map(async function(s){
    var d=dataDir(), run=newRun(), want=s[2]===0?0:1; s[1](kept(d));
    var h=await host([{result:{action:'cancel'}}],{CLAUDE_PLUGIN_DATA:d}); await h.call('crew_register',{run:run});
    check(h.asked.length===want&&(want?twoReaders(run):outside(run)==='groq,groq'),'the kept choice, '+s[0]+': asked '+h.asked.length+' time(s), wanted '+want+', seats '+outside(run)); h.stop();
  }));
}
async function notKept(){
  // No data folder named, or one that is no whole path: the choice is not offered, and nothing is written elsewhere.
  await Promise.all([undefined,'','data','${CLAUDE_PLUGIN_DATA}'].map(async function(v){
    var run=newRun(), h=await host([pick(ALWAYS)],v===undefined?{}:{CLAUDE_PLUGIN_DATA:v}); await h.call('crew_register',{run:run});
    check(h.asked.length===1&&h.asked[0].params.requestedSchema.properties.choice.enum.length===2&&twoReaders(run),'data folder '+JSON.stringify(v)+': never ask again is not offered and not taken'); h.stop();
  }));
  var d=dataDir(), run=newRun(); fs.mkdirSync(path.join(kept(d),'full'),{recursive:true});
  var h=await host([pick(ALWAYS)],{CLAUDE_PLUGIN_DATA:d}), r=await h.call('crew_register',{run:run});
  check(outside(run)==='groq,groq'&&/next run asks again/.test(r.never_ask_again||'')&&fs.readdirSync(d).length===1,'a choice that cannot be saved: a yes for this run, said so, nothing left behind, got '+JSON.stringify(r.never_ask_again)+' '+fs.readdirSync(d)); h.stop();
}
fake.listen(0,'127.0.0.1',function(){
  var t=path.join(dir,'providers.json'), table=JSON.parse(fs.readFileSync(t,'utf8')), url='http://127.0.0.1:'+fake.address().port;
  table.providers.forEach(function(p){ p.base_url=url; }); fs.writeFileSync(t,JSON.stringify(table));
  Promise.all([yes(),unlisted(),lastStep(),no('no',pick(NO),true),no('declined',{result:{action:'decline'}},true),no('closed',{result:{action:'cancel'}},false),no('other words',pick('yes'),false),no('an error',{error:{code:-1,message:'x'}},false),noDialog(),older(),forged(),cancelled(),limit(),always(),noWins(),takenBack(),broken(),notKept()]).catch(function(e){ failures.push('stopped: '+e.stack); }).then(function(){
    fake.close(); fs.rmSync(tmp,{recursive:true,force:true});
    failures.forEach(function(f){ console.log('FAIL '+f); });
    console.log('send_question_check: '+(failures.length?failures.length+' failed, '+passes+' passed':'all passed, '+passes+' checks')); process.exit(failures.length?1:0);
  });
});
