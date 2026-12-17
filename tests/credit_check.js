// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// credit_check.js: the credit reader in one form, every reproduction of the seventh recheck a case, and the
// properties a credit holds across combinations. A credit is one line of the seat's own: the label MOVED BY in
// capitals, the reference in square brackets, a colon, then the words between double quote marks with nothing
// after them but a full stop, under an optional list mark and an optional ** or __ around the whole line.
//
// What it pins, in process, on lib.checkAnswer, lib.checkFlip, lib.canonMatch, lib.verdictLine and lib.pageText:
//   - the recheck's reproductions, each by its own words: a measurement's unit at the end and beside emphasis,
//     a range read as a sign, the literal characters of code, the sentence shown for the occurrence verified,
//     quoted evidence beside a sound rerating, a verdict between two inch marks, an example in a fence, an
//     indented block or a list, a rewrite's delimiters shown in fences, the numeric boundaries, the end of a
//     long quote in its excerpt, a quoted word that opens on Stand, twenty-one credits, the board's minus sign,
//     a template inside a template and an inline fragment; the two outside probes' rows of this cure;
//   - the send-back: a changed rating's credit outside the one form fails the first check with the line to write,
//     a retry in the form is a valid change, and a second miss is accepted with a note and reads INVALID, with the
//     reason on the board, through the real check-answer.js, check-flip.js and render-board.js;
//   - the properties: a credit whose unit, sign, identifier or code character changed is no credit; emphasis on
//     other words moves nothing; an example supplies no credit; the words of a verified credit are never the
//     seat's verdict; two hundred distinct credits are judged at once.
// Run from the repository root: node tests/credit_check.js [scripts folder], exit 0 on pass, 1 on any failure.
'use strict';
var path=require('path');
var lib=require(path.resolve(process.argv[2]||path.join(__dirname,'..','plugins','combat-writing','scripts'),'lib.js'));
var failures=0, checks=0;
function check(ok,msg){ checks++; if(!ok){ failures++; console.log('FAIL '+msg); } }
function ch(n){ return String.fromCodePoint(n); }

var A={id:'seat-1',model:'Test Alpha',company:'Anthropic'}, B={id:'seat-2',model:'Beacon',company:'Anthropic'}, C={id:'seat-3',model:'Cedar',company:'Anthropic'};
var LACKS='The draft lacks a time.';
function reader(rating,answer,crew){ return 'RATING: '+rating+'/10\n\nAnswer\n\n'+answer+'\n\nTo the crew\n\n'+crew+'\n'; }
function passages(two,three){ var p=[{ref:'2A',pass:'answer',seat:B,text:'RATING: 6/10\n\n'+two+'\n'}]; if(three!==undefined)p.push({ref:'3A',pass:'answer',seat:C,text:'RATING: 6/10\n\n'+three+'\n'}); return p; }
function mb(ref,words){ return 'MOVED BY ['+ref+']: "'+words+'"'; }
// The answer checked and the change judged, as check-answer.js and check-flip.js do.
function judge(text,pas,was){
  var a=lib.checkAnswer(text,600,'rating',{sections:true,passages:pas});
  var f=lib.checkFlip(text,A,'RATING: '+(was||8)+'/10\n\nIt works.\n',pas,null);
  return {ok:a.ok,why:(a.reasons||[]).join('; '),status:f.status,reason:f.reason||'',credits:f.credits||[],cited:f.cited};
}
function credit(two,words,three,rating){ return judge(reader(rating||6,'The request is incomplete.',mb('2A',words)),passages(two,three)); }
function show(j){ return j.status+(j.reason?' ('+j.reason+')':'')+(j.ok?'':' / read failed: '+j.why); }

// 1. A measurement keeps its unit, at a sentence's end and beside emphasis.
var feet=credit('The gap is 5\'.','The gap is 5".','The gap is 5".');
check(feet.ok&&feet.status==='flip-invalid','a measurement at the end: inches credited to a passage in feet are no credit; got '+show(feet));
check(lib.normalizeQuote('The gap is 5\'.')!==lib.normalizeQuote('The gap is 5".'),'a measurement at the end: feet and inches stay apart in the normal form');
check(lib.canonMatch('The gap is 5".','The gap is 5\'.').status!=='matches','a measurement at the end: a page in feet does not match a canon in inches');
var emph=credit('Use **5**\' panels here.','Use **5**" panels here.','Use **5**" panels here.');
check(emph.ok&&emph.status==='flip-invalid','a measurement beside emphasis: inches credited to feet are no credit; got '+show(emph));
check(lib.canonMatch('Use **5**" panels here.','Use **5**\' panels here.').status!=='matches','a measurement beside emphasis: a page in feet does not match a canon in inches');

// 2. A range is never a sign.
var range=credit('We expect 5%-10% growth this year.','-10% growth this year.','-10% growth this year.');
check(range.status==='flip-invalid','a range: "-10%" out of "5%-10%" is no credit; got '+show(range));
check(lib.canonMatch('-10% growth this year.','We expect 5%-10% growth this year.').status!=='matches','a range: a page with "5%-10%" does not match a canon of "-10%"');

// 3. The literal characters of code are kept.
var sql=credit('Use `\'name\'` in SQL.','Use `"name"` in SQL.','Use `"name"` in SQL.');
check(sql.status==='flip-invalid','code: a double mark for a single one inside a code span is no credit; got '+show(sql));
check(lib.canonMatch('Use `"name"` in SQL.','Use `\'name\'` in SQL.').status!=='matches','code: the shipped page with the other mark does not match');
var json=credit('Use `\\"` in JSON strings.','Use `"` in JSON strings.','Use `"` in JSON strings.');
check(json.status==='flip-invalid','code: an escape dropped inside a code span is no credit; got '+show(json));

// 4. The sentence shown is the occurrence verified, whatever the emphasis before it.
['Check **case**, **spacing**, **punctuation** and **spelling**. Never use userid here. Use userid here.','Check case, spacing, punctuation and spelling. Never use userid here. Use userid here.'].forEach(function(p,i){
  var j=credit(p,'Use userid here.');
  check(j.status==='flip-valid'&&j.credits.length===1&&j.credits[0].source==='Use userid here.','the sentence shown, '+(i?'no emphasis':'emphasis before it')+': "Use userid here.", never the sentence that denies it; got '+show(j)+' '+JSON.stringify(j.credits.map(function(c){ return c.source; })));
});

// 5. Quoted evidence in the seat's prose is no verdict of its own, beside a sound credit.
var BUTTON='The button says **"ready to send"** without a date.';
var bq=judge(reader(6,'The request is incomplete.\n\nBeacon wrote "'+BUTTON+'"',mb('2A',BUTTON)),passages(BUTTON));
check(bq.ok&&bq.status==='flip-valid','quoted evidence: the passage quoted in prose and credited is no verdict; got '+show(bq));
['Beacon wrote "The label is 5" wide and ready to send."','The heading reads '+ch(0x2018)+'it'+ch(0x2019)+'s ready to send'+ch(0x2019)+' but the address is missing.','The heading reads '+ch(0xAB)+'ready to send'+ch(0xBB)+' without a date.','The heading reads `ready to send` without a date.','The heading reads "ready to\nsend" without a date.','The heading reads '+ch(0x201C)+'ready to send'+ch(0x201D)+' without a date.'].forEach(function(prose){
  var j=judge(reader(6,'The request is incomplete.\n\n'+prose,mb('2A',LACKS)),passages(LACKS));
  check(j.ok&&j.status==='flip-valid','quoted evidence, '+JSON.stringify(prose)+': a sound read and a valid change; got '+show(j));
});

// 6. A verdict between two inch marks is the seat's own.
var inch=judge(reader(6,'The label is 5" wide. It ships as it is. The box is 8" wide.',mb('2A',LACKS)),passages(LACKS));
check(!inch.ok&&/ships as it is/.test(inch.why),'two inch marks: the verdict between them is read and fails a 6; got '+show(inch));

// 7. An example supplies no credit: a fence inside a fence, an indented block, a fence in a list.
var ex=judge(reader(6,'The request is incomplete.','~~~markdown\n```\n'+mb('2A','A date is missing.')+'\n```\n~~~\n'+mb('3A','The price is wrong.')),passages('A date is missing.','The price is wrong.'));
check(ex.status==='flip-valid'&&ex.cited==='seat-3'&&ex.credits.length===1&&ex.credits[0].ref==='3A','an example in a fence: the one credit is the line after it; got '+show(ex)+' '+JSON.stringify(ex.credits.map(function(c){ return c.ref; })));
[['four backticks around three','````\n```\n'+mb('2A','A date is missing.')+'\n```\n````'],['tildes around backticks','~~~\n```\n'+mb('2A','A date is missing.')+'\n```\n~~~'],['an indented block','Like this:\n\n    '+mb('2A','A date is missing.')],['a fence in a list','- An example:\n  ```\n  '+mb('2A','A date is missing.')+'\n  ```'],['three backticks','```\n'+mb('2A','A date is missing.')+'\n```'],['tildes','~~~\n'+mb('2A','A date is missing.')+'\n~~~']].forEach(function(c){
  var j=judge(reader(6,'The request is incomplete.',c[1]),passages('A date is missing.'));
  check(j.status==='flip-invalid'&&/no MOVED BY line/.test(j.reason),'an example, '+c[0]+': supplies no credit; got '+show(j));
});

// 8. A rewrite's delimiters shown in fences are examples, and the credit between them is the seat's.
var rwx=judge(reader(6,'The request is incomplete.','~~~\n=== REWRITE BEGIN ===\n~~~\n'+mb('2A',LACKS)+'\n~~~\n=== REWRITE END ===\n~~~'),passages(LACKS));
check(rwx.ok&&rwx.status==='flip-valid','a rewrite\'s delimiters in fences: the credit between them stands; got '+show(rwx));

