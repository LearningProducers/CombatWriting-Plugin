// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// check-answer.js: verifies one seat's answer file against its first-line contract.
//
//   node check-answer.js <answer file> [--word-cap <n>] [--run <run folder>] [--contract rating|sn|redflag] [--sections] [--rewrite]
//
// The contract comes from the packet the seat was sent (with --run), else from the file
// name, unless --contract says otherwise. The two sections of a battle answer that shares
// (issue 80, Answer then To the crew, lib.SECTIONS_LINE) are held when the packet asked for
// them (lib.sectionsSent with --run; --sections without one): a missing label fails the first
// check and is sent back with the reason; on the second check it is a note (section_notes in
// the summary and the log line), the answer accepted, so a read is never lost over a label.
//   <seat>.answer.md          rating:   RATING: X/10, uppercase, X 1 to 10, never 7, nothing else on the line,
//                                       when the person asked for a rating
//                             critique: a round that asked for no rating: the answer as the seat wrote it
//   <seat>.sn.answer.md       sn:       S/N RATIO: XX%, XX 0 to 100 (the app's final read; no 7 rule)
//   <seat>.redflag.answer.md  redflag:  NO RED FLAGS, or RED FLAGS FOUND: X with X 1 or more (the app's)
// Under a rating or a final read, reasoning must follow the first line; every answer must be within the word cap.
// Only the first line is read for its form; nothing below it is read for its meaning.
// Prints one line: with --run, "<seat> <short name> finished round <nn-kind>: " (issue 33: the host prints it as each
// seat finishes, so the person sees one line per seat before the board opens), then OK and what came, or, on an answer
// that failed its check, what happens next in plain words, because a person reads "FAIL 608 words" as a word on their
// draft; without --run, OK or FAIL with the reasons. Then a JSON summary on the second line, which carries the reasons
// for the host's retry, the target of a shorter answer among them, as the log does.
// Exit 0 on pass, 1 on fail, 2 on misuse.
//
// The word cap: --word-cap when given; else, with --run, the cap the seat was actually
// sent, read from the round's packet.built line in log.jsonl or, failing that, from the
// "Under N words" line of the seat's packet file; else the contract's default.
// With --run, appends the result to the run's log.jsonl.
//
// The second overrun (one rule for every seat): with --run, when the log already
// holds a failed answer.checked line for this same file under this same version of its packet (so this is the retry's check) and the answer
// is over the cap, the file is cut at the cap, at a sentence end when one is near, with its
// text cut as it stands, no line moved (lib.truncateAnswer, the add-on's rule for an outside seat), written back,
// and checked as cut; the log line and the summary carry `truncated`, and the record marks the
// read. Any other fault on the second answer still fails. A first check never writes the file.
//
// Whose answer it is: the log line says whether the file stands as the check before left it (`unchanged`, by its hash
// and the instant it was written, `answer_mtime`), so a restart that wrote nothing is not credited with the first text
// and a second start that wrote the same words is (lib.answerCheckedAt).
//
// Which packet it answers: the version a rebuild found these bytes standing under, or the check before read them under, at
// the instant they were written; else the packet as it stands (lib.boundPacketSha). So an answer that stood when its packet
// was built again keeps the version it was written to, and the same words written again after the rebuild are a new
// answer, held to the packet in force. The log line names that version (packet_sha256).

