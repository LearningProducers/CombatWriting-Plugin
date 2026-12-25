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
// (sn, redflag), and an answer and its second pass (answer, crew). After a fallback the seat's record names the new model,
// so every reader of the seat that starts from then on is the new model's; a read stays the first model's only when its
// reader had already started and was not lost, or had finished. The log line says which read the new model takes over (`read`),
// and every result names that read alone by the new model (lib.fallbackHits); a line with no read speaks for every read
// of the seat in the round that is not finished.
// The script records what the log proves and guesses nothing. A read is finished when a check of its answer passed, held
// to its packet as last built, and no start of its reader is logged after that check (a start after it opens the read
// again); a finished read keeps its model. With both packets standing and no --read: one read not
// finished, that is the read. Two not finished and, where the hook measures starts, neither reader started: both, and the
// line names no read. Two not finished and a reader started, or a host that measures nothing: nothing is written and the
// script asks, exit 2, naming the three answers: --read <one read> when the other read's reader has started and was not
// lost (it runs, or it has written and waits for its check), --read both otherwise (both were lost, or one was lost and
// the other had not started).
// An answer the log contradicts is refused with its reason: --read naming a finished read, and --read naming one read
// while the other is not finished and, in a run that measures starts, has no start. `both` with a reader started is an
// answer the host gives, never what the script takes when nothing is said. A round where the seat has one packet takes
// no read unless --read names it.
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
lib.plainRun(runDir);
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
// The read taken over: named, or found (THE READ, above). What the log proves of each of the seat's reads in the round:
// built (its packet stands), finished (a check of its answer passed, held to its packet as last built, by the packet's
// hash; a line from before the hash was logged counts by its place after the build) and started (the hook's seat.model
// line names the read since the last check of an answer to its packet as last built). A packet built again takes no start
// away: the hook writes no second line for a second start on the same model with no check between, so a start from before
// the build may be a reader that was not lost, and the script then asks. A start logged after a passed check opens the
// read again: its reader was started once more, and the check was of the answer before. A check of an answer to a build before, logged after
// the rebuild, finishes nothing and takes no start away. No file's time is read.
var read=null, reads=round?(lib.isFinalRound(round)?['sn','redflag']:['answer','crew']):[];
var state=reads.map(function(r){
  var name=seatId+(r==='answer'?'':'.'+r), packet='rounds/'+round+'/'+name+'.packet.md', answer='rounds/'+round+'/'+name+'.answer.md', built=false, sha=null, finished=false, started=false;
  log.forEach(function(e){
    if(!e||e.round!==round||e.seat!==seatId)return;
    if(e.event==='packet.built'&&e.file===packet){ built=true; sha=typeof e.sha256==='string'?e.sha256:null; finished=false; }
    else if(built&&e.event==='answer.checked'&&e.file===answer&&(!sha||typeof e.packet_sha256!=='string'||e.packet_sha256===sha)){ finished=e.ok===true; started=false; }
    else if(built&&e.event==='seat.model'&&e.read===r){ started=true; finished=false; }
  });
  return {read:r,built:built,finished:finished,started:started};
});
var two=state.length===2&&state.every(function(u){ return u.built; }), open=state.filter(function(u){ return u.built&&!u.finished; });
var measures=log.some(function(e){ return e&&e.event==='seat.model'&&e.at==='start'; }); // this host hands the hook each reader's start
if(args.read!==undefined){
  read=given(args.read);
  if(!round)lib.die('--read names one read of a round; pass --round with it');
  if(read==='both')read=null; // the new model takes both reads: the line names no read and speaks for both
  else{
    if(reads.indexOf(read)<0)lib.die('--read is '+reads.join(', ')+' or both in round '+round);
    // An answer the log contradicts is refused with its reason. A finished read is never taken over. One read named leaves
    // the other to its own reader: where this run measures starts, a reader the log shows no start of has not started, and
    // would start on the new model too, under the first model's name.
    var named=state.filter(function(u){ return u.read===read; })[0], other=two?state.filter(function(u){ return u.read!==read; })[0]:null;
    if(named.finished)lib.die('--read '+read+' names a read that is finished: its answer passed its check, and the new model does not take it over; nothing is recorded'+(other&&!other.finished?'. The read not finished is '+other.read:''));
    if(other&&!other.finished&&!other.started&&measures)lib.die('--read '+read+' leaves the '+other.read+' read to its own reader, and the log shows no start of that reader: it would start on the new model too; nothing is recorded. Answer --read both');
  }
}else if(two){
  if(open.length===1)read=open[0].read;
  // Two reads not finished. Where this run measures starts and neither reader has started, the new model takes both, and
  // the line names no read. With a reader started, or on a host that measures nothing, the script asks.
  else if(open.length===2&&!(measures&&!open.some(function(u){ return u.started; })))lib.die(seatId+' has two reads in '+round+' that are not finished, and the log cannot say which the new model takes over; nothing is recorded. Say which: --read '+reads[0]+' or --read '+reads[1]+' when the other read\'s reader has started and was not lost, --read both otherwise (both were lost, or one was lost and the other had not started)');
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
