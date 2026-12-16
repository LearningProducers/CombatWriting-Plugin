// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// check-flip.js: did this seat change its rating, and if so, did it quote who moved it?
//
//   node check-flip.js --run <run folder> --round <nn-kind> --seat <seat id>
//
// Reads the seat's answer in the round, the seat's latest earlier rating (the one its packet stated, by the
// number the packet's own build logged, never by a sentence a prompt or a brief wrote in the packet's words; else
// looked up; an earlier turn that carried no rating is not a number to flip from, nor is one that fails the
// rating contract), and the passages of the other seats the packet carried, each under the reference the packet
// printed over it in square brackets: [2A] is seat-2's answer, [2B] its second pass (lib.passageLine).
// A seat whose rating changed credits the words that moved it on one line of its own, in one form and no other
// (credit.js, read through lib.movedByOf):
//   MOVED BY [2A]: "the words"
// In order: an optional list mark ("- ", "* ", "+ ", "1. ", "1) "); an optional "**" or "__" around the whole line;
// the label in capitals, one space between its words; one space and the reference in square brackets, one to
// four digits and a letter; a colon straight after the bracket and a space or more; the words between one pair of
// double quote marks, straight or curly, the closing mark the last on the line; after it nothing but a full stop
// and the closing run of the wrap. The line is indented three spaces or fewer, and stands outside a code fence, an
// indented block, a rewrite and a ">" quote. A line that opens on the label in capitals in any other form, one
// that opens on "Moved by" in other capitals with "[2A]:" after it, and one that holds the label in capitals and
// a reference anywhere else (lib.movedByOf) is a credit outside the one form. On a changed rating the answer check
// sends it back once with the line to write (lib.creditReasons); a second miss is accepted with a note there, and
// here the change is INVALID with that reason, so no such line is passed over beside a line that holds.
// The words are matched against the one passage named (lib.passageBlocks), at least three words, each holding a
// letter or a digit, and eight characters, in the normal form of credit.js (lib.normalizeQuote, lib.holdsWords):
// emphasis pairs dropped outside code, a backslash only before a quote mark, the characters of a code span kept as
// written (its spaces too), a curly mark read as a straight one outside code, a run of whitespace outside code as
// one space, the punctuation at the two ends dropped but a foot or inch mark after a digit, letter for letter (one
// exception: a sentence's opening capital written small), starting and ending on a word edge. Exact or refuse: a
// number is whole, its sign, its point, its group mark and its unit stay with it, and no part of a range, a time or
// a quantity stands alone ("30" does not stand in "3:30", "-10%" in "5%-10%", nor "20kg" in "10kg-20kg"); a cut
// that may take part of one is refused (a word straight after a number and a space, a number or a unit before a
// word, an end of a range in words, the inside of a hyphenated word or a pair joined by a slash), and so is a cut
// across an emphasis mark, or one that opens on a mark after the same mark or after a backslash ("<EOF" of "<<EOF").
// The change is valid when the answer holds at least one MOVED BY line and every one of them names a passage the
// packet carried that holds its words; each credit keeps the place of its words in the passage (`at`), and the
// sentence shown is cut around that place, never found by a second search. It is INVALID, the rating shown, when
// the packet carried no passage of another seat (the reason then is that no quote is attributed to another
// seat); when the answer holds no such line; when a line is a credit outside the one form; when a reference names
// no carried passage; when the words are too short; or when the words are not in the passage named, and the
// reason says so when another carried passage holds them.
// No sentence of the answer is read for a credit: no name, no word of saying and no word of denial, in any place,
// gives a credit or takes one away. What a valid flip names comes from the packet: the seat, the passage and the
// model that wrote it (`cited`, `cited_ref`, `cited_pass`, `cited_model`, and `credits`, one for each line), and
// the record prints them. The seat's reason is its own words and is not read. The answer is read once into its
// lines (lib.readAnswer): the seat's own, a quote, code and a rewrite. The answer check reads the words of a
// credit verified against its passage as the passage's, never as the seat's verdict (lib.ratedVerdict), and reads
// Stand only in the seat's own words outside its quotations.
// The packet is read by the fence mark its own build logged (lib.packetMarkOf), never by a mark its text states:
// a brief, a reader's page or a prompt stands above the draft and can hold a fence-shaped line. A packet built
// by a version before the references prints none, and one built before the mark was logged gives none: a
// changed rating that read either is INVALID with that reason, as is one whose packet is not saved. A fault in
// the check stops no script: the change is marked INVALID with the fault named (lib.flipOf). A seat that holds
// its rating should say Stand.
//
// Statuses: first (no earlier rating of its own), stand, held (held without saying Stand),
// flip-valid, flip-invalid, unrated (the first line is not a rating line), missing (no
// answer file), no-rating (the round asked for no rating; nothing to check), failed (a rating
// line the answer check refuses on the contract its packet sent, at the cap in force, as the
// record judges it: a 7, a number out of 1 to 10, a verdict that contradicts it, an answer over
// its cap; no flip is judged on it). Prints one line and a JSON summary, appends flip.checked to
// log.jsonl. Exit 0 for first, stand, held, flip-valid and no-rating; 1 for flip-invalid,
// unrated, missing and failed; 2 on misuse.
// The record shows the seat's rating whatever the status.

