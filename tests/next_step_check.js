// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// next_step_check.js: the plain words that lead a person through a run (a first customer's read, 2026-12-22).
//
// Runs the REAL new-run.js, add-draft.js, packet.js, announce.js, champion.js, render-record.js and
// picker.js from plugins/combat-writing/scripts as child processes in a temporary project.
//
// What it pins:
//   - THE REVISION COMES FIRST (steps 7, 8 and 13 of the method): after a round, while the newest draft
//     is the one that round read, the text Next line opens with "Change your draft, then paste it:
//     /cw:battle draft: <your new draft>", in render-record.js --next, record.md, picker.js and the
//     state; every other choice stays after it, and the draft is named once. Once a new draft is added
//     and not yet read, or the draft is shipped as it stands, the line opens with the round's choices.
//   - THE FIRST DRAFT IS SAID: `shipped`, and the forming line of a final round, print one plain line
//     when the run holds only the draft it started with. Both still do their work (exit 0, canon
//     written, the round logged), and neither prints it once the run holds a second draft. A final
//     round says it twice: under the forming line, and in the result the plugin shows itself.
//   - THE FINAL READS SAY WHAT THEY ARE: the short form after a final round says what a red flag is and
//     that the reads did not see the brief; with the S/N read alone it says nothing of red flags, with
//     no brief it says nothing of a brief, and after any other round it says neither.
//   - A RATING BELONGS TO THE DRAFT THAT WAS READ: where an older draft's rating is a seat's latest, the result, the
//     record, the board and the state mark the number "(an earlier draft)", and nothing else is said of it.
//   - ONCE IT IS OUT: with both final reads standing on the newest draft, the result says how to record it as shipped.
//   - THE WAIT IS NAMED: what announce.js prints ends its forming line with "Nothing to type now. If Claude Code asks for
//     permission, answer it. The result comes by itself."; the log keeps the forming line alone.
//   - A LOST ROUND IS NAMED: when the round before was sent and holds no answer, the next forming line
//     is followed by one line naming it, which says both causes, because no script can tell them apart.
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
function node(script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:proj,encoding:'utf8'}); }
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
var LEAD='Next: Change your draft, then paste it: /cw:battle draft: <your new draft>.';
var ROUND='/cw:battle fq: <question>';
var STARTED='This is the draft you started with.';
var WAIT='Nothing to type now. If Claude Code asks for permission, answer it. The result comes by itself.';

// 1. The revision first.
var run=newRun('letter',['--brief','brief.md']);
check(next(run).indexOf('Change your draft')<0,'no round yet: nothing says to change a draft nobody read; got '+next(run));
check(lib.revisionDue(run)===false,'no round yet: no revision is due');
round(run,'01','sparring',[],'The ask is weak.\n');
var n1=next(run);
check(n1.indexOf(LEAD)===0,'after a round on an unchanged draft the Next line opens with the revision; got '+n1.slice(0,160));
check(n1.indexOf(ROUND)>LEAD.length-1&&/ n: </.test(n1)&&/ sn: </.test(n1)&&/ sfq: </.test(n1)&&/ final for /.test(n1)&&/\/cw:sparring debate/.test(n1),'every other choice stays after the revision; got '+n1);
check(n1.split('draft: <').length===2,'the revised draft is named once on the line; got '+n1);
short(run);
check(fs.readFileSync(path.join(run,'record.md'),'utf8').indexOf('**'+LEAD.replace('Next: ','Next:** '))>=0,'record.md carries the same line');
check(node('picker.js',['--run',run,'--off']).stdout.split('\n')[0]===n1,'picker.js --off prints the same line');
node('picker.js',['--run',run,'--on']);
check(lib.runState(run).next_line===n1,'the state carries the same line');
// A later round on the same draft: still first.
round(run,'02','battle',['--fq','fq.md'],'One named clinic.\n');
check(next(run).indexOf(LEAD)===0,'a second round on the same draft: the revision is still first');
// A new draft nobody has read: the round's choices first.
var add=node('add-draft.js',['--run',run,'--file','draft-b.md']);
check(add.status===0,'add-draft: '+add.stderr);
var n2=next(run);
check(n2.indexOf('Next: '+ROUND)===0&&n2.indexOf('Change your draft')<0&&/draft: <path> for a revised draft/.test(n2),'a new draft not yet read: the line opens with the round\'s choices; got '+n2.slice(0,160));
round(run,'03','battle',['--fq','fq.md'],'Clearer.\n');
check(next(run).indexOf(LEAD)===0,'once a round read the new draft, the revision is first again');