var fs=require('fs'), path=require('path');
var lib=require('./lib.js');
var args=lib.parseArgs(process.argv.slice(2));
var file=args._[0];
if(!file)lib.die('usage: check-answer.js <answer file> [--word-cap <n>] [--run <run folder>] [--contract rating|critique|sn|redflag]');
var runDir=(args.run&&args.run!==true)?path.resolve(args.run):null;
if(runDir)lib.plainRun(runDir);
if(!fs.existsSync(file))lib.die('answer file not found: '+file);
lib.refuseFolder(file,'the answer file','nothing was checked');
var rel=runDir?path.relative(runDir,path.resolve(file)).split(path.sep):[];
var round=rel.length>=3&&rel[0]==='rounds'?rel[1]:null;
var seatId=path.basename(file).replace(/(\.sn|\.redflag|\.crew)?\.answer\.md$/,'');
// The answer is read once (the Fable read of 10d4ea3, F3): the contract it was sent is found by these bytes' hash, the
// check reads them, and answer.checked binds them (or the cut written from them), so a writer between two reads is
// never checked against one version and logged as another.
// A file no packet asked for (Astra round 11 on 2477f02): with --run, an answer whose own packet was never built in a
// round that holds packets is not asked. It is not checked, not scored and not logged, and the exit is 1.
if(runDir&&round&&!lib.fileAsked(runDir,round,path.resolve(file))){
  var naSeat=null; try{ naSeat=(lib.holdSeats(JSON.parse(lib.readText(path.join(runDir,'seats.json')))).seats||[]).filter(function(s){return s.id===seatId;})[0]||null; }catch(e){}
  var naReason='not asked: no packet was built for this file in round '+round+'; nothing in it is scored';
  process.stdout.write(seatId+(naSeat?' '+lib.seatShortName(naSeat):'')+' finished round '+round+': FAIL '+naReason+'\n'+JSON.stringify({file:path.basename(file),contract:null,ok:false,not_asked:true,rating:null,value:null,reasons:[naReason]})+'\n');
  process.exit(1);
}
var bytes=fs.readFileSync(file), readSha=lib.sha256(bytes);
// The file as the check before this one left it: the same bytes, written at the same instant. Then no start has written an
// answer since, and this check reads the first one again (lib.answerCheckedAt); a start that wrote the same words did
// write them, and the instant says so.
var mtime=fs.statSync(file).mtimeMs, unchanged=false;
// The packet version these bytes answer, found by the same instant, before anything is read of what was sent. The line this
// check will log for them stands at the end of the log it reads the contract, the cap, the sections and the rewrite from,
// so no part of the check holds a new answer to a packet an earlier answer of the same words was bound to.
var sentLog, heldTo=null;
if(runDir&&round){
  sentLog=lib.readLog(runDir);
  var packetNow=lib.packetPathOf(runDir,round,file);
  heldTo=lib.boundPacketSha(runDir,round,path.resolve(file),sentLog,readSha,mtime)||(fs.existsSync(packetNow)?lib.sha256(fs.readFileSync(packetNow)):null);
  if(heldTo)sentLog=sentLog.concat([{event:'answer.checked',round:round,seat:seatId,file:rel.join('/'),answer_sha256:readSha,answer_mtime:mtime,packet_sha256:heldTo}]);
}
var contract=args.contract&&args.contract!==true?args.contract:(runDir&&round)?lib.contractSent(runDir,round,path.resolve(file),sentLog,readSha):lib.contractOf(file);
if(['rating','critique','sn','redflag','crew'].indexOf(contract)<0)lib.die('--contract must be rating, critique, sn, redflag or crew');
var capSource='default', cap=null;
if(args['word-cap']&&args['word-cap']!==true){cap=parseInt(args['word-cap'],10);capSource='--word-cap';}
else if(runDir&&round){var fromRun=lib.capSent(runDir,round,path.resolve(file),sentLog,readSha);if(fromRun!==null){cap=fromRun;capSource='packet';}}
var text=bytes.toString('utf8');
var capInForce=cap||(contract==='rating'||contract==='critique'?lib.DEFAULT_WORD_CAP:contract==='crew'?lib.DEFAULT_CREW_WORD_CAP:lib.DEFAULT_FINAL_WORD_CAP);
var truncated=null, second=false;
// The two sections (issue 80): held when the packet asked for them (--sections says so without a run).
var sections=(runDir&&round)?lib.sectionsSent(runDir,round,path.resolve(file),sentLog,readSha):args.sections===true;
// The rewrite (issue 103): held when the packet asked for one (--rewrite says so without a run); its faults ride with the section faults.
var rewrite=(runDir&&round)?lib.rewriteSent(runDir,round,path.resolve(file),sentLog,readSha):args.rewrite===true;
if(runDir&&round){
  var relFile=rel.join('/');
  var before=lib.readLog(runDir).filter(function(e){return e.event==='answer.checked'&&e.round===round&&e.seat===seatId&&e.file===relFile;}).pop();
  // An older version's check logged no instant: a file last written by the time of its line stands as it left it.
  unchanged=!!before&&before.answer_sha256===readSha&&(typeof before.answer_mtime==='number'?before.answer_mtime===mtime:Math.floor(mtime)<=Date.parse(before.ts));
  // A second answer: one whose first check failed, or one the add-on already cut on the seat's second
  // overrun (crew.answered with truncated), which is a second answer by definition.
  // THE SAME PACKET. The seat was sent back when a check of an answer to this version of its packet failed (the line's
  // packet_sha256 against the version this answer is held to). A packet built again, for a new task or a new model, is
  // a new ask, and the first answer to it is a first answer: no failure under the version before it counts. A line from
  // before the version was logged counts by the file's name, as it did; the add-on's cut counts for the bytes it wrote.
  function sameAsk(e){ return !heldTo||typeof e.packet_sha256!=='string'||e.packet_sha256===heldTo; }
  second=lib.readLog(runDir).some(function(e){return (e.event==='answer.checked'&&e.round===round&&e.seat===seatId&&e.file===relFile&&e.ok===false&&sameAsk(e))||(e.event==='crew.answered'&&e.round===round&&e.seat===seatId&&e.file===relFile&&!!e.truncated&&(typeof e.answer_sha256!=='string'||e.answer_sha256===readSha));});
  if(second&&lib.wordCount(text)>capInForce){
    var cut=lib.truncateAnswer(text,capInForce);
    // The first answer's own fault: an overrun, or another reason (the cut then comes on a second answer, not a second
    // overrun, and the record says so).
    var overrunBefore=lib.readLog(runDir).some(function(e){return e.event==='answer.checked'&&e.round===round&&e.seat===seatId&&e.file===relFile&&e.ok===false&&sameAsk(e)&&(e.reasons||[]).some(function(r){return / over the cap of /.test(String(r));});});
    if(cut){text=cut.text+'\n';bytes=Buffer.from(text,'utf8');fs.writeFileSync(file,bytes);mtime=fs.statSync(file).mtimeMs;truncated=Object.assign({by:'checker'},cut.truncated,unchanged?{after:'unchanged'}:overrunBefore?{}:{after:'other'});}
  }
}
var result=lib.checkAnswer(text,cap,contract,{sections:sections,rewrite:rewrite});
// The copy check (issue 107): a rewrite measured against the rewrites carried in the seat's packet.
var copy=(rewrite&&runDir&&round&&result.rewrite)?lib.rewriteCopy(runDir,round,seatId,text,lib.readSeats(runDir).seats||[],sentLog):null;
// On the second check a section fault is a note, not a failure (issue 80): the seat was sent back once
// for it, as for an overrun, and a read is never lost over a label.
var sectionNotes=[];
if(second&&result.section_reasons.length){
  sectionNotes=result.section_reasons.slice();
  result.reasons=result.reasons.filter(function(r){return sectionNotes.indexOf(r)<0;});
  result.ok=result.reasons.length===0;
}
var summary={file:path.basename(file),contract:contract,ok:result.ok,rating:result.rating,value:result.value,words:result.words,
  word_cap:capInForce,word_cap_source:capSource,reasons:result.reasons,truncated:truncated,sections:result.sections,rewrite:result.rewrite,copy:copy,section_notes:sectionNotes};