// 9. A number is whole: its sign, its second end, its unit and its group mark.
[['We expect -10'+ch(0x2013)+'-5 today.','We expect -10'],['Allow 5\''+ch(0x2013)+'10\' for clearance.','10\' for clearance.'],['We expect 5'+ch(0xB0)+'C'+ch(0x2013)+'10'+ch(0xB0)+'C today at noon.','10'+ch(0xB0)+'C today at noon.'],['We need 10kg'+ch(0x2013)+'20kg per box.','20kg per box.'],['Allow 1'+ch(0x202F)+'250 per day.','250 per day.'],['The limit is 30'+ch(0xB0)+'C.','The limit is 30'+ch(0xB0)]].forEach(function(c){
  var j=credit(c[0],c[1]);
  check(j.status==='flip-invalid','a number is whole: '+JSON.stringify(c[1])+' out of '+JSON.stringify(c[0])+' is no credit; got '+show(j));
  check(lib.canonMatch(c[1],c[0]).status!=='matches','a number is whole: the page '+JSON.stringify(c[0])+' does not match the canon '+JSON.stringify(c[1]));
});

// 10. The excerpt keeps a long quote's end when the quote fits.
var INTRO='In the second paragraph of the reply, after the greeting and the two lines that thank the reader, the writer says ';
var LONGQ='that the team will publish the full report on the first of the month and that every figure in it was checked twice over, with the tables in the appendix, all the names and dates are correct, but only with written permission';
var lq=credit(INTRO+LONGQ+'.',LONGQ+'.');
var src=lq.credits[0]&&lq.credits[0].source||'';
check(LONGQ.length===223&&lq.status==='flip-valid'&&/but only with written permission\.$/.test(src)&&src.length<=281,'the excerpt: a 223-character quote keeps its end; got '+show(lq)+' '+JSON.stringify(src.slice(-60)));

// 11. A word that opens on Stand inside a quotation is no declaration.
var st=lib.checkFlip(reader(8,'The headline reads '+ch(0x201C)+'Stand by your claim.'+ch(0x201D),'Nothing more to the crew.'),A,'RATING: 8/10\n\nIt works.\n',passages(LACKS),null);
check(st.status==='held','Stand in a quotation: a held rating that never says Stand is held; got '+st.status);

// 12. Twenty-one credits, the last with a verdict inside its words, under a 6.
var many=[], lines=[];
for(var k=1;k<=20;k++){ many.push('Point '+k+' needs a date and an owner.'); lines.push(mb('2A','Point '+k+' needs a date and an owner.')); }
many.push('The label is 5" wide and ready to send.'); lines.push(mb('2A','The label is 5" wide and ready to send.'));
var tw=judge(reader(6,'The request is incomplete.',lines.join('\n')),passages(many.join(' ')));
check(tw.ok&&tw.status==='flip-valid'&&tw.credits.length===21,'twenty-one credits: a sound read, each credit valid; got '+show(tw)+' x'+tw.credits.length);

// 13. Outside the reader: the board's verdict keeps a sign, and the page's text drops what a browser never shows.
check(lib.verdictLine('RATING: 6/10\n\nAnswer\n\n-10% is the right figure.\n','rating')==='-10% is the right figure.','the board: the framed verdict keeps a leading minus');
check(lib.verdictLine('RATING: 6/10\n\n- The note works.\n','rating')==='The note works.'&&lib.verdictLine('RATING: 6/10\n\n## The ask is late.\n','rating')==='The ask is late.','the board: a list mark and a heading mark still go');
var tpl='<p>Cancelled.</p>\n<template><template>Menu</template>Launch at noon.</template>';
check(lib.canonMatch('Launch at noon.',lib.pageText(tpl).text).status==='not-found','the page: words inside a template inside a template are not on the page');
var frag='<a href="#" title="Launch at noon.">Cancelled.</a>';
check(lib.pageText(frag).kind==='html'&&lib.canonMatch('Launch at noon.',lib.pageText(frag).text).status==='not-found','the page: an inline fragment is markup, and an attribute is not its text');

// 14. The outside probe of this cure: a piece of a quantity that keeps its mark, a group space, an escape, a low or a
// single guillemet quotation, and three edges of the framed verdict.
[['Lift the rate to 5-10 this quarter now.','rate to 5-'],['Lift the rate to 5%-10% this quarter now.','%-10% this quarter'],['Lift the rate to 10kg-20kg this quarter now.','rate to 10kg-'],['Lift the rate to -10'+ch(0x2013)+'-5 this quarter now.',ch(0x2013)+'-5 this quarter'],['Lift the rate to 3/4 this quarter now.','rate to 3/'],['Lift the rate to 6\'2" this quarter now.','rate to 6\''],['Lift the rate to 40'+ch(0xB0)+'C this quarter now.','C this quarter']].forEach(function(c){
  check(credit(c[0],c[1]).status==='flip-invalid','a piece of a quantity with its mark: '+JSON.stringify(c[1])+' out of '+JSON.stringify(c[0])+' is no credit');
});
[['Lift the rate to 1'+ch(0x202F)+'000 this quarter now.','rate to 1'+ch(0x202F)+'000 this quarter'],['Lift the rate to 1'+ch(0xA0)+'000 this quarter now.','rate to 1'+ch(0xA0)+'000 this quarter'],['Keep the 5\\% cut in place.','Keep the 5\\% cut'],['Keep the \\#1 rule here.','Keep the \\#1 rule']].forEach(function(c){
  check(credit(c[0],c[1]).status==='flip-valid','the words as written: '+JSON.stringify(c[1])+' out of '+JSON.stringify(c[0])+' is a credit');
});
// The named loss of exact or refuse: an escape the seat left out is another character.
[['Keep the 5\\% cut in place.','Keep the 5% cut'],['Keep the \\#1 rule here.','Keep the #1 rule']].forEach(function(c){
  check(credit(c[0],c[1]).status==='flip-invalid','exact or refuse: '+JSON.stringify(c[1])+' out of '+JSON.stringify(c[0])+' is no credit');
});
[ch(0x201E)+'It ships as it is.'+ch(0x201C),ch(0x201E)+'It ships as it is.'+ch(0x201D),ch(0x2039)+'It ships as it is.'+ch(0x203A)].forEach(function(q){
  var j=judge(reader(6,'Seat two wrote '+q+' I disagree; the ask is late.',mb('2A',LACKS)),passages(LACKS));
  check(j.ok,'a quotation in '+JSON.stringify(q.charAt(0))+' marks is no verdict of the seat\'s; got '+show(j));
});
check(lib.verdictLine('RATING: 6/10\n\n>5 users said so.\n','rating')==='>5 users said so.'&&lib.verdictLine('RATING: 6/10\n\n- - -\nIt needs work.\n','rating')==='It needs work.'&&lib.verdictLine('RATING: 6/10\n\n    indented code\n\nIt needs work.\n','rating')==='It needs work.','the board: ">" with no space is text, a spaced rule is a rule, an indented block is no verdict');

