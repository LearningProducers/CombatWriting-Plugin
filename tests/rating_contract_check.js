// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// rating_contract_check.js: a seat's answer passes the rating contract only when
// its first line is exactly RATING: X/10, uppercase, X from 1 to 10, never 7,
// nothing else on the line, with reasoning after it and the whole under the cap.
//
// Runs the REAL check-answer.js from plugins/combat-writing/scripts as a child
// process on fixture files (never a re-implementation of the rule), and the REAL
// lib.checkAnswer on the same texts, and pins that both agree.
//
// What it pins: 8/10 passes; every number 1 to 10 but 7 passes; 7 fails; 0 and 11
// fail; lowercase "Rating:" fails; a rating line with trailing text fails; a
// rating on the second line fails; an empty first line fails; a rating with no
// reasoning fails; an answer over the word cap fails and under a raised cap
// passes; a BOM before the rating line still passes; CRLF line endings pass; trailing
// spaces or a tab on the first line pass on every contract while trailing text fails;
// --run appends an answer.checked line to the run's log; with --run and no
// --word-cap the cap is the one the seat was sent: a packet built at 600 lets a
// 502-word answer pass, the same answer fails without the run, and --word-cap
// still overrides the packet's cap. The app's two final contracts are picked from the
// file name (<seat>.sn.answer.md: S/N RATIO: XX%, 0 to 100; <seat>.redflag.answer.md:
// NO RED FLAGS or RED FLAGS FOUND: X, X 1 or more), with no 7 rule and a 250 cap, and
// --contract overrides the name. The critique contract (ruled 2026-10-09: a battle round
// asks for no rating unless --rerate): an answer with no RATING line passes, one that
// opens with a RATING line fails, an empty one fails; with --run the contract comes from
// the packet the seat was sent, so the same RATING answer passes in a --rerate battle
// packet and fails in one built without it, and a plain critique does the reverse.
//
//   - The second overrun (2026-10-15): a check after a failed check of the same file cuts an answer
//     over the cap at the last sentence end before the cap with the first line kept, writes it
//     back, passes it and logs truncated; the first check's reason names the retry target (80%).
//   - A rating line under one or two label words (my, overall, final, new, updated, revised, current) fails an
//     unrated read on any line; a word outside the list, or more after the number, is no rating line; the
//     pattern reads a long line at once.
//   - The quoted words of a rated answer are put aside in one walk (lib.dropQuotedLine), the same result as the
//     pattern it replaced, and a long run of opening quote marks is read at once.
//   - The verdict phrases of an answer are read in one pass: a long answer of phrases with no point in it is
//     checked at once.
//
// Run from the repo root:   node tests/rating_contract_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var scripts=path.join(__dirname,'..','plugins','combat-writing','scripts');
var lib=require(path.join(scripts,'lib.js'));
var tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cw-rating-'));
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }

function run(text,extra){
  var f=path.join(tmp,'answer-'+(passes+failures.length)+'.answer.md');
  fs.writeFileSync(f,text);
  var r=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),f].concat(extra||[]),{encoding:'utf8'});
  var lines=r.stdout.trim().split('\n');
  var summary=null; try{summary=JSON.parse(lines[lines.length-1]);}catch(e){}
  return {code:r.status,first:lines[0]||'',summary:summary,stderr:r.stderr};
}
function expectPass(name,text,extra){
  var r=run(text,extra);
  check(r.code===0,name+': expected pass, got exit '+r.code+' ('+r.first+')');
  check(lib.checkAnswer(text,extra&&extra[1]?parseInt(extra[1],10):undefined).ok===true,name+': lib.checkAnswer disagrees with the script');
  return r;
}
function expectFail(name,text,reasonRe,extra){
  var r=run(text,extra);
  check(r.code===1,name+': expected exit 1, got '+r.code+' ('+r.first+')');
  check(reasonRe.test(r.first),name+': reason line "'+r.first+'" does not match '+reasonRe);
  check(lib.checkAnswer(text,extra&&extra[1]?parseInt(extra[1],10):undefined).ok===false,name+': lib.checkAnswer disagrees with the script');
  return r;
}

var good='RATING: 8/10\nThe ask lands in the first paragraph: "We should buy the company." The evidence is thin after that.\n';
var r=expectPass('8/10',good);
check(r.summary&&r.summary.rating===8&&r.summary.ok===true,'8/10: summary JSON missing rating 8');

[1,2,3,4,5,6,8,9,10].forEach(function(n){ expectPass(n+'/10','RATING: '+n+'/10\nReasoning with evidence.\n'); });
expectFail('7/10','RATING: 7/10\nReasoning.\n',/forbidden/);
expectFail('0/10','RATING: 0/10\nReasoning.\n',/outside 1 to 10/);
expectFail('11/10','RATING: 11/10\nReasoning.\n',/outside 1 to 10/);
expectFail('lowercase','Rating: 8/10\nReasoning.\n',/uppercase/);
expectFail('trailing text','RATING: 8/10 because it works\nReasoning.\n',/uppercase|not the rating line/);
expectFail('second line','Here is my read.\nRATING: 8/10\nReasoning.\n',/not the rating line/);
expectFail('empty first line','\nRATING: 8/10\nReasoning.\n',/empty/);
expectFail('no reasoning','RATING: 8/10\n',/no reasoning/);
expectFail('no reasoning, blank lines','RATING: 8/10\n\n   \n',/no reasoning/);

