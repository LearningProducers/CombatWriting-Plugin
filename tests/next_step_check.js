// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// next_step_check.js: the plain words that lead a person through a run (a simulated first-time user's walk, 2026-12-22).
//
// Runs the REAL new-run.js, add-draft.js, packet.js, announce.js, champion.js, render-record.js and
// picker.js from plugins/combat-writing/scripts as child processes in a temporary project.
//
// What it pins:
//   - THE NEXT LINE: at most three choices in plain words, the one that fits the run's moment first, then /cw:help all, then
//     the run it is about; the same line in render-record.js --next, record.md, picker.js and the state. The moment
//     (lib.nextMoment): a changed draft after a round; the final reads once a changed draft was read; `shipped` once both
//     stand on it; a read once a draft is added that no round read; `result:` once the newest draft has shipped. On the
//     draft a run started with the change leads, the final reads done or not. A failed or missing final read, one read
//     alone, or a draft changed since, never makes `shipped` lead. The two reads may be run apart, each in a final round
//     of its own (`final s/n`, `final flags`): one seat's two sound reads of the newest draft, as it stands, are both
//     final reads standing; one read from each of two seats, a read of an older draft, and a draft edited between the
//     two are not.
//   - WHAT LEFT THE LINE IS IN THE HELP: every command the line no longer names stands in the guide `/cw:help all` prints.
//   - THE FINAL READS HAVE ONE PLAIN NAME EACH (lib.FINAL_NAMES), the same in the Next line.
//   - A RATING BELONGS TO THE DRAFT THAT WAS READ: where an older draft's rating is a seat's latest, the result, the
//     record, the board and the state mark the number "(an earlier draft)", and nothing else is said of it.
//   - THE S/N READ IS ASKED SHORT: its packet asks for under 200 words, and the cap sent stays 250.
//   - AN EARLY COMMAND WAITS: the battle and sparring skills carry the same sentence.
//   - No line here tells the person what to write or calls the draft ready.
//
// Run from the repo root:   node tests/next_step_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var scripts=path.join(__dirname,'..','plugins','combat-writing','scripts');
var lib=require(path.join(scripts,'lib.js'));
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-next-step-'));
function node(script,args){ if(script==='packet.js'&&args.indexOf('--session-model')<0)args=args.concat(['--session-model','Test Model 1.0']); // the session stays on its model
  return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:proj,encoding:'utf8'}); }
function write(name,text){ fs.writeFileSync(path.join(proj,name),text); return name; }
function logOf(run){ return lib.readLog(run); }
function next(run){ return node('render-record.js',['--run',run,'--next']).stdout.trim(); }
function short(run){ return node('render-record.js',['--run',run,'--short']).stdout; }
write('draft.md','Dear Dana, we make signs for clinics.\n\nCould we talk sometime?\n');
write('draft-b.md','Dear Dana, we make signs for clinics.\n\nCould I walk your new waiting room for 20 minutes in January?\n');
write('brief.md','I want one 20-minute visit.\n');
write('reader.md','Dana runs operations.\n');
write('fq.md','What one fact would help?\n');
write('to.md','email to Dana\n');

function newRun(name,extra){
  var r=node('new-run.js',['--draft','draft.md','--name',name,'--model','Test Model 1.0','--readers','1'].concat(extra||[]));
  check(r.status===0,'new-run '+name+': '+r.stderr);
  return r.stdout.trim().split('\n').pop();
}
function round(run,nn,kind,args,answer,file){
  var r=node('packet.js',['--run',run,'--round',nn+'-'+kind,'--seat','seat-1'].concat(args||[]));
  check(r.status===0,'packet '+nn+'-'+kind+': '+r.stderr);
  fs.writeFileSync(path.join(run,'rounds',nn+'-'+kind,file||'seat-1.answer.md'),answer);
}
var DRAFT='change your draft, then paste it: /cw:battle draft: <your new draft>.', ASK='ask every reader a question: /cw:battle fq: <question>.';
var FINAL='run the final reads, S/N (how much of the draft does work) and red flags (factual errors and contradictions): /cw:battle final.';
var SHIP='when it is out, record it: /cw:champion shipped <link, or email to whom>.', READ='have the readers read and rate your new draft: /cw:sparring rate.';
var RESULT='record what came back, silence included: /cw:champion result: <what came back>.';
function up(t){ return t.charAt(0).toUpperCase()+t.slice(1); }
function line(run,a,b,c){ return 'Next: '+up(a)+' Or '+b+' Or '+c+' Every other command: /cw:help all.'+lib.thisRunLine(path.basename(run)); }
function is(run,moment,a,b,c,what){ var got=next(run); check(got===line(run,a,b,c),what+': the line; got '+got); check(lib.nextMoment(run,lib.readSeats(run).seats)===moment,what+': the moment is '+moment+'; got '+lib.nextMoment(run,lib.readSeats(run).seats)); }
function finals(run,nn,sn,rf){ if(sn)round(run,nn,'final',['--final','sn'],sn,'seat-1.sn.answer.md'); if(rf)round(run,nn,'final',['--final','redflag'],rf,'seat-1.redflag.answer.md'); }
var SN='S/N RATIO: 60%\nSignal.\n', RF='NO RED FLAGS\n';