var fs=require('fs'), path=require('path');
var lib=require('./lib.js');
var args=lib.parseArgs(process.argv.slice(2));
['run','round','seat'].forEach(function(k){ if(!args[k]||args[k]===true)lib.die('--'+k+' is required'); });
var runDir=path.resolve(args.run);
var seats=lib.readSeats(runDir).seats;
var seat=seats.filter(function(s){return s.id===args.seat;})[0];
if(!seat)lib.die('seat '+args.seat+' is not in seats.json');
if(lib.isFinalRound(args.round))lib.die('a final round has no rating to flip');

var answerPath=path.join(runDir,'rounds',args.round,seat.id+'.answer.md');
var result, sound;
// The answer is judged as the record, the board and the state judge it, before any flip (lib.liveCheck): the
// contract the packet sent, at the cap in force (lib.capInForce), with the sections and the rewrite it asked for and
// the second check's rule, so a rating the answer check refuses (a 7, a number out of 1 to 10, a verdict that
// contradicts it, an answer over its cap, a first check failed on its sections) is a failed read here too, never a flip.
function soundAnswer(){
  var log=lib.readLog(runDir), contract=lib.contractSent(runDir,args.round,answerPath,log);
  var logged=null; log.forEach(function(e){ if(e.event==='answer.checked'&&e.round===args.round&&e.seat===seat.id&&(!e.contract||e.contract===contract))logged=e; });
  return lib.liveCheck(runDir,args.round,seat.id,answerPath,answerBytes.toString('utf8'),lib.capInForce(runDir,args.round,answerPath,logged,log),contract,log);
}
// The answer is read once: its bytes are hashed and its text checked, so the logged hash is the checked text's.
var answerBytes=fs.existsSync(answerPath)?fs.readFileSync(answerPath):null;
if(!answerBytes)result={status:'missing',from:null,to:null,reason:'no answer file'};
else if(lib.contractSent(runDir,args.round,answerPath)==='critique')result={status:'no-rating',from:null,to:null,reason:'this round asked for no rating'};
else if(lib.parseRating(answerBytes.toString('utf8'))!==null&&!(sound=soundAnswer()).ok)result={status:'failed',from:null,to:sound.rating,reason:'the answer fails its contract: '+sound.reasons.join('; ')};
else{
  var held=lib.flipOf(runDir,seat,args.round,seats,answerBytes.toString('utf8')), inputs=held.inputs;
  result=held.flip;
  result.reads_round=inputs.readsRound;
  result.own_previous=inputs.own?inputs.own.round:null;
  result.own_rating=inputs.ownRated?inputs.ownRated.round:null;
}
// The hash of the answer checked: the record of which text this line judged. The record, the board and the
// state never reuse the line; they check the flip again on the files as they stand.
var summary=Object.assign({round:args.round,seat:seat.id},result,{sha256:answerBytes?lib.sha256(answerBytes):null});
lib.appendLog(runDir,Object.assign({event:'flip.checked'},summary));
var line={first:'FIRST rating '+result.to+'/10, nothing earlier to hold or flip',
  stand:'STAND at '+result.to+'/10',held:'HELD at '+result.to+'/10 without saying Stand',
  'flip-valid':'FLIP '+result.from+' to '+result.to+', valid: '+(result.credits||[]).map(function(c){ return lib.creditWords(c,false)+' ['+c.ref+']'; }).join('; '),
  'flip-invalid':'FLIP '+result.from+' to '+result.to+', INVALID: '+result.reason,
  unrated:'UNRATED: the first line is not a rating line',missing:'MISSING: no answer file',
  failed:'FAILED READ: '+result.reason+'; no flip is judged on it',
  'no-rating':'NO RATING: this round asked for none'}[result.status];
process.stdout.write(line+'\n'+JSON.stringify(summary)+'\n');
process.exit(['first','stand','held','flip-valid','no-rating'].indexOf(result.status)>=0?0:1);
