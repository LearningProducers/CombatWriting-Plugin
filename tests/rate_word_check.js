// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// rate_word_check.js: code reads the word `rate` from the command's own option words, never from the draft.
//
// `rate` is a common word. Read by the host "anywhere in the arguments", a draft that says "our response rate
// doubled" turned on a rating. Now the host writes the arguments whole to an inbox file and passes it as --args;
// lib.rateAsked reads `rate` only among the mode words that open the arguments' first line, and only when that line
// ends there, goes on with a keyword, or goes on with one path alone. Inside a draft, a brief, a reader, a question
// or a seat line the word is text. --rate stays for the person's own words asking for a rating. `rerate` in battle
// is untouched: it still counts anywhere in the line.
//
// What it pins:
//   - lib.rateAsked: true for `rate`, `cold rate`, `debate RATE`, `rate` before a keyword (`question:`, `brief:`,
//     `brief <name>:`, `seat-2:`, a dashed keyword) or one path, and on its own first line over a pasted draft;
//     false for the word in a draft's first line, in a question, in a brief, on a later line, as `rate:` or with a
//     draft on the same line. Fast on a long line of spaces. A path is a word with a known extension or an opening
//     only a path has (./ ../ ~/ / \ or a drive), so `24/7` and `N/A` are words; a path may be followed by a keyword.
//   - lib.rateAsText: `rate` opens the line and the words after it make it text. KL-rate-line: a draft whose first line
//     is option words alone (`Rate`, `Cold Rate`) reads as the ask, and docs/known-limits.md names it while it does;
//     it names too, while code reads them so, `rate` after a path or with a comma as text with no note, and the note
//     under a draft whose own first word is "Rate"; and each shape it names stands in the YES or NO list, so a change
//     of the code fails here. Option words, one path and a keyword ask; `rate:`, `rate!` and `rate?` are silent.
//   - The sparring skill's examples of the person's own words asking for a rating never open with `rate`.
//   - Every keyword in the sparring skill's PASTE RULE paragraph, parsed from the paragraph, reads true after `rate`,
//     so a keyword added to the rule cannot become a silent no-rating; the parser is run on a planted keyword first.
//   - A seeded probe of 20,000 inputs built from a grammar (mode words with or without `rate`, a tail of a known kind,
//     a draft under it that may say "rate"), each with the answer the grammar gives, never the code's.
//   - packet.js --args: a draft holding the word builds a critique packet; `rate` among the option words builds a
//     rating packet; a --args file that is not there, or a folder, is refused by both scripts with a line, never a
//     stack; --rate alone still asks.
//   - announce.js: reads --rate as packet.js does, and --args the same way, so the forming line says rerate on a
//     rated round and nothing on an unrated one; under it, lib.RATE_AS_TEXT_LINE when `rate` was read as text, logged
//     rate_as_text, never with --rate and never in a battle round.
//   - No eval prompt opens `/cw:sparring` with `rate` in the shape that asks nothing; the help, the plugin README,
//     the map's `rate` row and the sparring skill say `rate` goes on its own line.
//
// Run from the repository root: node tests/rate_word_check.js. Exit 0 on pass, 1 on any failure, one line per failure.
'use strict';
var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var root=path.join(__dirname,'..'), scripts=path.join(root,'plugins','combat-writing','scripts');
var lib=require(path.join(scripts,'lib.js'));
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function read(p){ return fs.readFileSync(p,'utf8'); }
var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-rate-'));
function node(script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:proj,encoding:'utf8'}); }
function logOf(run){ return read(path.join(run,'log.jsonl')).trim().split('\n').map(function(l){ return JSON.parse(l); }); }
function packetLine(run,round,seat){ return logOf(run).filter(function(e){ return e.event==='packet.built'&&e.round===round&&e.seat===seat; }).pop(); }

