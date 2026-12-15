// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// flip_check.js: a seat that changes its rating must quote who moved it, word for word,
// attributed to the right seat; a seat that holds says Stand.
//
// Runs the REAL new-run.js, packet.js and check-flip.js from plugins/combat-writing/
// scripts as child processes in a temporary project (never a re-implementation), and the
// REAL lib.checkFlip on the same texts, and pins that both agree.
//
// What it pins:
//   - first: a seat with no earlier answer is "first", exit 0.
//   - stand: the same rating with the word Stand is "stand", exit 0; without Stand it is
//     "held", exit 0, with a reason.
//   - flip-valid: a changed rating with a quote in double quotes, word for word, on a
//     line naming the quoted seat by id, is "flip-valid" and names the cited seat;
//     curly quotes and extra whitespace still match; "seat-2", "Seat 2", "seat2" and
//     "SEAT-2" all name seat-2, while "seat-12" and "seating" name nobody; the quote on
//     the line after the name matches.
//   - model name: a line naming the quoted seat by its model name alone attributes the
//     quote when that name belongs to exactly one other seat; a name two seats share, a
//     company name, or a partial name attributes nothing.
//   - flip-invalid, misattributed: the quote is real but credited to the wrong seat.
//   - flip-invalid, altered: the quote has a changed word.
//   - flip-invalid, no quote: a changed rating with no attributed quote.
//   - flip-invalid, self-quote: quoting one's own earlier turn does not count.
//   - a quote under three words does not count.
//   - edges: emphasis marks are no word, but an asterisk or underscore run between two word
//     characters stays and joins them ("2*3", "seat__total"); an underscore or apostrophe between letters, a point or
//     comma between digits, and a sign before a number join; a quote's own leading sign is kept
//     (found only where the source holds it, never after a range's dash), on the flip check and
//     the canon match alike; minimums on the normalized quote; a
//     model name attributes only whole (Beacon is not BeaconPlus).
//   - check-flip.js reads the answer once: the logged hash is the checked text's. The verdict
//     follows the packet the seat was sent: the answers it carried and the earlier rating it stated
//     (lib.packetCarried), never the files as they stand later; a packet rebuilt after the answer's
//     check keeps its earlier version, and an answer with no packet saved is read from the files and
//     says so. An earlier rating that fails the rating contract (99/10, a 7) is no baseline.
//   - whole words: a quote found only inside longer words ("safe to publish" in "unsafe to
//     publish", "find none" in "find nonexistent") is flip-invalid; lib.holdsWords, the one test.
//   - a seat with no answer file is "missing", exit 1; a non-rating first line is
//     "unrated", exit 1; every check appends flip.checked to the log.
//   - check-flip.js refuses a final round and an unknown seat (exit 2).
//   - Astra's read of 0228f96, each case Astra's input: quotes pair left to right, so a short pair
//     never opens a quote (1); the seat is named outside the quotes, alone, in the quote's sentence or
//     the sentence before a quote that stands alone (2); a name is read against the roster the packet
//     logged, so a later fallback renames no seat in an earlier round (3) and a model name two seats
//     carry names neither when one did not answer (8); the plugin's heading over a second pass is no
//     seat's words and no quote spans the two passages (5); a number keeps its sign, point, fraction,
//     currency and percent (6); check-flip.js judges no flip on an answer the answer check refuses (7);
//     Beacon is not named inside Beacon-Pro, nor seat-2 inside seat-2β (9); every view holds an
//     answer to the cap its packet sent when no check of it is logged (13); a literal asterisk or
//     underscore stays and a grade keeps its sign (14). Findings 6 and 14 on the canon match too.
//   - Two models wrote for one seat (a fallback between the two passes of a first round): the next packet heads
//     the answer with the model that wrote it and says under the heading who wrote the second pass
//     (lib.crewPassByLine); a quote is credited to the model that wrote its passage or to the seat by its id, and
//     a credit to the seat's other model is invalid with the reason "did not write: misattributed"; a seat one
//     model wrote for is as before; the line inside an answer fence names no model.
//   - The matrix for such a seat: each way of naming it (a model, the id, a model beside the id in five orders,
//     both models, another seat's name) against each passage, for a fall to a named model, a fall to the
//     session's own model, a fall after the answers and three seats with one name twice; the id never widens a
//     credit a model's name narrowed; the names of both of the seat's models leave the credit unresolved unless
//     the quote is tied to one of them. Beside the id a name is read by its words: spellings of a model id
//     ("Opus-4.5", "CLAUDE-OPUS-4-5"), a dated id, names apart by a number, one name inside the other, a word
//     joined to the name, an unreported first writer, another seat's name in another case; with no id a name is
//     read whole. An abbreviation's point ends no sentence; a no-break space and U+2010 or U+2011 are a space
//     and a hyphen; four lines of 200,000 characters of names are read in under three seconds.
//   - The heading a packet prints is read back whole (lib.nameAndCompany): a local seat, whose company and
//     provider each hold a parenthesis, is credited by its model's name; 100 names with parentheses and commas
//     come back as written, from the heading and from the line that names a second pass's writer, and a long
//     run of parentheses is read at once.
//   - The second recheck of the outside audit (on 27df800), lib.creditLeft: a second name in the sentence never
//     makes a wrong credit valid (a comparison with "vs.", a negation, a list: the credit is the name tied to the
//     quote, or it is unresolved), each row both ways, on the real scripts and in the record and the state; a
//     name of another seat's model or of the reader's own beside the right id is unresolved, by the short name
//     the seat key prints, a run of a name's words or another case; the version tells two writers of one family
//     apart; a name-like word that is no name of the seat, linked to its id, is unresolved, and a version that
//     runs past every name; "No." before a number ends no sentence; the true credits beside each stay valid;
//     four lines of 200,000 characters of a roster's names are read in under three seconds. What two readers
//     outside the build found before the push: an unknown name in any shape beside the id, before the quote or
//     trailing it; a name with no space; a "v" before a version; the true writer denied or set apart while
//     another is credited; a credit that trails the quote outranks one before it; a third reader: the credit in
//     the sentence after the quote ("..." is GPT-5's.), a version cut short or not the round's.
//   - The third recheck (on 963088c): a reply that holds "constructor" finishes its round, with the real scripts,
//     and the record and the board hold round two; no word a table could inherit throws, as a word of a reply
//     or as a model's name; a fault planted in the reading of a credit stops no render and is named on the
//     INVALID mark; a model's name in quote marks is read as a name, straight or curly, known or not, while
//     the evidence stays masked; a word of denial in the writer's own reason after the quote takes nothing
//     away, and one before a claimed name does; a name or a time from the draft in a clause of its own, and
//     "did not hedge", leave a right credit valid; a name on the line above a line that opens on its id is read
//     with it; the record names the model that wrote the quoted line. A fourth reader: a label in quote marks
//     wherever it stands, a name claimed after the quote in other words, a seat with an odd id (nothing thrown,
//     nothing that never ends), a line of 200,000 characters of ids in under three seconds; the writer's own
//     reason ("Not OAuth2.", "Given Dana, ...") leaves a right credit valid.
//
// Run from the repo root:   node tests/flip_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var scripts=path.join(__dirname,'..','plugins','combat-writing','scripts');
var lib=require(path.join(scripts,'lib.js'));
var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-flip-'));
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function node(script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:proj,encoding:'utf8'}); }
function logOf(run){ return fs.readFileSync(path.join(run,'log.jsonl'),'utf8').trim().split('\n').filter(Boolean).map(function(l){return JSON.parse(l);}); }

fs.writeFileSync(path.join(proj,'draft.md'),'Dear board, buy the company.\n');
// The crew is two fresh readers by default (Part 87, 2026-11-02; one from 2026-10-09 until then), never padded past that: the extra
// seats a test needs are written into seats.json the way the add-on's crew_register writes an
// outside seat (a provider field), so packet.js seats them; a fresh reader past the second it refuses.
// An answer in a round that shares, in the two sections its packet asks for: the rating line, then Answer, then To the crew.
function sect(t){ var m=/^(RATING: \d+\/10)\n/.exec(t); var body=m?t.slice(m[0].length):t; return (m?m[1]+'\n\n':'')+'Answer\n\n'+body.trimEnd()+'\n\nTo the crew\n\nNothing more to the crew.\n'; }
function seatMore(run,n,model,company){ var f=path.join(run,'seats.json'); var sj=JSON.parse(fs.readFileSync(f,'utf8')); for(var i=sj.seats.length+1;i<=n;i++)sj.seats.push({id:'seat-'+i,model:model,company:company||'Anthropic',provider:'test-fixture',source:'test fixture: an outside seat as the add-on would register it'}); fs.writeFileSync(f,JSON.stringify(sj,null,2)+'\n'); return run; }
var run=seatMore(node('new-run.js',['--readers','1','--draft','draft.md','--name','flip','--model','Test Model']).stdout.trim(),3,'Test Model');
var seats=JSON.parse(fs.readFileSync(path.join(run,'seats.json'),'utf8')).seats;
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--run',run,'--round','01-sparring','--seat',s]); });
var r1=path.join(run,'rounds','01-sparring');
var S2LINE='The board will ask for numbers and find none.';
var S3LINE='The close reads like an apology, not an ask.';
fs.writeFileSync(path.join(r1,'seat-1.answer.md'),'RATING: 8/10\nThe ask lands in the first line.\n');
fs.writeFileSync(path.join(r1,'seat-2.answer.md'),'RATING: 4/10\nThere is no evidence. '+S2LINE+'\n');
fs.writeFileSync(path.join(r1,'seat-3.answer.md'),'RATING: 6/10\n'+S3LINE+' Fix the close.\n');
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--run',run,'--round','02-battle','--seat',s,'--rerate']); });
var r2=path.join(run,'rounds','02-battle');

// The packet states what the checker holds a flip to (card 625): the quote in double quotes, word for word,
// at least three words, the seat named alone outside the quotes in the quote's sentence or the sentence before
// a quote that stands alone.
var pk2=fs.readFileSync(path.join(r2,'seat-1.packet.md'),'utf8');
check(pk2.indexOf('If your new rating differs from your latest one, quote the line that moved you in double quotes, word for word, on one line, at least three words and eight characters, and name the seat it came from, and no other seat, outside the quotes in the same sentence, or in the sentence just before when the quote stands alone; then say why.')>=0,'packet: a rerate packet that carries other seats states the flip quote\'s minimum and where the seat is named');

// Each case: write seat-1's round-2 answer, run check-flip, compare with lib.checkFlip.
var prevAnswers=lib.roundAnswers(run,'01-sparring',seats);
var ownPrev=prevAnswers[0].text;
function flipCase(name,seatId,text,wantStatus,wantExit,extra){
  var f=path.join(r2,seatId+'.answer.md');
  if(text===null){ if(fs.existsSync(f))fs.unlinkSync(f); }
  else fs.writeFileSync(f,sect(text));
  var r=node('check-flip.js',['--run',run,'--round','02-battle','--seat',seatId]);
  var lines=r.stdout.trim().split('\n'); var sum=null; try{sum=JSON.parse(lines[lines.length-1]);}catch(e){}
  check(r.status===wantExit,name+': expected exit '+wantExit+', got '+r.status+' ('+lines[0]+')');
  check(sum&&sum.status===wantStatus,name+': expected status '+wantStatus+', got '+(sum&&sum.status)+' ('+lines[0]+')');
  if(text!==null){
    var seat=seats.filter(function(s){return s.id===seatId;})[0];
    var own=prevAnswers.filter(function(a){return a.seat.id===seatId&&!a.missing;})[0];
    var mine=lib.checkFlip(text,seat,own?own.text:null,prevAnswers);
    check(mine.status===wantStatus,name+': lib.checkFlip says '+mine.status+', expected '+wantStatus);
  }
  if(extra)extra(sum,lines[0]);
  return sum;
}

flipCase('stand','seat-1','RATING: 8/10\nStand. seat-2 wants numbers, but the board has them already.\n','stand',0);
flipCase('held without Stand','seat-1','RATING: 8/10\nI keep my number. seat-2 wants numbers.\n','held',0,function(s){check(/Stand/.test(s.reason||''),'held: no reason naming Stand');});
flipCase('flip valid, seat id on the line','seat-1','RATING: 6/10\nseat-2 wrote "'+S2LINE+'" and that moved me from 8 to 6.\n','flip-valid',0,function(s){check(s.cited==='seat-2'&&s.from===8&&s.to===6,'flip valid: wrong cited/from/to '+JSON.stringify(s));});
flipCase('flip valid, curly quotes and spacing','seat-1','RATING: 6/10\nseat-2 said “The board   will ask for numbers and find none.”  Right.\n','flip-valid',0);
flipCase('flip valid, "Seat 2" with a space','seat-1','RATING: 6/10\nSeat 2 put it plainly: "'+S2LINE+'"\n','flip-valid',0,function(s){check(s.cited==='seat-2','Seat 2: cited '+s.cited);});
flipCase('flip valid, "seat2" with nothing','seat-1','RATING: 6/10\nseat2 put it plainly: "'+S2LINE+'"\n','flip-valid',0);
flipCase('flip valid, "SEAT-2" uppercase','seat-1','RATING: 6/10\nSEAT-2 put it plainly: "'+S2LINE+'"\n','flip-valid',0);
flipCase('flip invalid, "seat-12" does not name seat-2 or seat-1','seat-1','RATING: 6/10\nseat-12 put it plainly: "'+S2LINE+'"\n','flip-invalid',1,function(s){check(/no quote/.test(s.reason||''),'seat-12: should count as no attribution, reason "'+s.reason+'"');});
flipCase('flip invalid, "seating" is not a seat','seat-1','RATING: 6/10\nThe seating 2 rows back said "'+S2LINE+'"\n','flip-invalid',1);
flipCase('flip invalid, shared model name alone is ambiguous','seat-1','RATING: 6/10\nTest Model wrote "'+S2LINE+'" and moved me.\n','flip-invalid',1,function(s){check(/no quote/.test(s.reason||''),'shared model name: should count as no attribution, reason "'+s.reason+'"');});
flipCase('flip valid, name on the line before','seat-1','RATING: 6/10\nWhat moved me was seat-3:\n"'+S3LINE+'"\nThat is right.\n','flip-valid',0,function(s){check(s.cited==='seat-3','name on the line before: cited '+s.cited);});
flipCase('flip invalid, misattributed','seat-1','RATING: 6/10\nseat-3 wrote "'+S2LINE+'" and that moved me.\n','flip-invalid',1,function(s){check(/misattributed|altered/.test(s.reason||''),'misattributed: reason is "'+s.reason+'"');});
flipCase('flip invalid, altered','seat-1','RATING: 6/10\nseat-2 wrote "The board will ask for figures and find none." and that moved me.\n','flip-invalid',1);
flipCase('flip invalid, no quote','seat-1','RATING: 6/10\nseat-2 convinced me that the evidence is thin.\n','flip-invalid',1,function(s){check(/no quote/.test(s.reason||''),'no quote: reason is "'+s.reason+'"');});
flipCase('flip invalid, self quote','seat-1','RATING: 6/10\nseat-1 wrote "The ask lands in the first line." and I no longer believe it.\n','flip-invalid',1);
flipCase('flip invalid, two-word quote','seat-1','RATING: 6/10\nseat-2 wrote "find none." and that moved me.\n','flip-invalid',1);
flipCase('unrated','seat-1','My rating is 6/10 now.\nBecause seat-2.\n','unrated',1);
flipCase('missing','seat-1',null,'missing',1);
// seat-2 holds; seat-3 flips with a valid quote of seat-2.
flipCase('seat-2 stand','seat-2','RATING: 4/10\nStand. Nothing here adds evidence.\n','stand',0);
flipCase('seat-3 flips on seat-2','seat-3','RATING: 4/10\nseat-2 is right: "'+S2LINE+'" I was grading the prose, not the case.\n','flip-valid',0,function(s){check(s.cited==='seat-2'&&s.from===6&&s.to===4,'seat-3 flip: '+JSON.stringify(s));});

// Word for word means whole words: a quote found only inside longer words is not in the answer
// (card 625: "safe to publish" passed inside "unsafe to publish"). Read through lib.checkFlip on
// texts made here, so the flip.checked count of the run above is untouched.
var W2='RATING: 4/10\nThe letter is unsafe to publish as written. The board will ask for numbers and find nonexistent ones.\n';
var wordCarried=[{seat:seats[0],text:ownPrev},{seat:seats[1],text:W2}];
function wordCase(name,quote,want){
  var res=lib.checkFlip('RATING: 6/10\nseat-2 wrote "'+quote+'" and that moved me.\n',seats[0],ownPrev,wordCarried);
  check(res.status===want,'whole words, '+name+': lib.checkFlip says '+res.status+', expected '+want);
}
wordCase('a quote inside a longer first word','safe to publish as written','flip-invalid');
wordCase('a quote inside a longer last word','ask for numbers and find none','flip-invalid');
wordCase('the same words, whole','unsafe to publish as written','flip-valid');
wordCase('whole words in the middle of a sentence','The board will ask for numbers','flip-valid');
wordCase('whole words at the end of the answer','find nonexistent ones','flip-valid');
check(typeof lib.holdsWords==='function'&&lib.holdsWords('unsafe to publish','safe to publish')===false&&lib.holdsWords('it is safe to publish.','safe to publish')===true&&lib.holdsWords('safe to publish','safe to publish')===true&&lib.holdsWords('café to publish','é to publish')===false&&lib.holdsWords('2026 plans','026 plans')===false&&lib.holdsWords('a safe to publish, b','safe to publish')===true,'lib.holdsWords: found only where the match starts and ends on a word edge');

// The edges of a word, read harder (card 625, the read of 5a75a1c): emphasis marks are not words; an
// underscore or an apostrophe between two letters joins them; a point or a comma between two digits joins
// them; a sign or a dash before a number is part of it. Each case: the cited answer, the quote, the status.
function edgeCase(name,cited,quote,want){
  var res=lib.checkFlip('RATING: 6/10\nseat-2 wrote "'+quote+'" and that moved me.\n',seats[0],ownPrev,[{seat:seats[0],text:ownPrev},{seat:seats[1],text:'RATING: 4/10\n'+cited+'\n'}]);
  check(res.status===want,'edges, '+name+': lib.checkFlip says '+res.status+', expected '+want);
}
edgeCase('underscore emphasis is no word','The close is __missing price information__ and the board will see it.','missing price information','flip-valid');
edgeCase('star emphasis is no word','The close is **missing price information** and the board will see it.','missing price information','flip-valid');
edgeCase('single underscore emphasis','The close is _missing price information_ today.','missing price information','flip-valid');
edgeCase('an underscore inside an identifier joins','The field seat_total said this clearly enough.','total said this clearly','flip-invalid');
edgeCase('an apostrophe inside a word joins','Please don\'t cut this line from the letter.','t cut this line','flip-invalid');
edgeCase('a curly apostrophe inside a word joins','Please don’t cut this line from the letter.','t cut this line','flip-invalid');
edgeCase('the whole contraction','Please don\'t cut this line from the letter.','don\'t cut this line','flip-valid');
edgeCase('a decimal point joins','The tool costs 1.25 per user each month.','25 per user each month','flip-invalid');
edgeCase('the whole decimal','The tool costs 1.25 per user each month.','1.25 per user each month','flip-valid');
edgeCase('a thousands comma joins','The plan costs 1,250 per user each year.','250 per user each year','flip-invalid');
edgeCase('a minus sign belongs to its number','Throughput drops -100 per day under load.','100 per day under load','flip-invalid');
edgeCase('a plus sign belongs to its number','Signups rose +100 per day after launch.','100 per day after launch','flip-invalid');
// A quote that opens with a negative number keeps its sign (the cross-read of b04f202): normalizing once
// trimmed the quote's leading "-", and the sign rule then refused the match after the source's "-"; the
// same trim passed a sign the source never had.
edgeCase('a quote that opens with a minus sign keeps it','Throughput is -100 per day for each seat.','-100 per day for each seat','flip-valid');
edgeCase('a sign the source never had','Throughput is 100 per day for each seat.','-100 per day for each seat','flip-invalid');
// An asterisk or an underscore run between two word characters is no emphasis (the recheck of d96b511): it
// stays, and it joins what stands on both sides, so "2*3" is neither "23" nor "3", and "seat__total" holds
// no "total".
edgeCase('an asterisk between digits is no emphasis','The cost is 2*3 per seat.','The cost is 23 per seat','flip-invalid');
edgeCase('the whole product','The cost is 2*3 per seat.','The cost is 2*3 per seat','flip-valid');
edgeCase('an asterisk inside a product joins','The cost is 2*3 per seat.','3 per seat','flip-invalid');
edgeCase('a double underscore inside a name joins','The field seat__total said this clearly.','total said this clearly','flip-invalid');
edgeCase('the whole double-underscore name','The field seat__total said this clearly.','seat__total said this clearly','flip-valid');
check(lib.canonMatch('The cost is 23 per seat.','The cost is 2*3 per seat.').status==='not-found'&&lib.canonMatch('The cost is 2*3 per seat.','The cost is 2*3 per seat.').status==='matches'&&lib.canonMatch('The **cost** is fair.','The cost is fair.').status==='matches','canonMatch: an asterisk between digits stays, emphasis still goes');
edgeCase('a range dash is no sign','Aim for 80-100 per day for each seat.','-100 per day for each seat','flip-invalid');
edgeCase('a quote that opens with a plus sign','Signups rose +100 per day for each seat.','+100 per day for each seat','flip-valid');
check(lib.normalizeQuote('"-100 per day"')==='-100 per day'&&lib.normalizeQuote('- 100 per day')==='100 per day'&&lib.normalizeQuote('--100 per day')==='-100 per day','normalizeQuote: a sign just before a digit is kept, a dash standing alone is trimmed; got '+JSON.stringify([lib.normalizeQuote('"-100 per day"'),lib.normalizeQuote('- 100 per day'),lib.normalizeQuote('--100 per day')]));
check(lib.canonMatch('-100 per day for each seat.','Our numbers: -100 per day for each seat.').status==='matches'&&lib.canonMatch('-100 per day for each seat.','Our numbers: 100 per day for each seat.').status==='not-found','canonMatch: a canon paragraph that opens with a negative number is found only with its sign');
edgeCase('a decimal after the quote joins','The price per user is 1.25 today.','The price per user is 1','flip-invalid');
edgeCase('a sentence point after a number is an edge','The price per user is 25. That is fair.','The price per user is 25','flip-valid');
// The minimums hold on the quote as normalized (card 625): padding inside the quotes is no character.
var padded=lib.attributedQuotes('seat-2 wrote "I am ok   " and that moved me.',seats[0],[seats[1]]);
check(padded.length===0,'minimums: a quote of three words that is under eight characters once normalized counts for nothing, got '+JSON.stringify(padded));
var full=lib.attributedQuotes('seat-2 wrote "I am ok now" and that moved me.',seats[0],[seats[1]]);
check(full.length===1,'minimums: three words of eight characters count, got '+JSON.stringify(full));
// The writer is one of the seats a sentence names (Astra's recheck of 0f0d0dc, P1 2). A sentence naming the
// writer and one other seat names two, so its quote is credited to neither: "seat-2 disagrees but seat-1 wrote"
// from seat-1 is seat-1's own line, never seat-2's. The writer is named by its seat id, and by its model when no
// other seat shares that model; a model the writer shares names the other seat, as a model name always has.
var selfAndOther=lib.attributedQuotes('seat-2 disagrees but seat-1 wrote "the close is weak here" today.',seats[0],[seats[1]]);
check(selfAndOther.length===0,'self-attribution: a sentence naming the writer (seat-1) and seat-2 credits the quote to neither, got '+JSON.stringify(selfAndOther.map(function(q){return q.seat.id;})));
var atlas={id:'seat-1',model:'Atlas',company:'Company A'}, beaconB={id:'seat-2',model:'Beacon',company:'Company B'};
var selfByModel=lib.attributedQuotes('Beacon disagrees but Atlas wrote "the close is weak here" today.',atlas,[atlas,beaconB]);
check(selfByModel.length===0,'self-attribution: the writer named by its own model (Atlas) and seat-2 by its model credits neither, got '+JSON.stringify(selfByModel.map(function(q){return q.seat.id;})));
var twinA={id:'seat-1',model:'Twin Model',company:'Company A'}, twinB={id:'seat-2',model:'Twin Model',company:'Company A'};
var sharedModel=lib.attributedQuotes('Twin Model, seat-2, wrote "the close is weak here" today.',twinA,[twinA,twinB]).map(function(q){return q.seat.id;});
check(sharedModel.join(',')==='seat-2','self-attribution: a model the writer shares names the other seat, so "Twin Model, seat-2" credits seat-2, got '+sharedModel.join(','));
var sharedAlone=lib.attributedQuotes('Twin Model wrote "the close is weak here" today.',twinA,[twinA,twinB]).map(function(q){return q.seat.id;});
check(sharedAlone.join(',')==='seat-2','self-attribution: a shared model name alone still names the one other seat that holds it, got '+sharedAlone.join(','));
var selfFlip=lib.checkFlip('RATING: 6/10\nseat-2 disagrees but seat-1 wrote "the close is weak here" and I hold to it.\n',seats[0],ownPrev,[{seat:seats[0],text:ownPrev},{seat:seats[1],text:'RATING: 4/10\nI agree the close is weak here.\n'}]);
check(selfFlip.status==='flip-invalid','self-attribution: a changed rating whose only quote is credited to the writer itself is INVALID, even when the words stand in seat-2\'s answer; got '+selfFlip.status);