// 1. The Next line, moment by moment.
var run=newRun('letter',['--brief','brief.md']);
check(/^No rounds yet\./.test(next(run))&&next(run).indexOf('Change your draft')<0&&lib.revisionDue(run)===false,'no round yet: nothing says to change a draft nobody read; got '+next(run));
round(run,'01','sparring',[],'The ask is weak.\n');
is(run,'revise',DRAFT,ASK,FINAL,'after a first round');
var n1=next(run);
short(run);
check(fs.readFileSync(path.join(run,'record.md'),'utf8').indexOf(n1.replace('Next: ','**Next:** '))>=0,'record.md carries the same line');
check(node('picker.js',['--run',run,'--off']).stdout.split('\n')[0]===n1,'picker.js --off prints the same line');
node('picker.js',['--run',run,'--on']);
check(lib.runState(run).next_line===n1,'the state carries the same line');
round(run,'02','battle',['--fq','fq.md'],'One named clinic.\n');
is(run,'revise',DRAFT,ASK,FINAL,'after a second round on the same draft');
var add=node('add-draft.js',['--run',run,'--file','draft-b.md']);
check(add.status===0,'add-draft: '+add.stderr);
is(run,'read',READ,ASK,FINAL,'a new draft no round has read');
round(run,'03','battle',['--fq','fq.md'],'Clearer.\n');
is(run,'final',FINAL,DRAFT,ASK,'a changed draft was read');
finals(run,'04',SN,null);
is(run,'final',FINAL,DRAFT,ASK,'one final read alone');
finals(run,'04',null,'No first line here.\n');
is(run,'final',FINAL,DRAFT,ASK,'the other final read failed its first line');
finals(run,'04',null,RF);
is(run,'ship',SHIP,DRAFT,ASK,'both final reads stand on the changed draft');
// A red flag found on that draft: the adjustments of step 14 come before the piece goes out, so the changed draft leads;
// the seat's latest red-flag read counts, and a flag on an older draft does not.
finals(run,'05',SN,'RED FLAGS FOUND: 1\n- Two dates for one visit.\n');
is(run,'last',DRAFT,SHIP,ASK,'a red flag found on the changed draft');
finals(run,'06',SN,RF);
is(run,'ship',SHIP,DRAFT,ASK,'the same draft read again with no red flag');
short(run);
check(fs.readFileSync(path.join(run,'record.md'),'utf8').indexOf(next(run).replace('Next: ','**Next:** '))>=0,'record.md follows the moment, here shipped first');
fs.appendFileSync(path.join(run,'draft-2.md'),'One more line.\n');
check(lib.nextMoment(run,lib.readSeats(run).seats)==='final','the draft was changed after its final reads: they no longer stand');
fs.writeFileSync(path.join(run,'draft-2.md'),fs.readFileSync(path.join(proj,'draft-b.md')));
round(run,'07','battle',['--fq','fq.md'],'Clearer still.\n');
is(run,'ship',SHIP,DRAFT,ASK,'a question after the final reads leaves them standing');
var sh=node('champion.js',['--run',run,'--kind','shipped','--file','to.md']);
check(sh.status===0,'shipped: '+sh.stderr);
is(run,'result',RESULT,DRAFT,ASK,'once the newest draft has shipped');
// The draft the run started with: the change leads, the final reads done or not; shipped as it stands, the result does.
var one=newRun('first-only',['--no-brief']);
round(one,'01','sparring',[],'The ask is weak.\n');
finals(one,'02',SN,RF);
is(one,'last',DRAFT,SHIP,ASK,'both final reads on the first draft');
node('champion.js',['--run',one,'--kind','shipped','--file','to.md']);
is(one,'result',RESULT,DRAFT,ASK,'the first draft shipped as it stands');
// Two seats: one seat with both reads sound is enough; none with both is not.
var pair=newRun('pair',['--no-brief','--readers','2']);
round(pair,'01','sparring',[],'The ask is weak.\n');
node('add-draft.js',['--run',pair,'--file','draft-b.md']);
finals(pair,'02',SN,null);
node('packet.js',['--run',pair,'--round','02-final','--seat','seat-2','--final','redflag']); fs.writeFileSync(path.join(pair,'rounds','02-final','seat-2.redflag.answer.md'),RF);
check(lib.nextMoment(pair,lib.readSeats(pair).seats)==='final','one read from each seat: neither seat has both');
finals(pair,'02',null,RF);
check(lib.nextMoment(pair,lib.readSeats(pair).seats)==='ship','one seat has both, the other one alone: they stand');
fs.writeFileSync(path.join(pair,'rounds','02-final','seat-2.redflag.answer.md'),'RED FLAGS FOUND: 2\n- One.\n- Two.\n');
check(lib.nextMoment(pair,lib.readSeats(pair).seats)==='last','a red flag from the seat with one read alone is a red flag found');
// A red-flag read that failed its first line counts for nothing: it names no flag, and alone it lets nothing stand.
var rf2=path.join(pair,'rounds','02-final','seat-2.redflag.answer.md'), rf1=path.join(pair,'rounds','02-final','seat-1.redflag.answer.md'), BAD='I found red flags: 2.\n- One.\n- Two.\n';
fs.writeFileSync(rf2,BAD);
check(lib.nextMoment(pair,lib.readSeats(pair).seats)==='ship','a failed red-flag read is no red flag found: the other seat\'s two sound reads stand');
fs.writeFileSync(rf1,BAD);
check(lib.nextMoment(pair,lib.readSeats(pair).seats)==='final','both red-flag reads failed: neither ship nor last');
fs.writeFileSync(rf1,RF);
node('packet.js',['--run',pair,'--round','02-final','--seat','seat-2','--final','sn']); fs.writeFileSync(path.join(pair,'rounds','02-final','seat-2.sn.answer.md'),SN); fs.writeFileSync(rf2,RF);
check(lib.nextMoment(pair,lib.readSeats(pair).seats)==='ship','both seats hold both reads and found no red flag');
fs.copyFileSync(path.join(proj,'draft-b.md'),path.join(proj,'draft-c.md')); fs.appendFileSync(path.join(proj,'draft-c.md'),'The date is one.\n'); node('add-draft.js',['--run',pair,'--file','draft-c.md']);
finals(pair,'03',SN,RF);
check(lib.nextMoment(pair,lib.readSeats(pair).seats)==='ship','a flag on an older draft does not hold the newest one');
// The two final reads run apart, each in a final round of its own, as `final s/n` and `final flags` let a person run them:
// one seat's two sound reads of the newest draft, as it stands, are both final reads standing.
var split=newRun('split',['--no-brief','--readers','2']);
function moment(r){ return lib.nextMoment(r,lib.readSeats(r).seats); }
round(split,'01','sparring',[],'The ask is weak.\n');
check(node('add-draft.js',['--run',split,'--file','draft-b.md']).status===0,'add-draft to split: draft-b.md');
round(split,'02','battle',['--fq','fq.md'],'Clearer.\n');
finals(split,'03',SN,null);
is(split,'final',FINAL,DRAFT,ASK,'the S/N read alone, in a final round of its own');
node('packet.js',['--run',split,'--round','04-final','--seat','seat-2','--final','redflag']); fs.writeFileSync(path.join(split,'rounds','04-final','seat-2.redflag.answer.md'),RF);
check(moment(split)==='final','one read from each of two seats, in two final rounds: neither seat has both; got '+moment(split));
finals(split,'05',null,'No first line here.\n');
check(moment(split)==='final','the seat\'s red-flag read in a later round failed its first line: it stands for nothing; got '+moment(split));
finals(split,'06',null,RF);
is(split,'ship',SHIP,DRAFT,ASK,'one seat\'s two reads, run in two final rounds, stand together');
check(lib.runState(split).next_line===next(split)&&node('picker.js',['--run',split,'--off']).stdout.split('\n')[0]===next(split),'the state and picker.js --off carry the same line after the two rounds');
node('picker.js',['--run',split,'--on']);
finals(split,'07',null,'RED FLAGS FOUND: 1\n- Two dates for one visit.\n');
is(split,'last',DRAFT,SHIP,ASK,'a red flag found by a later read alone leads with the change');
finals(split,'08',null,RF);
is(split,'ship',SHIP,DRAFT,ASK,'the red-flag read run again with none found');
// The draft edited where it lies between the two reads: the S/N read was of other words.
var apart=newRun('apart',['--no-brief']);
round(apart,'01','sparring',[],'The ask is weak.\n');
check(node('add-draft.js',['--run',apart,'--file','draft-b.md']).status===0,'add-draft to apart: draft-b.md');
round(apart,'02','battle',['--fq','fq.md'],'Clearer.\n');
finals(apart,'03',SN,null);
fs.appendFileSync(path.join(apart,'draft-2.md'),'One more line.\n');
finals(apart,'04',null,RF);
check(moment(apart)==='final','the draft was edited between the two reads: they do not stand together; got '+moment(apart));
finals(apart,'05',SN,null);
is(apart,'ship',SHIP,DRAFT,ASK,'the S/N read run again on the draft as it stands');
// A new draft between the two reads: the S/N read read an older draft.
check(node('add-draft.js',['--run',apart,'--file','draft.md']).status===0,'add-draft to apart: draft.md');
round(apart,'06','battle',['--fq','fq.md'],'As before.\n');
finals(apart,'07',null,RF);
check(moment(apart)==='final','the S/N read read an older draft: one read of the newest is one read alone; got '+moment(apart));
finals(apart,'08',SN,null);
is(apart,'ship',SHIP,DRAFT,ASK,'both reads of the newest draft, the red flags first and the S/N after');
// On the draft the run started with, two reads run apart are the final reads done: the change still leads.
var firstApart=newRun('first-apart',['--no-brief']);
round(firstApart,'01','sparring',[],'The ask is weak.\n');
finals(firstApart,'02',SN,null);
is(firstApart,'revise',DRAFT,ASK,FINAL,'the first draft, one final read alone');
finals(firstApart,'03',null,RF);
is(firstApart,'last',DRAFT,SHIP,ASK,'the first draft, both final reads in two rounds');

