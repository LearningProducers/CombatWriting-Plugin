// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// announce.js: the line the person sees when a round is chosen, before any packet is built.
//
//   node announce.js --run <run folder> --round <nn-kind> --kind FQ|N|SN|SFQ|seat|plain|cold|debate|final --to <seat ids, comma-separated> [--rate | --rerate] [--args <file>] [--prompt <prompt files, comma-separated>] [--read sn|redflag] [--session-model <the session's model now>]
//
// Issue 33: nothing showed between a picker selection and the board. Now the host
// prints this line as soon as the kind and the seats are known ("Round 03 forming: N to 3 seats
// (seat-1 claude, seat-2 gpt-oss, seat-3 qwen), rerate"; the second N of a run forms as N2, issue 99), and one line per seat as its check
// runs (check-answer.js prints it first), so every round shows at least two lines before the
// board opens. Logs round.announced with the kind, the seats and whether a rating was asked.
// --prompt names the round's prompt files as the host cut them (the fq, n, sn or sfq file, the seat
// lines): when one asks for a rewrite (lib.asksRewrite, the rule packet.js builds by), the line ends
// ", a rewrite asked" and the log line carries rewrite true, so the person reads what the round will
// ask before any seat starts (issue 228). A prompt file that is not there is refused.
// --read names the one read a final round runs alone (`final s/n`, `final flags`); without it a final round is both.
// --session-model is the model the session runs on now, as packet.js takes it: the person can change it between two
// rounds, and this line is printed before the round's first packet records the change. With it, the seats that follow the
// session are named as the round's packets will name them (lib.sessionRoster), on the line and for the option words.
// Prints the line. Writes nothing but the log line. Exit 2 on misuse.