// A model name attributes only as a whole name (card 625): Beacon is not credited for BeaconPlus.
var beacon={id:'seat-2',model:'Beacon',company:'Company B'}, beaconPlus={id:'seat-3',model:'BeaconPlus',company:'Company C'};
var byPlus=lib.attributedQuotes('BeaconPlus wrote "the close is weak here" today.',seats[0],[beacon,beaconPlus]).map(function(q){return q.seat.id;});
check(byPlus.join(',')==='seat-3','model names: BeaconPlus names seat-3 alone, got '+byPlus.join(','));
var byBeacon=lib.attributedQuotes('As Beacon put it, "the close is weak here" today.',seats[0],[beacon,beaconPlus]).map(function(q){return q.seat.id;});
check(byBeacon.join(',')==='seat-2','model names: Beacon at a comma names seat-2, got '+byBeacon.join(','));
var byBeaconEnd=lib.attributedQuotes('"The close is weak here" was said by Beacon.',seats[0],[beacon,beaconPlus]).map(function(q){return q.seat.id;});
check(byBeaconEnd.join(',')==='seat-2','model names: Beacon before a sentence point names seat-2, got '+byBeaconEnd.join(','));
// A possessive is the whole name: "qwen3-max's line" names qwen3-max, in either apostrophe.
[["qwen3-max's line \"the close is weak here\" moved me.",'straight','seat-2'],["qwen3-max’s line \"the close is weak here\" moved me.",'curly','seat-2'],["openai/gpt-oss-120b's point, \"the close is weak here\", moved me.",'a slash in the id','seat-3']].forEach(function(c){
  var got=lib.attributedQuotes(c[0],seats[0],[{id:'seat-2',model:'qwen3-max',company:'Alibaba'},{id:'seat-3',model:'openai/gpt-oss-120b',company:'OpenAI'}]).map(function(q){return q.seat.id;});
  check(got.join(',')===c[2],'model names: a possessive names '+c[2]+' alone ('+c[1]+'), got '+got.join(','));
});
check(lib.attributedQuotes("qwen3-maxs said \"the close is weak here\" today.",seats[0],[{id:'seat-2',model:'qwen3-max',company:'Alibaba'}]).length===0,'model names: a longer word that is no possessive names nobody');
var dotted=lib.attributedQuotes('Model 5.5 wrote "the close is weak here" today.',seats[0],[{id:'seat-2',model:'Model 5',company:'Company B'},{id:'seat-3',model:'Model 5.5',company:'Company B'}]).map(function(q){return q.seat.id;});
check(dotted.join(',')==='seat-3','model names: Model 5 is not named inside Model 5.5, got '+dotted.join(','));

// Attribution by model name, on its own: a run whose seats carry different model names (seats.json
// edited after creation, as the add-on will write it), where the attributing line holds no seat id.
var run3=seatMore(node('new-run.js',['--readers','1','--draft','draft.md','--name','models']).stdout.trim(),3,'model unreported');
var sj=JSON.parse(fs.readFileSync(path.join(run3,'seats.json'),'utf8'));
sj.seats[0].model='Alpha One'; sj.seats[0].company='Company A';
sj.seats[1].model='Beta Two'; sj.seats[1].company='Company B';
sj.seats[2].model='Beta Two'; sj.seats[2].company='Company B';
fs.writeFileSync(path.join(run3,'seats.json'),JSON.stringify(sj,null,2)+'\n');
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--run',run3,'--round','01-sparring','--seat',s]); });
var r31=path.join(run3,'rounds','01-sparring');
fs.writeFileSync(path.join(r31,'seat-1.answer.md'),'RATING: 8/10\nFine as it is.\n');
fs.writeFileSync(path.join(r31,'seat-2.answer.md'),'RATING: 4/10\n'+S2LINE+'\n');
fs.writeFileSync(path.join(r31,'seat-3.answer.md'),'RATING: 6/10\n'+S3LINE+'\n');
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--run',run3,'--round','02-battle','--seat',s,'--rerate']); });
var r32=path.join(run3,'rounds','02-battle');
function modelCase(name,seatId,text,wantStatus,wantExit,extra){
  fs.writeFileSync(path.join(r32,seatId+'.answer.md'),sect(text));
  var r=node('check-flip.js',['--run',run3,'--round','02-battle','--seat',seatId]);
  var lines=r.stdout.trim().split('\n'); var sum=null; try{sum=JSON.parse(lines[lines.length-1]);}catch(e){}
  check(r.status===wantExit&&sum&&sum.status===wantStatus,name+': expected '+wantStatus+' exit '+wantExit+', got '+(sum&&sum.status)+' exit '+r.status+' ('+lines[0]+')');
  if(extra)extra(sum);
}
// seat-2 flips, naming seat-1 by its unique model name only.
modelCase('model name alone, unique','seat-2','RATING: 6/10\nAlpha One has a point: "Fine as it is." The structure holds.\n','flip-valid',0,function(s){check(s.cited==='seat-1','model name alone: cited '+s.cited);});
// seat-1 flips, naming "Beta Two", which two other seats share: ambiguous, no attribution.
modelCase('model name alone, shared','seat-1','RATING: 6/10\nBeta Two wrote "'+S2LINE+'" and moved me.\n','flip-invalid',1,function(s){check(/no quote/.test(s.reason||''),'shared model name: reason "'+s.reason+'"');});
// The company name is not an attribution.
modelCase('company name alone','seat-1','RATING: 6/10\nCompany B wrote "'+S2LINE+'" and moved me.\n','flip-invalid',1);
// A partial model name is not an attribution.
modelCase('partial model name','seat-2','RATING: 6/10\nAlpha said "Fine as it is." and I agree.\n','flip-invalid',1);

// A seat with no earlier answer is first.
var run2=seatMore(node('new-run.js',['--readers','1','--draft','draft.md','--name','first']).stdout.trim(),2,'model unreported');
node('packet.js',['--run',run2,'--round','01-sparring','--seat','seat-1']);
fs.writeFileSync(path.join(run2,'rounds','01-sparring','seat-1.answer.md'),'RATING: 8/10\nFine.\n');
var rf=node('check-flip.js',['--run',run2,'--round','01-sparring','--seat','seat-1']);
check(rf.status===0&&/"status":"first"/.test(rf.stdout),'first: expected status first exit 0, got '+rf.status+' '+rf.stdout.split('\n')[0]);

// A rating across a round that asked for none (ruled 2026-10-09): seat-1 rates 8 in sparring,
// gives a critique in 02-battle (no --rerate), then rates 6 in 03-battle with --rerate, quoting
// seat-2's 02-battle critique. The flip is from 8, the latest earlier rating, and the quote is
// matched against the round the packet carried (02-battle). The critique round itself has no
// rating to check.
var run4=seatMore(node('new-run.js',['--readers','1','--draft','draft.md','--name','across','--model','Test Model']).stdout.trim(),2,'Test Model');
['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',run4,'--round','01-sparring','--seat',s]); });
fs.writeFileSync(path.join(run4,'rounds','01-sparring','seat-1.answer.md'),'RATING: 8/10\nFine as it is.\n');
fs.writeFileSync(path.join(run4,'rounds','01-sparring','seat-2.answer.md'),'RATING: 4/10\nThin.\n');
['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',run4,'--round','02-battle','--seat',s]); });
var C2LINE='The numbers you cite are not in the letter.';
fs.writeFileSync(path.join(run4,'rounds','02-battle','seat-1.answer.md'),sect('seat-2 wrote "Thin." and I half agree.\n'));
fs.writeFileSync(path.join(run4,'rounds','02-battle','seat-2.answer.md'),sect(C2LINE+' Stand.\n'));
var nr=node('check-flip.js',['--run',run4,'--round','02-battle','--seat','seat-1']);
check(nr.status===0&&/"status":"no-rating"/.test(nr.stdout),'critique round: check-flip should say no-rating and exit 0, got '+nr.status+' '+nr.stdout.split('\n')[0]);
['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',run4,'--round','03-battle','--seat',s,'--rerate']); });
fs.writeFileSync(path.join(run4,'rounds','03-battle','seat-1.answer.md'),sect('RATING: 6/10\nseat-2 wrote "'+C2LINE+'" and that moved me.\n'));
var ar=node('check-flip.js',['--run',run4,'--round','03-battle','--seat','seat-1']);
var arSum=null; try{arSum=JSON.parse(ar.stdout.trim().split('\n').pop());}catch(e){}
check(ar.status===0&&arSum&&arSum.status==='flip-valid'&&arSum.from===8&&arSum.to===6&&arSum.cited==='seat-2'&&arSum.own_rating==='01-sparring'&&arSum.own_previous==='02-battle'&&arSum.reads_round==='02-battle','across a critique round: expected flip-valid from 8 to 6 citing seat-2, got '+JSON.stringify(arSum));
fs.writeFileSync(path.join(run4,'rounds','03-battle','seat-1.answer.md'),sect('RATING: 8/10\nStand. seat-2 wrote "'+C2LINE+'" but the letter does not need them.\n'));
var st=node('check-flip.js',['--run',run4,'--round','03-battle','--seat','seat-1']);
check(st.status===0&&/"status":"stand"/.test(st.stdout)&&/"from":8/.test(st.stdout),'across a critique round: holding the latest rating should be stand, got '+st.stdout.split('\n')[0]);
// An N round with --rerate carries no other seat: a changed rating has no quote to rest on.
fs.writeFileSync(path.join(proj,'n.md'),'Answer the close.\n');
['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',run4,'--round','04-battle','--seat',s,'--n','n.md','--rerate']); });
fs.writeFileSync(path.join(run4,'rounds','04-battle','seat-1.answer.md'),sect('RATING: 4/10\nseat-2 wrote "'+C2LINE+'" and on the close I now agree.\n'));
var nn=node('check-flip.js',['--run',run4,'--round','04-battle','--seat','seat-1']);
check(nn.status===1&&/"status":"flip-invalid"/.test(nn.stdout)&&/"from":8/.test(nn.stdout)&&/no quote attributed/.test(nn.stdout),'N with rerate: a changed rating should be a flip with no quote to rest on, got '+nn.stdout.split('\n')[0]);

// The log carries every check.
var flips=logOf(run).filter(function(e){return e.event==='flip.checked';});
check(flips.length===20,'log: expected 20 flip.checked lines, got '+flips.length);
check(flips.every(function(e){return e.round==='02-battle'&&typeof e.status==='string'&&e.ts;}),'log: a flip.checked line is malformed');