// 15. A credit outside the one form is sent back once with the line to write, and only a second miss is INVALID.
var suggest=lib.creditSuggestion||function(){ return ''; };
var bad='MOVED BY (2A) - '+ch(0x201C)+LACKS+ch(0x201D), first=lib.checkAnswer(reader(6,'The request is incomplete.',bad),600,'rating',{sections:true,passages:passages(LACKS),was:8});
check(!first.ok&&(first.credit_reasons||[]).length===1&&first.credit_reasons[0].indexOf('write that line as MOVED BY [2A]: "'+LACKS+'" and nothing else on it')>=0,'the send-back: a changed rating\'s credit outside the form fails the first check with the line to write; got '+JSON.stringify(first.reasons));
check(lib.checkAnswer(reader(8,'The note works.',bad),600,'rating',{sections:true,passages:passages(LACKS),was:8}).ok&&lib.checkAnswer(reader(6,'The request is incomplete.',bad),600,'rating',{sections:true,passages:passages(LACKS),was:null}).ok,'the send-back: none for a held rating or a first one');
[['**MOVED BY:** [2A] "'+LACKS+'"','2A'],['MOVED BY 2a: '+LACKS,'2A'],['`MOVED BY [2A]: "'+LACKS+'"`','2A'],['MOVED BY [Passage 2A]: \''+LACKS+'\'','2A'],['Moved by [2A]: '+LACKS,'2A'],['MOVED BY [0002A]: `'+LACKS+'`','2A']].forEach(function(c){
  check(suggest(c[0])==='MOVED BY ['+c[1]+']: "'+LACKS+'"'&&(lib.movedByOf(suggest(c[0]))||{}).ok,'the line to write for '+JSON.stringify(c[0])+' is in the one form; got '+suggest(c[0]));
});
check(/^MOVED BY \[<the reference printed over that passage, such as 2A>\]: "The draft lacks a time\."$/.test(suggest('MOVED BY seat-2: "'+LACKS+'"')),'the line to write: a reference that cannot be read is named as a place to fill');
// Through the scripts: check-answer.js twice, check-flip.js, the board.
(function(){
  var fs=require('fs'), os=require('os'), cp=require('child_process'), scripts=path.dirname(require.resolve(path.resolve(process.argv[2]||path.join(__dirname,'..','plugins','combat-writing','scripts'),'lib.js')));
  if(!lib.creditSuggestion)return check(false,'the send-back: lib.creditSuggestion is missing');
  var proj, run, R1='01-battle', R2='02-battle', d1, d2, f, projs=[];
  function node(s,a){ return cp.spawnSync(process.execPath,[path.join(scripts,s)].concat(a),{cwd:proj,encoding:'utf8'}); }
  // One fresh run to round two's packet for seat-1, so each case counts its own checks from the first.
  function fresh(){
  proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-credit-')); projs.push(proj);
  fs.writeFileSync(path.join(proj,'draft.md'),'Hi Dana, can we meet on Friday about the rye order?\n');
  fs.writeFileSync(path.join(proj,'sn.md'),'Is the ask clear?\n');
  run=node('new-run.js',['--draft','draft.md','--no-brief','--stage','battle','--name','credit','--model','Test Alpha']).stdout.trim();
  d1=path.join(run,'rounds',R1); d2=path.join(run,'rounds',R2); f=path.join(d2,'seat-1.answer.md');
  ['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',run,'--round',R1,'--seat',s,'--sn','sn.md','--rerate']); });
  fs.writeFileSync(path.join(d1,'seat-1.answer.md'),'RATING: 8/10\n\nAnswer\n\nThe ask is clear and it works as it stands.\n\nTo the crew\n\nNothing more.\n');
  fs.writeFileSync(path.join(d1,'seat-2.answer.md'),'RATING: 4/10\n\nAnswer\n\nThe ask is not clear yet. '+LACKS+'\n\nTo the crew\n\nNothing more.\n');
  ['seat-1','seat-2'].forEach(function(s){ node('check-answer.js',[path.join(d1,s+'.answer.md'),'--run',run]); });
  ['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',run,'--round',R1,'--seat',s,'--crew']); });
  ['seat-1','seat-2'].forEach(function(s){ fs.writeFileSync(path.join(d1,s+'.crew.answer.md'),'I hold my read.\n'); node('check-answer.js',[path.join(d1,s+'.crew.answer.md'),'--run',run]); });
  node('packet.js',['--run',run,'--round',R2,'--seat','seat-1','--rerate']);
  }
  var body=reader(6,'The ask is not clear as it stands.',bad);
  // Case one: the first check fails, the retry writes the line.
  fresh();
  fs.writeFileSync(f,body);
  var c1=node('check-answer.js',[f,'--run',run]), fl1=node('check-flip.js',['--run',run,'--round',R2,'--seat','seat-1']);
  check(c1.status===1&&c1.stdout.split('\n')[0].indexOf('write that line as MOVED BY [2A]: "'+LACKS+'" and nothing else on it')>=0,'the send-back, through the scripts: the first check fails with the line to write; got '+c1.stdout.split('\n')[0]);
  check(/^FAILED READ: /.test(fl1.stdout),'the send-back: before the retry the change is no flip yet, a failed read; got '+fl1.stdout.split('\n')[0]);
  // A retry that writes the line: a valid change.
  fs.writeFileSync(f,reader(6,'The ask is not clear as it stands.',mb('2A',LACKS)));
  var c2=node('check-answer.js',[f,'--run',run]), fl2=node('check-flip.js',['--run',run,'--round',R2,'--seat','seat-1']);
  check(c2.status===0&&fl2.status===0&&/^FLIP 8 to 6, valid/.test(fl2.stdout),'the send-back: a retry in the one form is a valid change; got '+c2.stdout.split('\n')[0]+' / '+fl2.stdout.split('\n')[0]);
  // Case two, a fresh run with exactly two attempts: the first fails with the line to write, the retry is still outside
  // the form, and that second check accepts it with a note, the change INVALID with its reason, the reason on the board.
  fresh();
  fs.writeFileSync(f,body);
  var c0=node('check-answer.js',[f,'--run',run]);
  fs.writeFileSync(f,body);
  var c3=node('check-answer.js',[f,'--run',run]), fl3=node('check-flip.js',['--run',run,'--round',R2,'--seat','seat-1']);
  var checks=fs.readFileSync(path.join(run,'log.jsonl'),'utf8').split('\n').filter(function(l){ return /"answer\.checked"/.test(l)&&l.indexOf('02-battle')>=0&&l.indexOf('seat-1.answer.md')>=0; }).length;
  check(c0.status===1&&checks===2,'the second miss is the second check of the answer: two checks logged, the first failed; got '+checks+' checks, first exit '+c0.status);
  check(c3.status===0&&/accepted with a credit outside the one form on the second check, the change INVALID/.test(c3.stdout),'the second miss: the read is accepted with a note; got '+c3.stdout.split('\n')[0]);
  check(fl3.status===1&&fl3.stdout.split('\n')[0]==='FLIP 8 to 6, INVALID: line 9 '+lib.CREDIT_FORM,'the second miss: the change reads INVALID with the reason; got '+fl3.stdout.split('\n')[0]);
  node('render-board.js',['--run',run]);
  var board=fs.readFileSync(path.join(run,'board.html'),'utf8');
  check(/flip from 8, INVALID/.test(board)&&board.indexOf('<span class="flip-why">line 9 '+lib.CREDIT_FORM+'</span>')>=0,'the second miss: the board shows INVALID with the reason');
  // The ninth recheck, through the scripts. Case three: a credit in the one form whose words its passage does not hold
  // is sent back once; the second check keeps the read with a note and the change reads INVALID.
  fresh();
  var wrongWords=reader(6,'The ask is not clear as it stands.',mb('2A','The address is missing from it.'));
  fs.writeFileSync(f,wrongWords);
  var w1=node('check-answer.js',[f,'--run',run]);
  fs.writeFileSync(f,wrongWords);
  var w2=node('check-answer.js',[f,'--run',run]), wf=node('check-flip.js',['--run',run,'--round',R2,'--seat','seat-1']);
  check(w1.status===1&&/not in that passage word for word; copy them from that passage/.test(w1.stdout)&&w1.stdout.indexOf('address')<0,'the ninth recheck, through the scripts: wrong words in form are sent back once, with no word of the answer; got '+w1.stdout.split('\n')[0]);
  check(w2.status===0&&/accepted with a credit outside the one form on the second check, the change INVALID|on the second check/.test(w2.stdout)&&wf.status===1&&/^FLIP 8 to 6, INVALID: the words after \[2A\]/.test(wf.stdout),'the ninth recheck: the second miss keeps the read and the change is INVALID; got '+w2.stdout.split('\n')[0]+' / '+wf.stdout.split('\n')[0]);
  // Case four: the first answer sent back for its credit, the retry over the cap: cut on a second answer, not a second
  // overrun, in the log, on the terminal and in the record.
  fresh();
  fs.writeFileSync(f,body);
  node('check-answer.js',[f,'--run',run]);
  fs.writeFileSync(f,reader(6,'The ask is not clear as it stands. '+Array(130).join('We still need the date. '),mb('2A',LACKS)));
  var o2=node('check-answer.js',[f,'--run',run]);
  var cutLine=fs.readFileSync(path.join(run,'log.jsonl'),'utf8').split('\n').filter(function(l){ return /"answer\.checked"/.test(l)&&/"truncated":\{/.test(l); }).map(JSON.parse)[0];
  node('render-record.js',['--run',run]);
  var rec=fs.readFileSync(path.join(run,'record.md'),'utf8');
  check(!!cutLine&&cutLine.truncated.after==='other'&&/on the second answer \(its first was sent back for another reason\)/.test(o2.stdout)&&/on the seat's second answer \(its first was sent back for another reason\)/.test(rec)&&rec.indexOf('second overrun')<0,'the ninth recheck: a cut after a non-overrun first failure is no second overrun; got '+(cutLine?JSON.stringify(cutLine.truncated):'no cut')+' / '+o2.stdout.split('\n')[0]);
  projs.forEach(function(p){ fs.rmSync(p,{recursive:true,force:true}); });
})();

