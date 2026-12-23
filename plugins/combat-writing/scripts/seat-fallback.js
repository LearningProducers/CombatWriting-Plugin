// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// seat-fallback.js: a fresh reader's start fell to another model, and the run says when.
//
//   node seat-fallback.js --run <run folder> --seat <seat-1|seat-2> --to session|"<model name>" --reason "<one line>" [--round <nn-kind> [--read sn|redflag|answer|crew|both]] [--session-model "<the session's model now>"]
//
// A fresh reader starts as its seat record says (start: session, no model passed; start: named,
// the record's model passed). When the host's agent tool refuses that start or does not offer
// the model (the model is not offered, a usage limit is hit), the seat falls to the next most
// capable model the tool offers, else to the session's own model, and the host runs this before
// it starts the seat again. The script appends one line to the run's log, seat.fallback: the
// seat, the round when one is named (else null), the read when one is named or found (below), from (the model the record named), to (the
// model named, or with --to session the session's model as the run knows it now, lib.sessionModelOf), start
// (session or named, how the seat starts from here on) and the reason, kept whole on one line;
// the line's own timestamp, the one every log line carries, is the when. It then rewrites that
// seat's record in the run's seats.json (model, start and the source note, in the wording
// new-run.js writes, so lib.seatStart reads a fallen-back record like any other) and prints one
// line for the host: the fallback in words, the packet to build again (it names the model it was built for) and how to
// start the seat now. The seat-scope hook
// holds the next start to the rewritten record. lib.modelsLine reads the log line, so every
// result names the fallback, its time and its reason, and the work after it can be reviewed.
//
// THE READ. A seat can have two reads in one round, each with its own packet and its own reader: the two final reads
// (sn, redflag), and an answer and its second pass (answer, crew). A fallback takes over the read whose start failed, and
// the other read stays the model's that started it: --read names it, with --round. Without --read the script finds it
// when the log shows it: both packets of the seat stand in the round and exactly one read's reader has started since its
// packet was built (the hook's seat.model line), so the other is the one taken over. Found or named, the read goes on the
// log line, and every result names that read alone by the new model (lib.fallbackHits). With no read on the line, as when
// neither reader had started, the fallback speaks for both. When both readers have started, the log cannot say which one
// was lost and the script guesses neither: with no --read it is refused, nothing written, and its line names the three
// answers, the round's two reads and `both`. --read both is the host saying both readers were lost: the line then names no
// read and speaks for both. `both` is an answer the host gives, never what the script takes when nothing is said.
//
// --to that names the session's own model is --to session (no model is passed for it). The session's own model is the
// one the host says it runs on now (--session-model, as packet.js takes it), else the newest the log holds
// (lib.sessionModelOf): after the person changed it, the model the run started on is a named model like any other,
// started by its name. The log learns the session's model when a packet is built, so the host says it here too: the
// person can change it after the round's packets are built. With --session-model unknown the host cannot tell which
// model it runs on, no name is taken as the session's, and only the word session starts the seat with no model passed. Refused,
// with nothing written: a seat the run does not hold; an outside seat (a record with a provider:
// the add-on starts it, and one that fails is shown as missing); a fallback to the model the
// record already starts on (a seat on the session's own model has no model under it to fall
// to); a round the run does not hold; a seats.json that cannot be written; a word outside the flags (quote a model name or a reason
// of more than one word). Nothing is validated against a model list, because the models are the
// host's; the name is kept as given. No model name is written in this file.

var fs=require('fs'), path=require('path');
var lib=require('./lib.js');
var args=lib.parseArgs(process.argv.slice(2));
var USAGE='usage: seat-fallback.js --run <run folder> --seat <seat-1|seat-2> --to session|"<model name>" --reason "<one line>" [--round <nn-kind> [--read sn|redflag|answer|crew|both]] [--session-model "<the session\'s model now>"]';

