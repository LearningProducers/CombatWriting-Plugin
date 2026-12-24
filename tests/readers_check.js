// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// readers_check.js: two fresh readers by default, the second chair the add-on's, the person's
// pick (Part 87, ruled 2026-11-02, reversing the one-reader rule of 2026-10-09). Decided:
// a first install seats two readers by default, the most capable model and the second most
// capable; once a key for any provider is entered, the second seat goes to that provider's model;
// a person may change a seat by hand; and it is said plainly which company's model a key seats.
//
// Runs the REAL new-run.js, seats.js, packet.js, crew-state.js, render-record.js, render-board.js
// and render-state.js from plugins/combat-writing/scripts in a throwaway project under the OS
// temp folder. Pins:
//   - new-run.js seats seat-1 and seat-2 as fresh readers (no provider field) from --model and
//     --model-2, with the same source note; --readers 1 seats one; --readers 3, --seats and
//     --model-2 with --readers 1 are refused with the rule; run.created carries readers and a
//     crew_note naming two fresh readers and the second chair; no model name in the scripts.
//   - packet.js builds a packet for both readers (seat-2's carries no other seat's answer in a
//     first round) and refuses a third fresh reader with "past the second".
//   - The crew line names both readers, "One company's models"; the Seats line (crew-state.js
//     absent and down, lib.crewStateLines) says "the two fresh readers (one company's models)"
//     on a two-reader run and "one seat" on a one-reader run; the seat key lists both; the
//     board and state.json carry both with fresh_reader true.
//   - seats.js: bare prints the no-pick line; --set seat-2 "<model>" writes
//     combat-writing/seats.json as {"readers": {"seat-2": "<model>"}} and prints the kept line;
//     bare then lists it; --clear drops it; --set seat-3 and --set with no model are refused;
//     lib.readReaderPicks reads it and returns {} for a missing or broken file; nothing logged.
//   - The help's table of keys and seats names every keyed provider in the add-on's
//     providers.json by key field and provider name, and the Ollama model field, so a provider
//     added later cannot be left out; the skills' new-run lines carry --model-2 and --readers 1;
//     the rules skill, the battle and sparring skills say the second chair and the pick.
//   - Docs: CLAUDE.md, both READMEs, the add-on README and the method text say two fresh readers
//     and the second chair; no "one fresh reader plus one seat" sentence survives in them.
//   - Seat-1's default (issue 189, reversing Part 87's default for seat-1 alone): with no pick,
//     seat-1 is on the session's own model: named from --session-model, start: session, its
//     source note saying no model is passed at start; --model for seat-1 is a pick (start:
//     named), and a pick that is the session's own model is no pick; seat-2 from --model-2 is
//     start: named; run.created carries session_model and each seat's start. lib.seatStart reads
//     a record written before the field from its source note. lib.modelsLine names every fresh
//     reader that is not on the session's model, and nothing when all are; an outside seat is
//     never on it. The short form carries the Models line between the crew line and the
//     scoreboard, the record, the board's strip and state.json carry it too.
//   - Seat-2's default (issue 194): the second most capable model the host's agent tool offers,
//     ranked by the host from what it knows of the models and never by the order of the list;
//     when that is the session's own model, no model is passed. The five skills that state the
//     default (battle, sparring, strategy, the rules skill, the help) carry that sentence, and
//     "the second model your agent tool lists" and its variants are gone from every skill, both
//     READMEs, the method text and its mirror, the plugin map and the scripts' printed lines; a
//     --model-2 that is the session's own model is no pick (start: session, no Models line); the
//     crew_note and the three lines seats.js prints say the default the same way.
//   - The new-run line of the three skills offers --model-2 or --readers 1, never both, and the
//     sentence under it says --readers 1 takes no --model-2 (the Fable read of 34597fd, finding 4).
// Run from the repository root:   node tests/readers_check.js
// Exit 0 on pass, 1 on any failure, one line per failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var root=path.resolve(__dirname,'..');
var plugin=path.join(root,'plugins','combat-writing');
var scripts=path.join(plugin,'scripts');
var lib=require(path.join(scripts,'lib.js'));
var failures=[], checks=0;
function check(ok,msg){ checks+=1; if(!ok)failures.push(msg); }
function read(p){ return fs.readFileSync(p,'utf8'); }
var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-readers-'));
function node(script,args,cwd){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:cwd||proj,encoding:'utf8'}); }
function logOf(run){ return read(path.join(run,'log.jsonl')).trim().split('\n').map(function(l){return JSON.parse(l);}); }
fs.writeFileSync(path.join(proj,'draft.md'),'Dear board,\n\nBuy the company. The ask lands in the first line.\n');
fs.writeFileSync(path.join(proj,'brief.md'),'A board letter. No flattery.\n');