// 16. The second outside probe of this cure: a cut on a currency sign, a plus, a power, a slash or a split unit, a
// spaced range or unit; a sentence in a script with no spaces; words cut across an emphasis edge; a quotation in
// low, corner or reversed marks or broken across two lines; the line to write for odd brackets, an arrow, a joined
// label and quote marks of other kinds; a numbered list mark and an indented block inside the Answer section.
var PRE='The quick reader saw ', POST=' in the second paragraph today.';
[['$5'+ch(0x2013)+'$10','The quick reader saw $5'+ch(0x2013)+'$'],['$1,250.00','The quick reader saw $'+'1,250'],['+3','The quick reader saw +'],['10^6','The quick reader saw 10^'],['40 '+ch(0xB0)+'C','The quick reader saw 40 '+ch(0xB0)],['40 '+ch(0xB0)+'C','The quick reader saw 40'],['40 '+ch(0xB0)+'C','C in the second paragraph today'],['100km/h','The quick reader saw 100km/'],['100km/h','h in the second paragraph today'],['5 - 10','The quick reader saw 5'],['5 '+ch(0x2013)+' 10','10 in the second paragraph today'],['50 %','The quick reader saw 50'],['5% - 10%','10% in the second paragraph today']].forEach(function(c){
  check(credit(PRE+c[0]+POST,c[1]).status==='flip-invalid','the second probe, a quantity cut: '+JSON.stringify(c[1])+' out of '+JSON.stringify(c[0])+' is no credit');
});
[['The **second paragraph** is where the ask hides.','**second paragraph** is where the ask'],['The *real* ask hides from view here.','*real* ask hides from view']].forEach(function(c){
  check(credit(c[0],c[1]).status==='flip-valid','the second probe, a true credit: '+JSON.stringify(c[1])+' out of '+JSON.stringify(c[0])+' stands');
});
// The named loss of exact or refuse: a cut across an emphasis mark, a number straight after another across a space.
[['2026-11-04 weak here 16:9 '+ch(0x2014)+' 12.5% 14:00'+ch(0x2013)+'15:00 up move.','weak here 16:9'],['The quick reader saw 20 kg in the second paragraph today.','kg in the second paragraph today'],['Raise it from 5 to 10 in the second paragraph today.','10 in the second paragraph today'],['Raise it from 5 to 10 in the second paragraph today.','Raise it from 5 to'],['The quick reader saw 100 km/h in the second paragraph today.','The quick reader saw 100 km/'],['The quick reader saw 100 km/h in the second paragraph today.','h in the second paragraph today'],['The **second paragraph** is where the ask hides.','second paragraph** is where the ask'],['The *real* ask hides from view here.','real* ask hides from view'],['See https://example.com/p?a=1 '+ch(0x2212)+'7% growth 2.5 kg ask growth.',ch(0x2212)+'7% growth 2.5 kg']].forEach(function(c){
  check(credit(c[0],c[1]).status==='flip-invalid','exact or refuse: '+JSON.stringify(c[1])+' out of '+JSON.stringify(c[0])+' is no credit');
});
var JA=String.fromCodePoint.apply(null,[0x6700,0x521D,0x306E,0x6BB5,0x843D,0x304C,0x9577,0x3059,0x304E,0x3066,0x4F9D,0x983C,0x304C,0x9045,0x3059,0x304E,0x308B,0x3002]);
check(credit(JA,JA).status==='flip-valid','the second probe: a whole sentence in a script with no spaces is long enough');
[[0x300C,0x300D],[0x300E,0x300F],[0x201A,0x2018],[0xBB,0xAB]].forEach(function(m){
  var j=judge(reader(6,'Seat two wrote '+ch(m[0])+'It ships as it is.'+ch(m[1])+' I disagree; the ask is late.',mb('2A',LACKS)),passages(LACKS));
  check(j.ok,'the second probe: a quotation in U+'+m[0].toString(16)+' marks is no verdict of the seat\'s; got '+show(j));
});
var broken=judge(reader(6,'The writer says '+ch(0x201C)+'It ships\nas it is.'+ch(0x201D)+' and I disagree.',mb('2A',LACKS)),passages(LACKS));
check(broken.ok,'the second probe: a curly quotation broken across two lines is no verdict of the seat\'s; got '+show(broken));
var T='the ask comes too late';
['MOVED BY [2A] ("'+T+'")','MOVED BY [2A] '+ch(0x2192)+' "'+T+'"','MOVED BY '+ch(0x3010)+'2A'+ch(0x3011)+': "'+T+'"','MOVED BY '+ch(0xFF3B)+'2A'+ch(0xFF3D)+': "'+T+'"','MOVED-BY [2A]: "'+T+'"','MOVEDBY [2A]: "'+T+'"','MOVED BY [2A]: '+ch(0x300C)+T+ch(0x300D),'MOVED BY [2A]: <q>'+T+'</q>','MOVED BY [2A]: \\"'+T+'\\"','MOVED BY [2A]: \'\''+T+'\'\''].forEach(function(l){
  check(suggest(l)==='MOVED BY [2A]: "'+T+'"','the second probe, the line to write for '+JSON.stringify(l)+'; got '+suggest(l));
});
check(lib.verdictLine('RATING: 6/10\n\n1. The ask is late.\n','rating')==='The ask is late.'&&lib.verdictLine('RATING: 6/10\n\n1) The ask is late.\n','rating')==='The ask is late.'&&lib.verdictLine('RATING: 6/10\n\nAnswer\n\n    indented code\n    more\n\nThe ask is late.\n\nTo the crew\n\nNone.\n','rating')==='The ask is late.'&&lib.verdictLine('RATING: 6/10\n\n<!-- note -->\n\nThe ask is late.\n','rating')==='The ask is late.','the second probe: a numbered list mark goes; an indented block inside the Answer section and a comment line are no verdict');