// A changed answer (card 625): check-flip logs the sha256 of the text it checked; the record, the board and
// the state never reuse a flip.checked line, they check the flip again on the files as they stand, so a
// changed answer reads as the text it holds now.
var f3=path.join(r2,'seat-3.answer.md');
fs.writeFileSync(f3,sect('RATING: 4/10\nseat-2 is right: "'+S2LINE+'" I was grading the prose, not the case.\n'));
node('check-flip.js',['--run',run,'--round','02-battle','--seat','seat-3']);
var logged3=logOf(run).filter(function(e){return e.event==='flip.checked'&&e.seat==='seat-3';}).pop();
check(logged3&&logged3.status==='flip-valid'&&logged3.sha256===lib.sha256(fs.readFileSync(f3)),'check-flip logs the sha256 of the answer it read; got '+JSON.stringify(logged3&&{s:logged3.status,h:logged3.sha256}));
fs.writeFileSync(f3,sect('RATING: 4/10\nI changed my mind on my own.\n'));
var cell3=lib.runState(run).rounds.filter(function(r){return r.round==='02-battle';})[0].cells['seat-3'];
check(cell3&&cell3.kind==='flip-invalid','state: a changed answer is checked again, not read from the old line; got '+(cell3&&cell3.kind));
node('render-board.js',['--run',run]); node('render-record.js',['--run',run]);
var b3=fs.readFileSync(path.join(run,'board.html'),'utf8'), rec3=fs.readFileSync(path.join(run,'record.md'),'utf8');
check(/flip from 6, INVALID/.test(b3)&&!/flip from 6, valid/.test(b3),'board: a changed answer shows the flip it holds now (INVALID), not the logged valid one');
check(/\| 4\/10 · flip from 6, INVALID \(/.test(rec3)&&!/4\/10 · flip from 6, valid/.test(rec3),'record: a changed answer shows the flip it holds now; got '+((rec3.match(/[^\n]*seat-3[^\n]*/g)||[]).slice(0,3).join(' / ')));

// One read (card 625): check-flip.js reads the answer once, and the hash it logs is the hash of the text it
// checked. A preload swaps the file's bytes for every read after the first, as a writer between two reads
// would; the logged hash must still be the first text's.
var swapStub=path.join(proj,'swap-stub.js');
fs.writeFileSync(swapStub,"var fs=require('fs'),real=fs.readFileSync,n=0;fs.readFileSync=function(p,o){if(String(p)===process.env.CW_SWAP_PATH){n++;if(n>1){var t=process.env.CW_SWAP_TEXT;return (o==='utf8'||(o&&o.encoding))?t:Buffer.from(t,'utf8');}}return real.apply(fs,arguments);};\n");
var validText=sect('RATING: 4/10\nseat-2 is right: "'+S2LINE+'" I was grading the prose, not the case.\n');
fs.writeFileSync(f3,validText);
var swapped=cp.spawnSync(process.execPath,['-r',swapStub,path.join(scripts,'check-flip.js'),'--run',run,'--round','02-battle','--seat','seat-3'],{cwd:proj,encoding:'utf8',env:Object.assign({},process.env,{CW_SWAP_PATH:f3,CW_SWAP_TEXT:'RATING: 4/10\nI changed my mind on my own.\n'})});
var swappedLine=logOf(run).filter(function(e){return e.event==='flip.checked'&&e.seat==='seat-3';}).pop();
check(swapped.status===0&&swappedLine&&swappedLine.status==='flip-valid'&&swappedLine.sha256===lib.sha256(Buffer.from(validText,'utf8')),'check-flip: the logged hash is the hash of the text it checked, from one read; got '+JSON.stringify(swappedLine&&{s:swappedLine.status,h:swappedLine.sha256&&swappedLine.sha256.slice(0,12)})+' want '+lib.sha256(Buffer.from(validText,'utf8')).slice(0,12));
// F3 (the Fable read of 10d4ea3): check-answer.js read the answer a second time to hash it for answer.checked. Under
// the same preload, the logged hash must be the hash of the bytes it checked.
var caSwapped=cp.spawnSync(process.execPath,['-r',swapStub,path.join(scripts,'check-answer.js'),f3,'--run',run],{cwd:proj,encoding:'utf8',env:Object.assign({},process.env,{CW_SWAP_PATH:f3,CW_SWAP_TEXT:'RATING: 2/10\nNot the bytes checked.\n'})});
var caLine=logOf(run).filter(function(e){return e.event==='answer.checked'&&e.seat==='seat-3'&&e.round==='02-battle';}).pop();
check(caSwapped.status===0&&caLine&&caLine.rating===4&&caLine.answer_sha256===lib.sha256(Buffer.from(validText,'utf8')),'check-answer: the logged hash is the hash of the text it checked, from one read; got '+JSON.stringify(caLine&&{r:caLine.rating,h:caLine.answer_sha256}));

// The packet as sent (card 625, the record-integrity plan, item 1): a flip's verdict follows what the seat's
// packet carried and the earlier rating it stated, never the files as they stand later.
// seat-3 flips validly on seat-2's line; the line is taken out of seat-2's answer; the flip stays valid.
node('check-flip.js',['--run',run,'--round','02-battle','--seat','seat-3']);
function cellOf(seatId){ return lib.runState(run).rounds.filter(function(r){return r.round==='02-battle';})[0].cells[seatId]; }
check(cellOf('seat-3').kind==='flip-valid','the packet as sent: the ground, seat-3 flips validly on seat-2, got '+cellOf('seat-3').kind);
var s2File=path.join(r1,'seat-2.answer.md'), s2Before=fs.readFileSync(s2File,'utf8');
fs.writeFileSync(s2File,'RATING: 4/10\nThere is no evidence at all.\n');
check(cellOf('seat-3').kind==='flip-valid','the packet as sent: with the cited line gone from seat-2\'s file, the packet still carried it, got '+cellOf('seat-3').kind);
node('render-board.js',['--run',run]); node('render-record.js',['--run',run]);
check(/flip from 6, valid/.test(fs.readFileSync(path.join(run,'board.html'),'utf8'))&&/\| 4\/10 · flip from 6, valid \(quoted seat-2, written by [^“]* from “The board will ask for numbers and find none\.”\)/.test(fs.readFileSync(path.join(run,'record.md'),'utf8')),'the packet as sent: the board and the record keep the flip valid once the file changed');
fs.writeFileSync(s2File,s2Before);
// seat-3's earlier rating moved from 6 to 4 in its file: the packet stated 6, so the 4 still flips from 6.
var s3File=path.join(r1,'seat-3.answer.md'), s3Before=fs.readFileSync(s3File,'utf8');
fs.writeFileSync(s3File,s3Before.replace('RATING: 6/10','RATING: 4/10'));
check(cellOf('seat-3').kind==='flip-valid'&&cellOf('seat-3').from===6,'the packet as sent: with the earlier rating 4 in the file, the flip is from the 6 the packet stated, got '+cellOf('seat-3').kind+' from '+cellOf('seat-3').from);
fs.writeFileSync(s3File,s3Before);
// The baseline holds the whole rating contract (the recheck of d96b511): an earlier answer whose rating line
// fails it (99/10, or the forbidden 7) when the packet is built gives the packet no rating to state, so no
// flip from it on the state, the board and the record.
[['RATING: 99/10','99'],['RATING: 7/10','7']].forEach(function(bad,k){
  var rb=astraRun('baseline-'+k,['Atlas','Beacon']);
  ['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',rb,'--round','01-sparring','--seat',s]); });
  fs.writeFileSync(path.join(rb,'rounds','01-sparring','seat-1.answer.md'),bad[0]+'\nThe ask lands.\n');
  fs.writeFileSync(path.join(rb,'rounds','01-sparring','seat-2.answer.md'),'RATING: 4/10\nThe budget needs evidence.\n');
  ['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',rb,'--round','02-battle','--seat',s,'--rerate']); });
  fs.writeFileSync(path.join(rb,'rounds','02-battle','seat-1.answer.md'),sect('RATING: 6/10\nBeacon wrote "The budget needs evidence" and that moved me.\n'));
  check(lib.runState(rb).rounds.filter(function(r){return r.round==='02-battle';})[0].cells['seat-1'].kind==='first','baseline, the ground: with no sound earlier rating the 6 is a first rating');
  var c=lib.runState(rb).rounds.filter(function(r){return r.round==='02-battle';})[0].cells['seat-1'];
  check(c.kind!=='flip-valid'&&c.kind!=='flip-invalid'&&c.from!==Number(bad[1]),'baseline: an earlier '+bad[0]+' is no flip baseline, got '+c.kind+' from '+c.from);
  node('render-board.js',['--run',rb]); node('render-record.js',['--run',rb]);
  var bb=fs.readFileSync(path.join(rb,'board.html'),'utf8'), rr=fs.readFileSync(path.join(rb,'record.md'),'utf8');
  check(bb.indexOf('flip from '+bad[1])<0&&rr.indexOf('flip from '+bad[1])<0,'baseline: the board and the record show no flip from '+bad[1]);
});
check(cellOf('seat-3').kind==='flip-valid','baseline: the earlier answer put back, the flip is valid again, got '+cellOf('seat-3').kind);
// Evidence the packet did not carry (the recheck of d96b511): seat-2's answer is missing when seat-3's packet
// is built, seat-3 quotes it anyway and check-flip says invalid; seat-2's answer then appears, and the state,
// the board and the record still say invalid, since seat-3 never read it. seat-3 writes its answer again after
// the rebuild: an answer already on disk at a rebuild was written to the version it replaced (packet.js binds it).
fs.renameSync(s2File,s2File+'.away');
node('packet.js',['--run',run,'--round','02-battle','--seat','seat-3','--rerate']);
fs.writeFileSync(f3,sect('RATING: 4/10\nseat-2 is right: "'+S2LINE+'" I read the packet as it was rebuilt.\n'));
var late=node('check-flip.js',['--run',run,'--round','02-battle','--seat','seat-3']);
check(late.status===1&&/"status":"flip-invalid"/.test(late.stdout),'late answer: a quote of a seat the packet did not carry is invalid at the check, got '+late.stdout.split('\n')[0]);
fs.renameSync(s2File+'.away',s2File);
check(cellOf('seat-3').kind==='flip-invalid','late answer: the state keeps the flip invalid once seat-2\'s answer appears, got '+cellOf('seat-3').kind);
node('render-board.js',['--run',run]); node('render-record.js',['--run',run]);
check(/flip from 6, INVALID/.test(fs.readFileSync(path.join(run,'board.html'),'utf8'))&&/\| 4\/10 · flip from 6, INVALID \(/.test(fs.readFileSync(path.join(run,'record.md'),'utf8')),'late answer: the board and the record keep the flip invalid');

// Astra's read of 0228f96 (card 625). Each case is Astra's input, and each one passed a flip it should
// refuse on 0228f96. The number is Astra's finding.
var BUDGET='The budget needs evidence';
var A1={id:'seat-1',model:'Atlas',company:'Company A'}, B2={id:'seat-2',model:'Beacon',company:'Company B'}, C3={id:'seat-3',model:'Cedar',company:'Company C'};
var aOwn='RATING: 8/10\nThe ask lands.\n';
function astra(name,text,carried,want,roster){
  var res=lib.checkFlip('RATING: 6/10\n'+text+'\n',carried[0].seat,aOwn,carried,roster);
  check(res.status===want,'astra '+name+': lib.checkFlip says '+res.status+(res.cited?' citing '+res.cited:'')+', expected '+want);
  return res;
}
function abc(s2,s3){ return [{seat:A1,text:aOwn},{seat:B2,text:'RATING: 4/10\n'+s2+'\n'},{seat:C3,text:'RATING: 6/10\n'+(s3||'The close is fine as it stands.')+'\n'}]; }
// 1. Quotes pair left to right, short pairs included: the closing quote after "ok" never opens a quote.
astra('1, a short pair never opens a quote','seat-2 called it "ok" and then said "no".',abc('Ask again and then said nothing.'),'flip-invalid');
check(lib.attributedQuotes('seat-2 called it "ok" and then said "no".',A1,[B2]).length===0,'astra 1: the words between two short quotes are no quote, got '+JSON.stringify(lib.attributedQuotes('seat-2 called it "ok" and then said "no".',A1,[B2]).map(function(q){return q.quote;})));
astra('1, control: a full pair after a short one','seat-2 called it "ok" and then wrote "Ask again and then said nothing."',abc('Ask again and then said nothing.'),'flip-valid');
// 2. The seat a quote is credited to is named outside the quotes, in the quote's own sentence, and alone.
astra('2, the sentence names seat-3, seat-2 wrote it','seat-2 disagrees. But seat-3 wrote "'+BUDGET+'".',abc(BUDGET+'.'),'flip-invalid');
astra('2, a seat named inside the quote is no attribution','"Ask seat-2 about the price."',abc('Ask seat-2 about the price.'),'flip-invalid');
astra('2, a quote given as the draft\'s words','seat-2 is wrong. The draft says "'+BUDGET+'".',abc(BUDGET+'.'),'flip-invalid');
astra('2, two seats named for one quote','seat-3 (Beacon) wrote "'+BUDGET+'".',abc(BUDGET+'.'),'flip-invalid');
astra('2, control: the sentence names seat-2','seat-3 disagrees. But seat-2 wrote "'+BUDGET+'".',abc(BUDGET+'.'),'flip-valid');
astra('2, control: a quote alone after the sentence naming its seat','Seat 2 put it plainly. "'+BUDGET+'."',abc(BUDGET+'.'),'flip-valid');
// The watchman's read of 602ffd8: a quote that ends its own sentence stands alone, so the sentence before it
// names the seat even when the seat's reason follows on the same line; and a double hyphen after a word is an
// edge, not a grade's sign.
var abcNamed=[{seat:A1,text:aOwn},{seat:B2,text:'RATING: 4/10\n'+BUDGET+'.\n'},{seat:C3,text:'RATING: 6/10\nThe close is fine as it stands.\n'}];
astra('watchman 1, a quote alone with the reason after it','Beacon made the point I missed. "'+BUDGET+'." That moved me from 8 to 6.',abcNamed,'flip-valid');
var wrong=lib.checkFlip('RATING: 6/10\nCedar made the point. "'+BUDGET+'." Beacon disagreed.\n',A1,aOwn,abcNamed);
check(wrong.status==='flip-invalid'&&wrong.cited==='seat-3','watchman 1: the sentence before the quote names Cedar, never the Beacon after it; got '+wrong.status+' citing '+wrong.cited);
edgeCase('watchman 2, a double hyphen after a word is an edge','The close is weak--the rest holds.','The close is weak','flip-valid');
check(lib.canonMatch('The opener works','The opener works--the close does not.').status==='matches','watchman 2, canon: a double hyphen after a word is an edge');
// 9. A longer model name names its own seat, and a seat id ends where an identifier ends.
var BP3={id:'seat-3',model:'Beacon-Pro',company:'Company B'};
astra('9, Beacon-Pro is not Beacon','Beacon-Pro wrote "'+BUDGET+'".',[{seat:A1,text:aOwn},{seat:B2,text:'RATING: 4/10\n'+BUDGET+'.\n'},{seat:BP3,text:'RATING: 6/10\nFine.\n'}],'flip-invalid');
astra('9, control: Beacon names seat-2 beside Beacon-Pro','Beacon wrote "'+BUDGET+'".',[{seat:A1,text:aOwn},{seat:B2,text:'RATING: 4/10\n'+BUDGET+'.\n'},{seat:BP3,text:'RATING: 6/10\nFine.\n'}],'flip-valid');
astra('9, seat-2β is not seat-2','seat-2β wrote "'+BUDGET+'".',abc(BUDGET+'.'),'flip-invalid');
// 15 (the third round). A compound id names no shorter seat: a point, a slash, a colon or an at sign joined to
// an identifier character on either side makes another name ("seat-2.1", "seat-2/b", "crew.seat-2"), as a
// model's name is read; a sentence end after the id ("seat-2.") still names it.
['seat-2.1','seat-2/b','seat-2:x','seat-2@y','crew.seat-2','team/seat-2'].forEach(function(id){
  astra('15, '+id+' is not seat-2',id+' wrote "'+BUDGET+'".',abc(BUDGET+'.'),'flip-invalid');
});
astra('15, control: seat-2 before a colon','I agree with seat-2: "'+BUDGET+'".',abc(BUDGET+'.'),'flip-valid');
astra('15, control: seat-2 at a sentence end','"'+BUDGET+'", wrote seat-2.',abc(BUDGET+'.'),'flip-valid');
// 6. A number keeps its sign, its point, its fraction, its currency and its percent: on the flip and the canon alike.
[['The fee is -.25 per seat.','25 per seat'],['The fee is 25 per seat.','.25 per seat'],['The fee is -.25 per seat.','.25 per seat'],['The fee is -$100 per seat.','$100 per seat'],['The fee is $100 per seat.','100 per seat'],['The fee is 1/2 per seat.','2 per seat'],['The growth rate is 10% this year.','The growth rate is 10']].forEach(function(c){
  edgeCase('astra 6, "'+c[1]+'" from "'+c[0]+'"',c[0],c[1],'flip-invalid');
  check(lib.canonMatch(c[1],c[0]).status==='not-found','astra 6, canon: "'+c[1]+'" is not on a page holding "'+c[0]+'", got '+lib.canonMatch(c[1],c[0]).status);
});
[['The fee is -.25 per seat.','-.25 per seat'],['The fee is -$100 per seat.','-$100 per seat'],['The growth rate is 10% this year.','The growth rate is 10%'],['The fee is 1/2 per seat.','1/2 per seat']].forEach(function(c){
  edgeCase('astra 6, control: "'+c[1]+'" whole',c[0],c[1],'flip-valid');
});
check(lib.normalizeQuote('".25 per seat"')==='.25 per seat','astra 6: normalizeQuote keeps a point before a digit, got '+JSON.stringify(lib.normalizeQuote('".25 per seat"')));
// 14. A literal symbol is no emphasis mark, and a grade keeps its sign.
[['The cost is 2 * 3 per seat.','The cost is 2 3 per seat'],['Use seat_*total here.','Use seattotal here'],['Use _total for taxes.','Use total for taxes'],['Use _total for taxes.','total for taxes'],['We assign A to it.','We assign A- to it'],['We assign A','We assign A-'],['We assign A-','We assign A']].forEach(function(c){
  edgeCase('astra 14, "'+c[1]+'" from "'+c[0]+'"',c[0],c[1],'flip-invalid');
  check(lib.canonMatch(c[1],c[0]).status==='not-found','astra 14, canon: "'+c[1]+'" is not on a page holding "'+c[0]+'", got '+lib.canonMatch(c[1],c[0]).status);
});
edgeCase('astra 14, control: the literal product whole','The cost is 2 * 3 per seat.','The cost is 2 * 3 per seat','flip-valid');
edgeCase('astra 14, control: the grade whole','We assign A- to it.','We assign A- to it','flip-valid');
// 12 (the third round). A composite expression keeps its stars, and code keeps its marks: a run after a closing
// bracket or before an opening one is the expression's ("(2)*3*(4)"), and nothing inside backticks is emphasis
// ("`__init__`"). Emphasis in parentheses and beside a code span still goes.
[['The seats are (2)*3*(4) per desk.','The seats are (2)3(4) per desk'],['The total is [2]*3*[4] seats.','The total is [2]3[4] seats'],['Call `__init__` before the rest.','Call `init` before the rest'],['Pass `*args*` before the rest.','Pass `args` before the rest']].forEach(function(c){
  edgeCase('astra 12, "'+c[1]+'" from "'+c[0]+'"',c[0],c[1],'flip-invalid');
  check(lib.canonMatch(c[1],c[0]).status==='not-found','astra 12, canon: "'+c[1]+'" is not on a page holding "'+c[0]+'", got '+lib.canonMatch(c[1],c[0]).status);
});
edgeCase('astra 12, control: the expression whole','The seats are (2)*3*(4) per desk.','The seats are (2)*3*(4) per desk','flip-valid');
edgeCase('astra 12, control: the code whole','Call `__init__` before the rest.','Call `__init__` before the rest','flip-valid');
edgeCase('astra 12, control: emphasis in parentheses goes','The close is (*missing price information*) today.','missing price information','flip-valid');
edgeCase('astra 12, control: emphasis beside code goes','Use `x` and **missing price information** now.','missing price information','flip-valid');

// Emphasis is read in linear time (the sweep after the cross-read STOP of #287): runs that open and never close,
// each of which the old pattern followed to the end of the text, through the quote match, the canon match, the
// voice's text and the card.
(function(){
  var BOUND=1500;
  ['*a ','_a ','**a ','*a _a '].forEach(function(u){
    var txt=u.repeat(Math.ceil(120000/u.length));
    [['normalizeQuote',function(){ lib.normalizeQuote(txt); }],['canonMatch',function(){ lib.canonMatch('Dear board, buy it.',txt); }],['spokenPlain',function(){ lib.spokenPlain(txt); }],['renderLite',function(){ lib.renderLite(txt); }]].forEach(function(f){
      var t=Date.now(); f[1](); var ms=Date.now()-t;
      check(ms<BOUND,'emphasis (linear): '+f[0]+' on '+JSON.stringify(u)+' x '+Math.ceil(120000/u.length)+' took '+ms+' ms, the bound '+BOUND);
    });
  });
})();

// A run for the findings that need packets on disk: seat-1 Atlas, seat-2 Beacon (a fresh reader), seat-3 Cedar.
function astraRun(name,models,extraSeats){
  var r=node('new-run.js',['--draft','draft.md','--name',name]).stdout.trim();
  if(extraSeats)seatMore(r,extraSeats,'model unreported');
  var f=path.join(r,'seats.json'), sj=JSON.parse(fs.readFileSync(f,'utf8'));
  models.forEach(function(m,i){ if(sj.seats[i]){ sj.seats[i].model=m; sj.seats[i].company='Company '+'ABC'[i]; } });
  fs.writeFileSync(f,JSON.stringify(sj,null,2)+'\n');
  return r;
}
function flipOf(r,round,seatId){ var x=node('check-flip.js',['--run',r,'--round',round,'--seat',seatId]); var s=null; try{s=JSON.parse(x.stdout.trim().split('\n').pop());}catch(e){} return {exit:x.status,line:x.stdout.split('\n')[0],sum:s}; }
function stateCell(r,round,seatId){ var rr=lib.runState(r).rounds.filter(function(x){return x.round===round;})[0]; return rr&&rr.cells[seatId]; }
// 3. A later fallback does not rename an earlier round's seat: names resolve against the labels the packet carried.
var run5=astraRun('astra-fallback',['Atlas','Beacon']);
['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',run5,'--round','01-sparring','--seat',s]); });
fs.writeFileSync(path.join(run5,'rounds','01-sparring','seat-1.answer.md'),'RATING: 8/10\nThe ask lands.\n');
fs.writeFileSync(path.join(run5,'rounds','01-sparring','seat-2.answer.md'),'RATING: 4/10\n'+BUDGET+'.\n');
['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',run5,'--round','02-battle','--seat',s,'--rerate']); });
fs.writeFileSync(path.join(run5,'rounds','02-battle','seat-1.answer.md'),sect('RATING: 6/10\nCedar wrote "'+BUDGET+'" and that moved me.\n'));
fs.writeFileSync(path.join(run5,'rounds','02-battle','seat-2.answer.md'),sect('RATING: 4/10\nStand. Nothing new.\n'));
var f5a=flipOf(run5,'02-battle','seat-1');
check(f5a.sum&&f5a.sum.status==='flip-invalid','astra 3, the ground: Cedar names no seat of round 02, got '+f5a.line);
['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',run5,'--round','03-battle','--seat',s,'--rerate']); });
var fb=node('seat-fallback.js',['--run',run5,'--round','03-battle','--seat','seat-2','--to','Cedar','--reason','model unavailable']);
check(fb.status===0,'astra 3, the ground: seat-fallback.js must accept the fallback, got '+fb.status+' '+fb.stderr);
var f5b=flipOf(run5,'02-battle','seat-1');
check(f5b.sum&&f5b.sum.status==='flip-invalid','astra 3: a fallback in round 03 must not credit Cedar with seat-2\'s round-01 words in round 02, got '+f5b.line);
check(stateCell(run5,'02-battle','seat-1').kind==='flip-invalid','astra 3: the state keeps round 02\'s flip invalid after the fallback, got '+stateCell(run5,'02-battle','seat-1').kind);
// 8. A model name two seats of the packet share names neither, even when only one of them answered.
var run6=astraRun('astra-dupe',['Atlas','Beacon','Beacon'],3);
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--run',run6,'--round','01-sparring','--seat',s]); });
fs.writeFileSync(path.join(run6,'rounds','01-sparring','seat-1.answer.md'),'RATING: 8/10\nThe ask lands.\n');
fs.writeFileSync(path.join(run6,'rounds','01-sparring','seat-2.answer.md'),'RATING: 4/10\n'+BUDGET+'.\n');
['seat-1','seat-2','seat-3'].forEach(function(s){ node('packet.js',['--run',run6,'--round','02-battle','--seat',s,'--rerate']); });
fs.writeFileSync(path.join(run6,'rounds','02-battle','seat-1.answer.md'),sect('RATING: 6/10\nBeacon wrote "'+BUDGET+'" and that moved me.\n'));
var f6=flipOf(run6,'02-battle','seat-1');
check(f6.sum&&f6.sum.status==='flip-invalid','astra 8: Beacon, the name of seat-2 and seat-3, names neither when seat-3 did not answer, got '+f6.line);
check(stateCell(run6,'02-battle','seat-1').kind==='flip-invalid','astra 8: the state agrees, got '+stateCell(run6,'02-battle','seat-1').kind);
// 5. The plugin's own heading over a second pass is no seat's words, and a quote never spans the two passages.
var run7=astraRun('astra-heading',['Atlas','Beacon']);
fs.writeFileSync(path.join(proj,'sn7.md'),'Say where the letter is weakest.\n');
['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',run7,'--round','01-battle','--seat',s,'--sn','sn7.md','--rerate']); });
fs.writeFileSync(path.join(run7,'rounds','01-battle','seat-1.answer.md'),'RATING: 8/10\nThe ask lands.\n');
fs.writeFileSync(path.join(run7,'rounds','01-battle','seat-2.answer.md'),'RATING: 4/10\nThe close feels weak.\n');
['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',run7,'--round','01-battle','--seat',s,'--crew']); });
fs.writeFileSync(path.join(run7,'rounds','01-battle','seat-1.crew.answer.md'),'Beacon is too harsh on the close.\n');
fs.writeFileSync(path.join(run7,'rounds','01-battle','seat-2.crew.answer.md'),'The figures need work.\n');
['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',run7,'--round','02-battle','--seat',s,'--rerate']); });
function heading(q,want,why){
  fs.writeFileSync(path.join(run7,'rounds','02-battle','seat-1.answer.md'),sect('RATING: 6/10\nseat-2 wrote "'+q+'" and that moved me.\n'));
  var f=flipOf(run7,'02-battle','seat-1');
  check(f.sum&&f.sum.status===want,'astra 5, '+why+': expected '+want+', got '+f.line);
  check(stateCell(run7,'02-battle','seat-1').kind===want,'astra 5, '+why+': the state says '+stateCell(run7,'02-battle','seat-1').kind+', expected '+want);
}
heading(lib.CREW_PASS_HEADING||'To the crew (second pass)','flip-invalid','the plugin\'s heading');
heading('feels weak. To the crew','flip-invalid','a quote across the heading');
heading('feels weak. The figures need work','flip-invalid','a quote across the two passages');
heading('The figures need work','flip-valid','control: the second pass\'s own words');
heading('The close feels weak','flip-valid','control: the first pass\'s own words');
// 7. check-flip.js judges no flip on an answer the answer check refuses: a 7, a rating out of range, a
// verdict that contradicts its number, an answer over the cap it was sent.
var r2a=path.join(r2,'seat-1.answer.md');
var over='RATING: 6/10\nseat-2 wrote "'+S2LINE+'" and that moved me. '+new Array(620).join('word ')+'\n';
[['RATING: 7/10','a 7'],['RATING: 99/10','a 99'],['RATING: 0/10','a 0'],[null,'a verdict that contradicts its 6'],['over','an answer over its cap']].forEach(function(c){
  var t=c[0]==='over'?over:c[0]?c[0]+'\nseat-2 wrote "'+S2LINE+'" and that moved me.\n':'RATING: 6/10\nIt ships as is. seat-2 wrote "'+S2LINE+'" and that moved me.\n';
  fs.writeFileSync(r2a,t);
  // The ground through lib.checkAnswer at the cap the packet sent: check-answer.js would log the check and, on a
  // retry over the cap, cut the file, which changes the input under test.
  var ans=lib.checkAnswer(t,lib.capSent(run,'02-battle',r2a),'rating');
  check(!ans.ok,'astra 7, the ground: the answer check refuses '+c[1]+', got '+JSON.stringify(ans.reasons));
  var f=flipOf(run,'02-battle','seat-1');
  check(f.exit===1&&f.sum&&f.sum.status!=='flip-valid'&&f.sum.status!=='stand'&&f.sum.status!=='held'&&f.sum.status!=='first','astra 7: check-flip.js certifies no flip on '+c[1]+', got exit '+f.exit+' '+f.line);
  var logged=logOf(run).filter(function(e){return e.event==='flip.checked'&&e.seat==='seat-1';}).pop();
  check(logged&&logged.status!=='flip-valid','astra 7: the log records no valid flip on '+c[1]+', got '+(logged&&logged.status));
});
fs.writeFileSync(r2a,sect('RATING: 6/10\nseat-2 wrote "'+S2LINE+'" and that moved me.\n'));
// 13. Every view holds an answer to the cap its packet sent when no check of it is logged.
var run8=astraRun('astra-cap',['Atlas','Beacon']);
['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',run8,'--round','01-sparring','--seat',s,'--word-cap','600']); });
fs.writeFileSync(path.join(run8,'rounds','01-sparring','seat-1.answer.md'),'RATING: 8/10\nThe ask lands. '+new Array(508).join('word ')+'\n');
fs.writeFileSync(path.join(run8,'rounds','01-sparring','seat-2.answer.md'),'RATING: 4/10\n'+BUDGET+'.\n');
['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',run8,'--round','02-battle','--seat',s,'--rerate']); });
fs.writeFileSync(path.join(run8,'rounds','02-battle','seat-1.answer.md'),sect('RATING: 6/10\nseat-2 wrote "'+BUDGET+'" and that moved me.\n'));
check(lib.wordCount(fs.readFileSync(path.join(run8,'rounds','01-sparring','seat-1.answer.md'),'utf8'))>500,'astra 13, the ground: the answer is over 500 words');
var c8=stateCell(run8,'01-sparring','seat-1');
check(c8&&c8.kind!=='failed'&&c8.rating===8,'astra 13: the state holds the answer to the 600 its packet sent, got '+(c8&&c8.kind)+' '+(c8&&c8.title));
node('render-board.js',['--run',run8]); node('render-record.js',['--run',run8]);
var rec8=fs.readFileSync(path.join(run8,'record.md'),'utf8'), b8=fs.readFileSync(path.join(run8,'board.html'),'utf8');
check(!/over the cap of 500/.test(rec8)&&!/over the cap of 500/.test(b8),'astra 13: the record and the board hold the answer to the 600 its packet sent, not 500');
check(/flip from 8, valid/.test(rec8)&&/flip from 8, valid/.test(b8),'astra 13: the record and the board show the flip from the 8 they accept');