// 2. What left the line is in the guide, and no line is long or written in the rounds' code.
var help=fs.readFileSync(path.join(scripts,'..','skills','help','SKILL.md'),'utf8'), guide=help.slice(help.indexOf('<!-- THE GUIDE BEGIN -->'),help.indexOf('<!-- THE GUIDE END -->'));
['`n:`','`sn:`','`sfq:`','`fq:`','`seat-N:`','`rate` / `rerate`','`draft:`','`cold` / `debate`','`final`'].forEach(function(w){ check(guide.indexOf('| '+w)>=0,'the guide /cw:help all prints carries '+w+', which the Next line no longer explains'); });
['read','revise','last','final','ship','result'].forEach(function(m){
  var l=lib.nextLine(m,'2026-01-01-0000-x');
  check((l.match(/\/cw:(?!help)/g)||[]).length===3&&/ Every other command: \/cw:help all\. This run: /.test(l),m+': three commands and the help; got '+l);
  check(!/ s?n: | sfq: |seat-|rerate|synthesis|nothing shared/.test(l),m+': none of the words the walker could not read; got '+l);
  check(!/\bready\b|send it|good to go/i.test(l),m+': never calls the draft ready');
});

// 3b. A rating belongs to the draft that was read.
var MARK=' (an earlier draft)', rb=function(run){ node('render-board.js',['--run',run]); return fs.readFileSync(path.join(run,'board.html'),'utf8'); };
var rated=newRun('rated',['--brief','brief.md']);
round(rated,'01','sparring',['--rate'],'RATING: 4/10\nThe ask is weak.\n');
check(/4\/10 \|/.test(short(rated))&&short(rated).indexOf(MARK)<0&&rb(rated).indexOf(MARK)<0&&lib.runState(rated).latest['seat-1'].earlier===false,'the rating is of the newest draft: no mark anywhere; got '+short(rated));
node('add-draft.js',['--run',rated,'--file','draft-b.md']);
round(rated,'02','battle',[],'Clearer.\n');
var rs=short(rated), rh=rb(rated), rl=lib.runState(rated).latest['seat-1'];
check(rs.indexOf(' 4/10'+MARK+' |')>0&&rs.split(MARK).length===2,'the result: the older draft\'s rating is marked in the Latest column, once; got '+rs);
check(fs.readFileSync(path.join(rated,'record.md'),'utf8').indexOf(' 4/10'+MARK+' |')>0,'the record carries the mark');
check(rh.indexOf('<td class="num">4/10'+MARK+'</td>')>0&&rh.indexOf('seat-1 4/10'+MARK+'</span>')>0&&rh.split(MARK).length===3,'the board carries it twice, in the Latest column and in the foot');
check(rl.rating===4&&rl.round==='01-sparring'&&rl.draft==='draft.md'&&rl.earlier===true,'the state names the rated draft and marks it; got '+JSON.stringify(rl));
check(!/no seat has rated|rate again|rerate/i.test(rs),'the mark is on the number alone: no sentence on ratings; got '+rs);
round(rated,'03','battle',['--rerate'],'RATING: 6/10\n\nAnswer\nThe visit is asked for.\n\nTo the crew\nNobody else sat.\n');
check(short(rated).indexOf(MARK)<0&&rb(rated).indexOf(MARK)<0&&lib.runState(rated).latest['seat-1'].draft==='draft-2.md','the newest draft is rated: the mark is gone; got '+short(rated));