// 17. The eighth recheck: exact or refuse. A credit stands only on the passage's own characters (no emphasis dropped
// to make a match, no first letter in the other case, code's spaces and an escaped mark kept); a cut beside a number
// across a space, a sign, a unit or a range mark, or inside a hyphenated word, is refused; the seat's own words are
// read once (a quotation across lines, an example in a quotation, a comment or a quote's next line is no line of
// its own); the board frames the seat's own words as written; the page's text drops what a browser never shows.
var Q8=[
  ['Use `SELECT id` here.','Use `SELECT _id` here.','an identifier that differs by an underscore'],
  ['Keep the token private.','Keep the _token private.','a word that differs by an underscore'],
  ['mW per channel is enough.','MW per channel is enough.','a unit that differs by its first letter\'s case'],
  ['Match `a b` exactly.','Match `a  b` exactly.','code that differs by a space'],
  ['Match `a b` exactly.','Match `a\tb` exactly.','code that differs by a tab'],
  ['Use \\*foo\\* as written.','Use foo as written.','escaped marks read as emphasis'],
  ['Use \\\\server\\share for backups.','Use \\server\\share for backups.','an escaped backslash in a path']
];
Q8.forEach(function(c){
  var j=credit(c[0],c[1],c[1]);
  check(j.status==='flip-invalid','the eighth recheck, '+c[2]+': '+JSON.stringify(c[1])+' credited to '+JSON.stringify(c[0])+' is no credit; got '+show(j));
});
['Use \\*foo\\* as written.','Use \\\\server\\share for backups.'].forEach(function(page,k){
  check(lib.canonMatch(Q8[5+k][1],page).status!=='matches','the eighth recheck, the shipped check: '+JSON.stringify(Q8[5+k][1])+' is not in '+JSON.stringify(page));
});
var self2=credit('Use `a  b` as written.','Use `a  b` as written.');
check(self2.status==='flip-valid'&&self2.credits[0].source==='Use `a  b` as written.','the eighth recheck: code\'s two spaces stand in the credit and in the sentence shown; got '+show(self2)+' '+(self2.credits[0]&&self2.credits[0].source));
[['We expect 5% -10% growth this year.','-10% growth this year.'],['Our growth is '+ch(0x2212)+' 10% this year.','10% this year.'],['We bought 10 kg'+ch(0x2013)+'20 kg per box.','20 kg per box.'],['The growth rate is 10 % - 20 % this month.','20 % this month.'],['Pay 1 250 per day.','250 per day.'],['Price is $ 25 per day.','25 per day.'],['The limit is 5 kg.','The limit is 5'],['Allow 5\' 10" per row.','10" per row.'],['The tag reads '+ch(0x201C)+'size 2'+ch(0x201D)+'. The plate is 5" wide.','The plate is 5'],['Choose a non-refundable rate today.','refundable rate today.']].forEach(function(c){
  var j=credit(c[0],c[1],c[1]);
  check(j.status==='flip-invalid','the eighth recheck, a cut beside a number or inside a word: '+JSON.stringify(c[1])+' out of '+JSON.stringify(c[0])+' is no credit; got '+show(j));
  check(lib.canonMatch(c[1],c[0]).status!=='matches','the eighth recheck, the shipped check: '+JSON.stringify(c[1])+' is not found in '+JSON.stringify(c[0]));
});
var titled=credit(ch(0x201C)+'We need 5'+ch(0x201D)+' is the title.','We need 5');
check(titled.status==='flip-valid','the eighth recheck: words quoted whole at the passage\'s start stand; got '+show(titled));
var wrapped=credit('Do not\nsend the email today.','send the email today.');
check(wrapped.status==='flip-valid'&&wrapped.credits[0].source==='Do not send the email today.','the eighth recheck: a soft line break is no sentence end in the sentence shown; got '+(wrapped.credits[0]&&wrapped.credits[0].source));
function rated(rating,answer,crew,pas){ return lib.checkAnswer(reader(rating,answer,crew),600,'rating',{sections:true,passages:pas||passages(LACKS)}).ok; }
check(rated(6,'The request is incomplete.\n\nBeacon wrote "Draft 1" and "It is ready to send in version 2".',mb('2A',LACKS)),'the eighth recheck: two quoted labels that end in digits are quoted, and the rerating stands');
check(!rated(6,'The tag says "Size 5". It ships as it is. The box says "Size 8".',mb('2A',LACKS)),'the eighth recheck: the seat\'s own verdict between two quoted labels is read');
check(rated(6,'The request is incomplete.\n\nBeacon wrote "The note\nis ready to send\nwithout edits."',mb('2A',LACKS)),'the eighth recheck: a quotation across three lines is no verdict of the seat\'s');
check(rated(6,'The heading reads \'it\'s ready to send\' without a date.',mb('2A',LACKS)),'the eighth recheck: a single-quoted quotation with a contraction inside is no verdict of the seat\'s');
check(rated(6,'The request is incomplete. Like this:\n\n    // It is ready to send.\n\nThe date is missing.',mb('2A',LACKS)),'the eighth recheck: an indented example is no verdict of the seat\'s');
[[ch(0x201C)+'Beacon wrote:\n'+mb('2A',LACKS)+'\nThat is the example.'+ch(0x201D),'a quotation across lines'],['<!-- Beacon wrote:\n'+mb('2A',LACKS)+'\nThat is the example. -->','a comment across lines'],['> Example:\n'+mb('2A',LACKS),'a quote\'s next line']].forEach(function(c){
  var j=judge(reader(6,'The request is incomplete.',c[0]+'\n\n'+mb('3A','The price is wrong.')),passages(LACKS,'The price is wrong.'));
  check(j.ok&&j.status==='flip-valid'&&j.credits.length===1&&j.credits[0].ref==='3A','the eighth recheck: an example credit inside '+c[1]+' credits nobody; got '+show(j)+' '+JSON.stringify(j.credits.map(function(x){ return x.ref; })));
});
// The send-back keeps the number: words that stand in the passage the line names are that passage's, on a second miss too.
['MOVED BY [2A]: It is ready to send.','MOVED BY [2A]: **It is ready to send.**'].forEach(function(l){
  var a=lib.checkAnswer(reader(6,'The request is incomplete.',l),600,'rating',{sections:true,passages:passages('It is ready to send.'),was:8});
  var rest=(a.reasons||[]).filter(function(x){ return (a.credit_reasons||[]).indexOf(x)<0; });
  check((a.credit_reasons||[]).length===1&&rest.length===0,'the eighth recheck: '+JSON.stringify(l)+' is sent back for its form alone, the rating kept on a second miss; got '+JSON.stringify(a.reasons));
});
[['MOVED BY 2A: _id is required here.','_id is required here.'],['MOVED BY 2A: `user_id` needs a date.','`user_id` needs a date.'],['MOVED BY 2A: "Pay 1'+ch(0x202F)+'250 per day."','Pay 1'+ch(0x202F)+'250 per day.']].forEach(function(c){
  var s=suggest(c[0]);
  check(s==='MOVED BY [2A]: "'+c[1]+'"'&&judge(reader(6,'The request is incomplete.',s),passages(c[1])).status==='flip-valid','the eighth recheck: the line to write keeps the words as copied, '+JSON.stringify(c[1])+'; got '+s);
});
['MOVED BY [2A]: "'+LACKS+'" is not what moved me','I was not MOVED BY [2A]: "'+LACKS+'"'].forEach(function(l){
  check(suggest(l)==='MOVED BY [2A]: "the words, copied from that passage"','the eighth recheck: the line to write for a denial asks for the words, never the denied ones; got '+suggest(l));
});
var mixed=lib.checkAnswer(reader(6,'The request is incomplete.','Moved by [2A] '+ch(0x2014)+' "'+LACKS+'"'),600,'rating',{sections:true,passages:passages(LACKS),was:8});
check((mixed.credit_reasons||[]).length===1,'the eighth recheck: "Moved by [2A] '+ch(0x2014)+' ..." is a credit outside the form, sent back; got '+JSON.stringify(mixed.reasons));
check(lib.movedByOf('Moved by [2A]\'s point, I lowered it.')===null,'the eighth recheck: "Moved by [2A]\'s point" stays prose');
// The board frames the seat's own words as written.
check(lib.verdictLine('RATING: 6/10\n\nAnswer\n\n2**10 is the correct limit.\n','rating')==='2**10 is the correct limit.','the eighth recheck, the board: a power keeps its marks; got '+lib.verdictLine('RATING: 6/10\n\nAnswer\n\n2**10 is the correct limit.\n','rating'));
check(lib.verdictLine('RATING: 6/10\n\nUse `__init__` here.\n','rating')==='Use __init__ here.','the eighth recheck, the board: an identifier in code keeps its underscores; got '+lib.verdictLine('RATING: 6/10\n\nUse `__init__` here.\n','rating'));
check(lib.verdictLine('RATING: 6/10\n\nAnswer\n\n> It ships as it is.\n\nThe date is wrong.\n','rating')==='The date is wrong.','the eighth recheck, the board: a quoted line is not the seat\'s verdict');
var fenced=reader(6,'The date is wrong.','~~~\n=== REWRITE BEGIN ===\nIt ships as it is.\n=== REWRITE END ===\n~~~\n'+mb('2A',LACKS));
check(lib.rewriteOf(fenced)===null&&lib.verdictLine(fenced,'rating')==='The date is wrong.','the eighth recheck, the board: a rewrite\'s fence shown in a code fence is no rewrite; got '+JSON.stringify(lib.rewriteOf(fenced)));
// The named loss of the ninth recheck: a letter in the other case is another word, a sentence's first capital written
// small by the quoting seat included ("Mg" is not "mg").
check(credit('First. That is a second ask here.','that is a second ask').status==='flip-invalid'&&credit('Use the Token here today.','token here today').status==='flip-invalid'&&credit('B is the unit we use.','b is the unit').status==='flip-invalid'&&credit('The rate is m per second.','The rate is M per second').status==='flip-invalid','the ninth recheck: no letter reads alike in the other case, a sentence\'s first capital included');
// The third outside probe: a credit indented under a list item or a paragraph is the seat's own; two references name
// no words; the line to write is built in one pass however long its marks run; a one-letter opener is never folded.
['- item\n\n    ','1. a\n\n    ','Para\n    '].forEach(function(lead){
  check(judge(reader(6,'The request is incomplete.',lead+mb('2A',LACKS)),passages(LACKS)).status==='flip-valid','the third probe: a credit after '+JSON.stringify(lead)+' is the seat\'s own');
});
check(suggest('MOVED BY [2A] and [3B]: "'+LACKS+'"')==='MOVED BY ['+lib.SUGGEST_REF_HOLDER+']: "'+lib.SUGGEST_WORDS_HOLDER+'"'||/^MOVED BY \[<[^>]+>\]: "<?the words, copied from that passage>?"$/.test(suggest('MOVED BY [2A] and [3B]: "'+LACKS+'"')),'the third probe: a line with two references gets both places to fill; got '+suggest('MOVED BY [2A] and [3B]: "'+LACKS+'"'));
[' ','*','`','\n'].forEach(function(x){
  var t0=process.hrtime.bigint(); suggest('MOVED BY [2A]: "'+x.repeat(200000)+'"'); var ms=Number(process.hrtime.bigint()-t0)/1e6;
  check(ms<2000,'the third probe: the line to write over 200,000 of '+JSON.stringify(x)+' took '+Math.round(ms)+' ms, the bound 2,000');
});
check(credit('One. A second ask is in the room today.','a second ask is in the room today').status==='flip-invalid','the third probe: a one-letter opener written small is another word');
// The cross-read of 19d37bb: a credit that opens inside a run of marks or after an escape is one mark short.
var BS=ch(92);
[['Use '+BS+BS+'server'+BS+'share for backups.',BS+'server'+BS+'share for backups.'],['Run cat <<EOF to start.','<EOF to start.'],['Use a && b to chain them.','& b to chain them.'],[BS+BS+'server is the backup path.',BS+'server is the backup path.'],['One here. '+BS+BS+'server is the backup path.',BS+'server is the backup path.']].concat([BS+'#',BS+'*',BS+'_',BS+'[','##','@@','~~','((','<<','&&'].map(function(m){ return [m+m.charAt(m.length-1)+'x is the backup path.',m.charAt(m.length-1)+'x is the backup path.']; })).forEach(function(c){
  check(credit(c[0],c[1]).status==='flip-invalid','the cross-read of 19d37bb: '+JSON.stringify(c[1])+' out of '+JSON.stringify(c[0])+' is one mark short, no credit');
});
check(lib.canonMatch(BS+'server'+BS+'share for backups.','Use '+BS+BS+'server'+BS+'share for backups.').status==='not-found'&&credit('Use '+BS+BS+'server'+BS+'share for backups.','Use '+BS+BS+'server'+BS+'share for backups.').status==='flip-valid'&&credit('Read "(see below) for the rest" now.','(see below) for the rest').status==='flip-valid'&&credit('Keep it so. #hash tags short.','#hash tags short.').status==='flip-valid','the cross-read of 19d37bb: the canon one mark short is not found; the whole path, a bracket after a quote mark and a mark after a space stand');
// The page's text drops what a browser never shows, and one character is decoded one way.
['<p>Cancelled.</p>\n<template><!-- </template> -->Launch at noon.</template>','<p>Cancelled.</p>\n<template><template data-icon="<b>">Menu</template>Launch at noon.</template>','<p>Cancelled.</p>\n<template><script>var s="</template>";</script>Launch at noon.</template>','<img title="Launch at noon." src="x">','<!-- Launch at noon. -->'].forEach(function(page){
  check(lib.canonMatch('Launch at noon.',lib.pageText(page).text).status!=='matches','the eighth recheck, the shipped check: no match in '+JSON.stringify(page)+'; text '+JSON.stringify(lib.pageText(page).text));
});
var ent=['&nbsp;','&#160;','&#xA0;'].map(function(e){ return lib.canonMatch('250 per day.',lib.pageText('<p>Pay 1'+e+'250 per day.</p>').text).status; });
check(ent[0]===ent[1]&&ent[1]===ent[2]&&ent[0]!=='matches','the eighth recheck, the shipped check: the three spellings of a no-break space read alike, and a group is never cut; got '+ent.join(', '));
// The retry's task may carry the check's reasons: the skills say so beside the rule that bars another seat's words.
['battle','sparring'].forEach(function(sk){
  var t=require('fs').readFileSync(path.join(__dirname,'..','plugins','combat-writing','skills',sk,'SKILL.md'),'utf8');
  check(/seat's words into the agent's task[^\n]*the check's reasons/.test(t),'the eighth recheck: the '+sk+' skill names the check\'s reasons as what a retry\'s task carries');
});

