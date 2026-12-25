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
// --contract overrides the name. The critique contract (a round asks for no rating unless the person asks:
// sparring's --rate, battle's --rerate): any non-empty answer passes, and a RATING line in it, first or later, is
// the seat's words, no error and no number; an empty one fails; with --run the contract comes from the packet the
// seat was sent, so the same RATING answer has its number read in a --rerate battle packet and ignored in one built
// without it.
//
//   - Only the first line is read for form: a later RATING line in any contract is no error, and a rated answer's
//     number is its first line's. The words are never read for what they say: a 6 over "ready to send" passes
//     (KL-verdict, docs/known-limits.md).
//   - The second overrun (2026-10-15): a check after a failed check of the same file cuts an answer
//     over the cap at the last sentence end before the cap with the first line kept, writes it
//     back, passes it and logs truncated; the first check's reason names the retry target (80%).
//   - Two inputs that once held the checker are still read at once: label words before a rating and a long run of
//     spaces after one.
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
expectFail('08/10','RATING: 08/10\nReasoning.\n',/not one/);
expectFail('00/10','RATING: 00/10\nReasoning.\n',/not one/);
expectFail('11/10','RATING: 11/10\nReasoning.\n',/outside 1 to 10/);
expectFail('lowercase','Rating: 8/10\nReasoning.\n',/uppercase/);
expectFail('trailing text','RATING: 8/10 because it works\nReasoning.\n',/uppercase|not the rating line/);
expectFail('second line','Here is my read.\nRATING: 8/10\nReasoning.\n',/not the rating line/);
expectFail('empty first line','\nRATING: 8/10\nReasoning.\n',/empty/);
expectFail('no reasoning','RATING: 8/10\n',/no reasoning/);
expectFail('no reasoning, blank lines','RATING: 8/10\n\n   \n',/no reasoning/);

// The header is a form and nothing more: the words under it are never read for what they say (KL-verdict). A 6 over
// "ready to send" passes, as does a 9 over "not ready"; the seat's number is its own.
expectPass('KL-verdict: 6 over ready to send','RATING: 6/10\nReady to send; one nit.\n');
expectPass('KL-verdict: 9 over not ready','RATING: 9/10\nNot ready to send: name him first.\n');
expectPass('8 over I would not send this','RATING: 8/10\nI would not send this.\n');
// A critique has no number and no verdict to agree with one.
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
// Only the first line is read for form. A RATING line anywhere else, in any contract, is the seat's words and no
// error: a critique, a second pass and a final read that hold one pass, and a rated answer's one number is its first
// line's. A RATING line that opens a critique is ignored too: no number is read where none was asked.
function crit(t,c){ var f=path.join(tmp,'crit-'+(passes+failures.length)+'.answer.md'); fs.writeFileSync(f,t); var r=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),f,'--contract',c],{encoding:'utf8'}); var lines=r.stdout.trim().split('\n'); var sm=null; try{sm=JSON.parse(lines[lines.length-1]);}catch(e){} return {code:r.status,first:lines[0]||'',summary:sm}; }
var c3=crit('The ask is weak.\nRATING: 7/10\n','critique');
check(c3.code===0&&c3.summary&&c3.summary.rating===null,'critique: a RATING line on line 2 is the seat\'s words, no number; got '+c3.first);
check(crit('RATING: 6/10\nThe ask is weak.\n','critique').summary.rating===null,'critique: a RATING line that opens a critique is ignored, no number');
check(crit('I agree with Test Beta.\n\nRATING: 8/10\n','crew').code===0,'crew: a RATING line in the second pass is no error');
check(crit('NO RED FLAGS\nNone.\nRATING: 9/10\n','redflag').code===0,'redflag: a RATING line after the first line is no error');
var two=crit('RATING: 8/10\nThe ask lands.\nRATING: 7/10\n','rating');
check(two.code===0&&two.summary.rating===8,'rating: the one number is the first line\'s; a later RATING line is words');