// A seat the newer draft was not put to still shows its card with the old number: the card marks it.
var duo=newRun('duo',['--brief','brief.md','--readers','2']);
['seat-1','seat-2'].forEach(function(s){ node('packet.js',['--run',duo,'--round','01-sparring','--seat',s,'--rate']); fs.writeFileSync(path.join(duo,'rounds','01-sparring',s+'.answer.md'),'RATING: 4/10\nThe ask is weak.\n'); });
node('add-draft.js',['--run',duo,'--file','draft-b.md']);
node('packet.js',['--run',duo,'--round','02-battle','--seat','seat-1','--question','fq.md','--rerate']); fs.writeFileSync(path.join(duo,'rounds','02-battle','seat-1.answer.md'),'RATING: 6/10\nThe visit is asked for.\n');
var dh=rb(duo), card=function(id){ return (new RegExp('<figure class="frame [^>]*data-seat="'+id+'">[^]*?</figure>').exec(dh)||[''])[0]; };
check(card('seat-2').indexOf('<span class="badge">Rating 4/10'+MARK+'</span>')>0,'the card of a seat that rated the older draft marks it; got '+card('seat-2').slice(0,400));
check(card('seat-1').indexOf('Rating 6/10')>0&&card('seat-1').indexOf(MARK)<0,'the card of a seat that rated the newest draft carries no mark; got '+card('seat-1').slice(0,400));
var dl=lib.runState(duo).latest; check(dl['seat-1'].earlier===false&&dl['seat-2'].earlier===true,'the state marks the seat, not the run');