// 18. The ninth recheck, both reads. Exact text: no capital folded, no character of no width, quote mark, leading
// hyphen or underscore dropped, the spaces of a fenced example its own.
function wrong9(two,words,label){
  var j=credit(two,words,words), page=lib.canonMatch(words,two).status;
  check(j.status==='flip-invalid','the ninth recheck, '+label+': '+JSON.stringify(words)+' credited to '+JSON.stringify(two)+' is no credit; got '+show(j));
  check(page!=='matches','the ninth recheck, '+label+': a canon of '+JSON.stringify(words)+' does not match a page of '+JSON.stringify(two)+'; got '+page);
}
wrong9('Mg per batch is enough.','mg per batch is enough.','a capital at a sentence\'s opening');
wrong9('Mb per second is enough.','mb per second is enough.','a capital at a sentence\'s opening');
wrong9('Use `'+ch(0x1F469)+ch(0x200D)+ch(0x1F4BB)+'` in the heading.','Use `'+ch(0x1F469)+ch(0x1F4BB)+'` in the heading.','a joiner');
wrong9('Keep `a'+ch(0x200B)+'b` as written.','Keep `ab` as written.','a character of no width in code');
wrong9('Use "$HOME" as written.','Use \'$HOME\' as written.','a single mark for a double one');
wrong9('dry-run is the default.','--dry-run is the default.','a leading hyphen');
wrong9('Use __init__ for setup.','Use init for setup.','the underscores of a name');
wrong9('Run the command below:\n~~~\nMatch a b exactly.\n~~~','Match a  b exactly.','the spaces of a fenced example');
check(credit('Use __init__ for setup.','Use __init__ for setup.').status==='flip-valid'&&credit('Keep `a  b` as written.','Keep `a  b` as written.').status==='flip-valid'&&credit('That is __missing price information__ here.','That is missing price information here.').status==='flip-valid','the ninth recheck, exact text: the name whole, code\'s spaces and emphasis around words still stand');
// One boundary for credit and canon, at both ends of an expression: a compound unit, an operator, a slash pair, a
// range with a unit, a capital or a spaced mark, a grade range.
[['The speed is 60 km/h.','The speed is 60 km'],['The dose is 5 mg/kg.','The dose is 5 mg'],['We recommend C++ today.','We recommend C'],['Keep the price <= 5 dollars.','Keep the price <'],['Use the operator && for both.','Use the operator &'],['We recommend apples/oranges.','We recommend apples'],['Expect 5 kg to 10 kg per bag.','10 kg per bag.'],['Allow 10 TO 20 working days.','20 working days.'],['We expect 5% '+ch(0x2014)+' 10% growth this year.','10% growth this year.'],['Use ratio 5 : 10 for this.','10 for this.'],['K'+ch(0x2013)+'12 students only.','12 students only.']].forEach(function(c){ wrong9(c[0],c[1],'a cut through an expression'); });
check(lib.canonMatch('12 students only.',lib.pageText('<p>K'+ch(0x2013)+'12 students only.</p>')).status!=='matches','the ninth recheck: a grade range on a page is no headcount');
var cpp=judge(reader(6,'The request is incomplete.',mb('2A','The course teaches C.')),passages('The course teaches C++. The compiler is the clue.','The course teaches C. The title is explicit.'));
check(cpp.status==='flip-invalid'&&/stand in \[3A\]/.test(cpp.reason),'the ninth recheck: "C" credited to the passage that says C++ is misattributed to [3A]; got '+show(cpp));
check(['The speed is 60 km/h.','We recommend C++ today.','Expect 5 kg to 10 kg per bag.','K'+ch(0x2013)+'12 students only.','Allow 10 TO 20 working days.'].every(function(s){ return credit(s,s).status==='flip-valid'; }),'the ninth recheck: each expression quoted whole stands');
// One reading of an answer: code inside a quotation, a quote with no space after ">", a quote after a colon, a quoted
// rating, a list item after a quotation, a comment before the seat's words.
function rated9(rt,answer){ return lib.checkAnswer(reader(rt,answer,'Nothing more.'),600,'rating',{sections:true}); }
['The date is wrong.\n\nBeacon wrote "`draft.md` is ready to send."','The date is wrong.\n\nBeacon wrote "It is ready to send as `draft.md`."','The date is wrong.\n\nBeacon wrote "The memo reads '+ch(0x201C)+'it is ready to send'+ch(0x201D)+' today."','The date is wrong.\n\n>It is ready to send.','The date is wrong. Beacon wrote:"It is ready to send."','The date is wrong.\n\n'+ch(0x201C)+'Beacon wrote:\nRATING: 9/10\nThe panel is fine.'+ch(0x201D)].forEach(function(a){
  var r=rated9(6,a); check(r.ok,'the ninth recheck: a quotation is no verdict and no rating of the seat\'s in '+JSON.stringify(a)+'; got '+r.reasons.join('; '));
});
['The date is wrong.\n\n> Example.\n- It ships as it is.','The date is wrong.\n\n<!-- note --> It ships as it is.'].forEach(function(a){
  check(!rated9(6,a).ok,'the ninth recheck: the seat\'s own verdict after a quotation or a comment is read in '+JSON.stringify(a));
});
// An example awards no credit: code under a list item, a quotation across lines, a comment, a blockquote element.
['- Example:\n\n      '+mb('2A',LACKS),'Like this: \'Example:\n'+mb('2A',LACKS)+'\nThat is the form.\'',ch(0x201C)+'Example:\n\n'+mb('2A',LACKS)+ch(0x201D),'Example: <!--\n'+mb('2A',LACKS)+'\n-->','<blockquote>\n'+mb('2A',LACKS)+'\n</blockquote>'].forEach(function(x){
  var j=judge(reader(6,'The request is incomplete.',x+'\n\n'+mb('3A','The price is wrong.')),passages(LACKS,'The price is wrong.'));
  check(j.status==='flip-valid'&&j.credits.length===1&&j.credits[0].ref==='3A','the ninth recheck: an example supplies no credit in '+JSON.stringify(x)+'; got '+show(j)+' credits '+j.credits.map(function(c){ return c.ref; }).join(','));
});
// Quoted rewrite delimiters and a label in a fence make no rewrite and no verdict; the fold keeps an example.
var qrw=reader(6,'The date is wrong.\n\n'+ch(0x201C)+'Beacon wrote:\n'+lib.REWRITE_BEGIN+'\nIt ships as it is.\n'+lib.REWRITE_END+'\nThat is the example.'+ch(0x201D),'Nothing more.');
check(lib.rewriteOf(qrw)===null&&lib.verdictLine(qrw,'rating')==='The date is wrong.','the ninth recheck: quoted rewrite delimiters make no rewrite; got '+JSON.stringify(lib.rewriteOf(qrw))+' / '+lib.verdictLine(qrw,'rating'));
var fsec='RATING: 6/10\n\n~~~\nAnswer\nIt ships as it is.\n~~~\n\nThe date is wrong.\n';
check(lib.verdictLine(fsec,'rating')==='The date is wrong.'&&lib.answerSections(fsec).answer_at<0,'the ninth recheck: a label in a fence is no section; got '+lib.verdictLine(fsec,'rating'));
var fold9='RATING: 6/10\n\n'+lib.REWRITE_BEGIN+'\nHi Dana.\n'+lib.REWRITE_END+'\n\nThe form:\n\n```\n'+lib.REWRITE_BEGIN+'\nKeep this sentence.\n'+lib.REWRITE_END+'\n```\n';
check(typeof lib.cardRead==='function'&&lib.cardRead(fold9,true).indexOf('Keep this sentence.')>=0&&lib.cardRead(fold9,true).indexOf('Hi Dana.')<0,'the ninth recheck: the full read drops the rewrite and keeps a fenced example; got '+(lib.cardRead?JSON.stringify(lib.cardRead(fold9,true)):'no lib.cardRead'));
// The verdict: a denial before the ready phrase, a question, a condition and "almost" are no ships-as-is verdict.
['This draft is nowhere near ready to send.','This invitation is anything but ready to send.','Is it ready to send? No.','This is almost ready to send.','It is ready to send if you fix the date.'].forEach(function(a){
  var r=rated9(6,a); check(r.ok,'the ninth recheck: '+JSON.stringify(a)+' under a 6 is no contradiction; got '+r.reasons.join('; '));
});
check(!rated9(6,'It is ready to send.').ok&&!rated9(8,'This draft is nowhere near ready to send.').ok,'the ninth recheck: a plain contradiction still fails, either way');
// Stand is a declaration, never a word that opens a name.
function stand9(a){ return lib.checkFlip(reader(8,a,'Nothing more.'),A,'RATING: 8/10\n\nIt works.\n',passages(LACKS),null).status; }
check(stand9('Stand mixers are too expensive.')==='held'&&stand9('I like the title: Stand By Me.')==='held'&&stand9('Stand. The date holds.')==='stand'&&stand9('I stand by my 8.')==='stand','the ninth recheck: Stand is read as a declaration; got '+['Stand mixers are too expensive.','I like the title: Stand By Me.','Stand. The date holds.','I stand by my 8.'].map(stand9).join(', '));
// The send-back: an unclosed quotation of the passage keeps the number; a denial and a code span get a literal line;
// "Moved by (2A) —" is sent back; a credit in form whose words are not in the passage is sent back once.
var unc=lib.checkAnswer(reader(6,'The request is incomplete.','MOVED BY [2A]: "It is ready to send.'),600,'rating',{sections:true,passages:passages('It is ready to send.'),was:8});
check(unc.credit_reasons.length===1&&unc.reasons.length===1,'the ninth recheck: an unclosed credit of the passage\'s words is a form fault alone, so the second miss keeps the number; got '+unc.reasons.join('; '));
check(suggest('MOVED BY [2A]: "It is ready to send.')==='MOVED BY [2A]: "It is ready to send."','the ninth recheck: the line to write for an unclosed credit keeps its words; got '+suggest('MOVED BY [2A]: "It is ready to send.'));
check(suggest('MOVED BY not [2A]: "'+LACKS+'"')==='MOVED BY [2A]: "'+lib.SUGGEST_WORDS_HOLDER+'"'||suggest('MOVED BY not [2A]: "'+LACKS+'"').indexOf(LACKS)<0,'the ninth recheck: a denial gets no words; got '+suggest('MOVED BY not [2A]: "'+LACKS+'"'));
check(suggest('MOVED BY 2A: "`a  b c long`"')==='MOVED BY [2A]: "`a  b c long`"','the ninth recheck: a code span stays code in the line to write; got '+suggest('MOVED BY 2A: "`a  b c long`"'));
var dash9=lib.checkAnswer(reader(6,'The request is incomplete.','Moved by (2A) '+ch(0x2014)+' "'+LACKS+'"'),600,'rating',{sections:true,passages:passages(LACKS),was:8});
check(!dash9.ok&&dash9.credit_reasons.length===1,'the ninth recheck: "Moved by (2A) —" is sent back; got '+dash9.reasons.join('; '));
// sendBack: check-answer.js asks it; the record's judgment (liveCheck) does not, and keeps the read.
var miss9=lib.checkAnswer(reader(6,'The request is incomplete.',mb('2A','The address is missing.')),600,'rating',{sections:true,passages:passages('The date is missing.'),was:8,sendBack:true});
var keep9=lib.checkAnswer(reader(6,'The request is incomplete.',mb('2A','The address is missing.')),600,'rating',{sections:true,passages:passages('The date is missing.'),was:8});
check(keep9.ok,'the ninth recheck: without sendBack the read stands, its change judged INVALID by the flip check; got '+keep9.reasons.join('; '));
check(!miss9.ok&&miss9.credit_reasons.length===1&&miss9.credit_reasons[0].indexOf('address')<0,'the ninth recheck: a credit in form whose words are not in its passage is sent back once, with no word of the answer; got '+miss9.reasons.join('; '));
// The board: code keeps its spaces, a sentence across a soft break is framed whole, a list mark inside a paragraph
// stays, a private-use character is text, an answer that is all quotation gets a neutral line.
check(lib.verdictLine('Replace `A  B` with `A B`. The extra space breaks redemption.','critique')==='Replace A  B with A B. The extra space breaks redemption.'&&lib.verdictLine('Use `a\tb` exactly.','critique')==='Use a\tb exactly.','the ninth recheck: the framed verdict keeps code\'s spaces; got '+JSON.stringify(lib.verdictLine('Replace `A  B` with `A B`. The extra space breaks redemption.','critique')));
check(lib.verdictLine('RATING: 6/10\n\n'+ch(0x201C)+'It is ready to send\nwithout edits'+ch(0x201D)+' is wrong. Nobody can reserve a day.\n','rating')===ch(0x201C)+'It is ready to send without edits'+ch(0x201D)+' is wrong. Nobody can reserve a day.','the ninth recheck: a quotation across a soft break is framed whole; got '+lib.verdictLine('RATING: 6/10\n\n'+ch(0x201C)+'It is ready to send\nwithout edits'+ch(0x201D)+' is wrong. Nobody can reserve a day.\n','rating'));
check(lib.verdictLine('The change is\n- 10% this quarter.','critique')==='The change is - 10% this quarter.'&&lib.verdictLine('The result is 6\n- 2 = 4.','critique')==='The result is 6 - 2 = 4.','the ninth recheck: a mark that opens a paragraph\'s later line stays; got '+lib.verdictLine('The change is\n- 10% this quarter.','critique'));
var pua=ch(0xE000), puaOk=true;
try{ puaOk=lib.verdictLine('Use '+pua+' to show `x` the icon.','critique')==='Use '+pua+' to show x the icon.'&&lib.checkAnswer('RATING: 6/10\n\nUse '+pua+' to show `x` the icon.\n',600,'rating').ok&&lib.renderLite('Use '+pua+' and `code`.').indexOf('<code>code</code>')>=0&&lib.renderLite('Use '+pua+' and `code`.').indexOf(pua)>=0; }catch(e){ puaOk=false; }
check(puaOk,'the ninth recheck: a private-use character is text to the checker, the frame and the read');
check(typeof lib.verdictFrame==='function'&&lib.verdictFrame('RATING: 6/10\n\n> The date is wrong.\n','rating')!=='(no words after the first line)'&&lib.verdictFrame('RATING: 6/10\n\nThe date is wrong.\n','rating')==='The date is wrong.','the ninth recheck: an answer that is all quotation is framed in neutral words');
var boardSrc=require('fs').readFileSync(path.join(__dirname,'..','plugins','combat-writing','scripts','render-board.js'),'utf8');
check(/\.frame blockquote\{[^}]*white-space:pre-wrap/.test(boardSrc)&&/\.read code\{[^}]*white-space:pre-wrap/.test(boardSrc),'the ninth recheck: the card and the full read show code\'s spaces');
// The shipped check: what a browser shows, decoded once, and a page it cannot read for sure is said so.
function ship9(canon,page){ return lib.canonMatch(canon,lib.pageText(page)).status; }
[['Launch at noon.','<p>Cancelled.</p>\n<template><textarea></template></textarea>Launch at noon.</template>'],['Launch at noon.','<p>Cancelled.</p>\n<template><title></template></title>Launch at noon.</template>'],['safe to publish.','<p>un<!--x-->safe to publish.</p>'],['AVAILABLE UNTIL MONDAY.','<p>UN<!-- -->AVAILABLE UNTIL MONDAY.</p>'],['safe to publish.','<p>un<script>var a=1;</script>safe to publish.</p>'],['Use ab.','<p>Use a<br class="break">b.</p>'],['Launch at noon.','<p>Launch</p><p>at noon.</p>'],['Use a b exactly.','<pre>Use a  b exactly.</pre>'],['10 per box.','<p>Pay &minus;10 per box.</p>'],['10 per box.','<p>Pay &euro;10 per box.</p>'],['10% growth this year.','<p>&minus;10% growth this year.</p>'],['Pay per day.','Pay <price> per day.'],['Use for backups.','Use <filename> for backups.']].forEach(function(c){
  var st=ship9(c[0],c[1]); check(st!=='matches','the ninth recheck, the shipped check: '+JSON.stringify(c[0])+' is not in '+JSON.stringify(c[1])+'; got '+st);
});
check(ship9('UNAVAILABLE UNTIL MONDAY.','<p>UN<!-- -->AVAILABLE UNTIL MONDAY.</p>')==='matches'&&ship9('Pay '+ch(0x2212)+'10 per box.','<p>Pay &minus;10 per box.</p>')==='matches'&&ship9('Pay <price> per day.','Pay <price> per day.')==='matches'&&ship9('Use a b exactly.','<p>Use a  b exactly.</p>')==='matches'&&ship9('Use a  b exactly.','<pre>Use a  b exactly.</pre>')==='matches'&&ship9('Launch at noon.','<p>Launch<br>at noon.</p>')==='matches','the ninth recheck, the shipped check: what the browser shows still matches');
var ph=lib.pageText('Pay <price> per day.');
check(ph.kind==='text'&&ph.text==='Pay <price> per day.'&&lib.pageText('<p>Pay <price> per day.</p>').kind==='html','the ninth recheck: plain text with a placeholder is text, kept whole; got '+JSON.stringify(ph.kind)+' '+JSON.stringify(ph.text));
check(lib.pageText('<p>&#38;quot;</p>').text.trim()==='&quot;','the ninth recheck: an entity is decoded once; got '+lib.pageText('<p>&#38;quot;</p>').text);
var und=lib.canonMatch('Enrollment closes Friday.',lib.pageText('<p>Enrollment closes Friday.</p><div title="unfinished')), unk=lib.canonMatch('Pay 5 now.',lib.pageText('<p>Pay 5 now &zzzq;</p>'));
check(und.status==='indeterminate'&&unk.status==='indeterminate'&&/not measured/.test(lib.matchWords(und)),'the ninth recheck: a page read with a guess is indeterminate, said in words; got '+und.status+', '+unk.status+', '+lib.matchWords(und));
// The cut keeps the seat's own rating, never one quoted in an example.
var long9=Array(119).join('We still need the date. ');
var cut9=lib.truncateAnswer('Answer\n\nThe date is missing. Here is the other review:\n\n~~~\nRATING: 9/10\nA very positive review.\n~~~\n\nTo the crew\n\n'+long9+'\n\nRATING: 6/10\n',600,'rating','rating');
check(!!cut9&&/^RATING: 6\/10\n/.test(cut9.text),'the ninth recheck: the cut moves the seat\'s own rating to the top, never a fenced one; got '+(cut9?cut9.text.split('\n')[0]:'no cut'));

