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
// A sentence's first capital written small by the quoting seat is the same word; any other case change is another word.
check(credit('First. That is a second ask here.','that is a second ask').status==='flip-valid'&&credit('Use the Token here today.','token here today').status==='flip-invalid'&&credit('B is the unit we use.','b is the unit').status==='flip-invalid'&&credit('The rate is m per second.','The rate is M per second').status==='flip-invalid','the eighth recheck: only a sentence\'s first capital, written small, reads alike');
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