function given(v){ return v&&v!==true&&String(v).trim()?String(v).trim():null; }
function sameModel(a,b){ return !!a&&!!b&&a.toLowerCase()===b.toLowerCase(); }
var runArg=given(args.run), seatId=given(args.seat), to=given(args.to), reason=given(args.reason);
if(reason)reason=reason.replace(/\s+/g,' ');
if(!runArg||!seatId||!to||!reason)lib.die(USAGE);
if(args._.length)lib.die(USAGE+' (a word outside the flags: '+args._.join(' ')+'; quote a model name or a reason of more than one word)');
var runDir=path.resolve(runArg);
var file=path.join(runDir,'seats.json');
var data=lib.readSeats(runDir);
var seats=Array.isArray(data.seats)?data.seats:[];
var seat=seats.filter(function(s){ return s&&s.id===seatId; })[0];
if(!seat)lib.die('no '+seatId+' in this run (it seats '+(seats.map(function(s){return s.id;}).join(', ')||'nobody')+')');
if(!lib.isFreshReader(seat))lib.die(seatId+' is an outside seat: the add-on starts it, and an outside seat that fails is shown as missing; only a fresh reader falls back');
var round=null;
if(args.round!==undefined){
  round=given(args.round);
  if(!round||!/^\d\d-[a-z][a-z0-9-]*$/.test(round))lib.die('--round takes a round folder name, as in 02-battle');
  if(!fs.existsSync(path.join(runDir,'rounds',round)))lib.die('no round '+round+' in this run');
}

var log=lib.readLog(runDir);
// The read taken over: named, or found (THE READ, above).
var read=null, reads=round?(lib.isFinalRound(round)?['sn','redflag']:['answer','crew']):[];
if(args.read!==undefined){
  read=given(args.read);
  if(!round)lib.die('--read names one read of a round; pass --round with it');
  if(read==='both')read=null; // both readers were lost: the line names no read and speaks for both
  else if(reads.indexOf(read)<0)lib.die('--read is '+reads.join(', ')+' or both in round '+round);
}else if(round){
  var under=reads.map(function(r){
    var packet='rounds/'+round+'/'+seatId+(r==='answer'?'':'.'+r)+'.packet.md', built=false, started=false;
    log.forEach(function(e){ if(e.event==='packet.built'&&e.round===round&&e.seat===seatId&&e.file===packet){ built=true; started=false; }else if(built&&e.event==='seat.model'&&e.round===round&&e.seat===seatId&&e.read===r)started=true; });
    return {read:r,built:built,started:started};
  });
  var going=under.filter(function(u){ return u.started; }).length;
  if(going===2)lib.die('both of '+seatId+'\'s readers in '+round+' have started, and the log cannot say which one was lost; nothing is recorded. Say which: --read '+reads[0]+', --read '+reads[1]+', or --read both when both were lost');
  if(under.every(function(u){ return u.built; })&&going===1)read=under.filter(function(u){ return !u.started; })[0].read;
}
// The session's own model: as the host says it now, else the newest the log holds (above).
var sessionModel=args['session-model']===undefined?lib.sessionModelOf(log):lib.sessionSaid(args['session-model']);
var toSession=to.toLowerCase()==='session'||sameModel(to,sessionModel);
var start=toSession?'session':'named';
var from=seat.model||lib.MODEL_UNREPORTED;
var was=lib.seatStart(seat);
if(toSession&&was==='session')lib.die(seatId+' already starts on the session\'s own model; there is no model under it to fall to, and a seat that cannot start is shown as missing');
if(!toSession&&was==='named'&&sameModel(to,seat.model))lib.die(seatId+' already starts on '+seat.model+'; name the model it falls to, or session');
var toModel=toSession?sessionModel:to;

// A record that cannot be rewritten is refused before anything is written, so the log never says
// a fallback the record does not hold.
try{ fs.accessSync(file,fs.constants.W_OK); }catch(e){ lib.die('the run\'s seats.json cannot be written ('+file+'); nothing is recorded'); }
// The log line first (the source of truth), then the record the next start is held to.
lib.appendLog(runDir,{event:'seat.fallback',seat:seatId,round:round,read:read||undefined,from:from,to:toModel,start:start,reason:reason});
seat.model=toModel||lib.MODEL_UNREPORTED;
seat.start=start;
seat.source='fell back from '+from+' (seat-fallback.js; the log\'s seat.fallback line holds when and why); '+(toSession?lib.SOURCE_SESSION:lib.SOURCE_NAMED);
fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');

// The line for the host, from the log line as written, so the time printed is the time recorded.
var entry=lib.readLog(runDir).filter(function(e){ return e.event==='seat.fallback'&&e.seat===seatId; }).pop();
process.stdout.write('Fallback recorded: '+lib.fallbackWords(entry)+' Build '+seatId+'\'s packet '+(read?'for that read again ('+seatId+(read==='answer'?'':'.'+read)+'.packet.md), and no other packet of the seat':'again')+', then start it '+(toSession?'with no model choice':'with '+toModel+' as the agent tool\'s model choice')+'.\n');