if(runDir&&fs.existsSync(path.join(runDir,'log.jsonl'))){
  // The packet this answer was checked against, by its sha256: a packet rebuilt later is never its evidence.
  summary.packet_sha256=heldTo;
  // The answer it checked, by its sha256 (after any cut): the check binds those bytes, never the file name, so
  // an answer written again later is not held to this check.
  summary.answer_sha256=lib.sha256(bytes); summary.answer_mtime=mtime; summary.unchanged=unchanged;
  lib.appendLog(runDir,Object.assign({event:'answer.checked',round:round,seat:seatId},summary,{file:rel.join('/')}));
}
// Each note named by its kind (the record-integrity plan, item 6): a missing or broken rewrite is never called
// missing sections.
var rewriteOnly=sectionNotes.filter(function(r){return (result.rewrite_reasons||[]).indexOf(r)>=0;});
var sectionOnly=sectionNotes.filter(function(r){return rewriteOnly.indexOf(r)<0;});
var headline=result.ok
  ?('OK '+(contract==='rating'?'rating '+result.rating+'/10':contract==='critique'?'critique, no rating this round':contract==='crew'?'to the crew, second pass':contract==='sn'?'S/N '+result.value+'%':(result.value===0?'no red flags':result.value+' red flag(s)'))+', '+result.words+' words'+(truncated?', truncated at '+truncated.at+' words '+lib.cutWhen(truncated).replace('on the seat\'s ','on the ')+' (cut at '+(truncated.cut_at==='sentence'?'the last sentence end':'the word')+'; the seat returned '+truncated.words_returned+')':'')+(sectionOnly.length?', accepted without its two sections on the second check ('+sectionOnly.join('; ')+')':'')+(rewriteOnly.length?', accepted without its rewrite on the second check ('+rewriteOnly.join('; ')+')':'')+(copy?'; the rewrite is a copy of '+copy.model+'\'s ('+Math.round(copy.share*100)+' in 100 of its new three-word runs)':''))
  :('FAIL '+result.reasons.join('; ')+(truncated?' (cut at '+truncated.at+' words '+lib.cutWhen(truncated).replace('on the seat\'s ','on the ')+' first)':''));