// Two fresh readers by default.
var r=node('new-run.js',['--draft','draft.md','--brief','brief.md','--stage','battle','--name','two','--model','Test Model A','--model-2','Test Model B']);
check(r.status===0,'new-run: exit '+r.status+' '+r.stderr.slice(0,120));
var run=r.stdout.trim();
var seats=JSON.parse(read(path.join(run,'seats.json'))).seats;
check(seats.length===2&&seats[0].id==='seat-1'&&seats[1].id==='seat-2','two readers: expected seat-1 and seat-2, got '+JSON.stringify(seats.map(function(s){return s.id;})));
check(!seats[0].provider&&!seats[1].provider&&seats[0].model==='Test Model A'&&seats[1].model==='Test Model B'&&seats[0].company==='Anthropic'&&seats[1].company==='Anthropic','two readers: both fresh, named from --model and --model-2, got '+JSON.stringify(seats));
check(seats[0].source===seats[1].source&&/model named at start/.test(seats[1].source)&&/agent tool offers|the list its agent tool offers/.test(seats[1].source),'two readers: the source note should say the model named at start wins over inherit, got '+seats[1].source);
check(lib.freshReaders(seats).length===2&&lib.isFreshReader(seats[1])&&!lib.isPaddedSeat(seats,seats[1]),'lib: seat-2 is a fresh reader and not padded');
var created=logOf(run)[0];
check(created.event==='run.created'&&created.readers===2&&created.seats.length===2,'run.created: readers 2 and two seats, got '+JSON.stringify({readers:created.readers,seats:created.seats}));
check(/two fresh readers, seat-1 on the session's own model unless a pick names another and seat-2 on the second most capable model the host's agent tool offers, ranked by the host and never by the order of the list, every seat is/.test(created.crew_note)&&/second chair/.test(created.crew_note)&&/never fakes a seat/.test(created.crew_note),'run.created: crew_note should name two fresh readers and the second chair, got '+created.crew_note);
// Unreported second model.
var ru=node('new-run.js',['--draft','draft.md','--stage','battle','--name','unreported','--model','Test Model A']);
var su=JSON.parse(read(path.join(ru.stdout.trim(),'seats.json'))).seats;
check(ru.status===0&&su.length===2&&su[1].model===lib.MODEL_UNREPORTED,'two readers: seat-2 with no --model-2 is model unreported, got '+JSON.stringify(su.map(function(s){return s.model;})));