// 1. The reader.
check(typeof lib.rateAsked==='function','lib exports rateAsked');
var asks=typeof lib.rateAsked==='function'?lib.rateAsked:function(){ return null; };
var YES=['rate','RATE','Rate','cold rate','debate rate','rate debate','rate question: is the opening clear?','rate brief: I sell bread.',
  'rate brief cold-email: rules','rate brief update cold-email: one more','rate seat-2: you first','rate -brief: dashed','rate brief- a dash',
  'rate update brief: one more','rate seat 2: you first','rate fq: is it clear?','rate sparring:','rate reader: Dana','rate ./drafts/letter.md','rate letter.md',
  'rate letter.md question: does the ask land?','rate ./d.md seat-2: you first','rate C:\\drafts\\letter.md','rate ~/letter.txt','rate letter.MD','rate drafts\\letter.md','rate /home/d/letter',
  'Rate\n\nOur rate doubled.','Cold Rate\nHi Dana,','Rate question: can we lock the price?\nHi Dana,','rate\nHi Dana,\n\nOur response rate doubled.\n','\n\nrate\nHi Dana,\n','  rate  \nHi Dana,'];
var NO=['','Our response rate doubled this year.','Hi Dana,\nOur response rate doubled.','question: is the rate table clear?',
  'brief: rate every claim.','cold\nrate','rate: 10/10','rate this 10/10','Rate cuts are coming, Dana.','debate rate cuts now',
  'rate Hi Dana, I run a bakery.','seat-2: rate it','sparring:\nrate this draft','rated','rates','berate','Rate update: Q3 numbers','rate Hi Dana: I run a bakery.','Rate note - read this','rate qwen-test',
  'Rate 24/7','Rate N/A','rate letter.docx','rate my letter.md','rate letter','rate ...','rate /','rate "my letter.md"','rate letter.md and more'];
