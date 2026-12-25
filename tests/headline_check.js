// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// headline_check.js: the headline of a card on the board, the seat's own first sentence (lib.verdictLine), says something.
//
// What it pins, on invented answers in the shapes real readers wrote:
//   - A HEADING IS NO SENTENCE: a first line that is only a heading (a bold line, a # line, a label ending in a colon, or
//     the bare word Signal or Noise), of at most four words and with no end mark, is passed over, and the first sentence
//     under it is the headline: the first item alone when a list stands there, the heading glued to the list or not. An
//     answer that holds nothing but the heading shows the heading. A bold sentence is a sentence. A rewrite is framed by
//     its own opening, its title included.
//   - A HEADLINE NEVER STOPS INSIDE A QUOTATION: the cut before 200 characters falls at a sentence end where every quotation
//     is closed, the closing mark kept; with no such end it falls at a word, and an open quotation is closed after the
//     ellipsis. An inch mark opens nothing.
//   - A HEADLINE STOPS WHERE A SENTENCE ENDS: never at a title or another short form (Ms. Rivera), an initial, dotted letters
//     (U.S.) or a short form with its number (No. 5), nor where the sentence goes on in lower case after a stop. A true
//     end stays the cut: a name, a "No.", a month.
//   - THE BOARD: after a final round the card's quote is that sentence (render-board.js, run as a child process).
//   - A RATING NOBODY ASKED FOR IS NO HEADLINE: in a round that asked for no rating, an answer that opens with a RATING line
//     is framed by the sentence under it, on the board and in the state, as the card's full read already drops that line;
//     an answer that is that line alone has no words to frame. The answer file and the record keep the line as written.
//     A rating that was asked for, and a line that only starts like one, are as they were. Blank lines over the unasked
//     line change nothing: the first line with words is the line read, by the headline and by the full read alike
//     (lib.cardRead, told the contract). In a round that did ask, a read that failed for a blank first line keeps
//     its rating line on the board.
//   - THE SAME RULE UNDER THE ANSWER LABEL AND IN A SECOND PASS, on generated answers: the line is built into every layout
//     (the plain answer and the answer under its Answer label, in each form the label is read in, blank lines over the label,
//     between the two and under the line, a To the crew section after or none, both line ends, a byte-order mark), and the
//     headline and the card's read are those of the same answer with the line taken out, under the critique contract and,
//     for the read, under the crew contract. Where a rating was asked the same answers are as they were. A sentence that
//     starts like a rating line stays text. On the board, through the real scripts: the card of a sharing round, and a
//     second pass in each place the page prints one (under a sound read, under a failed read, alone, and before the
//     final reads).
//   - THE UNASKED RATING LINE, WHEREVER IT STANDS, on generated layouts: in a round that asked for no rating (a critique,
//     a second pass, a final read) a line of the seat's own that says a rating and nothing else is left out of the
//     headline, the card's read and a second pass: once a leading heading or list mark, HTML comments and tags are
//     dropped, the only letters and digits on it are a number of one to three digits and "/10" or "out of 10", with the
//     word "rating" before them or not, in any letter case. Every such line goes, however many. The line is built into
//     every place (first, under a heading of each level, a bold line, a label, the Answer label, a paragraph, inside a
//     paragraph, last, in the To the crew section, under a rule line, around a rewrite), in every dress (heading and
//     list marks, emphasis, a code span, punctuation, brackets, a comment, a tag, table bars) and every spelling the
//     rule reads, once and twice, and the card shows the answer as the same answer built without it. The lines that
//     stay are pinned on their side: a quoted line, a line in a code fence, a line inside the rewrite, a line with any
//     other word on it, and every line of a round that asked for a rating. On the board, through the real scripts: the
//     line under a heading, a final read (on the cards and under the scoreboard), a failed final read (shown whole), a
//     quoted line and a second pass.
//
// Run from the repo root:   node tests/headline_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var scripts=path.join(__dirname,'..','plugins','combat-writing','scripts'), lib=require(path.join(scripts,'lib.js'));
var failures=[], passes=0;
function check(ok,msg){ if(ok)passes++; else failures.push(msg); }
function is(text,contract,want,what){ var got=lib.verdictLine(text,contract); check(got===want,what+': '+JSON.stringify(want)+'; got '+JSON.stringify(got)); }

// 1. A heading is no sentence.
var ITEM='"The shed door sticks." You name the fault in four words.';
is('S/N RATIO: 90%\n\n**Signal**\n\n- '+ITEM+'\n- "It rains in" is a second fact.\n\n**Noise**\n\n- One word.\n','sn',ITEM,'a bold heading over a list');
is('S/N RATIO: 60%\n**Signal**\n- '+ITEM+'\n- "It rains in" is a second fact.\n','sn',ITEM,'the heading glued to its list');
is('S/N RATIO: 60%\n\n## Signal\n\n'+ITEM+' More.\n','sn',ITEM+' More.','a # heading over a paragraph');
['**Signal:**','__Signal__','**Signal**:','Signal:','Signal','SIGNAL','### What works','**One soft spot**'].forEach(function(h){ is('S/N RATIO: 60%\n\n'+h+'\n\n1. '+ITEM+'\n2. Another.\n','sn',ITEM,'the heading '+h); });
is('S/N RATIO: 60%\n\n# The read\n\n**Signal**\n\n- '+ITEM+'\n','sn',ITEM,'two headings, one under the other');
is('S/N RATIO: 60%\n\n**Signal**\n','sn','Signal','nothing but the heading');
is('RATING: 6/10\n\n**The ask is buried.**\n\nMove it up.\n','rating','The ask is buried.','a bold sentence is the headline');
is('RATING: 6/10\n\n**Not ready: the ask sits in the last line**\n\nMove it up.\n','rating','Not ready: the ask sits in the last line','a bold line of more than four words is a statement');
is('RATING: 6/10\n\nWeak ask\n\nMove it up.\n','rating','Weak ask','a short plain line is the seat\'s own');
is('RATING: 6/10\n\n- The door sticks\n- It rains in\n','rating','The door sticks - It rains in','a list with no heading over it is as it was');
is('=== REWRITE BEGIN ===\n**The Shed**\n\nThe door sticks.\n=== REWRITE END ===\n','critique','The Shed','a rewrite keeps its title');

