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
[['Lift the rate to 1'+ch(0x202F)+'000 this quarter now.','rate to 1'+ch(0x202F)+'000 this quarter'],['Lift the rate to 1'+ch(0xA0)+'000 this quarter now.','rate to 1'+ch(0xA0)+'000 this quarter'],['Keep the 5\\% cut in place.','Keep the 5% cut'],['Keep the \\#1 rule here.','Keep the #1 rule']].forEach(function(c){
  check(credit(c[0],c[1]).status==='flip-valid','the words as written: '+JSON.stringify(c[1])+' out of '+JSON.stringify(c[0])+' is a credit');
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
[['**MOVED BY:** [2A] "'+LACKS+'"','2A'],['MOVED BY 2a: '+LACKS,'2A'],['`MOVED BY [2A]: "'+LACKS+'"`','2A'],['MOVED BY [Passage 2A]: \''+LACKS+'\'','2A'],['MOVED BY [2A]: "'+LACKS+'" is not what moved me','2A'],['Moved by [2A]: '+LACKS,'2A'],['MOVED BY [0002A]: `'+LACKS+'`','2A']].forEach(function(c){
  check(suggest(c[0])==='MOVED BY ['+c[1]+']: "'+LACKS+'"'&&(lib.movedByOf(suggest(c[0]))||{}).ok,'the line to write for '+JSON.stringify(c[0])+' is in the one form; got '+suggest(c[0]));
});
check(/^MOVED BY \[<the reference printed over that passage, such as 2A>\]: "The draft lacks a time\."$/.test(suggest('MOVED BY seat-2: "'+LACKS+'"')),'the line to write: a reference that cannot be read is named as a place to fill');
// Through the scripts: check-answer.js twice, check-flip.js, the board.
(function(){
  var fs=require('fs'), os=require('os'), cp=require('child_process'), scripts=path.dirname(require.resolve(path.resolve(process.argv[2]||path.join(__dirname,'..','plugins','combat-writing','scripts'),'lib.js')));
  if(!lib.creditSuggestion)return check(false,'the send-back: lib.creditSuggestion is missing');
  var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-credit-'));
  function node(s,a){ return cp.spawnSync(process.execPath,[path.join(scripts,s)].concat(a),{cwd:proj,encoding:'utf8'}); }
  fs.writeFileSync(path.join(proj,'draft.md'),'Hi Dana, can we meet on Friday about the rye order?\n');
  fs.writeFileSync(path.join(proj,'sn.md'),'Is the ask clear?\n');
  var run=node('new-run.js',['--draft','draft.md','--no-brief','--stage','battle','--name','credit','--model','Test Alpha']).stdout.trim();
  var R1='01-battle', R2='02-battle', d1=path.join(run,'rounds',R1), d2=path.join(run,'rounds',R2), f=path.join(d2,'seat-1.answer.md');
  ['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',run,'--round',R1,'--seat',s,'--sn','sn.md','--rerate']); });
  fs.writeFileSync(path.join(d1,'seat-1.answer.md'),'RATING: 8/10\n\nAnswer\n\nThe ask is clear and it works as it stands.\n\nTo the crew\n\nNothing more.\n');
  fs.writeFileSync(path.join(d1,'seat-2.answer.md'),'RATING: 4/10\n\nAnswer\n\nThe ask is not clear yet. '+LACKS+'\n\nTo the crew\n\nNothing more.\n');
  ['seat-1','seat-2'].forEach(function(s){ node('check-answer.js',[path.join(d1,s+'.answer.md'),'--run',run]); });
  ['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',run,'--round',R1,'--seat',s,'--crew']); });
  ['seat-1','seat-2'].forEach(function(s){ fs.writeFileSync(path.join(d1,s+'.crew.answer.md'),'I hold my read.\n'); node('check-answer.js',[path.join(d1,s+'.crew.answer.md'),'--run',run]); });
  node('packet.js',['--run',run,'--round',R2,'--seat','seat-1','--rerate']);
  var body=reader(6,'The ask is not clear as it stands.',bad);
  fs.writeFileSync(f,body);
  var c1=node('check-answer.js',[f,'--run',run]), fl1=node('check-flip.js',['--run',run,'--round',R2,'--seat','seat-1']);
  check(c1.status===1&&c1.stdout.split('\n')[0].indexOf('write that line as MOVED BY [2A]: "'+LACKS+'" and nothing else on it')>=0,'the send-back, through the scripts: the first check fails with the line to write; got '+c1.stdout.split('\n')[0]);
  check(/^FAILED READ: /.test(fl1.stdout),'the send-back: before the retry the change is no flip yet, a failed read; got '+fl1.stdout.split('\n')[0]);
  // A retry that writes the line: a valid change.
  fs.writeFileSync(f,reader(6,'The ask is not clear as it stands.',mb('2A',LACKS)));
  var c2=node('check-answer.js',[f,'--run',run]), fl2=node('check-flip.js',['--run',run,'--round',R2,'--seat','seat-1']);
  check(c2.status===0&&fl2.status===0&&/^FLIP 8 to 6, valid/.test(fl2.stdout),'the send-back: a retry in the one form is a valid change; got '+c2.stdout.split('\n')[0]+' / '+fl2.stdout.split('\n')[0]);
  // A retry still outside the form: accepted with a note, the change INVALID with its reason, the reason on the board.
  fs.writeFileSync(f,body);
  var c3=node('check-answer.js',[f,'--run',run]), fl3=node('check-flip.js',['--run',run,'--round',R2,'--seat','seat-1']);
  check(c3.status===0&&/accepted with a credit outside the one form on the second check, the change INVALID/.test(c3.stdout),'the second miss: the read is accepted with a note; got '+c3.stdout.split('\n')[0]);
  check(fl3.status===1&&fl3.stdout.split('\n')[0]==='FLIP 8 to 6, INVALID: line 9 '+lib.CREDIT_FORM,'the second miss: the change reads INVALID with the reason; got '+fl3.stdout.split('\n')[0]);
  node('render-board.js',['--run',run]);
  var board=fs.readFileSync(path.join(run,'board.html'),'utf8');
  check(/flip from 8, INVALID/.test(board)&&board.indexOf('<span class="flip-why">line 9 '+lib.CREDIT_FORM+'</span>')>=0,'the second miss: the board shows INVALID with the reason');
  fs.rmSync(proj,{recursive:true,force:true});
})();

