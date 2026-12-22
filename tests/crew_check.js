// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// crew_check.js: the crew add-on's MCP server takes keys from the masked prompt over the
// person's owner-only key file and from no other place (never a provider's usual variable in
// the person's shell, never a file in the project or the plugin), resolves models from the live catalog without a pinned
// id, names each seat from the model field the API returns, refuses a packet too long to
// send, records a failed call as missing, honors the per-minute wait, writes the answer to
// the right file, and logs a complete line.
//
// Runs the REAL server.js from plugins/combat-writing-crew as a child process, speaking
// newline-delimited JSON-RPC over its stdin and stdout, against a fake OpenAI-compatible
// server on localhost that records every request. The server reads its provider table from
// the providers.json beside it and nowhere else, so the test stages the add-on: its files
// copied byte for byte into a scratch folder, and beside the copy a table whose addresses are
// the fake's. The server started is that copy. The run folder comes from the listed
// plugin's REAL new-run.js and packet.js. Never a re-implementation.
//
// What it pins:
//   - initialize answers with a supported protocol version, the server's name and tools; tools/list
//     names crew_list, crew_register and crew_answer. The serverInfo version is the manifest's
//     (plugins/combat-writing-crew/.claude-plugin/plugin.json), read by the server at start, so
//     there is one copy (issue 49: server.js had carried 0.2.0 while the manifest said 0.4.5).
//   - Key route: with both the prompt value and the provider's usual variable set, the request
//     carries the prompt's value; with the prompt empty and the usual variable set, the seat is
//     unavailable and the fake server is never called; with neither, the seat is unavailable, the
//     reason names the prompt and the key file and never a value, crew_answer records the seat as
//     missing, and the fake server is never called, even though a .env and a key file holding a
//     key sit in the working directory.
//   - The key file (Part 36.2, stamped 2026-10-20, issue 62): with the prompt
//     empty, a NAME=value line in the key file (CW_CREW_KEY_FILE points the tests at one) seats
//     the provider with key_source "file", the catalog read and the packet carry its value, and
//     the value is in no log line, tool result or stderr; the prompt beats the file, and
//     the usual variable set beside the file changes nothing; a file open to others (0644), a folder open to others (0755), a symlink and a line
//     that is not NAME=value are each refused whole, the seat unavailable with key_shape
//     "file-refused" and the reason naming the mode or the line number and never a line's
//     content, and the provider never called; readKeyFile reads comments, blank lines, quotes and
//     an `export` prefix; the default path is <home>/.combat-writing/keys.
//   - The two broken shapes (2026-10-19): the prompt's variable empty, which is what the host hands
//     for an option never set or dropped from its credentials store, and the prompt's variable
//     holding the literal ${user_config.groq_api_key}, an option the host handed unfilled. Both
//     are no key: the seat is unavailable, the provider is never called (the literal was sent as a
//     key before this check and drew a 401), the reason names the cause, and with the literal in
//     the prompt the usual variable still seats nothing.
//   - The third state of a short crew (ruled 2026-10-13: running, no key; 2026-10-19: the two
//     causes and the one next step): every no-key entry of crew_list carries the exact next
//     command (/plugin configure combat-writing-crew), the key field (groq_api_key) and its title
//     from the manifest (Groq API key), and its reason names both causes a person can hit (never
//     entered, or dropped by an update), one Next, the field typed in and saved, and that a save
//     with nothing typed says No configuration changes; crew_register on a keyless run adds no
//     seat and logs the same under unavailable; the listed plugin's render-record.js --short and
//     render-board.js then print a Seats line naming the state, the causes, the command and the
//     fields, under the crew line.
//   - crew_list resolves groq-a to the largest live gpt-oss id and groq-b to the newest live
//     qwen id, skips the excluded and small-context records, and names makers; a provider with
//     no key is listed as unavailable; no stub entry is listed; Ollama is off
//     until a model is named.
//   - crew_register appends the available seats to seats.json with provider, served_by, company
//     and a source that names the API response, logs crew.registered, and is idempotent.
//   - crew_answer reads the packet file, sends it with the system line and the resolved id, writes
//     rounds/<round>/<seat>.answer.md with the reply (trailing whitespace stripped from every
//     line), updates the seat's model to the id the API RETURNED (which the fake server makes
//     differ from the request), and logs crew.answered with the timestamp, the id requested and
//     the id returned as two separate fields, the usage, the key route and the file. The read
//     of a final packet writes <seat>.sn.answer.md with the S/N contract in the system line.
//   - A retry with `note` appends the failed check's reasons after the packet in the user
//     message, logs the note, and requests the id the API returned last time; a blank note is
//     no note.
//   - A packet over the provider's budget is refused with "Too long to send" before any request,
//     logged as crew.refused, and the seat is missing.
//   - The per-minute window is honored (the server's clock is held between this test's calls by a stand-in of
//     the test's own, so the scripts run between two calls age no window on a slow machine): the fake Groq keeps the real 8,000-token wall with a
//     1.5-second window, and the third call inside it (which would cross the wall) waits for the
//     window to age out before it is sent; the wait is in the result and the log. The second call
//     carries a packet of the test's own, asking what the round's packet asks, and the window is
//     read from the log (each call's spend and send time), so the plugin's packets growing moves
//     no check; the wait is the oldest call's time left in the window plus 250 ms. The window is
//     the model's, not the provider's (issue 93): a call on the other Groq model inside seat-2's
//     full window goes at once, waited_ms 0 in the result and the log; lib.windowKey names the
//     window by provider id and slot. A 429 with
//     Retry-After: 1 is waited out and retried once (waited_ms >= 1000). The wait is the header's,
//     not the window's (issue 229, item 5): a 429 with Retry-After: 3 is resent at least 3 s and
//     under 4.5 s after the refusal, longer than the test table's 1.5-second window can make a
//     call wait, and the Retry-After: 1 resend follows in under 3 s. A 500 and an empty
//     reply are recorded as crew.failed and the seat is missing, with no answer file.
//   - A refusal on the per-minute output limit (issue 56, measured 2026-10-24 on Groq's free tier) is
//     not a window to wait out: a 429 reading "on output tokens per minute (OTPM): Limit 1000,
//     Requested 1513" with Retry-After: 60 is answered by one resend at once (no Retry-After wait, no
//     minute) with max_tokens lowered to the limit under the margin, floor(1000*0.95) = 950 (issue 78:
//     never the ratio's 1758, because the provider's Requested count is not max_tokens scaled); the
//     answer lands, and the log line and the result carry max_tokens_lowered with the four numbers.
//     The seat is kept whenever the limit itself covers what the packet's word cap needs: Limit 1000
//     with a 600-word packet (1,000 tokens needed, the resend at 950) ends with an answer. With
//     Limit 300 the limit itself is under that need: one request, no resend, no wait, the seat
//     missing with a reason naming the provider's per-minute limit, the cap and what the reply needs,
//     and crew.failed carrying output_cap and the read.
//     parseCapRefusal reads Groq's two shapes (OTPM, and TPM with its Used count) and nothing else.
//   - A reply the provider stopped (finish_reason length) is logged and marked: crew.answered carries
//     finish_reason and stopped {at, completion_tokens, lowered_from, limit}, the result says so, and
//     the record and the board mark the read "stopped at N tokens", the record with the line above the
//     answer. A reply that ended on its own carries stopped null. An empty reply the provider stopped
//     is missing, the reason saying where it was stopped.
//   - A missing seat's reason shows: the record's answers section and the board (the seat's card when
//     its latest turn is the missing one, and the scoreboard panel's round history) carry the reason of
//     the round's last crew.failed line for that seat and read.
//   - The id scrub (issue 58, measured 2026-10-24): the fake's 500, its always-429 route and a failing
//     catalog read carry Groq's organization clause with a stand-in id (org_01JTESTORG…) and a
//     key-shaped string (gsk_LEAKEDKEY…); the crew_answer reason, the crew.failed line, the crew_list
//     reason, the crew.registered line and the server's stderr carry org_[redacted] and [key redacted]
//     and never the id or the string. scrubIds itself: the six underscore kinds, the hyphenated kinds
//     with a digit in the tail, English compounds (user-friendly, org-wide) untouched, the four key
//     prefixes, idempotent, and the cap refusal's numbers still parsed after the scrub.
//   - crew_register writes on each outside seat the wall it spends from (issue 95): budget with
//     per_minute, reply_floor and reply_ceiling, the provider's numbers; the fresh reader carries none.
//   - The window arithmetic (crew-lib makeWindow) waits when the next call would cross the wall or
//     the request limit, and not otherwise.
//   - The listed plugin's checker, flip check and record then read the outside seat's answer as
//     any seat's (the next packet carries it under its reference line, Passage [2A], and a
//     MOVED BY line on [2A] that holds its words backs a changed rating), and the record's crew line names two companies and both name sources.
//   - The crew (Part 87, 2026-11-02) is never padded: new-run.js seats two fresh readers, the add-on drops the second when it seats one, and with
//     the Groq key alone crew_register makes the crew three (seat-1 fresh, seat-2 and seat-3
//     from Groq); with a second provider's key present it is four. A dry run prints the seats.
//   - The cap for outside seats (ruled 2026-10-09): the system line states the packet's cap as
//     a number and the contract (a rating line, or no rating in a battle round without
//     --rerate); the add-on's no-rating line equals the listed plugin's. On a retry whose
//     reply is over the cap again, the reply is cut at the cap as it stands, no line moved up
//     (the RATING line, here placed last, is cut off), the log and the result say truncated with
//     the counts, the listed plugin's checker fails the cut file on its first line, and the record and the board
//     mark the failed read "truncated at N words" (600 there, the cap that packet was sent). A critique read through the add-on carries no
//     RATING line and passes the critique contract.
//   - A line on stdin that parses to no object (null, a number, a string, a list) is answered
//     -32600 with id null, and the server answers the next request (the Fable read of 34597fd,
//     finding 11).
//
// Run from the repo root:   node tests/crew_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process'), http=require('http');
var root=path.join(__dirname,'..');
var crewDir=path.join(root,'plugins','combat-writing-crew');
var scripts=path.join(root,'plugins','combat-writing','scripts');
var lib=require(path.join(crewDir,'crew-lib.js'));
var CREDIT='Combat Writing — Learning Producers Inc., Israel Hernandez, founder';
var failures=[], passes=0;
function check(cond,msg){ if(process.env.CW_TRACE)process.stderr.write((cond?'ok   ':'FAIL ')+msg.slice(0,90)+'\n'); if(cond)passes++; else failures.push(msg); }
var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-crew-'));
var staged=fs.mkdtempSync(path.join(os.tmpdir(),'cw-crew-addon-'));

// ---- the fake provider ---------------------------------------------------------------------
var requests=[]; var rateLimited=false, retryThree=false;
// Groq's refusal on its per-minute output limit, the shape measured 2026-10-24, with the organization clause the
// real message carries and a stand-in id (issue 58: the scrub must leave the numbers readable). The
// stand-ins below are shaped so that the scrub catches them and a credential sweep over this file does
// not (no 16-character run after a key prefix, no 8-character run after user_ or org-).
var ORG='org_01JTESTORG0000000000000000', KEYISH='gsk_LEAKED_KEY_VALUE_0000';
function capMessage(model,limit){ return 'Request too large for model `'+model+'` in organization `'+ORG+'` service tier `on_demand` on output tokens per minute (OTPM): Limit '+limit+', Requested 1513. The request\'s expected output tokens exceed the enforced limit; reduce max_tokens (or the request\'s expected output) and try again. Need more tokens? Upgrade to Dev Tier today at https://console.groq.com/settings/billing'; }
var fake=http.createServer(function(req,res){
  var chunks=[]; req.on('data',function(c){chunks.push(c);}); req.on('end',function(){
    var body=chunks.length?JSON.parse(Buffer.concat(chunks).toString('utf8')):null;
    requests.push({method:req.method,url:req.url,auth:req.headers['authorization']||null,body:body,t:Date.now()});
    function json(status,obj,headers){res.writeHead(status,Object.assign({'Content-Type':'application/json'},headers||{}));res.end(JSON.stringify(obj));}
    if(req.method==='GET'&&req.url==='/v1/models'){
      if(!req.headers['authorization'])return json(401,{error:{message:'no key'}});
      // A catalog read that fails with the organization clause (issue 58).
      if(req.headers['authorization']==='Bearer gsk_CATALOGFAIL')return json(500,{error:{message:'catalog down for organization `'+ORG+'`'}});
      return json(200,{data:[
        {id:'openai/gpt-oss-20b',owned_by:'OpenAI',created:200,context_window:131072,max_completion_tokens:32768,active:true},
        {id:'openai/gpt-oss-120b',owned_by:'OpenAI',created:100,context_window:131072,max_completion_tokens:32768,active:true},
        {id:'qwen/qwen3-32b',owned_by:'Alibaba Cloud',created:50,context_window:131072,max_completion_tokens:40960,active:true},
        {id:'qwen/qwen3.6-27b',owned_by:'Alibaba Cloud',created:300,context_window:131072,max_completion_tokens:40960,active:true},
        {id:'whisper-large-v3',owned_by:'OpenAI',created:400,context_window:0,max_completion_tokens:0,active:true},
        {id:'meta-llama/llama-guard-4-12b',owned_by:'Meta',created:400,context_window:131072,max_completion_tokens:1024,active:true},
        {id:'openai/gpt-oss-safeguard-20b',owned_by:'OpenAI',created:500,context_window:131072,max_completion_tokens:32768,active:true},
        {id:'qwen/qwen-tiny',owned_by:'Alibaba Cloud',created:900,context_window:8192,max_completion_tokens:4096,active:true},
        {id:'grok-test-1',owned_by:'xAI',created:700,context_window:131072,max_completion_tokens:16384,active:true}
      ]});
    }
    if(req.method==='POST'&&req.url==='/v1/chat/completions'){
      if(!req.headers['authorization'])return json(401,{error:{message:'no key'}});
      var user=body.messages[1].content;
      // The 500 and the always-429 carry the organization clause and a key-shaped string (issue 58).
      if(/FAILME/.test(user))return json(500,{error:{message:'boom in organization `'+ORG+'` with key '+KEYISH}});
      if(/TWICE429/.test(user))return json(429,{error:{message:'Rate limit reached for model `'+body.model+'` in organization `'+ORG+'` service tier `on_demand` on requests per minute (RPM): Limit 30, Used 30, Requested 1. Please try again in 2s.'}},{'Retry-After':'1'});
      // An empty reply the provider stopped at max_tokens (a model that spent the room before any text).
      if(/EMPTYSTOP/.test(user))return json(200,{model:body.model,choices:[{message:{role:'assistant',content:''},finish_reason:'length'}],usage:{prompt_tokens:300,completion_tokens:body.max_tokens,total_tokens:300+body.max_tokens}});
      if(/EMPTYME/.test(user))return json(200,{model:body.model,choices:[{message:{role:'assistant',content:''}}]});
      if(/RATELIMIT/.test(user)&&!rateLimited){rateLimited=true;return json(429,{error:{message:'rate limit'}},{'Retry-After':'1'});}
      if(/RETRYTHREE/.test(user)&&!retryThree){retryThree=true;return json(429,{error:{message:'rate limit'}},{'Retry-After':'3'});}
      // The per-minute output limit: refused above 2,000 max_tokens, answered below; Retry-After rides as Groq sends it.
      // STOPME: the reply comes back stopped at max_tokens (finish_reason length), as a provider stops one.
      if(/CAPME/.test(user)&&body.max_tokens>2000)return json(429,{error:{message:capMessage(body.model,1000),type:'tokens',code:'rate_limit_exceeded'}},{'Retry-After':'60'});
      if(/CAPLOW/.test(user))return json(429,{error:{message:capMessage(body.model,300),type:'tokens',code:'rate_limit_exceeded'}},{'Retry-After':'60'});
      var sys=body.messages[0].content;
      // The reply pads its lines with trailing spaces, as a real model did; the server must strip them.
      var retried=/Note from the host on this retry/.test(user);
      // The two sections (issue 80): the fake writes the labels when the system line asks for them, as a seat that reads it would.
      var two=/Two sections, each opened by a line holding only its label/.test(sys);
      // On a retry marked TRUNCATEME the reply is 600-odd words with the rating line LAST, as a real seat did twice.
      var content=/second pass/.test(sys)?'I agree with Test Model 1.0 (Anthropic): "The ask lands." Where I differ: the close.\n':/S\/N RATIO/.test(sys)?'S/N RATIO: 70%  \nSignal: the ask. Noise: the posture.   \n':/RED FLAGS/.test(sys)?'NO RED FLAGS \nNothing an informed reader would distrust.\n'
        :/THINKLEAD/.test(user)?'\n<think>Check the date.</think>\n\n"Friday" needs a time.\n'
        :/THINKINDENT/.test(user)?' \t\n<think>Example only.</think>\n\n    RATING: 10/10\n    Example only.\n'
        :/asks for no rating/.test(sys)?(two?'Answer\n\nThe ask lands and the close still apologizes.\n\nTo the crew\n\nseat-1 wrote "The ask lands in the first line." and I agree.\n':'The ask lands and the close still apologizes. seat-1 wrote "The ask lands in the first line." and I agree.\n')
        :/JOINLONG/.test(user)?'RATING: 1<think>Example only.</think>\n0/10\nThe ask lands. '+new Array(620).join('word ')+'\n'
        :/JOINME/.test(user)?'RATING: 1<think>Example only.</think>\n0/10\nThe ask lands.\n'
        :/THINKME/.test(user)?'<think>Weighing the ask.\n</think>  \n\nRATING: 8/10\nThe ask lands.\n'
        :/INDENTME/.test(user)?'\n    RATING: 10/10\n    Example only.\n'
        :/TRUNCATEME/.test(user)?'Opening line. The ask lands. '+new Array(350).join('alpha ')+'\n\nSecond paragraph. '+new Array(350).join('beta ')+'\n\nRATING: 8/10  \n'
        :(retried?'RATING: 6/10  \n'+(two?'Answer\n\n':'')+'Second try, shorter.'+(two?'\n\nTo the crew\n\n':' ')+'seat-1 wrote "The ask lands in the first line." and I agree.\n':'RATING: 8/10  \n'+(two?'Answer\n\n':'')+'The ask lands.'+(two?'\n\nTo the crew\n\n':' ')+'seat-1 wrote "The ask lands in the first line." and I agree.  \n');
      // The returned id differs from the requested one by a date suffix, as a real provider's did; the suffix is not stacked on a re-request of the returned id.
      return json(200,{id:'chatcmpl-1',model:body.model.replace(/-0725$/,'')+'-0725',choices:[{message:{role:'assistant',content:content},finish_reason:/STOPME/.test(user)?'length':'stop'}],usage:/STOPME/.test(user)?{prompt_tokens:321,completion_tokens:body.max_tokens,total_tokens:321+body.max_tokens}:{prompt_tokens:321,completion_tokens:40,total_tokens:361}});
    }
    json(404,{error:{message:'no route '+req.url}});
  });
});