// The number and the verdict must agree (2026-10-14): an 8 to 10 that says not send-ready, or a
// 1 to 6 that says it ships as is, fails with the reason; the measured answers of the first real
// run (a 9 over "The draft is not send-ready", an 8 over "Not send-ready.") fail; the agreeing
// forms pass; a "ready" phrase under a negation reads as not ready, and one in a conditional
// clause ("to make this ready to send") is no verdict; a 6 is sent back for "ships as is" (8 to 10 a working
// document, 1 to 6 a problem document, 7 forbidden).
expectFail('9 over not send-ready','RATING: 9/10\n\nThe draft is not send-ready. It violates the structural rule.\n\nTo make this send-ready, merge the sentences.\n',/rating 9\/10 calls the draft a working document \(8 to 10\), but the answer's words say it is not ready to send; make the number and the verdict agree$/);
expectFail('8 over Not send-ready','RATING: 8/10\n\nNot send-ready. One change: put his name in the greeting.\n',/rating 8\/10 calls the draft a working document \(8 to 10\), but the answer's words say it is not ready to send; make the number and the verdict agree$/);
expectFail('10 over do not send','RATING: 10/10\nDo not send this yet.\n',/rating 10\/10 calls the draft a working document \(8 to 10\), but the answer's words say it is not ready to send; make the number and the verdict agree$/);
expectFail('9 over back to the drawing board','RATING: 9/10\nBack to the drawing board: the ask is missing.\n',/rating 9\/10 calls the draft a working document \(8 to 10\), but the answer's words say it is not ready to send; make the number and the verdict agree$/);
expectFail('9 over is not ready to send','RATING: 9/10\nThis is not ready to send.\n',/rating 9\/10 calls the draft a working document \(8 to 10\), but the answer's words say it is not ready to send; make the number and the verdict agree$/);
expectFail('4 over ships as is','RATING: 4/10\nIt ships as is.\n',/rating 4\/10 calls the draft a problem document \(1 to 6\), but the answer's words say it ships as it is; make the number and the verdict agree$/);
expectFail('3 over is send-ready','RATING: 3/10\nThe draft is send-ready.\n',/rating 3\/10 calls the draft a problem document \(1 to 6\), but the answer's words say it ships as it is; make the number and the verdict agree$/);
expectFail('5 over ready to send','RATING: 5/10\nReady to send; one nit.\n',/rating 5\/10 calls the draft a problem document \(1 to 6\), but the answer's words say it ships as it is; make the number and the verdict agree$/);
expectFail('6 over ships as is','RATING: 6/10\nShips as is, if you accept the risk.\n',/rating 6\/10 calls the draft a problem document \(1 to 6\), but the answer's words say it ships as it is; make the number and the verdict agree$/);
expectPass('6 over not ready to send','RATING: 6/10\nNot ready to send: name him first.\n');
expectPass('9 over ready to send','RATING: 9/10\nReady to send. One nit.\n');
expectPass('8 over ship it as is','RATING: 8/10\nShip it as is.\n');
expectPass('4 over not ready to send','RATING: 4/10\nThis is not ready to send.\n');
expectPass('2 over do not send','RATING: 2/10\nDo not send this.\n');
expectPass('4 over a conditional ready','RATING: 4/10\nTo make this ready to send, cut the second paragraph.\n');
expectPass('3 over until send-ready','RATING: 3/10\nUntil it is send-ready, hold it.\n');
expectPass('9 with no verdict phrase','RATING: 9/10\nThe ask lands and the evidence holds.\n');
check(lib.verdictOf('Not send-ready. Ready to send after one fix.').verdict==='not-ready','verdictOf: the first phrase in reading order is the verdict');
check(lib.verdictOf('Nothing here.')===null,'verdictOf: no phrase, no verdict');
// The verdict is the seat's own (Astra's rating of e447d34, finding 8): an 8 over "I would not send this." passed, and a
// positive 8 that quoted the draft's "Do not send cash" failed. Would-not-send phrases are not ready; quoted words, a
// > line and the rewrite are never the seat's verdict; the designated verdict line is read before the rest.
expectFail('8 over I would not send this','RATING: 8/10\nI would not send this.\n',/rating 8\/10 calls the draft a working document/);
expectFail('9 over I wouldn\'t send it','RATING: 9/10\nI wouldn\u2019t send it yet.\n',/rating 9\/10 calls the draft a working document/);
expectFail('4 over should ship as is','RATING: 4/10\nIt ships as is.\nI would not send it without the date.\n',/rating 4\/10 calls the draft a problem document/);
expectPass('8 quoting do not send cash','RATING: 8/10\nClear and concise. Keep \u201cDo not send cash\u201d in the last line.\n');
expectPass('8 quoting "do not send" in straight quotes','RATING: 8/10\nClear. The line "do not send this to the press" is the draft\'s own rule.\n');
expectPass('8 with a quoted draft line','RATING: 8/10\nClear and concise.\n> Do not send cash.\n');
expectPass('8 with a rewrite holding do not send','RATING: 8/10\nThe draft works; the rewrite only trims.\n=== REWRITE BEGIN ===\nDo not send cash. Mail a check.\n=== REWRITE END ===\nOne cut.\n');
// F1 (the Fable read of 10d4ea3, 2026-12-14): a would-not-send phrase whose object is not the piece is advice, not a
// verdict ("You should not publish the phone number"); a phrase in single quotes is quoted words. The piece, a pronoun
// for it, or nothing after the verb is still the verdict.
expectPass('F1: 8 advising not to publish a detail','RATING: 8/10\nStrong letter. You should not publish the phone number beside it.\n');
expectPass('F1: 8 advising not to send cash','RATING: 8/10\nClear and concise. Tell her plainly: do not send cash with the form.\n');
expectPass('F1: 8 quoting in single quotes','RATING: 8/10\nClear and concise. Keep \'Do not send cash\' in the last line.\n');
expectFail('F1 keeps: 8 over not sending the letter','RATING: 8/10\nI would not send the letter yet.\n',/rating 8\/10 calls the draft a working document/);
expectFail('F1 keeps: 9 over do not send it','RATING: 9/10\nDo not send it until the date is fixed.\n',/rating 9\/10 calls the draft a working document/);
expectFail('F1 keeps: 8 over not publishing this','RATING: 8/10\nI should not publish this as it stands.\n',/rating 8\/10 calls the draft a working document/);
// The cross-read of e0bc882 (STOP 1): the object list let three plain verdicts pass an 8; a true advice line still passes.
expectFail('F1 keeps: 8 over something this rough','RATING: 8/10\nI would not send something this rough.\n',/rating 8\/10 calls the draft a working document/);
expectFail('F1 keeps: 8 over send off this draft','RATING: 8/10\nI would not send off this draft.\n',/rating 8\/10 calls the draft a working document/);
expectFail('F1 keeps: 8 over anything in this shape','RATING: 8/10\nI would not publish anything in this shape.\n',/rating 8\/10 calls the draft a working document/);
expectPass('F1: 8 advising nothing else rides with it','RATING: 8/10\nClear and concise. Do not send anything else with it.\n');
expectFail('F1 keeps: apostrophes are no quotes','RATING: 8/10\nIt\'s clear, but I wouldn\'t send it; the date\'s wrong.\n',/rating 8\/10 calls the draft a working document/);
// The Fable read of d130d62 (STOP 1): sixteen plain verdicts that 10d4ea3 refused under an 8 passed. Two causes. The
// object rule also gated "not ready to send", a phrase that is a verdict whatever follows it. And the object list held
// no word that opens a clause or a phrase (because, and, at all, in this state, with that) and no article before a
// noun for the piece (a draft, such a draft, a letter this long). With no object named after the verb, the object is
// the piece; only a named object that is not the piece is advice.
['This is not ready to send because the ask is buried.','This draft is not ready to send and needs another pass.',
 'It is not ready to ship because the second paragraph repeats the first.','The letter is not yet ready to publish and I would cut the middle.',
 'I would not send because the ask is buried.','I would not publish and here is why.','I would not ship a draft like this.',
 'You should not send a letter this long.','I would not send such a draft.','I would not send any of this.',
 'I would not send what you have here.','I cannot send a note that opens this way.','Do not send in this state.',
 'Do not ship with that opener.','I would not send either version.','I would not send at all.'].forEach(function(s){
  expectFail('a plain verdict under an 8 ('+s+')','RATING: 8/10\n'+s+'\n',/rating 8\/10 calls the draft a working document/);
});
// The cross-read of 6b2627a (STOP): five more plain verdicts passed an 8 that 10d4ea3 refuses, because the object list
// is read at the start of the object alone. An object is also the piece when its clause, up to a comma, holds "of it",
// "of this", "of that" or "of these", or a time word (yet, now, today, as is); "something" or "anything" may point at
// the piece through one preposition; and "thing" is a noun for the piece.
['I would not send a word of it.','I would not ship a single word of it.','I would not publish anything yet.',
 'I would not send something with this many hedges.','I would not send the thing.','I would not send any part of this.',
 'I would not publish something of this length.',
 // The piece named by its kind, "as written", "anything like it" and "what is on the page" (the builder's own probe of that cure).
 'I would not publish the article.','I would not send the proposal.','I would not ship the manuscript.','I would not send the document.',
 'I would not publish the statement.','I would not send the opening as written.','I would not send anything like it.','I should not send what is on the page.'].forEach(function(s){
  expectFail('a plain verdict under an 8, the object read through its clause ('+s+')','RATING: 8/10\n'+s+'\n',/rating 8\/10 calls the draft a working document/);
});
['Solid. Do not send anything with a tracking pixel.','Clear. You should not publish the phone number of the venue.',
 'Good. Do not send cash, even now.'].forEach(function(s){
  expectPass('advice on a detail under an 8, no word of the clause pointing at the piece ('+s+')','RATING: 8/10\n'+s+'\n');
});
// Advice on a named detail still passes an 8, an article before another noun among it.
['Solid. Don\'t publish their address in the footer.','Strong. It would not send the right signal to open with price.',
 'This will not ship the product for you, but it is a strong pitch.','Clear. Do not send a check; a wire is faster.',
 'Clear. You should not publish an old photo beside it.'].forEach(function(s){
  expectPass('advice on a detail under an 8 ('+s+')','RATING: 8/10\n'+s+'\n');
});
// A critique answer is never held to the agreement rule: it has no number.
var critTmp=path.join(tmp,'crit.answer.md'); fs.writeFileSync(critTmp,'Not send-ready. Put his name in the greeting.\n');
var critR=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),critTmp,'--contract','critique'],{encoding:'utf8'});
check(critR.status===0,'critique contract: a verdict phrase alone must pass, got '+critR.status);

var long='RATING: 6/10\n'+new Array(520).join('word ')+'\n';
expectFail('over cap',long,/over the cap of 500/);
expectPass('raised cap',long,['--word-cap','600']);
expectFail('lowered cap','RATING: 6/10\n'+new Array(60).join('word ')+'\n',/over the cap of 50/,['--word-cap','50']);

expectPass('BOM','﻿RATING: 9/10\nReasoning.\n');
expectPass('CRLF','RATING: 9/10\r\nReasoning.\r\n');
// Trailing whitespace on the rating line is tolerated; trailing text is not.
var sp=expectPass('two trailing spaces','RATING: 8/10  \nReasoning.\n');
check(sp.summary&&sp.summary.rating===8,'two trailing spaces: rating not parsed');
expectPass('trailing tab','RATING: 8/10\t\nReasoning.\n');
expectFail('trailing text still fails','RATING: 8/10 ok\nReasoning.\n',/uppercase|not the rating line/);
check(lib.parseRating('RATING: 6/10   \nx')===6,'parseRating: trailing spaces should still parse');

// --run appends to the log.
var runDir=path.join(tmp,'run'); fs.mkdirSync(path.join(runDir,'rounds','01-sparring'),{recursive:true});
fs.writeFileSync(path.join(runDir,'log.jsonl'),'');
var ans=path.join(runDir,'rounds','01-sparring','seat-2.answer.md'); fs.writeFileSync(ans,good);
var rr=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),ans,'--run',runDir],{encoding:'utf8'});
check(rr.status===0,'--run: expected pass, got '+rr.status);
var logLines=fs.readFileSync(path.join(runDir,'log.jsonl'),'utf8').trim().split('\n').filter(Boolean);
check(logLines.length===1,'--run: expected one log line, got '+logLines.length);
var entry=logLines.length?JSON.parse(logLines[0]):{};
check(entry.event==='answer.checked'&&entry.seat==='seat-2'&&entry.round==='01-sparring'&&entry.rating===8&&entry.ok===true,'--run: log line wrong: '+JSON.stringify(entry));
check(typeof entry.ts==='string'&&!isNaN(Date.parse(entry.ts)),'--run: log line has no timestamp');

// The cap comes from the packet the seat was sent. Build a real run with the real
// scripts, a packet at --word-cap 600, and a 502-word answer.
var proj=path.join(tmp,'proj'); fs.mkdirSync(proj);
fs.writeFileSync(path.join(proj,'draft.md'),'A draft.\n');
var nr=cp.spawnSync(process.execPath,[path.join(scripts,'new-run.js'),'--draft','draft.md','--name','cap'],{cwd:proj,encoding:'utf8'});
check(nr.status===0,'cap run: new-run exit '+nr.status+' '+nr.stderr);
var capRun=nr.stdout.trim();
var pk=cp.spawnSync(process.execPath,[path.join(scripts,'packet.js'),'--run',capRun,'--round','01-sparring','--seat','seat-1','--word-cap','600'],{encoding:'utf8'});
check(pk.status===0,'cap run: packet exit '+pk.status+' '+pk.stderr);
var long502='RATING: 8/10\n'+new Array(500).join('word ')+'end\n';
check(lib.wordCount(long502)===502,'cap run: fixture is '+lib.wordCount(long502)+' words, expected 502');
var capAns=path.join(capRun,'rounds','01-sparring','seat-1.answer.md'); fs.writeFileSync(capAns,long502);
var c1=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),capAns,'--run',capRun],{encoding:'utf8'});
check(c1.status===0,'cap from packet: expected pass at 600, got exit '+c1.status+' ('+c1.stdout.split('\n')[0]+')');
var c1s=JSON.parse(c1.stdout.trim().split('\n').pop());
check(c1s.word_cap===600&&c1s.word_cap_source==='packet','cap from packet: summary says cap '+c1s.word_cap+' from '+c1s.word_cap_source);
var c2=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),capAns],{encoding:'utf8'});
check(c2.status===1&&/over the cap of 500/.test(c2.stdout),'cap without run: expected fail at the 500 default, got exit '+c2.status);
var c3=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),capAns,'--run',capRun,'--word-cap','500'],{encoding:'utf8'});
check(c3.status===1&&/over the cap of 500/.test(c3.stdout),'--word-cap override: expected fail at 500, got exit '+c3.status);
// With the log line gone, the cap still comes from the packet file's "Under N words." line.
var capLog=path.join(capRun,'log.jsonl');
fs.writeFileSync(capLog,fs.readFileSync(capLog,'utf8').split('\n').filter(function(l){return l&&l.indexOf('packet.built')<0;}).join('\n')+'\n');
var c4=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),capAns,'--run',capRun],{encoding:'utf8'});
check(c4.status===0&&/"word_cap":600/.test(c4.stdout),'cap from packet file: expected pass at 600 without the log line, got exit '+c4.status);

