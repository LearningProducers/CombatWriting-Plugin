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
//     written, the round logged), and neither prints it once the run holds a second draft.
//   - THE FINAL READS SAY WHAT THEY ARE: the short form after a final round says what a red flag is and
//     that the reads did not see the brief; with the S/N read alone it says nothing of red flags, with
//     no brief it says nothing of a brief, and after any other round it says neither.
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