// 4. The S/N read asked short.
var p=fs.readFileSync(path.join(run,'rounds','04-final','seat-1.sn.packet.md'),'utf8'), rp=fs.readFileSync(path.join(run,'rounds','04-final','seat-1.redflag.packet.md'),'utf8');
var pl=logOf(run).filter(function(e){return e.event==='packet.built'&&/sn\.packet/.test(e.file);})[0];
check(/Under 250 words\. Aim for under 200/.test(p)&&pl.word_cap===250&&lib.capSent(run,'04-final','seat-1.sn.answer.md',[])===250,'the S/N packet asks for under 200 and its cap stays 250, read from the log or from the packet');
check(/Under 250 words\./.test(rp)&&!/under 200/.test(rp),'the red-flag packet is as it was');

// 5. An early command is saved and waits: the same sentence in both skills.
var EARLY="While a round's readers are out, save the text of the next command, say so, and start it after that round's result.";
['battle','sparring'].forEach(function(n){ var t=fs.readFileSync(path.join(scripts,'..','skills',n,'SKILL.md'),'utf8'); check(t.split(EARLY).length===2,'the '+n+' skill says once that an early command waits for the round'); });

fs.rmSync(proj,{recursive:true,force:true});
if(failures.length){ failures.forEach(function(f){console.log('FAIL: '+f);}); console.log('next_step_check: '+failures.length+' failure(s), '+passes+' passed'); process.exit(1); }
console.log('next_step_check: '+passes+' checks passed');