var who='', notes=[];
if(runDir&&round){
  var seatRec=null; try{var sf=path.join(runDir,'seats.json'); if(fs.existsSync(sf))seatRec=(lib.holdSeats(JSON.parse(lib.readText(sf))).seats||[]).filter(function(s){return s.id===seatId;})[0]||null;}catch(e){}
  // Named as the record and the board name this answer (lib.seatAt): a fallback that took over the seat's other read left this one its own model.
  who=seatId+(seatRec?' '+lib.seatShortName(lib.seatAt(runDir,round,seatRec,path.basename(file))):'')+' finished round '+round+': ';
  // An answer that fails its check is the reader's fault and never the draft's: the line says what comes next, and the
  // reasons stand in the summary under it, for the reader's retry, and in the log.
  if(!result.ok)headline=second?'the answer still does not keep to the form the round asks for, so it stays on the board as a failed read, with the reason'
    :result.reasons.every(function(r){return / over the cap of /.test(r);})?'the answer ran too long, so this reader is being asked again for a shorter one'
    :'the answer does not keep to the form the round asks for, so this reader is being asked again';
  // The measured model beside the label (lib.startNote): this read's own, and the copied seat's when the line names one.
  if(seatRec)notes.push(lib.startNote(runDir,round,seatRec,path.basename(file)));
  var copied=copy&&copy.round?lib.readSeats(runDir).seats.filter(function(s){return s.id===copy.seat;})[0]:null;
  if(copied)notes.push(lib.startNote(runDir,copy.round,copied,null));
  notes=notes.filter(Boolean);
}
process.stdout.write(who+headline+(notes.length?'. '+notes.join(' '):'')+'\n'+JSON.stringify(summary)+'\n');
process.exit(result.ok?0:1);