// Seat-1's default (issue 189): the session's own model, no model passed at start.
var rd=node('new-run.js',['--draft','draft.md','--stage','battle','--name','default','--session-model','Test Session Model','--model-2','Test Model B']);
check(rd.status===0,'default: exit '+rd.status+' '+rd.stderr.slice(0,120));
var runD=rd.stdout.trim();
var sd=JSON.parse(read(path.join(runD,'seats.json'))).seats;
check(sd[0].model==='Test Session Model'&&sd[0].start==='session'&&/no model passed at start/.test(sd[0].source)&&!/model named at start/.test(sd[0].source),'default: seat-1 is on the session\'s model with start session, got '+JSON.stringify(sd[0]));
check(sd[1].model==='Test Model B'&&sd[1].start==='named'&&/model named at start/.test(sd[1].source),'default: seat-2 is named at start from --model-2, got '+JSON.stringify(sd[1]));
var cd=logOf(runD)[0];
check(cd.session_model==='Test Session Model'&&cd.seats[0].start==='session'&&cd.seats[1].start==='named','default: run.created carries session_model and each start, got '+JSON.stringify({m:cd.session_model,s:cd.seats}));
check(lib.seatStart(sd[0])==='session'&&lib.seatStart(sd[1])==='named'&&lib.sessionModelOf(logOf(runD))==='Test Session Model','lib: seatStart and sessionModelOf read the run');
var ML='Not on this session\'s model (Test Session Model): seat-2 on Test Model B.';
check(lib.modelsLine(sd,logOf(runD))===ML,'modelsLine: the default crew names seat-2, got '+lib.modelsLine(sd,logOf(runD)));
var shD=node('render-record.js',['--run',runD,'--short']).stdout.split('\n');
var iCrew=shD.findIndex(function(l){return l.indexOf('**Crew:**')===0;}), iMod=shD.indexOf('**Models:** '+ML), iKey=shD.findIndex(function(l){return l.indexOf('Seat key:')===0;});
check(iCrew===0&&iMod>iCrew&&iMod<iKey,'short form: the Models line sits between the crew line and the seat key, got '+JSON.stringify({crew:iCrew,models:iMod,key:iKey}));
check(read(path.join(runD,'record.md')).indexOf('**Models:** '+ML)>=0,'record: carries the Models line');
node('render-board.js',['--run',runD]);
var bD=read(path.join(runD,'board.html'));
check(bD.indexOf('<p class="round models"><b>Models</b> · '+lib.escapeHtml(ML)+'</p>')>=0&&bD.indexOf('<strong>Models:</strong> '+lib.escapeHtml(ML))>=0,'board: the strip and Run details carry the Models line');
var stD=JSON.parse(node('render-state.js',['--run',runD]).stdout);
check(stD.models_line===ML&&stD.session_model==='Test Session Model'&&stD.seats[0].start==='session'&&stD.seats[1].start==='named','state: models_line, session_model and each start, got '+JSON.stringify({l:stD.models_line,m:stD.session_model}));
// Seat-2 with no model named starts with none passed: the session's own model, start session, no line.
var rn=node('new-run.js',['--draft','draft.md','--stage','battle','--name','nomodel2','--session-model','Test Session Model']);
var sn=JSON.parse(read(path.join(rn.stdout.trim(),'seats.json'))).seats;
check(sn[1].model==='Test Session Model'&&sn[1].start==='session'&&/no model passed at start/.test(sn[1].source)&&lib.modelsLine(sn,logOf(rn.stdout.trim()))===null,'no --model-2: seat-2 is on the session\'s model, got '+JSON.stringify(sn[1]));
// Seat-2 named as the session's own model (issue 194: the second most capable model is the session's): no model is passed, start session, no line.
var r2s=node('new-run.js',['--draft','draft.md','--stage','battle','--name','model2same','--session-model','Test Session Model','--model-2','test session MODEL']);
var s2s=JSON.parse(read(path.join(r2s.stdout.trim(),'seats.json'))).seats;
check(r2s.status===0&&s2s[1].model==='Test Session Model'&&s2s[1].start==='session'&&/no model passed at start/.test(s2s[1].source)&&!/model named at start/.test(s2s[1].source)&&lib.modelsLine(s2s,logOf(r2s.stdout.trim()))===null&&logOf(r2s.stdout.trim())[0].seats[1].start==='session','--model-2 that is the session\'s model: no pick, start session, no Models line, got '+JSON.stringify(s2s[1]));
// A pick for seat-1 is named at start; a pick that is the session's own model is no pick.
var rp=node('new-run.js',['--draft','draft.md','--stage','battle','--name','pick','--session-model','Test Session Model','--model','Test Model A','--model-2','Test Model B']);
var sp=JSON.parse(read(path.join(rp.stdout.trim(),'seats.json'))).seats;
check(sp[0].model==='Test Model A'&&sp[0].start==='named'&&lib.modelsLine(sp,logOf(rp.stdout.trim()))==='Not on this session\'s model (Test Session Model): seat-1 on Test Model A, seat-2 on Test Model B.','pick: seat-1 on its pick is named on the line, got '+lib.modelsLine(sp,logOf(rp.stdout.trim())));
var rs=node('new-run.js',['--draft','draft.md','--stage','battle','--name','same','--session-model','Test Session Model','--model','test session model','--readers','1']);
var runS=rs.stdout.trim(), ss=JSON.parse(read(path.join(runS,'seats.json'))).seats;
check(ss[0].model==='Test Session Model'&&ss[0].start==='session'&&lib.modelsLine(ss,logOf(runS))===null,'same: a pick that is the session\'s model is no pick and no line, got '+JSON.stringify(ss[0]));
check(node('render-record.js',['--run',runS,'--short']).stdout.indexOf('Models:')<0,'same: no Models line when every fresh reader is on the session\'s model');
// A record written before the field: the Part 87 source note reads as named, an earlier note as session; no session model on the run.
var OLD87='agent configuration (model: inherit, the model named at start winning over it); the model name was supplied by the host';
var legacy=[{id:'seat-1',model:'Old Model',company:'Anthropic',source:OLD87},{id:'seat-2',model:'Outside Model',company:'Example',provider:'example',source:'the model field'}];
check(lib.seatStart(legacy[0])==='named'&&lib.seatStart(legacy[1])==='outside'&&lib.modelsLine(legacy,[{event:'run.created'}])==='Not left on the session\'s own model: seat-1 on Old Model, named at start.','legacy: a Part 87 record is named and the line says so with no session model, got '+lib.modelsLine(legacy,[{event:'run.created'}]));
check(lib.seatStart({id:'seat-1',model:'Older',source:'agent configuration, not an API field'})==='session'&&lib.modelsLine([{id:'seat-1',model:'Older',source:'agent configuration, not an API field'}],[])===null,'legacy: a record from before Part 87 is on the session\'s model');