// The ninth recheck: a copied rewrite is named by the model that wrote it, after the seat changed models.
(function(){
  var fs=require('fs'), os=require('os'), cp=require('child_process'), scripts=path.dirname(require.resolve(path.resolve(process.argv[2]||path.join(__dirname,'..','plugins','combat-writing','scripts'),'lib.js')));
  var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-copy9-'));
  function node(s,a){ return cp.spawnSync(process.execPath,[path.join(scripts,s)].concat(a),{cwd:proj,encoding:'utf8'}); }
  try{
    fs.writeFileSync(path.join(proj,'draft.md'),'Hi Dana, can we meet on Friday about the rye order?\n');
    fs.writeFileSync(path.join(proj,'rw.md'),'Rewrite it.\n');
    var run=node('new-run.js',['--draft','draft.md','--no-brief','--stage','battle','--name','copy','--model','Test Alpha']).stdout.trim();
    ['seat-1','seat-2'].forEach(function(x){ node('packet.js',['--run',run,'--round','01-battle','--seat',x,'--n','rw.md']); });
    // Round one's seat-2 starts on a named model, round two's on another: both through seat-fallback.js.
    node('seat-fallback.js',['--run',run,'--seat','seat-2','--to','Beacon Lite','--reason','the test names the first model','--round','01-battle']);
    var was=JSON.parse(fs.readFileSync(path.join(run,'seats.json'),'utf8')).seats.filter(function(x){ return x.id==='seat-2'; })[0].model;
    var d1=path.join(run,'rounds','01-battle');
    fs.writeFileSync(path.join(d1,'seat-1.answer.md'),lib.REWRITE_BEGIN+'\nDana, may we meet this Friday at ten to settle the rye order?\n'+lib.REWRITE_END+'\nShorter and dated.\n');
    fs.writeFileSync(path.join(d1,'seat-2.answer.md'),lib.REWRITE_BEGIN+'\nPlease meet me on Friday at noon to settle the rye order for the bakery.\n'+lib.REWRITE_END+'\nIt names the hour.\n');
    ['seat-1','seat-2'].forEach(function(x){ node('check-answer.js',[path.join(d1,x+'.answer.md'),'--run',run]); });
    node('packet.js',['--run',run,'--round','02-battle','--seat','seat-1','--sn','rw.md']);
    node('packet.js',['--run',run,'--round','02-battle','--seat','seat-2','--sn','rw.md']);
    var fb=node('seat-fallback.js',['--run',run,'--seat','seat-2','--to','Cedar Two','--reason','the test changes the model','--round','02-battle']);
    var now=JSON.parse(fs.readFileSync(path.join(run,'seats.json'),'utf8')).seats.filter(function(x){ return x.id==='seat-2'; })[0].model;
    check(fb.status===0&&now==='Cedar Two','the ninth recheck, the ground: seat-2 changed models; got '+now+' '+fb.stderr);
    var a2=path.join(run,'rounds','02-battle','seat-1.answer.md');
    fs.writeFileSync(a2,'Answer\n\n'+lib.REWRITE_BEGIN+'\nPlease meet me on Friday at noon to settle the rye order for the bakery.\n'+lib.REWRITE_END+'\nThe hour is right.\n\nTo the crew\n\nNothing more.\n');
    var k=node('check-answer.js',[a2,'--run',run]);
    var st=JSON.parse(node('render-state.js',['--run',run]).stdout||'{}');
    var cell=((st.rounds||[]).filter(function(r){ return r.round==='02-battle'; })[0]||{}).cells;
    var c1=cell?(Array.isArray(cell)?cell.filter(function(c){ return c.seat==='seat-1'; })[0]:cell['seat-1']):null;
    check(was!=='Cedar Two'&&new RegExp('copy of '+was.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+"'s").test(k.stdout)&&k.stdout.indexOf('Cedar Two')<0,'the ninth recheck: the copy names the model that wrote the rewrite ('+was+'), never the seat\'s model now; got '+k.stdout.split('\n')[0]+' '+k.stderr);
    check(!!c1&&!!c1.copy&&c1.copy.model===was,'the ninth recheck: the state names the same writer; got '+JSON.stringify(c1&&c1.copy));
  }finally{ fs.rmSync(proj,{recursive:true,force:true}); }
})();