var fs=require('fs'), path=require('path');
var lib=require('./lib.js');
var args=lib.parseArgs(process.argv.slice(2));
['run','round','kind','to'].forEach(function(k){ if(!args[k]||args[k]===true)lib.die('--'+k+' is required'); });
var runDir=path.resolve(args.run);
lib.plainRun(runDir);
var recorded=lib.readSeats(runDir).seats||[];
// The crew as this round's packets will name it: the seats on the session by the model it runs on now.
var seats=lib.sessionRoster(recorded,lib.readLog(runDir),lib.sessionSaid(args['session-model'])).seats;
var round=String(args.round).trim();
if(!/^\d\d-(sparring|debate|battle|final)$/.test(round))lib.die('--round must be <nn>-sparring|debate|battle|final; got '+round);
var KINDS={FQ:'FQ',N:'N',SN:'SN',SFQ:'SFQ',seat:'seat lines',plain:'the default prompt',cold:'a cold read',debate:'debate',final:'the final reads',crew:'the second pass, to the crew'};
var kindKey=Object.keys(KINDS).filter(function(k){return k.toLowerCase()===String(args.kind).trim().toLowerCase();})[0];
if(!kindKey)lib.die('--kind must be one of '+Object.keys(KINDS).join(', ')+'; got '+args.kind);
// One final read alone, by the name packet.js --final takes.
var READS={sn:'the S/N read',redflag:'the red-flag read'};
if(args.read!==undefined&&(kindKey!=='final'||!Object.prototype.hasOwnProperty.call(READS,args.read)))lib.die('--read is sn or redflag, and only with --kind final');
var ids=String(args.to).split(',').map(function(s){return s.trim();}).filter(Boolean);
if(!ids.length)lib.die('--to names no seat');
var byId={}; seats.forEach(function(s){byId[s.id]=s;});
var unknown=ids.filter(function(id){return !byId[id];});
if(unknown.length)lib.die('--to names a seat not in seats.json: '+unknown.join(', ')+' (the crew is '+seats.map(function(s){return s.id;}).join(', ')+')');
// A rating is read as packet.js reads it: --rerate or --rate, or `rate` among the option words of the arguments file
// (--args, lib.rateAsked) in a sparring or debate round. When `rate` opens that line and the words after it make it
// text (lib.rateAsText), a second line says no rating was asked and how to ask. An --args that is no file is refused.
if(args.args===true)lib.die('--args takes a file path');
if(args.args!==undefined&&(!fs.existsSync(path.resolve(args.args))||!fs.statSync(path.resolve(args.args)).isFile()))lib.die('--args names a file that is not there: '+args.args);
var argsText=args.args!==undefined&&['sparring','debate','battle'].indexOf(lib.roundKind(round))>=0?lib.readText(path.resolve(args.args)):null;
// The words are read against the rosters the person can have typed them against, as packet.js reads them: the names as
// they stand, and the names before this round's change of the session's model (a session.model line of this round) when a
// packet of the round is already built. Before that packet the new model's name is known here by --session-model alone,
// and the names the last result showed are the record's.
function rosterAsTyped(list,log){
  var was={};
  log.forEach(function(e){ if(e.event!=='session.model'||e.round!==round)return; var names=e.recorded||e.from||{}; Object.keys(names).forEach(function(id){ if(!(id in was))was[id]=names[id]; }); });
  return list.map(function(s){ return s&&(s.id in was)?Object.assign({},s,{model:was[s.id]||undefined}):s; });
}
var typedAgainst=argsText!==null?rosterAsTyped(recorded,lib.readLog(runDir)).concat(recorded,seats):seats;
var rateByWord=argsText!==null&&(lib.roundKind(round)==='battle'?lib.rerateAsked(argsText,typedAgainst):lib.rateAsked(argsText,typedAgainst));
var rerate=(!!args.rerate||!!args.rate||rateByWord)&&kindKey!=='final';
// `rate` typed before the draft on one line asks nothing; the person hears it here, before any seat starts.
var rateAsText=!rerate&&argsText!==null&&kindKey!=='final'&&lib.roundKind(round)!=='battle'&&lib.rateAsText(argsText,typedAgainst);
if(args.prompt===true)lib.die('--prompt takes one or more file paths, comma-separated');
var promptFiles=args.prompt?String(args.prompt).split(',').map(function(s){return s.trim();}).filter(Boolean):[];
promptFiles.forEach(function(f){ if(!fs.existsSync(path.resolve(f))||!fs.statSync(path.resolve(f)).isFile())lib.die('--prompt names a file that is not there: '+f); });
// A rewrite is asked where packet.js would build the rewrite line: a round with the person's prompt.
var rewrite=['final','crew','cold'].indexOf(kindKey)<0&&promptFiles.some(function(f){return lib.asksRewrite(lib.readText(path.resolve(f)));});
// The kind with its count in the run (issue 99): the second SFQ of a run forms as SFQ2, read from
// the rounds announced before this one (lib.announcedOrdinal); the record counts from the packets.
var ordinal=lib.announcedOrdinal(lib.readLog(runDir),kindKey,round);
var kindWord=kindKey==='seat'?(ids.length===1?'a seat line':'seat lines'):args.read?READS[args.read]:KINDS[kindKey]+(ordinal>1?String(ordinal):'');
// The second pass of a first round (issue 88) has its own line, so the person sees the crew turn to each other.
// A rating is said by the word the stage takes: `rate` in sparring, `rerate` in battle.
var line=kindKey==='crew'
  ?'Round '+round.slice(0,2)+', second pass: to the crew, '+ids.length+' seat'+(ids.length===1?'':'s')+' ('+ids.map(function(id){return id+' '+lib.seatShortName(byId[id]);}).join(', ')+')'
  :'Round '+round.slice(0,2)+' forming: '+kindWord+' to '+ids.length+' seat'+(ids.length===1?'':'s')+' ('+ids.map(function(id){return id+' '+lib.seatShortName(byId[id]);}).join(', ')+')'+(rerate?(lib.roundKind(round)==='battle'?', rerate':', rate'):'')+(rewrite?', a rewrite asked':'');
lib.appendLog(runDir,{event:'round.announced',round:round,kind:kindKey,to:ids,rerate:rerate,rewrite:rewrite,read:args.read,line:line,rate_as_text:rateAsText||undefined});
process.stdout.write(line+'\n'+(rateAsText?lib.RATE_AS_TEXT_LINE+'\n':''));