// One reader on a host that offers one model.
var r1=node('new-run.js',['--draft','draft.md','--stage','battle','--name','one','--model','Test Model A','--readers','1']);
check(r1.status===0,'--readers 1: exit '+r1.status+' '+r1.stderr.slice(0,120));
var run1=r1.stdout.trim();
var seats1=JSON.parse(read(path.join(run1,'seats.json'))).seats;
check(seats1.length===1&&seats1[0].id==='seat-1','--readers 1: expected seat-1 alone, got '+JSON.stringify(seats1.map(function(s){return s.id;})));
var created1=logOf(run1)[0];
check(created1.readers===1&&/one fresh reader, seat-1: the host's agent tool offers one model/.test(created1.crew_note),'--readers 1: run.created should say one reader and why, got '+created1.crew_note);

// Refusals.
var bad=node('new-run.js',['--draft','draft.md','--stage','battle','--name','bad','--readers','3']);
check(bad.status===2&&/--readers takes 1 or 2/.test(bad.stderr),'--readers 3: should be refused, got exit '+bad.status+' '+bad.stderr.slice(0,80));
var bad2=node('new-run.js',['--draft','draft.md','--stage','battle','--name','bad2','--readers','1','--model-2','B']);
check(bad2.status===2&&/--model-2 names the second fresh reader/.test(bad2.stderr),'--model-2 with --readers 1: should be refused, got exit '+bad2.status+' '+bad2.stderr.slice(0,80));
var bad3=node('new-run.js',['--draft','draft.md','--stage','battle','--name','bad3','--seats','2']);
check(bad3.status===2&&/two fresh readers/.test(bad3.stderr)&&/never padded/.test(bad3.stderr)&&/Part 87/.test(bad3.stderr),'--seats: should be refused with the Part 87 rule, got exit '+bad3.status+' '+bad3.stderr.slice(0,120));

// No model name in the scripts (the list is the host's).
['new-run.js','seats.js','lib.js','packet.js','crew-state.js'].forEach(function(f){
  var src=read(path.join(scripts,f));
  check(!/claude-(?!plugin)|\b(opus|sonnet|haiku|fable)\b/i.test(src.replace(/\/\/.*$/gm,'')),f+': no model name in the code');
});

// Packets for both readers; a third fresh reader refused.
var p1=node('packet.js',['--run',run,'--round','01-battle','--seat','seat-1']);
var p2=node('packet.js',['--run',run,'--round','01-battle','--seat','seat-2']);
check(p1.status===0&&p2.status===0,'packet: both readers should build, exit '+p1.status+' '+p2.status+' '+p2.stderr.slice(0,120));
var pk2=read(path.join(run,'rounds','01-battle','seat-2.packet.md'));
check(/Test Model B \(Anthropic\), seat-2/.test(pk2)&&!/Test Model A \(Anthropic\), seat-1/.test(pk2.split('## The draft')[1]||''),'packet: seat-2 is named in its packet and carries no other seat on a first round');
var sj=JSON.parse(read(path.join(run,'seats.json')));
sj.seats.push({id:'seat-3',model:'Test Model C',company:'Anthropic',source:'test fixture: a third fresh reader'});
fs.writeFileSync(path.join(run,'seats.json'),JSON.stringify(sj,null,2)+'\n');
var p3=node('packet.js',['--run',run,'--round','01-battle','--seat','seat-3']);
check(p3.status===2&&/past the second/.test(p3.stderr)&&/seat-1, seat-2/.test(p3.stderr)&&!fs.existsSync(path.join(run,'rounds','01-battle','seat-3.packet.md')),'packet: a third fresh reader should be refused with no packet, got exit '+p3.status+' '+p3.stderr.slice(0,120));
sj.seats.pop(); fs.writeFileSync(path.join(run,'seats.json'),JSON.stringify(sj,null,2)+'\n');

// The crew line, the Seats line, the seat key, the board, the state.
var absent=node('crew-state.js',['--run',run,'--state','absent']);
check(absent.status===0&&absent.stdout.trim()===lib.addonStateLine('absent',sj.seats)&&/so the crew is the two fresh readers \(one company's models\): the plugin is whole that way\. .* Next, only if you want them: \/cw:help crew\.$/.test(absent.stdout.trim()),'crew-state absent: should name the two fresh readers, got '+absent.stdout.slice(0,140));
var down1=node('crew-state.js',['--run',run1,'--state','down']);
check(down1.status===0&&/so the crew is one seat\. Next: \/mcp/.test(down1.stdout),'crew-state down on one reader: should say one seat, got '+down1.stdout.slice(0,140));
check(lib.crewAloneWords(sj.seats)==='the two fresh readers (one company\'s models)'&&lib.crewAloneWords(seats1)==='one seat'&&lib.crewAloneWords([])==='one seat','lib.crewAloneWords');
var short=node('render-record.js',['--run',run,'--short']).stdout;
var crewLine=(short.split('\n').filter(function(l){return /^\*\*Crew:\*\*/.test(l);})[0]||'');
check(/Test Model A \(Anthropic\), seat-1; Test Model B \(Anthropic\), seat-2\. One company's models \(Anthropic\)\. Seat names come from the agent configuration/.test(crewLine),'short form: crew line should name both readers, got '+crewLine);
check(/\*\*Seats:\*\* The crew add-on is not installed, so the crew is the two fresh readers \(one company's models\)/.test(short),'short form: the Seats line should name the two fresh readers');
// WHOSE RANK (issue 261). Seat-2 sits on the second most capable model the host's agent tool offers, a rank the host makes
// and no measure. The pages said so; the first result did not. The short form before any round now says it, and the first short form
// after a round says it with the legend (at least two times on a run that began at strategy), of the second fresh reader when it is named at its start.
var RANK='The model seat-2 reads on is the host\'s choice, the second most capable its agent tool offers unless you picked one: that rank is the host\'s own, no measure (/cw:help crew).';
check(lib.rankLine(sj.seats)===RANK&&short.split('\n').indexOf(RANK)>0,'short form (before any round): the first result must say whose rank seated seat-2 (the fixture names both readers at their start; the line speaks of the second), got '+JSON.stringify(lib.rankLine(sj.seats))+' and a short form that '+(short.indexOf(RANK)>=0?'holds it':'does not hold it'));
check(lib.rankLine(seats1)===null&&lib.rankLine([{id:'seat-1',start:'session'},{id:'seat-2',start:'session'}])===null&&lib.rankLine([{id:'seat-1',start:'session'},{id:'seat-2',start:'named',provider:'x'}])===null,'lib.rankLine: null when no fresh reader is named at its start (one reader on the session\'s model; two on it; an outside seat is no fresh reader)');
check(lib.rankLine([{id:'seat-1',start:'named'},{id:'seat-2',start:'session'}])===null&&lib.rankLine([{id:'seat-1',start:'named'},{id:'seat-2',start:'named'}])===RANK,'lib.rankLine: it speaks of the second fresh reader alone; a first reader named at its start is the person\'s pick, and no rank seated it');
check(/^Seat key: seat-1 Test Model A · seat-2 Test Model B$/m.test(short),'short form: the seat key should list both readers, got '+(short.split('\n').filter(function(l){return /^Seat key/.test(l);})[0]||'none'));
node('render-board.js',['--run',run]);
var board=read(path.join(run,'board.html'));
check(/seat-2/.test(board)&&/Test Model B \(Anthropic\)/.test(board)&&/so the crew is the two fresh readers/.test(board),'board: both readers and the Seats line');
var st=JSON.parse(node('render-state.js',['--run',run]).stdout);
check(st.seats.length===2&&st.seats[1].fresh_reader===true&&st.seats[1].provider===null&&st.seats[1].short==='Test Model B','state: seat-2 is a fresh reader, got '+JSON.stringify(st.seats[1]));
check(/so the crew is the two fresh readers/.test(st.seats_lines.join('\n')),'state: seats_lines name the two fresh readers');

// seats.js: the person's pick.
var picksFile=path.join(proj,'combat-writing','seats.json');
var s0=node('seats.js',['--root',proj]);
check(s0.status===0&&/^No reader picked: seat-1 starts on the session's own model and seat-2 on the second most capable model the host's agent tool offers, ranked by the host and never by the order of the list\. Pick one with seats\.js --set seat-2 "<model>"\.$/m.test(s0.stdout)&&!fs.existsSync(picksFile),'seats.js bare with no file: the no-pick line, nothing written; got '+s0.stdout);
check(JSON.stringify(lib.readReaderPicks(proj))==='{}','lib.readReaderPicks: {} with no file');
var s1=node('seats.js',['--root',proj,'--set','seat-2','Test Model Z']);
check(s1.status===0&&/^Reader kept: seat-2 starts on Test Model Z from the next run when the host offers it \(combat-writing\/seats\.json\); --clear seat-2 returns it to its default\.$/m.test(s1.stdout),'seats.js --set: the kept line, got '+s1.stdout+s1.stderr);
check(fs.existsSync(picksFile)&&JSON.stringify(JSON.parse(read(picksFile)))==='{"readers":{"seat-2":"Test Model Z"}}','seats.js --set: the file shape, got '+(fs.existsSync(picksFile)?read(picksFile):'no file'));
check(lib.readReaderPicks(proj)['seat-2']==='Test Model Z'&&lib.readersPicksPath(proj)===picksFile,'lib.readReaderPicks reads the pick');
var s2=node('seats.js',['--root',proj]);
check(s2.status===0&&s2.stdout.trim()==='seat-2: Test Model Z (picked; combat-writing/seats.json)','seats.js bare: lists the pick, got '+s2.stdout);
var s3=node('seats.js',['--root',proj,'--set','seat-1','Test Model Y']);
check(s3.status===0&&lib.readReaderPicks(proj)['seat-1']==='Test Model Y'&&lib.readReaderPicks(proj)['seat-2']==='Test Model Z','seats.js --set seat-1 keeps seat-2\'s pick');
var s4=node('seats.js',['--root',proj,'--clear','seat-2']);
check(s4.status===0&&/^Reader cleared: seat-2 starts on its default from the next run \(combat-writing\/seats\.json\)\.$/m.test(s4.stdout)&&!('seat-2' in lib.readReaderPicks(proj))&&lib.readReaderPicks(proj)['seat-1']==='Test Model Y','seats.js --clear: drops one pick and keeps the other, got '+s4.stdout);
var s5=node('seats.js',['--root',proj,'--clear','seat-2']);
check(s5.status===0&&s5.stdout.trim()==='No pick kept for seat-2.','seats.js --clear twice: says no pick, got '+s5.stdout);
check(node('seats.js',['--root',proj,'--set','seat-3','X']).status===2,'seats.js --set seat-3: refused');
check(node('seats.js',['--root',proj,'--set','seat-2']).status===2,'seats.js --set with no model: refused');
check(node('seats.js',['--root',proj,'--clear','seat-9']).status===2,'seats.js --clear seat-9: refused');
fs.writeFileSync(picksFile,'{not json');
check(JSON.stringify(lib.readReaderPicks(proj))==='{}','lib.readReaderPicks: {} on a broken file');
check(node('seats.js',['--root',proj]).status===2,'seats.js: a broken file is named, exit 2');
fs.unlinkSync(picksFile);
check(!fs.existsSync(path.join(proj,'combat-writing','runs','log.jsonl')),'seats.js: writes no log');

// The help's table of keys and seats, against the add-on's providers.json.
var help=read(path.join(plugin,'skills','help','SKILL.md'));
var table=(help.split('| Key field | Provider | The seat it gives |')[1]||'').split('\n\n')[0];
check(table.length>0,'help: the key table is missing');
var providers=JSON.parse(read(path.join(root,'plugins','combat-writing-crew','providers.json'))).providers;
var manifest=JSON.parse(read(path.join(root,'plugins','combat-writing-crew','.claude-plugin','plugin.json')));
var fields=Object.keys(manifest.userConfig||{});
fields.forEach(function(f){ check(table.indexOf('`'+f+'`')>=0,'help table: the key field '+f+' is missing'); });
var rowOrder=table.split('\n').filter(function(l){return /^\| `/.test(l);}).map(function(l){return l.split('|')[2].trim();});
var fileOrder=providers.filter(function(p){return p.seats&&p.seats.length;}).map(function(p){return p.name;});
check(rowOrder.join(',')===fileOrder.join(','),'help table: the rows should follow providers.json, the order the seats number in; got '+rowOrder.join(', ')+' vs '+fileOrder.join(', '));
providers.forEach(function(p){
  if(!p.seats||!p.seats.length)return;
  check(table.indexOf('| '+p.name+' |')>=0,'help table: the provider '+p.name+' is missing');
  p.seats.forEach(function(s){ var fam=s.family.replace(/^the local model.*$/,'the local model'); check(table.indexOf(fam.split(' line')[0])>=0||/local model/.test(fam),'help table: the seat "'+s.family+'" of '+p.name+' is missing'); });
});
check(/with no add-on the crew is the two fresh readers, one company's models; with one free Groq key it is seat-1, Qwen as seat-2 and gpt-oss as seat-3/.test(help),'help: the crew bullet should say two fresh readers and the second chair');
check(/seats\.js --set/.test(help)&&/"seat-2 on <model>"/.test(help),'help: the pick is explained');
check(/The crew is the two fresh readers\. Next:/.test(help),'help: the not-installed state names the two fresh readers');

// The skills.
['battle','sparring','strategy'].forEach(function(s){
  var skill=read(path.join(plugin,'skills',s,'SKILL.md'));
  check(/new-run\.js [^\n]*--session-model "<the model this session runs on>" \[--model "<the pick for seat-1>"\] \[--model-2 "<the second most capable model your agent tool offers, or the pick for seat-2>" \| --readers 1\]/.test(skill),s+': the new-run line should carry --session-model, the seat-1 pick, and --model-2 or --readers 1, never both');
  // The Fable read of 34597fd (finding 4): new-run.js refuses --model-2 beside --readers 1, so the line offers one or the other.
  check(/`seat-1` alone with `--readers 1`, which takes no `--model-2`/.test(skill),s+': the sentence under the new-run line says --readers 1 takes no --model-2');
  check(skill.indexOf('the first model your agent tool lists')<0,s+': the old seat-1 default is gone');
});
// Seat-2's default (issue 194): the sentence in every skill that states it; the list's order gone from every surface.
var BY_RANK=/the second most capable model (?:your|the host's) agent tool offers, ranked by (?:you from what you know|the host from what it knows) of the models(?:,| and) never by the order of the list/;
var NO_MODEL=/when that is (?:this|the|your) session's own model, no model is passed/;
var BY_LIST=/second model (?:your|the|your host's|the host's)(?: own)? (?:agent tool|host) lists|the second model your agent tool lists|in the (?:tool's|host's)(?: own)? order|returns it to the host's list|starts on the host's list|on the list's model/;
// The rank is the model's capability alone: the four skills that seat a run say its cost never decides (the 12-19
// eval run, start-at-battle: a host kept seat-2 on the session's model because the other "costs more").
['battle','sparring','strategy','combat-writing'].forEach(function(s){
  check(/never by the order of the list and never by its cost/.test(read(path.join(plugin,'skills',s,'SKILL.md'))),s+': seat-2\'s rank must say a model\'s cost never decides it');
});
['battle','sparring','strategy','combat-writing','help'].forEach(function(s){
  var skill=read(path.join(plugin,'skills',s,'SKILL.md'));
  check(BY_RANK.test(skill)&&NO_MODEL.test(skill),s+': seat-2\'s default should be the second most capable model the tool offers, ranked and never by the list\'s order, with no model passed when that is the session\'s own');
});
fs.readdirSync(path.join(plugin,'skills')).forEach(function(s){
  var skill=read(path.join(plugin,'skills',s,'SKILL.md'));
  check(skill.indexOf('the second model your agent tool lists')<0&&!BY_LIST.test(skill),s+': "the second model your agent tool lists" and the list\'s order should be gone');
});
['seats.js','new-run.js','lib.js'].forEach(function(f){
  check(!BY_LIST.test(read(path.join(scripts,f))),f+': the list\'s order should be gone from seat-2\'s default');
});
['battle','sparring'].forEach(function(s){
  var skill=read(path.join(plugin,'skills',s,'SKILL.md'));
  check(/Two fresh readers by default \(Part 87\)/.test(skill)&&/seats\.js --root <project>/.test(skill)&&/--readers 1/.test(skill),s+': the two readers and the pick are explained');
  check(/as its seat record's `start` says: `session`, with no model choice passed, so the agent file's `model: inherit` leaves it on this session's own model; `named`, on the model its record names, passed as the agent tool's model choice/.test(skill),s+': each reader starts as its record\'s start says');
  check(/seat-1 on this session's own model \(pass no model when you start it/.test(skill)&&/Models line/.test(skill),s+': seat-1\'s default is the session\'s model and the Models line is named');
});
var rules=read(path.join(plugin,'skills','combat-writing','SKILL.md'));
check(/- The crew \(Part 87\) is two fresh readers by default/.test(rules)&&/seats\.js \[--root <project>\] \[--set seat-1\\\|seat-2 "<model>"\] \[--clear <seat>\]/.test(rules)&&/--model-2 "<name>"\] \[--readers 1\]/.test(rules),'rules skill: the crew rule, the seats.js row and the new-run row');
check(/seat-1 runs on this session's own model: start it with no model choice/.test(rules)&&/passed as `new-run\.js --session-model`/.test(rules)&&/passed as `--model-2`/.test(rules)&&/a pick that is the session's own model is no pick/.test(rules),'rules skill: seat-1 on the session\'s model, seat-2 named, the pick');

// Docs.
var rulings=read(path.join(root,'RULINGS.md'));
var docs={'CLAUDE.md':read(path.join(root,'CLAUDE.md')),'README.md':read(path.join(root,'README.md')),'plugin README':read(path.join(plugin,'README.md')),'add-on README':read(path.join(root,'plugins','combat-writing-crew','README.md')),'method':read(path.join(plugin,'method','combat-writing.md')),'docs mirror':read(path.join(root,'docs','combat-writing.md'))};
Object.keys(docs).forEach(function(k){
  check(/two fresh readers/.test(docs[k])&&/second chair/.test(docs[k]),k+': should say two fresh readers and the second chair');
  check(!/one fresh reader plus/.test(docs[k]),k+': the one-reader sentence survives');
});
check(!/one fresh reader plus/.test(rulings),'RULINGS.md: the one-reader sentence survives');
check(/reversing the one-reader ruling of 2026-10-09/.test(rulings)&&/seventh write location/.test(rulings)&&/scripts\/seats\.js --set/.test(docs['CLAUDE.md']),'CLAUDE.md: seats.js --set; RULINGS.md (issues 224 and 226): the ruling and the seventh write location');
check(docs.method.split('## Where the plugin departs')[1]===docs['docs mirror'].split('## Where the plugin departs')[1],'method: the departures match the docs mirror');
docs['plugin map']=read(path.join(root,'docs','plugin-map.md'));
['README.md','plugin README','method','docs mirror','plugin map'].forEach(function(k){
  check(/second most capable model/.test(docs[k])&&/never by the order of (?:the|its) list/.test(docs[k])&&!BY_LIST.test(docs[k]),k+': seat-2\'s default should be by rank, never by the list\'s order');
});
// Issue 226: the two sentences left the wall (the checks above hold them in the skills); RULINGS.md carries them, and the wall's bullet names this check.
check(/issue 194/.test(docs['CLAUDE.md'])&&BY_RANK.test(rulings)&&NO_MODEL.test(rulings)&&/seat-fallback\.js/.test(docs['CLAUDE.md'])&&new RegExp('^- The crew:[^\\n]* Held by: [^\\n]*tests/readers_check\\.js','m').test(docs['CLAUDE.md']),'CLAUDE.md: issue 194, the fallback script, and the crew bullet names this check; RULINGS.md (issue 226): the crew entry carries the two sentences');

// A crew of one shares with nobody (the outside rating of b79292d). packet.js decided whether a round shares the other
// seats' answers from the round's kind and its flags alone, never from whether the run holds another seat. With one
// reader a plain battle packet told it to read the other seats' latest answers, asked for a To the crew section and
// took the sharing cap, and a sound answer with no such section failed its check. THE RULE: a round shares only when
// the run holds more than one seat. Generated: one reader and two, the round before a sparring or a battle round, and
// the round a plain battle, a rerate, an sn:, an sfq: or a debate.
//   - One reader, every such round: nothing shared and no two sections (packet.built), the cap of a read alone, no
//     word of other seats in the task or the contract, no heading for their answers, and a sound answer with no To
//     the crew passes its check.
//   - Two readers, every such round: shared as before, the two sections in battle and not in debate.
//   - As before, by name: two seats where the other gave no answer still share, that seat named missing; one fresh
//     reader and an outside seat are two seats; the second pass of a crew of one is built as it was (the battle skill
//     sends a crew of one no sn: and no sfq:, so nothing but the skill keeps it from there).
(function(){
  var p=fs.mkdtempSync(path.join(os.tmpdir(),'cw-readers-one-')), SM=['--session-model','Test Session Model'], n=0;
  fs.writeFileSync(path.join(p,'draft.md'),'Dear Ann,\n\nPlease fund the school by Friday.\n'); fs.writeFileSync(path.join(p,'q.md'),'Tighten the ask.\n');
  function built(run,round,pass){ return logOf(run).filter(function(e){ return e.event==='packet.built'&&e.round===round&&e.seat==='seat-1'&&(pass?e.pass==='crew':!e.pass); }).pop()||{}; }
  function start(readers,firstKind,answers){
    var run=node('new-run.js',['--draft','draft.md','--no-brief','--name','one-'+(++n)].concat(readers===1?['--readers','1']:['--model-2','Test Model B'],SM),p).stdout.trim();
    var ids=readers===1?['seat-1']:['seat-1','seat-2'];
    ids.forEach(function(s,i){ node('packet.js',['--run',run,'--round','01-'+firstKind,'--seat',s].concat(SM),p);
      if(answers&&answers[i]===false)return;
      var a=path.join(run,'rounds','01-'+firstKind,s+'.answer.md'); fs.writeFileSync(a,'The ask is clear but the deadline has no reason beside it.\n'); node('check-answer.js',[a,'--run',run],p); });
    return run;
  }
  var FORMS=[['a plain battle','02-battle',[]],['a rerate','02-battle',['--rerate']],['sn:','02-battle',['--sn','q.md']],['sfq:','02-battle',['--sfq','q.md']],['a debate','02-debate',[]]];
  [1,2].forEach(function(readers){ ['sparring','battle'].forEach(function(firstKind){ FORMS.forEach(function(f){
    var label=(readers===1?'one reader':'two readers')+', '+f[0]+' after a '+firstKind+' round', run=start(readers,firstKind);
    var k=node('packet.js',['--run',run,'--round',f[1],'--seat','seat-1'].concat(f[2],SM),p), b=built(run,f[1]);
    check(k.status===0,label+': the packet should be built, exit '+k.status+' '+k.stderr);
    if(k.status!==0)return;
    var text=read(k.stdout.trim().split('\n').pop()), ask=text.slice(text.indexOf('## Your task'),text.indexOf('## The draft')), battle=/-battle$/.test(f[1]);
    if(readers===1){
      check(b.shares===false&&b.sections===false&&b.word_cap===lib.DEFAULT_WORD_CAP,label+': nothing is shared, no two sections, the cap of a read alone; got shares '+b.shares+', sections '+b.sections+', cap '+b.word_cap);
      check(!/other seats|To the crew/.test(ask)&&text.indexOf('## The other seats\' answers')<0,label+': the task and the contract must not speak of other seats, and no heading for their answers');
      var a=path.join(run,'rounds',f[1],'seat-1.answer.md'); fs.writeFileSync(a,(b.contract==='rating'?'RATING: 8/10\n':'')+'The structure holds: a greeting, one ask, one date. Add the reason for Friday.\n');
      var c=node('check-answer.js',[a,'--run',run],p);
      check(c.status===0,label+': a sound answer with no To the crew must pass its check, exit '+c.status+' '+c.stdout.split('\n')[0]);
    }else{
      check(b.shares===true&&b.sections===battle&&b.word_cap===lib.DEFAULT_SYNTHESIS_WORD_CAP&&(b.carried||[]).length===1&&text.indexOf('## The other seats\' answers')>=0,label+': shared as before, the two sections in battle alone; got shares '+b.shares+', sections '+b.sections+', cap '+b.word_cap+', carried '+(b.carried||[]).length);
    }
  }); }); });
  // As before, by name.
  var miss=start(2,'sparring',[true,false]); node('packet.js',['--run',miss,'--round','02-battle','--seat','seat-1'].concat(SM),p);
  var bm=built(miss,'02-battle');
  check(bm.shares===true&&bm.sections===true&&(bm.missing||[]).join()==='seat-2','two seats, the other gave no answer: the round shares as before and names seat-2 missing; got shares '+bm.shares+', sections '+bm.sections+', missing '+JSON.stringify(bm.missing));
  var out=start(1,'sparring'), sj=path.join(out,'seats.json'), j=JSON.parse(read(sj));
  j.seats.push({id:'seat-2',model:'outside-model-1',company:'Example Labs',provider:'example',source:'the provider\'s API'}); fs.writeFileSync(sj,JSON.stringify(j,null,2)+'\n');
  node('packet.js',['--run',out,'--round','02-battle','--seat','seat-1'].concat(SM),p);
  check(built(out,'02-battle').shares===true&&built(out,'02-battle').sections===true,'one fresh reader and an outside seat are two seats: the round shares; got '+JSON.stringify({shares:built(out,'02-battle').shares,sections:built(out,'02-battle').sections}));
  var two=node('new-run.js',['--draft','draft.md','--no-brief','--stage','battle','--name','one-pass','--readers','1'].concat(SM),p).stdout.trim();
  node('packet.js',['--run',two,'--round','01-battle','--seat','seat-1','--sn','q.md'].concat(SM),p);
  fs.writeFileSync(path.join(two,'rounds','01-battle','seat-1.answer.md'),'The ask is clear but the deadline has no reason beside it.\n'); node('check-answer.js',[path.join(two,'rounds','01-battle','seat-1.answer.md'),'--run',two],p);
  var kc=node('packet.js',['--run',two,'--round','01-battle','--seat','seat-1','--crew'].concat(SM),p);
  check(kc.status===0&&built(two,'01-battle',true).shares===true,'a crew of one, the second pass of a first sn: round: built as it was; exit '+kc.status+', shares '+built(two,'01-battle',true).shares);
  fs.rmSync(p,{recursive:true,force:true});
})();


if(failures.length){ failures.forEach(function(f){console.log('FAIL '+f);}); console.log('readers_check: '+failures.length+' failure(s), '+checks+' checks'); process.exit(1); }
console.log('readers_check: all passed ('+checks+' checks)');