// 2. A headline never stops inside a quotation.
var LONG='I moved up because what held it back is fixed, and the date needs no calendar beside it now. ';
var Q='"The door sticks in rain. Please come and look at it with me."';
is('RATING: 9/10\n\n'+LONG+Q+' '+LONG+'\n','rating',LONG+Q,'the closing mark of the quotation is kept');
is('RATING: 9/10\n\n'+LONG+Q.replace(/^"/,'\u201c').replace(/"$/,'\u201d')+' '+LONG+'\n','rating',LONG+Q.replace(/^"/,'\u201c').replace(/"$/,'\u201d'),'curly marks');
is('RATING: 9/10\n\n'+LONG+'"The door sticks in rain. '+'It has done so since the spring of last year and nobody came. '.repeat(3)+'"\n','rating',LONG.trim(),'a quotation the cut would split is left out whole');
var open=lib.verdictLine('RATING: 9/10\n\nYou write "'+'the door sticks and '.repeat(15)+'it rains in" twice.\n','rating');
check(open.length<=202&&/\u2026"$/.test(open)&&(open.match(/"/g)||[]).length===2,'one long quotation: closed after the ellipsis; got '+JSON.stringify(open));
is('RATING: 9/10\n\nThe 12" sign hangs over a shed door that sticks whenever it rains for a day. Say which one. '+LONG+LONG+'\n','rating','The 12" sign hangs over a shed door that sticks whenever it rains for a day. Say which one. '+LONG.trim(),'an inch mark opens no quotation');
is('RATING: 9/10\n\n'+LONG.trim()+'\n','rating',LONG.trim(),'a short paragraph stays whole');
var t0=Date.now(); lib.verdictLine('RATING: 9/10\n\n**'+' '.repeat(60000)+'\n\n'+'"a '.repeat(30000)+'\n','rating'); check(Date.now()-t0<1500,'a long run of spaces or quotation marks does not stall the headline: '+(Date.now()-t0)+' ms');