// 16. The second outside probe of this cure: a cut on a currency sign, a plus, a power, a slash or a split unit, a
// spaced range or unit; a sentence in a script with no spaces; words cut across an emphasis edge; a quotation in
// low, corner or reversed marks or broken across two lines; the line to write for odd brackets, an arrow, a joined
// label and quote marks of other kinds; a numbered list mark and an indented block inside the Answer section.
var PRE='The quick reader saw ', POST=' in the second paragraph today.';
[['$5'+ch(0x2013)+'$10','The quick reader saw $5'+ch(0x2013)+'$'],['$1,250.00','The quick reader saw $'+'1,250'],['+3','The quick reader saw +'],['10^6','The quick reader saw 10^'],['40 '+ch(0xB0)+'C','The quick reader saw 40 '+ch(0xB0)],['40 '+ch(0xB0)+'C','The quick reader saw 40'],['40 '+ch(0xB0)+'C','C in the second paragraph today'],['100km/h','The quick reader saw 100km/'],['100km/h','h in the second paragraph today'],['5 - 10','The quick reader saw 5'],['5 '+ch(0x2013)+' 10','10 in the second paragraph today'],['50 %','The quick reader saw 50'],['5% - 10%','10% in the second paragraph today']].forEach(function(c){
  check(credit(PRE+c[0]+POST,c[1]).status==='flip-invalid','the second probe, a quantity cut: '+JSON.stringify(c[1])+' out of '+JSON.stringify(c[0])+' is no credit');
});
[['2026-11-04 weak here 16:9 '+ch(0x2014)+' 12.5% 14:00'+ch(0x2013)+'15:00 up move.','weak here 16:9'],['See https://example.com/p?a=1 '+ch(0x2212)+'7% growth 2.5 kg ask growth.',ch(0x2212)+'7% growth 2.5 kg'],['The **second paragraph** is where the ask hides.','second paragraph** is where the ask'],['The *real* ask hides from view here.','real* ask hides from view']].forEach(function(c){
  check(credit(c[0],c[1]).status==='flip-valid','the second probe, a true credit: '+JSON.stringify(c[1])+' out of '+JSON.stringify(c[0])+' stands');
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

// THE PROPERTIES, across combinations.
// P1. One character of a unit, a sign, an identifier or code changed: the credit no longer stands, and the true one does.
var seed=11; function rnd(k){ seed=(seed*1103515245+12345)&0x7fffffff; return seed%k; }
var swaps=[['5\'','5"'],['5%','5'+ch(0x2030)],['-10','10'],[ch(0x2212)+'10','+10'],['user_id','userid'],['`a\'b`','`a"b`'],['`x\\y`','`xy`'],['30'+ch(0xB0)+'C','30'+ch(0xB0)+'F'],['$20','20'],['10kg','10g']];
var pBad=0, pTrue=0, rows=0;
var heads=['We set it at','The draft names','Keep the limit at','The page shows'], tails=['for the launch.','in the second line.','on every box.','before Friday.'];
for(var r=0;r<120;r++){
  var sw=swaps[r%swaps.length], h=heads[rnd(heads.length)], t=tails[rnd(tails.length)], em=rnd(2)?'**'+h+'**':h;
  var pas=em+' '+sw[0]+' '+t, right=em+' '+sw[0]+' '+t, wrong=em+' '+sw[1]+' '+t;
  rows++;
  if(credit(pas,wrong).status!=='flip-invalid')pBad++;
  if(credit(pas,right).status!=='flip-valid')pTrue++;
}
check(pBad===0&&pTrue===0,'property, a changed unit, sign, identifier or code character: '+pBad+' of '+rows+' wrong credits stood and '+pTrue+' true ones failed');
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
verdicts.forEach(function(v){ dresses.forEach(function(d){ [3,6,9].forEach(function(rt){
  var words='The reviewer wrote: "'+v.replace(/\.$/,'')+'" and stopped.';
  var j=judge(reader(rt,rt>=8?'The note is strong and it works.':'The request is incomplete.',d(mb('2A',words))),passages(words),rt===9?6:8);
  tried++; if(!j.ok)stole++;
}); }); });
check(stole===0,'property, a verified quotation is never the verdict: '+stole+' of '+tried+' reads failed on the quoted words');
// P5. Two hundred distinct credits, each long, are judged at once.
var two=[], cl=[];
for(var n=0;n<200;n++){ var s='Sentence '+n+' holds a figure of '+(n*7)+' units and a name, item_'+n+', in code `k'+n+'`.'; two.push(s); cl.push(mb('2A',s)); }
var t0=process.hrtime.bigint(), big=judge(reader(6,'The request is incomplete.',cl.join('\n')),passages(two.join(' '))), ms=Number(process.hrtime.bigint()-t0)/1e6;
check(big.status==='flip-valid'&&big.credits.length===200&&ms<5000,'property, 200 distinct credits: all valid in '+Math.round(ms)+' ms, the bound 5,000 ms; got '+show(big)+' x'+big.credits.length);

console.log(failures?'credit_check: '+failures+' failure(s), '+checks+' checks':'credit_check: all passed, '+checks+' checks');
process.exit(failures?1:0);