// The app's two final contracts, picked from the file name: <seat>.sn.answer.md and
// <seat>.redflag.answer.md. No 7 rule on either. --contract overrides the name.
function named(name,text,extra){
  var f=path.join(tmp,name); fs.writeFileSync(f,text);
  var r=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),f].concat(extra||[]),{encoding:'utf8'});
  var lines=r.stdout.trim().split('\n'); var s=null; try{s=JSON.parse(lines[lines.length-1]);}catch(e){}
  return {code:r.status,first:lines[0]||'',summary:s};
}
var sn=named('seat-1.sn.answer.md','S/N RATIO: 70%\nSignal: the number. Noise: the posture.\n');
check(sn.code===0&&sn.summary&&sn.summary.contract==='sn'&&sn.summary.value===70&&sn.summary.word_cap===250,'sn: expected pass with value 70 under cap 250, got '+sn.code+' '+JSON.stringify(sn.summary));
check(named('seat-1.sn.answer.md','S/N RATIO: 7%\nAlmost all noise.\n').code===0,'sn: 7% must pass, the 7 rule is a rating rule');
check(named('seat-1.sn.answer.md','S/N RATIO: 101%\nx\n').code===1,'sn: 101% must fail');
check(named('seat-1.sn.answer.md','S/N RATIO: 70\nx\n').code===1,'sn: missing percent sign must fail');
check(named('seat-1.sn.answer.md','S/N Ratio: 70%\nx\n').code===1,'sn: lowercase must fail');
check(named('seat-1.sn.answer.md','S/N RATIO: 70% because\nx\n').code===1,'sn: trailing text must fail');
check(named('seat-1.sn.answer.md','S/N RATIO: 70%  \nx\n').code===0,'sn: two trailing spaces must pass');
check(named('seat-1.sn.answer.md','RATING: 8/10\nx\n').code===1,'sn: a rating line is not an S/N line');
check(named('seat-1.sn.answer.md','S/N RATIO: 70%\n'+new Array(260).join('word ')+'\n').code===1,'sn: over 250 words must fail');
var rf0=named('seat-1.redflag.answer.md','NO RED FLAGS\nNothing an informed reader would distrust.\n');
check(rf0.code===0&&rf0.summary.contract==='redflag'&&rf0.summary.value===0,'redflag: NO RED FLAGS should pass with value 0, got '+JSON.stringify(rf0.summary));
var rf2=named('seat-1.redflag.answer.md','RED FLAGS FOUND: 2\nFirst. Second.\n');
check(rf2.code===0&&rf2.summary.value===2,'redflag: RED FLAGS FOUND: 2 should pass with value 2');
check(named('seat-1.redflag.answer.md','RED FLAGS FOUND: 0\nx\n').code===1,'redflag: FOUND: 0 must fail');
check(named('seat-1.redflag.answer.md','No red flags\nx\n').code===1,'redflag: lowercase must fail');
check(named('seat-1.redflag.answer.md','RED FLAGS FOUND: 2 — see below\nx\n').code===1,'redflag: trailing text must fail');
check(named('seat-1.redflag.answer.md','NO RED FLAGS  \nx\n').code===0,'redflag: two trailing spaces must pass');
check(named('seat-1.redflag.answer.md','RED FLAGS FOUND: 2 \nx\n').code===0,'redflag: a trailing space on the count line must pass');
// NO RED FLAGS stands alone (Astra's rating of e447d34, finding 4): the packet carries the app's clause, "No analysis,
// no suggestions, no summaries beyond the flags. It is completely acceptable to return NO RED FLAGS", and the checker
// failed that answer for "no reasoning". This line pinned the old failure since Part 3; a count still needs its flags.
var bareRf=named('seat-1.redflag.answer.md','NO RED FLAGS\n');
check(bareRf.code===0&&bareRf.summary&&bareRf.summary.value===0,'redflag: a bare NO RED FLAGS must pass, as the packet allows; got '+bareRf.code+' '+bareRf.first);
var bareFound=named('seat-1.redflag.answer.md','RED FLAGS FOUND: 2\n');
check(bareFound.code===1&&/no flag after the count line/.test(bareFound.first),'redflag: a count with no flag after it must fail, naming the flags; got '+bareFound.first);
// A rating line past the first (finding 3): a critique, a second pass, a final read or a second rating line in a rated
// answer fails, so the next packet never carries a number the round did not ask for. A rewrite's own lines, a code
// fence and a quoted line are not the seat's rating.
function crit(t,c){ var f=path.join(tmp,'crit-'+(passes+failures.length)+'.answer.md'); fs.writeFileSync(f,t); var r=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),f,'--contract',c],{encoding:'utf8'}); return {code:r.status,first:(r.stdout.split('\n')[0]||'')}; }
var c3=crit('The ask is weak.\nRATING: 7/10\n','critique');
check(c3.code===1&&/this round asked for no rating, and a RATING line stands on line 2; remove it/.test(c3.first),'critique: a RATING line on line 2 must fail; got '+c3.first);
check(crit('The ask is weak.\n\n**RATING: 6/10**\n','critique').code===1,'critique: a bold RATING line must fail');
check(/second pass asks for no rating, and a RATING line stands on line 3/.test(crit('I agree with Test Beta.\n\nRATING: 8/10\n','crew').first),'crew: a RATING line in the second pass must fail');
check(/this read is not a rating, and a RATING line stands on line 3/.test(crit('NO RED FLAGS\nNone.\nRATING: 9/10\n','redflag').first),'redflag: a RATING line in a final read must fail');
check(/a second rating line stands on line 3; the one rating is the first line/.test(crit('RATING: 8/10\nThe ask lands.\nRATING: 7/10\n','rating').first),'rating: a second rating line must fail');
check(crit('The ask is weak.\n> RATING: 6/10 was Test Beta\'s number.\n','critique').code===0,'critique: a quoted line holding a rating is not the seat\'s rating');
check(crit('The ask is weak.\n```\nRATING: 6/10\n```\n','critique').code===0,'critique: a rating inside a code fence is not the seat\'s rating');
check(crit('=== REWRITE BEGIN ===\nRATING: 6/10\n=== REWRITE END ===\nThe rewrite puts the ask first.\n','critique').code===0,'critique: a rating line inside the rewrite\'s fence is the rewrite\'s text');
check(crit('My rating would be 6 of 10 here.\n','critique').code===0,'critique: a number in a sentence is no rating line');
// Finding 3's spellings that passed on 10d4ea3 (the Fable read): a line that is a rating and nothing else, with a
// closing point, a list mark, no colon or "out of 10", fails on a later line and on a critique's first line. A rating
// inside a sentence ("My RATING: 7/10"), a quoted line and a code fence stay passed, as above.
['RATING: 7/10.','- RATING: 7/10','* RATING: 7/10','1. RATING: 7/10','Rating 7/10','RATING: 7 out of 10','**Rating: 7 out of 10.**'].forEach(function(sp){
  check(crit('The ask is weak.\n'+sp+'\n','critique').code===1,'finding 3: a critique with "'+sp+'" on line 2 must fail');
  check(crit(sp+'\nThe ask is weak.\n','critique').code===1,'finding 3: a critique opening with "'+sp+'" must fail');
  check(crit('I agree with Test Beta.\n'+sp+'\n','crew').code===1,'finding 3: a second pass with "'+sp+'" must fail');
});
check(crit('The ask is weak. My RATING: 7/10 would follow seat-2.\n','critique').code===0,'finding 3: a rating inside a sentence is no rating line');
check(crit('The ask is weak.\n- Rating 7/10 for the opening, 9/10 for the close.\n','critique').code===0,'finding 3: a line that says more than its rating is no rating line');
// The Fable read of d130d62 (STOP 2): a rating line under a heading mark, in single emphasis or a code span, after a
// dash, with its marks around the label alone, or with a dash or an equals sign for the colon, passed an unrated read.
// Each is a line that is a rating and nothing else.
['# RATING: 7/10','## Rating: 7/10','*RATING: 7/10*','_RATING: 7/10_','`RATING: 7/10`','– RATING: 7/10','— RATING: 7/10',
 'RATING - 7/10','RATING = 7/10','**Rating:** 7/10','**Rating**: 7/10','## **Rating: 7/10**'].forEach(function(sp){
  check(crit('The ask is weak.\n'+sp+'\n','critique').code===1,'the marked rating lines: a critique with "'+sp+'" on line 2 must fail');
  check(crit(sp+'\nThe ask is weak.\n','critique').code===1,'the marked rating lines: a critique opening with "'+sp+'" must fail');
  check(crit('I agree with Test Beta.\n'+sp+'\n','crew').code===1,'the marked rating lines: a second pass with "'+sp+'" must fail');
});
check(crit('The ask is weak.\nRatings: 7/10 across the crew last round.\n','critique').code===0&&crit('The ask is weak.\n## Rating the close\n','critique').code===0,'the marked rating lines: prose and a heading with no number are no rating line');
// The label under another word (the outside audit of 0667c74): "Overall rating: 7/10" on a line of its own passed an
// unrated read, and the next round's packets carried the 7. One or two of the words my, overall, final, new, updated,
// revised, current before the label are the label still. A word outside that list, a recount of an earlier rating
// among them, is no rating line of this read.
['Overall rating: 7/10','Final rating: 7/10','My rating: 7/10','My final rating: 7/10','New rating 7/10','**Overall Rating:** 7/10','- Updated rating: 7 out of 10.','## Revised rating: 7/10','Current rating = 7/10'].forEach(function(sp){
  check(crit('The ask is weak.\n'+sp+'\n','critique').code===1,'the labeled rating lines: a critique with "'+sp+'" on line 2 must fail');
  check(crit(sp+'\nThe ask is weak.\n','critique').code===1,'the labeled rating lines: a critique opening with "'+sp+'" must fail');
  check(crit('I agree with Test Beta.\n'+sp+'\n','crew').code===1,'the labeled rating lines: a second pass with "'+sp+'" must fail');
});
['Previous rating: 8/10','Earlier rating: 8/10','Their rating: 8/10','My overall final rating: 8/10','Overall rating: 8/10 for the close alone','Overall, rating: 8/10'].forEach(function(sp){
  check(crit('The ask is weak.\n'+sp+'\n','critique').code===0,'the labeled rating lines: "'+sp+'" is no rating line of this read');
});
(function(){
  var f=path.join(tmp,'labels.answer.md'); fs.writeFileSync(f,'The ask is weak.\n'+new Array(301).join('my ')+'rating: 7/10\n'+'overall'+new Array(5001).join(' ')+'rating: 7/10\n'+new Array(5001).join(' ')+'final rating: 7/10'+new Array(5001).join(' ')+'x\nMore.\n');
  var t=Date.now(), r=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),f,'--contract','critique'],{encoding:'utf8',timeout:10000});
  check(r.status===0&&Date.now()-t<5000,'the labeled rating lines: 300 label words before a rating, and a label before and after 5,000 spaces, are read at once as prose; exit '+r.status+' after '+(Date.now()-t)+' ms');
})();
// The pattern reads a line once: a rating followed by a long run of spaces and one more character took the checker,
// and every render after it, minutes on d130d62 (200 spaces 0.2 s, 400 spaces 2.4 s, 800 spaces past 20 s).
(function(){
  var f=path.join(tmp,'spaces.answer.md'); fs.writeFileSync(f,'The ask is weak.\nRATING: 7/10'+new Array(5001).join(' ')+'x\nMore.\n');
  var t=Date.now(), r=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),f,'--contract','critique'],{encoding:'utf8',timeout:10000});
  check(r.status===0&&Date.now()-t<5000,'a rating before 5,000 spaces and a letter: the check must return at once and pass the line as prose; exit '+r.status+' after '+(Date.now()-t)+' ms');
})();
// The quoted words of a rated answer are put aside in one walk (lib.dropQuotedLine; the sweep after the cross-read of
// a2a59d2): a pattern looked for the closing mark again from every opening one, so 20,000 curly opening marks on one
// line held the checker, and every packet and render after it, 0.7 s each, and 200,000 past a minute. The walk gives
// the pattern's own result on 20,000 short lines, and the real checker reads a long run at once. Where a plain
// quotation holds another (lib.nestedQuotes), the walk departs from the pattern on purpose: the outer pair goes whole,
// so the line it leaves is never longer than the pattern's.
(function(){
  var L=String.fromCharCode(0x201C), R=String.fromCharCode(0x201D), l=String.fromCharCode(0x2018), r=String.fromCharCode(0x2019);
  var re=new RegExp(L+'[^'+R+'\\n]*'+R+'|"[^"\\n]*"|'+l+'[^'+r+'\\n]*'+r,'g'), al=[L,R,l,r,'"','"',"'",'a',' ','b','.',L,l,'\r'];
  var seed=31, differs=0, first=null, nested=0, longer=0;
  function rnd(k){ seed=(seed*1103515245+12345)&0x7fffffff; return seed%k; }
  for(var i=0;i<20000;i++){ var s='', n=rnd(22); for(var j=0;j<n;j++)s+=al[rnd(al.length)]; if(lib.nestedQuotes(s)){ nested++; if(lib.dropQuotedLine(s).replace(/ /g,'').length>s.replace(re,' ').replace(/ /g,'').length)longer++; } else if(s.replace(re,' ')!==lib.dropQuotedLine(s)){ differs++; if(first===null)first=s; } }
  check(nested>0&&longer===0,'quoted words: where a plain quotation holds another, the walk leaves no more of the line than the pattern did ('+nested+' lines, '+longer+' longer)');
  check(differs===0,'quoted words: the walk and the pattern it replaced differ on '+differs+' of 20,000 lines, the first '+JSON.stringify(first));
  check(lib.dropQuotedLine('The note reads "ship it" and '+L+'kill it'+R+' and '+l+'hold'+r+' here.')==='The note reads   and   and   here.'&&lib.dropQuotedLine('An opening '+L+' with no closer, and "one more')==='An opening '+L+' with no closer, and "one more'&&lib.dropQuotedLine('')==='','quoted words: each quoted stretch of a line becomes a space, and a mark with no closer on its line stays as written');
  [['curly double',L],['curly single',l],['curly double and a letter',L+'a'],['straight double and a space','" ']].forEach(function(c){
    var f=path.join(tmp,'quotes-'+c[0].replace(/ /g,'-')+'.answer.md'); fs.writeFileSync(f,'RATING: 4/10\nNot ready: the ask hides. '+c[1].repeat(Math.ceil(200000/c[1].length)).trimEnd()+'\n');
    var t=Date.now(), q=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),f,'--contract','rating'],{encoding:'utf8',timeout:20000}), ms=Date.now()-t;
    check(q.status!==null&&!q.error&&ms<5000,'quoted words, 200,000 characters of '+c[0]+' opening marks: the check must return at once; status '+q.status+(q.error?' '+q.error.code:'')+' after '+ms+' ms');
  });
})();
// The verdict phrases of an answer are read in one pass (the same sweep): each phrase walked back to its clause's start
// and looked ahead for its clause's end over the rest of the text, so an answer over its cap, a long text of phrases
// with no point in it, held the checker and every render of that failed read (200,000 characters of "ready to send":
// 14.7 s on a2a59d2; "not ready to send" 12 s). The real checker returns at once, and names the cap.
(function(){
  [['ready to send ','ready'],['not ready to send ','not-ready'],['do not send it ','not-ready'],['I would not send it ','not-ready']].forEach(function(c){
    var body=c[0].repeat(Math.ceil(400000/c[0].length)).trimEnd();
    var f=path.join(tmp,'phrases-'+c[0].trim().replace(/ /g,'-')+'.answer.md'); fs.writeFileSync(f,'RATING: 5/10\nFine as it stands\n\n'+body+'\n');
    var t=Date.now(), q=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),f,'--contract','rating'],{encoding:'utf8',timeout:20000}), ms=Date.now()-t;
    check(q.status===1&&!q.error&&ms<6000&&/over the cap/.test(String(q.stdout)+String(q.stderr)),'verdict phrases, 400,000 characters of "'+c[0].trim()+'": the check must return at once and name the cap; status '+q.status+(q.error?' '+q.error.code:'')+' after '+ms+' ms: '+(String(q.stdout)+String(q.stderr)).slice(0,160));
    var found=lib.verdictPhrases(body.slice(0,4000)+'. The close is good');
    check(found.length>0&&found.every(function(x){ return x.verdict===c[1]; }),'verdict phrases, a run of "'+c[0].trim()+'": each is read as '+c[1]+', got '+JSON.stringify(found.slice(0,2))+' of '+found.length);
  });
  // The clause before a phrase is its last 60 characters; the clause after it ends at the next point, and its
  // clause word counts up to the first comma or dash.
  var far='not '+'x'.repeat(57)+' ready to send', near='not '+'x'.repeat(40)+' ready to send';
  check(lib.verdictOf(far).verdict==='ready'&&lib.verdictOf(near).verdict==='not-ready','verdict phrases: a negation more than 60 characters before a ready phrase is out of its clause, one inside them is read; got '+lib.verdictOf(far).verdict+' and '+lib.verdictOf(near).verdict);
  check(lib.verdictOf('I would not send the pricing. Anything yet is fine.')===null&&lib.verdictOf('I would not send the pricing, yet the close is fine.')===null&&lib.verdictOf('I would not send the pricing yet, the close is fine.').verdict==='not-ready'&&lib.verdictOf('I would not send the pricing. I would not ship the table yet.').index===32&&lib.verdictOf('I would not ship the table \u2014 yet.')===null&&lib.verdictOf('I would not ship the table as written \u2014 fix it.').verdict==='not-ready','verdict phrases: a clause word past the clause\'s end or past its first comma is not the clause\'s, and each phrase is read with its own clause');
  var two=lib.verdictPhrases('I would not send it. You should not publish the phone number beside it, and I would not ship the table. Fix the close, as written it drags; I would not ship the rest yet.');
  check(two.length===2&&two[0].index===2&&two[1].phrase==='would not ship'&&two[1].index===142,'verdict phrases: a clause end, a comma and a clause word behind a later phrase are not that phrase\'s; of four phrases the first and the last are verdicts, got '+JSON.stringify(two));
})();
var ov=named('seat-1.answer.md','S/N RATIO: 70%\nx\n',['--contract','sn']);
check(ov.code===0&&ov.summary.contract==='sn','--contract sn on a plain answer file should apply the sn contract');
check(named('seat-1.answer.md','S/N RATIO: 70%\nx\n').code===1,'a plain answer file holds the rating contract');
check(named('seat-1.answer.md','RATING: 8/10\nx\n',['--contract','nope']).code===2,'--contract nope should exit 2');