// 3. A headline stops where a sentence ends. The first is the answer a real reader gave.
var TRUE_END='Yes, the request is clear; who is making it is not.', REST=' the action, the amount, the deadline and the purpose, all in one question that can be answered with a yes or with a no and nothing else at all.';
is(TRUE_END+' "Will you give 200 dollars by Friday for a new garden gate?" gives Ms. Rivera'+REST+'\n','critique',TRUE_END,'a title, then a question the sentence goes on after');
['the letter gives Ms. Rivera','it goes to Dr. Rivera','the club asks J. Rivera','the club wrote to Prof. Rivera','it reached the U.S. Senate','see No. 5 on the list','it is due on Dec. 5 with','some of it, e.g. Friday,','it is for Acme Inc. Chairman Lee','the line "Buy now!" sells','the line \u201cPlease come.\u201d is','the gate... then the club','is it cheap? or is it'].forEach(function(x){
  is(TRUE_END+' Now '+x+REST+'\n','critique',TRUE_END,'inside a sentence: '+x);
  var alone=lib.verdictLine('For a person who has never heard of you, '+x+REST+REST+'\n','critique');
  check(/\u2026"?$/.test(alone)&&alone.length>150,'inside a sentence with no end before it, a word and an ellipsis: '+x+'; got '+JSON.stringify(alone));
});
['You ask Sam.','It says No.','It is due in May.','She can answer yes or no.','That gate is the club\'s.','It was written by you and I.','You ask for 200.','You ask \u201cwill you come?\u201d','Please, a date!'].forEach(function(x){
  ['The rest','200 dollars','"the gate sticks" tells','\u201cthe gate sticks\u201d tells'].forEach(function(n){ if(/No\.$/.test(x)&&/^2/.test(n))return; /* reads as a number: No. 200 */ is(TRUE_END+' '+x+' '+n+REST+REST+'\n','critique',TRUE_END+' '+x,'a true end stays, '+n+' after it'); });
});

// 4. The board.
var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-headline-'));
function node(s,args){ return cp.spawnSync(process.execPath,[path.join(scripts,s)].concat(args),{cwd:proj,encoding:'utf8'}); }
fs.writeFileSync(path.join(proj,'draft.md'),'The shed door sticks.\n\nPlease send someone to look at it.\n');
var nr=node('new-run.js',['--draft','draft.md','--name','shed','--model','Test Model 1.0','--readers','1','--no-brief']);
check(nr.status===0,'new-run: '+nr.stderr);
var run=nr.stdout.trim().split('\n').pop();
['sn','redflag'].forEach(function(k){ var p=node('packet.js',['--run',run,'--round','01-final','--seat','seat-1','--final',k]); check(p.status===0,'packet '+k+': '+p.stderr); });
fs.writeFileSync(path.join(run,'rounds','01-final','seat-1.sn.answer.md'),'S/N RATIO: 90%\n\n**Signal**\n\n- '+ITEM+'\n- Another.\n');
fs.writeFileSync(path.join(run,'rounds','01-final','seat-1.redflag.answer.md'),'NO RED FLAGS\n');
var rb=node('render-board.js',['--run',run]), page=rb.status===0?fs.readFileSync(path.join(run,'board.html'),'utf8'):'';
var quotes=page.match(/<blockquote[^>]*>[\s\S]*?<\/blockquote>/g)||[];
check(quotes.length===1&&quotes[0].indexOf('You name the fault in four words.')>0&&quotes[0].indexOf('Another')<0,'the card after a final round opens on a sentence; got '+JSON.stringify(quotes)+rb.stderr);

// 5. A rating nobody asked for is no headline. The round asks for no rating, so the answer is under the critique contract.
['RATING: 7/10\nAsk earlier.\n','RATING: 9/10\nAsk earlier.\n','RATING: 9/10\n\nAsk earlier.\n','\uFEFFRATING: 9/10  \r\nAsk earlier.\r\n'].forEach(function(a){
  is(a,'critique','Ask earlier.','an unasked rating line is passed over: '+JSON.stringify(a));
  check(lib.verdictFrame(a,'critique')==='Ask earlier.','the frame of '+JSON.stringify(a)+'; got '+JSON.stringify(lib.verdictFrame(a,'critique')));
});
check(lib.verdictLine('RATING: 9/10\n','critique')===''&&lib.verdictFrame('RATING: 9/10\n','critique')===lib.NO_FRAME_EMPTY,'the unasked line alone leaves no words to frame; got '+JSON.stringify(lib.verdictFrame('RATING: 9/10\n','critique')));
is('RATING: 9/10 is what I would give it.\nAsk earlier.\n','critique','RATING: 9/10 is what I would give it. Ask earlier.','a sentence that starts like a rating line is the seat\'s sentence');
is('Ask earlier.\nRATING: 9/10\n','critique','Ask earlier.','a rating line lower down leaves the headline too');
is('RATING: 9/10\nAsk earlier.\n','rating','Ask earlier.','a rating that was asked for: the headline is the sentence under it, as before');
var nr2=node('new-run.js',['--draft','draft.md','--name','unasked','--model','Test Model 1.0','--readers','1','--no-brief']);
check(nr2.status===0,'new-run unasked: '+nr2.stderr);
var run2=nr2.stdout.trim().split('\n').pop(), UNASKED='RATING: 9/10\n\nAsk earlier.\n', af=path.join(run2,'rounds','01-sparring','seat-1.answer.md');
var pk=node('packet.js',['--run',run2,'--round','01-sparring','--seat','seat-1','--session-model','Test Model 1.0']);
check(pk.status===0&&fs.readFileSync(path.join(run2,'rounds','01-sparring','seat-1.packet.md'),'utf8').indexOf(lib.NO_RATING_LINE)>=0,'the round asks for no rating: '+pk.stderr);
fs.writeFileSync(af,UNASKED);
var ck=node('check-answer.js',[af,'--run',run2]);
check(ck.status===0&&/no rating this round/.test(ck.stdout),'the checker passes it as a read with no rating: '+ck.stdout+ck.stderr);
var rr=node('render-record.js',['--run',run2]), rb2=node('render-board.js',['--run',run2]), st=node('render-state.js',['--run',run2]);
check(rr.status===0&&rb2.status===0&&st.status===0,'record, board and state render: '+rr.stderr+rb2.stderr+st.stderr);
var page2=rb2.status===0?fs.readFileSync(path.join(run2,'board.html'),'utf8'):'', quotes2=page2.match(/<blockquote[^>]*>[\s\S]*?<\/blockquote>/g)||[];
check(quotes2.length===1&&/>Ask earlier\.</.test(quotes2[0])&&page2.indexOf('RATING: 9/10')<0,'the board: the headline is the sentence, and no part of the page shows the unasked line; got '+JSON.stringify(quotes2));
check(st.stdout.indexOf('"verdict_line": "Ask earlier."')>=0||st.stdout.indexOf('"verdict_line":"Ask earlier."')>=0,'the state: the cell\'s verdict_line is the sentence');
check(fs.readFileSync(af,'utf8')===UNASKED&&fs.readFileSync(path.join(run2,'record.md'),'utf8').indexOf('RATING: 9/10')>=0,'the answer file and the record keep the line as written');
// Blank lines over the unasked line: the first line with words is the line read, in the headline and in the full read.
['\nRATING: 9/10\nAsk earlier.\n','\n\nRATING: 9/10\n\nAsk earlier.\n','  \n\t\r\nRATING: 9/10\r\nAsk earlier.\r\n','\uFEFF\n  RATING: 9/10  \nAsk earlier.\n'].forEach(function(a){
  is(a,'critique','Ask earlier.','blank lines over an unasked rating line: '+JSON.stringify(a));
  check(lib.verdictFrame(a,'critique')==='Ask earlier.'&&lib.cardRead(a,false,'critique').trim()==='Ask earlier.','the frame and the full read of '+JSON.stringify(a)+'; got '+JSON.stringify(lib.verdictFrame(a,'critique'))+' and '+JSON.stringify(lib.cardRead(a,false,'critique')));
});
check(lib.verdictFrame('\n\nRATING: 9/10\n','critique')===lib.NO_FRAME_EMPTY&&lib.cardRead('\n\nRATING: 9/10\n',false,'critique').trim()==='','blank lines and the unasked line alone leave no words');
is('\nAsk earlier.\nRATING: 9/10\n','critique','Ask earlier.','a rating line under the first words leaves the headline, blank line over them or not');
check(lib.cardRead('\nAsk earlier.\nRATING: 9/10\n',false,'critique').trim()==='Ask earlier.','the full read drops a rating line under the first words');
// Where a rating was asked, the full read is as it was: only the very first line is the rating line.
check(lib.cardRead('RATING: 9/10\nAsk earlier.\n',false,'rating')==='Ask earlier.\n'&&lib.cardRead('RATING: 9/10\nAsk earlier.\n',false)==='Ask earlier.\n','a rating that was asked for: the full read drops its first line, as before');
check(lib.cardRead('\nRATING: 9/10\nAsk earlier.\n',false,'rating')==='RATING: 9/10\nAsk earlier.\n'&&lib.cardRead('\nRATING: 9/10\nAsk earlier.\n',false)==='RATING: 9/10\nAsk earlier.\n','a rated read with a blank first line keeps its rating line in the full read, as before');
// The board, through the real scripts: a round that asked for none, and a round that asked.
var BLANK='\n\nRATING: 9/10\nAsk earlier.\n';
var nr3=node('new-run.js',['--draft','draft.md','--name','blank','--model','Test Model 1.0','--readers','1','--no-brief']);
var run3=nr3.stdout.trim().split('\n').pop(), af3=path.join(run3,'rounds','01-sparring','seat-1.answer.md');
check(nr3.status===0&&node('packet.js',['--run',run3,'--round','01-sparring','--seat','seat-1','--session-model','Test Model 1.0']).status===0,'new-run and packet, blank: '+nr3.stderr);
fs.writeFileSync(af3,BLANK);
var ck3=node('check-answer.js',[af3,'--run',run3]), rr3=node('render-record.js',['--run',run3]), rb3=node('render-board.js',['--run',run3]);
check(ck3.status===0&&/no rating this round/.test(ck3.stdout)&&rr3.status===0&&rb3.status===0,'blank lines over the unasked line: the checker passes it and the pages render: '+ck3.stdout+rr3.stderr+rb3.stderr);
var page3=rb3.status===0?fs.readFileSync(path.join(run3,'board.html'),'utf8'):'', quotes3=page3.match(/<blockquote[^>]*>[\s\S]*?<\/blockquote>/g)||[];
check(quotes3.length===1&&/>Ask earlier\.</.test(quotes3[0])&&page3.indexOf('RATING: 9/10')<0,'the board, blank lines over the unasked line: the headline is the sentence and no part of the page shows the line; got '+JSON.stringify(quotes3));
check(fs.readFileSync(af3,'utf8')===BLANK&&fs.readFileSync(path.join(run3,'record.md'),'utf8').indexOf('RATING: 9/10')>=0,'the answer file and the record keep the line, blank lines and all');
var nr4=node('new-run.js',['--draft','draft.md','--name','asked','--model','Test Model 1.0','--readers','1','--no-brief','--stage','battle']);
var run4=nr4.stdout.trim().split('\n').pop(), af4=path.join(run4,'rounds','01-battle','seat-1.answer.md');
var pk4=node('packet.js',['--run',run4,'--round','01-battle','--seat','seat-1','--rerate','--session-model','Test Model 1.0']);
check(nr4.status===0&&pk4.status===0&&fs.readFileSync(path.join(run4,'rounds','01-battle','seat-1.packet.md'),'utf8').indexOf(lib.NO_RATING_LINE)<0,'a round that asks for a rating: '+nr4.stderr+pk4.stderr);
fs.writeFileSync(af4,BLANK);
var ck4=node('check-answer.js',[af4,'--run',run4]), rb4=node('render-board.js',['--run',run4]);
var page4=rb4.status===0?fs.readFileSync(path.join(run4,'board.html'),'utf8'):'';
check(ck4.status===1&&page4.indexOf('Failed read')>=0&&page4.indexOf('RATING: 9/10')>=0,'a round that asked: the read fails for its blank first line and the board keeps the line it wrote: '+ck4.stdout.split('\n')[0]);

// 6. The same rule under the Answer label and in a second pass, on generated answers. Each answer is built with the unasked
// line and without it: the card shows the two alike.
var G_LABELS=[null,'Answer','## Answer','**Answer**','Answer:','### Answer:','ANSWER'], G_OVER=['','\n','\n\n'], G_GAP=['\n','\n\n','\n  \n\n'], G_RATING=['RATING: 7/10','RATING: 9/10  ','RATING: 10/10'], G_AFTER=['\n','\n\n'], G_TAIL=['','\nTo the crew\nI agree with the other seat.\n'];
function layout(over,label,gap,rating,after,tail,end,bom){ return (bom?'\uFEFF':'')+(over+(label===null?'':label+gap)+(rating===null?'':rating+'\n')+after.slice(1)+'Needs a date.\n'+tail).replace(/\n/g,end); }
var built=0, shown=[];
G_LABELS.forEach(function(label){ G_OVER.forEach(function(over){ (label===null?['']:G_GAP).forEach(function(gap){ G_RATING.forEach(function(rating){ G_AFTER.forEach(function(after){ G_TAIL.forEach(function(tail){ ['\n','\r\n'].forEach(function(end){ [false,true].forEach(function(bom){
  var a=layout(over,label,gap,rating,after,tail,end,bom), b=layout(over,label,gap,null,after,tail,end,bom); built++;
  var head=lib.verdictLine(a,'critique'), frame=lib.verdictFrame(a,'critique');
  if(head!=='Needs a date.'||head!==lib.verdictLine(b,'critique')||frame!==lib.verdictFrame(b,'critique'))shown.push('headline '+JSON.stringify(head)+' of '+JSON.stringify(a));
  ['critique','crew'].forEach(function(c){
    var read=lib.cardRead(a,false,c);
    if(/RATING: \d/.test(read)||lib.renderLite(read)!==lib.renderLite(lib.cardRead(b,false,c)))shown.push('the read under '+c+' '+JSON.stringify(read)+' of '+JSON.stringify(a));
  });
  // Where a rating was asked, the answer under its own rating line is as it was: the read keeps every line under the first.
  if(end==='\n'&&!bom){
    var asked='RATING: 6/10\n'+a, kept=lib.cardRead(asked,false,'rating');
    if(kept!==a.replace(/^\s*\n+/,''))shown.push('an asked rating: the read '+JSON.stringify(kept)+' of '+JSON.stringify(asked));
  }
}); }); }); }); }); }); }); });
check(built>1000&&!shown.length,'an unasked rating line shows on no card, in '+built+' generated answers; '+shown.length+' show it or read otherwise, the first: '+shown[0]);
// A rating line lower in the answer leaves the card too; a sentence that starts like one stays text.
var LOWER='Answer\n\nNeeds a date.\nRATING: 7/10\n\nTo the crew\nI agree.\n', CREW_OPENS='Answer\nNeeds a date.\n\nTo the crew\nRATING: 7/10\nI agree.\n', LIKE='Answer\n\nRATING: 7/10 is what I would give it.\nNeeds a date.\n';
is(LOWER,'critique','Needs a date.','under the label, a rating line under the first words leaves the headline');
check(lib.cardRead(LOWER,false,'critique')===LOWER.replace('RATING: 7/10\n','')&&lib.cardRead(CREW_OPENS,false,'critique')===CREW_OPENS.replace('RATING: 7/10\n','')&&lib.cardRead(LIKE,false,'critique')===LIKE,'the full read drops a rating line under the first words and one that opens the To the crew section, and keeps a sentence that starts like one');
is(LIKE,'critique','RATING: 7/10 is what I would give it. Needs a date.','under the label, a sentence that starts like a rating line is the seat\'s sentence');
check(lib.verdictFrame('Answer\n\nRATING: 7/10\n','critique')!=='RATING: 7/10'&&lib.cardRead('Answer\n\nRATING: 7/10\n',false,'critique').trim()==='Answer','the label and the unasked line alone: no rating is framed, and the read is the label');
check(lib.cardRead('I agree.\nRATING: 7/10\n',false,'crew')==='I agree.\n','a second pass drops a rating line under its first words');
// The board, through the real scripts. A sharing round: the card of an answer under its Answer label.
function fresh(name,stage){ var r=node('new-run.js',['--draft','draft.md','--name',name,'--model','Test Model 1.0','--model-2','Test Model 2.0','--no-brief','--stage',stage]); check(r.status===0,'new-run '+name+': '+r.stderr); return r.stdout.trim().split('\n').pop(); }
function pkt(runDir,round,seat,extra){ var r=node('packet.js',['--run',runDir,'--round',round,'--seat',seat,'--session-model','Test Model 1.0'].concat(extra||[])); check(r.status===0,'packet '+round+' '+seat+': '+r.stderr); }
function put(runDir,round,name,text){ var f=path.join(runDir,'rounds',round,name); fs.writeFileSync(f,text); return node('check-answer.js',[f,'--run',runDir]); }
function pages(runDir){ var a=node('render-record.js',['--run',runDir]), b=node('render-board.js',['--run',runDir]), c=node('render-state.js',['--run',runDir]); check(a.status===0&&b.status===0&&c.status===0,'the pages render: '+a.stderr+b.stderr+c.stderr); return {board:fs.readFileSync(path.join(runDir,'board.html'),'utf8'),record:fs.readFileSync(path.join(runDir,'record.md'),'utf8'),state:c.stdout}; }
var LABELED='Answer\n\nRATING: 7/10\n\nNeeds a date.\n\nTo the crew\nI agree.\n', run6=fresh('labeled','sparring');
['seat-1','seat-2'].forEach(function(s){ pkt(run6,'01-sparring',s); check(put(run6,'01-sparring',s+'.answer.md','The ask has no date.\n').status===0,'a first read, '+s); });
['seat-1','seat-2'].forEach(function(s){ pkt(run6,'02-battle',s); });
check(fs.readFileSync(path.join(run6,'rounds','02-battle','seat-1.packet.md'),'utf8').indexOf(lib.NO_RATING_LINE)>=0,'the sharing round asks for no rating and for the two sections');
['seat-1','seat-2'].forEach(function(s){ var k=put(run6,'02-battle',s+'.answer.md',LABELED); check(k.status===0&&/no rating this round/.test(k.stdout),'the checker passes the labeled answer as a read with no rating: '+k.stdout.split('\n')[0]); });
var p6=pages(run6), quotes6=p6.board.match(/<blockquote[^>]*>[\s\S]*?<\/blockquote>/g)||[];
check(quotes6.length===2&&quotes6.every(function(q){ return />Needs a date\.</.test(q); })&&!/RATING: \d/.test(p6.board),'the board, an unasked line under the Answer label: both headlines are the sentence and no part of the page shows the line; got '+JSON.stringify(quotes6));
check((p6.state.match(/"verdict_line": ?"Needs a date\."/g)||[]).length===2,'the state: each cell\'s verdict_line is the sentence');
check(fs.readFileSync(path.join(run6,'rounds','02-battle','seat-1.answer.md'),'utf8')===LABELED&&p6.record.indexOf('RATING: 7/10')>=0,'the answer file and the record keep the labeled answer as written');
// A second pass that opens with the line, in each place the page prints one: under a sound read (seat-1), under a failed
// read (seat-2, an empty first pass) and alone (seat-2 again, its first pass gone), then before the final reads.
var SECOND='\nRATING: 7/10\n\nI agree with the other seat.\n', run7=fresh('second','battle');
fs.writeFileSync(path.join(proj,'sn.md'),'Where is the ask weakest?\n');
['seat-1','seat-2'].forEach(function(s){ pkt(run7,'01-battle',s,['--sn','sn.md']); });
check(put(run7,'01-battle','seat-1.answer.md','The ask has no date.\n').status===0&&put(run7,'01-battle','seat-2.answer.md','\n').status===1,'a sound first pass and a failed one');
['seat-1','seat-2'].forEach(function(s){ pkt(run7,'01-battle',s,['--crew']); var k=put(run7,'01-battle',s+'.crew.answer.md',SECOND); check(k.status===0&&/second pass/.test(k.stdout),'the checker passes the second pass: '+k.stdout.split('\n')[0]); });
var p7=pages(run7);
check(p7.board.indexOf('Failed read')>=0&&(p7.board.match(/I agree with the other seat\./g)||[]).length>=2&&!/RATING: \d/.test(p7.board),'the board, a second pass that opens with an unasked line, under a sound read and under a failed one: no part of the page shows the line');
check(p7.record.indexOf('RATING: 7/10')>=0&&fs.readFileSync(path.join(run7,'rounds','01-battle','seat-1.crew.answer.md'),'utf8')===SECOND,'the record and the file keep the second pass as written');
fs.unlinkSync(path.join(run7,'rounds','01-battle','seat-2.answer.md'));
var p7b=pages(run7);
check(p7b.board.indexOf('The seat\'s second pass is under the fold')>=0&&!/RATING: \d/.test(p7b.board),'the board, a second pass alone: no part of the page shows the line');
['sn','redflag'].forEach(function(k){ pkt(run7,'02-final','seat-1',['--final',k]); });
check(put(run7,'02-final','seat-1.sn.answer.md','S/N RATIO: 90%\nThe ask is plain.\n').status===0&&put(run7,'02-final','seat-1.redflag.answer.md','NO RED FLAGS\n').status===0,'the final reads');
var p7c=pages(run7);
check(p7c.board.indexOf('Before the final reads')>=0&&p7c.board.indexOf('I agree with the other seat.')>=0&&!/RATING: \d/.test(p7c.board),'the board, a second pass before the final reads: no part of the page shows the line');
// 7. The unasked rating line, wherever it stands. A place is a template with @@ where the line goes; a dress is the
// marks on the line; a spelling is the line itself. Each answer is built with the line and without it (the twin).
var RW_B='=== REWRITE BEGIN ===', RW_E='=== REWRITE END ===';
var U_PLACES=['@@\nNeeds a date.\n','\n\n@@\n\nNeeds a date.\n','**Review**\n\n@@\n\nNeeds a date.\n','My read:\n@@\nNeeds a date.\n',
  'Answer\n\n@@\n\nNeeds a date.\n\nTo the crew\nI agree with the other seat.\n','Answer\n\n## Review\n\n@@\n\nNeeds a date.\n\nTo the crew\nI agree.\n',
  '## Review\n\nAnswer\n\n@@\n\nNeeds a date.\n\nTo the crew\nI agree.\n','Needs a date.\n\n@@\n\nName the day.\n','Needs a date.\n@@\n','Needs a date.\n@@\nName the day.\n',
  'Needs a date.\n\n@@\n','Answer\nNeeds a date.\n\nTo the crew\n@@\nI agree with the other seat.\n','---\n@@\nNeeds a date.\n',
  RW_B+'\nDear Ann, fund it.\n'+RW_E+'\n\n@@\n\nShorter and plainer.\n',RW_B+'\nDear Ann, fund it.\n'+RW_E+'\n\n## Why\n@@\nShorter and plainer.\n','@@\n'+RW_B+'\nDear Ann, fund it.\n'+RW_E+'\nShorter.\n',
  '> The other seat wrote this.\n\n@@\n\nNeeds a date.\n','Needs a date.\n\n- one\n- two\n\n@@\n','Claude Alpha 5 gave:\n@@\nI would not go that low.\n',
  '## Rating\n\n@@\n\nNeeds a date.\n','**Rating:**\n@@\nNeeds a date.\n',
  '@@\n\n@@\n\nNeeds a date.\n','@@\n\n## Review\n\n@@\n\nNeeds a date.\n','Needs a date.\n\n@@\n\nName the day.\n\n@@\n']
  .concat([1,2,3,4,5,6].map(function(n){ return '#'.repeat(n)+' Review\n\n@@\n\nNeeds a date.\n'; })).concat(['# Review\n@@\nNeeds a date.\n']);
var U_DRESS=[function(r){ return r; },function(r){ return '**'+r+'**'; },function(r){ return '*'+r+'*'; },function(r){ return '__'+r+'__'; },function(r){ return '_'+r+'_'; },function(r){ return '`'+r+'`'; },
  function(r){ return r.replace(/^(\S+)/,'**$1**'); },function(r){ return '- '+r; },function(r){ return '* '+r; },function(r){ return '+ '+r; },function(r){ return '\u2022 '+r; },function(r){ return '1. '+r; },function(r){ return '2) '+r; },
  function(r){ return '## **'+r+'**'; },function(r){ return '- **'+r+'**'; },function(r){ return r+'.'; },function(r){ return r+'!'; },function(r){ return '('+r+')'; },function(r){ return '['+r+']'; },function(r){ return '"'+r+'"'; },
  function(r){ return r+' <!-- note -->'; },function(r){ return '<!-- x --> '+r; },function(r){ return '<b>'+r+'</b>'; },function(r){ return r+'<br>'; },function(r){ return '| '+r+' |'; },function(r){ return r+' \u2713'; },
  function(r){ return '\u200b'+r; },function(r){ return r+'  '; },function(r){ return '  '+r; }]
  .concat([1,2,3,4,5,6].map(function(n){ return function(r){ return '#'.repeat(n)+' '+r; }; }));
var U_SPELL=['RATING: 7/10','RATING: 9/10','RATING: 10/10','Rating: 7/10','rating: 4/10','RATING : 7/10','RATING:7/10','RATING: 7 / 10','RATING - 7/10','RATING 7/10','RATING: 7 out of 10','RATING: 7.5/10','RATING\\: 7/10','8/10','8 / 10','8 out of 10'];
function placed(place,line){ return line===null?place.replace(/@@\n/g,''):place.replace(/@@/g,line); }
// The answer as the board prints a sound final read; before the rule there is no such reading and the answer is printed whole.
function finalShown(t,c){ return typeof lib.shownAnswer==='function'?lib.shownAnswer(t,c):t; }
var SAYS=/\d\s*(?:\/|out of)\s*10/i, uBuilt=0, uShown=[];
function unasked(a,b,what){
  uBuilt++;
  var head=lib.verdictFrame(a,'critique');
  if(SAYS.test(head)||head!==lib.verdictFrame(b,'critique')||lib.verdictLine(a,'critique')!==lib.verdictLine(b,'critique'))uShown.push('the headline '+JSON.stringify(head)+' of '+what);
  ['critique','crew'].forEach(function(c){ var read=lib.cardRead(a,false,c); if(SAYS.test(read)||lib.renderLite(read)!==lib.renderLite(lib.cardRead(b,false,c)))uShown.push('the read under '+c+' '+JSON.stringify(read)+' of '+what); });
}
U_PLACES.forEach(function(place){ var twin=placed(place,null); U_DRESS.forEach(function(dress){ U_SPELL.forEach(function(spell){ var a=placed(place,dress(spell)); unasked(a,twin,JSON.stringify(a)); }); }); });
// Both line ends and a byte-order mark, on every place.
U_PLACES.forEach(function(place){ var twin=placed(place,null); ['RATING: 7/10','- **Rating: 9/10**','8/10'].forEach(function(line){ [['\r\n',false],['\n',true],['\r\n',true]].forEach(function(v){
  var a=(v[1]?'\uFEFF':'')+placed(place,line).replace(/\n/g,v[0]); unasked(a,(v[1]?'\uFEFF':'')+twin.replace(/\n/g,v[0]),JSON.stringify(a)); }); }); });
// A final read: the line under the read's own first line, in every place that holds no label and no rewrite.
[['sn','S/N RATIO: 80%\n'],['redflag','RED FLAGS FOUND: 1\n']].forEach(function(f){ U_PLACES.filter(function(p){ return p.indexOf('Answer')<0&&p.indexOf(RW_B)<0; }).forEach(function(place){ var twin=f[1]+placed(place,null); U_DRESS.forEach(function(dress){ ['RATING: 7/10','Rating: 9/10','RATING 7 out of 10','8/10'].forEach(function(spell){
  var a=f[1]+placed(place,dress(spell)), head=lib.verdictFrame(a,f[0]), read=finalShown(a,f[0]); uBuilt++;
  if(SAYS.test(head)||head!==lib.verdictFrame(twin,f[0]))uShown.push('the headline '+JSON.stringify(head)+' of the final read '+JSON.stringify(a));
  if(SAYS.test(read)||lib.renderLite(read)!==lib.renderLite(twin))uShown.push('the final read as printed '+JSON.stringify(read)+' of '+JSON.stringify(a));
}); }); }); });
check(uBuilt>20000&&!uShown.length,'the unasked rating line, wherever it stands: it shows on no card in '+uBuilt+' generated answers; '+uShown.length+' show it or read otherwise, the first: '+uShown[0]);
// The word on one line and the number on the next: the number's line goes, and the word's line is as the seat wrote it.
[['## Rating\n\n8/10\n\nToo vague.\n','Too vague.'],['**Rating:**\n8/10\nToo vague.\n','Too vague.'],['Rating:\n8/10\nToo vague.\n','Too vague.'],['8/10\nToo vague.\n','Too vague.'],['RATING\n8/10\nToo vague.\n','RATING Too vague.']].forEach(function(w){
  is(w[0],'critique',w[1],'the word on one line and the number on the next: '+JSON.stringify(w[0]));
  check(lib.cardRead(w[0],false,'critique')===w[0].replace('8/10\n','').replace(/^\s*\n+/,''),'the read loses the number\'s line alone: '+JSON.stringify(lib.cardRead(w[0],false,'critique')));
});
// The lines that stay, each on its side of the rule. A line with any other word on it is the seat's text, in every place.
var U_STAYS=['RATING: seven/10','OVERALL RATING: 7/10','Final rating: 7/10','My rating: 7/10','Score: 7/10','Clarity: 8/10','RATING: 7 of 10','Rating: 4 of 5','RATING: 7','RATING: 7/100','8/100','RATING: 7/10 (2)','Ratings: 7/10 and 8/10','RATING: 710','Rating 2010','RATING: 7 10','Page 3/10','3/10/2026','8/10/10',
  'RATING: 7/10 because it is vague.','Too vague. RATING: 7/10','I would give it RATING: 7/10','RATING: 7/10 is what I would give it.','8/10 readers stop here.'];
var sBuilt=0, sGone=[];
U_PLACES.filter(function(p){ return p.indexOf(RW_B)<0; }).forEach(function(place){ U_STAYS.forEach(function(line){ ['critique','crew'].forEach(function(c){
  var a=placed(place,line), read=lib.cardRead(a,false,c); sBuilt++;
  if(read!==a.replace(/^\s*\n+/,''))sGone.push('the read under '+c+' '+JSON.stringify(read)+' of '+JSON.stringify(a));
}); }); });
U_STAYS.forEach(function(line){ var a='## Review\n\n'+line+'\n\nNeeds a date.\n', head=lib.verdictFrame(a,'critique'); sBuilt++; if(head==='Needs a date.')sGone.push('the headline passes over '+JSON.stringify(line)); });
// A quoted line and a line in a code fence are not the seat's own: never the headline, and kept in the read.
U_SPELL.forEach(function(spell){ [['a quoted line','> '+spell],['a code fence','```\n'+spell+'\n```'],['a tilde fence','~~~\n'+spell+'\n~~~']].forEach(function(k){
  var a='## Review\n\n'+k[1]+'\n\nNeeds a date.\n', read=lib.cardRead(a,false,'critique'); sBuilt++;
  if(read!==a||lib.verdictFrame(a,'critique')!=='Needs a date.')sGone.push(k[0]+': '+JSON.stringify(read)+' and '+JSON.stringify(lib.verdictFrame(a,'critique'))+' of '+JSON.stringify(a));
}); });
// Inside the rewrite the line is the piece's own text: the rewrite holds it, and so does the read that shows the rewrite.
U_SPELL.forEach(function(spell){ var a=RW_B+'\nDear Ann,\n'+spell+'\nFund it.\n'+RW_E+'\nShorter.\n'; sBuilt++;
  if(lib.rewriteOf(a).text.indexOf(spell)<0||lib.cardRead(a,false,'critique').indexOf(spell)<0)sGone.push('inside the rewrite: '+JSON.stringify(a)); });
// A round that asked for a rating: its first line is its number, and every line under it is as the seat wrote it.
U_PLACES.filter(function(p){ return p.indexOf(RW_B)<0; }).forEach(function(place){ U_SPELL.forEach(function(spell){ var a=placed(place,spell), asked='RATING: 6/10\n'+a; sBuilt++;
  if(lib.cardRead(asked,false,'rating')!==a.replace(/^\s*\n+/,'')||lib.cardRead(asked,false)!==a.replace(/^\s*\n+/,''))sGone.push('an asked rating: the read of '+JSON.stringify(asked)); }); });
check(lib.verdictLine('RATING: 6/10\nRATING: 7/10\nNeeds a date.\n','rating')==='RATING: 7/10 Needs a date.','a round that asked: a second rating line under the first is the seat\'s text, as before; got '+JSON.stringify(lib.verdictLine('RATING: 6/10\nRATING: 7/10\nNeeds a date.\n','rating')));
check(sBuilt>1500&&!sGone.length,'the lines that stay: '+sBuilt+' generated answers keep them; '+sGone.length+' lose one, the first: '+sGone[0]);
check(lib.verdictFrame('## Review\n\nRATING: 7/10\n','critique')==='Review'&&lib.verdictFrame('RATING: 7/10\n**Rating: 7/10**\n8/10\n','critique')===lib.NO_FRAME_EMPTY,'a heading and the line alone frame the heading; lines that are all ratings leave no words');
// No stall: a long run of spaces, of marks, of angle brackets and of comment openers on a line the rule reads.
var u0=Date.now(); ['RATING:'+' '.repeat(400000)+'7/10','#'.repeat(200000)+' '.repeat(200000)+'RATING: 7/10','<'.repeat(400000)+'RATING: 7/10','RATING: 7/10'+'<!--'.repeat(100000),'<!-- x -->'+'<!--'.repeat(100000)+'RATING: 7/10','- '.repeat(200000)+'RATING: 7/10','1. '.repeat(130000)+'RATING: 7/10','*'.repeat(400000)+'RATING: 7/10','<b>'.repeat(130000)+'RATING: 7/10'].forEach(function(l){ var a='## Review\n\n'+l+'\n\nNeeds a date.\n'; lib.cardRead(a,false,'critique'); finalShown('S/N RATIO: 80%\n'+a,'sn'); });
check(Date.now()-u0<1500,'a long run of spaces, marks, brackets or comment openers on a rating line does not stall the card\'s read: '+(Date.now()-u0)+' ms');
// The board, through the real scripts. The line under a heading, a quoted line beside it, and the state.
var run8=fresh('heading','sparring'), UNDER='## Review\n\nRATING: 7/10\n\nToo vague.\n', QUOTED='Claude Alpha 5 gave:\n\n> RATING: 4/10\n\nI would not go that low.\n';
['seat-1','seat-2'].forEach(function(s){ pkt(run8,'01-sparring',s); });
var k8=put(run8,'01-sparring','seat-1.answer.md',UNDER), k8b=put(run8,'01-sparring','seat-2.answer.md',QUOTED);
check(k8.status===0&&/no rating this round/.test(k8.stdout)&&k8b.status===0,'the checker passes both as reads with no rating: '+k8.stdout.split('\n')[0]);
var p8=pages(run8), quotes8=p8.board.match(/<blockquote[^>]*>[\s\S]*?<\/blockquote>/g)||[];
check(quotes8.length===2&&/>Too vague\.</.test(quotes8[0])&&/>I would not go that low\.</.test(quotes8[1])&&p8.board.indexOf('RATING: 7/10')<0,'the board, the line under a heading: the headline is the sentence and no part of the page shows the line; got '+JSON.stringify(quotes8));
check(p8.board.indexOf('RATING: 4/10')>=0,'the board keeps a quoted rating line in the read: it is the other seat\'s');
check(/"verdict_line": ?"Too vague\."/.test(p8.state),'the state: the verdict_line is the sentence');
check(fs.readFileSync(path.join(run8,'rounds','01-sparring','seat-1.answer.md'),'utf8')===UNDER&&p8.record.indexOf('RATING: 7/10')>=0,'the answer file and the record keep the line under its heading');
// A final read: on the cards, then under the scoreboard once a later round takes the cards back; a failed final read whole.
var FINAL_SN='S/N RATIO: 80%\n\n## Review\n\n**RATING: 7/10**\n\nToo vague.\n';
['seat-1','seat-2'].forEach(function(s){ ['sn','redflag'].forEach(function(k){ pkt(run8,'02-final',s,['--final',k]); }); });
check(put(run8,'02-final','seat-1.sn.answer.md',FINAL_SN).status===0&&put(run8,'02-final','seat-1.redflag.answer.md','NO RED FLAGS\nRATING: 9/10\n').status===0,'the final reads pass their checks with a rating line in them');
check(put(run8,'02-final','seat-2.sn.answer.md','RATING: 3/10\nNot a final read.\n').status===1&&put(run8,'02-final','seat-2.redflag.answer.md','NO RED FLAGS\n').status===0,'a final read that opens with a rating line fails its check');
var p8f=pages(run8), cards8=p8f.board.match(/<figure class="frame[\s\S]*?<\/figure>/g)||[];
check(cards8.length===2&&/<blockquote>Too vague\.<\/blockquote>/.test(cards8[0])&&!/RATING: [79]\/10/.test(p8f.board),'the board, a final read: the card\'s headline is the sentence and no part of the page shows the unasked lines; got '+JSON.stringify((cards8[0]||'').match(/<blockquote>[\s\S]*?<\/blockquote>/)));
check(p8f.board.indexOf('RATING: 3/10')>=0,'a failed final read is shown whole, its own first line with it');
check(p8f.record.indexOf('**RATING: 7/10**')>=0&&p8f.record.indexOf('RATING: 9/10')>=0,'the record keeps the final reads as written');
['seat-1','seat-2'].forEach(function(s){ pkt(run8,'03-battle',s); put(run8,'03-battle',s+'.answer.md','Answer\nThe date is still missing.\n\nTo the crew\nI agree.\n'); });
var p8g=pages(run8);
check(p8g.board.indexOf('S/N read')>=0&&p8g.board.indexOf('Too vague.')>=0&&!/RATING: [79]\/10/.test(p8g.board)&&p8g.board.indexOf('RATING: 3/10')>=0,'the board, the final reads under the scoreboard: no part of the page shows the unasked lines, and the failed read is whole');
// A second pass with the line under a heading and in bold.
var run9=fresh('second-heading','battle');
['seat-1','seat-2'].forEach(function(s){ pkt(run9,'01-battle',s,['--sn','sn.md']); put(run9,'01-battle',s+'.answer.md','The ask has no date.\n'); });
['seat-1','seat-2'].forEach(function(s){ pkt(run9,'01-battle',s,['--crew']); var k=put(run9,'01-battle',s+'.crew.answer.md','## To the other seat\n\n**Rating: 7/10**\n\nI agree with the other seat.\n'); check(k.status===0,'the checker passes the second pass: '+k.stdout.split('\n')[0]); });
var p9=pages(run9);
check((p9.board.match(/I agree with the other seat\./g)||[]).length>=2&&!/rating: \d/i.test(p9.board.replace(/<style[\s\S]*?<\/style>/g,'').replace(/<script[\s\S]*?<\/script>/g,'')),'the board, a second pass with the line under a heading: no part of the page shows it');
fs.rmSync(proj,{recursive:true,force:true});

if(failures.length){ failures.forEach(function(f){console.log('FAIL: '+f);}); console.log('headline_check: '+failures.length+' failure(s), '+passes+' passed'); process.exit(1); }
console.log('headline_check: '+passes+' checks passed');