// Record integrity (card 625, the record-integrity plan, items 1, 13, 15, 16 and 17): the evidence a flip is held
// to is the packet the seat was sent, never the files as they stand now. Astra's cases from its read of 0228f96.
function riRun(name){ return astraRun('ri-'+name,['Atlas','Beacon']); }
function ans(r,round,seatId,text,suffix){ fs.writeFileSync(path.join(r,'rounds',round,seatId+(suffix||'')+'.answer.md'),text); }
function pk(r,round,seatId,extra){ return node('packet.js',['--run',r,'--round',round,'--seat',seatId].concat(extra||[])); }
var MOVED=sect('RATING: 6/10\nBeacon wrote "'+BUDGET+'" and that moved me.\n');
// changed: the cited file replaced with the claimed words after the packet was built.
var ri1=riRun('changed');
['seat-1','seat-2'].forEach(function(s){ pk(ri1,'01-sparring',s); });
ans(ri1,'01-sparring','seat-1','RATING: 8/10\nThe ask lands.\n'); ans(ri1,'01-sparring','seat-2','RATING: 4/10\nA different point.\n');
['seat-1','seat-2'].forEach(function(s){ pk(ri1,'02-battle',s,['--rerate']); });
ans(ri1,'02-battle','seat-1',MOVED); ans(ri1,'02-battle','seat-2','RATING: 4/10\nStand.\n');
check(flipOf(ri1,'02-battle','seat-1').sum.status==='flip-invalid','record integrity (changed), the ground: the packet carried "A different point." alone');
ans(ri1,'01-sparring','seat-2','RATING: 4/10\n'+BUDGET+'.\n');
check(flipOf(ri1,'02-battle','seat-1').sum.status==='flip-invalid'&&stateCell(ri1,'02-battle','seat-1').kind==='flip-invalid','record integrity (changed): a cited file replaced after the packet was built must not make the quote valid; got '+flipOf(ri1,'02-battle','seat-1').line);
// crew-late: a second pass written after the next packet was built was never carried.
var ri2=riRun('crew-late');
fs.writeFileSync(path.join(proj,'ri-sn.md'),'Say where the ask should go.\n');
['seat-1','seat-2'].forEach(function(s){ pk(ri2,'01-battle',s,['--sn','ri-sn.md']); });
ans(ri2,'01-battle','seat-1','Answer\nRATING: 8/10\nThe ask lands.\n\nTo the crew\nNothing to add.\n'); ans(ri2,'01-battle','seat-2','Answer\nThe close is weak.\n\nTo the crew\nNothing yet.\n');
['seat-1','seat-2'].forEach(function(s){ pk(ri2,'02-battle',s,['--rerate']); });
var ri2p=fs.readFileSync(path.join(ri2,'rounds','02-battle','seat-1.packet.md'),'utf8');
pk(ri2,'01-battle','seat-2',['--crew']); ans(ri2,'01-battle','seat-2',BUDGET+'. Every seat should press on it.\n','.crew');
ans(ri2,'02-battle','seat-1',MOVED); ans(ri2,'02-battle','seat-2','RATING: 4/10\nStand.\n');
check(ri2p.indexOf(BUDGET)<0,'record integrity (crew-late), the ground: the round 02 packet was built before the second pass');
check(flipOf(ri2,'02-battle','seat-1').sum.status!=='flip-valid'&&stateCell(ri2,'02-battle','seat-1').kind!=='flip-valid','record integrity (crew-late): a second pass written after the packet was built must not back the quote; got '+flipOf(ri2,'02-battle','seat-1').line);
// baseline-late: no earlier rating when the packet was built; one written later is not the baseline.
var ri3=riRun('baseline-late');
pk(ri3,'01-sparring','seat-2'); ans(ri3,'01-sparring','seat-2','RATING: 4/10\n'+BUDGET+'.\n');
['seat-1','seat-2'].forEach(function(s){ pk(ri3,'02-battle',s,['--rerate']); });
ans(ri3,'01-sparring','seat-1','RATING: 8/10\nThe ask lands.\n',''); ans(ri3,'02-battle','seat-1',MOVED);
check(stateCell(ri3,'02-battle','seat-1').kind==='first'&&flipOf(ri3,'02-battle','seat-1').sum.status!=='flip-valid','record integrity (baseline-late): the packet stated no earlier rating, so the 6 is a first rating; got '+stateCell(ri3,'02-battle','seat-1').kind+' '+flipOf(ri3,'02-battle','seat-1').line);
// baseline-changed: the packet stated 8; the 8 replaced by a 9 afterwards does not move the baseline.
var ri4=riRun('baseline-changed');
['seat-1','seat-2'].forEach(function(s){ pk(ri4,'01-sparring',s); });
ans(ri4,'01-sparring','seat-1','RATING: 8/10\nThe ask lands.\n'); ans(ri4,'01-sparring','seat-2','RATING: 4/10\n'+BUDGET+'.\n');
['seat-1','seat-2'].forEach(function(s){ pk(ri4,'02-battle',s,['--rerate']); });
ans(ri4,'01-sparring','seat-1','RATING: 9/10\nThe ask lands.\n'); ans(ri4,'02-battle','seat-1',MOVED);
check(stateCell(ri4,'02-battle','seat-1').from===8&&flipOf(ri4,'02-battle','seat-1').sum.from===8,'record integrity (baseline-changed): the flip is from the 8 the packet stated; got '+stateCell(ri4,'02-battle','seat-1').from+' '+flipOf(ri4,'02-battle','seat-1').line);
// rebuild: the packet rebuilt after the missing answer appeared does not become the evidence for an answer
// already checked against the first one.
var ri5=riRun('rebuild');
pk(ri5,'01-sparring','seat-1'); ans(ri5,'01-sparring','seat-1','RATING: 8/10\nThe ask lands.\n');
pk(ri5,'02-battle','seat-1',['--rerate']); ans(ri5,'02-battle','seat-1',MOVED);
node('check-answer.js',[path.join(ri5,'rounds','02-battle','seat-1.answer.md'),'--run',ri5]);
check(flipOf(ri5,'02-battle','seat-1').sum.status==='flip-invalid','record integrity (rebuild), the ground: seat-2 had not answered when the packet was built');
pk(ri5,'01-sparring','seat-2'); ans(ri5,'01-sparring','seat-2','RATING: 4/10\n'+BUDGET+'.\n');
pk(ri5,'02-battle','seat-1',['--rerate']);
check(flipOf(ri5,'02-battle','seat-1').sum.status==='flip-invalid'&&stateCell(ri5,'02-battle','seat-1').kind==='flip-invalid','record integrity (rebuild): a packet rebuilt after the answer was checked must not back it; got '+flipOf(ri5,'02-battle','seat-1').line);
// rebuild-unchecked (the cross-read of 30ecf22): the same steps with no check before the rebuild. The answer
// was there when the packet was rebuilt, so packet.js binds it to the version it replaces; a check after the
// rebuild does not move it. An answer rewritten after the rebuild is a new answer, held to the new packet.
function rebuiltUnchecked(name){
  var r=riRun(name);
  pk(r,'01-sparring','seat-1'); ans(r,'01-sparring','seat-1','RATING: 8/10\nThe ask lands.\n');
  pk(r,'02-battle','seat-1',['--rerate']); ans(r,'02-battle','seat-1',MOVED);
  check(flipOf(r,'02-battle','seat-1').sum.status==='flip-invalid','record integrity ('+name+'), the ground: seat-2 had not answered when the packet was built');
  pk(r,'01-sparring','seat-2'); ans(r,'01-sparring','seat-2','RATING: 4/10\n'+BUDGET+'.\n');
  pk(r,'02-battle','seat-1',['--rerate']);
  return r;
}
var ri5u=rebuiltUnchecked('rebuild-unchecked');
check(flipOf(ri5u,'02-battle','seat-1').sum.status==='flip-invalid'&&stateCell(ri5u,'02-battle','seat-1').kind==='flip-invalid','record integrity (rebuild-unchecked): a packet rebuilt over an answer never checked must not back it; got '+flipOf(ri5u,'02-battle','seat-1').sum.status+' / '+stateCell(ri5u,'02-battle','seat-1').kind);
var ri5c=rebuiltUnchecked('rebuild-then-checked');
node('check-answer.js',[path.join(ri5c,'rounds','02-battle','seat-1.answer.md'),'--run',ri5c]);
check(flipOf(ri5c,'02-battle','seat-1').sum.status==='flip-invalid'&&stateCell(ri5c,'02-battle','seat-1').kind==='flip-invalid','record integrity (rebuild-then-checked): a check after the rebuild must not bind the earlier answer to the new packet; got '+flipOf(ri5c,'02-battle','seat-1').sum.status);
var ri5w=rebuiltUnchecked('rebuild-then-rewritten');
ans(ri5w,'02-battle','seat-1',sect('RATING: 6/10\nBeacon wrote "'+BUDGET+'" and that moved me, on the packet as rebuilt.\n'));
check(flipOf(ri5w,'02-battle','seat-1').sum.status==='flip-valid','record integrity (rebuild-then-rewritten): an answer written after the rebuild is held to the rebuilt packet, which carried seat-2; got '+flipOf(ri5w,'02-battle','seat-1').sum.status);

// checked-then-rewritten (the cross-read of 71841b4): a check binds the bytes it checked, not the file name.
// v1 is checked against P1, which carried Beacon's line; P1 is rebuilt as P2 without it; v2, written after and
// never checked, quotes the line again. v2 was written to P2, so the flip is INVALID until anything says otherwise.
var ri5v=riRun('checked-then-rewritten');
['seat-1','seat-2'].forEach(function(s){ pk(ri5v,'01-sparring',s); });
ans(ri5v,'01-sparring','seat-1','RATING: 8/10\nThe ask lands.\n'); ans(ri5v,'01-sparring','seat-2','RATING: 4/10\n'+BUDGET+'.\n');
pk(ri5v,'02-battle','seat-1',['--rerate']); ans(ri5v,'02-battle','seat-1',MOVED);
node('check-answer.js',[path.join(ri5v,'rounds','02-battle','seat-1.answer.md'),'--run',ri5v]);
check(flipOf(ri5v,'02-battle','seat-1').sum.status==='flip-valid','record integrity (checked-then-rewritten), the ground: v1 quotes what P1 carried');
ans(ri5v,'01-sparring','seat-2','RATING: 4/10\nThe close is the problem, nothing else.\n');
pk(ri5v,'02-battle','seat-1',['--rerate']);
ans(ri5v,'02-battle','seat-1',sect('RATING: 6/10\nBeacon wrote "'+BUDGET+'" and that still moves me, on the packet as rebuilt.\n'));
check(flipOf(ri5v,'02-battle','seat-1').sum.status==='flip-invalid'&&stateCell(ri5v,'02-battle','seat-1').kind==='flip-invalid','record integrity (checked-then-rewritten): a check of an earlier answer must not hold a later one to its packet; got '+flipOf(ri5v,'02-battle','seat-1').sum.status+' / '+stateCell(ri5v,'02-battle','seat-1').kind);

// A check's verdict holds the bytes it checked (the sweep after the cross-read of 71841b4): the second check
// that turns a section fault into a note, and the checker's cut, hold the answer they read, never one written
// in its place later.
var riS=riRun('second-check-bytes');
['seat-1','seat-2'].forEach(function(s){ pk(riS,'01-sparring',s); });
ans(riS,'01-sparring','seat-1','RATING: 8/10\nThe ask lands.\n'); ans(riS,'01-sparring','seat-2','RATING: 4/10\n'+BUDGET+'.\n');
pk(riS,'02-battle','seat-1',['--rerate']);
var fS=path.join(riS,'rounds','02-battle','seat-1.answer.md');
ans(riS,'02-battle','seat-1','RATING: 8/10\nThe ask lands, no labels this time.\n'); node('check-answer.js',[fS,'--run',riS]);
ans(riS,'02-battle','seat-1','RATING: 8/10\nThe ask lands, still no labels.\n'); node('check-answer.js',[fS,'--run',riS]);
check(stateCell(riS,'02-battle','seat-1').kind!=='failed','second check, the ground: the second answer is accepted with a note');
ans(riS,'02-battle','seat-1','RATING: 8/10\nA third answer, no labels and never checked.\n');
check(stateCell(riS,'02-battle','seat-1').kind==='failed','second check: a later answer with no sections, never checked, is a failed read; the second check accepted other bytes; got '+stateCell(riS,'02-battle','seat-1').kind);
var riT=riRun('cut-bytes');
['seat-1','seat-2'].forEach(function(s){ pk(riT,'01-sparring',s); });
ans(riT,'01-sparring','seat-1','RATING: 8/10\nThe ask lands.\n'); ans(riT,'01-sparring','seat-2','RATING: 4/10\n'+BUDGET+'.\n');
pk(riT,'02-battle','seat-1',['--rerate']);
var fT=path.join(riT,'rounds','02-battle','seat-1.answer.md'), longT=sect('RATING: 8/10\nThe ask lands. '+'The ask lands in the first line and the date is right. '.repeat(70)+'\n');
ans(riT,'02-battle','seat-1',longT); node('check-answer.js',[fT,'--run',riT]);
ans(riT,'02-battle','seat-1',longT); node('check-answer.js',[fT,'--run',riT]);
check(!!stateCell(riT,'02-battle','seat-1').truncated,'cut, the ground: the second overrun is cut and marked');
ans(riT,'02-battle','seat-1',sect('RATING: 8/10\nThe ask lands, short this time.\n'));
check(!stateCell(riT,'02-battle','seat-1').truncated,'cut: a later answer the checker never cut carries no truncated mark; got '+JSON.stringify(stateCell(riT,'02-battle','seat-1').truncated));

// crew: a second-pass packet built on a later round is no first-pass evidence (item 13).
var ri6=riRun('crew');
['seat-1','seat-2'].forEach(function(s){ pk(ri6,'01-sparring',s); });
ans(ri6,'01-sparring','seat-1','RATING: 8/10\nThe ask lands.\n'); ans(ri6,'01-sparring','seat-2','RATING: 4/10\nA different point.\n');
['seat-1','seat-2'].forEach(function(s){ pk(ri6,'02-battle',s,['--rerate']); });
ans(ri6,'02-battle','seat-1',MOVED); ans(ri6,'02-battle','seat-2','RATING: 4/10\n'+BUDGET+'.\n');
check(flipOf(ri6,'02-battle','seat-1').sum.status==='flip-invalid','record integrity (crew), the ground: the packet carried round 01 alone');
pk(ri6,'02-battle','seat-1',['--crew']);
check(flipOf(ri6,'02-battle','seat-1').sum.status==='flip-invalid'&&stateCell(ri6,'02-battle','seat-1').kind==='flip-invalid','record integrity (crew): a --crew packet on round 02 must not make round 02 the evidence; got '+flipOf(ri6,'02-battle','seat-1').line);
// no-line: a navigation packet that shared nothing stays the evidence when its log line is gone.
var ri7=riRun('no-line');
['seat-1','seat-2'].forEach(function(s){ pk(ri7,'01-sparring',s); });
ans(ri7,'01-sparring','seat-1','RATING: 8/10\nThe ask lands.\n'); ans(ri7,'01-sparring','seat-2','RATING: 4/10\n'+BUDGET+'.\n');
fs.writeFileSync(path.join(proj,'ri-n.md'),'Tighten the close.\n');
['seat-1','seat-2'].forEach(function(s){ pk(ri7,'02-battle',s,['--n','ri-n.md','--rerate']); });
ans(ri7,'02-battle','seat-1',MOVED);
check(flipOf(ri7,'02-battle','seat-1').sum.status!=='flip-valid','record integrity (no-line), the ground: a navigation packet shares nothing');
var ri7log=path.join(ri7,'log.jsonl');
fs.writeFileSync(ri7log,fs.readFileSync(ri7log,'utf8').split('\n').filter(function(l){ return !(l.indexOf('"packet.built"')>=0&&l.indexOf('"round":"02-battle"')>=0&&l.indexOf('"seat":"seat-1"')>=0); }).join('\n'));
check(flipOf(ri7,'02-battle','seat-1').sum.status!=='flip-valid'&&stateCell(ri7,'02-battle','seat-1').kind!=='flip-valid','record integrity (no-line): with its log line gone, the saved navigation packet still carried nothing; got '+flipOf(ri7,'02-battle','seat-1').line);
// legacy: a packet.built line with no carried list; the packet text still decides.
var ri8=riRun('legacy');
pk(ri8,'01-sparring','seat-1'); ans(ri8,'01-sparring','seat-1','RATING: 8/10\nThe ask lands.\n');
pk(ri8,'02-battle','seat-1',['--rerate']);
pk(ri8,'01-sparring','seat-2'); ans(ri8,'01-sparring','seat-2','RATING: 4/10\n'+BUDGET+'.\n');
ans(ri8,'02-battle','seat-1',MOVED);
var ri8log=path.join(ri8,'log.jsonl');
fs.writeFileSync(ri8log,fs.readFileSync(ri8log,'utf8').split('\n').map(function(l){ if(!l)return l; var e=JSON.parse(l); if(e.event==='packet.built'){ delete e.carried; delete e.roster; } return JSON.stringify(e); }).join('\n'));
check(flipOf(ri8,'02-battle','seat-1').sum.status==='flip-invalid'&&stateCell(ri8,'02-battle','seat-1').kind==='flip-invalid','record integrity (legacy): a line with no carried list reads the packet, which carried no seat-2; got '+flipOf(ri8,'02-battle','seat-1').line);
// no-packet: an answer with no packet saved is still read from the files, and says so.
var ri9=riRun('no-packet');
['seat-1','seat-2'].forEach(function(s){ pk(ri9,'01-sparring',s); });
ans(ri9,'01-sparring','seat-1','RATING: 8/10\nThe ask lands.\n'); ans(ri9,'01-sparring','seat-2','RATING: 4/10\n'+BUDGET+'.\n');
pk(ri9,'02-battle','seat-2',['--rerate']);
ans(ri9,'02-battle','seat-1',MOVED);
var c9=stateCell(ri9,'02-battle','seat-1');
check(c9.kind==='flip-valid'&&c9.flip_evidence==='files'&&/no packet/.test(c9.title),'record integrity (no-packet): a flip read from the files, no packet saved, says so; got '+JSON.stringify(c9&&{kind:c9.kind,evidence:c9.flip_evidence,title:c9.title}));
node('render-record.js',['--run',ri9]);
check(/flip from 8, valid \(quoted seat-2, written by [^“]* from “[^”]*”; read from the files, no packet saved\)/.test(fs.readFileSync(path.join(ri9,'record.md'),'utf8')),'record integrity (no-packet): the record says the flip was read from the files');
// unfenced: a packet saved before the fence lines is read from the files, and says that, never "no packet saved"
// (the cross-read of 30ecf22).
var ri9u=riRun('unfenced');
['seat-1','seat-2'].forEach(function(s){ pk(ri9u,'01-sparring',s); });
ans(ri9u,'01-sparring','seat-1','RATING: 8/10\nThe ask lands.\n'); ans(ri9u,'01-sparring','seat-2','RATING: 4/10\n'+BUDGET+'.\n');
pk(ri9u,'02-battle','seat-1',['--rerate']);
var p9u=path.join(ri9u,'rounds','02-battle','seat-1.packet.md');
fs.writeFileSync(p9u,fs.readFileSync(p9u,'utf8').split('\n').filter(function(l){ return !/^=== [A-Z]+ (BEGIN|END)\b/.test(l); }).join('\n'));
ans(ri9u,'02-battle','seat-1',MOVED);
var c9u=stateCell(ri9u,'02-battle','seat-1');
check(c9u.kind==='flip-valid'&&c9u.flip_evidence==='files'&&/no packet with fence lines saved/.test(c9u.title)&&!/no packet saved/.test(c9u.title),'record integrity (unfenced): a packet with no fence lines says so, never "no packet saved"; got '+JSON.stringify(c9u&&{kind:c9u.kind,evidence:c9u.flip_evidence,title:c9u.title}));
node('render-record.js',['--run',ri9u]);
check(/flip from 8, valid \(quoted seat-2, written by [^“]* from “[^”]*”; read from the files, no packet with fence lines saved\)/.test(fs.readFileSync(path.join(ri9u,'record.md'),'utf8')),'record integrity (unfenced): the record says the packet saved has no fence lines');
// unasked: an answer from a seat the round was not put to is no evidence.
var ri10=riRun('unasked');
pk(ri10,'01-sparring','seat-1'); ans(ri10,'01-sparring','seat-1','RATING: 8/10\nThe ask lands.\n');
ans(ri10,'01-sparring','seat-2','RATING: 4/10\n'+BUDGET+'.\n');
pk(ri10,'02-battle','seat-1',['--rerate']); ans(ri10,'02-battle','seat-1',MOVED);
check(flipOf(ri10,'02-battle','seat-1').sum.status==='flip-invalid'&&stateCell(ri10,'02-battle','seat-1').kind==='flip-invalid','record integrity (unasked): an unasked seat\'s answer is no evidence; got '+flipOf(ri10,'02-battle','seat-1').line);
// orphan-crew: a spare second-pass reply in a sparring round is no evidence.
var ri11=riRun('orphan-crew');
['seat-1','seat-2'].forEach(function(s){ pk(ri11,'01-sparring',s); });
ans(ri11,'01-sparring','seat-1','RATING: 8/10\nThe ask lands.\n'); ans(ri11,'01-sparring','seat-2','RATING: 4/10\nA different point.\n');
ans(ri11,'01-sparring','seat-2',BUDGET+'. Press on it.\n','.crew');
['seat-1','seat-2'].forEach(function(s){ pk(ri11,'02-battle',s,['--rerate']); });
ans(ri11,'02-battle','seat-1',MOVED);
check(flipOf(ri11,'02-battle','seat-1').sum.status==='flip-invalid'&&stateCell(ri11,'02-battle','seat-1').kind==='flip-invalid','record integrity (orphan-crew): a spare crew reply in a sparring round is no evidence; got '+flipOf(ri11,'02-battle','seat-1').line);