// The critique contract: no RATING line.
var cr=named('seat-1.answer.md','The ask lands, but the close reads like an apology.\nCut the last paragraph.\n',['--contract','critique']);
check(cr.code===0&&cr.summary&&cr.summary.contract==='critique'&&cr.summary.rating===null&&cr.summary.word_cap===500,'critique: a plain critique should pass under 500, got '+cr.code+' '+JSON.stringify(cr.summary));
var crr=named('seat-1.answer.md','RATING: 8/10\nThe ask lands.\n',['--contract','critique']);
check(crr.code===1&&/asked for no rating/.test(crr.first),'critique: a RATING line must fail, got '+crr.first);
check(named('seat-1.answer.md','rating: 8\nThe ask lands.\n',['--contract','critique']).code===1,'critique: a lowercase rating line must fail too');
check(named('seat-1.answer.md','\n\n',['--contract','critique']).code===1,'critique: an empty answer must fail');
check(named('seat-1.answer.md','Critique.\n'+new Array(520).join('word ')+'\n',['--contract','critique']).code===1,'critique: over 500 words must fail');
check(lib.checkAnswer('No rating here, just the critique.\n',null,'critique').ok===true&&lib.checkAnswer('RATING: 6/10\nx\n',null,'critique').ok===false,'critique: lib.checkAnswer disagrees with the script');
// With --run the contract comes from the packet: a <nn>-battle packet asks for no rating unless --rerate.
fs.writeFileSync(path.join(capRun,'rounds','01-sparring','seat-1.answer.md'),good);
var pk2=cp.spawnSync(process.execPath,[path.join(scripts,'packet.js'),'--run',capRun,'--round','02-battle','--seat','seat-1'],{encoding:'utf8'});
check(pk2.status===0,'battle packet: exit '+pk2.status+' '+pk2.stderr);
var bAns=path.join(capRun,'rounds','02-battle','seat-1.answer.md');
fs.writeFileSync(bAns,'RATING: 8/10\nStill fine.\n');
var b1=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),bAns,'--run',capRun],{encoding:'utf8'});
check(b1.status===1&&/asked for no rating/.test(b1.stdout)&&/"contract":"critique"/.test(b1.stdout),'battle without rerate: a RATING answer should fail the critique contract, got '+b1.stdout.split('\n')[0]);
fs.writeFileSync(bAns,'Still fine. The ask lands and the close holds.\n');
var b2=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),bAns,'--run',capRun],{encoding:'utf8'});
check(b2.status===0&&/OK critique, no rating this round/.test(b2.stdout),'battle without rerate: a critique should pass, got '+b2.stdout.split('\n')[0]);
var pk3=cp.spawnSync(process.execPath,[path.join(scripts,'packet.js'),'--run',capRun,'--round','03-battle','--seat','seat-1','--rerate'],{encoding:'utf8'});
var rAns=path.join(capRun,'rounds','03-battle','seat-1.answer.md');
fs.writeFileSync(rAns,'Still fine. The ask lands and the close holds.\n');
var b3=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),rAns,'--run',capRun],{encoding:'utf8'});
check(pk3.status===0&&b3.status===1&&/not the rating line/.test(b3.stdout)&&/"contract":"rating"/.test(b3.stdout),'battle with rerate: a critique with no rating should fail the rating contract, got '+b3.stdout.split('\n')[0]);
fs.writeFileSync(rAns,'RATING: 8/10\nStill fine.\n');
check(cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),rAns,'--run',capRun],{encoding:'utf8'}).status===0,'battle with rerate: a RATING answer should pass');
// With the packet.built line gone, the packet file's no-rating line still gives the contract.
fs.writeFileSync(capLog,fs.readFileSync(capLog,'utf8').split('\n').filter(function(l){return l&&!(l.indexOf('packet.built')>=0&&l.indexOf('02-battle')>=0);}).join('\n')+'\n');
fs.writeFileSync(bAns,'RATING: 8/10\nStill fine.\n');
check(cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),bAns,'--run',capRun],{encoding:'utf8'}).status===1,'contract from the packet file: the no-rating line should apply when the log line is gone');