// 2. The first draft is said, and stops nothing.
var one=newRun('first-only',['--brief','brief.md']);
round(one,'01','sparring',[],'The ask is weak.\n');
var a=node('announce.js',['--run',one,'--round','02-final','--kind','final','--to','seat-1']);
var al=a.stdout.trim().split('\n');
check(a.status===0&&al.length===2&&al[0].indexOf('Round 02 forming: the final reads to 1 seat')===0&&al[1].indexOf(STARTED)===0&&al[1].indexOf('/cw:battle final draft: <your new draft>')>0,'a final round on the first draft says so on a line of its own; got '+JSON.stringify(a.stdout+a.stderr));
check(logOf(one).filter(function(e){return e.event==='round.announced';}).length===1,'the final round is announced all the same');
var plain=node('announce.js',['--run',one,'--round','03-battle','--kind','plain','--to','seat-1']);
check(plain.status===0&&plain.stdout.indexOf(STARTED)<0,'a round that is not final says nothing of the first draft; got '+plain.stdout);
var s1=node('champion.js',['--run',one,'--kind','shipped','--file','to.md']);
var sl=s1.stdout.trim().split('\n');
check(s1.status===0&&sl.length===2&&/^Shipped /.test(sl[0])&&sl[1].indexOf(STARTED)===0&&sl[1].indexOf('/cw:battle draft: ')>0&&sl[1].indexOf('/cw:champion shipped')>0,'shipped on the first draft says so on a line of its own; got '+JSON.stringify(s1.stdout+s1.stderr));
check(fs.existsSync(path.join(one,'canon.md')),'the line is a print, never a stop: canon.md is written');
check(next(one).indexOf('Change your draft')<0,'the draft shipped as it stands: nothing says to change it; got '+next(one).slice(0,120));
var s2=node('champion.js',['--run',run,'--kind','shipped','--file','to.md']);
check(s2.status===0&&s2.stdout.trim().split('\n').length===1&&s2.stdout.indexOf(STARTED)<0,'shipped with a second draft in the run: the Shipped line alone; got '+s2.stdout);
var a2=node('announce.js',['--run',run,'--round','04-final','--kind','final','--to','seat-1']);
check(a2.status===0&&a2.stdout.indexOf(STARTED)<0,'final with a second draft in the run: no such line; got '+a2.stdout);

// 3. What the final reads are.
var RF='Red flags are factual errors and contradictions only.', NB='The final reads did not see your brief.';
check(short(run).indexOf(RF)<0&&short(run).indexOf(NB)<0,'after a battle round neither sentence prints');
round(run,'04','final',['--final','sn'],'S/N RATIO: 60%\nSignal.\n','seat-1.sn.answer.md');
var snOnly=short(run);
check(snOnly.indexOf(RF)<0&&snOnly.indexOf(NB)>=0,'the S/N read alone: the brief sentence, nothing of red flags; got '+snOnly);
round(run,'04','final',['--final','redflag'],'NO RED FLAGS\n','seat-1.redflag.answer.md');
var both=short(run);
check(both.indexOf(RF+' '+NB)>=0,'both final reads: both sentences; got '+both);
check(!/not a go|ready|send it/i.test(both),'the result never says whether to send');
var bare=newRun('no-brief',['--no-brief']);
round(bare,'01','final',['--final','redflag'],'NO RED FLAGS\n','seat-1.redflag.answer.md');
var bs=short(bare);
check(bs.indexOf(RF)>=0&&bs.indexOf(NB)<0,'no brief: nothing is said of a brief; got '+bs);
// The result carries the first-draft line too: the plugin shows the result itself, while the forming line is the host's to pass on.
check(bs.indexOf(RF+' '+STARTED)>=0&&bs.indexOf('/cw:battle final draft: <your new draft>')>0,'final reads of the first draft: the result says so; got '+bs);
check(both.indexOf(STARTED)<0,'final reads of a second draft: the result says nothing of the first; got '+both);
check(short(one).indexOf(STARTED)<0,'no final round read: the result says nothing of the first draft; got '+short(one));

var snFirst=newRun('sn-first',['--no-brief']);
round(snFirst,'01','final',['--final','sn'],'S/N RATIO: 60%\nSignal.\n','seat-1.sn.answer.md');
check(short(snFirst).indexOf('**Final reads:** '+STARTED)>=0,'the S/N read alone with no brief, on the first draft: the result still says which draft; got '+short(snFirst));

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

// 3c. When both final reads stand on the newest draft, how to record it once it is out.
var OUT='When it is out: /cw:champion shipped <link, or email to whom>';
check(short(rated).indexOf(OUT)<0,'after a battle round nothing names shipped');
round(rated,'04','final',['--final','sn'],'S/N RATIO: 60%\nSignal.\n','seat-1.sn.answer.md');
check(short(rated).indexOf(OUT)<0,'one final read alone: the line does not print');
round(rated,'04','final',['--final','redflag'],'NO RED FLAGS\n','seat-1.redflag.answer.md');
var fs4=short(rated);
check(fs4.split(OUT).length===2&&/\n\nWhen it is out: [^\n]*\n\nSeat key: [^\n]*\n*$/.test(fs4),'both final reads on the newest draft: one line of its own, last above the seat key; got '+fs4);
check(next(rated).indexOf(OUT)<0,'the Next line is not the place');
fs.appendFileSync(path.join(rated,'draft-2.md'),'One more line.\n');
check(short(rated).indexOf(OUT)<0,'the draft was changed after its final reads: the line does not print');
fs.writeFileSync(path.join(rated,'draft-2.md'),fs.readFileSync(path.join(proj,'draft-b.md')));
check(short(rated).indexOf(OUT)>0,'the draft as it was read: the line is back');
round(rated,'05','battle',['--fq','fq.md'],'Clearer still.\n');
check(short(rated).indexOf(OUT)<0,'a battle round after the final reads: the line belongs to the final result alone');
fs.rmSync(path.join(rated,'rounds','05-battle'),{recursive:true});
check(short(rated).indexOf(OUT)>0,'the final round is the latest again: the line is back');
var sh=node('champion.js',['--run',rated,'--kind','shipped','--file','to.md']);
check(sh.status===0&&short(rated).indexOf(OUT)<0,'once it is shipped the line does not print');