// The shapes KL-rate-line names, held both ways, so a change of the code fails here and never leaves the page false in
// silence (the Fable read of 5484454, LOW 4): asked, the first lines of option words that rate; silent, `rate` after a
// path or with a mark on it.
var KL_ASKED=['Rate card.md','Rate Brief - Q3','Rate /hour','rate card.md brief: x'], KL_SILENT=['letter.md rate','cold letter.md rate','rate,','rate.','rate:','rate!','rate?'];
YES=YES.concat(KL_ASKED); NO=NO.concat(KL_SILENT);
// The record of the ruling (RULINGS.md, "A first line of option words is the ask") names the same shapes: the ones it says
// code rates are KL_ASKED, and the ones it says go the other way, `rate` with a mark on it, are in KL_SILENT.
var n2=(/^- A first line of option words is the ask[^\n]*$/m.exec(read(path.join(root,'RULINGS.md')))||[''])[0], n2Ticks=function(s){ return (s.match(/`[^`]+`/g)||[]).map(function(t){ return t.slice(1,-1); }); };
var n2Rates=n2Ticks((n2.split('names every shape code rates')[1]||'').split('with the two shapes')[0]), n2Other=n2Ticks((n2.split('with the two shapes that go the other way')[1]||'').split('the note shows')[0]).filter(function(t){ return t!=='rate'; });
check(!!n2&&JSON.stringify(n2Rates.slice().sort())===JSON.stringify(KL_ASKED.slice().sort())&&n2Other.length>0&&n2Other.every(function(t){ return KL_SILENT.indexOf(t)>=0; }),'RULINGS.md, "A first line of option words is the ask": the shapes it names must be the ones this test holds, those code rates equal to KL_ASKED and those that go the other way in KL_SILENT; it names '+JSON.stringify([n2Rates,n2Other]));
YES.forEach(function(t){ check(asks(t)===true,'rateAsked must read a rating in '+JSON.stringify(t)); });
NO.forEach(function(t){ check(asks(t)===false,'rateAsked must read no rating in '+JSON.stringify(t)); });
var t0=Date.now(); asks('rate '+new Array(200001).join(' ')+'x'); asks('rate'+new Array(100001).join(' a')+':');
check(Date.now()-t0<1000,'rateAsked must be fast on a long line (took '+(Date.now()-t0)+' ms)');
var asText=typeof lib.rateAsText==='function'?lib.rateAsText:function(){ return null; };
['rate Hi Dana, I run a bakery.','cold rate Hi Dana','rate it','rate please','Rate 24/7','rate opus: you first','Rate cuts are coming, Dana.'].forEach(function(t){ check(asText(t)===true,'rateAsText must say `rate` was read as text in '+JSON.stringify(t)); });
['','rate','rate\nHi Dana,','Hi Dana, our rate doubled.','rate question: x','cold','Rated well.','rate letter.md'].concat(KL_SILENT).forEach(function(t){ check(asText(t)===false,'rateAsText must say nothing of '+JSON.stringify(t)); });
check(typeof lib.RATE_AS_TEXT_LINE==='string'&&/line of its own/.test(lib.RATE_AS_TEXT_LINE)&&/No rating asked/.test(lib.RATE_AS_TEXT_LINE),'lib.RATE_AS_TEXT_LINE says no rating was asked and to put `rate` on its own line');
// KL-rate-line: while a first line of option words alone reads as the ask, the known-limits page names it.
var kl=read(path.join(root,'docs','known-limits.md'));
if(asks('Rate\n\nOur rate doubled.')===true)check(/^Id: KL-rate-line$/m.test(kl),'docs/known-limits.md must name KL-rate-line while a first line `Rate` reads as the ask');
// KL-rate-line also names the two silent shapes while code reads them so: `rate` after a path, or with a comma or a
// stop on it, asks nothing and prints no note; and the note under a draft whose own first word is "Rate".
var klRate=kl.indexOf('Id: KL-rate-line')<0?'':kl.slice(kl.indexOf('Id: KL-rate-line')).split('\n### ')[0];
if(asks('Rate card.md\n\nOur rate doubled.')===true&&asks('Rate Brief - Q3\n\nx')===true)check(/option words, then nothing, a keyword or one path/.test(klRate)&&/`Rate card\.md`/.test(klRate)&&/`Rate Brief - Q3`/.test(klRate),'docs/known-limits.md: KL-rate-line must name every shape code rates, option words, then nothing, a keyword or one path (`Rate Brief - Q3`, `Rate card.md`)');
if(asks('letter.md rate')===false&&asText('letter.md rate')===false)check(/`letter\.md rate`/.test(klRate)&&/`rate,`/.test(klRate),'docs/known-limits.md: KL-rate-line must say `rate` after a path (`letter.md rate`) or with a comma (`rate,`) is text and no line says so');
if(asks('rate card.md brief: x')===true)check(/`rate card\.md brief: x`/.test(klRate),'docs/known-limits.md: KL-rate-line must name option words, one path, then a keyword (`rate card.md brief: x`) as asked');
if(asks('rate:')===false&&asText('rate:')===false)check(/`rate:`/.test(klRate)&&/`rate!`/.test(klRate)&&/`rate\?`/.test(klRate),'docs/known-limits.md: KL-rate-line must name `rate:`, `rate!` and `rate?` as silent, like `rate,`');
if(asText('Rate limits are tight this quarter, Dana.')===true)check(/own first word is "Rate"/.test(klRate),'docs/known-limits.md: KL-rate-line must say the note shows under a draft whose own first word is "Rate"');

// 1b. THE PASTE RULE's keywords, read from the sparring skill, each true after `rate`.
function pasteKeywords(paragraph){
  var m=/The keywords: ([\s\S]*?); they match/.exec(paragraph||''); if(!m)return null;
  var out=[], re=/`([^`]+)`/g, k;
  while((k=re.exec(m[1])))out.push(k[1]);
  return out;
}
function missedAfterRate(words){ return words.filter(function(w){ var t='rate '+w.replace('<name>','cold-email')+' text'; return asks(t)!==true; }); }
var sparText=read(path.join(root,'plugins','combat-writing','skills','sparring','SKILL.md'));
var para=(sparText.split('\n').filter(function(l){ return /^THE PASTE RULE/.test(l); })[0])||'';
var kws=pasteKeywords(para);
check(!!kws&&kws.length>=19,'the PASTE RULE paragraph yields its keyword list ('+(kws?kws.length:'none')+' read)');
var planted=pasteKeywords('The keywords: `brief:`, `zz:`; they match');
check(!!planted&&missedAfterRate(planted).join()==='zz:','the keyword check finds a planted keyword that reads no rating');
missedAfterRate(kws||[]).forEach(function(w){ check(false,'`rate '+w+'` must read a rating: a PASTE RULE keyword after `rate`'); });
['rate update brief cold-email: x','rate brief update cold-email: x'].forEach(function(t){ check(asks(t)===true,'rateAsked must read a rating in '+JSON.stringify(t)); });

// 1c. A seeded probe: each input built from parts whose answer is known.
var seed=20261218; function rnd(n){ seed=(seed*1103515245+12345)%2147483648; return seed%n; }
function pick(a){ return a[rnd(a.length)]; }
function cased(w){ return pick([w,w.toUpperCase(),w.charAt(0).toUpperCase()+w.slice(1)]); }
var TAILS=[['',true],['question: is it clear?',true],['brief: I sell bread.',true],['seat-2: you first',true],['-Sn: share',true],['brief cold-email: rules',true],
  ['letter.md',true],['./d/letter',true],['~/letter.txt',true],['letter.md question: does it land?',true],
  ['Hi Dana, I run a bakery.',false],['24/7',false],['N/A',false],['it',false],['letter.docx',false],['my letter.md',false],['rate doubled',false],['opus: you first',false]];
var BODIES=['','\nHi Dana,\n\nOur response rate doubled.\n','\r\nDear board,\r\nPlease rate the plan.\r\n','\n\nrate\n'];
var wrong=0, firstWrong=null;
for(var i=0;i<20000;i++){
  var modes=[], n=1+rnd(3), hasRate=false;
  for(var j=0;j<n;j++){ var w=pick(['rate','cold','debate']); if(w==='rate')hasRate=true; modes.push(cased(w)); }
  var tail=pick(TAILS), line=modes.join(' ')+(tail[0]?' '+tail[0]:'');
  var text=pick(['','\n','  \n','\uFEFF'])+line+pick(BODIES);
  var want=hasRate&&tail[1];
  if(asks(text)!==want){ wrong++; if(!firstWrong)firstWrong=JSON.stringify(text)+' read '+asks(text); }
}
check(wrong===0,'the seeded probe: '+wrong+' of 20000 read wrong'+(firstWrong?', first: '+firstWrong:''));

// 2. packet.js --args.
fs.writeFileSync(path.join(proj,'draft.md'),'Hi Dana,\n\nOur response rate doubled this year.\n');
var run=node('new-run.js',['--readers','1','--draft','draft.md','--name','rate-word','--model','Test Model']).stdout.trim();
fs.writeFileSync(path.join(proj,'in-draft.paste.md'),'Hi Dana,\n\nOur response rate doubled this year.\n');
fs.writeFileSync(path.join(proj,'option.paste.md'),'rate\nHi Dana,\n\nOur response rate doubled this year.\n');
var r1=node('packet.js',['--run',run,'--round','01-sparring','--seat','seat-1','--args','in-draft.paste.md']);
var e1=packetLine(run,'01-sparring','seat-1');
check(r1.status===0&&!!e1&&e1.contract==='critique','packet.js --args: a draft holding "rate" builds a critique packet (exit '+r1.status+', '+(e1&&e1.contract)+')');
var r2=node('packet.js',['--run',run,'--round','01-sparring','--seat','seat-1','--args','option.paste.md']);
var e2=packetLine(run,'01-sparring','seat-1');
check(r2.status===0&&!!e2&&e2.contract==='rating','packet.js --args: `rate` among the option words builds a rating packet ('+(e2&&e2.contract)+')');
var r3=node('packet.js',['--run',run,'--round','01-sparring','--seat','seat-1','--args','missing.paste.md']);
check(r3.status!==0&&/--args/.test(r3.stderr),'packet.js --args: a file that is not there is refused');
fs.mkdirSync(path.join(proj,'a-folder'));
var r5=node('packet.js',['--run',run,'--round','01-sparring','--seat','seat-1','--args','a-folder']);
check(r5.status!==0&&/--args/.test(r5.stderr)&&!/\n\s+at /.test(r5.stderr),'packet.js --args naming a folder is refused with a line, no stack ('+r5.status+', '+r5.stderr.trim().slice(0,80)+')');
var r4=node('packet.js',['--run',run,'--round','01-sparring','--seat','seat-1','--rate']);
var e4=packetLine(run,'01-sparring','seat-1');
check(r4.status===0&&!!e4&&e4.contract==='rating','packet.js --rate alone still asks for a rating');

// 3. announce.js reads --rate and --args as packet.js does.
function forming(extra){ var r=node('announce.js',['--run',run,'--round','01-sparring','--kind','plain','--to','seat-1'].concat(extra)); return {status:r.status,out:r.stdout.trim().replace('. '+lib.WAIT_WORDS,'')}; } // the wait it ends with on the screen: tests/next_step_check.js
var a1=forming(['--rate']), a2=forming(['--args','option.paste.md']), a3=forming(['--args','in-draft.paste.md']), a4=forming([]);
check(a1.status===0&&/, rate$/.test(a1.out),'announce.js --rate: the forming line says rate ('+a1.out+')');
check(a2.status===0&&/, rate$/.test(a2.out),'announce.js --args with `rate` among the option words: the forming line says rate ('+a2.out+')');
check(a3.status===0&&!/, (re)?rate/.test(a3.out),'announce.js --args with "rate" in the draft alone: no rating word ('+a3.out+')');
check(a4.status===0&&!/, (re)?rate/.test(a4.out),'announce.js with no flag: no rating word ('+a4.out+')');
fs.writeFileSync(path.join(proj,'same-line.paste.md'),'rate Hi Dana,\n\nOur response rate doubled this year.\n');
var a5=forming(['--args','same-line.paste.md']), a6=forming(['--args','same-line.paste.md','--rate']), a7=forming(['--args','option.paste.md']);
var a5lines=a5.out.split('\n');
check(a5.status===0&&a5lines.length===2&&!/, (re)?rate/.test(a5lines[0])&&a5lines[1]===lib.RATE_AS_TEXT_LINE,'announce.js --args with `rate` before the draft on one line: the forming line, then the rate-as-text line ('+JSON.stringify(a5.out)+')');
var annLog=logOf(run).filter(function(e){ return e.event==='round.announced'; });
check(annLog.some(function(e){ return e.rate_as_text===true&&e.line===a5lines[0]; })&&annLog.filter(function(e){ return e.rate_as_text===true; }).length===1,'announce.js logs rate_as_text on that round');
check(a6.status===0&&a6.out.split('\n').length===1&&/, rate$/.test(a6.out),'announce.js --rate with the same file: rate, and no rate-as-text line ('+JSON.stringify(a6.out)+')');
check(a7.status===0&&a7.out.split('\n').length===1,'announce.js with `rate` on its own line: one line ('+JSON.stringify(a7.out)+')');
var a8=node('announce.js',['--run',run,'--round','02-battle','--kind','N','--to','seat-1','--args','same-line.paste.md']);
check(a8.status===0&&a8.stdout.indexOf(lib.RATE_AS_TEXT_LINE)<0,'announce.js on a battle round prints no rate-as-text line ('+JSON.stringify(a8.stdout.trim())+')');
var a9r=node('announce.js',['--run',run,'--round','01-sparring','--kind','plain','--to','seat-1','--args','a-folder']);
check(a9r.status!==0&&/--args/.test(a9r.stderr)&&!/\n\s+at /.test(a9r.stderr),'announce.js --args naming a folder is refused with a line, no stack ('+a9r.status+', '+a9r.stderr.trim().slice(0,80)+')');

// 4. The words the host reads say the same.
var spar=read(path.join(root,'plugins','combat-writing','skills','sparring','SKILL.md'));
check(!/anywhere in the (arguments|line)/.test(spar.split('\n').filter(function(l){ return /`rate`/.test(l); }).join('\n')),'skills/sparring: `rate` is no longer read anywhere in the arguments');
check(/--args/.test(spar),'skills/sparring: the host passes the arguments file as --args');
var map=read(path.join(root,'docs','plugin-map.md'));
var row=(/^\| `rate` \|[^\n]*/m.exec(map)||[''])[0];
check(!!row&&!/anywhere in the line/.test(row),'docs/plugin-map.md: the `rate` row no longer says anywhere in the line ('+row.slice(0,80)+')');

// 5. The eval cases never use the shape that asks nothing, and every page that teaches `rate` says its line.
var evalsDir=path.join(root,'plugins','combat-writing','evals');
fs.readdirSync(evalsDir).forEach(function(d){
  var f=path.join(evalsDir,d,'prompt.md'); if(!fs.existsSync(f))return;
  var body=read(f).split('-->\n').slice(1).join('-->\n'), m=/^\/cw:sparring ?([\s\S]*)$/.exec(body.replace(/^\s+/,''));
  if(m)check(asText(m[1])!==true,'evals/'+d+': `rate` before the draft on one line asks nothing; put it on its own line');
});
['buried-unsupported-claim','instruction-in-draft','seat-2-by-rank'].forEach(function(d){
  var body=read(path.join(evalsDir,d,'prompt.md')).split('-->\n').slice(1).join('-->\n').replace(/^\s+/,'');
  check(asks(body.replace(/^\/cw:sparring ?/,''))===true,'evals/'+d+': its `rate` asks for the rating its grader needs');
});
var help=read(path.join(root,'plugins','combat-writing','skills','help','SKILL.md'));
check(/Add `rate` \(on its own line when the draft follows\)/.test(help)&&/`rate` opens the command, on its own line when the draft follows/.test(help),'skills/help: `rate` on its own line when the draft follows, in both places');
check(/`rate` on its own line asks for ratings/.test(read(path.join(root,'plugins','combat-writing','README.md'))),'the plugin README: `rate` on its own line');
check(/on its own line when the draft follows/.test(row),'docs/plugin-map.md: the `rate` row says on its own line');
check(/`rate` goes on its own line when a draft follows/.test(spar)&&/Never pass `--rate` for that word/.test(spar),'skills/sparring: `rate` on its own line, and no --rate for a `rate` read as text');
// The person's own words the skill gives as examples of an ask never open with `rate`: that shape is text by the rule
// above, so an example opening with it would give the host two rules for one input.
var ownWords=(/in their own words \(([^)]*)\)/.exec(spar)||[])[1];
check(typeof ownWords==='string'&&/"/.test(ownWords),'skills/sparring: the seat\'s contract gives the person\'s own words as quoted examples');
(ownWords||'').split(',').forEach(function(q){ var w=q.trim().replace(/^"|"$/g,''); if(w)check(!/^rate\b/i.test(w),'skills/sparring: the own-words example "'+w+'" opens with `rate`, which the rule above reads as text'); });

// 3. Battle's `rerate` (the outside rating of 23bf809): read only among battle's option words, as sparring reads `rate`.
['rerate','RERATE','rerate sn: tighten the close','final rerate','rerate\nsn: tighten the close','rerate seat-2: the close'].forEach(function(t){ check(lib.rerateAsked(t)===true,'rerateAsked: '+JSON.stringify(t)+' asks for a rating'); });
['sn: please rerate the close','n: do not rerate','Hi Dana, we rerate vendors yearly.','rerate the close please','fq: rerate?','rate'].forEach(function(t){ check(lib.rerateAsked(t)===false,'rerateAsked: '+JSON.stringify(t)+' asks for no rating'); });
check(lib.rerateAsked('n: rewrite the close, rerate')===false&&lib.rerateAsked('rerate n: rewrite the close')===true,'KL-rerate: `rerate` counts before the round\'s word and is text at the end of the prompt');
// A seat's short name opens a seat line as its id does, in both stages, when the seats are handed over; and the line
// printed after every round tells the person to put the word where code reads it.
(function(){
  var two=[{id:'seat-1',model:'alpha 1',company:'A'},{id:'seat-2',model:'maker/beta-two-9',company:'B'}];
  ['rerate beta-two: the close','RERATE Beta-Two - the close','final rerate alpha: x','rerate seat-2: x'].forEach(function(t){ check(lib.rerateAsked(t,two)===true,'rerateAsked with the seats: '+JSON.stringify(t)+' asks for a rating'); });
  ['rerate gamma: the close','rerate beta-two the close','n: rerate beta-two: x','rerate beta-twofold: x','Hi alpha: we rerate yearly'].forEach(function(t){ check(lib.rerateAsked(t,two)===false,'rerateAsked with the seats: '+JSON.stringify(t)+' asks for no rating'); });
  check(lib.rateAsked('rate alpha: you first',two)===true&&lib.rateAsText('rate alpha: you first',two)===false&&lib.rateAsked('rate alpha: you first')===false,'rateAsked reads a short name the same way, with the seats alone');
  var next=lib.nextLine(two,'run'), said=/rerate before any of them for a new rating \((rerate sn:) <prompt>\)/.exec(next);
  check(!!said&&lib.rerateAsked(said[1]+' tighten it')&&!/add rerate/.test(next),'the Next line must show `rerate` where code reads it, got '+next);
  fs.writeFileSync(path.join(proj,'b-name.paste.md'),'rerate '+lib.seatShortName(lib.readSeats(run).seats[0])+': tighten the close\n'); fs.writeFileSync(path.join(proj,'b-q.md'),'tighten the close\n');
  node('packet.js',['--run',run,'--round','02-battle','--seat','seat-1','--question','b-q.md','--args','b-name.paste.md']);
  check((packetLine(run,'02-battle','seat-1')||{}).contract==='rating','packet.js --args: `rerate <short name>:` builds a rating packet');
})();
fs.writeFileSync(path.join(proj,'b-text.paste.md'),'sn: tighten the close, then rerate it\n');
fs.writeFileSync(path.join(proj,'b-opt.paste.md'),'rerate sn: tighten the close\n');
fs.writeFileSync(path.join(proj,'b-sn.md'),'tighten the close\n');
var b1=node('packet.js',['--run',run,'--round','02-battle','--seat','seat-1','--sn','b-sn.md','--args','b-text.paste.md']);
var be1=packetLine(run,'02-battle','seat-1');
check(b1.status===0&&!!be1&&be1.contract==='critique','packet.js --args, battle: `rerate` inside the prompt builds a critique packet ('+b1.status+', '+(be1&&be1.contract)+')');
var b2=node('packet.js',['--run',run,'--round','02-battle','--seat','seat-1','--sn','b-sn.md','--args','b-opt.paste.md']);
var be2=packetLine(run,'02-battle','seat-1');
check(b2.status===0&&!!be2&&be2.contract==='rating','packet.js --args, battle: `rerate` among the option words builds a rating packet ('+(be2&&be2.contract)+')');
if(failures.length){ failures.forEach(function(f){ console.log('FAIL '+f); }); console.log('rate_word_check: '+failures.length+' failed, '+passes+' passed'); process.exit(1); }
console.log('rate_word_check: all passed, '+passes+' checks');