// section (item 18): a shared rerate answer missing both sections fails its first check; a packet built before
// the retry lists it as a failed read and a quote of it moves no rating. After the second check runs, the section
// fault is a note and the answer is carried.
var ri12=riRun('section');
['seat-1','seat-2'].forEach(function(s){ pk(ri12,'01-sparring',s); });
ans(ri12,'01-sparring','seat-1','RATING: 8/10\nThe ask lands.\n'); ans(ri12,'01-sparring','seat-2','RATING: 4/10\nA different point.\n');
fs.writeFileSync(path.join(proj,'ri-sn2.md'),'Say where the ask should go.\n');
['seat-1','seat-2'].forEach(function(s){ pk(ri12,'02-battle',s,['--sn','ri-sn2.md','--rerate']); });
ans(ri12,'02-battle','seat-1',sect('RATING: 8/10\nThe ask lands.\n'));
ans(ri12,'02-battle','seat-2','RATING: 4/10\n'+BUDGET+'.\n');
var ri12c=node('check-answer.js',[path.join(ri12,'rounds','02-battle','seat-2.answer.md'),'--run',ri12]);
check(ri12c.status!==0,'record integrity (section), the ground: an answer missing both sections fails its first check');
['seat-1','seat-2'].forEach(function(s){ pk(ri12,'03-battle',s,['--rerate']); });
var ri12p=fs.readFileSync(path.join(ri12,'rounds','03-battle','seat-1.packet.md'),'utf8');
check(/seat-2 — failed read/.test(ri12p)&&ri12p.indexOf(BUDGET)<0,'record integrity (section): the packet built before the retry lists seat-2 as a failed read and carries nothing of it');
ans(ri12,'03-battle','seat-1',MOVED);
check(flipOf(ri12,'03-battle','seat-1').sum.status!=='flip-valid'&&stateCell(ri12,'03-battle','seat-1').kind!=='flip-valid','record integrity (section): a quote of an answer that failed its sections moves no rating; got '+flipOf(ri12,'03-battle','seat-1').line);
node('check-answer.js',[path.join(ri12,'rounds','02-battle','seat-2.answer.md'),'--run',ri12]);
var ri12r=lib.roundAnswers(ri12,'02-battle',lib.readSeats(ri12).seats).filter(function(a){return a.seat.id==='seat-2';})[0];
check(!ri12r.missing,'record integrity (section): after the second check, the section fault is a note and the answer is carried; got '+JSON.stringify(ri12r.reasons||ri12r));

// source (item 7): a valid flip shows the cited answer's sentence that holds the quote, so "safe to publish"
// quoted from "not safe to publish" shows the negation on the state, the record and the board. Still valid:
// the checker checks the contract, never the truth of a claim.
var ri13=riRun('source');
['seat-1','seat-2'].forEach(function(s){ pk(ri13,'01-sparring',s); });
ans(ri13,'01-sparring','seat-1','RATING: 8/10\nThe ask lands.\n'); ans(ri13,'01-sparring','seat-2','RATING: 4/10\nThe numbers are thin. It is not safe to publish as it stands. Fix the close.\n');
['seat-1','seat-2'].forEach(function(s){ pk(ri13,'02-battle',s,['--rerate']); });
ans(ri13,'02-battle','seat-1',sect('RATING: 6/10\nBeacon wrote "safe to publish as it stands" and that moved me.\n'));
var c13=stateCell(ri13,'02-battle','seat-1'), f13=flipOf(ri13,'02-battle','seat-1');
check(c13.kind==='flip-valid'&&f13.sum.source==='It is not safe to publish as it stands.','record integrity (source): check-flip names the sentence that holds the quote; got '+JSON.stringify(f13.sum&&f13.sum.source));
check(c13.flip_source==='It is not safe to publish as it stands.'&&c13.title.indexOf('It is not safe to publish as it stands.')>=0,'record integrity (source): the state carries the sentence and its title shows it; got '+JSON.stringify({s:c13.flip_source,t:c13.title}));
node('render-record.js',['--run',ri13]); node('render-board.js',['--run',ri13]);
check(/flip from 8, valid \(quoted seat-2, written by [^“]* from “It is not safe to publish as it stands\.”\)/.test(fs.readFileSync(path.join(ri13,'record.md'),'utf8')),'record integrity (source): the record prints the sentence after the flip');
check(fs.readFileSync(path.join(ri13,'board.html'),'utf8').indexOf('title="quoted seat-2 from “It is not safe to publish as it stands.”"')>=0,'record integrity (source): the board\'s title shows the sentence');

// The installed run of cw 0.9.44 (2026-12-14, release candidate item 1a): an outside seat wrote the inner quotes of a
// true quote JSON-style (\"one ask\"), the quote was cut at the first inner mark, kept a trailing backslash and read
// INVALID. An escaped inner quote is no delimiter and its backslash is no word; a straight inner quote inside curly
// quotes stays inside; the reason names no nested parentheses for the record's cell.
var IR_SRC='RATING: 8/10\nThat is a second ask disguised as a promise, and it breaks the brief\'s "one ask" rule.\n';
var irCarried=[{seat:seats[0],text:ownPrev},{seat:seats[1],text:IR_SRC}];
[['escaped inner quotes in curly quotes','seat-2 is right: “that is a second ask disguised as a promise, and it breaks the brief\'s \\"one ask\\" rule.”'],
 ['escaped inner quotes in straight quotes','seat-2 is right: "that is a second ask disguised as a promise, and it breaks the brief\'s \\"one ask\\" rule."'],
 ['straight inner quotes in curly quotes','seat-2 is right: “that is a second ask disguised as a promise, and it breaks the brief\'s "one ask" rule.”']].forEach(function(c){
  var f=lib.checkFlip('RATING: 6/10\n'+c[1]+'\n',seats[0],ownPrev,irCarried,seats);
  check(f.status==='flip-valid'&&f.cited==='seat-2'&&/"one ask" rule$/.test(f.quote||''),'inner quotes ('+c[0]+'): a true quote must be flip-valid and keep the inner quote whole; got '+JSON.stringify({status:f.status,quote:f.quote,reason:f.reason}));
});
var irAltered=lib.checkFlip('RATING: 6/10\nseat-2 is right: “that is a third ask disguised as a promise, and it breaks the brief\'s \\"one ask\\" rule.”\n',seats[0],ownPrev,irCarried,seats);
check(irAltered.status==='flip-invalid'&&irAltered.reason.indexOf('(')<0,'inner quotes: an altered quote stays invalid, its reason holding no parentheses for the record\'s cell; got '+JSON.stringify(irAltered));
// The quote's first letter may take the case the quoting sentence needs (the run's "that is" from "That is"); a case
// change past the first letter is an alteration.
var irMidCase=lib.checkFlip('RATING: 6/10\nseat-2 is right: "that is a Second ask disguised as a promise, and it breaks the brief\'s \\"one ask\\" rule."\n',seats[0],ownPrev,irCarried,seats);
check(irMidCase.status==='flip-invalid','inner quotes: a case change past the first letter stays invalid; got '+JSON.stringify(irMidCase.status));

// Refusals.
fs.mkdirSync(path.join(run,'rounds','03-final'));
check(node('check-flip.js',['--run',run,'--round','03-final','--seat','seat-1']).status===2,'final round should exit 2');
check(node('check-flip.js',['--run',run,'--round','02-battle','--seat','seat-9']).status===2,'unknown seat should exit 2');

// Item 13 (Astra's report on 10d4ea3): an answer whose first check failed on its missing sections read as a failed read
// on the scoreboard while check-flip said "STAND at 8/10". check-flip judges the answer as the scoreboard does
// (lib.liveCheck: the sections and the rewrite its packet asked for, and the second check's rule).
(function(){
  var r13=seatMore(node('new-run.js',['--readers','1','--draft','draft.md','--name','item-thirteen','--model','Test Model']).stdout.trim(),2,'Test Model');
  node('packet.js',['--run',r13,'--round','01-battle','--seat','seat-1','--rerate']); node('packet.js',['--run',r13,'--round','01-battle','--seat','seat-2','--rerate']);
  fs.writeFileSync(path.join(r13,'rounds','01-battle','seat-1.answer.md'),'RATING: 8/10\nClear and direct.\n');
  fs.writeFileSync(path.join(r13,'rounds','01-battle','seat-2.answer.md'),'RATING: 6/10\nThe ask is late.\n');
  node('packet.js',['--run',r13,'--round','02-battle','--seat','seat-1','--rerate']);
  var b=path.join(r13,'rounds','02-battle','seat-1.answer.md');
  fs.writeFileSync(b,'RATING: 8/10\nStand. Still direct.\n');
  var ck=node('check-answer.js',[b,'--run',r13]);
  var cf=node('check-flip.js',['--run',r13,'--round','02-battle','--seat','seat-1']);
  var cell=lib.runState(r13).rounds.filter(function(r){return r.round==='02-battle';})[0].cells['seat-1'];
  check(ck.status===1&&/failed/i.test(cf.stdout)&&!/STAND/.test(cf.stdout),'item 13: an answer failing its sections on the first check is a failed read to check-flip too; got '+JSON.stringify(cf.stdout.split('\n')[0])+' with the cell '+(cell&&cell.kind));
  node('check-answer.js',[b,'--run',r13]);
  var cf2=node('check-flip.js',['--run',r13,'--round','02-battle','--seat','seat-1']);
  check(/STAND/.test(cf2.stdout),'item 13: after its second check the section fault is a note and the seat stands; got '+JSON.stringify(cf2.stdout.split('\n')[0]));
})();