// 4. The wait is named, on the screen and not in the log.
var w=node('announce.js',['--run',run,'--round','05-battle','--kind','FQ','--to','seat-1']);
var wl=logOf(run).filter(function(e){return e.event==='round.announced'&&e.round==='05-battle';})[0];
check(w.status===0&&wl&&w.stdout===wl.line+'. '+WAIT+'\n'&&wl.line.indexOf('Nothing to type')<0,'the forming line ends with the wait on the screen, and the log keeps the line alone; got '+JSON.stringify([w.stdout,wl&&wl.line]));

// 4b. A round sent and never answered is named when the next one forms.
var lost=newRun('lost',['--brief','brief.md']);
check(node('packet.js',['--run',lost,'--round','01-sparring','--seat','seat-1']).status===0,'the packet of the lost round');
var again=node('announce.js',['--run',lost,'--round','01-sparring','--kind','plain','--to','seat-1']).stdout;
check(again.indexOf('has no answer')<0,'the round itself, formed again: nothing is said of it; got '+again);
var lo=node('announce.js',['--run',lost,'--round','02-battle','--kind','N','--to','seat-1']), ll=lo.stdout.trim().split('\n');
check(lo.status===0&&ll.length===2&&ll[1]==='Round 01-sparring has no answer. If its readers are still reading, wait for them. If the session was closed, they stopped: ask for that round again.','a round sent and not answered is named under the next forming line; got '+JSON.stringify(lo.stdout));
fs.writeFileSync(path.join(lost,'rounds','01-sparring','seat-1.answer.md'),'The ask is weak.\n');
var fo=node('announce.js',['--run',lost,'--round','02-battle','--kind','N','--to','seat-1']).stdout;
check(fo.indexOf('has no answer')<0,'one answer there: nothing is said; got '+fo);

// 4c. The result says it too: it is what the plugin puts on the screen itself, where the host may not repeat the forming line.
var gone=newRun('gone',['--brief','brief.md']), NA='**Not answered:** Round 01-sparring has no answer. If its readers are still reading, wait for them.';
node('packet.js',['--run',gone,'--round','01-sparring','--seat','seat-1']);
check(short(gone).indexOf('Not answered:')<0,'the lost round alone: the line speaks of the round before the latest, and there is none; got '+short(gone));
round(gone,'02','battle',[],'The ask is weak.\n','seat-1.answer.md');
check(short(gone).split(NA).length===2,'the result after a lost round names it once; got '+short(gone));
round(gone,'03','battle',[],'The ask is weak still.\n','seat-1.answer.md');
check(short(gone).indexOf('Not answered:')<0,'the round before the latest was answered: nothing is said; got '+short(gone));

var hand=newRun('by-hand',['--brief','brief.md']);
fs.mkdirSync(path.join(hand,'rounds','01-sparring'),{recursive:true});
var ho=node('announce.js',['--run',hand,'--round','02-battle','--kind','N','--to','seat-1']).stdout;
check(ho.indexOf('has no answer')<0,'a round folder no packet was built for was never sent: nothing is said; got '+ho);

// 5. The S/N read asked short.
var p=fs.readFileSync(path.join(run,'rounds','04-final','seat-1.sn.packet.md'),'utf8'), rp=fs.readFileSync(path.join(run,'rounds','04-final','seat-1.redflag.packet.md'),'utf8');
var pl=logOf(run).filter(function(e){return e.event==='packet.built'&&/sn\.packet/.test(e.file);})[0];
check(/Under 250 words\. Aim for under 200/.test(p)&&pl.word_cap===250&&lib.capSent(run,'04-final','seat-1.sn.answer.md',[])===250,'the S/N packet asks for under 200 and its cap stays 250, read from the log or from the packet');
check(/Under 250 words\./.test(rp)&&!/under 200/.test(rp),'the red-flag packet is as it was');

// 6. An early command is saved and waits: the same sentence in both skills.
var EARLY="While a round's readers are out, save the text of the next command, say so, and start it after that round's result.";
['battle','sparring'].forEach(function(n){ var t=fs.readFileSync(path.join(scripts,'..','skills',n,'SKILL.md'),'utf8'); check(t.split(EARLY).length===2,'the '+n+' skill says once that an early command waits for the round'); });

fs.rmSync(proj,{recursive:true,force:true});
if(failures.length){ failures.forEach(function(f){console.log('FAIL: '+f);}); console.log('next_step_check: '+failures.length+' failure(s), '+passes+' passed'); process.exit(1); }
console.log('next_step_check: '+passes+' checks passed');
