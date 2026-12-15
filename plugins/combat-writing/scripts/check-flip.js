// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// check-flip.js: did this seat change its rating, and if so, did it quote who moved it?
//
//   node check-flip.js --run <run folder> --round <nn-kind> --seat <seat id>
//
// Reads the seat's answer in the round, the seat's latest earlier rating (from the
// packet.built log line, else looked up; an earlier turn that carried no rating is not a
// number to flip from, nor is one that fails the rating contract), and the other seats' answers
// the packet carried, in the round it read. A seat
// whose rating changed must quote a line from another seat's answer, in double quotes,
// attributed to that seat, outside the quotes and in the quote's own sentence (lib.attributedQuotes
// says where else), by id ("seat-2", "seat 2" or "seat2", any case) or, when the name belongs to
// exactly one other seat of the roster the packet named (its packet.built line), by model name;
// the quote is matched word for word, whitespace, quote marks and emphasis marks normalized,
// against the cited seat's answer and its second pass, each apart (lib.quotePassages), starting
// and ending on a word edge (lib.holdsWords names the edges). A quote that does not match there
// marks the flip invalid. A seat that holds its rating should say Stand.
// A carried answer is named by the heading its packet printed over it, the model that wrote it. When
// another model wrote the second pass under it (a fallback between the two passes; the packet says so
// in one line under the heading), each model's name stands for the passage that model wrote, and the
// seat's id for either: a quote credited to the model that did not write its passage is invalid. A model's
// name beside the seat's id holds the credit to the passage that model wrote; the id never widens it. Beside
// the id a name is read by its words, in any case and whatever joins them ("Opus-4.5 (seat-2)" for
// claude-opus-4-5): whole, or by a word that not every name of that seat holds. The model the seat starts on
// now, when it wrote nothing the packet carried, is the wrong model beside the id. With no id in the sentence
// a name is read whole and as written. The point of i.e., e.g., a.k.a., viz., cf. and vs. ends no sentence, nor
// does the point of "No." before a number.
// What else the credit sentence holds can only take the credit away (credit.js, loaded by lib.js): an unresolved
// credit backs no flip, the rating is shown, and the reason ends "the credit is unresolved". Where a name can be
// the writer it is read: in the clause of the name or the id that credits, in the clause that leads into the
// quote up to its word of saying, beside the id, and just after the quote. The credit is unresolved when
//   - a name of another seat's model, or of the writer's own, stands there, by a whole name, the seat key's short
//     name, a run of a name's words or a name with no space ("ClaudeSonnet4.6"), in quote marks or out of them
//     (a model's name in quote marks is a name: `seat-2 ("Cedar") wrote` names Cedar);
//   - a name-like word (a capital or a digit) that is no name of the seat's model or company stands there ("GPT
//     (seat-2)", "seat-2, i.e. GPT,", "..., GPT wrote"), or a version the round does not hold ("Sonnet 4.7",
//     "Sonnet 4" for 4.6, "Claude 3");
//   - both of the seat's models are named and the quote is tied to neither alone (a comparison, a list);
//   - the credit is denied in its own clause: a word of denial before the name ("not Cedar", "unlike Cedar"), or
//     after it before a word of saying or the clause's end ("Cedar did not write"; "seat-2 did not hedge" denies
//     nothing);
//   - the credit stands only after the quote and apart from it.
// A run of a name's words that only one of the seat's models holds is that model ("Sonnet 4.5 (seat-2)" is never
// the 4.6 writer's passage). After the quote, in its sentence or the next, a name is the quote's credit only
// where the words claim it ("..." is Cedar's., "Cedar wrote it.", "(Cedar)", "No, Cedar did."); the writer's own
// reason is no credit, whatever it holds: a person, a product, an hour, a code word, a negative ("On Dana's
// request, ...", "... is right about the API:", "Without an hour the buyer cannot book it."). A name on the line
// above is read with a line that opens on a parenthesised id.
// A valid flip names what was verified, from the packet: the seat, the passage and the model that wrote it
// (`cited`, `cited_pass`, `cited_model`), and the record prints them. A fault in the reading of a credit stops
// no script: the change is marked INVALID with the fault named (lib.flipOf).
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
  'flip-valid':'FLIP '+result.from+' to '+result.to+', valid: quoted '+result.cited,
  'flip-invalid':'FLIP '+result.from+' to '+result.to+', INVALID: '+result.reason,
  unrated:'UNRATED: the first line is not a rating line',missing:'MISSING: no answer file',
  failed:'FAILED READ: '+result.reason+'; no flip is judged on it',
  'no-rating':'NO RATING: this round asked for none'}[result.status];
process.stdout.write(line+'\n'+JSON.stringify(summary)+'\n');
process.exit(['first','stand','held','flip-valid','no-rating'].indexOf(result.status)>=0?0:1);