// ---- an MCP client over stdio -----------------------------------------------------------
// Timeouts (issue 229): a server lives for the whole test, so its ceiling is the test's, two
// minutes; each call to it has RPC_MS, and a call left unanswered is a failure the test reports and
// goes on from, never a hang. A script started by node() is stopped after CHILD_MS.
var SERVER_MS=120000, RPC_MS=15000, CHILD_MS=20000;
function startServer(env){
  var child=cp.spawn(process.execPath,[path.join(staged,'server.js')],{cwd:proj,env:env,stdio:['pipe','pipe','pipe'],timeout:SERVER_MS});
  var pending={}, nextId=1, buf='';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data',function(d){buf+=d;var lines=buf.split('\n');buf=lines.pop();lines.forEach(function(l){if(!l.trim())return;var m;try{m=JSON.parse(l);}catch(e){failures.push('server wrote a non-JSON line: '+l.slice(0,80));return;}if(m.method==='elicitation/create'){child.stdin.write(JSON.stringify({jsonrpc:'2.0',id:m.id,result:{action:'accept',content:{choice:'Yes, this time'}}})+'\n');return;}if(m.id!==undefined&&pending[m.id]){pending[m.id](m);delete pending[m.id];}});});
  var stderr=''; child.stderr.setEncoding('utf8'); child.stderr.on('data',function(d){stderr+=d;});
  function rpc(method,params){ return new Promise(function(resolve){var id=nextId++;var timer=setTimeout(function(){if(!pending[id])return;delete pending[id];failures.push('no answer from the server to '+method+(params&&params.name?' '+params.name:'')+' within '+(RPC_MS/1000)+' s');resolve({error:{message:'no answer'}});},RPC_MS);pending[id]=function(m){clearTimeout(timer);resolve(m);};child.stdin.write(JSON.stringify({jsonrpc:'2.0',id:id,method:method,params:params||{}})+'\n');}); }
  function notify(method){ child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:method})+'\n'); }
  function call(name,args){ return rpc('tools/call',{name:name,arguments:args||{}}).then(function(m){var text=m.result&&m.result.content&&m.result.content[0]&&m.result.content[0].text;var obj=null;try{obj=JSON.parse(text);}catch(e){}return {raw:m,isError:m.result&&m.result.isError,data:obj};}); }
  return {child:child,rpc:rpc,notify:notify,call:call,stderr:function(){return stderr;},stop:function(){child.stdin.end();}};
}
function node(script,args,cwd){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:cwd||proj,encoding:'utf8',timeout:CHILD_MS}); }
function logOf(run){ return fs.readFileSync(path.join(run,'log.jsonl'),'utf8').trim().split('\n').filter(Boolean).map(function(l){return JSON.parse(l);}); }