// Two models wrote for one seat (the outside audit of 06e091e, its first blocker): a fresh reader gave the first
// pass, hit a limit in the second pass and fell to another model, which wrote the second pass. The next round's
// packet heads the answer with the model that wrote it and says under the heading who wrote the second pass.
// A quote is credited to the model that wrote its passage, or to the seat by its id: before the cure the name
// the packet printed over the answer read INVALID and the model that never wrote the words read valid.
(function(){
  var r=astraRun('astra-two-models',['Atlas','Beacon']);
  fs.writeFileSync(path.join(proj,'sn-two.md'),'Is this ready to send?\n');
  var R1='01-battle', d1=path.join(r,'rounds',R1), R2='02-battle', d2=path.join(r,'rounds',R2);
  var DRIFT='The middle of the letter still drifts off the ask';
  ['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',r,'--round',R1,'--seat',s,'--sn','sn-two.md','--rerate']); });
  fs.writeFileSync(path.join(d1,'seat-1.answer.md'),'RATING: 8/10\nThe ask lands.\n');
  fs.writeFileSync(path.join(d1,'seat-2.answer.md'),'RATING: 4/10\n'+BUDGET+'.\n');
  ['seat-1','seat-2'].forEach(function(s){ node('check-answer.js',[path.join(d1,s+'.answer.md'),'--run',r]); });
  ['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',r,'--round',R1,'--seat',s,'--crew']); });
  var fb2=node('seat-fallback.js',['--run',r,'--round',R1,'--seat','seat-2','--to','Cedar','--reason','usage limit hit']);
  check(fb2.status===0,'two models, the ground: the fallback in the second pass is recorded, got '+fb2.status+' '+fb2.stderr);
  fs.writeFileSync(path.join(d1,'seat-1.crew.answer.md'),'I hold my read of the ask.\n');
  fs.writeFileSync(path.join(d1,'seat-2.crew.answer.md'),DRIFT+'.\n');
  ['seat-1','seat-2'].forEach(function(s){ node('check-answer.js',[path.join(d1,s+'.crew.answer.md'),'--run',r]); });
  ['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',r,'--round',R2,'--seat',s,'--rerate']); });
  var p=fs.readFileSync(path.join(d2,'seat-1.packet.md'),'utf8');
  var byLine=typeof lib.crewPassByLine==='function'?lib.crewPassByLine({model:'Cedar',company:'Company B'}):'(lib.crewPassByLine is missing)';
  check(p.indexOf('### Beacon (Company B), seat-2\n\n'+byLine+'\n\n=== ANSWER BEGIN ')>=0,'two models: the packet heads the answer with Beacon, which wrote it, and says under the heading that Cedar wrote the second pass; got '+JSON.stringify((/### [^\n]*seat-2\n\n[^\n]*/.exec(p)||['(no heading)'])[0]));
  var ev=lib.packetCarried(p).carried.filter(function(c){return c.id==='seat-2';})[0];
  check(!!ev&&!!ev.crewBy&&ev.crewBy.model==='Cedar'&&ev.crewBy.company==='Company B','two models: packetCarried reads the second pass\'s model back from the packet, got '+JSON.stringify(ev&&ev.crewBy));
  function credit(who,quote){
    fs.writeFileSync(path.join(d2,'seat-1.answer.md'),sect('RATING: 6/10\n'+who+' wrote "'+quote+'" and that moved me.\n'));
    return flipOf(r,R2,'seat-1');
  }
  var a=credit('Beacon',BUDGET);
  check(a.sum&&a.sum.status==='flip-valid'&&a.sum.cited==='seat-2','two models: Beacon wrote the answer, and a quote from it credited to Beacon is valid; got '+a.line);
  check(stateCell(r,R2,'seat-1').kind!=='flip-invalid','two models: the state agrees for Beacon, got '+stateCell(r,R2,'seat-1').kind);
  var b=credit('Cedar',BUDGET);
  check(b.sum&&b.sum.status==='flip-invalid'&&/did not write: misattributed/.test(b.sum.reason||''),'two models: Cedar did not write the answer, and a quote from it credited to Cedar is invalid, the reason saying so; got '+b.line);
  var c=credit('Cedar',DRIFT);
  check(c.sum&&c.sum.status==='flip-valid'&&c.sum.cited==='seat-2','two models: Cedar wrote the second pass, and a quote from it credited to Cedar is valid; got '+c.line);
  var d=credit('Beacon',DRIFT);
  check(d.sum&&d.sum.status==='flip-invalid','two models: a quote from the second pass credited to Beacon is invalid; got '+d.line);
  var e1=credit('seat-2',BUDGET), e2=credit('seat-2',DRIFT);
  check(e1.sum&&e1.sum.status==='flip-valid'&&e2.sum&&e2.sum.status==='flip-valid','two models: the seat\'s id stands for either passage; got '+e1.line+' / '+e2.line);
  var f=credit('Beacon and Cedar',BUDGET);
  check(f.sum&&f.sum.status==='flip-invalid'&&/the credit is unresolved/.test(f.sum.reason||''),'two models: both names of the one seat in a sentence tie the quote to neither, and the credit is unresolved; got '+f.line);
  // The matrix (the outside audit of 0667c74, its blocker): every way the seat is named, against both passages.
  // The seat's id names the seat; a model's name beside it holds the credit to the passage that model wrote.
  // Before the cure "Cedar (seat-2)" over Beacon's words read valid: the id widened the credit to either passage.
  function matrix(tag,run,round,reader,rows,words){
    rows.forEach(function(row){
      ['answer','crew'].forEach(function(passage){
        if(!words[passage])return;
        fs.writeFileSync(path.join(run,'rounds',round,reader+'.answer.md'),sect('RATING: 6/10\n'+row[0]+' wrote "'+words[passage]+'" and that moved me.\n'));
        var got=flipOf(run,round,reader), want=row[1].indexOf(passage)>=0?'flip-valid':'flip-invalid';
        check(got.sum&&got.sum.status===want,tag+': a quote from the '+(passage==='answer'?'answer':'second pass')+' credited to "'+row[0]+'" must be '+want+'; got '+got.line);
        if(want==='flip-invalid'&&row[2])check(got.sum&&row[2].test(got.sum.reason||''),tag+': the reason for "'+row[0]+'" over the '+passage+' names the fault; got '+JSON.stringify(got.sum&&got.sum.reason));
      });
    });
  }
  var MIS=/did not write: misattributed/, UNRES=/the credit is unresolved/;
  matrix('two models, the matrix',r,R2,'seat-1',[
    ['Beacon',['answer'],MIS],['Cedar',['crew'],MIS],['seat-2',['answer','crew']],
    ['Beacon (seat-2)',['answer'],MIS],['Cedar (seat-2)',['crew'],MIS],
    ['seat-2 (Beacon)',['answer'],MIS],['seat-2 (Cedar)',['crew'],MIS],
    ['Beacon, seat-2,',['answer'],MIS],['Cedar, seat-2,',['crew'],MIS],
    ['Seat 2, running Cedar,',['crew'],MIS],['Cedar as seat2',['crew'],MIS],
    ['Beacon and Cedar',[],UNRES],['Beacon and Cedar (seat-2)',[],UNRES],
    ['Atlas',[]],['Atlas (seat-2)',[]],['Cedar (seat-1)',[]],['seat-1',[]]
  ],{answer:BUDGET,crew:DRIFT});
  // A part of a model's name beside the seat's id: with two writers in the seat, a word only one name holds is
  // that name. Alone, with no id, a part of a name names no seat: a name is read whole.
  (function(){
    var s1={id:'seat-1',model:'Atlas',company:'Company A'}, s2={id:'seat-2',model:'Maker Sonata 4.5',company:'Company B'};
    var carriedW=[{seat:s2,crew_seat:{id:'seat-2',model:'maker-opal-4-6',company:'Company B'},text:'x',answer_text:'RATING: 4/10\n'+BUDGET+'.\n',crew_pass:DRIFT+'.\n'}];
    function f(who,quote){ return lib.checkFlip('RATING: 6/10\n'+who+' wrote "'+quote+'" and that moved me.\n',s1,'RATING: 8/10\nMine.\n',carriedW,[s1,s2]); }
    [['Sonata (seat-2)',BUDGET,'flip-valid'],['Sonata (seat-2)',DRIFT,'flip-invalid'],['Opal (seat-2)',DRIFT,'flip-valid'],['Opal (seat-2)',BUDGET,'flip-invalid'],
     ['seat-2, the opal model,',BUDGET,'flip-invalid'],['seat-2 on SONATA',DRIFT,'flip-invalid'],['Maker (seat-2)',BUDGET,'flip-valid'],['Maker (seat-2)',DRIFT,'flip-valid'],
     ['Sonata and Opal (seat-2)',DRIFT,'flip-invalid'],['Sonatas (seat-2)',DRIFT,'flip-invalid'],['Opal',DRIFT,'flip-invalid'],['Sonata',BUDGET,'flip-invalid'],
     ['Maker Sonata 4.5',BUDGET,'flip-valid'],['maker-opal-4-6',DRIFT,'flip-valid'],['maker-opal-4-6 (seat-2)',BUDGET,'flip-invalid'],['seat-2',BUDGET,'flip-valid'],['seat-2',DRIFT,'flip-valid']].forEach(function(c){
      var got=f(c[0],c[1]);
      check(got.status===c[2],'a part of a name: "'+c[0]+'" over the '+(c[1]===BUDGET?'answer':'second pass')+' must be '+c[2]+'; got '+got.status+' '+(got.reason||''));
    });
    // A fall after the answers: one model wrote both passages, and the seat starts the round on another.
    var late=[{seat:s2,now_seat:{id:'seat-2',model:'maker-opal-4-6',company:'Company B'},text:'x',answer_text:'RATING: 4/10\n'+BUDGET+'.\n',crew_pass:DRIFT+'.\n'}];
    [['Opal (seat-2)',BUDGET,'flip-invalid'],['Opal (seat-2)',DRIFT,'flip-invalid'],['maker-opal-4-6 (seat-2)',BUDGET,'flip-invalid'],['Sonata (seat-2)',BUDGET,'flip-valid'],['Sonata (seat-2)',DRIFT,'flip-valid'],
     ['Maker Sonata 4.5 (seat-2)',DRIFT,'flip-valid'],['Maker Sonata 4.5',BUDGET,'flip-valid'],['seat-2',BUDGET,'flip-valid'],['seat-2',DRIFT,'flip-valid'],['maker-opal-4-6',BUDGET,'flip-invalid'],['Opal',BUDGET,'flip-invalid'],['Sonata and Opal (seat-2)',BUDGET,'flip-invalid']].forEach(function(c){
      var got=lib.checkFlip('RATING: 6/10\n'+c[0]+' wrote "'+c[1]+'" and that moved me.\n',s1,'RATING: 8/10\nMine.\n',late,[s1,s2]);
      check(got.status===c[2],'a part of a name, a fall after the answers: "'+c[0]+'" over the '+(c[1]===BUDGET?'answer':'second pass')+' must be '+c[2]+'; got '+got.status+' '+(got.reason||''));
    });
    // The builder's independent probe of this cure (11 million cells): a model id is not spelled by a reader as
    // the roster holds it. Beside the seat's id a name is read by its words, in any case, whatever joins them:
    // "Opus-4.5 (seat-2)" for claude-opus-4-5 read as the id alone and passed over the other model's words.
    function grid(tag,A,B,rows,extra){
      var c2={seat:{id:'seat-2',model:A,company:'Company B'},crew_seat:{id:'seat-2',model:B,company:'Company B'},text:'x',answer_text:'RATING: 4/10\n'+BUDGET+'.\n',crew_pass:DRIFT+'.\n'};
      var car=[c2].concat(extra||[]), ros=[s1,c2.seat].concat((extra||[]).map(function(e){return e.seat;}));
      rows.forEach(function(row){
        [['answer',BUDGET],['crew',DRIFT]].forEach(function(pw){
          ['M (seat-2)','seat-2 (M)','M, seat 2,'].forEach(function(tpl){
            var who=tpl.replace('M',row[0]);
            var got=lib.checkFlip('RATING: 6/10\n'+who+' wrote "'+pw[1]+'" and that moved me.\n',s1,'RATING: 8/10\nMine.\n',car,ros), want=row[1].indexOf(pw[0])>=0?'flip-valid':'flip-invalid';
            check(got.status===want,tag+': "'+who+'" over the '+(pw[0]==='answer'?'answer':'second pass')+' must be '+want+'; got '+got.status+' '+(got.reason||''));
          });
        });
      });
    }
    grid('spellings of an id','claude-sonnet-4-5','claude-opus-4-5',[
      ['Opus-4.5',['crew']],['opus-4-5',['crew']],['Opus4.5',['crew']],['Claude-Opus-4.5',['crew']],['Claude Opus 4.5',['crew']],['CLAUDE-OPUS-4-5',['crew']],['Opus_4_5',['crew']],
      ['the Opus-run pass of',['crew']],['anthropic/claude-opus-4.5',['crew']],['Sonnet 4.5',['answer']],['claude-sonnet-4.5',['answer']],['Sonnet-written',['answer']],
      ['Claude',['answer','crew']],['Claude 4.5',['answer','crew']],['Sonnet and Opus',[]]]);
    grid('a dated id','claude-sonnet-4-5','claude-opus-4-5-20251101',[['claude-opus-4-5',['crew']],['Opus',['crew']],['claude-sonnet-4-5',['answer']]]);
    grid('names apart by a number','Model 5','Model 5.5',[['model 5.5',['crew']],['Model 5.5',['crew']],['MODEL 5',['answer']],['Model 5',['answer']],['Model',['answer','crew']]]);
    grid('a word joined to the name','Model 5','Model 5.5',[['Model 5.5-written',['crew']],['Model 5-written',['answer']],['the Model 5.5-run pass of',['crew']]]);
    grid('a word joined to the name, one name inside the other','Mistral Large','Mistral Large 2',[['Mistral Large 2-written',['crew']],['Mistral Large-written',['answer']],['mistral-large-2',['crew']]]);
    grid('one name not reported',lib.MODEL_UNREPORTED,'Claude Opus',[['Opus',['crew']],['claude',['crew']],['Claude Opus',['crew']],['the model',['answer','crew']]]);
    // Another seat's name in another case beside seat-2's id names two seats, and credits neither.
    grid('another seat in lower case','claude-sonnet-4-5','claude-opus-4-5',[['qwen3-max',[]],['Qwen3 Max',[]],['QWEN3-MAX',[]]],[{seat:{id:'seat-3',model:'qwen3-max',company:'Alibaba'},text:'RATING: 4/10\nThe opening is fine and short.\n'}]);
    // With no id a name is read whole, as it was: a part of a name, or the name in another case, names no seat.
    ['Opus-4.5','opus','CLAUDE-OPUS-4-5','Claude Opus 4.5'].forEach(function(n){
      var got=lib.checkFlip('RATING: 6/10\n'+n+' wrote "'+DRIFT+'" and that moved me.\n',s1,'RATING: 8/10\nMine.\n',[{seat:{id:'seat-2',model:'claude-sonnet-4-5',company:'Company B'},crew_seat:{id:'seat-2',model:'claude-opus-4-5',company:'Company B'},text:'x',answer_text:'RATING: 4/10\n'+BUDGET+'.\n',crew_pass:DRIFT+'.\n'}],[s1,{id:'seat-2',model:'claude-sonnet-4-5',company:'Company B'}]);
      check(got.status==='flip-invalid','with no id a name is read whole: "'+n+'" names no seat; got '+got.status);
    });
    // An abbreviation's point is no sentence end: "Cedar, i.e. seat-2, wrote" is one sentence, and names the model.
    (function(){
      var c2={seat:{id:'seat-2',model:'Beacon',company:'Company B'},crew_seat:{id:'seat-2',model:'Cedar',company:'Company B'},text:'x',answer_text:'RATING: 4/10\n'+BUDGET+'.\n',crew_pass:DRIFT+'.\n'};
      ['i.e.','e.g.','a.k.a.','viz.','cf.','vs.','I.e.'].forEach(function(ab){
        ['Cedar, '+ab+' seat-2,','Cedar ('+ab+' seat-2)'].forEach(function(who){
          var bad=lib.checkFlip('RATING: 6/10\n'+who+' wrote "'+BUDGET+'" and that moved me.\n',s1,'RATING: 8/10\nMine.\n',[c2],[s1,c2.seat]);
          var good=lib.checkFlip('RATING: 6/10\n'+who+' wrote "'+DRIFT+'" and that moved me.\n',s1,'RATING: 8/10\nMine.\n',[c2],[s1,c2.seat]);
          // "vs." sets the name against the id: one sentence still, and since the second recheck no credit at all.
          check(bad.status==='flip-invalid'&&good.status===(ab==='vs.'?'flip-invalid':'flip-valid'),'an abbreviation: "'+who+'" is one sentence, Cedar\'s passage alone; got '+bad.status+' and '+good.status);
        });
      });
      var two=lib.checkFlip('RATING: 6/10\nI read Cedar first. seat-2 wrote "'+BUDGET+'" and that moved me.\n',s1,'RATING: 8/10\nMine.\n',[c2],[s1,c2.seat]);
      check(two.status==='flip-valid','an abbreviation: a true sentence end still ends the sentence; got '+two.status);
    })();
    // The seat's id with the hyphen a model writes (U+2010, U+2011) is the id.
    ['seat\u2011'+'2','seat\u2010'+'2','Seat\u2011'+'2'].forEach(function(id){
      var got=lib.checkFlip('RATING: 6/10\n'+id+' wrote "'+BUDGET+'" and that moved me.\n',s1,'RATING: 8/10\nMine.\n',[{seat:s2,text:'RATING: 4/10\n'+BUDGET+'.\n'}],[s1,s2]);
      check(got.status==='flip-valid'&&got.cited==='seat-2','the id with another hyphen: '+JSON.stringify(id)+' names seat-2; got '+got.status);
    });
    // A word two of three names hold stands for those two: the unreported writer's passage is neither's.
    (function(){
      var c2={seat:{id:'seat-2',model:lib.MODEL_UNREPORTED,company:'Company B'},crew_seat:{id:'seat-2',model:'Claude Opus',company:'Company B'},now_seat:{id:'seat-2',model:'Claude Haiku',company:'Company B'},text:'x',answer_text:'RATING: 4/10\n'+BUDGET+'.\n',crew_pass:DRIFT+'.\n'};
      var a=lib.checkFlip('RATING: 6/10\nClaude (seat-2) wrote "'+BUDGET+'" and that moved me.\n',s1,'RATING: 8/10\nMine.\n',[c2],[s1,c2.seat]);
      var b=lib.checkFlip('RATING: 6/10\nClaude (seat-2) wrote "'+DRIFT+'" and that moved me.\n',s1,'RATING: 8/10\nMine.\n',[c2],[s1,c2.seat]);
      check(a.status==='flip-invalid'&&b.status==='flip-valid','a word two names hold: "Claude (seat-2)" stands for the two Claude names, never the unreported writer; got '+a.status+' and '+b.status);
    })();
    // One name inside the other, and a third name beside them: the whole name read at a place is the name there.
    (function(){
      [['Opus','Claude Opus','Haiku'],['Beacon','Beacon-Pro','Lantern'],['Opus','Claude Opus',null]].forEach(function(n){
        var c2={seat:{id:'seat-2',model:n[0],company:'Company B'},crew_seat:{id:'seat-2',model:n[1],company:'Company B'},text:'x',answer_text:'RATING: 4/10\n'+BUDGET+'.\n',crew_pass:DRIFT+'.\n'};
        if(n[2])c2.now_seat={id:'seat-2',model:n[2],company:'Company B'};
        [[n[0],BUDGET,'flip-valid'],[n[0],DRIFT,'flip-invalid'],[n[1],DRIFT,'flip-valid'],[n[1],BUDGET,'flip-invalid']].forEach(function(c){
          ['The seat-2 model M','seat-2\'s M','M (seat-2)'].forEach(function(tpl){
            var who=tpl.replace('M',c[0]);
            var got=lib.checkFlip('RATING: 6/10\n'+who+' wrote "'+c[1]+'" and that moved me.\n',s1,'RATING: 8/10\nMine.\n',[c2],[s1,c2.seat]);
            check(got.status===c[2],'one name inside the other ('+n.join(', ')+'): "'+who+'" over the '+(c[1]===BUDGET?'answer':'second pass')+' must be '+c[2]+'; got '+got.status);
          });
        });
      });
    })();
    // A no-break space inside a name is a space: the longer name is read, not the shorter one inside it.
    (function(){
      var c2={seat:{id:'seat-2',model:'Opus',company:'Company B'},crew_seat:{id:'seat-2',model:'Claude Opus',company:'Company B'},text:'x',answer_text:'RATING: 4/10\n'+BUDGET+'.\n',crew_pass:DRIFT+'.\n'};
      var a=lib.checkFlip('RATING: 6/10\nClaude\u00A0Opus wrote "'+BUDGET+'" and that moved me.\n',s1,'RATING: 8/10\nMine.\n',[c2],[s1,c2.seat]);
      var b=lib.checkFlip('RATING: 6/10\nClaude\u00A0Opus wrote "'+DRIFT+'" and that moved me.\n',s1,'RATING: 8/10\nMine.\n',[c2],[s1,c2.seat]);
      check(a.status==='flip-invalid'&&b.status==='flip-valid','a no-break space in a name: "Claude Opus" is the longer name; got '+a.status+' and '+b.status);
    })();
    // A line of many names is read once: 200,000 characters of ids and names with no space took the pushed
    // head 4 to 10 seconds (each name was held against every other).
    (function(){
      var c2={seat:{id:'seat-2',model:'claude-sonnet-4-5',company:'Company B'},crew_seat:{id:'seat-2',model:'claude-opus-4-5',company:'Company B'},now_seat:{id:'seat-2',model:'claude-haiku-4-5',company:'Company B'},text:'x',answer_text:'RATING: 4/10\n'+BUDGET+'.\n',crew_pass:DRIFT+'.\n'};
      var t0=Date.now(), got=[];
      ['seat-2,','opus,sonnet,seat-2,','claude-opus-4-5,seat-2,','Opus-4.5 (seat-2), '].forEach(function(u){
        got.push(lib.checkFlip('RATING: 6/10\n'+u.repeat(Math.ceil(200000/u.length))+' wrote "'+BUDGET+'" and that moved me.\n',s1,'RATING: 8/10\nMine.\n',[c2],[s1,c2.seat]).status);
      });
      check(Date.now()-t0<3000&&got.join(',')==='flip-valid,flip-invalid,flip-invalid,flip-invalid','a line of many names: four lines of 200,000 characters are read in under three seconds, each by the rule; took '+(Date.now()-t0)+' ms, got '+got.join(','));
    })();
    // One writer in the seat: a word of its name beside the id narrows nothing, and a name that is none of the
    // seat's models beside the id leaves the credit unresolved (it read valid, by the id, before the second recheck).
    var one=lib.checkFlip('RATING: 6/10\nSonata (seat-2) wrote "'+BUDGET+'" and that moved me.\n',s1,'RATING: 8/10\nMine.\n',[{seat:s2,text:'RATING: 4/10\n'+BUDGET+'.\n'}],[s1,s2]);
    check(one.status==='flip-valid','a part of a name: a seat one model wrote for is named by a word of its name beside its id; got '+one.status);
    var none=lib.checkFlip('RATING: 6/10\nOpal (seat-2) wrote "'+BUDGET+'" and that moved me.\n',s1,'RATING: 8/10\nMine.\n',[{seat:s2,text:'RATING: 4/10\n'+BUDGET+'.\n'}],[s1,s2]);
    check(none.status==='flip-invalid'&&/none of its models: the credit is unresolved/.test(none.reason||''),'a name the seat never held beside its id: "Opal (seat-2)" is unresolved; got '+none.status+' '+(none.reason||''));
  })();
  // The fall to the session's own model, the reader's: seat-2's second pass is by Atlas, and seat-1 is Atlas.
  (function(){
    var s=astraRun('astra-two-models-session',['Atlas','Beacon']);
    var sd1=path.join(s,'rounds',R1);
    ['seat-1','seat-2'].forEach(function(x){ node('packet.js',['--run',s,'--round',R1,'--seat',x,'--sn','sn-two.md','--rerate']); });
    fs.writeFileSync(path.join(sd1,'seat-1.answer.md'),'RATING: 8/10\nThe ask lands.\n');
    fs.writeFileSync(path.join(sd1,'seat-2.answer.md'),'RATING: 4/10\n'+BUDGET+'.\n');
    ['seat-1','seat-2'].forEach(function(x){ node('check-answer.js',[path.join(sd1,x+'.answer.md'),'--run',s]); });
    ['seat-1','seat-2'].forEach(function(x){ node('packet.js',['--run',s,'--round',R1,'--seat',x,'--crew']); });
    var log=path.join(s,'log.jsonl');
    // The fallback as seat-fallback.js writes it for the session's model (the run's created line names none here).
    var sj=JSON.parse(fs.readFileSync(path.join(s,'seats.json'),'utf8')); sj.seats[1].model='Atlas'; sj.seats[1].company='Company B';
    fs.appendFileSync(log,JSON.stringify({ts:new Date().toISOString(),event:'seat.fallback',seat:'seat-2',round:R1,from:'Beacon',to:'Atlas',start:'session',reason:'usage limit hit.'})+'\n');
    fs.writeFileSync(path.join(s,'seats.json'),JSON.stringify(sj,null,2)+'\n');
    fs.writeFileSync(path.join(sd1,'seat-1.crew.answer.md'),'I hold my read of the ask.\n');
    fs.writeFileSync(path.join(sd1,'seat-2.crew.answer.md'),DRIFT+'.\n');
    ['seat-1','seat-2'].forEach(function(x){ node('check-answer.js',[path.join(sd1,x+'.crew.answer.md'),'--run',s]); });
    ['seat-1','seat-2'].forEach(function(x){ node('packet.js',['--run',s,'--round',R2,'--seat',x,'--rerate']); });
    var sp=fs.readFileSync(path.join(s,'rounds',R2,'seat-1.packet.md'),'utf8');
    check(sp.indexOf('### Beacon (Company B), seat-2\n\n'+lib.crewPassByLine({model:'Atlas',company:'Company B'}))>=0,'session fall, the ground: the packet heads the answer with Beacon and says Atlas wrote the second pass; got '+JSON.stringify((/### [^\n]*seat-2\n\n[^\n]*/.exec(sp)||['(none)'])[0]));
    matrix('session fall',s,R2,'seat-1',[
      ['Beacon',['answer'],MIS],['Atlas',['crew'],MIS],['seat-2',['answer','crew']],
      ['Beacon (seat-2)',['answer'],MIS],['Atlas (seat-2)',['crew'],MIS],['seat-2 (Atlas)',['crew'],MIS]
    ],{answer:BUDGET,crew:DRIFT});
  })();
  // A fallback after the answers: seat-2 starts round 02 on Cedar, and the one answer carried is Beacon's. Cedar
  // wrote nothing the packet carries: beside the seat's id it is the wrong model, and alone it names no seat.
  (function(){
    var s=astraRun('astra-late-fall',['Atlas','Beacon']);
    ['seat-1','seat-2'].forEach(function(x){ node('packet.js',['--run',s,'--round','01-sparring','--seat',x]); });
    fs.writeFileSync(path.join(s,'rounds','01-sparring','seat-1.answer.md'),'RATING: 8/10\nThe ask lands.\n');
    fs.writeFileSync(path.join(s,'rounds','01-sparring','seat-2.answer.md'),'RATING: 4/10\n'+BUDGET+'.\n');
    ['seat-1','seat-2'].forEach(function(x){ node('check-answer.js',[path.join(s,'rounds','01-sparring',x+'.answer.md'),'--run',s]); });
    var fb=node('seat-fallback.js',['--run',s,'--seat','seat-2','--to','Cedar','--reason','model unavailable']);
    check(fb.status===0,'late fall, the ground: the fallback is recorded, got '+fb.status+' '+fb.stderr);
    ['seat-1','seat-2'].forEach(function(x){ node('packet.js',['--run',s,'--round',R2,'--seat',x,'--rerate']); });
    check(fs.readFileSync(path.join(s,'rounds',R2,'seat-1.packet.md'),'utf8').indexOf('### Beacon (Company B), seat-2\n\n=== ANSWER BEGIN ')>=0,'late fall, the ground: the packet heads the answer with Beacon, which wrote it');
    matrix('late fall',s,R2,'seat-1',[
      ['Beacon',['answer']],['seat-2',['answer']],['Beacon (seat-2)',['answer']],
      ['Cedar',[]],['Cedar (seat-2)',[],MIS],['seat-2 (Cedar)',[],MIS]
    ],{answer:BUDGET});
  })();
  // Three seats, two of them on one name: seat-3 reads; seat-1 is Atlas and seat-2's second pass is by Atlas.
  // "Atlas" alone names two seats and credits neither; beside seat-2's id it is seat-2's second pass.
  (function(){
    var mk=function(m,c,wrote){ return {id:m[0],model:m[1],company:c,wrote:wrote}; };
    var s1={id:'seat-1',model:'Atlas',company:'Company A'}, s2={id:'seat-2',model:'Beacon',company:'Company B'}, s3={id:'seat-3',model:'Dune',company:'Company C'};
    var carried3=[{seat:s1,text:'RATING: 8/10\nThe ask lands in the first line.\n',answer_text:'RATING: 8/10\nThe ask lands in the first line.\n',crew_pass:null},
      {seat:s2,crew_seat:{id:'seat-2',model:'Atlas',company:'Company B'},text:'x',answer_text:'RATING: 4/10\n'+BUDGET+'.\n',crew_pass:DRIFT+'.\n'}];
    function f(who,quote){ return lib.checkFlip('RATING: 6/10\n'+who+' wrote "'+quote+'" and that moved me.\n',s3,'RATING: 8/10\nMine.\n',carried3,[s1,s2,s3]); }
    [['Atlas',BUDGET,'flip-invalid'],['Atlas',DRIFT,'flip-invalid'],['Atlas','The ask lands in the first line','flip-invalid'],
     ['Atlas (seat-2)',DRIFT,'flip-valid'],['Atlas (seat-2)',BUDGET,'flip-invalid'],['Atlas (seat-1)','The ask lands in the first line','flip-valid'],
     ['Atlas (seat-1)',DRIFT,'flip-invalid'],['Beacon',BUDGET,'flip-valid'],['Beacon (seat-2)',DRIFT,'flip-invalid'],['seat-2',DRIFT,'flip-valid'],['seat-1','The ask lands in the first line','flip-valid']].forEach(function(c){
      var got=f(c[0],c[1]);
      check(got.status===c[2],'three seats, one name twice: "'+c[0]+'" over "'+c[1].slice(0,24)+'" must be '+c[2]+'; got '+got.status+' '+(got.reason||''));
    });
  })();
  // An outside seat served by a provider whose name holds a parenthesis (the outside audit of 0667c74, a
  // regression of the cure before it): the packet's heading is read back whole, the model's name cut at the
  // parenthesis that opens the company, so a quote credited to the model is valid as it was on 06e091e.
  (function(){
    var s=astraRun('astra-local-seat',['Atlas']);
    var sf=path.join(s,'seats.json'), sj=JSON.parse(fs.readFileSync(sf,'utf8'));
    sj.seats=sj.seats.slice(0,1);
    sj.seats.push({id:'seat-2',model:'llama3.2',company:'the maker of llama3.2 (local, not reported by the server)',served_by:'Ollama (local)',provider:'ollama',source:'test fixture: the local seat as the add-on registers it'});
    fs.writeFileSync(sf,JSON.stringify(sj,null,2)+'\n');
    ['seat-1','seat-2'].forEach(function(x){ node('packet.js',['--run',s,'--round','01-sparring','--seat',x]); });
    fs.writeFileSync(path.join(s,'rounds','01-sparring','seat-1.answer.md'),'RATING: 8/10\nThe ask lands.\n');
    fs.writeFileSync(path.join(s,'rounds','01-sparring','seat-2.answer.md'),'RATING: 4/10\n'+BUDGET+'.\n');
    ['seat-1','seat-2'].forEach(function(x){ node('packet.js',['--run',s,'--round',R2,'--seat',x,'--rerate']); });
    var lp=fs.readFileSync(path.join(s,'rounds',R2,'seat-1.packet.md'),'utf8');
    check(lp.indexOf('### llama3.2 (the maker of llama3.2 (local, not reported by the server), served by Ollama (local)), seat-2')>=0,'local seat, the ground: the heading the packet prints; got '+JSON.stringify((/### [^\n]*seat-2/.exec(lp)||['(none)'])[0]));
    var named=lib.flipInputs(s,sj.seats[0],R2,sj.seats).prevAnswers[0];
    check(named&&named.seat.model==='llama3.2'&&named.seat.company==='the maker of llama3.2 (local, not reported by the server)','local seat: the heading is read back as the model and its company; got '+JSON.stringify(named&&named.seat));
    matrix('local seat',s,R2,'seat-1',[['llama3.2',['answer']],['seat-2',['answer']],['llama3.2 (seat-2)',['answer']],['Ollama',[]]],{answer:BUDGET});
  })();
  // The label reader holds every name the label writer can print: the model, the company and the provider come
  // back as they went in, whatever parentheses and commas each holds.
  (function(){
    var models=['Atlas','vendor/model-a','Model 4.6 (1M context)','llama3.2:latest','a (b) c'];
    var companies=['Company B','Two Inc.','the maker of llama3.2 (local, not reported by the server)','A, B and C','Maker (unit, team)'];
    var served=[null,'Groq','Ollama (local)','Host (east, zone 2)'];
    var bad=[];
    models.forEach(function(m){ companies.forEach(function(c){ served.forEach(function(sv){
      var seat={id:'seat-2',model:m,company:c}; if(sv)seat.served_by=sv;
      var back=typeof lib.nameAndCompany==='function'?lib.nameAndCompany(lib.seatLabel(seat).replace(/, seat-2$/,'')):null;
      if(!back||back.model!==m||back.company!==c||(back.served_by||null)!==sv)bad.push(lib.seatLabel(seat)+' -> '+JSON.stringify(back));
      var line=lib.crewPassByLine(seat), ev=lib.packetCarried(['=== DRAFT BEGIN abc ===','d','=== DRAFT END abc ===',"## The other seats' answers (round 01-battle)",'','### X (Y), seat-2','',line,'','=== ANSWER BEGIN abc ===','t','=== ANSWER END abc ==='].join('\n')).carried[0];
      if(!ev||!ev.crewBy||ev.crewBy.model!==m||ev.crewBy.company!==c)bad.push('by line: '+line.slice(0,90)+' -> '+JSON.stringify(ev&&ev.crewBy));
    }); }); });
    check(!bad.length,'the label reader: '+bad.length+' of '+(models.length*companies.length*served.length*2)+' names did not come back as written; first: '+bad[0]);
    check(typeof lib.nameAndCompany==='function'&&lib.nameAndCompany('no parenthesis here')===null&&lib.nameAndCompany('x (unclosed')===null&&lib.nameAndCompany(')')===null,'the label reader: a text of another shape is no name');
    var t0=Date.now(); if(typeof lib.nameAndCompany==='function'){ lib.nameAndCompany('a '+'('.repeat(100000)+')'.repeat(100000)); lib.nameAndCompany('a ('+', served by '.repeat(20000)+')'); lib.packetCarried('=== DRAFT BEGIN abc ===\n'+"## The other seats' answers (round 01-battle)\n### X (Y), seat-2\nThe second pass under this answer was written by "+'x: the seat changed'.repeat(20000)+'\n'); }
    check(Date.now()-t0<2000,'the label reader: 200,000 parentheses and a long by-line are read in under two seconds, took '+(Date.now()-t0)+' ms');
  })();
  // The second recheck of the outside audit (on 27df800): three ways a wrong credit still read valid.
  // A. A second name in the sentence. The cure before this one read the names of both writers as either passage,
  //    so a comparison ("vs.", whose point no longer ends the sentence), a negation or a list made the wrong
  //    credit valid. The credit is the name tied to the quote, or it is unresolved. Each row both ways.
  matrix('a comparison',r,R2,'seat-1',[
    ['In the Beacon vs. Cedar debate, Cedar',['crew'],MIS],['In the Beacon vs. Cedar debate, Beacon',['answer'],MIS],
    ['In the Beacon vs. Cedar debate, Cedar (seat-2)',['crew'],MIS],['In the Beacon vs. Cedar debate, seat-2',['answer','crew']],
    ['Unlike Beacon, Cedar (seat-2)',['crew'],MIS],['Unlike Cedar, Beacon',['answer'],MIS],['Beacon said one thing; Cedar',['crew'],MIS],
    ['Cedar (seat-2), not Beacon,',[],UNRES],['Cedar, not Beacon,',[],UNRES],['Not Beacon but Cedar',[],UNRES],['Beacon or Cedar',[],UNRES],
    ['Beacon/Cedar (seat-2)',[],UNRES],['Beacon, Cedar (seat-2)',['crew'],MIS],['Cedar rather than Beacon',[],UNRES]
  ],{answer:BUDGET,crew:DRIFT});
  (function(){
    // The wrong credit of the comparison in the record and the state: INVALID, the rating shown, never "valid".
    fs.writeFileSync(path.join(d2,'seat-1.answer.md'),sect('RATING: 6/10\nIn the Beacon vs. Cedar debate, Cedar wrote "'+BUDGET+'" and that moved me.\n'));
    node('check-answer.js',[path.join(d2,'seat-1.answer.md'),'--run',r]);
    var bad=flipOf(r,R2,'seat-1'), cell=stateCell(r,R2,'seat-1');
    node('render-record.js',['--run',r]);
    var row=(/\| Atlas \(Company A\), seat-1 \|[^\n]*/.exec(fs.readFileSync(path.join(r,'record.md'),'utf8'))||[''])[0];
    check(bad.exit===1&&cell&&cell.kind==='flip-invalid'&&/flip from 8, INVALID/.test(row)&&!/flip from 8, valid/.test(row)&&/6\/10/.test(row),'a comparison: the record and the state mark the change INVALID and show the 6; got '+bad.line+' | '+(cell&&cell.kind)+' | '+row);
  })();
  (function(){
    var A1='The draft lacks a time', A2='Keep the specific day';
    function table(tag,self,carried,roster,rows){
      rows.forEach(function(row){
        [A1,A2].forEach(function(words,k){
          var want=row[1].split('/')[k]; if(!want)return;
          var got=lib.checkFlip('RATING: 6/10\n'+row[0].split('%').join('"'+words+'."')+'\n',self,'RATING: 8/10\nMine.\n',carried,roster);
          check(got.status===(want==='valid'?'flip-valid':'flip-invalid'),tag+': '+JSON.stringify(row[0])+' over the '+(k?'second':'first')+' writer\'s line must be '+want+'; got '+got.status+' '+(got.reason||''));
          if(want==='invalid'&&row[2])check(row[2].test(got.reason||''),tag+': the reason for '+JSON.stringify(row[0])+' names the fault; got '+JSON.stringify(got.reason));
        });
      });
    }
    // The audit's own ground: seat-2's first pass by Claude Sonnet 4.6, its second by Claude Opus 5.5, the reader's model.
    var o1={id:'seat-1',model:'Claude Opus 5.5',company:'Anthropic'}, o2={id:'seat-2',model:'Claude Sonnet 4.6',company:'Anthropic'};
    var fall=[{seat:o2,crew_seat:{id:'seat-2',model:'Claude Opus 5.5',company:'Anthropic'},text:'x',answer_text:'RATING: 6/10\n'+A1+'.\n',crew_pass:A2+'.\n'}];
    table('the audit\'s comparison',o1,fall,[o1,o2],[
      ['In the Claude Sonnet 4.6 vs. Claude Opus 5.5 debate, Claude Opus 5.5 wrote %','invalid/valid',MIS],
      ['In the Claude Sonnet 4.6 vs. Claude Opus 5.5 debate, Claude Sonnet 4.6 wrote %','valid/invalid',MIS],
      ['In the Claude Sonnet 4.6 vs. Claude Opus 5.5 debate, Claude Opus 5.5 (seat-2) wrote %','invalid/valid',MIS],
      ['Claude Opus 5.5 (seat-2), not Claude Sonnet 4.6, wrote %','invalid/invalid',UNRES],
      ['Unlike Claude Sonnet 4.6, Claude Opus 5.5 (seat-2) wrote %','invalid/valid',MIS],
      ['I read Claude Sonnet 4.6. Claude Opus 5.5 (seat-2) wrote %','invalid/valid',MIS],
      ['Claude Opus 5.5 wrote % while Claude Sonnet 4.6 nodded.','invalid/valid',MIS],
      // "No." before a number ends no sentence: the name before it is read with the id after it.
      ['Claude Opus 5.5, seat No. 2 (seat-2), wrote %','invalid/valid',MIS],['Claude Sonnet 4.6, seat No. 2 (seat-2), wrote %','valid/invalid',MIS],
      ["Seat-2 agrees. % is Claude Opus 5.5's.",'invalid/valid',MIS],["Seat-2 agrees. % is Claude Sonnet 4.6's.",'valid/invalid',MIS],['seat-2, Claude 5.5, wrote %','invalid/valid',MIS],
      ['seat-2 wrote %','valid/valid'],['Claude (seat-2) wrote %','valid/valid']]);
    // B. A name of another seat's model, or of the reader's own, beside the right id: the name was read past and
    //    the id stood. Every name of the roster is read, by its words: the short name the seat key prints
    //    ("seat-2 qwen · seat-3 gpt-oss"), a run of a name's words, a name in another case.
    var g1={id:'seat-1',model:'Claude Opus 5.5',company:'Anthropic'}, g2={id:'seat-2',model:'qwen/qwen3.8-27b',company:'Alibaba',served_by:'Groq'}, g3={id:'seat-3',model:'openai/gpt-oss-120b',company:'OpenAI',served_by:'Groq'};
    var G='All brief rules are satisfied', OTHER=/beside a name of seat-2's model: the credit is unresolved/, OWN=/beside a name of the writer's own model: the credit is unresolved/, NONE=/beside a name that is none of its models: the credit is unresolved/;
    var groq=[{seat:g2,text:'RATING: 9/10\nThe opening is short and plain.\n'},{seat:g3,text:'RATING: 9/10\n'+G+', making this a ready-to-send email.\n'}];
    [['qwen (seat-3) wrote %','invalid',OTHER],['seat-3 qwen wrote %','invalid',OTHER],['Qwen, seat-3, wrote %','invalid',OTHER],['Qwen 3.8 (seat-3) wrote %','invalid',OTHER],['QWEN3.8-27B as seat-3 wrote %','invalid',OTHER],
     ['seat-3, not qwen, wrote %','invalid',OTHER],['Claude (seat-3) wrote %','invalid',OWN],['Opus 5.5 (seat-3) wrote %','invalid',OWN],['Alibaba (seat-3) wrote %','invalid',NONE],
     ['gpt-oss (seat-3) wrote %','valid'],['seat-3 gpt-oss wrote %','valid'],['GPT-OSS (seat-3) wrote %','valid'],['openai/gpt-oss-120b (seat-3) wrote %','valid'],['gpt-oss-120b, seat-3, wrote %','valid'],
     ['openai/gpt-oss-120b (OpenAI, served by Groq), seat-3 wrote %','valid'],['OpenAI (seat-3) wrote %','valid'],['seat-3 (served by Groq) wrote %','valid'],['seat-3 wrote %','valid'],['openai/gpt-oss-120b wrote %','valid']].forEach(function(row){
      var got=lib.checkFlip('RATING: 6/10\n'+row[0].split('%').join('"'+G+'"')+'\n',g1,'RATING: 8/10\nMine.\n',groq,[g1,g2,g3]);
      check(got.status===(row[1]==='valid'?'flip-valid':'flip-invalid')&&(!row[2]||row[2].test(got.reason||'')),'another seat\'s name beside the id: '+JSON.stringify(row[0])+' must be '+row[1]+'; got '+got.status+' '+(got.reason||''));
    });
    // Two fresh readers and no model change: the reader's own short name over the other reader's line, and a
    // name the round never held, glued to the id four ways. A name-like word is one with a capital or a digit.
    var plain=[{seat:o2,text:'RATING: 6/10\n'+A1+'.\n'}];
    table('two fresh readers',o1,plain,[o1,o2],[
      ['Opus 5.5 (seat-2) wrote %','invalid',OWN],['Opus (seat-2) wrote %','invalid',OWN],['Claude Opus (seat-2) wrote %','invalid',OWN],['seat-2 Opus wrote %','invalid',OWN],
      ['GPT (seat-2) wrote %','invalid',NONE],['seat-2 (GPT) wrote %','invalid',NONE],['seat-2 GPT wrote %','invalid',NONE],['GPT, seat-2, wrote %','invalid',NONE],['The GPT model (seat-2) wrote %','invalid',NONE],
      ['Sonnet 4.7 (seat-2) wrote %','invalid',NONE],['Claude Sonnet 4.6.1 (seat-2) wrote %','invalid',NONE],['Sonnet 9 (seat-2) wrote %','invalid',NONE],
      ['Claude Sonnet 4.6 (seat-2) wrote %','valid'],['Sonnet 4.6 (seat-2) wrote %','valid'],['Sonnet (seat-2) wrote %','valid'],['Claude (seat-2) wrote %','valid'],['seat-2 wrote %','valid'],
      ['Claude Sonnet 4.6 (Anthropic), seat-2 wrote %','valid'],['seat-2 (Claude Sonnet 4.6) wrote %','valid'],['seat-2 (Anthropic) wrote %','valid'],['The second reader (seat-2) wrote %','valid'],
      ['I agree with seat-2: %','valid'],['As seat-2 put it in round 1, %','valid'],['seat-2 I think wrote %','valid'],['Claude Sonnet 4.6 wrote %','valid']]);
    // C. Two writers of one family, apart by a version: the number is a word of the name and tells them apart,
    //    with or without the vendor's word before it.
    var v2={id:'seat-2',model:'claude-sonnet-4-6',company:'Anthropic'};
    var vers=[{seat:v2,crew_seat:{id:'seat-2',model:'claude-sonnet-4-5',company:'Anthropic'},text:'x',answer_text:'RATING: 6/10\n'+A1+'.\n',crew_pass:A2+'.\n'}];
    table('a version apart',o1,vers,[o1,v2],[
      ['Sonnet 4.5 (seat-2) wrote %','invalid/valid',MIS],['Sonnet 4.6 (seat-2) wrote %','valid/invalid',MIS],['Sonnet-4-5 (seat-2) wrote %','invalid/valid',MIS],['Sonnet4.5 (seat-2) wrote %','invalid/valid',MIS],
      ['sonnet 4.6 (seat-2) wrote %','valid/invalid',MIS],['seat-2 (4.5) wrote %','invalid/valid',MIS],['Claude Sonnet 4.5 (seat-2) wrote %','invalid/valid',MIS],['Claude Sonnet 4.5 (Anthropic) (seat-2) wrote %','invalid/valid',MIS],
      ['Sonnet 4.7 (seat-2) wrote %','invalid/invalid',NONE],['Sonnet (seat-2) wrote %','valid/valid'],['Sonnet 4 (seat-2) wrote %','invalid/invalid',NONE],['Claude 3 (seat-2) wrote %','invalid/invalid',NONE],['Claude Sonnet 4.6b (seat-2) wrote %','invalid/invalid',NONE],['seat-2 wrote %','valid/valid']]);
    // What KNOWN LIMITS 14 held of wrong credits read valid: another seat's name with a word joined to it, and a
    // longer name read as the shorter one inside it.
    var k1={id:'seat-1',model:'Atlas',company:'Company A'}, k2={id:'seat-2',model:'Claude Sonnet',company:'Anthropic'}, k3={id:'seat-3',model:'Haiku',company:'Anthropic'};
    var lim=[{seat:k2,crew_seat:{id:'seat-2',model:'Claude Opus',company:'Anthropic'},text:'x',answer_text:'RATING: 6/10\n'+A1+'.\n',crew_pass:A2+'.\n'},{seat:k3,text:'RATING: 5/10\nThe close is soft and long.\n'}];
    table('the limits',k1,lim,[k1,k2,k3],[['Haiku-written advice (seat-2): %','invalid/invalid',/beside a name of seat-3's model/],['GPT (seat-2) wrote %','invalid/invalid',NONE],['As atlas I say seat-2 wrote %','invalid/invalid'],
      ['Claude Opus (seat-2) wrote %','invalid/valid',MIS],['Claude (seat-2) wrote %','valid/valid']]);
    var m2={id:'seat-2',model:'Mistral Large',company:'Mistral'};
    table('one name inside the other',k1,[{seat:m2,crew_seat:{id:'seat-2',model:'Mistral Large 2',company:'Mistral'},text:'x',answer_text:'RATING: 6/10\n'+A1+'.\n',crew_pass:A2+'.\n'}],[k1,m2],
      [['Mistral Large 2-written advice: %','invalid/',MIS],['Mistral Large wrote %','valid/invalid',MIS],['Mistral Large 2 wrote %','invalid/valid',MIS]]);
    // What two readers outside the build found in the first forms of this cure, each run before the push (3 million
    // generated cells): the name was looked for in a few shapes beside the id, and every other shape read valid.
    // Now every chunk before the quote is judged, the id is walked out from both ways, a credit that trails the
    // quote is read, and a name denied in its clause is no credit.
    table('an unknown name, any shape',o1,plain,[o1,o2],[
      ['GPT / seat 2: %','invalid',NONE],['seat-2 / GPT: %','invalid',NONE],['seat 2, i.e. GPT, wrote %','invalid',NONE],['seat-2 aka GPT wrote %','invalid',NONE],['GPT, seat-2: %','invalid',NONE],
      ['GPT - seat-2 - wrote %','invalid',NONE],["GPT's read (seat 2) says %",'invalid',NONE],['**GPT** (Seat-2) wrote %','invalid',NONE],['`GPT` (seat-2) wrote %','invalid',NONE],["**GPT**'s read (seat2) says %",'invalid',NONE],
      ['GPT 5 (seat-2) wrote %','invalid',NONE],['Gemini 3 (seat-2) wrote %','invalid',NONE],['gemini 3 pro (seat-2) wrote %','invalid',NONE],['seat-2 (gemini 3 pro) wrote %','invalid',NONE],['Claude Haiku 4.5 (seat-2) wrote %','invalid',NONE],
      ['GPT {seat-2} wrote %','invalid',NONE],['GPT \u2192 seat-2: %','invalid',NONE],['seat-2, known as GPT, wrote %','invalid',NONE],['seat-2, now running GPT, wrote %','invalid',NONE],['In the Claude Sonnet 4.6 vs. GPT debate, GPT wrote %','invalid',NONE],
      ['seat-2 wrote % (per GPT-5)','invalid',NONE],['% \u2014 GPT (seat-2)','invalid'],['Unlike Claude Sonnet 4.6, % \u2014 GPT (seat-2)','invalid',NONE],
      // The reader's own model, written with no space, in a shape of its own.
      ['ClaudeOpus5.5 {seat-2} wrote %','invalid',OWN],['seat-2, known as ClaudeOpus5.5, wrote %','invalid',OWN],['seat 2, i.e. claudeopus55, wrote %','invalid',OWN],['seat-2 (Claude Opus v5.5) wrote %','invalid',OWN],
      // The true writer, named where it credits nothing: denied, or apart from the quote, or outranked by a trailing credit.
      ['Claude Sonnet 4.6 did not write %','invalid',UNRES],['%; Claude Sonnet 4.6 did not.','invalid',UNRES],['Not Claude Sonnet 4.6: %','invalid',UNRES],['%, while Claude Sonnet 4.6 wrote nothing like it.','invalid',UNRES],
      ['Unlike Claude Sonnet 4.6, % \u2014 Claude Opus 5.5 (seat-2)','invalid',UNRES],['Whereas Claude Sonnet 4.6 stayed silent, % says Claude Opus 5.5.','invalid',UNRES],
      // A third reader's find: the credit in the sentence after the quote, standing with it by a word of saying.
      ["Seat-2 agrees. % is GPT-5's.",'invalid',NONE],['Seat-2 was thorough, yet % is the line Claude Opus 5.5 wrote.','invalid',OWN],['Seat-2 was thorough; % was written by GPT-5.','invalid',NONE],
      ['Claude Sonnet 4.6 quoted %. GPT-5 wrote it.','invalid',NONE],['Did seat-2 write %? No, GPT-5 did.','invalid',UNRES],['Seat-2 said %. Kimi K2 said it first.','invalid',NONE],['Seat-2 said %. Actually GPT-5 said it.','invalid',NONE],
      ['Grok 4 wrote in seat-2: %','invalid',NONE],['seat-2 wrote % That moved me.','valid'],['seat-2 wrote % Agreed.','valid'],['seat-2 wrote % I had missed it.','valid'],['seat-2 wrote % Friday matters to this reader.','valid'],['Sharp point from seat-2: %','valid'],['Rereading seat-2, I see it: %','valid'],['Gemini model (seat-2) wrote %','invalid',NONE],
      // The true credits beside them stay.
      ['ClaudeSonnet4.6 (seat-2) wrote %','valid'],['seat-2, known as Claude Sonnet 4.6, wrote %','valid'],['Claude Sonnet v4.6 (seat-2) wrote %','valid'],['**Claude Sonnet 4.6** (seat-2) wrote %','valid'],['Reading seat-2 again: %','valid'],
      ['Claude Sonnet 4.6 is right about Friday: %','valid'],['In the SN round, seat-2 wrote %','valid'],['seat-2 wrote % and I had not weighed it.','valid'],
      ['The line that moved me, from Claude Sonnet 4.6 (seat-2): %','valid'],['As Claude Sonnet 4.6 put it, %','valid'],['Per seat-2, %','valid'],['On reflection, seat-2 wrote %','valid'],['seat-2 wrote % and that changes my read of the CTA.','valid']]);
    table('a version apart, any shape',o1,vers,[o1,v2],[
      ['seat-2 (claude-sonnet-v4-5) wrote %','invalid/valid',MIS],['seat-2 (Sonnet v4.5) wrote %','invalid/valid',MIS],['claudesonnet45 {seat-2} wrote %','invalid/valid',MIS],['ClaudeSonnet46 \u2192 seat-2: %','valid/invalid',MIS],
      ['The claude-sonnet-4-5 model (seat-2) wrote %; claude-sonnet-4-6 did not.','invalid/valid',MIS],['Unlike claude-sonnet-4-6, the claude-sonnet-4-5 model (seat-2) wrote %','invalid/valid',MIS],
      ['claude-sonnet-4-6, % \u2014 claude-sonnet-4-5 (seat-2)','invalid/invalid',UNRES],['claude-sonnet-4-6 / % (c/o claude-sonnet-4-5, seat-2)','invalid/invalid',UNRES]]);
    // A credit after a quote that ends no sentence stands with it.
    ['"'+A1+'" is what seat-2 wrote.','"'+A1+'" says Claude Sonnet 4.6 (seat-2).'].forEach(function(tx){ var got=lib.checkFlip('RATING: 6/10\n'+tx+'\n',o1,'RATING: 8/10\nMine.\n',plain,[o1,o2]); check(got.status==='flip-valid','a credit after the quote: '+JSON.stringify(tx)+' must be valid; got '+got.status+' '+(got.reason||'')); });
    // The reading takes away and never gives: over the rows above and their kin, no sentence reads valid here that
    // holds a name the credited seat's passage was not written under. A line of 200,000 characters of names of
    // three seats, ids and commas is read at once.
    var t0=Date.now(), long=['qwen, seat-3, ','Opus 5.5 (seat-3), gpt-oss (seat-3) ','Gemini (seat-3) and seat-3 ','seat-3, seat-3, '].map(function(u){
      return lib.checkFlip('RATING: 6/10\n'+u.repeat(Math.ceil(200000/u.length))+' wrote "'+G+'" and that moved me.\n',g1,'RATING: 8/10\nMine.\n',groq,[g1,g2,g3]).status; });
    check(Date.now()-t0<3000&&long.join(',')==='flip-invalid,flip-invalid,flip-invalid,flip-valid','the names of a roster on one long line: read in under three seconds, each by the rule; took '+(Date.now()-t0)+' ms, got '+long.join(','));
  })();
  node('render-record.js',['--run',r]);
  var rec=fs.readFileSync(path.join(r,'record.md'),'utf8');
  check(/#### Beacon \(Company B\), seat-2\n\nRATING: 4\/10\n[^\n]*\n\n\*To the crew \(second pass\), written by Cedar \(Company B\):\*\n/.test(rec),'two models: the record names Beacon over the answer and Cedar over the second pass; got '+JSON.stringify((/#### Beacon[^]*?second pass[^\n]*/.exec(rec)||['(none)'])[0]));
  // A seat one model wrote for keeps its packet and its record as they were: no line under the heading.
  var q=astraRun('astra-one-model',['Atlas','Beacon']);
  ['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',q,'--round',R1,'--seat',s,'--sn','sn-two.md','--rerate']); });
  fs.writeFileSync(path.join(q,'rounds',R1,'seat-1.answer.md'),'RATING: 8/10\nThe ask lands.\n');
  fs.writeFileSync(path.join(q,'rounds',R1,'seat-2.answer.md'),'RATING: 4/10\n'+BUDGET+'.\n');
  ['seat-1','seat-2'].forEach(function(s){ node('check-answer.js',[path.join(q,'rounds',R1,s+'.answer.md'),'--run',q]); node('packet.js',['--run',q,'--round',R1,'--seat',s,'--crew']); });
  fs.writeFileSync(path.join(q,'rounds',R1,'seat-2.crew.answer.md'),DRIFT+'.\n');
  node('check-answer.js',[path.join(q,'rounds',R1,'seat-2.crew.answer.md'),'--run',q]);
  node('packet.js',['--run',q,'--round',R2,'--seat','seat-1','--rerate']);
  var pq=fs.readFileSync(path.join(q,'rounds',R2,'seat-1.packet.md'),'utf8');
  check(pq.indexOf('### Beacon (Company B), seat-2\n\n=== ANSWER BEGIN ')>=0&&!/The second pass under this answer was written by/.test(pq),'one model: no line stands under the heading when one model wrote both passes');
  fs.writeFileSync(path.join(q,'rounds',R2,'seat-1.answer.md'),sect('RATING: 6/10\nBeacon wrote "'+DRIFT+'" and that moved me.\n'));
  var g=flipOf(q,R2,'seat-1');
  check(g.sum&&g.sum.status==='flip-valid','one model: Beacon names both of its passages, as before; got '+g.line);
  // A line inside a carried answer that copies the packet's own line is text, never the packet's word.
  check(lib.packetCarried(['=== DRAFT BEGIN abc ===','d','=== DRAFT END abc ===',"## The other seats' answers (round 01-battle)",'','### Beacon (Company B), seat-2','','=== ANSWER BEGIN abc ===',byLine,'=== ANSWER END abc ==='].join('\n')).carried[0].crewBy==null,'two models: the line inside the answer fence names no second model');
})();

// The third recheck of the outside audit (on 963088c): a crash, a hidden name and a false reason.
// E. The word "constructor" in a reply stopped the check, and with it the state, the record and the board: the
//    table of a name's words was a plain object, and the word found an inherited function in it. The tables have no
//    inherited key, and a fault in the reading of a credit stops no render (lib.flipOf). The whole round, with the
//    real scripts: the record and the board hold round two.
// F. A model's name in quote marks was masked with the evidence, so `seat-2 ("Cedar") wrote` read by the id alone.
//    A quoted label is a name and is read; the evidence alone is masked.
// G. A word of denial in the writer's own reason after the quote ("Without an hour ...") read as a second model.
//    It takes a credit away only when a name follows it and is claimed; the reason names what was found.
(function(){
  var tr=astraRun('astra-technical',['Atlas','Beacon']);
  var TIMEOUT='The default timeout is missing';
  ['seat-1','seat-2'].forEach(function(x){ node('packet.js',['--run',tr,'--round','01-sparring','--seat',x]); });
  fs.writeFileSync(path.join(tr,'rounds','01-sparring','seat-1.answer.md'),'RATING: 8/10\nThe ask lands.\n');
  fs.writeFileSync(path.join(tr,'rounds','01-sparring','seat-2.answer.md'),'RATING: 4/10\n'+TIMEOUT+'.\n');
  ['seat-1','seat-2'].forEach(function(x){ node('check-answer.js',[path.join(tr,'rounds','01-sparring',x+'.answer.md'),'--run',tr]); });
  ['seat-1','seat-2'].forEach(function(x){ node('packet.js',['--run',tr,'--round','02-battle','--seat',x,'--rerate']); });
  function finish(reason,env){
    fs.writeFileSync(path.join(tr,'rounds','02-battle','seat-1.answer.md'),sect('RATING: 6/10\nBeacon (seat-2) wrote "'+TIMEOUT+'." '+reason+'\n'));
    fs.writeFileSync(path.join(tr,'rounds','02-battle','seat-2.answer.md'),sect('RATING: 4/10\nStand. The gap is still there.\n'));
    var opt={cwd:proj,encoding:'utf8',env:Object.assign({},process.env,env||{})};
    var run1=function(sc,args){ return cp.spawnSync(process.execPath,[path.join(scripts,sc)].concat(args),opt); };
    ['seat-1','seat-2'].forEach(function(x){ run1('check-answer.js',[path.join(tr,'rounds','02-battle',x+'.answer.md'),'--run',tr]); });
    var cf=run1('check-flip.js',['--run',tr,'--round','02-battle','--seat','seat-1']);
    var st=run1('render-state.js',['--run',tr]), rr=run1('render-record.js',['--run',tr]), rb=run1('render-board.js',['--run',tr]);
    var rec=fs.readFileSync(path.join(tr,'record.md'),'utf8'), board=fs.readFileSync(path.join(tr,'board.html'),'utf8');
    return {flip:cf.stdout.split('\n')[0],exits:[cf.status,st.status,rr.status,rb.status].join(','),two:/02-battle/.test(rec)&&/02-battle/.test(board),row:(/\| Atlas \(Company A\), seat-1 \|[^\n]*/.exec(rec)||[''])[0],err:(cf.stderr+rr.stderr).split('\n').filter(function(l){ return /Error/.test(l); })[0]||''};
  }
  var m=finish('The method needs a documented default.'), c=finish('The constructor needs a documented default.');
  check(m.exits==='0,0,0,0'&&m.two&&/valid: quoted seat-2/.test(m.flip),'a technical draft, the control: "method" in the reason finishes the round; got '+JSON.stringify(m));
  check(c.exits==='0,0,0,0'&&c.two&&/valid: quoted seat-2/.test(c.flip),'a technical draft: "constructor" in the reason finishes the round, and the record and the board hold round two; got '+JSON.stringify(c));
  check(/flip from 8, valid \(quoted seat-2, written by Beacon from /.test(c.row),'what was verified: the record names the seat and the model that wrote the line, from the packet; got '+c.row);
  // The net: a fault planted in the reading of a credit (a preload that throws inside credit.js for one word)
  // stops no script. The rating is shown and the change is marked INVALID with the fault named.
  var pre=path.join(proj,'plant-fault.js');
  fs.writeFileSync(pre,"var x=RegExp.prototype.exec;RegExp.prototype.exec=function(s){ if(typeof s==='string'&&s.indexOf('ZZFAULT')>=0&&/credit\\.js/.test(new Error().stack||''))throw new Error('planted fault'); return x.apply(this,arguments); };\n");
  var f=finish('The ZZFAULT word is here.',{NODE_OPTIONS:((process.env.NODE_OPTIONS||'')+' --require '+JSON.stringify(pre)).trim()});
  check(f.exits==='1,0,0,0'&&f.two&&/INVALID: the flip check failed on this answer and no credit was read: planted fault/.test(f.flip)&&/6\/10 · flip from 8, INVALID \(the flip check failed/.test(f.row),'the net: a fault in the reading of a credit stops no render, and the change is marked INVALID with the fault named; got '+JSON.stringify(f));
  var o1={id:'seat-1',model:'Claude Opus 5.5',company:'Anthropic'}, o2={id:'seat-2',model:'Claude Sonnet 4.6',company:'Anthropic'};
  var Q='"The draft lacks a time."', plain=[{seat:o2,text:'RATING: 6/10\nThe draft lacks a time.\nThe default timeout is missing.\n'}];
  var g2={id:'seat-2',model:'qwen/qwen3.8-27b',company:'Alibaba',served_by:'Groq'}, g3={id:'seat-3',model:'openai/gpt-oss-120b',company:'OpenAI',served_by:'Groq'};
  var groq=[{seat:g2,text:'RATING: 9/10\nThe opening is short and plain.\n'},{seat:g3,text:'RATING: 9/10\nAll brief rules are satisfied, making this a ready-to-send email.\n'}], G='"All brief rules are satisfied"';
  var v2={id:'seat-2',model:'claude-sonnet-4-6',company:'Anthropic'}, vers=[{seat:v2,crew_seat:{id:'seat-2',model:'claude-sonnet-4-5',company:'Anthropic'},text:'x',answer_text:'RATING: 6/10\nThe draft lacks a time.\n',crew_pass:'Keep the specific day.\n'}];
  function row(tag,want,text,carried,roster){
      var got; try{ got=lib.checkFlip('RATING: 4/10\n'+text+'\n',o1,'RATING: 8/10\nMine.\n',carried,roster); }catch(e){ got={status:'THROWN '+e.message}; }
      var st=got.status==='flip-valid'?'valid':got.status==='flip-invalid'?'invalid':got.status;
      check(st===want,'the third recheck, '+tag+': '+JSON.stringify(text)+' must be '+want+'; got '+st+' '+(got.reason||''));
      return got;
    }
  var P=[o1,o2], T=[o1,g2,g3], V=[o1,v2];
  row('E','valid','Claude Sonnet 4.6 (seat-2) wrote "The default timeout is missing." The constructor needs a documented default.',plain,P);
  ['constructor','__proto__','toString','valueOf','hasOwnProperty','prototype','isPrototypeOf','propertyIsEnumerable','toLocaleString','__defineGetter__','length','watch'].forEach(function(w){
    row('E word','valid','Claude Sonnet 4.6 (seat-2) wrote '+Q+' The '+w+' needs a documented default.',plain,P);
    row('E lead','valid','On the '+w+', Claude Sonnet 4.6 (seat-2) wrote '+Q,plain,P);
    row('E beside','valid','Claude Sonnet 4.6 (seat-2), on the '+w+', wrote '+Q,plain,P);
  });
  row('F plain','invalid','seat-2 (Claude Opus 5.5) wrote '+Q+' The buyer needs an hour to book the meeting.',plain,P);
  row('F quoted','invalid','seat-2 ("Claude Opus 5.5") wrote '+Q+' The buyer needs an hour to book the meeting.',plain,P);
  row('F curly','invalid','“Claude Opus 5.5” (seat-2) wrote '+Q+' The buyer needs an hour to book the meeting.',plain,P);
  row('F quoted_ok','valid','seat-2 ("Claude Sonnet 4.6") wrote '+Q+' The buyer needs an hour to book the meeting.',plain,P);
  row('F curly_ok','valid','“Claude Sonnet 4.6” (seat-2) wrote '+Q,plain,P);
  row('F label no id','valid','"Claude Sonnet 4.6" wrote '+Q,plain,P);
  row('F unknown quoted','invalid','"GPT" (seat-2) wrote '+Q,plain,P);
  row('F unknown quoted 3','invalid','seat-2 ("GPT 5 Turbo") wrote '+Q,plain,P);
  row('F own short quoted','invalid','"Opus 5.5" (seat-2) wrote '+Q,plain,P);
  row('F outside quoted','invalid','“qwen” (seat-3) wrote '+G+'. I missed the fact that every requirement was covered.',groq,T);
  row('F outside fullquoted','invalid','seat-3 ("qwen/qwen3.8-27b") wrote '+G+'. I missed the fact that every requirement was covered.',groq,T);
  row('F outside quotedok','valid','“gpt-oss” (seat-3) wrote '+G+'. I missed the fact that every requirement was covered.',groq,T);
  row('F cquoted','invalid','"Sonnet 4.5" (seat-2) wrote '+Q+' The buyer needs an hour to book the meeting.',vers,V);
  row('F cquoted_ok','valid','"Sonnet 4.6" (seat-2) wrote '+Q,vers,V);
  row('F scare word','valid','Claude Sonnet 4.6 (seat-2) is right about the "time": '+Q,plain,P);
  row('F scare caps','valid','Claude Sonnet 4.6 (seat-2) flagged the "RSVP" line: '+Q,plain,P);
  ['The buyer needs an hour to book the meeting.','Without an hour the buyer cannot book it.','No time means no booking.','With no hour, the buyer cannot book it.','Not giving an hour makes it impossible to book.','It is not clear when they should arrive.','Nobody can plan without it.','Never send it this way.','That is not a small gap.'].forEach(function(r){
    row('G reason','valid','Claude Sonnet 4.6 (seat-2) wrote '+Q+' '+r,plain,P); });
  row('G retract','invalid','Did seat-2 write '+Q+'? No, GPT-5 did.',plain,P);
  row('G retract own','invalid','seat-2 wrote '+Q+' No, Claude Opus 5.5 did.',plain,P);
  row('L Dana','valid','On Dana’s deadline, Claude Sonnet 4.6 (seat-2) wrote '+Q,plain,P);
  row('L Dana request','valid','On Dana’s request, Claude Sonnet 4.6 (seat-2) wrote '+Q+' The buyer needs an hour to book the meeting.',plain,P);
  row('L 7am','valid','On the 7am deadline, Claude Sonnet 4.6 (seat-2) wrote '+Q,plain,P);
  row('L Friday','valid','On Friday, Claude Sonnet 4.6 (seat-2) wrote '+Q,plain,P);
  row('L hedge id','valid','seat-2 did not hedge: '+Q,plain,P);
  row('L hedge name','valid','Claude Sonnet 4.6 (seat-2) did not hedge: '+Q+' The buyer needs an hour to book the meeting.',plain,P);
  row('L deny','invalid','Claude Sonnet 4.6 (seat-2) did not write '+Q,plain,P);
  row('L split own','invalid','Claude Opus 5.5\n(seat-2) wrote '+Q+' The buyer needs an hour to book the meeting.',plain,P);
  row('L split ok','valid','Claude Sonnet 4.6\n(seat-2) wrote '+Q,plain,P);
  row('L split outside','invalid','qwen\n(seat-3) wrote '+G+'. I missed the fact that every requirement was covered.',groq,T);
  row('L capital unknown','invalid','Gemini (seat-2) wrote '+Q,plain,P);
  row('L unknown clause apart','valid','Unlike GPT, Claude Sonnet 4.6 (seat-2) wrote '+Q,plain,P);
  row('L unknown subject','invalid','In the Claude Sonnet 4.6 and GPT debate, GPT wrote '+Q,plain,P);
  row('A wrong','invalid','In the claude-sonnet-4-6 vs. claude-sonnet-4-5 debate, claude-sonnet-4-5 wrote '+Q+' The buyer needs an hour to book the meeting.',vers,V);
  row('A right','valid','In the claude-sonnet-4-6 vs. claude-sonnet-4-5 debate, claude-sonnet-4-6 wrote '+Q+' The buyer needs an hour to book the meeting.',vers,V);
  row('A right Without','valid','In the claude-sonnet-4-6 vs. claude-sonnet-4-5 debate, claude-sonnet-4-6 wrote '+Q+' Without an hour the buyer cannot book it.',vers,V);
  row('C wrong','invalid','Sonnet 4.5 (seat-2) wrote '+Q+' Without an hour the buyer cannot book it.',vers,V);
  row('C right','valid','Sonnet 4.6 (seat-2) wrote '+Q+' Without an hour the buyer cannot book it.',vers,V);
  row('B wrong','invalid','qwen (seat-3) wrote '+G+'. I missed the fact that every requirement was covered.',groq,T);
  row('B right','valid','gpt-oss (seat-3) wrote '+G+'. I missed the fact that every requirement was covered.',groq,T);
  // What a fourth reader outside the build found in this cure before the push.
  // A label in quote marks wherever it stands; a name claimed after the quote in other words; a name on the line above.
  ['seat-2 as "GPT-5" wrote '+Q,'"GPT-5", as seat-2, wrote '+Q,'seat-2, i.e. "GPT-5", wrote '+Q,'seat-2 \u2014 "GPT-5" \u2014 wrote '+Q,'seat-2 (the "GPT-5" reader) wrote '+Q,'"GPT-5"\n(seat-2) wrote '+Q,
   'seat-2 wrote '+Q+' ("GPT-5")','seat-2 wrote '+Q+' It was "GPT-5".','seat-2 wrote '+Q+' per GPT-5','seat-2 wrote '+Q+' Wording by GPT-5.','seat-2 wrote '+Q+' attributed to GPT-5','seat-2 wrote '+Q+' Source: GPT-5.',
   'seat-2 wrote '+Q+' courtesy of GPT-5','seat-2 wrote '+Q+' attributed to Claude Opus 5.5','seat-2 wrote '+Q+' Thanks, Claude Opus 5.5.','seat-2 wrote '+Q+' GPT-5 deserves the credit.','GPT-5\nseat-2: '+Q,'Claude Opus 5.5\nseat-2: '+Q,
   '(GPT5, seat-2) wrote '+Q,'(ClaudeOpus55, seat-2) wrote '+Q,'Per Grok 4, seat-2 wrote '+Q,'Per DeepSeek V3.2, seat-2 wrote '+Q,'Not Claude Opus 5.5. (Gemini 3 Pro, seat-2) wrote '+Q].forEach(function(tx){ row('a fourth reader',"invalid",tx,plain,P); });
  // The writer's own reason, whatever it holds, leaves a right credit valid (the audit's rule for a reason).
  ['seat-2 wrote '+Q+' Not OAuth2.','seat-2 wrote '+Q+' Not HTTP.','seat-2 wrote '+Q+' No Dana, no deal.','seat-2 wrote '+Q+' No API, no booking.','Claude Sonnet 4.6 (seat-2) wrote '+Q+' Not getUser.','seat-2 wrote '+Q+' That said, OAuth2 is fine.',
   'seat-2 wrote '+Q+' Dana\u2019s deadline is Friday.','seat-2 wrote '+Q+' (Dana agrees.)','seat-2 wrote '+Q+' The API needs a default.','Given toString, seat-2 wrote '+Q,'Given Dana, seat-2 wrote '+Q,'Since toString is called, seat-2 wrote '+Q,
   'With toString in mind, seat-2 wrote '+Q,'Claude Sonnet 4.6\nseat-2: '+Q,'seat-2 (Claude Sonnet 4.6) is right about the "RSVP" line: '+Q].forEach(function(tx){ row('a reason of the writer\'s own',"valid",tx,plain,P); });
  // A seat with no id, or an id that is no text or an inherited word, throws nothing and never ends (an empty id
  // matched everywhere and filled the memory); a line of 200,000 characters of ids is read at once (the pass over
  // a clause ran once for each id in it: 39 seconds at 16,000 ids).
  var odd=[];
  [{model:'Claude Sonnet 4.6'},{id:'',model:'Claude Sonnet 4.6'},{id:null,model:'X'},{id:7,model:'X'},{id:'constructor',model:'constructor'},{id:'__proto__',model:'__proto__'}].forEach(function(seat){
    try{ lib.checkFlip('RATING: 4/10\nseat-2: '+Q+' constructor wrote '+Q+'\n',o1,'RATING: 8/10\nMine.\n',[{seat:seat,text:'RATING: 6/10\nThe draft lacks a time.\n'},{seat:o2,crew_seat:seat,text:'x',answer_text:'RATING: 6/10\nThe draft lacks a time.\n',crew_pass:'Keep it.\n'}],[o1,o2,seat]); }catch(e){ odd.push(JSON.stringify(seat.id)+': '+e.message); }
  });
  check(!odd.length,'a seat with an odd id: '+odd.length+' of 6 threw; first: '+odd[0]);
  var t1=Date.now(), longs=['seat-2 wrote ','Claude Sonnet 4.6 (seat-2) wrote ','seat-2 ("Claude Sonnet 4.6") wrote '].map(function(u){ return lib.checkFlip('RATING: 4/10\n'+u.repeat(Math.ceil(200000/u.length))+Q+'\n',o1,'RATING: 8/10\nMine.\n',plain,P).status; });
  check(Date.now()-t1<3000&&longs.join(',')==='flip-valid,flip-valid,flip-valid','a line of ids: three lines of 200,000 characters are read in under three seconds; took '+(Date.now()-t1)+' ms, got '+longs.join(','));
  // Every word a table could inherit, as a word of the reply and as a model's name: nothing is thrown.
  var words=Object.getOwnPropertyNames(Object.prototype).concat(Object.getOwnPropertyNames(Array.prototype),Object.getOwnPropertyNames(Function.prototype),['__proto__','prototype']);
  var thrown=[];
  words.forEach(function(w){
    var named={id:'seat-2',model:w,company:w};
    [[plain,P,'Claude Sonnet 4.6 (seat-2) wrote '+Q+' The '+w+' needs a default.'],[plain,P,'The '+w+' aside, '+w+' (seat-2) wrote '+Q],[[{seat:named,text:'RATING: 6/10\nThe draft lacks a time.\n'}],[o1,named],w+' (seat-2) wrote '+Q+' The '+w+' is '+w+'.']].forEach(function(x){
      try{ lib.checkFlip('RATING: 4/10\n'+x[2]+'\n',o1,'RATING: 8/10\nMine.\n',x[0],x[1]); }catch(e){ thrown.push(w+': '+e.message); }
    });
  });
  check(!thrown.length,'inherited words: '+thrown.length+' of '+(words.length*3)+' replies threw; first: '+thrown[0]);
})();

fs.rmSync(proj,{recursive:true,force:true});
failures.forEach(function(f){console.log('FAIL '+f);});
console.log((failures.length?'flip_check: '+failures.length+' failure(s), ':'flip_check: all passed, ')+passes+' checks');
process.exit(failures.length?1:0);
