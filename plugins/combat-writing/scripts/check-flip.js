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
// A seat whose rating changed credits the words that moved it on one line of its own (lib.movedByOf):
//   MOVED BY [2A]: "the words"
// The label is in capitals after nothing but a list mark, a checkbox and emphasis marks (asterisks, underscores,
// code marks, tildes), which may close it too ("**MOVED BY**", "__MOVED BY__"); a space of any kind stands
// between its two words. The reference stands in square brackets, round ones or bare, its letter in either case,
// a zero before its number or not; the word "Passage" may stand before the bracket or inside it, as the packet
// prints it. A colon or a dash of any width may follow the reference, glued to it or set off by spaces; a sign
// just before a number is the number's own and stays with the words. The words are the whole rest of the line.
// Quote marks around them are dropped (double, single, or code marks in their place; a single mark after a digit
// is a foot or a minute mark and stays, so 5' is not 5"), and so are emphasis marks
// and the marks of a line wrapped whole in them. What is left is matched against the blocks of that one passage
// (lib.passageBlocks), at least three words, each holding a letter or a digit, and eight characters, as
// lib.normalizeQuote and lib.holdsWords match:
// word for word, a run of whitespace as one space, the punctuation at the two ends of the words dropped, the
// first letter in either case, starting and ending on a word edge. A hyphen, a point, a slash or an at sign
// between letters is an edge ("known" stands in "well-known"); a mark that is no space between two digits is
// none, whatever the mark ("30" does not stand in "3:30", nor "20" in a range written with any dash), nor is a dash
// or a slash between numbers that carry a sign or a unit ("$20" does not stand in "$10–$20", nor "20%" in "10%/20%"); a
// number keeps its sign, its point and its unit mark (a hyphen of any width, a degree, a prime); a character of
// no width is none. A word of the seat's
// own on that line, before the words or after them, is part of the words, and they are then found in no passage.
// The change is valid when the answer holds at least one MOVED BY line and every one of them names a passage
// the packet carried that holds its words. It is INVALID, the rating shown, when the packet carried no passage
// of another seat (a round that shares nothing: the reason then is that no quote is attributed to another
// seat); when the answer holds no such line; when a line opens on the label and holds no reference; when a line
// is a credit in form that cannot be read (the label in capitals with a reference in brackets after it, where
// the label does not open the line or stands behind a tag, a table mark or a quote mark: lib.movedByOf), so no
// such line is passed over beside a line that holds; when a
// reference names no carried passage; when the words are too short; or when the words are not in the passage
// named, and the reason says so when another carried passage holds them.
// No sentence of the answer is read for a credit: no name, no word of saying and no word of denial, in any
// place, gives a credit or takes one away; only a line that shows the label and a reference, a credit in form,
// takes one away (above). What a valid flip names comes from the packet: the seat, the passage
// and the model that wrote it (`cited`, `cited_ref`, `cited_pass`, `cited_model`, and `credits`, one for each
// line), and the record prints them. The seat's reason is its own words and is not read.
// A line that opens on ">" is quoted material and no line of the seat's own; a line inside a rewrite, between a
// complete pair of its fence lines, is the rewrite's; a line inside a code fence (``` or ~~~) is quoted material,
// as the rating check reads it. The answer check reads the words of a MOVED BY line as the passage's, the whole
// rest of the line when the passage it names holds them, else from the opening quote mark to the one that closes
// it, never as the seat's own verdict (lib.ratedVerdict). "Moved by" in another case is the label only where `[2A]:`
// follows it, brackets and colon both.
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