// The pattern reads a line once: a rating followed by a long run of spaces and one more character took the checker,
// and every render after it, minutes on d130d62 (200 spaces 0.2 s, 400 spaces 2.4 s, 800 spaces past 20 s).
(function(){
  var f=path.join(tmp,'spaces.answer.md'); fs.writeFileSync(f,'The ask is weak.\nRATING: 7/10'+new Array(5001).join(' ')+'x\nMore.\n');
  var t=Date.now(), r=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),f,'--contract','critique'],{encoding:'utf8',timeout:10000});
  check(r.status===0&&Date.now()-t<5000,'a rating before 5,000 spaces and a letter: the check must return at once and pass the line as prose; exit '+r.status+' after '+(Date.now()-t)+' ms');
})();
var ov=named('seat-1.answer.md','S/N RATIO: 70%\nx\n',['--contract','sn']);
check(ov.code===0&&ov.summary.contract==='sn','--contract sn on a plain answer file should apply the sn contract');
check(named('seat-1.answer.md','S/N RATIO: 70%\nx\n').code===1,'a plain answer file holds the rating contract');
check(named('seat-1.answer.md','RATING: 8/10\nx\n',['--contract','nope']).code===2,'--contract nope should exit 2');

// The critique contract: no RATING line.
var cr=named('seat-1.answer.md','The ask lands, but the close reads like an apology.\nCut the last paragraph.\n',['--contract','critique']);
check(cr.code===0&&cr.summary&&cr.summary.contract==='critique'&&cr.summary.rating===null&&cr.summary.word_cap===500,'critique: a plain critique should pass under 500, got '+cr.code+' '+JSON.stringify(cr.summary));
var crr=named('seat-1.answer.md','RATING: 8/10\nThe ask lands.\n',['--contract','critique']);
check(crr.code===0&&crr.summary.rating===null&&crr.summary.contract==='critique','critique: a RATING line where none was asked is no error and no number, got '+crr.first);
check(named('seat-1.answer.md','rating: 8\nThe ask lands.\n',['--contract','critique']).code===0,'critique: a lowercase rating line is words too');
check(named('seat-1.answer.md','\n\n',['--contract','critique']).code===1,'critique: an empty answer must fail');
check(named('seat-1.answer.md','Critique.\n'+new Array(520).join('word ')+'\n',['--contract','critique']).code===1,'critique: over 500 words must fail');
check(lib.checkAnswer('No rating here, just the critique.\n',null,'critique').ok===true&&lib.checkAnswer('RATING: 6/10\nx\n',null,'critique').ok===true&&lib.checkAnswer('RATING: 6/10\nx\n',null,'critique').rating===null,'critique: lib.checkAnswer disagrees with the script');
// With --run the contract comes from the packet: a <nn>-battle packet asks for no rating unless --rerate.
fs.writeFileSync(path.join(capRun,'rounds','01-sparring','seat-1.answer.md'),good);
var pk2=cp.spawnSync(process.execPath,[path.join(scripts,'packet.js'),'--run',capRun,'--round','02-battle','--seat','seat-1','--session-model','Test Model'],{encoding:'utf8'});
check(pk2.status===0,'battle packet: exit '+pk2.status+' '+pk2.stderr);
var bAns=path.join(capRun,'rounds','02-battle','seat-1.answer.md');
fs.writeFileSync(bAns,'RATING: 8/10\nStill fine.\n');
var b1=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),bAns,'--run',capRun],{encoding:'utf8'});
check(/"contract":"critique"/.test(b1.stdout)&&/"rating":null/.test(b1.stdout)&&!/rating/i.test(b1.stdout.split('\n')[0]),'battle without rerate: the critique contract, and a RATING line is no reason and no number, got '+b1.stdout.split('\n')[0]);
fs.writeFileSync(bAns,'Still fine. The ask lands and the close holds.\n');
var b2=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),bAns,'--run',capRun],{encoding:'utf8'});
check(b2.status===0&&/OK critique, no rating this round/.test(b2.stdout),'battle without rerate: a critique should pass, got '+b2.stdout.split('\n')[0]);
var pk3=cp.spawnSync(process.execPath,[path.join(scripts,'packet.js'),'--run',capRun,'--round','03-battle','--seat','seat-1','--rerate','--session-model','Test Model'],{encoding:'utf8'});
var rAns=path.join(capRun,'rounds','03-battle','seat-1.answer.md');
fs.writeFileSync(rAns,'Still fine. The ask lands and the close holds.\n');
var b3=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),rAns,'--run',capRun],{encoding:'utf8'});
check(pk3.status===0&&b3.status===1&&/not the rating line/.test(b3.stdout)&&/"contract":"rating"/.test(b3.stdout),'battle with rerate: a critique with no rating should fail the rating contract, got '+b3.stdout.split('\n')[0]);
fs.writeFileSync(rAns,'RATING: 8/10\nStill fine.\n');
check(cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),rAns,'--run',capRun],{encoding:'utf8'}).status===0,'battle with rerate: a RATING answer should pass');
// With the packet.built line gone, the packet file's no-rating line still gives the contract.
fs.writeFileSync(capLog,fs.readFileSync(capLog,'utf8').split('\n').filter(function(l){return l&&!(l.indexOf('packet.built')>=0&&l.indexOf('02-battle')>=0);}).join('\n')+'\n');
fs.writeFileSync(bAns,'RATING: 8/10\nStill fine.\n');
check(/"contract":"critique"/.test(cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),bAns,'--run',capRun],{encoding:'utf8'}).stdout),'contract from the packet file: the no-rating line should apply when the log line is gone');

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
// sentence end near the cap is cut at the word as it stands, no line moved up, and fails. A retry still at 7 is
// cut and still fails. A critique read is cut with no first line; a final S/N read keeps its line.
// A check after a PASSED check never cuts (the override case above relies on that).
var soProj=path.join(tmp,'so'); fs.mkdirSync(soProj);
fs.writeFileSync(path.join(soProj,'draft.md'),'A draft.\n');
var soRun=cp.spawnSync(process.execPath,[path.join(scripts,'new-run.js'),'--draft','draft.md','--name','second'],{cwd:soProj,encoding:'utf8'}).stdout.trim();
function soPacket(round,extra){ return cp.spawnSync(process.execPath,[path.join(scripts,'packet.js'),'--run',soRun,'--round',round,'--seat','seat-1','--session-model','Test Model'].concat(/sparring$/.test(round)?['--rate']:[]).concat(extra||[]),{encoding:'utf8'}); }
function soCheck(f){ var r=cp.spawnSync(process.execPath,[path.join(scripts,'check-answer.js'),f,'--run',soRun],{encoding:'utf8'}); var lines=r.stdout.trim().split('\n'); return {code:r.status,first:lines[0],summary:JSON.parse(lines[lines.length-1])}; }
function soLog(){ return fs.readFileSync(path.join(soRun,'log.jsonl'),'utf8').trim().split('\n').map(function(l){return JSON.parse(l);}); }
soPacket('01-sparring');
var soAns=path.join(soRun,'rounds','01-sparring','seat-1.answer.md');
var first520='RATING: 6/10\nNot ready. '+new Array(517).join('word ')+'\n';
check(lib.wordCount(first520)===520,'second overrun: fixture is '+lib.wordCount(first520)+' words');
fs.writeFileSync(soAns,first520);
var s1=soCheck(soAns);
check(s1.code===1&&/: the answer ran too long, so this reader is being asked again for a shorter one$/.test(s1.first)&&/520 words, over the cap of 500; write it again under 400 words, counting them; a second answer over 500 is cut at the last sentence before 500/.test(s1.summary.reasons.join()),'second overrun: the first check should fail and name the target, got '+s1.first);
check(fs.readFileSync(soAns,'utf8')===first520&&s1.summary.truncated===null,'second overrun: a first check must never write the file or claim a cut');
var sentences=[]; for(var si=0;si<100;si++)sentences.push('This sentence has five words.'); // 500 words
var retry510='RATING: 6/10\nNot ready. '+sentences.join(' ')+' Then a tail of words that runs on past the cap and ends.\n';
check(lib.wordCount(retry510)>500&&lib.wordCount(retry510)<520,'second overrun: retry fixture is '+lib.wordCount(retry510)+' words');
fs.writeFileSync(soAns,retry510);
var s2=soCheck(soAns);
var cutText=fs.readFileSync(soAns,'utf8');
check(s2.code===0&&/^seat-1 .*finished round 01-sparring: OK rating 6\/10, \d+ words, truncated at 500 words on the second overrun \(cut at the last sentence end; the seat returned \d+\)/.test(s2.first),'second overrun: the second check should pass as cut, got '+s2.first);
check(/^RATING: 6\/10\nNot ready\./.test(cutText)&&lib.wordCount(cutText)<=500&&/words\.\n$/.test(cutText)&&cutText.indexOf('tail of words')<0,'second overrun: the file should be cut at a sentence end under the cap with the rating first; got '+lib.wordCount(cutText)+' words ending "'+cutText.slice(-30).replace(/\n/g,'\\n')+'"');
var s2log=soLog().filter(function(e){return e.event==='answer.checked'&&e.round==='01-sparring';}).pop();
check(s2log.ok===true&&s2log.truncated&&s2log.truncated.by==='checker'&&s2log.truncated.at===500&&s2log.truncated.cut_at==='sentence'&&s2log.truncated.words_returned>500&&s2log.truncated.words_kept===lib.wordCount(cutText)&&!('first_line_moved' in s2log.truncated),'second overrun: log line wrong '+JSON.stringify(s2log.truncated));
var s3=soCheck(soAns);
check(s3.code===0&&s3.summary.truncated===null&&fs.readFileSync(soAns,'utf8')===cutText,'second overrun: a third check of the cut file passes and cuts nothing');
// The rating line last, no sentence end near the cap: cut at the word as it stands. No line is moved up (Astra round
// 10 on db26c63), so the rating left at the end is cut off and the read fails, as the same shape under the cap fails.
// A sparring round after the first reads alone: cap 500.
soPacket('02-sparring');
var soAns2=path.join(soRun,'rounds','02-sparring','seat-1.answer.md');
fs.writeFileSync(soAns2,'RATING: 8/10\n'+new Array(520).join('word ')+'\n');
soCheck(soAns2);
fs.writeFileSync(soAns2,'Opening. '+new Array(520).join('word ')+'\n\nRATING: 8/10\n');
var s4=soCheck(soAns2); var cut2=fs.readFileSync(soAns2,'utf8');
check(s4.code===1&&/: the answer still does not keep to the form the round asks for, so it stays on the board as a failed read, with the reason$/.test(s4.first)&&/^first line is not the rating line/.test(s4.summary.reasons[0])&&/^Opening\. word/.test(cut2)&&lib.wordCount(cut2)===500&&(cut2.match(/RATING:/g)||[]).length===0,'second overrun, rating last: the cut should leave the first line where it is, hold 500 words and fail, got '+lib.wordCount(cut2)+' exit '+s4.code);
var s4log=soLog().filter(function(e){return e.event==='answer.checked'&&e.round==='02-sparring';}).pop();
check(s4log.ok===false&&s4log.truncated&&s4log.truncated.cut_at==='word'&&!('first_line_moved' in s4log.truncated),'second overrun, rating last: the log should say a failed read cut at the word, nothing moved');
// A retry still at 7: cut, and still a failed read.
soPacket('03-sparring');
var soAns3=path.join(soRun,'rounds','03-sparring','seat-1.answer.md');
fs.writeFileSync(soAns3,'RATING: 7/10\n'+new Array(520).join('word ')+'\n'); soCheck(soAns3);
fs.writeFileSync(soAns3,'RATING: 7/10\n'+new Array(520).join('word ')+'\n');
var s5=soCheck(soAns3);
check(s5.code===1&&/^seat-1 .*finished round 03-sparring: the answer still does not keep to the form the round asks for, so it stays on the board as a failed read, with the reason$/.test(s5.first)&&/^rating is 7; 7 is forbidden/.test(s5.summary.reasons[0])&&s5.summary.truncated.at===500&&lib.wordCount(fs.readFileSync(soAns3,'utf8'))===500,'second overrun with a 7: cut, and still a failed read; got '+s5.first);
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
check(/\*Truncated at 500 words by the checker on the seat's second overrun; the seat returned 52\d words\.\*/.test(soRec)&&soRec.indexOf('moved to the top')<0,'record: the rating-last cut should be marked and never say a line was moved');
check(/6\/10<br><span class="mark"[^>]*>truncated at 500 words<\/span>/.test(soHtml),'board: the checker\'s cut should be marked with the rating shown');
check(/Truncated means the seat's second answer was over the cap and was cut at the cap, at a sentence end when one is near, with its first line kept\./.test(soRec),'record: the legend should state the one rule');
// A second overrun whose first line is not the rating line (Astra round 10 on db26c63): the cut never moves a later
// RATING line up to make it the seat's rating. The read fails, as the same shape under the cap fails.
soPacket('06-sparring');
var soAns6=path.join(soRun,'rounds','06-sparring','seat-1.answer.md');
fs.writeFileSync(soAns6,'RATING: 6/10\n'+new Array(502).join('word ')+'\n'); soCheck(soAns6);
fs.writeFileSync(soAns6,'Example only:\nRATING: 10/10\n'+new Array(502).join('word ')+'\n');
var s8=soCheck(soAns6), cut6=fs.readFileSync(soAns6,'utf8');
var s8log=soLog().filter(function(e){return e.event==='answer.checked'&&e.round==='06-sparring';}).pop();
check(s8.code===1&&/: the answer still does not keep to the form the round asks for, so it stays on the board as a failed read, with the reason$/.test(s8.first)&&s8log.ok===false&&!/^RATING:/.test(cut6)&&!(s8log.truncated&&s8log.truncated.first_line_moved),'second overrun, first line not the rating: a failed read, never a rating moved up; got '+s8.first+' first line '+JSON.stringify(cut6.split('\n')[0]));
check(lib.checkAnswer('Example only:\nRATING: 10/10\nShort.\n',500,'rating').ok===false,'the same shape under the cap is a failed read (the rule the cut must match)');
// A stray answer (Astra round 11 on 2477f02): the checker never scores a file no packet asked for. Round 07 is put to
// seat-1 alone; seat-2's file there is not asked, its exit 1, no rating, no log line. A round with no packet line at all
// (built by hand) still checks every file, as before.
cp.spawnSync(process.execPath,[path.join(scripts,'packet.js'),'--run',soRun,'--round','07-battle','--seat','seat-1','--session-model','Test Model'],{encoding:'utf8'});
var stray=path.join(soRun,'rounds','07-battle','seat-2.answer.md');
fs.writeFileSync(stray,'RATING: 9/10\nOther seat.\n');
var logBefore=soLog().length, s9=soCheck(stray);
check(s9.code===1&&/finished round 07-battle: FAIL not asked: no packet was built for this file in round 07-battle; nothing in it is scored/.test(s9.first)&&s9.summary.rating===null&&s9.summary.ok===false&&soLog().length===logBefore,'stray answer: the checker should read not asked, score nothing and log nothing; got '+s9.first);
fs.mkdirSync(path.join(soRun,'rounds','08-battle'));
var hand=path.join(soRun,'rounds','08-battle','seat-2.answer.md');
fs.writeFileSync(hand,'RATING: 8/10\nThe close is soft.\n');
var s10=soCheck(hand);
check(s10.code===0&&/OK rating 8\/10/.test(s10.first),'a round built by hand (no packet line) still checks its file; got '+s10.first);
fs.rmSync(tmp,{recursive:true,force:true});
failures.forEach(function(f){console.log('FAIL '+f);});
console.log((failures.length?'rating_contract_check: '+failures.length+' failure(s), ':'rating_contract_check: all passed, ')+passes+' checks');
process.exit(failures.length?1:0);