fake.listen(0,'127.0.0.1',function(){
  var port=fake.address().port;
  var base='http://127.0.0.1:'+port+'/v1';
  // The test provider table: Groq's shape at the fake address, plus xAI and a keyless Ollama entry.
  var real=JSON.parse(fs.readFileSync(path.join(crewDir,'providers.json'),'utf8'));
  var groq=real.providers.filter(function(p){return p.id==='groq';})[0];
  var ollama=real.providers.filter(function(p){return p.id==='ollama';})[0];
  var xai=real.providers.filter(function(p){return p.id==='xai';})[0];
  // The fake Groq keeps the real budget but a 1.5-second window, so the per-minute wait is exercised in seconds.
  // win holds what the window legs measure: seat-2's packet set aside, each call's spend, the wall.
  var win={};
  var table={makers:real.makers,providers:[Object.assign({},groq,{base_url:base,budget:Object.assign({},groq.budget,{window_ms:1500})}),Object.assign({},xai,{base_url:base}),Object.assign({},ollama,{base_url:base})]};
  // The staged add-on: the shipped files byte for byte, the test table beside them as providers.json.
  fs.mkdirSync(path.join(staged,'.claude-plugin'),{recursive:true});
  ['server.js','crew-lib.js'].forEach(function(f){ fs.copyFileSync(path.join(crewDir,f),path.join(staged,f)); });
  fs.copyFileSync(path.join(crewDir,'.claude-plugin','plugin.json'),path.join(staged,'.claude-plugin','plugin.json'));
  fs.writeFileSync(path.join(staged,'providers.json'),JSON.stringify(table));
  // Key-looking files in the working directory, which the server must never read.
  fs.writeFileSync(path.join(proj,'.env'),'GROQ_API_KEY=gsk_FROM_A_FILE_NEVER_READ\n');
  fs.writeFileSync(path.join(proj,'groq.key'),'gsk_FROM_A_FILE_NEVER_READ\n');
  var baseEnv={PATH:process.env.PATH,HOME:proj};

  // A run from the listed plugin's own scripts.
  fs.writeFileSync(path.join(proj,'draft.md'),'Dear board, buy the company. The ask lands in the first line.\n');
  var run=node('new-run.js',['--draft','draft.md','--name','crew','--model','Test Model']).stdout.trim();
  check(!!run&&fs.existsSync(run),'new-run failed');
  // Two fresh readers by default (Part 87, 2026-11-02); the second chair is the add-on's once it seats one.
  check(JSON.parse(fs.readFileSync(path.join(run,'seats.json'),'utf8')).seats.length===2,'new-run: the default crew should be two fresh readers');
  check(lib.NO_RATING_LINE===require(path.join(scripts,'lib.js')).NO_RATING_LINE,'the add-on\'s no-rating line must equal the listed plugin\'s');
  // One overrun rule for every seat (ruled 2026-10-15): the cut and the retry target are mirrored word for word.
  var listed=require(path.join(scripts,'lib.js'));
  check(lib.truncateAnswer.toString()===listed.truncateAnswer.toString()&&lib.retryTarget.toString()===listed.retryTarget.toString()&&lib.RETRY_TARGET_RATIO===listed.RETRY_TARGET_RATIO&&lib.SENTENCE_CUT_WINDOW===listed.SENTENCE_CUT_WINDOW,'the add-on\'s truncateAnswer and retryTarget must equal the listed plugin\'s');
  check(lib.retryTarget(500)===400&&lib.retryTarget(600)===480&&lib.retryTarget(250)===200,'retryTarget: 80% of the cap, floored');

  // F2 (the Fable read of 10d4ea3): the add-on read the answer file back to hash it. A preload on this server swaps every
  // read of the 04-battle answer for other bytes, as a writer between the write and a read would; the truncation case's
  // check that crew.answered carries the sha256 of the file on disk then holds only when the hash is of the bytes written.
  var swapStub=path.join(proj,'swap-reads.js');
  fs.writeFileSync(swapStub,"var fs=require('fs'),real=fs.readFileSync;fs.readFileSync=function(p,o){if(String(p)===process.env.CW_SWAP_PATH){var t='RATING: 2/10\\nNot the bytes written.\\n';return (o==='utf8'||(o&&o.encoding))?t:Buffer.from(t,'utf8');}return real.apply(fs,arguments);};\n");
  // The server's clock, held by the test over the window legs (the outside audit of 963088c: on a slow machine
  // the scripts this test runs between two calls took longer than the 1.5-second window, the earlier calls aged
  // out and three checks failed on timing alone). A second stand-in, in the test's folder, sets the server's
  // Date back by the number in a file of the test's own; while `clock.hold` is set, the time this test spends
  // between two calls is added to it before the next call, so the window ages only while a call is in flight.
  var clockStub=path.join(proj,'held-clock.js'), clockFile=path.join(proj,'held-clock.txt'), clock={skew:0,last:0,hold:false};
  fs.writeFileSync(clockFile,'0');
  fs.writeFileSync(clockStub,"var fs=require('fs'),Real=Date,file=process.env.CW_CLOCK_FILE;function skew(){try{return Number(fs.readFileSync(file,'utf8'))||0;}catch(e){return 0;}}function Held(){if(!(this instanceof Held))return Real();var a=Array.prototype.slice.call(arguments);return a.length?new (Function.prototype.bind.apply(Real,[null].concat(a)))():new Real(Real.now()-skew());}Held.now=function(){return Real.now()-skew();};Held.parse=Real.parse;Held.UTC=Real.UTC;Held.prototype=Real.prototype;global.Date=Held;\n");
  var s1=startServer(Object.assign({},baseEnv,{CW_CREW_GROQ_KEY:'gsk_FROM_THE_PROMPT',GROQ_API_KEY:'gsk_FROM_THE_ENVIRONMENT',NODE_OPTIONS:'-r '+swapStub+' -r '+clockStub,CW_SWAP_PATH:path.join(run,'rounds','04-battle','seat-2.answer.md'),CW_CLOCK_FILE:clockFile}));
  var call1=s1.call;
  s1.call=function(){
    if(clock.hold&&clock.last){ clock.skew+=Date.now()-clock.last; fs.writeFileSync(clockFile,String(clock.skew)); }
    return call1.apply(s1,arguments).then(function(r){ clock.last=Date.now(); return r; });
  };
  s1.rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{elicitation:{}},clientInfo:{name:'crew_check',version:'1'}}).then(function(m){
    check(m.result&&m.result.protocolVersion==='2025-06-18'&&m.result.serverInfo&&m.result.serverInfo.name==='combat-writing-crew'&&m.result.capabilities&&m.result.capabilities.tools,'initialize: wrong result '+JSON.stringify(m.result||m.error));
    check(m.result&&/^Outside seats for Combat Writing/.test(m.result.instructions||'')&&(m.result.instructions||'').indexOf(CREDIT)<0,'initialize: instructions should open with the tool guide and carry no credit line');
    var manifestVersion=JSON.parse(fs.readFileSync(path.join(crewDir,'.claude-plugin','plugin.json'),'utf8')).version;
    check(/^\d+\.\d+\.\d+$/.test(manifestVersion)&&m.result&&m.result.serverInfo&&m.result.serverInfo.version===manifestVersion,'initialize: serverInfo.version should equal the manifest\'s '+manifestVersion+', got '+JSON.stringify(m.result&&m.result.serverInfo));
    check(lib.manifestVersion()===manifestVersion,'crew-lib manifestVersion: should read the manifest\'s version, got '+JSON.stringify(lib.manifestVersion()));
    s1.notify('notifications/initialized');
    return s1.rpc('tools/list');
  }).then(function(m){
    var names=(m.result&&m.result.tools||[]).map(function(t){return t.name;}).sort();
    check(names.join(',')==='crew_answer,crew_ask_again,crew_list,crew_register','tools/list: '+names.join(','));
    check((m.result.tools||[]).every(function(t){return t.description&&t.inputSchema&&t.inputSchema.type==='object';}),'tools/list: a tool lacks a description or schema');
    return s1.call('crew_list');
  }).then(function(r){
    check(!r.isError&&r.data&&!('credit' in r.data),'crew_list: error or a credit field '+JSON.stringify(r.raw.result).slice(0,200));
    var seats=r.data.seats||[];
    var a=seats.filter(function(s){return s.slot==='groq-a';})[0]||{};
    var b=seats.filter(function(s){return s.slot==='groq-b';})[0]||{};
    check(a.available===true&&a.model==='openai/gpt-oss-120b'&&a.maker==='OpenAI'&&a.served_by==='Groq'&&a.key_source==='prompt','crew_list: groq-a wrong '+JSON.stringify(a));
    check(b.available===true&&b.model==='qwen/qwen3.6-27b'&&b.maker==='Alibaba'&&b.served_by==='Groq','crew_list: groq-b should be the newest live qwen id, got '+JSON.stringify(b));
    check(a.catalog_size===5,'crew_list: expected 5 eligible catalog records after excluding whisper, guard, safeguard and the small-context id, got '+a.catalog_size);
    var x=seats.filter(function(s){return s.slot==='xai';})[0]||{};
    check(x.available===false&&/no key/.test(x.reason)&&/XAI_API_KEY/.test(x.reason)&&!/gsk_/.test(JSON.stringify(seats)),'crew_list: xai with no key should be unavailable with names only, got '+JSON.stringify(x));
    var o=seats.filter(function(s){return s.slot==='ollama';})[0]||{};
    check(o.available===false&&/ollama_model/.test(o.reason),'crew_list: ollama should be off until named, got '+JSON.stringify(o));
    check(!seats.some(function(s){return s.slot==='anthropic'||/not built/.test(s.reason||'');}),'crew_list: no stub entry should be listed, got '+seats.map(function(s){return s.slot;}).join());
    var catalogReq=requests.filter(function(q){return q.url==='/v1/models';})[0];
    check(!!catalogReq&&catalogReq.auth==='Bearer gsk_FROM_THE_PROMPT','key route: the catalog read should carry the prompt\'s key, the usual variable beside it unread, got '+(catalogReq&&catalogReq.auth));
    return s1.call('crew_register',{run:run});
  }).then(function(r){
    check(!r.isError&&r.data.added&&r.data.added.length===2,'crew_register: expected 2 seats added, got '+JSON.stringify(r.data&&r.data.added));
    // The second chair (Part 87): the fresh seat-2 no round read is dropped and the outside seats number from 2.
    check(r.data.replaced&&r.data.replaced.id==='seat-2'&&!r.data.replaced.provider&&r.data.replaced.company==='Anthropic','crew_register: the fresh seat-2 should be replaced, got '+JSON.stringify(r.data.replaced));
    var seats=JSON.parse(fs.readFileSync(path.join(run,'seats.json'),'utf8')).seats;
    check(seats.length===3&&seats[0].id==='seat-1'&&!seats[0].provider&&seats[1].id==='seat-2'&&seats[1].provider==='groq'&&seats[1].served_by==='Groq'&&seats[1].company==='Alibaba'&&seats[1].model==='qwen/qwen3.6-27b'&&/API returns/.test(seats[1].source),'crew_register: with the Groq key alone the crew should be three, seat-1 the fresh reader; got '+JSON.stringify(seats.map(function(x){return x.id+' '+x.model;})));
    console.log('crew with the Groq key alone: '+seats.map(function(x){return x.id+' = '+x.model+' ('+x.company+(x.served_by?', served by '+x.served_by:'')+')';}).join('; '));
    check(seats[2].company==='OpenAI'&&seats[2].model==='openai/gpt-oss-120b','crew_register: seat-3 wrong '+JSON.stringify(seats[2]));
    // The wall each outside seat spends from (issue 95), the provider's budget as providers.json states it.
    check(seats[1].budget&&seats[1].budget.per_minute===8000&&seats[1].budget.reply_floor===1200&&seats[1].budget.reply_ceiling===2800&&seats[2].budget&&seats[2].budget.per_minute===8000&&!seats[0].budget,'crew_register: each outside seat should carry its wall, the fresh reader none, got '+JSON.stringify(seats.map(function(x){return x.budget;})));
    check(logOf(run).some(function(e){return e.event==='crew.registered'&&!('credit' in e)&&e.added.length===2&&e.unavailable.length>=2&&e.replaced&&e.replaced.id==='seat-2';}),'crew_register: log line missing or without the replaced seat');
    return s1.call('crew_register',{run:run});
  }).then(function(r){
    check(!r.isError&&r.data.added.length===0&&JSON.parse(fs.readFileSync(path.join(run,'seats.json'),'utf8')).seats.length===3,'crew_register: not idempotent');
    // Packets for every seat, from the listed plugin; seat-1 (the fresh reader) answers by hand.
    ['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--rate','--run',run,'--round','01-sparring','--seat',s]); });
    fs.writeFileSync(path.join(run,'rounds','01-sparring','seat-1.answer.md'),'RATING: 6/10\nThe ask lands in the first line. The close is weak.\n');
    var p2=fs.readFileSync(path.join(run,'rounds','01-sparring','seat-2.packet.md'),'utf8');
    check(/Packet for qwen\/qwen3\.6-27b \(Alibaba, served by Groq\), seat-2/.test(p2),'packet: the outside seat is not labeled by model, maker and provider');
    clock.hold=true;
    return s1.call('crew_answer',{run:run,round:'01-sparring',seat:'seat-2'});
  }).then(function(r){
    check(!r.isError&&r.data.ok===true,'crew_answer: '+JSON.stringify(r.data));
    var ans=path.join(run,'rounds','01-sparring','seat-2.answer.md');
    var ansText=fs.existsSync(ans)?fs.readFileSync(ans,'utf8'):'';
    check(r.data.file===ans&&/^RATING: 8\/10\n/.test(ansText),'crew_answer: answer file wrong or missing');
    check(!/[ \t]\n/.test(ansText)&&/\n$/.test(ansText)&&!/\n\n$/.test(ansText),'crew_answer: trailing whitespace must be stripped from every line, got '+JSON.stringify(ansText.slice(0,60)));
    check(r.data.model_requested==='qwen/qwen3.6-27b','crew_answer: the result should carry the id requested, got '+r.data.model_requested);
    check(r.data.model_returned==='qwen/qwen3.6-27b-0725'&&r.data.model_source==='API response model field'&&r.data.served_by==='Groq'&&r.data.company==='Alibaba','crew_answer: model id must come from the response '+JSON.stringify(r.data));
    check(!('text' in r.data)&&!/The ask lands\. seat-1/.test(JSON.stringify(r.data)),'crew_answer: must return the path, never the answer text');
    var seats=JSON.parse(fs.readFileSync(path.join(run,'seats.json'),'utf8')).seats;
    check(seats[1].model==='qwen/qwen3.6-27b-0725','crew_answer: seats.json should carry the returned id, got '+seats[1].model);
    var req=requests.filter(function(q){return q.url==='/v1/chat/completions';})[0];
    check(!!req&&req.auth==='Bearer gsk_FROM_THE_PROMPT'&&req.body.model==='qwen/qwen3.6-27b'&&req.body.messages.length===2&&req.body.messages[0].role==='system'&&/RATING: X\/10/.test(req.body.messages[0].content)&&req.body.messages[1].content.search(/=== DRAFT BEGIN [0-9a-f]{12} ===/)>=0&&req.body.max_tokens>=1200&&req.body.max_tokens<=2800&&req.body.reasoning_effort==='none','crew_answer: request wrong (seat-2 is the Qwen seat, extras none) '+JSON.stringify(req&&{auth:req.auth,model:req.body.model,max:req.body.max_tokens,extras:req.body.reasoning_effort}));
    check(!!req&&/Under 500 words in all, the first line included/.test(req.body.messages[0].content)&&/An answer over the cap is sent back once with a lower target; a second overrun is cut at the last sentence before 500 words\./.test(req.body.messages[0].content)&&/The packet carries the draft's counts measured by code \(words, paragraphs, lines, sentences, dashes, where each link sits\): those are facts, and a count of yours that differs from them is wrong\./.test(req.body.messages[0].content),'system line: the cap must be stated as a number, got '+(req&&req.body.messages[0].content.slice(0,400)));
    console.log('system line (sparring, rating): '+(req?req.body.messages[0].content:''));
    check(req.body.messages[1].content===fs.readFileSync(path.join(run,'rounds','01-sparring','seat-2.packet.md'),'utf8'),'crew_answer: the user message must be the packet file, verbatim');
    var e=logOf(run).filter(function(x){return x.event==='crew.answered';})[0]||{};
    check(e.ts&&e.round==='01-sparring'&&e.seat==='seat-2'&&e.provider==='groq'&&e.served_by==='Groq'&&e.company==='Alibaba'&&e.model_requested==='qwen/qwen3.6-27b'&&e.model_returned==='qwen/qwen3.6-27b-0725'&&e.model_changed===true&&e.retry_note===null&&e.model_source==='API response model field'&&e.file==='rounds/01-sparring/seat-2.answer.md'&&e.packet==='rounds/01-sparring/seat-2.packet.md'&&e.read==='rating'&&e.usage&&e.usage.total_tokens===361&&typeof e.waited_ms==='number'&&e.key_source==='prompt'&&typeof e.input_tokens_estimated==='number'&&typeof e.reservation==='number','crew_answer: log line incomplete '+JSON.stringify(e));
    check(!/gsk_/.test(fs.readFileSync(path.join(run,'log.jsonl'),'utf8')),'log: a key value leaked into the log');
    // The listed plugin's checks read the outside seat's answer as any seat's.
    var ca=node('check-answer.js',[ans,'--run',run]);
    check(ca.status===0,'check-answer on the outside seat: exit '+ca.status+' '+ca.stdout.split('\n')[0]);
    // A retry with a note: the failed check's reasons ride after the packet, and the log records the note.
    return s1.call('crew_answer',{run:run,round:'01-sparring',seat:'seat-2',note:'rating is 7; 7 is forbidden, commit to 6 or 8; 530 words, over the cap of 500'});
  }).then(function(r){
    check(!r.isError&&r.data.ok&&/^RATING: 6\/10\nSecond try/.test(fs.readFileSync(path.join(run,'rounds','01-sparring','seat-2.answer.md'),'utf8')),'retry note: the second answer should replace the first, got '+JSON.stringify(r.data));
    var req=requests.filter(function(q){return q.url==='/v1/chat/completions';}).pop();
    var packetText=fs.readFileSync(path.join(run,'rounds','01-sparring','seat-2.packet.md'),'utf8');
    check(req.body.messages[1].content.indexOf(packetText.replace(/\s+$/,''))===0&&/## Note from the host on this retry\n\nYour previous answer failed the check: rating is 7; 7 is forbidden, commit to 6 or 8; 530 words, over the cap of 500\nWrite it again, meeting the contract above, under 400 words this time \(the cap is 500; a second overrun is cut at the last sentence before it\)\./.test(req.body.messages[1].content),'retry note: the note must ride after the packet in the user message, naming the cap');
    check(req.body.model==='qwen/qwen3.6-27b-0725','retry note: the retry should request the id the API returned last time, got '+req.body.model);
    var e2=logOf(run).filter(function(x){return x.event==='crew.answered';}).pop()||{};
    check(e2.retry_note&&/7 is forbidden/.test(e2.retry_note)&&e2.model_requested==='qwen/qwen3.6-27b-0725'&&e2.model_returned==='qwen/qwen3.6-27b-0725'&&e2.model_changed===false,'retry note: log line wrong '+JSON.stringify(e2));
    // A note with only whitespace is no note.
    return s1.call('crew_answer',{run:run,round:'01-sparring',seat:'seat-2',note:'   '});
  }).then(function(r){
    var req=requests.filter(function(q){return q.url==='/v1/chat/completions';}).pop();
    check(!r.isError&&r.data.ok&&req.body.messages[1].content.indexOf('Note from the host')<0&&/^RATING: 8\/10/.test(fs.readFileSync(path.join(run,'rounds','01-sparring','seat-2.answer.md'),'utf8')),'blank note: should send the packet alone');
    return s1.call('crew_answer',{run:run,round:'01-sparring',seat:'seat-3'});
  }).then(function(r){
    check(!r.isError&&r.data.ok&&r.data.model_returned==='openai/gpt-oss-120b-0725'&&r.data.company==='OpenAI','crew_answer seat-3: '+JSON.stringify(r.data));
    var req=requests.filter(function(q){return q.url==='/v1/chat/completions';}).pop();
    check(req&&req.body.model==='openai/gpt-oss-120b'&&req.body.reasoning_effort==='low'&&req.body.reasoning_format==='hidden','crew_answer: the gpt-oss request extras were not applied');
    // Battle: packets carry the outside seats' answers; the flip check and the record read them.
    node('check-answer.js',[path.join(run,'rounds','01-sparring','seat-3.answer.md'),'--run',run]);
    ['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--run',run,'--round','02-battle','--seat',s,'--rerate']); });
    var p1=fs.readFileSync(path.join(run,'rounds','02-battle','seat-1.packet.md'),'utf8');
    check(/### qwen\/qwen3\.6-27b-0725 \(Alibaba, served by Groq\), seat-2\n\n=== ANSWER BEGIN [0-9a-f]{12} ===\nRATING: 8\/10/.test(p1),'battle packet: the outside seat\'s answer is not carried under its returned id');
    // A changed number beside the outside seat's answer: shown, never judged.
    fs.writeFileSync(path.join(run,'rounds','02-battle','seat-1.answer.md'),'RATING: 8/10\n\nAnswer\n\nThe ask lands, as qwen said.\n\nTo the crew\n\nNothing more to the crew.\n');
    var c1=require(path.join(crewDir,'..','combat-writing','scripts','lib.js')).roundCell(run,{id:'seat-1'},'02-battle',JSON.parse(fs.readFileSync(path.join(run,'seats.json'),'utf8')).seats,logOf(run));
    check(c1.kind==='changed'||c1.kind==='held'||c1.kind==='first','the outside seat\'s answer carries no credit check: the cell is two numbers or one; got '+c1.kind);
    var rr=node('render-record.js',['--run',run]);
    var rec=fs.readFileSync(path.join(run,'record.md'),'utf8');
    check(rr.status===0&&/\*\*Crew:\*\*.*3 companies: Anthropic, Alibaba, OpenAI\. Fresh readers are named from the agent configuration; outside seats from the model field their provider's API returned, when it is a model id\./.test(rec),'record: crew line should name three companies and both name sources');
    check(/\| qwen\/qwen3\.6-27b-0725 \(Alibaba, served by Groq\), seat-2 \| 8\/10 \|/.test(rec),'record: outside seat row wrong');
    var rb=node('render-board.js',['--run',run]);
    check(rb.status===0&&/served by Groq/.test(fs.readFileSync(path.join(run,'board.html'),'utf8')),'board: outside seat not named with its provider');
    // The wall is the model's (issue 93), so seat-2's window must hold two seat-2 calls for the next one to
    // cross it: seat-2's 02-battle call, on a packet of the test's own that asks what the round's packet asks
    // (the cap, the two sections, a rating) in a few lines, the round's packet put back after. Two of the
    // listed plugin's packets filled the 8,000 wall to within 15 tokens (measured 2026-12-12) and grow with
    // the plugin's wording; this packet does not, so the room the two calls leave is read from the log below.
    win.packet=fs.readFileSync(path.join(run,'rounds','02-battle','seat-2.packet.md'),'utf8');
    var asked=win.asked=lib.packetRules(win.packet);
    fs.writeFileSync(path.join(run,'rounds','02-battle','seat-2.packet.md'),'# Packet for seat-2\n\nUnder '+asked.cap+' words.\n\n'+(asked.sections?lib.SECTIONS_LINE+'\n\n':'')+'Please rate this.\n');
    return s1.call('crew_answer',{run:run,round:'02-battle',seat:'seat-2'});
  }).then(function(r){
    fs.writeFileSync(path.join(run,'rounds','02-battle','seat-2.packet.md'),win.packet);
    // The answer stands in the round beside the round's own packet, so the checker reads it against that packet.
    var ca=node('check-answer.js',[path.join(run,'rounds','02-battle','seat-2.answer.md'),'--run',run]);
    check(ca.status===0,'window: the 02-battle answer should pass the checker against the round\'s own packet, put back: '+(ca.stdout+ca.stderr).split('\n')[0]);
    // The window is read from the log, never assumed: a call's spend is its input estimate plus its
    // reservation; it entered the window at its log time (the fake answers within milliseconds); its
    // decision came at its log time less its wait, and the window then held the earlier calls logged
    // within window_ms before that.
    win.ms=table.providers[0].budget.window_ms; win.wall=groq.budget.hard_cap;
    win.at=function(e){ var d=Date.parse(e.ts)-(e.waited_ms||0); return win.calls.filter(function(x){ var t=Date.parse(x.ts); return t<Date.parse(e.ts)&&t>d-win.ms; }); };
    win.spend=function(e){ return e.input_tokens_estimated+e.reservation; };
    win.sum=function(a){ return a.reduce(function(n,x){ return n+win.spend(x); },0); };
    win.calls=logOf(run).filter(function(e){return e.event==='crew.answered'&&e.seat==='seat-2';});
    var b=win.calls[win.calls.length-1], inB=win.at(b);
    check(inB.length>=1,'window: another seat-2 call should sit in the window when the second is sent; the window held none (the held clock let '+win.ms+' ms pass)');
    check(win.sum(inB)+win.spend(b)<=win.wall,'window: the two seat-2 calls should fit the wall, '+inB.map(win.spend).concat(win.spend(b)).join(' + ')+' of '+win.wall);
    check(!r.isError&&r.data.ok&&r.data.waited_ms===0,'window: the second seat-2 call inside its window should go at once, got '+JSON.stringify(r.data).slice(0,200));
    check(b.word_cap===win.asked.cap&&b.contract===win.asked.contract,'window: the test\'s packet should ask the round\'s cap and contract, '+JSON.stringify({sent:[b.word_cap,b.contract],round:[win.asked.cap,win.asked.contract]}));
    // The final reads through the add-on.
    node('packet.js',['--run',run,'--round','03-final','--seat','seat-2','--final','sn']);
    node('packet.js',['--run',run,'--round','03-final','--seat','seat-2','--final','redflag']);
    return s1.call('crew_answer',{run:run,round:'03-final',seat:'seat-2',read:'sn'});
  }).then(function(r){
    clock.hold=false;
    var f=path.join(run,'rounds','03-final','seat-2.sn.answer.md');
    check(!r.isError&&r.data.ok&&r.data.file===f&&/^S\/N RATIO: 70%/.test(fs.readFileSync(f,'utf8')),'final sn through the add-on: '+JSON.stringify(r.data));
    // Two seat-2 calls already sit in its window; this third call would cross the wall, so the server
    // waited for the oldest of them to age out before sending: the window's length less that call's age
    // at the decision, plus 250 ms, within the log's clock.
    win.calls=logOf(run).filter(function(e){return e.event==='crew.answered'&&e.seat==='seat-2';});
    var third=win.calls[win.calls.length-1], inC=win.at(third), oldest=inC.length?Date.parse(inC[0].ts):0, due=inC.length?win.ms-(Date.parse(third.ts)-third.waited_ms-oldest)+250:0;
    check(inC.length>=2&&win.sum(inC)+win.spend(third)>win.wall,'window: two seat-2 calls should sit in the window when the third is sent, and the three cross the wall, '+inC.map(win.spend).concat(win.spend(third)).join(' + ')+' of '+win.wall);
    check(inC.length>=2&&Math.abs(third.waited_ms-due)<=150,'window: the third call should wait until the oldest call in the window ages out, about '+due+' ms, waited '+third.waited_ms+' ms');
    check(r.data.waited_ms>0&&r.data.waited_ms<=1800,'window: the third call in the window should have waited for it to age out, waited_ms '+r.data.waited_ms);
    var req=requests.filter(function(q){return q.url==='/v1/chat/completions';}).pop();
    check(/S\/N RATIO: XX%/.test(req.body.messages[0].content)&&req.body.messages[1].content.indexOf('Evaluate the signal-to-noise ratio')>=0,'final sn: the system line or packet is not the S/N read');
    check(node('check-answer.js',[f,'--run',run]).status===0,'final sn: the listed plugin\'s checker should pass the add-on\'s S/N answer');
    return s1.call('crew_answer',{run:run,round:'03-final',seat:'seat-2',read:'redflag'});
  }).then(function(r){
    check(!r.isError&&r.data.ok&&/^NO RED FLAGS/.test(fs.readFileSync(path.join(run,'rounds','03-final','seat-2.redflag.answer.md'),'utf8')),'final redflag through the add-on: '+JSON.stringify(r.data));
    // Two windows for two models at one provider (issue 93): seat-2's window holds its final calls, and a
    // seat-3 call inside that same window goes at once, waited_ms 0,
    // where one window per provider made it wait the window out (59, 57 and 50 seconds on the prospect run of 2026-10-27).
    node('packet.js',['--run',run,'--round','03-final','--seat','seat-3','--final','sn']);
    return s1.call('crew_answer',{run:run,round:'03-final',seat:'seat-3',read:'sn'});
  }).then(function(r){
    check(!r.isError&&r.data.ok&&r.data.waited_ms===0&&/^S\/N RATIO: 70%/.test(fs.readFileSync(path.join(run,'rounds','03-final','seat-3.sn.answer.md'),'utf8')),'two windows: a seat on the other Groq model inside seat-2\'s full window should go at once, got '+JSON.stringify(r.data).slice(0,240));
    var e3=logOf(run).filter(function(x){return x.event==='crew.answered'&&x.round==='03-final'&&x.seat==='seat-3';}).pop()||{};
    check(e3.waited_ms===0&&e3.model_requested==='openai/gpt-oss-120b-0725','two windows: the log line for seat-3 should carry waited_ms 0 on its own model, got '+JSON.stringify(e3).slice(0,200));
    check(lib.windowKey({id:'groq'},{slot:'groq-b',model:'qwen/x-0725'})==='groq/groq-b'&&lib.windowKey({id:'groq'},{model:'qwen/x'})==='groq/qwen/x','windowKey: the provider id and the slot, the model id when there is no slot');
    // The second overrun: a rerate packet, a retry note, and a reply over the cap with the rating line placed last.
    // The add-on cuts it at the cap as it stands and says so; no line is moved up (Astra round 10 on db26c63), so
    // the rating left at the end is cut off and the listed plugin's checker fails the read, as it fails the same
    // shape under the cap.
    node('packet.js',['--run',run,'--round','04-battle','--seat','seat-2','--rerate']);
    return s1.call('crew_answer',{run:run,round:'04-battle',seat:'seat-2',note:'597 words, over the cap of 500 (TRUNCATEME)'});
  }).then(function(r){
    var f=path.join(run,'rounds','04-battle','seat-2.answer.md');
    var t=fs.existsSync(f)?fs.readFileSync(f,'utf8'):'';
    var words=t.split(/\s+/).filter(Boolean).length;
    // The packet carried the other seats, so the cap it was sent is 600; the cut is at that cap.
    check(!r.isError&&r.data.ok&&r.data.truncated&&r.data.truncated.at===600&&r.data.truncated.words_returned>600&&!('first_line_moved' in r.data.truncated)&&/cut at 600 words/.test(r.data.next),'truncation: the result should say the reply was cut at the cap sent, got '+JSON.stringify(r.data));
    // The next line names the listed plugin's scripts for the host to run; each one it names is a script the plugin ships.
    var named=(String(r.data.next||'').match(/[a-z][a-z-]*\.js\b/g)||[]);
    check(named.length>0&&named.every(function(n){ return fs.existsSync(path.join(scripts,n)); }),'next line: every script it tells the host to run must be in the listed plugin\'s scripts folder, named '+JSON.stringify(named));
    check(/^Opening line\. The ask lands\. alpha/.test(t)&&words===600&&(t.match(/RATING:/g)||[]).length===0,'truncation: the file should open with the seat\'s own first line, hold 600 words and no rating line moved up, got '+words+' words, first line '+JSON.stringify(t.split('\n')[0]));
    var req=requests.filter(function(q){return q.url==='/v1/chat/completions';}).pop();
    check(/Under 600 words in all/.test(req.body.messages[0].content),'truncation: the system line should state the cap sent, 600');
    var e=logOf(run).filter(function(x){return x.event==='crew.answered'&&x.round==='04-battle';}).pop()||{};
    check(e.truncated&&e.truncated.at===e.word_cap&&e.truncated.words_returned>e.word_cap&&e.truncated.words_kept===e.word_cap&&!('first_line_moved' in e.truncated)&&e.truncated.cut_at==='word'&&e.contract==='rating','truncation: log line wrong '+JSON.stringify(e.truncated)+' cap '+e.word_cap);
    // The line holds the bytes it wrote (the sweep after the cross-read of 71841b4): crew.answered carries the
    // answer's sha256, so its truncated and stopped marks never mark an answer written over it.
    var plib=require(path.join(crewDir,'..','combat-writing','scripts','lib.js'));
    var fileSha=require('crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex');
    check(e.answer_sha256===fileSha,'truncation: crew.answered should carry the sha256 of the answer it wrote; got '+e.answer_sha256);
    check(!!plib.truncationOf(logOf(run),'seat-2','04-battle','rating',fileSha)&&!plib.truncationOf(logOf(run),'seat-2','04-battle','rating','0'.repeat(64)),'truncation: the add-on\'s cut marks the answer it wrote and no other');
    var ca=node('check-answer.js',[f,'--run',run]);
    check(ca.status===1&&/"reasons":\["first line is not the rating line/.test(ca.stdout),'truncation: the listed plugin\'s checker should fail the cut file, its first line not the rating, got '+ca.stdout.split('\n')[0]);
    node('render-record.js',['--run',run]); node('render-board.js',['--run',run]);
    var rec=fs.readFileSync(path.join(run,'record.md'),'utf8'), html=fs.readFileSync(path.join(run,'board.html'),'utf8');
    check(/\| 04-battle \|/.test(rec.split('\n').filter(function(l){return l.indexOf('| Seat |')===0;})[0]||'')&&/seat-2 \|[^\n]*\| failed read \(first line is not the rating line[^|]*truncated at 600 words/.test(rec),'record: the cut read should be a failed read in the scoreboard, its cut marked');
    check(/\*Truncated at 600 words by the crew add-on on the seat's second overrun; the seat returned \d+ words\.\*/.test(rec),'record: the answer should carry the truncation note');
    check(/<span class="failed"[^>]*>failed read<\/span><br><span class="mark">[^<]*truncated at 600 words<\/span>/.test(html)&&!/8\/10<br><span class="mark"[^>]*>[^<]*truncated at 600 words/.test(html),'board: the cut read should be a failed read with its cut marked, never 8/10');
    var sc=(rec.match(/\| qwen\/qwen3\.6-27b-0725 \(Alibaba, served by Groq\), seat-2 \|[^\n]*/)||[''])[0];
    console.log('scoreboard row after the cut: '+sc);
    // A battle round without --rerate through the add-on: the system line says no rating, the reply has none,
    // and the listed plugin's checker holds the seat to the critique contract.
    node('packet.js',['--run',run,'--round','05-battle','--seat','seat-2']);
    return s1.call('crew_answer',{run:run,round:'05-battle',seat:'seat-2'});
  }).then(function(r){
    var f=path.join(run,'rounds','05-battle','seat-2.answer.md');
    var req=requests.filter(function(q){return q.url==='/v1/chat/completions';}).pop();
    check(!r.isError&&r.data.ok&&/This round asks for no rating: do not write a RATING line/.test(req.body.messages[0].content)&&!/RATING: X\/10/.test(req.body.messages[0].content),'critique read: the system line should ask for no rating, got '+req.body.messages[0].content.slice(0,300));
    console.log('system line (battle, no rerate): '+req.body.messages[0].content);
    check(fs.existsSync(f)&&!/^RATING/.test(fs.readFileSync(f,'utf8'))&&/The ask lands and the close still apologizes/.test(fs.readFileSync(f,'utf8')),'critique read: the answer should carry no RATING line');
    var ca=node('check-answer.js',[f,'--run',run]);
    check(ca.status===0&&/OK critique, no rating this round/.test(ca.stdout),'critique read: the checker should pass it under the critique contract, got '+ca.stdout.split('\n')[0]);
    var e=logOf(run).filter(function(x){return x.event==='crew.answered'&&x.round==='05-battle';}).pop()||{};
    check(e.contract==='critique'&&e.truncated===null&&e.word_cap===600,'critique read: log line wrong '+JSON.stringify({contract:e.contract,truncated:e.truncated,cap:e.word_cap}));
    // The second pass of a first round (issue 88): a crew packet through the add-on with read: "crew"; the
    // system line says the second pass and no rating; the reply lands in <seat>.crew.answer.md; the log
    // line reads read crew, contract crew, cap 300; the listed plugin's checker passes it under crew.
    var pc=node('packet.js',['--run',run,'--round','05-battle','--seat','seat-2','--crew']);
    check(pc.status===0&&/seat-2\.crew\.packet\.md$/.test(pc.stdout.trim()),'second pass: packet.js --crew should write seat-2.crew.packet.md, got '+pc.status+' '+pc.stderr);
    return s1.call('crew_answer',{run:run,round:'05-battle',seat:'seat-2',read:'crew'});
  }).then(function(r){
    var f=path.join(run,'rounds','05-battle','seat-2.crew.answer.md');
    var req=requests.filter(function(q){return q.url==='/v1/chat/completions';}).pop();
    check(!r.isError&&r.data.ok&&/This is the round's second pass/.test(req.body.messages[0].content)&&/never by seat number alone/.test(req.body.messages[0].content)&&!/RATING: X\/10/.test(req.body.messages[0].content)&&/Under 300 words in all/.test(req.body.messages[0].content),'second pass: the system line should say the second pass, no rating, the cap of 300, got '+req.body.messages[0].content.slice(0,300));
    check(fs.existsSync(f)&&/^I agree with Test Model 1\.0 \(Anthropic\): "The ask lands\."/.test(fs.readFileSync(f,'utf8')),'second pass: the reply should land in seat-2.crew.answer.md');
    var ca=node('check-answer.js',[f,'--run',run]);
    check(ca.status===0&&/OK to the crew, second pass, \d+ words/.test(ca.stdout),'second pass: the checker should pass it under the crew contract, got '+ca.stdout.split('\n')[0]);
    var e=logOf(run).filter(function(x){return x.event==='crew.answered'&&x.round==='05-battle'&&x.read==='crew';}).pop()||{};
    check(e.contract==='crew'&&e.word_cap===300&&e.file==='rounds/05-battle/seat-2.crew.answer.md'&&e.packet==='rounds/05-battle/seat-2.crew.packet.md','second pass: log line wrong '+JSON.stringify({contract:e.contract,cap:e.word_cap,file:e.file,packet:e.packet}));
    return s1.call('crew_answer',{run:run,round:'05-battle',seat:'seat-2',read:'nonsense'}).then(function(r2){ check(r2.isError&&/read must be rating, sn, redflag or crew/.test(JSON.stringify(r2.raw)),'read: an unknown kind is refused by name'); });
  }).then(function(){
    // Too long to send: a packet that leaves less than the floor for a reply is refused before any request.
    fs.mkdirSync(path.join(run,'rounds','06-battle'),{recursive:true});
    fs.writeFileSync(path.join(run,'rounds','06-battle','seat-2.packet.md'),'# Packet for seat-2\n\n'+new Array(7200).join('word ')+'\n');
    var before=requests.length;
    return s1.call('crew_answer',{run:run,round:'06-battle',seat:'seat-2'}).then(function(r2){
      check(r2.isError&&r2.data.ok===false&&r2.data.missing===true&&/^Too long to send\. This round needs about [\d,]+ tokens of input and this add-on's budget for Groq is 8,000 tokens per minute, which leaves less than the 1,200-token minimum for a reply\. Cut roughly [\d,]+ tokens/.test(r2.data.reason),'too long: '+JSON.stringify(r2.data));
      check(requests.length===before,'too long: a request was sent anyway');
      check(!fs.existsSync(path.join(run,'rounds','06-battle','seat-2.answer.md')),'too long: an answer file appeared');
      check(logOf(run).some(function(e){return e.event==='crew.refused'&&e.round==='06-battle'&&e.seat==='seat-2'&&/Too long to send/.test(e.reason)&&e.input_tokens>8000;}),'too long: crew.refused not logged');
    });
  }).then(function(){
    // A 429 with Retry-After: 1 is waited out and retried once.
    fs.mkdirSync(path.join(run,'rounds','07-battle'),{recursive:true});
    fs.writeFileSync(path.join(run,'rounds','07-battle','seat-2.packet.md'),'# Packet for seat-2\n\nRATELIMIT please rate this.\n');
    var t0=Date.now();
    return s1.call('crew_answer',{run:run,round:'07-battle',seat:'seat-2'}).then(function(r){
      check(!r.isError&&r.data.ok&&r.data.waited_ms>=1000&&Date.now()-t0>=1000,'rate limit: expected a wait of at least 1 s and a retry, got '+JSON.stringify(r.data));
      var calls=requests.filter(function(q){return q.url==='/v1/chat/completions'&&/RATELIMIT/.test(q.body.messages[1].content);});
      check(calls.length===2,'rate limit: expected exactly two attempts, got '+calls.length);
      check(logOf(run).some(function(e){return e.event==='crew.answered'&&e.round==='07-battle'&&e.waited_ms>=1000;}),'rate limit: the wait is not in the log');
    });
  }).then(function(){
    // The wait is Retry-After's, not the window's (issue 229, item 5). The round above asks for a wait
    // of a second, and the window of this table (1.5 s, plus its 250 ms) makes the resend wait about
    // that long by itself, so the header's wait could be removed unnoticed. Here the header says 3:
    // the window can hold a call back 1,750 ms at the most, so a resend at least 3,000 ms after the
    // refusal waited on the header, and one under 4,500 ms after it did not wait a number of its own.
    fs.mkdirSync(path.join(run,'rounds','15-battle'),{recursive:true});
    fs.writeFileSync(path.join(run,'rounds','15-battle','seat-2.packet.md'),'# Packet for seat-2\n\nRETRYTHREE please rate this.\n');
    return s1.call('crew_answer',{run:run,round:'15-battle',seat:'seat-2'}).then(function(r){
      var d=r.data||{};
      var calls=requests.filter(function(q){return q.url==='/v1/chat/completions'&&/RETRYTHREE/.test(q.body.messages[1].content);});
      var gap=calls.length===2?calls[1].t-calls[0].t:-1;
      check(!r.isError&&d.ok===true&&calls.length===2,'Retry-After 3: expected an answer after exactly two attempts, got '+calls.length+' and '+JSON.stringify(d));
      check(gap>=3000&&gap<4500,'Retry-After 3: the resend must follow the refusal by the header\'s 3 s (at least 3000 ms, under 4500), which the 1.5 s window cannot supply; gap '+gap+' ms');
      check(d.waited_ms>=3000&&d.waited_ms<=4750,'Retry-After 3: waited_ms must hold the 3 s and at the most the window\'s 1750 ms before the first attempt, got '+d.waited_ms);
      check(logOf(run).some(function(e){return e.event==='crew.answered'&&e.round==='15-battle'&&e.waited_ms===d.waited_ms&&e.waited_ms>=3000;}),'Retry-After 3: the wait is not in the log');
      var one=requests.filter(function(q){return q.url==='/v1/chat/completions'&&/RATELIMIT/.test(q.body.messages[1].content);});
      var gapOne=one.length===2?one[1].t-one[0].t:-1;
      check(gapOne>=1000&&gapOne<3000,'Retry-After 1: the resend must follow the refusal by at least 1000 ms and under 3000, so no one wait serves both headers; gap '+gapOne+' ms');
      // The round folder goes, so the rounds after it stand as they stood: the board's latest round is theirs.
      fs.rmSync(path.join(run,'rounds','15-battle'),{recursive:true,force:true});
    });
  }).then(function(){
    // A failed call and an empty reply are missing, with no answer file.
    fs.mkdirSync(path.join(run,'rounds','08-battle'),{recursive:true});
    fs.writeFileSync(path.join(run,'rounds','08-battle','seat-2.packet.md'),'# Packet for seat-2\n\nFAILME\n');
    fs.writeFileSync(path.join(run,'rounds','08-battle','seat-3.packet.md'),'# Packet for seat-3\n\nEMPTYME\n');
    return s1.call('crew_answer',{run:run,round:'08-battle',seat:'seat-2'}).then(function(r){
      check(r.isError&&r.data.missing===true&&/HTTP 500/.test(r.data.reason)&&/missing this round/.test(r.data.reason),'failed call: '+JSON.stringify(r.data));
      check(!fs.existsSync(path.join(run,'rounds','08-battle','seat-2.answer.md')),'failed call: an answer file appeared');
      check(logOf(run).some(function(e){return e.event==='crew.failed'&&e.round==='08-battle'&&e.seat==='seat-2'&&e.status===500;}),'failed call: crew.failed not logged');
      // The id scrub (issue 58): the provider's prose reaches the result and the log with the marks, never the id.
      check(r.data.reason==='HTTP 500: boom in organization `org_[redacted]` with key [key redacted]. The seat is missing this round.','scrub on a 500: the reason should carry the marks, got '+r.data.reason);
      check(JSON.stringify(r.raw).indexOf('TESTORG')<0&&JSON.stringify(r.raw).indexOf('LEAKEDKEY')<0,'scrub on a 500: the tool result carries the id or the key shape');
      var fl=logOf(run).filter(function(e){return e.event==='crew.failed'&&e.round==='08-battle'&&e.seat==='seat-2';})[0]||{};
      check(/org_\[redacted\]/.test(fl.reason)&&/\[key redacted\]/.test(fl.reason)&&fl.reason.indexOf('TESTORG')<0,'scrub on a 500: crew.failed should carry the marks, got '+fl.reason);
      return s1.call('crew_answer',{run:run,round:'08-battle',seat:'seat-3'});
    }).then(function(r){
      check(r.isError&&r.data.missing===true&&/empty reply/.test(r.data.reason)&&!fs.existsSync(path.join(run,'rounds','08-battle','seat-3.answer.md')),'empty reply: '+JSON.stringify(r.data));
      // Round 08 holds no sound answer, so the next packet reads the latest round that does (07-battle, where
      // only seat-2 answered): seat-2 carried from there, seat-3 listed as missing, nothing standing in.
      ['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--run',run,'--round','09-battle','--seat',s]); });
      var p3=fs.readFileSync(path.join(run,'rounds','09-battle','seat-1.packet.md'),'utf8');
      check(/## The other seats' answers \(round 07-battle\)/.test(p3)&&/seat-2\n\n=== ANSWER BEGIN [0-9a-f]{12} ===/.test(p3)&&/seat-3 — missing/.test(p3),'after failures: the next packet should read the latest round with a sound answer and list seat-3 as missing');
    });
  }).then(function(){
    // A refusal on the per-minute output limit (issue 56): it is answered by one resend at once with max_tokens
    // lowered to the limit under the margin, never the ratio's value (issue 78); the Retry-After of 60 is not
    // waited. A limit itself under what the packet's word cap needs: one request, the seat missing.
    fs.mkdirSync(path.join(run,'rounds','10-battle'),{recursive:true});
    fs.writeFileSync(path.join(run,'rounds','10-battle','seat-3.packet.md'),'# Packet for seat-3\n\nUnder 500 words.\n\nCAPME please rate this.\n');
    fs.writeFileSync(path.join(run,'rounds','10-battle','seat-2.packet.md'),'# Packet for seat-2\n\nUnder 600 words.\n\nCAPLOW please rate this.\n');
    check(lib.tokensForCap(600)===1000&&lib.tokensForCap(500)===840&&lib.tokensForCap(250)===440,'tokensForCap: 1.6 tokens a word plus 40, got '+[600,500,250].map(lib.tokensForCap).join(','));
    check(lib.loweredMaxTokens(2800,1000,1513)===950&&lib.loweredMaxTokens(2800,1000,2055)===950&&lib.loweredMaxTokens(2800,1000,1039)===950&&lib.loweredMaxTokens(2800,300,1513)===285&&lib.loweredMaxTokens(900,1000,1513)===565,'loweredMaxTokens: the smaller of the ratio and the limit, each under the 5% margin, floored (issue 78: the three measured Requested counts all land at 950), got '+[lib.loweredMaxTokens(2800,1000,1513),lib.loweredMaxTokens(2800,1000,2055),lib.loweredMaxTokens(2800,1000,1039),lib.loweredMaxTokens(2800,300,1513),lib.loweredMaxTokens(900,1000,1513)].join(','));
    var otpm=lib.parseCapRefusal(capMessage('qwen/x',1000));
    check(!!otpm&&otpm.kind==='output'&&otpm.limit===1000&&otpm.requested===1513,'parseCapRefusal: Groq\'s OTPM shape, got '+JSON.stringify(otpm));
    var tpm=lib.parseCapRefusal('Rate limit reached for model `x` in organization `y` service tier `on_demand` on tokens per minute (TPM): Limit 6000, Used 0, Requested 7117. Please try again in 11.17s.');
    check(!!tpm&&tpm.kind==='total'&&tpm.limit===6000&&tpm.requested===7117,'parseCapRefusal: Groq\'s TPM shape reads as total, got '+JSON.stringify(tpm));
    check(lib.parseCapRefusal('rate limit')===null&&lib.parseCapRefusal('')===null&&lib.parseCapRefusal(null)===null,'parseCapRefusal: any other text is null');
    var t0=Date.now();
    return s1.call('crew_answer',{run:run,round:'10-battle',seat:'seat-3'}).then(function(r){
      var calls=requests.filter(function(q){return q.url==='/v1/chat/completions'&&/CAPME/.test(q.body.messages[1].content);});
      check(!r.isError&&r.data.ok===true&&calls.length===2,'output cap: expected the refusal and one resend, got '+calls.length+' call(s) '+JSON.stringify(r.data));
      check(calls.length===2&&calls[0].body.max_tokens===2800&&calls[1].body.max_tokens===950,'output cap: the resend should carry max_tokens lowered to the limit under the margin, floor(1000*0.95)=950, never the ratio value 1758 (issue 78), got '+JSON.stringify(calls.map(function(c){return c.body.max_tokens;})));
      check(calls.length===2&&calls[1].t-calls[0].t<1000,'output cap: the resend must follow at once, not after Retry-After (60 s) or the minute; gap '+(calls.length===2?calls[1].t-calls[0].t:'?')+' ms');
      check(Date.now()-t0<5000,'output cap: the whole call should take seconds, took '+(Date.now()-t0)+' ms');
      var L=r.data.max_tokens_lowered||{};
      check(L.from===2800&&L.to===950&&L.limit===1000&&L.requested===1513,'output cap: the result should carry max_tokens_lowered, got '+JSON.stringify(r.data.max_tokens_lowered));
      var f=path.join(run,'rounds','10-battle','seat-3.answer.md');
      check(fs.existsSync(f)&&/^RATING: 8\/10/.test(fs.readFileSync(f,'utf8')),'output cap: the answer should land after the resend');
      var e=logOf(run).filter(function(x){return x.event==='crew.answered'&&x.round==='10-battle'&&x.seat==='seat-3';}).pop()||{};
      check(!!e.max_tokens_lowered&&e.max_tokens_lowered.from===2800&&e.max_tokens_lowered.to===950&&e.max_tokens_lowered.limit===1000&&e.max_tokens_lowered.requested===1513&&e.reservation===2800,'output cap: the log line should carry max_tokens_lowered beside the reservation, got '+JSON.stringify({lowered:e.max_tokens_lowered,reservation:e.reservation}));
      if(calls.length===2)console.log('output cap: max_tokens '+calls[0].body.max_tokens+' -> '+calls[1].body.max_tokens+' (Limit 1000, Requested 1513), resend after '+(calls[1].t-calls[0].t)+' ms');
      return s1.call('crew_answer',{run:run,round:'10-battle',seat:'seat-2'});
    }).then(function(r){
      var done=Date.now();
      var calls=requests.filter(function(q){return q.url==='/v1/chat/completions'&&/CAPLOW/.test(q.body.messages[1].content);});
      check(calls.length===1,'cap under the floor: expected one request and no resend, got '+calls.length);
      check(r.isError&&r.data.ok===false&&r.data.missing===true&&r.data.reason==='Groq limits this model\'s tier to 300 output tokens a minute and refuses a request expected to write more; a 600-word reply needs about 1,000; the seat is missing this round (a paid tier, or a smaller cap).','limit under the need: the reason should name the per-minute limit, the cap and the need, got '+JSON.stringify(r.data));
      check(calls.length===1&&done-calls[0].t<1000,'cap under the floor: the refusal must return at once, not after Retry-After; '+(calls.length===1?done-calls[0].t:'?')+' ms');
      check(!fs.existsSync(path.join(run,'rounds','10-battle','seat-2.answer.md')),'cap under the floor: an answer file appeared');
      var e=logOf(run).filter(function(x){return x.event==='crew.failed'&&x.round==='10-battle'&&x.seat==='seat-2';}).pop()||{};
      check(e.status===429&&!!e.output_cap&&e.output_cap.limit===300&&e.output_cap.requested===1513&&e.output_cap.max_tokens===2800&&e.output_cap.lowered_to===285&&e.output_cap.needed===1000&&e.output_cap.cap_words===600&&e.read==='rating'&&/^Groq limits this model's tier to 300 output tokens a minute/.test(e.reason)&&!/per request/.test(e.reason),'limit under the need: crew.failed should carry output_cap with the numbers, the read and the per-minute wording, got '+JSON.stringify(e.output_cap)+' '+e.read+' '+e.reason);
      console.log('cap under the floor: '+(r.data&&r.data.reason));
    });
  }).then(function(){
    // The seat is kept: the limit itself decides, never the margined resend value. Limit 1,000 covers the
    // 1,000 tokens a 600-word reply needs, so the refusal is answered by one resend at 950 and the answer
    // lands (the rule before dropped the seat here on every refusal: 950 is under 1,000 by construction).
    // seat-3's reply to the same refusal comes back stopped at the 950 it was resent with.
    fs.mkdirSync(path.join(run,'rounds','13-battle'),{recursive:true});
    fs.writeFileSync(path.join(run,'rounds','13-battle','seat-2.packet.md'),'# Packet for seat-2\n\nUnder 600 words.\n\nCAPME KEPT600 please rate this.\n');
    fs.writeFileSync(path.join(run,'rounds','13-battle','seat-3.packet.md'),'# Packet for seat-3\n\nUnder 600 words.\n\nCAPME STOPME KEPTSTOP please rate this.\n');
    return s1.call('crew_answer',{run:run,round:'13-battle',seat:'seat-2'}).then(function(r){
      var calls=requests.filter(function(q){return q.url==='/v1/chat/completions'&&/KEPT600/.test(q.body.messages[1].content);});
      check(!r.isError&&r.data.ok===true&&calls.length===2&&calls[0].body.max_tokens===2800&&calls[1].body.max_tokens===950,'the seat is kept: limit 1,000 with a 600-word packet should end with an answer after one resend at 950, got '+calls.length+' call(s), max_tokens '+JSON.stringify(calls.map(function(c){return c.body.max_tokens;}))+' '+JSON.stringify(r.data).slice(0,300));
      var L=r.data.max_tokens_lowered||{};
      check(L.from===2800&&L.to===950&&L.limit===1000&&L.requested===1513,'the seat is kept: the result should carry max_tokens_lowered to 950, got '+JSON.stringify(r.data.max_tokens_lowered));
      var f=path.join(run,'rounds','13-battle','seat-2.answer.md');
      check(fs.existsSync(f)&&/^RATING: 8\/10/.test(fs.readFileSync(f,'utf8')),'the seat is kept: the answer file should land');
      check(calls.length===2&&calls[1].t-calls[0].t<1000,'the seat is kept: the resend must follow at once; gap '+(calls.length===2?calls[1].t-calls[0].t:'?')+' ms');
      var e=logOf(run).filter(function(x){return x.event==='crew.answered'&&x.round==='13-battle'&&x.seat==='seat-2';}).pop()||{};
      check(!!e.max_tokens_lowered&&e.max_tokens_lowered.to===950&&e.finish_reason==='stop'&&e.stopped===null&&r.data.stopped===null,'the seat is kept: a reply that ended on its own carries finish_reason stop and stopped null, got '+JSON.stringify({finish:e.finish_reason,stopped:e.stopped,result:r.data.stopped}));
      check(!logOf(run).some(function(x){return x.event==='crew.failed'&&x.round==='13-battle'&&x.seat==='seat-2';}),'the seat is kept: no crew.failed line for the kept seat');
      return s1.call('crew_answer',{run:run,round:'13-battle',seat:'seat-3'});
    }).then(function(r){
      // A reply the provider stopped at the limit: logged, said in the result, the file still written.
      var S=r.data.stopped||{};
      check(!r.isError&&r.data.ok===true&&S.at===950&&S.completion_tokens===950&&S.lowered_from===2800&&S.limit===1000,'stopped: the result should carry stopped with the numbers, got '+JSON.stringify(r.data.stopped));
      check(/^the provider stopped the reply at 950 output tokens, the most this call asked for \(lowered from 2,800 to fit its per-minute output limit of 1,000\); the reply may end early and the record marks it stopped\. /.test(r.data.next||''),'stopped: the result\'s next line should say so, got '+r.data.next);
      check(fs.existsSync(path.join(run,'rounds','13-battle','seat-3.answer.md')),'stopped: the answer file is still written');
      var e=logOf(run).filter(function(x){return x.event==='crew.answered'&&x.round==='13-battle'&&x.seat==='seat-3';}).pop()||{};
      check(e.finish_reason==='length'&&!!e.stopped&&e.stopped.at===950&&e.stopped.completion_tokens===950&&e.stopped.lowered_from===2800&&e.stopped.limit===1000,'stopped: crew.answered should carry finish_reason length and stopped, got '+JSON.stringify({finish:e.finish_reason,stopped:e.stopped}));
      // Stopped with nothing lowered (the call's own ask), and an empty reply the provider stopped.
      fs.mkdirSync(path.join(run,'rounds','14-battle'),{recursive:true});
      fs.writeFileSync(path.join(run,'rounds','14-battle','seat-2.packet.md'),'# Packet for seat-2\n\nUnder 500 words.\n\nSTOPME PLAINSTOP please rate this.\n');
      fs.writeFileSync(path.join(run,'rounds','14-battle','seat-3.packet.md'),'# Packet for seat-3\n\nUnder 500 words.\n\nEMPTYSTOP\n');
      return s1.call('crew_answer',{run:run,round:'14-battle',seat:'seat-2'});
    }).then(function(r){
      var S=r.data.stopped||{};
      check(!r.isError&&r.data.ok===true&&S.at===2800&&S.lowered_from===null&&S.limit===null&&/^the provider stopped the reply at 2,800 output tokens, the most this call asked for; the reply may end early/.test(r.data.next||''),'stopped, nothing lowered: got '+JSON.stringify(r.data.stopped)+' '+r.data.next);
      return s1.call('crew_answer',{run:run,round:'14-battle',seat:'seat-3'});
    }).then(function(r){
      check(r.isError&&r.data.missing===true&&r.data.reason==='the provider returned an empty reply (the provider stopped it at 2,800 output tokens before any text). The seat is missing this round.'&&!fs.existsSync(path.join(run,'rounds','14-battle','seat-3.answer.md')),'empty stopped reply: '+JSON.stringify(r.data));
      var e=logOf(run).filter(function(x){return x.event==='crew.failed'&&x.round==='14-battle'&&x.seat==='seat-3';}).pop()||{};
      check(e.finish_reason==='length'&&e.read==='rating'&&e.reason==='empty reply (the provider stopped it at 2,800 output tokens before any text)','empty stopped reply: crew.failed should carry finish_reason, the read and the reason, got '+JSON.stringify(e));
      // The record and the board: the stopped mark beside the rating, the line above the answer, and why a seat is missing.
      ['seat-2','seat-3'].forEach(function(s){ node('check-answer.js',[path.join(run,'rounds','13-battle',s+'.answer.md'),'--run',run]); });
      node('check-answer.js',[path.join(run,'rounds','14-battle','seat-2.answer.md'),'--run',run]);
      node('render-record.js',['--run',run]); node('render-board.js',['--run',run]);
      var rec=fs.readFileSync(path.join(run,'record.md'),'utf8'), html=fs.readFileSync(path.join(run,'board.html'),'utf8');
      var row3=(rec.match(/\| openai\/gpt-oss-120b-0725 \(OpenAI, served by Groq\), seat-3 \|[^\n]*/)||[''])[0];
      var row2=(rec.match(/\| qwen\/qwen3\.6-27b-0725 \(Alibaba, served by Groq\), seat-2 \|[^\n]*/)||[''])[0];
      check(/\| 8\/10[^|]*· stopped at 950 tokens \|/.test(row3),'record: the stopped read should be marked in the scoreboard with the rating shown, got '+row3);
      check(/\| 8\/10[^|]*· stopped at 2,800 tokens \|/.test(row2)&&(row2.match(/stopped at/g)||[]).length===1,'record: seat-2\'s stopped read is marked and its kept read (13-battle) is not, got '+row2);
      check(rec.indexOf('*Stopped by the provider at 950 output tokens, the most this call asked for, lowered from 2,800 to fit the provider\'s per-minute output limit of 1,000; the reply may end before the seat finished.*')>=0,'record: the answer should carry the stopped line with the lowering named');
      check(rec.indexOf('*Stopped by the provider at 2,800 output tokens, the most this call asked for; the reply may end before the seat finished.*')>=0,'record: a stop with nothing lowered names only the call\'s own ask');
      check(/Stopped means the provider ended the reply at the output tokens the call asked for/.test(rec)&&/Stopped means/.test(html),'record and board: the legend should explain stopped');
      check(/8\/10<br><span class="mark"[^>]*>[^<]*stopped at 950 tokens<\/span>/.test(html),'board: the stopped read should be marked in the scoreboard with the rating shown');
      var sec10=rec.slice(rec.indexOf('### Round 10-battle'),rec.indexOf('### Round 13-battle'));
      check(sec10.indexOf('seat-2\n\n*Missing: no answer file.* Why: Groq limits this model\'s tier to 300 output tokens a minute and refuses a request expected to write more; a 600-word reply needs about 1,000; the seat is missing this round (a paid tier, or a smaller cap).')>=0,'record: the missing seat\'s reason should stand under the seat in that round, got '+sec10.slice(0,600));
      var sec14=rec.slice(rec.indexOf('### Round 14-battle'));
      check(sec14.indexOf('seat-3\n\n*Missing: no answer file.* Why: empty reply (the provider stopped it at 2,800 output tokens before any text).')>=0,'record: the empty stopped reply\'s reason should stand under seat-3 in round 14');
      var f3=/<figure class="frame missing co-openai" data-seat="seat-3">([\s\S]*?)<\/figure>/.exec(html);
      check(!!f3&&/<span class="badge missing">Missing<\/span>/.test(f3[1])&&f3[1].indexOf('<p class="final why">Why: empty reply (the provider stopped it at 2,800 output tokens before any text).</p>')>=0,'board: the missing seat\'s card should carry the reason, got '+(f3?f3[1].slice(0,500):'no frame'));
      check(html.indexOf('<li class="why"><b>Round 10-battle</b> · seat-2 missing. Why: Groq limits this model\'s tier to 300 output tokens a minute and refuses a request expected to write more; a 600-word reply needs about 1,000; the seat is missing this round (a paid tier, or a smaller cap).</li>')>=0,'board: the scoreboard panel should carry the reason of a missing seat in an earlier round');
      // The state carries both: the cell's stopped object and mark, the missing cell's reason.
      var st=JSON.parse(node('render-state.js',['--run',run]).stdout||'{}');
      var cellsOf=function(r){ return ((st.rounds||[]).filter(function(x){return x.round===r;})[0]||{}).cells||{}; };
      var c13=cellsOf('13-battle')['seat-3']||{}, c14=cellsOf('14-battle')['seat-3']||{};
      check(!!c13.stopped&&c13.stopped.at===950&&c13.stopped.lowered_from===2800&&c13.stopped.limit===1000&&/stopped at 950 tokens$/.test(c13.mark||''),'state: the stopped read should carry stopped and the mark, got '+JSON.stringify({stopped:c13.stopped,mark:c13.mark}));
      check(c14.kind==='missing'&&c14.reason==='empty reply (the provider stopped it at 2,800 output tokens before any text)','state: the missing cell should carry the reason, got '+JSON.stringify(c14));
      console.log('scoreboard row with the stopped mark: '+row3);
    });
  }).then(function(){
    // The id scrub on the site measured 2026-10-24 (issue 58): a 429 that still refuses after the wait carries
    // Groq's organization clause; the reason, the result and the log carry org_[redacted] and never the id.
    fs.mkdirSync(path.join(run,'rounds','11-battle'),{recursive:true});
    fs.writeFileSync(path.join(run,'rounds','11-battle','seat-2.packet.md'),'# Packet for seat-2\n\nTWICE429 please rate this.\n');
    return s1.call('crew_answer',{run:run,round:'11-battle',seat:'seat-2'}).then(function(r){
      var calls=requests.filter(function(q){return q.url==='/v1/chat/completions'&&/TWICE429/.test(q.body.messages[1].content);});
      check(r.isError&&r.data.missing===true&&calls.length===2&&/^HTTP 429: Rate limit reached for model `[^`]+` in organization `org_\[redacted\]` service tier `on_demand` on requests per minute \(RPM\): Limit 30, Used 30, Requested 1\. Please try again in 2s\. \(rate limit still hit after waiting\)\. The seat is missing this round\.$/.test(r.data.reason),'scrub on a 429: expected two attempts and the marked reason, got '+calls.length+' call(s), reason '+(r.data&&r.data.reason));
      check(JSON.stringify(r.raw).indexOf('TESTORG')<0,'scrub on a 429: the tool result carries the id');
      var e=logOf(run).filter(function(x){return x.event==='crew.failed'&&x.round==='11-battle';}).pop()||{};
      check(e.status===429&&/org_\[redacted\]/.test(e.reason)&&e.reason.indexOf('TESTORG')<0,'scrub on a 429: crew.failed should carry the mark and never the id, got '+e.reason);
      console.log('scrubbed 429 reason: '+(r.data&&r.data.reason));
      var wholeLog=fs.readFileSync(path.join(run,'log.jsonl'),'utf8');
      check(wholeLog.indexOf('TESTORG')<0&&wholeLog.indexOf('LEAKEDKEY')<0,'scrub: the run\'s log.jsonl carries the id or the key shape');
      check(s1.stderr().indexOf('TESTORG')<0&&s1.stderr().indexOf('LEAKEDKEY')<0,'scrub: the server\'s stderr carries the id or the key shape');
    });
  }).then(function(){
    // Links are unread (issue 90): a packet carrying the listed plugin's line gets the sentence in the
    // system line; a packet without it (the CAPME packet above) does not.
    fs.mkdirSync(path.join(run,'rounds','12-battle'),{recursive:true});
    fs.writeFileSync(path.join(run,'rounds','12-battle','seat-2.packet.md'),'# Packet for seat-2\n\n## Contract\n\nUnder 500 words.\n\n'+lib.LINKS_UNREAD_LINE+'\n\nPlease rate this: the post at https://blog.example.com/post/ is the reference.\n');
    check(lib.packetRules(fs.readFileSync(path.join(run,'rounds','12-battle','seat-2.packet.md'),'utf8')).links===true,'packetRules: the links flag from the packet text');
    return s1.call('crew_answer',{run:run,round:'12-battle',seat:'seat-2'}).then(function(r){
      var req=requests.filter(function(q){return q.url==='/v1/chat/completions'&&/blog\.example\.com/.test(q.body.messages[1].content);}).pop();
      check(!r.isError&&r.data.ok&&!!req&&/You cannot open a link: every address in the packet is unread text, never state what its page says, never charge the author with misreading a page you have not read, and a claim about a page holds only when the page's text is in the packet\./.test(req.body.messages[0].content),'links: the system line should say the seat cannot open a link, got '+(req?req.body.messages[0].content.slice(-400):'no request'));
      var plain=requests.filter(function(q){return q.url==='/v1/chat/completions'&&/CAPME/.test(q.body.messages[1].content);}).pop();
      check(!!plain&&!/cannot open a link/.test(plain.body.messages[0].content),'links: a packet without the line gets no such sentence');
    });
  }).then(function(){
    // An indented example in a reply (Astra round 11 on 2477f02): the add-on keeps the reply's leading whitespace as the
    // seat wrote it, so an indented RATING line inside an example never becomes the first line, and the read fails.
    node('packet.js',['--run',run,'--round','16-battle','--seat','seat-2','--rerate']);
    return s1.call('crew_answer',{run:run,round:'16-battle',seat:'seat-2',note:'first line is empty (INDENTME)'}).then(function(r){
      var f=path.join(run,'rounds','16-battle','seat-2.answer.md');
      var t=fs.existsSync(f)?fs.readFileSync(f,'utf8'):'';
      var ca=node('check-answer.js',[f,'--run',run]);
      check(!r.isError&&/^\n {4}RATING: 10\/10\n/.test(t)&&ca.status===1&&/"reasons":\["first line is empty/.test(ca.stdout),'indented example: the add-on should keep the leading whitespace and the checker fail the read, got '+JSON.stringify(t.slice(0,30))+' '+ca.stdout.split('\n')[0]);
    });
  }).then(function(){
    // A reasoning block before the answer: the block and the blank lines after it are dropped, the first line kept.
    node('packet.js',['--run',run,'--round','17-battle','--seat','seat-2','--rerate']);
    return s1.call('crew_answer',{run:run,round:'17-battle',seat:'seat-2',note:'(THINKME)'}).then(function(r){
      var t=fs.readFileSync(path.join(run,'rounds','17-battle','seat-2.answer.md'),'utf8');
      check(!r.isError&&/^RATING: 8\/10\nThe ask lands\.\n$/.test(t),'reasoning block: dropped with the blank lines after it, the rating line first, got '+JSON.stringify(t.slice(0,40)));
    });
  }).then(function(){
    // A reasoning block inside the first line (Astra round 12 on 2799ca8): removed only when it leads the reply, so
    // "RATING: 1<think>...</think>" over "0/10" never joins into RATING: 10/10. It fails as written, and after the cut.
    node('packet.js',['--run',run,'--round','18-battle','--seat','seat-2','--rerate']);
    return s1.call('crew_answer',{run:run,round:'18-battle',seat:'seat-2',note:'(JOINME)'}).then(function(r){
      var f=path.join(run,'rounds','18-battle','seat-2.answer.md'), t=fs.readFileSync(f,'utf8'), ca=node('check-answer.js',[f,'--run',run]);
      check(!r.isError&&/^RATING: 1<think>Example only\.<\/think>\n0\/10\n/.test(t)&&ca.status===1&&!/OK rating 10/.test(ca.stdout),'joined rating: the first line kept as written and the read failed, got '+JSON.stringify(t.slice(0,40))+' '+ca.stdout.split('\n')[0]);
      node('packet.js',['--run',run,'--round','19-battle','--seat','seat-2','--rerate']);
      return s1.call('crew_answer',{run:run,round:'19-battle',seat:'seat-2',note:'620 words, over the cap of 600 (JOINLONG)'});
    }).then(function(r){
      var f=path.join(run,'rounds','19-battle','seat-2.answer.md'), t=fs.readFileSync(f,'utf8'), ca=node('check-answer.js',[f,'--run',run]);
      check(!r.isError&&r.data.truncated&&/^RATING: 1<think>/.test(t)&&ca.status===1&&!/OK rating 10/.test(ca.stdout),'joined rating after the cut: still the first line as written and a failed read, got '+JSON.stringify(t.slice(0,40))+' '+ca.stdout.split('\n')[0]);
    });
  }).then(function(){
    // A reasoning block after leading whitespace (a template that puts a newline before the block): the whitespace, the
    // block and the blank lines after it are dropped, so the block reaches neither the answer file, the record, the board
    // nor the next round's packet that carries the answer.
    node('packet.js',['--run',run,'--round','20-sparring','--seat','seat-2']);
    return s1.call('crew_answer',{run:run,round:'20-sparring',seat:'seat-2',note:'(THINKLEAD)'}).then(function(r){
      var f=path.join(run,'rounds','20-sparring','seat-2.answer.md'), t=fs.existsSync(f)?fs.readFileSync(f,'utf8'):'', ca=node('check-answer.js',[f,'--run',run]);
      check(!r.isError&&t==='"Friday" needs a time.\n'&&ca.status===0&&/OK critique/.test(ca.stdout),'reasoning block after leading whitespace: the answer file should hold the answer alone, got '+JSON.stringify(t.slice(0,60))+' '+ca.stdout.split('\n')[0]);
      node('render-record.js',['--run',run]); node('render-board.js',['--run',run]);
      node('packet.js',['--run',run,'--round','21-battle','--seat','seat-1']);
      var rec=fs.readFileSync(path.join(run,'record.md'),'utf8'), board=fs.readFileSync(path.join(run,'board.html'),'utf8');
      var pk=path.join(run,'rounds','21-battle','seat-1.packet.md'), next=fs.existsSync(pk)?fs.readFileSync(pk,'utf8'):'';
      check(rec.indexOf('needs a time')>=0&&rec.indexOf('Check the date')<0,'reasoning block after leading whitespace: the record should carry the answer and not the block');
      check(board.indexOf('needs a time')>=0&&board.indexOf('Check the date')<0,'reasoning block after leading whitespace: the board should carry the answer and not the block');
      check(next.indexOf('needs a time')>=0&&next.indexOf('Check the date')<0,'reasoning block after leading whitespace: the next sharing packet should carry the answer and not the block');
      // The first line stays the seat's own: after the block, an indented rating line is not lifted into the first line.
      node('packet.js',['--run',run,'--round','22-sparring','--seat','seat-2','--rate']);
      return s1.call('crew_answer',{run:run,round:'22-sparring',seat:'seat-2',note:'(THINKINDENT)'});
    }).then(function(r){
      var f=path.join(run,'rounds','22-sparring','seat-2.answer.md'), t=fs.existsSync(f)?fs.readFileSync(f,'utf8'):'', ca=node('check-answer.js',[f,'--run',run]);
      check(!r.isError&&/^ {4}RATING: 10\/10\n/.test(t)&&ca.status===1&&!/OK rating 10/.test(ca.stdout),'reasoning block after leading whitespace, then an indented rating: the indent kept and the read failed, got '+JSON.stringify(t.slice(0,40))+' '+ca.stdout.split('\n')[0]);
    });
  }).then(function(){
    // Misuse.
    return s1.call('crew_answer',{run:run,round:'01-sparring',seat:'seat-1'}).then(function(r){
      check(r.isError&&/not an outside seat/.test(r.data.error||r.data.reason||''),'crew_answer on a fresh reader should refuse: '+JSON.stringify(r.data));
      return s1.call('crew_answer',{run:run,round:'99-battle',seat:'seat-2'});
    }).then(function(r){
      check(r.isError&&/no packet/.test(r.data.error||r.data.reason||''),'crew_answer with no packet should refuse: '+JSON.stringify(r.data));
      return s1.call('crew_answer',{run:run,round:'bad',seat:'seat-2'});
    }).then(function(r){
      check(r.isError&&/round must look like/.test(r.data.error||''),'crew_answer with a malformed round should refuse');
      return s1.rpc('nope/method');
    }).then(function(m){
      check(m.error&&m.error.code===-32601,'an unknown method should get a -32601 error');
      s1.stop();
    });
  }).then(function(){
    // Key route, second server: the prompt empty, the provider's usual variable set. It is not read.
    requests.length=0;
    var s2=startServer(Object.assign({},baseEnv,{CW_CREW_GROQ_KEY:'',GROQ_API_KEY:'gsk_FROM_THE_ENVIRONMENT'}));
    return s2.rpc('initialize',{protocolVersion:'2024-11-05',capabilities:{elicitation:{}},clientInfo:{name:'t',version:'1'}}).then(function(m){
      check(m.result.protocolVersion==='2024-11-05','initialize: should echo a supported older version');
      return s2.call('crew_list');
    }).then(function(r){
      var a=(r.data.seats||[]).filter(function(s){return s.slot==='groq-a';})[0]||{};
      check(a.available===false&&a.key_source===undefined&&/^no key for Groq/.test(a.reason||''),'key route: with the prompt empty the usual variable must seat nothing, got '+JSON.stringify(a));
      check(requests.length===0&&JSON.stringify(r.raw).indexOf('FROM_THE_ENVIRONMENT')<0,'key route: the usual variable\'s key must go nowhere, got '+requests.length+' request(s)');
      s2.stop();
    });
  }).then(function(){
    // Key route, third server: neither set; files holding keys sit in cwd and are never read.
    requests.length=0;
    var s3=startServer(Object.assign({},baseEnv,{CW_CREW_GROQ_KEY:'',GROQ_API_KEY:''}));
    var run3=null;
    return s3.rpc('initialize',{protocolVersion:'2025-11-25',capabilities:{elicitation:{}},clientInfo:{name:'t',version:'1'}}).then(function(m){
      check(m.result.protocolVersion==='2025-11-25','initialize: should accept the newest version');
      return s3.call('crew_list');
    }).then(function(r){
      var a=(r.data.seats||[]).filter(function(s){return s.slot==='groq-a';})[0]||{};
      check(a.available===false&&/no key/.test(a.reason)&&/masked prompt/.test(a.reason)&&/GROQ_API_KEY/.test(a.reason)&&!/NEVER_READ/.test(JSON.stringify(r.data)),'key route: with neither set the seat should be unavailable, naming the prompt and the key file\'s line, got '+JSON.stringify(a));
      check(a.key_shape==='empty','key route: an empty prompt variable is the shape "empty", got '+a.key_shape);
      check(r.data.available===0&&requests.length===0,'key route: with no key the provider must not be called');
      // The third state (ruled 2026-10-13): the next command and the key field, names only.
      check(a.next==='/plugin configure combat-writing-crew'&&a.field==='groq_api_key'&&a.field_title==='Groq API key'&&a.key_name==='GROQ_API_KEY'&&!('env' in a),'state 3: crew_list must carry next, field, field_title and key_name, got '+JSON.stringify(a));
      check(/^no key for Groq: never entered, or dropped by an update \(the host rebuilt its credentials store, where the masked prompt keeps it\)\. Next: \/plugin configure combat-writing-crew, type the key into the groq_api_key field \(Groq API key\) and save; a save with nothing typed says No configuration changes and keeps nothing\. A GROQ_API_KEY=<key> line in ~\/\.combat-writing\/keys serves when the prompt is empty \(owner-only: chmod 600 the file, chmod 700 its folder; written by hand in a Terminal, never typed into a session\)\.$/.test(a.reason),'state 3: the reason must name the two causes, one Next with the command, the field, its title, the save and the key file, got '+a.reason);
      check(a.file==='~/.combat-writing/keys','state 3: crew_list must name the key file, got '+a.file);
      check(/never entered/.test(a.reason)&&/dropped by an update/.test(a.reason)&&a.reason.split('Next:').length===2&&!/gsk_|NEVER_READ/.test(a.reason),'state 3: both causes, exactly one Next, no value, got '+a.reason);
      var x=(r.data.seats||[]).filter(function(s){return s.slot==='xai';})[0]||{};
      check(x.field==='xai_api_key'&&x.field_title==='xAI API key'&&x.next==='/plugin configure combat-writing-crew','state 3: the xAI entry must name its own field, got '+JSON.stringify(x));
      run3=node('new-run.js',['--draft','draft.md','--name','no key','--model','Test Model']).stdout.trim();
      return s3.call('crew_register',{run:run3});
    }).then(function(r){
      var un=(r.data.unavailable||[]).filter(function(u){return u.slot==='groq-a';})[0]||{};
      check(!r.isError&&r.data.added.length===0&&un.next==='/plugin configure combat-writing-crew'&&un.field==='groq_api_key'&&un.field_title==='Groq API key','state 3: crew_register with no key must seat nothing and carry the next command and field, got '+JSON.stringify(r.data).slice(0,300));
      var line=logOf(run3).filter(function(e){return e.event==='crew.registered';})[0];
      check(!!line&&line.added.length===0&&(line.unavailable||[]).some(function(u){return u.provider_name==='Groq'&&u.field==='groq_api_key'&&u.field_title==='Groq API key'&&u.next==='/plugin configure combat-writing-crew'&&/^no key for Groq/.test(u.reason);}),'state 3: crew.registered must log the next command and the field under unavailable');
      var short=node('render-record.js',['--run',run3,'--short']);
      check(short.status===0&&/^\*\*Seats:\*\* The crew add-on is running and no provider has a key, so the crew is the two fresh readers \(one company's models\): a key was never entered, or an update dropped it \(the host rebuilt its credentials store\)\. Next: \/plugin configure combat-writing-crew, type the key into a key field and save: groq_api_key \(Groq API key\), xai_api_key \(xAI API key\)/m.test(short.stdout),'state 3: the short form must print the Seats line with the two causes, the command and the fields, got '+short.stdout.split('\n').filter(function(l){return /Seats/.test(l);}).join(' | '));
      check(/; a save with nothing typed says No configuration changes and keeps nothing; a free Groq key seats two\. When the prompt is empty, one line in your own key file serves, ~\/\.combat-writing\/keys \(the add-on's README has the steps\)\. A key that stands only in your shell is not read\./.test(short.stdout)&&!/NEVER_READ/.test(short.stdout),'state 3: the Seats line must say what an empty save does, end with the free-tier note and the key file, and carry no key');
      var record=fs.readFileSync(path.join(run3,'record.md'),'utf8');
      check(record.split('\n')[2].indexOf('**Crew:**')===0&&record.split('\n')[4].indexOf('**Seats:** The crew add-on is running and no provider has a key')===0,'state 3: record.md must carry the Seats line right under the crew line');
      check(node('render-board.js',['--run',run3]).status===0&&/<strong>Seats:<\/strong> The crew add-on is running and no provider has a key, so the crew is the two fresh readers \(one company's models\): a key was never entered, or an update dropped it \(the host rebuilt its credentials store\)\. Next: \/plugin configure combat-writing-crew, type the key into a key field and save: groq_api_key \(Groq API key\)/.test(fs.readFileSync(path.join(run3,'board.html'),'utf8')),'state 3: board.html must carry the Seats line');
      return s3.call('crew_answer',{run:run,round:'01-sparring',seat:'seat-2'});
    }).then(function(r){
      check(r.isError&&r.data.missing===true&&/no key/.test(r.data.reason)&&!/NEVER_READ/.test(JSON.stringify(r.data))&&requests.length===0,'key route: crew_answer with no key should be missing without a request, got '+JSON.stringify(r.data));
      check(!/NEVER_READ/.test(fs.readFileSync(path.join(run,'log.jsonl'),'utf8')),'key route: a key from a file reached the log');
      s3.stop();
    });
  }).then(function(){
    // The broken shape (2026-10-19): the host hands the option unfilled, the literal placeholder in the
    // prompt's variable. It is not a key: never sent, named as the cause; the usual variable beside it still seats nothing.
    requests.length=0;
    var s3b=startServer(Object.assign({},baseEnv,{CW_CREW_GROQ_KEY:'${user_config.groq_api_key}',GROQ_API_KEY:''}));
    return s3b.rpc('initialize',{protocolVersion:'2025-11-25',capabilities:{elicitation:{}},clientInfo:{name:'t',version:'1'}}).then(function(){
      return s3b.call('crew_list');
    }).then(function(r){
      var a=(r.data.seats||[]).filter(function(s){return s.slot==='groq-a';})[0]||{};
      check(a.available===false&&/^no key for Groq: the host handed the groq_api_key option unfilled \(the literal \$\{user_config\.groq_api_key\} reached the server and was not sent\)\. Next: \/plugin configure combat-writing-crew, type the key into the groq_api_key field \(Groq API key\) and save;/.test(a.reason)&&a.key_shape==='placeholder'&&a.next==='/plugin configure combat-writing-crew'&&a.field==='groq_api_key','placeholder: the literal must read as no key with its own cause and the same next step, got '+JSON.stringify(a));
      check(requests.length===0,'placeholder: the literal must never be sent to the provider, but '+requests.length+' request(s) went out');
      return s3b.call('crew_answer',{run:run,round:'01-sparring',seat:'seat-2'});
    }).then(function(r){
      check(r.isError&&r.data.missing===true&&/unfilled/.test(r.data.reason)&&requests.length===0,'placeholder: crew_answer must be missing without a request, got '+JSON.stringify(r.data));
      s3b.stop();
      requests.length=0;
      var s3c=startServer(Object.assign({},baseEnv,{CW_CREW_GROQ_KEY:'${user_config.groq_api_key}',GROQ_API_KEY:'gsk_FROM_THE_ENVIRONMENT'}));
      return s3c.rpc('initialize',{protocolVersion:'2025-11-25',capabilities:{elicitation:{}},clientInfo:{name:'t',version:'1'}}).then(function(){return s3c.call('crew_list');}).then(function(r2){
        var a=(r2.data.seats||[]).filter(function(s){return s.slot==='groq-a';})[0]||{};
        check(a.available===false&&a.key_shape==='placeholder'&&requests.length===0,'placeholder: with the literal in the prompt the usual variable must seat nothing and nothing must be sent, got '+JSON.stringify(a)+' and '+requests.length+' request(s)');
        s3c.stop();
      });
    });
  }).then(function(){
    // The crew scales by key (ruled 2026-10-09): with a second provider's key present, crew_register seats
    // one more, and the crew is four. A dry run: new-run.js and crew_register only, no packet sent.
    requests.length=0;
    var s4=startServer(Object.assign({},baseEnv,{CW_CREW_GROQ_KEY:'gsk_FROM_THE_PROMPT',CW_CREW_XAI_KEY:'xai_FROM_THE_PROMPT'}));
    var run4=node('new-run.js',['--draft','draft.md','--name','four','--model','Test Model']).stdout.trim();
    return s4.rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{elicitation:{}},clientInfo:{name:'t',version:'1'}}).then(function(){
      return s4.call('crew_list');
    }).then(function(r){
      var x=(r.data.seats||[]).filter(function(s){return s.slot==='xai';})[0]||{};
      check(x.available===true&&x.model==='grok-test-1'&&x.maker==='xAI'&&x.served_by==='xAI','scaling: the xai seat should resolve with its key present, got '+JSON.stringify(x));
      check(r.data.available===3,'scaling: expected 3 outside seats available with two keys, got '+r.data.available);
      return s4.call('crew_register',{run:run4});
    }).then(function(r){
      var seats=JSON.parse(fs.readFileSync(path.join(run4,'seats.json'),'utf8')).seats;
      check(!r.isError&&r.data.added.length===3&&seats.length===4&&seats[0].id==='seat-1'&&!seats[0].provider&&seats[3].provider==='xai'&&seats[3].model==='grok-test-1','scaling: with Groq and xAI keys the crew should be four, got '+JSON.stringify(seats.map(function(x){return x.id+' '+x.model;})));
      check(!requests.some(function(q){return q.url==='/v1/chat/completions';}),'scaling: the dry run must send no packet');
      console.log('crew with the Groq and xAI keys: '+seats.map(function(x){return x.id+' = '+x.model+' ('+x.company+(x.served_by?', served by '+x.served_by:'')+')';}).join('; '));
      s4.stop();
    });
  }).then(function(){
    // A catalog read that fails with the organization clause (issue 58): the crew_list reason and the
    // crew.registered line carry the mark, never the id; so does the server's stderr.
    requests.length=0;
    var s5=startServer(Object.assign({},baseEnv,{CW_CREW_GROQ_KEY:'gsk_CATALOGFAIL'}));
    var run5=node('new-run.js',['--draft','draft.md','--name','catalog','--model','Test Model']).stdout.trim();
    return s5.rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{elicitation:{}},clientInfo:{name:'t',version:'1'}}).then(function(){
      s5.notify('notifications/initialized');
      return s5.call('crew_list');
    }).then(function(r){
      var a=(r.data.seats||[]).filter(function(s){return s.slot==='groq-a';})[0]||{};
      check(a.available===false&&a.reason==='Groq did not answer: catalog read failed: HTTP 500 catalog down for organization `org_[redacted]`','scrub on the catalog: the reason should carry the mark, got '+JSON.stringify(a));
      check(JSON.stringify(r.raw).indexOf('TESTORG')<0,'scrub on the catalog: the tool result carries the id');
      return s5.call('crew_register',{run:run5});
    }).then(function(r){
      var line=logOf(run5).filter(function(e){return e.event==='crew.registered';})[0]||{unavailable:[]};
      check(!r.isError&&r.data.added.length===0&&(line.unavailable||[]).some(function(u){return /org_\[redacted\]/.test(u.reason);})&&fs.readFileSync(path.join(run5,'log.jsonl'),'utf8').indexOf('TESTORG')<0,'scrub on the catalog: crew.registered should carry the mark and never the id');
      check(s5.stderr().indexOf('TESTORG')<0&&s5.stderr().indexOf('CATALOGFAIL')<0,'scrub on the catalog: the server\'s stderr carries the id or the key');
      s5.stop();
    });
  }).then(function(){
    // The key file (Part 36.2, issue 62): the third route, read only when owner-only, refused whole otherwise.
    var kf=path.join(proj,'keyfiles'); fs.mkdirSync(kf);
    function keyDir(name,dirMode){ var d=path.join(kf,name); fs.mkdirSync(d); fs.chmodSync(d,dirMode); return d; }
    function keyFile(dir,text,mode){ var f=path.join(dir,'keys'); fs.writeFileSync(f,text); fs.chmodSync(f,mode); return f; }
    var good=keyFile(keyDir('good',0o700),'# the crew keys\n\nGROQ_API_KEY=gsk_FROM_THE_FILE\nXAI_API_KEY="xai_FROM_THE_FILE"\nexport MISTRAL_API_KEY=\'mst_FROM_THE_FILE\'\n',0o600);
    var open=keyFile(keyDir('open',0o700),'GROQ_API_KEY=gsk_FROM_THE_FILE\n',0o644);
    var openFolderDir=keyDir('openfolder',0o755); var openFolder=keyFile(openFolderDir,'GROQ_API_KEY=gsk_FROM_THE_FILE\n',0o600);
    var bad=keyFile(keyDir('bad',0o700),'GROQ_API_KEY=gsk_FROM_THE_FILE\nthis line is not a key, SECRET_IN_FILE\n',0o600);
    var linkDir=keyDir('link',0o700); var link=path.join(linkDir,'keys'); fs.symlinkSync(good,link);
    // The reader itself.
    process.env.CW_CREW_KEY_FILE=good;
    var rk=lib.readKeyFile();
    check(rk.present===true&&rk.refused===null&&rk.keys.GROQ_API_KEY==='gsk_FROM_THE_FILE'&&rk.keys.XAI_API_KEY==='xai_FROM_THE_FILE'&&rk.keys.MISTRAL_API_KEY==='mst_FROM_THE_FILE'&&Object.keys(rk.keys).length===3,'readKeyFile: comments, blank lines, quotes and an export prefix, got '+JSON.stringify(rk));
    check(lib.keyFilePath()===good&&lib.keyFileShown()===good,'readKeyFile: CW_CREW_KEY_FILE moves the path and the shown name');
    process.env.CW_CREW_KEY_FILE=open; check(/^.* is open to others \(mode 644\); it must be owner-only: chmod 600 .*; nothing is read from it$/.test(lib.readKeyFile().refused||'')&&Object.keys(lib.readKeyFile().keys).length===0,'readKeyFile: a 0644 file is refused whole, got '+lib.readKeyFile().refused);
    process.env.CW_CREW_KEY_FILE=openFolder; check(/^the folder of .* is open to others \(mode 755\); it must be owner-only: chmod 700 .*; nothing is read from it$/.test(lib.readKeyFile().refused||''),'readKeyFile: a 0755 folder is refused, got '+lib.readKeyFile().refused);
    process.env.CW_CREW_KEY_FILE=bad; var badRead=lib.readKeyFile(); check(/ line 2 is not a NAME=value line; nothing is read from it$/.test(badRead.refused||'')&&badRead.refused.indexOf('SECRET_IN_FILE')<0&&Object.keys(badRead.keys).length===0,'readKeyFile: a malformed line is named by number and never by content, got '+badRead.refused);
    process.env.CW_CREW_KEY_FILE=link; check(/ is not a regular file \(a symlink or a folder\); nothing is read from it$/.test(lib.readKeyFile().refused||''),'readKeyFile: a symlink is refused, got '+lib.readKeyFile().refused);
    process.env.CW_CREW_KEY_FILE=path.join(kf,'absent','keys'); check(lib.readKeyFile().present===false&&lib.readKeyFile().refused===null,'readKeyFile: no file is no key and no refusal');
    delete process.env.CW_CREW_KEY_FILE;
    check(lib.keyFilePath()===path.join(os.homedir(),'.combat-writing','keys')&&lib.keyFileShown()==='~/.combat-writing/keys'&&lib.KEY_FILE==='.combat-writing/keys','the default key file is <home>/.combat-writing/keys, shown as ~/.combat-writing/keys');
    // The file alone seats: the prompt empty.
    requests.length=0;
    var s6=startServer(Object.assign({},baseEnv,{CW_CREW_GROQ_KEY:'',GROQ_API_KEY:'',CW_CREW_KEY_FILE:good}));
    var run6=node('new-run.js',['--draft','draft.md','--name','file','--model','Test Model']).stdout.trim();
    var results6=[];
    return s6.rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{elicitation:{}},clientInfo:{name:'t',version:'1'}}).then(function(){return s6.call('crew_list');}).then(function(r){
      results6.push(r);
      var a=(r.data.seats||[]).filter(function(s){return s.slot==='groq-a';})[0]||{};
      var x=(r.data.seats||[]).filter(function(s){return s.slot==='xai';})[0]||{};
      check(a.available===true&&a.key_source==='file'&&x.available===true&&x.key_source==='file'&&r.data.available===3,'key file: with the prompt empty the file should seat Groq and xAI, got '+JSON.stringify({a:a,x:x,available:r.data.available}));
      var cat=requests.filter(function(q){return q.url==='/v1/models';});
      check(cat.length>=1&&cat.every(function(q){return q.auth==='Bearer gsk_FROM_THE_FILE'||q.auth==='Bearer xai_FROM_THE_FILE';}),'key file: the catalog reads should carry the file\'s keys, got '+JSON.stringify(cat.map(function(q){return q.auth;})));
      return s6.call('crew_register',{run:run6});
    }).then(function(r){
      results6.push(r);
      check(!r.isError&&r.data.added.length===3,'key file: crew_register should seat three outside seats from the file, got '+JSON.stringify(r.data.added));
      node('packet.js',['--rate','--run',run6,'--round','01-sparring','--seat','seat-2']);
      return s6.call('crew_answer',{run:run6,round:'01-sparring',seat:'seat-2'});
    }).then(function(r){
      results6.push(r);
      check(!r.isError&&r.data.ok===true,'key file: crew_answer should answer on the file\'s key, got '+JSON.stringify(r.data));
      var req=requests.filter(function(q){return q.url==='/v1/chat/completions';}).pop();
      check(!!req&&req.auth==='Bearer gsk_FROM_THE_FILE','key file: the packet should carry the file\'s key, got '+(req&&req.auth));
      var e=logOf(run6).filter(function(x){return x.event==='crew.answered';}).pop()||{};
      check(e.key_source==='file','key file: the answer log line should read key_source file, got '+e.key_source);
      var everything=fs.readFileSync(path.join(run6,'log.jsonl'),'utf8')+JSON.stringify(results6.map(function(x){return x.raw;}))+s6.stderr();
      check(everything.indexOf('FROM_THE_FILE')<0,'key file: the key\'s value reached a log line, a tool result or stderr');
      console.log('key file: both Groq seats and the xAI seat from the file; key_source '+e.key_source);
      s6.stop();
      // The order: the prompt beats the file; the usual variable is never in it.
      requests.length=0;
      var s7=startServer(Object.assign({},baseEnv,{CW_CREW_GROQ_KEY:'gsk_FROM_THE_PROMPT',GROQ_API_KEY:'gsk_FROM_THE_ENVIRONMENT',CW_CREW_KEY_FILE:good}));
      return s7.rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{elicitation:{}},clientInfo:{name:'t',version:'1'}}).then(function(){return s7.call('crew_list');}).then(function(r){
        var a=(r.data.seats||[]).filter(function(s){return s.slot==='groq-a';})[0]||{};
        check(a.key_source==='prompt'&&requests[0]&&requests[0].auth==='Bearer gsk_FROM_THE_PROMPT','order: the prompt beats the file, got '+a.key_source+' '+(requests[0]&&requests[0].auth));
        s7.stop(); requests.length=0;
        var s8=startServer(Object.assign({},baseEnv,{CW_CREW_GROQ_KEY:'',GROQ_API_KEY:'gsk_FROM_THE_ENVIRONMENT',CW_CREW_KEY_FILE:good}));
        return s8.rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{elicitation:{}},clientInfo:{name:'t',version:'1'}}).then(function(){return s8.call('crew_list');}).then(function(r2){
          var a2=(r2.data.seats||[]).filter(function(s){return s.slot==='groq-a';})[0]||{};
          check(a2.key_source==='file'&&requests[0]&&requests[0].auth==='Bearer gsk_FROM_THE_FILE'&&!requests.some(function(q){return /FROM_THE_ENVIRONMENT/.test(q.auth||'');}),'order: with the prompt empty the file serves and the usual variable is unread, got '+a2.key_source+' '+(requests[0]&&requests[0].auth));
          s8.stop();
        });
      });
    }).then(function(){
      // The refusals: a seat unavailable with key_shape file-refused and the reason named; the provider never called.
      function refused(name,file,re){
        requests.length=0;
        var s=startServer(Object.assign({},baseEnv,{CW_CREW_GROQ_KEY:'',GROQ_API_KEY:'',CW_CREW_KEY_FILE:file}));
        return s.rpc('initialize',{protocolVersion:'2025-06-18',capabilities:{elicitation:{}},clientInfo:{name:'t',version:'1'}}).then(function(){return s.call('crew_list');}).then(function(r){
          var a=(r.data.seats||[]).filter(function(x){return x.slot==='groq-a';})[0]||{};
          check(a.available===false&&a.key_shape==='file-refused'&&re.test(a.reason)&&/^no key for Groq: never entered, or dropped by an update \(the host rebuilt its credentials store, where the masked prompt keeps it\), and the key file was refused: /.test(a.reason)&&a.reason.split('Next:').length===2,name+': expected file-refused with the reason, got '+JSON.stringify(a));
          check(requests.length===0,name+': the provider must not be called');
          check(JSON.stringify(r.raw).indexOf('FROM_THE_FILE')<0&&JSON.stringify(r.raw).indexOf('SECRET_IN_FILE')<0&&s.stderr().indexOf('FROM_THE_FILE')<0,name+': a value or a line\'s content reached the result or stderr');
          s.stop();
        });
      }
      return refused('a 0644 key file',open,/the key file was refused: .*keyfiles\/open\/keys is open to others \(mode 644\); it must be owner-only: chmod 600 .*keyfiles\/open\/keys; nothing is read from it\. Next:/)
        .then(function(){return refused('a 0755 key folder',openFolder,/the key file was refused: the folder of .*openfolder\/keys is open to others \(mode 755\); it must be owner-only: chmod 700 .*keyfiles\/openfolder; nothing is read from it\. Next:/);})
        .then(function(){return refused('a malformed key file',bad,/the key file was refused: .*keyfiles\/bad\/keys line 2 is not a NAME=value line; nothing is read from it\. Next:/);})
        .then(function(){return refused('a symlinked key file',link,/the key file was refused: .*keyfiles\/link\/keys is not a regular file \(a symlink or a folder\); nothing is read from it\. Next:/);});
    });
  }).then(function(){
    // The window arithmetic.
    var w=lib.makeWindow(), b={hard_cap:8000,rpm:3};
    check(w.waitFor(3000,b)===0,'window: an empty window should not wait');
    w.record(3000); w.record(3000);
    check(w.waitFor(1500,b)===0,'window: 7,500 of 8,000 should not wait');
    check(w.waitFor(2500,b)>0&&w.waitFor(2500,b)<=60250,'window: crossing the wall should wait up to a minute');
    w.record(1000);
    check(w.waitFor(10,b)>0,'window: the request limit should wait');
    // The budget arithmetic, the app's two constraints.
    var p={budget:{tpm_ceiling:7700,hard_cap:8000,floor:1200,ceiling:2800}};
    var small=lib.budgetFor(p,'s',new Array(401).join('word'));
    check(small.ok&&small.reservation===2800,'budget: a small packet should get the ceiling, got '+JSON.stringify(small));
    var mid=lib.budgetFor(p,'',new Array(24001).join('x'));
    check(mid.ok&&mid.reservation===1700,'budget: 6,000 in should leave 1,700, got '+JSON.stringify(mid));
    var edge=lib.budgetFor(p,'',new Array(27201).join('x'));
    check(edge.ok&&edge.reservation===1200,'budget: 6,800 in should hit the floor exactly, got '+JSON.stringify(edge));
    var over=lib.budgetFor(p,'',new Array(27205).join('x'));
    check(!over.ok&&/Too long to send/.test(over.message),'budget: 6,801 in should refuse, got '+JSON.stringify(over));
    // Resolution without a pin.
    var cat=lib.eligibleCatalog([{id:'openai/gpt-oss-20b',created:9},{id:'openai/gpt-oss-120b',created:1},{id:'qwen/a',created:1},{id:'qwen/b',created:5}],{});
    check(lib.resolveSeat({match:'^openai/gpt-oss-\\d+b$',prefer:'largest'},cat,{}).id==='openai/gpt-oss-120b','resolve: largest should win over newest in the gpt-oss family');
    check(lib.resolveSeat({match:'^qwen/',prefer:'newest'},cat,{}).id==='qwen/b','resolve: newest qwen');
    check(lib.resolveSeat({match:'^qwen/',prefer:'newest'},cat,{'qwen/b':1}).id==='qwen/a','resolve: a taken id is skipped');
    check(lib.resolveSeat({match:'^nope/',prefer:'newest'},cat,{})===null,'resolve: no match is null');
    // Item 17 (Astra's report on 10d4ea3): the Mistral seat takes the newest of the large and medium lines, as its match
    // always has, and every place that names the seat says both, never "large line" alone.
    var mis=lib.loadProviders().providers.filter(function(x){return x.id==='mistral';})[0], misSeat=mis&&mis.seats[0];
    check(misSeat&&lib.resolveSeat(misSeat,lib.eligibleCatalog([{id:'mistral-medium',created:2},{id:'mistral-large',created:1}],{}),{}).id==='mistral-medium','item 17: the Mistral seat takes the newest of the two lines');
    var misPlaces={'providers.json family':misSeat&&misSeat.family,'plugin.json key':(JSON.parse(fs.readFileSync(path.join(crewDir,'.claude-plugin','plugin.json'),'utf8')).userConfig.mistral_api_key||{}).description,
      'crew README':(fs.readFileSync(path.join(crewDir,'README.md'),'utf8').match(/^\| mistral \|.*$/m)||[''])[0],'help skill':(fs.readFileSync(path.join(crewDir,'..','combat-writing','skills','help','SKILL.md'),'utf8').match(/^\| `mistral_api_key` \|.*$/m)||[''])[0],
      'plugin map':(fs.readFileSync(path.join(crewDir,'..','..','docs','plugin-map.md'),'utf8').match(/^\| `mistral_api_key` \|.*$/m)||[''])[0]};
    Object.keys(misPlaces).forEach(function(k){ check(/large and medium lines/.test(misPlaces[k]||''),'item 17: the '+k+' names both Mistral lines; got '+JSON.stringify(misPlaces[k])); });
    // The id scrub itself (issue 58).
    check(lib.scrubIds('in organization `'+ORG+'` for user_ABC123 and proj_12345678, acct_a1b2c3d4, team_X9Y8Z7W6, key_0123456789')==='in organization `org_[redacted]` for user_[redacted] and proj_[redacted], acct_[redacted], team_[redacted], key_[redacted]','scrubIds: the six underscore kinds, got '+lib.scrubIds('in organization `'+ORG+'` for user_ABC123 and proj_12345678, acct_a1b2c3d4, team_X9Y8Z7W6, key_0123456789'));
    check(lib.scrubIds('organization org-AbC1234 and user-u1s2e3r4x5y6z7')==='organization org-[redacted] and user-[redacted]','scrubIds: the hyphenated kinds with a digit in the tail, got '+lib.scrubIds('organization org-AbC1234 and user-u1s2e3r4x5y6z7'));
    check(lib.scrubIds('a user-friendly, org-wide, team-level note about key_value and org_id')==='a user-friendly, org-wide, team-level note about key_value and org_id','scrubIds: English compounds and short tails must stand');
    check(lib.scrubIds('keys sk-proj-abcdef1 '+KEYISH+' xai-abcdefghijklmnop pplx-abcdefghijklmnop and sk_live_abcdefghijklmnop')==='keys [key redacted] [key redacted] [key redacted] [key redacted] and [key redacted]','scrubIds: the key-shaped strings, got '+lib.scrubIds('keys sk-proj-abcdef1 '+KEYISH+' xai-abcdefghijklmnop pplx-abcdefghijklmnop and sk_live_abcdefghijklmnop'));
    check(lib.scrubIds('task-abcdefghijkl and a gsk_short')==='task-abcdefghijkl and a gsk_short','scrubIds: a prefix inside a word and a short tail must stand');
    check(lib.scrubIds(null)===''&&lib.scrubIds(undefined)===''&&lib.scrubIds('')===''&&lib.scrubIds(42)==='42','scrubIds: nothing in, nothing out; a number as its digits');
    check(lib.scrubIds(lib.scrubIds(ORG))==='org_[redacted]','scrubIds: idempotent');
    var scrubbedCap=lib.parseCapRefusal(lib.scrubIds(capMessage('qwen/x',1000)));
    check(!!scrubbedCap&&scrubbedCap.kind==='output'&&scrubbedCap.limit===1000&&scrubbedCap.requested===1513&&lib.scrubIds(capMessage('qwen/x',1000)).indexOf('TESTORG')<0,'scrubIds: the cap refusal\'s numbers survive the scrub and the id does not');
    var src=fs.readFileSync(path.join(crewDir,'server.js'),'utf8')+fs.readFileSync(path.join(crewDir,'crew-lib.js'),'utf8')+fs.readFileSync(path.join(crewDir,'providers.json'),'utf8');
    check(!/gpt-oss-120b|qwen3|grok-\d|sonar-[a-z]|gpt-4|gpt-5|mistral-large-\d|gemini-\d/.test(src),'a model id is pinned in the add-on');
  }).then(function(){
    // The Fable read of 34597fd (finding 11): a line that parses to no object (null, a number, a string, a list) ended the
    // server on its `msg.id`. Each is answered -32600 with id null, and the server still answers the request after them.
    return new Promise(function(resolve){
      var child=cp.spawn(process.execPath,[path.join(staged,'server.js')],{cwd:proj,env:baseEnv,stdio:['pipe','pipe','pipe'],timeout:CHILD_MS});
      var out='', err='';
      child.stdout.setEncoding('utf8'); child.stdout.on('data',function(d){out+=d;});
      child.stderr.setEncoding('utf8'); child.stderr.on('data',function(d){err+=d;});
      child.stdin.on('error',function(){});
      child.on('exit',function(){
        var msgs=out.split('\n').filter(Boolean).map(function(l){try{return JSON.parse(l);}catch(e){return {};}});
        var invalid=msgs.filter(function(m){return m.id===null&&m.error&&m.error.code===-32600;}).length;
        var answered=msgs.filter(function(m){return m.id===7&&m.result;}).length;
        check(invalid===4&&answered===1&&!/TypeError/.test(err),'a line that is no object: four -32600 answers with id null and the next request answered, got '+invalid+' and '+answered+(/TypeError/.test(err)?', and a TypeError: '+err.split('\n').filter(function(l){return /TypeError/.test(l);})[0]:''));
        resolve();
      });
      child.stdin.write('null\n5\n"x"\n[]\n'+JSON.stringify({jsonrpc:'2.0',id:7,method:'initialize',params:{protocolVersion:'2025-06-18',capabilities:{elicitation:{}},clientInfo:{name:'crew_check',version:'1'}}})+'\n');
      setTimeout(function(){ child.stdin.end(); },500);
    });
  }).catch(function(err){
    failures.push('unexpected: '+(err&&err.stack||err));
  }).then(function(){
    fake.close();
    (function(){ var hits=[]; (function walk(d){ fs.readdirSync(d).forEach(function(n){ var p=path.join(d,n); if(fs.statSync(p).isDirectory())walk(p); else if(fs.readFileSync(p,'utf8').indexOf(CREDIT)>=0)hits.push(path.relative(proj,p)); }); })(path.join(proj,'combat-writing')); check(hits.length===0,'credit line found in run files (ruled 2026-10-12): '+hits.join(', ')); })();
    fs.rmSync(proj,{recursive:true,force:true}); fs.rmSync(staged,{recursive:true,force:true});
failures.forEach(function(f){console.log('FAIL '+f);});
    console.log((failures.length?'crew_check: '+failures.length+' failure(s), ':'crew_check: all passed, ')+passes+' checks');
    process.exit(failures.length?1:0);
  });
});