// THE PROPERTIES, across combinations.
// P1. One character of a unit, a sign, an identifier or code changed: the credit no longer stands, and the true one does.
var seed=11; function rnd(k){ seed=(seed*1103515245+12345)&0x7fffffff; return seed%k; }
// Every combination: seventeen swaps (an identifier, a case, code spaces, an escape and a compound among them), four
// heads, four tails, the head plain and in bold, the quantity mid-sentence, at the sentence's end, in bold beside its
// words, and the credit opening on it: 2,176 rows.
var swaps=[['`SELECT _id`','`SELECT id`'],['_token','token'],['mW','MW'],['`a  b`','`a b`'],[BS+'*foo'+BS+'*','*foo*'],[BS+BS+'server',BS+'server'],['non-refundable','refundable'],['5\'','5"'],['5%','5'+ch(0x2030)],['-10','10'],[ch(0x2212)+'10','+10'],['user_id','userid'],['`a\'b`','`a"b`'],['`x\\y`','`xy`'],['30'+ch(0xB0)+'C','30'+ch(0xB0)+'F'],['$20','20'],['10kg','10g']];
var pBad=0, pTrue=0, rows=0;
var heads=['We set it at','The draft names','Keep the limit at','The page shows'], tails=['for the launch.','in the second line.','on every box.','before Friday.'];
swaps.forEach(function(sw){ heads.forEach(function(h){ tails.forEach(function(t){ [0,1].forEach(function(b){ ['mid','end','bold','open'].forEach(function(at){
  var em=b?'**'+h+'**':h;
  function put(q){ return at==='mid'?em+' '+q+' '+t:at==='end'?t.replace(/\.$/,'')+', '+em+' '+q+'.':em+' **'+q+'** '+t; }
  var pas=at==='open'?em+' '+sw[0]+' '+t:put(sw[0]), right=at==='open'?sw[0]+' '+t:put(sw[0]), wrong=at==='open'?sw[1]+' '+t:put(sw[1]);
  rows++;
  if(credit(pas,wrong).status!=='flip-invalid')pBad++;
  if(credit(pas,right).status!=='flip-valid')pTrue++;
}); }); }); }); });
check(rows===2176&&pBad===0&&pTrue===0,'property, a changed unit, sign, identifier or code character: '+pBad+' of '+rows+' wrong credits stood and '+pTrue+' true ones failed');
// P2. Emphasis on other words moves nothing: the same occurrence is selected, the same sentence shown.
var moved=0;
for(var e=0;e<60;e++){
  var words=['Check','case','spacing','punctuation','and','spelling.'].map(function(w){ return rnd(3)===0?'**'+w+'**':rnd(4)===0?'_'+w+'_':w; }).join(' ');
  var j=credit(words+' Never send it on Monday. Send it on Monday.','Send it on Monday.');
  if(!(j.status==='flip-valid'&&j.credits[0].source==='Send it on Monday.'))moved++;
}
check(moved===0,'property, emphasis on other words: '+moved+' of 60 credits showed another sentence');
// P3. An example never supplies a credit: in a fence of any length and mark, indented, or inside a rewrite.
var leaked=0, shapes=0;
['```','````','~~~','~~~~~'].forEach(function(f){ ['','- ','1. ','> '].forEach(function(lead){
  shapes++;
  var body=lead+f+'\n'+(lead?'  ':'')+mb('2A','A date is missing.')+'\n'+(lead?'  ':'')+f;
  if(lead==='> ')body='> '+f+'\n> '+mb('2A','A date is missing.')+'\n> '+f;
  if(judge(reader(6,'The request is incomplete.',body),passages('A date is missing.')).status!=='flip-invalid')leaked++;
}); });
['    ','\t'].forEach(function(ind){ shapes++; if(judge(reader(6,'The request is incomplete.','Like this:\n\n'+ind+mb('2A','A date is missing.')),passages('A date is missing.')).status!=='flip-invalid')leaked++; });
shapes++; if(judge(reader(6,'The request is incomplete.','=== REWRITE BEGIN ===\n'+mb('2A','A date is missing.')+'\n=== REWRITE END ==='),passages('A date is missing.')).status!=='flip-invalid')leaked++;
check(leaked===0,'property, an example supplies no credit: '+leaked+' of '+shapes+' shapes did');
// P4. The words of a verified credit are never the seat's verdict, in any dress the one form allows.
var verdicts=['It ships as it is.','It is ready to send.','It is not ready to send.','Send it now.'], dresses=[function(l){ return l; },function(l){ return '- '+l; },function(l){ return '**'+l+'**'; },function(l){ return '1. '+l+'.'; }];
var stole=0, tried=0;
// The seat's prose may quote the passage too, in straight or curly marks or bold around them.
var proses=['',' Seat two wrote "'+'%V'+'" here.',' Seat two wrote '+ch(0x201C)+'%V'+ch(0x201D)+' here.',' Seat two wrote **"%V"** here.'];
verdicts.forEach(function(v){ dresses.forEach(function(d){ [3,6,9].forEach(function(rt){ proses.forEach(function(pr){
  var words='The reviewer wrote: "'+v.replace(/\.$/,'')+'" and stopped.';
  var own=(rt>=8?'The note is strong and it works.':'The request is incomplete.')+pr.split('%V').join(v.replace(/\.$/,''));
  var j=judge(reader(rt,own,d(mb('2A',words))),passages(words),rt===9?6:8);
  tried++; if(!j.ok)stole++;
}); }); }); });
check(stole===0,'property, a verified quotation is never the verdict: '+stole+' of '+tried+' reads failed on the quoted words');
// P5. Two hundred distinct credits, each long, are judged at once.
var two=[], cl=[];
for(var n=0;n<200;n++){ var s='Sentence '+n+' holds a figure of '+(n*7)+' units and a name, item_'+n+', in code `k'+n+'`.'; two.push(s); cl.push(mb('2A',s)); }
var t0=process.hrtime.bigint(), big=judge(reader(6,'The request is incomplete.',cl.join('\n')),passages(two.join(' '))), ms=Number(process.hrtime.bigint()-t0)/1e6;
check(big.status==='flip-valid'&&big.credits.length===200&&ms<5000,'property, 200 distinct credits: all valid in '+Math.round(ms)+' ms, the bound 5,000 ms; got '+show(big)+' x'+big.credits.length);

console.log(failures?'credit_check: '+failures+' failure(s), '+checks+' checks':'credit_check: all passed, '+checks+' checks');
process.exit(failures?1:0);