// Misuse exits 2.
var mis=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js')],{encoding:'utf8'});
check(mis.status===2,'no argument: expected exit 2, got '+mis.status);
var missing=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),path.join(tmp,'nope.md')],{encoding:'utf8'});
check(missing.status===2,'missing file: expected exit 2, got '+missing.status);


// The second overrun (ruled 2026-10-15, one rule for every seat). A real run, a packet at the
// default cap of 500. First check of a 520-word answer: FAIL, the reason names the retry target
// (400) and the cut, the file is untouched. The retry comes back at 510 with sentences: the second
// check cuts it at the last sentence end before 500, keeps the first line, writes it back, passes,
// and logs truncated (by the checker, cut at a sentence). A retry with the rating line last and no
// sentence end near the cap is cut at the word with the rating pulled first. A retry still at 7 is
// cut and still fails. A critique read is cut with no first line; a final S/N read keeps its line.
// A check after a PASSED check never cuts (the override case above relies on that).
var soProj=path.join(tmp,'so'); fs.mkdirSync(soProj);
fs.writeFileSync(path.join(soProj,'draft.md'),'A draft.\n');
var soRun=cp.spawnSync(process.execPath,[path.join(scripts,'new-run.js'),'--draft','draft.md','--name','second'],{cwd:soProj,encoding:'utf8'}).stdout.trim();
function soPacket(round,extra){ return cp.spawnSync(process.execPath,[path.join(scripts,'packet.js'),'--run',soRun,'--round',round,'--seat','seat-1'].concat(extra||[]),{encoding:'utf8'}); }
function soCheck(f){ var r=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),f,'--run',soRun],{encoding:'utf8'}); var lines=r.stdout.trim().split('\n'); return {code:r.status,first:lines[0],summary:JSON.parse(lines[lines.length-1])}; }
function soLog(){ return fs.readFileSync(path.join(soRun,'log.jsonl'),'utf8').trim().split('\n').map(function(l){return JSON.parse(l);}); }
soPacket('01-sparring');
var soAns=path.join(soRun,'rounds','01-sparring','seat-1.answer.md');
var first520='RATING: 6/10\nNot ready. '+new Array(517).join('word ')+'\n';
check(lib.wordCount(first520)===520,'second overrun: fixture is '+lib.wordCount(first520)+' words');
fs.writeFileSync(soAns,first520);
var s1=soCheck(soAns);
check(s1.code===1&&/520 words, over the cap of 500; write it again under 400 words, counting them; a second answer over 500 is cut at the last sentence before 500/.test(s1.first),'second overrun: the first check should fail and name the target, got '+s1.first);
check(fs.readFileSync(soAns,'utf8')===first520&&s1.summary.truncated===null,'second overrun: a first check must never write the file or claim a cut');
var sentences=[]; for(var si=0;si<100;si++)sentences.push('This sentence has five words.'); // 500 words
var retry510='RATING: 6/10\nNot ready. '+sentences.join(' ')+' Then a tail of words that runs on past the cap and ends.\n';
check(lib.wordCount(retry510)>500&&lib.wordCount(retry510)<520,'second overrun: retry fixture is '+lib.wordCount(retry510)+' words');
fs.writeFileSync(soAns,retry510);
var s2=soCheck(soAns);
var cutText=fs.readFileSync(soAns,'utf8');
check(s2.code===0&&/^seat-1 .*finished round 01-sparring: OK rating 6\/10, \d+ words, truncated at 500 words on the second overrun \(cut at the last sentence end; the seat returned \d+\)/.test(s2.first),'second overrun: the second check should pass as cut, got '+s2.first);
check(/^RATING: 6\/10\n\nNot ready\./.test(cutText)&&lib.wordCount(cutText)<=500&&/words\.\n$/.test(cutText)&&cutText.indexOf('tail of words')<0,'second overrun: the file should be cut at a sentence end under the cap with the rating first; got '+lib.wordCount(cutText)+' words ending "'+cutText.slice(-30).replace(/\n/g,'\\n')+'"');
var s2log=soLog().filter(function(e){return e.event==='answer.checked'&&e.round==='01-sparring';}).pop();
check(s2log.ok===true&&s2log.truncated&&s2log.truncated.by==='checker'&&s2log.truncated.at===500&&s2log.truncated.cut_at==='sentence'&&s2log.truncated.words_returned>500&&s2log.truncated.words_kept===lib.wordCount(cutText)&&s2log.truncated.first_line_moved===false,'second overrun: log line wrong '+JSON.stringify(s2log.truncated));
var s3=soCheck(soAns);
check(s3.code===0&&s3.summary.truncated===null&&fs.readFileSync(soAns,'utf8')===cutText,'second overrun: a third check of the cut file passes and cuts nothing');
// The rating line last, no sentence end near the cap: cut at the word, the rating pulled first.
// A sparring round after the first reads alone: cap 500.
soPacket('02-sparring');
var soAns2=path.join(soRun,'rounds','02-sparring','seat-1.answer.md');
fs.writeFileSync(soAns2,'RATING: 8/10\n'+new Array(520).join('word ')+'\n');
soCheck(soAns2);
fs.writeFileSync(soAns2,'Opening. '+new Array(520).join('word ')+'\n\nRATING: 8/10\n');
var s4=soCheck(soAns2); var cut2=fs.readFileSync(soAns2,'utf8');
check(s4.code===0&&/^RATING: 8\/10\n\nOpening\. word/.test(cut2)&&lib.wordCount(cut2)===500&&(cut2.match(/RATING:/g)||[]).length===1,'second overrun, rating last: the cut should pull the rating first and hold 500 words, got '+lib.wordCount(cut2)+' exit '+s4.code);
var s4log=soLog().filter(function(e){return e.event==='answer.checked'&&e.round==='02-sparring';}).pop();
check(s4log.truncated&&s4log.truncated.cut_at==='word'&&s4log.truncated.first_line_moved===true,'second overrun, rating last: the log should say cut at the word with the first line moved');
// A retry still at 7: cut, and still a failed read.
soPacket('03-sparring');
var soAns3=path.join(soRun,'rounds','03-sparring','seat-1.answer.md');
fs.writeFileSync(soAns3,'RATING: 7/10\n'+new Array(520).join('word ')+'\n'); soCheck(soAns3);
fs.writeFileSync(soAns3,'RATING: 7/10\n'+new Array(520).join('word ')+'\n');
var s5=soCheck(soAns3);
check(s5.code===1&&/^seat-1 .*finished round 03-sparring: FAIL rating is 7; 7 is forbidden[^\n]*\(cut at 500 words on the second overrun first\)/.test(s5.first)&&lib.wordCount(fs.readFileSync(soAns3,'utf8'))===500,'second overrun with a 7: cut, and still a failed read; got '+s5.first);
// A critique read (a battle round after answered rounds carries them: cap 600): cut with no first line to keep.
soPacket('04-battle');
var soAns4=path.join(soRun,'rounds','04-battle','seat-1.answer.md');
fs.writeFileSync(soAns4,'Not ready. '+new Array(620).join('word ')+'\n'); soCheck(soAns4);
fs.writeFileSync(soAns4,'Not ready. '+new Array(620).join('word ')+'\n');
var s6=soCheck(soAns4);
check(s6.code===0&&/^seat-1 .*finished round 04-battle: OK critique, no rating this round, 600 words, truncated at 600 words/.test(s6.first)&&/^Not ready\. word/.test(fs.readFileSync(soAns4,'utf8')),'second overrun, critique: cut as it stands; got '+s6.first);
// A final S/N read: the line kept, cut at 250.
soPacket('05-final',['--final','sn']);
var soAns5=path.join(soRun,'rounds','05-final','seat-1.sn.answer.md');
fs.writeFileSync(soAns5,'S/N RATIO: 60%\n'+new Array(300).join('word ')+'\n'); soCheck(soAns5);
fs.writeFileSync(soAns5,'S/N RATIO: 60%\n'+new Array(300).join('word ')+'\n');
var s7=soCheck(soAns5);
check(s7.code===0&&/^seat-1 .*finished round 05-final: OK S\/N 60%, 250 words, truncated at 250 words/.test(s7.first)&&/^S\/N RATIO: 60%\n/.test(fs.readFileSync(soAns5,'utf8')),'second overrun, final read: the S/N line kept, cut at 250; got '+s7.first);
// The record and the board read the checker's cut from the answer.checked line (the add-on's from crew.answered).
cp.spawnSync(process.execPath,[path.join(scripts,'render-record.js'),'--run',soRun],{encoding:'utf8'});
cp.spawnSync(process.execPath,[path.join(scripts,'render-board.js'),'--run',soRun],{encoding:'utf8'});
var soRec=fs.readFileSync(path.join(soRun,'record.md'),'utf8'), soHtml=fs.readFileSync(path.join(soRun,'board.html'),'utf8');
check(/\| 01-sparring \|/.test(soRec)&&/seat-1 \| 6\/10 · truncated at 500 words \|/.test(soRec),'record: the checker\'s cut should be marked in the scoreboard; row: '+((soRec.match(/\| [^|]*seat-1 \|[^\n]*/)||[''])[0]));
check(/\*Truncated at 500 words by the checker on the seat's second overrun; the seat returned 51\d words; cut at the last sentence end before the cap\.\*/.test(soRec),'record: the answer should carry the checker\'s cut line');
check(/\*Truncated at 500 words by the checker on the seat's second overrun; the seat returned 52\d words; its first line was found lower in the reply and moved to the top\.\*/.test(soRec),'record: the rating-last cut should say the first line was moved');
check(/6\/10<br><span class="mark"[^>]*>truncated at 500 words<\/span>/.test(soHtml),'board: the checker\'s cut should be marked with the rating shown');
check(/Truncated means the seat's second overrun was cut at the cap, at the last sentence end before it, with its first line kept\./.test(soRec),'record: the legend should state the one rule');
fs.rmSync(tmp,{recursive:true,force:true});
failures.forEach(function(f){console.log('FAIL '+f);});
console.log((failures.length?'rating_contract_check: '+failures.length+' failure(s), ':'rating_contract_check: all passed, ')+passes+' checks');
process.exit(failures.length?1:0);
