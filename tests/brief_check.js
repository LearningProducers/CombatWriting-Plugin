// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// brief_check.js: the brief travels (issue 65, 2026-10-26), the brief typed is the project's and
// grows by update (issue 72, the same day), and battle starts a run for the next piece. Decided:
// a brief is given once and serves the next piece with no second upload; a brief typed after
// brief: replaces the one before it; and brief update: with a line adds that line to the brief.
//
// What it pins, with the REAL scripts in a temporary project, the paste that showed the need, of
// 2026-10-26 as the fixture:
//   - new-run.js logs the brief's source as it reads it from the path (lib.briefSourceOf): a file
//     elsewhere is `given`; another run's brief.md under combat-writing/runs/ is `last` with the run
//     id; a file in combat-writing/inbox/ is `pasted`; the project's combat-writing/brief.md is
//     `project`. The Started-at line and the short form's Brief line name each.
//   - Every brief given with --brief is the project's: combat-writing/brief.md written byte for byte,
//     brief.kept logged with the sha256 and the sha it replaced, the kept line printed once and never
//     again; a brief equal to the project's logs nothing; the project's own path writes nothing; a
//     later run with no --brief carries the project's brief (source project) and its packet carries
//     the text; --no-brief means none for that run and leaves the project's alone; --keep refuses by
//     name; with neither --draft nor --brief and a project brief there, a brief-only run from it.
//   - brief.js --update appends one dated paragraph to the project's brief and to the run's when
//     --run is given, after a blank line, logs brief.updated, prints one line; a run with rounds then
//     builds its next packet with the update inside the Context brief; with no project brief the
//     update becomes the brief; a second update stays below the first; the refusals.
//   - The short form prints the Brief line on a run WITH rounds, between the scoreboard and the Board
//     line, naming the source and the newest dated update, and on a run with none.
//   - A brief that is replaced, the project's or one saved by name, is kept whole in the new run's folder first, and the
//     log and the first short form name the file; where it cannot be kept, the brief is left as it was and the line says so.
//   - In a git repository, after a brief is given, combat-writing/brief.md is written and git status
//     shows combat-writing/.gitignore and nothing else (the ignore file keeps the project brief out).
//   - The next piece: with a run that already holds a draft and a round, a new run made by
//     new-run.js --stage battle is its own folder, the old run gains no draft-2.md, and the new
//     run's first SN packet carries the first-round line and the brief.
//   - The skill text: battle says a pasted draft with no draft: starts a new run and the picker
//     offers New run on draft-shaped text; battle, sparring, strategy, the rules skill, the help,
//     the plugin README and CLAUDE.md say the brief typed is the project's and name `brief update:`;
//     none of them offers `keep`, `brief: same` or `brief: last` any more.
//
// Run from the repo root:   node tests/brief_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var root=path.join(__dirname,'..');
var plugin=path.join(root,'plugins','combat-writing');
var scripts=path.join(plugin,'scripts');
var lib=require(path.join(scripts,'lib.js'));
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function read(p){ return fs.readFileSync(p,'utf8'); }
function skill(name){ return read(path.join(plugin,'skills',name,'SKILL.md')); }

var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-brief-'));
function node(script,args,cwd){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:cwd||proj,encoding:'utf8'}); }
function logOf(run){ return read(path.join(run,'log.jsonl')).trim().split('\n').map(function(l){return JSON.parse(l);}); }
function created(run){ return logOf(run).filter(function(e){return e.event==='run.created';})[0]; }
function short(run,cwd){ return node('render-record.js',['--run',run,'--short'],cwd); }
function sha(s){ return require('crypto').createHash('sha256').update(s).digest('hex'); }

// The founder's paste of 2026-10-26, the prospect round, as the fixture (the names invented).
var draftText='Hi,\n\nYour June post on the million-dollar warehouse says that on paper the inventory still looked like it might be worth something. Combat Writing sends a draft past more than one AI model in turn and lists the misses, the reviewer\'s objections first. Run the next post through it before it goes up:\n\nhttps://combatwriting.learningproducers.com\n';
var briefText='I am Israel Hernandez, founder of Learning Producers Inc., sending cold emails to prospects about Combat Writing.\n\nRules. A greeting, then at most five sentences, then one ask. The ask may end in a colon with the link alone on the next line; that link is inside the ask.\n\nCurrent prospect is Examplecorp, with this article as the main reference: https://blog.example.com/the-post/\n';
var updateText='new prospect is Examplehub, main reference https://example.com/products/draft-studio/\n';
var oldBrief='I am the CEO. Purpose: a yes on the LOI this week. Stakes: the deal.\n';
var shortText='Dana,\n\nYour June post says the inventory still looked like it might be worth something.\n';
fs.writeFileSync(path.join(proj,'old-brief.md'),oldBrief);
fs.writeFileSync(path.join(proj,'draft.md'),draftText);
fs.writeFileSync(path.join(proj,'short.md'),shortText);
fs.mkdirSync(path.join(proj,'combat-writing','inbox'),{recursive:true});
fs.writeFileSync(path.join(proj,'combat-writing','inbox','hi-your-june-post.brief.md'),briefText);
fs.writeFileSync(path.join(proj,'combat-writing','inbox','examplehub.brief-update.md'),updateText);
fs.writeFileSync(path.join(proj,'sn.md'),'is this email ready to send?\n');

// 1. A brief given as a path elsewhere: source given, today's wording kept; it is the project's from now on.
check(!fs.existsSync(lib.projectBriefPath(proj)),'no project brief before the first run');
var rA=node('new-run.js',['--draft','short.md','--brief','old-brief.md','--stage','battle','--name','first','--model','Test Model']);
check(rA.status===0,'run A: exit '+rA.status+' '+rA.stderr);
var runA=rA.stdout.trim();
var cA=created(runA);
check(cA.brief&&cA.brief.file==='brief.md'&&cA.brief.source==='given'&&cA.brief.from===null,'run A: run.created should log the brief with source given, got '+JSON.stringify(cA.brief));
check(fs.existsSync(lib.projectBriefPath(proj))&&read(lib.projectBriefPath(proj))===oldBrief,'run A: a brief given by path must become the project\'s, byte for byte');
var keptA=logOf(runA).filter(function(e){return e.event==='brief.kept';});
check(keptA.length===1&&keptA[0].file==='combat-writing/brief.md'&&keptA[0].sha256===sha(oldBrief)&&keptA[0].replaced===null,'run A: one brief.kept line with the file, the sha256 and replaced null, got '+JSON.stringify(keptA));
var sA1=short(runA).stdout, sA2=short(runA).stdout;
check(/^Started at: battle: the run was made from a pasted draft, with no strategy stage \(a brief came with it\)\. No round yet\.$/m.test(sA1),'run A: the Started-at wording for a given brief must stand, got '+sA1);
check(/^Brief: brief\.md, stored\.$/m.test(sA1),'run A: the short form must print the Brief line for a given brief, got '+sA1);
check(sA1.indexOf(lib.PROJECT_BRIEF_KEPT_LINE)>=0&&sA2.indexOf(lib.PROJECT_BRIEF_KEPT_LINE)<0,'run A: the kept line must print once and never again');
check(/^This brief is now the project's \(combat-writing\/brief\.md\): every new run here uses it until you type a new one with brief:, and brief update: adds a line to it\./.test(lib.PROJECT_BRIEF_KEPT_LINE)&&/Git leaves it out when combat-writing\/\.gitignore is the file the plugin now writes, until you take the # off its line there; any other ignore file, the older two-line file among them, may let it in, and a file git already tracks stays tracked\.$/.test(lib.PROJECT_BRIEF_KEPT_LINE),'the kept line must say the brief is the project\'s until replaced or added to, and that the ignore file keeps it out of git until its line is uncommented');
check(logOf(runA).some(function(e){return e.event==='brief.kept.printed';}),'run A: brief.kept.printed must be logged');

// 2. The founder's paste: a pasted brief from the inbox replaces the project's (source pasted; brief.kept names the sha it replaced).
var rB=node('new-run.js',['--draft','draft.md','--brief',path.join('combat-writing','inbox','hi-your-june-post.brief.md'),'--stage','battle','--name','hi-your-june-post','--model','Test Model']);
check(rB.status===0,'run B: exit '+rB.status+' '+rB.stderr);
var runB=rB.stdout.trim();
var cB=created(runB);
check(cB.brief&&cB.brief.source==='pasted'&&read(path.join(runB,'brief.md'))===briefText,'run B: an inbox brief should log source pasted and be the run\'s, got '+JSON.stringify(cB.brief));
check(read(lib.projectBriefPath(proj))===briefText,'run B: the pasted brief must override the project\'s, byte for byte');
var keptB=logOf(runB).filter(function(e){return e.event==='brief.kept';});
check(keptB.length===1&&keptB[0].sha256===sha(briefText)&&keptB[0].replaced===sha(oldBrief),'run B: brief.kept must carry the new sha and the sha it replaced, got '+JSON.stringify(keptB));
var sB=short(runB).stdout;
check(/^Started at: battle: the run was made from a pasted draft, with no strategy stage \(a pasted brief came with it\)\. No round yet\.$/m.test(sB)&&/^Brief: stored, pasted with the draft\.$/m.test(sB),'run B: the Started-at and Brief lines for a pasted brief, got '+sB);
// The strategy stage with a pasted brief reads as one sentence: the draft and a pasted brief stored first.
check(lib.startedAtLine('/nowhere',[{event:'run.created',stage:'strategy',draft:{words:1},brief:{source:'pasted'}}],[])==='strategy: the draft and a pasted brief stored first. No round yet.','the Started-at line for a strategy run with a pasted brief must read "strategy: the draft and a pasted brief stored first. No round yet.", got '+lib.startedAtLine('/nowhere',[{event:'run.created',stage:'strategy',draft:{words:1},brief:{source:'pasted'}}],[]));
check(!fs.existsSync(path.join(runA,'draft-2.md'))&&fs.readdirSync(path.join(proj,'combat-writing','runs')).length===2,'run B: a new run must be its own folder and leave run A with no draft-2.md');
// A round on run B, so the Brief line's place on a round's short form is measured below.
var pB=node('packet.js',['--run',runB,'--round','01-battle','--seat','seat-1','--sn','sn.md']);
check(pB.status===0,'run B: packet exit '+pB.status+' '+pB.stderr);
var packetB=pB.status===0?read(pB.stdout.trim()):'';
check(packetB.indexOf(lib.FIRST_ROUND_LINE)>=0&&packetB.indexOf(briefText.trim())>=0&&packetB.indexOf('is this email ready to send?')>=0,'run B: the first SN packet must carry the first-round line, the brief and the prompt');
fs.writeFileSync(path.join(runB,'rounds','01-battle','seat-1.answer.md'),'Not ready: the ask holds, the middle sentence names a mechanism.\n');
node('check-answer.js',[path.join(runB,'rounds','01-battle','seat-1.answer.md'),'--run',runB]);
var sB2=short(runB).stdout.split('\n');
var briefAt=sB2.findIndex(function(l){return /^Brief: /.test(l);}), boardAt=sB2.findIndex(function(l){return /^Board: /.test(l);}), tableAt=sB2.findIndex(function(l){return l.indexOf('|')===0;});
check(briefAt>0&&boardAt>briefAt&&tableAt===0&&tableAt<briefAt&&sB2[briefAt]==='Brief: stored, pasted with the draft.','run B with a round: the short form must open with the scoreboard and print the Brief line after it and before the Board line, got\n'+sB2.join('\n'));

// 3. brief update: appended to the project's brief and to run B's, dated; the next packet carries it; the Brief line names it.
var rU=node('brief.js',['--update',path.join('combat-writing','inbox','examplehub.brief-update.md'),'--run',runB,'--at','2026-10-27T09:00:00Z']);
check(rU.status===0&&rU.stdout==='Brief updated 2026-10-27 in combat-writing/brief.md and the run\'s: new prospect is Examplehub, main reference https://example.com/products/draft-studio/\n','brief update: exit '+rU.status+' '+rU.stderr+' stdout '+JSON.stringify(rU.stdout));
var expected=briefText+'\nUpdate 2026-10-27: new prospect is Examplehub, main reference https://example.com/products/draft-studio/\n';
check(read(lib.projectBriefPath(proj))===expected,'brief update: the project brief must be the brief plus a blank line and the dated paragraph, got '+JSON.stringify(read(lib.projectBriefPath(proj))));
check(read(path.join(runB,'brief.md'))===expected,'brief update: the run\'s brief.md must carry the same paragraph');
var upd=logOf(runB).filter(function(e){return e.event==='brief.updated';});
check(upd.length===1&&upd[0].date==='2026-10-27'&&upd[0].words===7&&upd[0].project.file==='combat-writing/brief.md'&&upd[0].project.sha256===sha(expected)&&upd[0].project.created===false&&upd[0].run.file==='brief.md'&&upd[0].run.sha256===sha(expected)&&upd[0].run.created===false,'brief update: one brief.updated line with the date, the words and both files\' sha256, got '+JSON.stringify(upd));
var pB2=node('packet.js',['--run',runB,'--round','02-battle','--seat','seat-1','--sn','sn.md']);
var packetB2=pB2.status===0?read(pB2.stdout.trim()):'';
check(pB2.status===0&&packetB2.indexOf('## Context brief')>=0&&packetB2.indexOf('Update 2026-10-27: new prospect is Examplehub')>packetB2.indexOf('## Context brief')&&packetB2.indexOf('Update 2026-10-27: new prospect is Examplehub')<packetB2.indexOf('## The draft'),'brief update: the next packet must carry the update inside the Context brief, got exit '+pB2.status+' '+pB2.stderr);
var sB3=short(runB).stdout;
check(/^Brief: stored, pasted with the draft; newest update 2026-10-27: new prospect is Examplehub, main reference https:\/\/example\.com\/products\/draft-studio\/\.$/m.test(sB3),'brief update: the Brief line must name the newest update, got '+sB3);
check(lib.newestBriefUpdate(expected).date==='2026-10-27'&&lib.newestBriefUpdate(briefText)===null&&lib.briefUpdateWords(briefText)===''&&/^; newest update 2026-10-27: /.test(lib.briefUpdateWords(expected)),'newestBriefUpdate and briefUpdateWords on a brief with and without an update');
var long=lib.briefUpdateWords('Update 2026-10-27: '+new Array(30).join('word ')+'end');
check(long.length<=('; newest update 2026-10-27: ').length+lib.BRIEF_UPDATE_SHOWN+1&&/…$/.test(long),'a long update is cut at '+lib.BRIEF_UPDATE_SHOWN+' characters with an ellipsis, got '+long);

// 4. The next piece with no brief at all: the project's brief, update included, serves; its packet carries the text.
var rD=node('new-run.js',['--draft','short.md','--stage','battle','--name','next','--model','Test Model']);
check(rD.status===0,'run D: exit '+rD.status+' '+rD.stderr);
var runD=rD.stdout.trim();
var cD=created(runD);
check(cD.brief&&cD.brief.source==='project'&&cD.brief.from===null&&read(path.join(runD,'brief.md'))===expected,'run D: with no --brief the project brief must serve, source project, got '+JSON.stringify(cD.brief));
check(!logOf(runD).some(function(e){return e.event==='brief.kept';}),'run D: the project\'s own brief logs no brief.kept');
var sD=short(runD).stdout;
check(/^Started at: battle: the run was made from a pasted draft, with no strategy stage \(the project's brief came with it\)\. No round yet\.$/m.test(sD)&&/^Brief: the project's \(combat-writing\/brief\.md\); newest update 2026-10-27: new prospect is Examplehub, main reference https:\/\/example\.com\/products\/draft-studio\/\.$/m.test(sD)&&sD.indexOf(lib.PROJECT_BRIEF_KEPT_LINE)<0,'run D: the Started-at and Brief lines for the project brief, no kept line, got '+sD);
var pD=node('packet.js',['--run',runD,'--round','01-battle','--seat','seat-1','--sn','sn.md']);
check(pD.status===0&&read(pD.stdout.trim()).indexOf(expected.trim())>=0,'run D: the first SN packet must carry the project brief with its update');
// The project's own path as --brief: source project, nothing written, nothing logged.
var rP=node('new-run.js',['--draft','short.md','--brief',path.join('combat-writing','brief.md'),'--stage','sparring','--name','own-path','--model','Test Model']);
check(rP.status===0&&created(rP.stdout.trim()).brief.source==='project'&&!logOf(rP.stdout.trim()).some(function(e){return e.event==='brief.kept';})&&read(lib.projectBriefPath(proj))===expected,'the project brief\'s own path as --brief: source project, no brief.kept, file untouched');
// The same bytes from elsewhere: the project brief rewritten equal, nothing logged.
fs.writeFileSync(path.join(proj,'copy.md'),expected);
var rQ=node('new-run.js',['--draft','short.md','--brief','copy.md','--stage','sparring','--name','same-bytes','--model','Test Model']);
check(rQ.status===0&&!logOf(rQ.stdout.trim()).some(function(e){return e.event==='brief.kept';})&&short(rQ.stdout.trim()).stdout.indexOf(lib.PROJECT_BRIEF_KEPT_LINE)<0,'a brief equal to the project\'s logs no brief.kept and prints no kept line');
// brief: same from the old wording, resolved by a host to a run's brief.md: source last still measures.
var rL=node('new-run.js',['--draft','short.md','--brief',path.join(runA,'brief.md'),'--stage','battle','--name','last','--model','Test Model']);
var cL=created(rL.stdout.trim());
check(rL.status===0&&cL.brief.source==='last'&&cL.brief.from===path.basename(runA)&&read(lib.projectBriefPath(proj))===oldBrief,'a run\'s brief.md given as --brief: source last with the run id, and it is the project\'s now');
fs.writeFileSync(lib.projectBriefPath(proj),expected);

// 5. --no-brief: none, the project's left alone. Neither flag with a project brief: a brief-only run from it. The refusals.
var rE=node('new-run.js',['--draft','short.md','--no-brief','--stage','sparring','--name','cold','--model','Test Model']);
check(rE.status===0&&!fs.existsSync(path.join(rE.stdout.trim(),'brief.md'))&&created(rE.stdout.trim()).brief===null&&read(lib.projectBriefPath(proj))===expected,'run E: --no-brief must store no brief and leave the project\'s, got '+rE.status+' '+rE.stderr);
check(/^Brief: none\.$/m.test(short(rE.stdout.trim()).stdout),'run E: the Brief line must read none');
var rN=node('new-run.js',['--stage','strategy','--name','update-alone','--model','Test Model']);
var runN=rN.status===0?rN.stdout.trim():'';
check(rN.status===0&&runN&&fs.existsSync(path.join(runN,'brief.md'))&&!fs.existsSync(path.join(runN,'draft.md'))&&created(runN).brief.source==='project'&&created(runN).draft===null,'neither --draft nor --brief with a project brief: a brief-only run from it, got '+rN.status+' '+rN.stderr);
check(/^Started at: strategy: the project's brief stored first, the draft brought later by sparring or battle\. No round yet\.$/m.test(short(runN).stdout),'the brief-only run from the project brief: the Started-at line, got '+short(runN).stdout);
var rF=node('new-run.js',['--draft','short.md','--brief','old-brief.md','--keep','--stage','sparring','--model','Test Model']);
check(rF.status===2&&/--keep is gone \(issue 72\)/.test(rF.stderr),'--keep must refuse by name, got '+rF.status+' '+rF.stderr);
var rG=node('new-run.js',['--draft','short.md','--brief','old-brief.md','--no-brief','--stage','sparring','--model','Test Model']);
check(rG.status===2&&/--no-brief and --brief together/.test(rG.stderr),'--no-brief with --brief must refuse, got '+rG.status+' '+rG.stderr);
var rH=node('new-run.js',['--name','nothing','--no-brief','--model','Test Model']);
check(rH.status===2&&/--draft <file> or --brief <file> is required/.test(rH.stderr),'neither a draft nor a brief, with --no-brief, still refuses');
// brief.js refusals, and the update that creates the brief.
check(node('brief.js',[]).status===2&&/--update <file> is required/.test(node('brief.js',[]).stderr),'brief.js with no --update must refuse');
check(node('brief.js',['--update','missing.md']).status===2&&/update file not found/.test(node('brief.js',['--update','missing.md']).stderr),'brief.js with a missing file must refuse');
fs.writeFileSync(path.join(proj,'empty.md'),'  \n');
check(node('brief.js',['--update','empty.md']).status===2&&/empty/.test(node('brief.js',['--update','empty.md']).stderr),'brief.js with an empty file must refuse');
check(node('brief.js',['--update','combat-writing/inbox/examplehub.brief-update.md','--run','no-such-run']).status===2&&/run folder not found/.test(node('brief.js',['--update','combat-writing/inbox/examplehub.brief-update.md','--run','no-such-run']).stderr),'brief.js with a missing run must refuse');
check(node('brief.js',['--update','combat-writing/inbox/examplehub.brief-update.md','--at','yesterday-ish']).status===2,'brief.js with a bad --at must refuse');
var fresh=fs.mkdtempSync(path.join(os.tmpdir(),'cw-brief-fresh-'));
fs.writeFileSync(path.join(fresh,'u.md'),'first prospect is Acme\n');
var rX=node('brief.js',['--update','u.md','--at','2026-10-28T00:00:00Z'],fresh);
check(rX.status===0&&read(lib.projectBriefPath(fresh))==='Update 2026-10-28: first prospect is Acme\n'&&/\(created from this update\)/.test(rX.stdout),'brief.js with no project brief must create it from the update and say so, got '+rX.status+' '+rX.stderr+' '+rX.stdout);
fs.writeFileSync(path.join(fresh,'u2.md'),'second prospect is Beta\n');
node('brief.js',['--update','u2.md','--at','2026-10-29T00:00:00Z'],fresh);
check(read(lib.projectBriefPath(fresh))==='Update 2026-10-28: first prospect is Acme\n\nUpdate 2026-10-29: second prospect is Beta\n'&&lib.newestBriefUpdate(read(lib.projectBriefPath(fresh))).text==='second prospect is Beta','a second update stays below the first, dated, and is the newest');
// A run with no brief.md gets the project's, update included, on --run.
var rY=node('new-run.js',['--draft',path.join(proj,'short.md'),'--no-brief','--stage','battle','--name','nobrief','--model','Test Model'],fresh);
fs.writeFileSync(path.join(fresh,'u3.md'),'third\n');
var rZ=node('brief.js',['--update','u3.md','--run',rY.stdout.trim(),'--at','2026-10-30T00:00:00Z'],fresh);
check(rZ.status===0&&read(path.join(rY.stdout.trim(),'brief.md'))===read(lib.projectBriefPath(fresh))&&/Update 2026-10-30: third\n$/.test(read(path.join(rY.stdout.trim(),'brief.md')))&&logOf(rY.stdout.trim()).filter(function(e){return e.event==='brief.updated';})[0].run.created===true,'an update on a run with no brief.md gives it the project\'s brief, update included, logged created');
fs.rmSync(fresh,{recursive:true,force:true});
// The reader itself.
check(lib.briefSourceOf(path.join(proj,'old-brief.md'),proj).source==='given'&&lib.briefSourceOf(lib.projectBriefPath(proj),proj).source==='project'&&lib.briefSourceOf(path.join(runA,'brief.md'),proj).from===path.basename(runA)&&lib.briefSourceOf(path.join(proj,'combat-writing','inbox','x.brief.md'),proj).source==='pasted'&&lib.briefSourceOf(path.join(runA,'rounds','x.md'),proj).source==='given','briefSourceOf: the four sources by path');
check(lib.briefLine(null)==='Brief: none.'&&lib.briefWords({brief:null})===null&&lib.briefWords({brief:{source:'given'}},'a brief')==='a brief'&&lib.briefLine({brief:{source:'given'}},null)==='Brief: brief.md, stored.','briefLine and briefWords on no brief and a given one');

// 6. In a git repository: after a brief is given, the project brief is written and git status shows the ignore file alone.
var git=cp.spawnSync('git',['--version'],{encoding:'utf8'}).status===0;
if(git){
  var repo=fs.mkdtempSync(path.join(os.tmpdir(),'cw-brief-repo-'));
  cp.spawnSync('git',['init','-q'],{cwd:repo});
  fs.writeFileSync(path.join(repo,'draft.md'),draftText); fs.writeFileSync(path.join(repo,'brief.md'),briefText);
  cp.spawnSync('git',['add','-A'],{cwd:repo}); cp.spawnSync('git',['-c','user.name=fixture','-c','user.email=fixture@example.invalid','commit','-q','-m','fixture'],{cwd:repo});
  var rR=node('new-run.js',['--draft','draft.md','--brief','brief.md','--stage','strategy','--name','kept','--model','Test Model'],repo);
  check(rR.status===0,'repo: exit '+rR.status+' '+rR.stderr);
  var st=cp.spawnSync('git',['status','--porcelain','--untracked-files=all'],{cwd:repo,encoding:'utf8'}).stdout.trim().split('\n').filter(Boolean).sort();
  check(fs.existsSync(path.join(repo,'combat-writing','brief.md'))&&JSON.stringify(st)==='["?? combat-writing/.gitignore"]','repo: the project brief must be written and git status must show the ignore file alone, got '+JSON.stringify(st));
  fs.rmSync(repo,{recursive:true,force:true});
}else console.log('note: git not on PATH; the git status check was skipped here (CI runs it)');

// 7. The text.
var battle=skill('battle'), sparring=skill('sparring'), strategy=skill('strategy'), rules=skill('combat-writing'), help=skill('help');
check(/A pasted draft with no `draft:` starts a new run \(step 4\), as sparring does/.test(battle)&&/unless the newest run holds a brief alone and no round, when it joins that run as `draft\.md`/.test(battle),'battle: a pasted draft with no draft: must start a new run, the brief-only exception kept');
check(/the draft is the `battle:`, `sparring:` or `draft:` block, else the text before the first keyword line, the form of issue 65, else the text after the brief that reads as the draft/.test(battle),'battle: the paste cut must be stated (issue 76)');
check(/a pasted draft to `<slug>\.md`/.test(battle)&&!/<slug>\.draft\.md/.test(battle),'battle: the draft is cut to <slug>.md like sparring');
check(/the fourth option is \*\*New run\*\* in place of Final/.test(battle)&&/draft-shaped text is New run when the newest run holds a round and the text is not close to the last draft, and Revised draft when it is close to the last draft/.test(battle)&&/New run and Revised draft fire the plain round at once/.test(battle),'battle: the picker must offer New run on draft-shaped text with the best-guess rule and fire the plain round');
check(/new-run\.js --draft <draft file> \[--brief <brief file>\] \[--brief-name <name>\] \[--reader <reader file>\] --stage battle --name '<slug>' \[--no-brief\]/.test(battle)&&/when the paste carries no `draft:` and the newest run already holds a draft \(the next piece, as sparring does; issue 65\)/.test(battle),'battle: step 4 must start the run for the next piece with the flags');
check(/argument-hint: .*\[<pasted draft>\].*\[brief: \.\.\.|brief <name>: \.\.\.|brief: <name>\].*\[brief update: \.\.\.\]/.test(battle),'battle: the argument-hint must show the pasted draft, brief: and brief update:');
check(/brief\.js --update <update file> --run <folder>/.test(battle)&&/a brief update \(`brief update:` or `update brief:`\) to `<slug>\.brief-update\.md`/.test(battle),'battle: must cut the update to <slug>.brief-update.md and run brief.js --update with the run');
[['battle',battle],['sparring',sparring],['strategy',strategy]].forEach(function(p){
  check(/is the project's from then on/.test(p[1])&&/`brief update:` \(or `update brief:`\)/.test(p[1])&&/brief\.js --update/.test(p[1])&&/combat-writing\/brief\.md/.test(p[1]),p[0]+': must say the brief typed is the project\'s and name brief update: and brief.js');
  check(!/`keep`|brief: same|brief: last|--keep/.test(p[1].replace(/[Aa] brief line that is only `same` or `last`, or ends in `keep`, from an earlier version[^.]*\./,'')),p[0]+': must offer none of keep, brief: same, brief: last or --keep');
  check(/[Aa] brief line that is only `same` or `last`, or ends in `keep`, from an earlier version/.test(p[1]),p[0]+': must read the old words as the project\'s brief');
});
check(/When the project holds `combat-writing\/brief\.md`, that brief serves: create the run with the draft alone, no `--no-brief`/.test(strategy)&&/create the run with the draft alone and `--no-brief`/.test(strategy)&&/`new-run\.js` with neither, which makes the run from the project's brief/.test(strategy),'strategy: a draft with no brief uses the project brief, --no-brief only when the person said there is none, and an update alone makes a brief-only run');
check(/battle when the paste carries no `draft:` \(issue 65/.test(rules)&&/the project's `combat-writing\/brief\.md` when it exists and none came/.test(rules)&&/the project's brief `combat-writing\/brief\.md` \(written by `new-run\.js` from every brief given with no name and added to by `brief\.js --update`/.test(rules)&&!/`keep`|--keep|brief: same/.test(rules),'the rules skill: the one rule for battle and the project brief as a write location, no keep');
check(/A brief you type is the project's from then on/.test(help)&&/`brief update:` adds a dated line to it/.test(help)&&/^- `combat-writing\/brief\.md` in your project: the project's brief, the last one you typed/m.test(help)&&!/`keep`|--keep|brief: same|brief: last/.test(help),'help: strategy, battle, the files list and the shortcuts must name the brief routes and none of the old words');
var readme=read(path.join(plugin,'README.md'));
check(/A brief you type is the project's from then on/.test(readme)&&/`brief update:`/.test(readme)&&!/`keep`|brief: same/.test(readme),'the plugin README: the brief typed is the project\'s, brief update:, no keep');
var claude=read(path.join(root,'CLAUDE.md')), rulings=read(path.join(root,'RULINGS.md'));
check(/The fifth \(issue 65, 2026-10-26; issue 72, the same day\) is `combat-writing\/brief\.md`/.test(claude)&&/`brief\.js`/.test(claude)&&/battle when the paste carries no `draft:` \(issue 65, 2026-10-26/.test(rulings)&&!/`keep` on a brief line/.test(claude)&&!/`keep` on a brief line/.test(rulings),'CLAUDE.md: the fifth write location, brief.js among the writers; RULINGS.md (issue 224): battle\'s new run with its issue; no keep in either');
fs.rmSync(proj,{recursive:true,force:true});
// A brief that cannot be read leaves no run (Astra's item 10): the project's brief or a named brief that is a
// folder, and a brief the person cannot read, given or inherited, are refused in one line before the run folder
// is made, never after it holds a draft and no brief.
(function(){
  var op=fs.mkdtempSync(path.join(os.tmpdir(),'cw-brief-orphan-'));
  fs.writeFileSync(path.join(op,'d.md'),'Dear board, buy the company before Friday.\n');
  function runsIn(){ var d=path.join(op,'combat-writing','runs'); return fs.existsSync(d)?fs.readdirSync(d).length:0; }
  function refused(label,args,prep,undo){
    prep(); var before=runsIn(); var r=node('new-run.js',['--draft','d.md','--model','Test Model'].concat(args),op); var after=runsIn(); undo();
    var lines=String(r.stderr).trim().split('\n');
    check(r.status!==0&&after===before,label+': no run may be left; got exit '+r.status+', runs '+before+' to '+after);
    check(lines.length===1&&/^error: /.test(lines[0])&&/no run was made/.test(lines[0]),label+': one error line saying no run was made; got '+JSON.stringify(lines.slice(0,2)));
  }
  var cw=path.join(op,'combat-writing'), pb=path.join(cw,'brief.md'), nb=path.join(cw,'briefs','board.md'), lock=path.join(op,'locked.md');
  refused('the project brief a folder',[],function(){ fs.mkdirSync(pb,{recursive:true}); },function(){ fs.rmdirSync(pb); });
  refused('a named brief a folder',['--brief-name','board'],function(){ fs.mkdirSync(nb,{recursive:true}); },function(){ fs.rmdirSync(nb); });
  // Root reads a file with mode 0, so the two unreadable cases mean nothing there: skipped with a line saying so.
  if(typeof process.getuid==='function'&&process.getuid()===0)console.log('brief_check: skipped the two unreadable-brief cases: running as root, which reads a file with mode 0');
  else{
  refused('the project brief unreadable',[],function(){ fs.writeFileSync(pb,'The rules.\n'); fs.chmodSync(pb,0); },function(){ fs.chmodSync(pb,0o600); fs.unlinkSync(pb); });
  refused('a given brief unreadable',['--brief','locked.md'],function(){ fs.writeFileSync(lock,'The rules.\n'); fs.chmodSync(lock,0); },function(){ fs.chmodSync(lock,0o600); });
  }
})();

// A brief added to a run made with none is named everywhere (Astra's rating of e447d34, finding 6): the update wrote
// the run's brief.md and every packet carried it, while the short form and the runs listing said "Brief: none". The
// run's brief is the one run.created names, else the one the update added; the Started-at line keeps how the run began.
(function(){
  var ap=fs.mkdtempSync(path.join(os.tmpdir(),'cw-brief-added-'));
  fs.writeFileSync(path.join(ap,'d.md'),'We meet on Friday.\n');
  fs.writeFileSync(path.join(ap,'u.md'),'Audience is teachers.\n');
  var arun=node('new-run.js',['--draft','d.md','--no-brief','--stage','strategy','--name','added','--model','Test Model'],ap).stdout.trim();
  var up=node('brief.js',['--run',arun,'--update','u.md','--at','2026-12-10'],ap);
  check(up.status===0,'added, the ground: the update should be taken; '+up.stderr);
  node('packet.js',['--run',arun,'--seat','seat-1','--round','01-battle'],ap);
  check(/Audience is teachers\./.test(read(path.join(arun,'rounds','01-battle','seat-1.packet.md'))),'added, the ground: the packet carries the added brief');
  var bl=short(arun,ap).stdout.split('\n').filter(function(l){ return /^Brief:/.test(l); })[0]||'';
  check(bl==='Brief: the project\'s (combat-writing/brief.md), added 2026-12-10; newest update 2026-12-10: Audience is teachers.','added: the short form names the brief the update added, never none; got '+bl);
  var listed=node('runs.js',[],ap).stdout.split('\n').filter(function(l){ return l.indexOf(path.basename(arun))===0; })[0]||'';
  check(/ · brief: default · /.test(listed),'added: the runs listing names the default brief, never none; got '+listed);
  var bs=node('briefs.js',[],ap).stdout;
  check(new RegExp('runs: '+path.basename(arun)).test(bs),'added: /cw:briefs lists the run under the default brief; got '+JSON.stringify(bs));
  var st=lib.runState(arun);
  check(st.brief&&st.brief.present===true,'added: the state says the run has a brief');
  check(/the draft and no brief stored first/.test(String(st.run.started_line)),'added: the Started-at line keeps how the run began, no brief at the start; got '+st.run.started_line);
  fs.rmSync(ap,{recursive:true,force:true});
})();

// A brief with no words is refused as a draft with none is, before anything is made: it had become the project's brief, whole,
// and the words it replaced were gone from there. An empty file, spaces alone, and the empty hold inbox.js leaves beside a paste.
(function(){
  var p=fs.mkdtempSync(path.join(os.tmpdir(),'cw-brief-empty-')), inbox=path.join(p,'combat-writing','inbox'), runs=path.join(p,lib.RUNS_DIR);
  fs.mkdirSync(inbox,{recursive:true}); fs.writeFileSync(path.join(p,'draft.md'),shortText); fs.writeFileSync(path.join(p,'old.md'),oldBrief);
  fs.writeFileSync(path.join(p,'empty.md'),''); fs.writeFileSync(path.join(p,'spaces.md'),' \n\t\r\n'); fs.writeFileSync(path.join(inbox,'dear.held'),''); fs.writeFileSync(path.join(p,'one.md'),'CEO.\n');
  var first=node('new-run.js',['--draft','draft.md','--brief','old.md','--name','first','--model','T'],p); check(first.status===0,'an empty brief, the ground: a run with a brief, got '+first.stderr);
  var made=fs.readdirSync(runs).length;
  [['empty.md',[]],['spaces.md',[]],[path.join('combat-writing','inbox','dear.held'),[]],['empty.md',['--brief-name','cold']]].forEach(function(c){
    [['--draft','draft.md'],[]].forEach(function(d){
      var r=node('new-run.js',d.concat(['--brief',c[0],'--name','nothing','--model','T'],c[1]),p), what=c[0]+(c[1].length?' by name':'')+(d.length?'':', a brief alone');
      check(r.status===2&&r.stdout===''&&/^error: the brief has no words: [^\n]*; no run was made\n$/.test(r.stderr)&&r.stderr.indexOf(c[0])>=0,'new-run.js must refuse '+what+' with exit 2 and one line naming it, got exit '+r.status+' '+JSON.stringify((r.stdout+r.stderr).slice(0,200)));
    });
  });
  check(fs.readdirSync(runs).length===made,'a refused empty brief must make no run folder');
  check(read(lib.projectBriefPath(p))===oldBrief&&!fs.existsSync(lib.briefNamePath(p,'cold')),'a refused empty brief must leave the project\'s brief as it was and save none by name');
  check(node('new-run.js',['--draft','draft.md','--brief','one.md','--name','one','--model','T'],p).status===0,'a brief of one word starts a run');
  fs.rmSync(p,{recursive:true,force:true});
})();

// A brief and a brief update in one paste (the outside rating of b79292d). new-run.js --brief writes the brief whole,
// which is what `brief:` means, so an update added a moment before it is gone; and an update given no run cannot know
// which brief the run will have, so beside a brief picked by name it lands in the default. The three skills that start
// a run from a paste told the host to add the update before new-run.js for every paste. The order now, when the paste
// brings a brief or picks one by name: new-run.js first, then brief.js --update --run <the new run>.
//   - The clause stands once, in the same words, in strategy, sparring and battle.
//   - The scripts under it, run in that order, so the clause stays true: with an unnamed brief (with a draft and with
//     none), a named brief and a brief picked by name, the brief the run has, the run's brief.md and the first packet
//     hold the brief and then the update; a named brief leaves no default brief behind, and an unnamed update beside a
//     picked brief leaves the default as it was.
//   - A paste with no brief keeps the order it had: an update alone, with no draft and no project brief, makes the
//     brief and then the run, and new-run.js run first there has nothing to start from.
// A check of the words does not prove that a host follows them; no test here runs a host.
(function(){
  var CLAUSE='when the same paste also brings a brief or picks one by name, run `new-run.js` first and then `brief.js --update <that file> --run <the new run>`, because `new-run.js` writes the brief whole and an update added before it is lost';
  ['strategy','sparring','battle'].forEach(function(n){
    check(skill(n).split(CLAUSE).length===2,n+': a brief and a brief update in one paste: the skill must say once, in the shared words, that new-run.js runs first and the update follows with --run <the new run>');
  });
  var B='The grant board meets weekly.', U='The meeting moved to Friday.', D='Default: plain words for the newsletter.\n';
  function proj2(){ var p=fs.mkdtempSync(path.join(os.tmpdir(),'cw-brief-both-')); fs.writeFileSync(path.join(p,'d.md'),'Dear Ann,\n\nPlease fund the school by Friday.\n'); fs.writeFileSync(path.join(p,'b.md'),B+'\n'); fs.writeFileSync(path.join(p,'u.md'),U+'\n'); return p; }
  function both(file){ var t=fs.existsSync(file)?read(file):''; return t.indexOf(B)>=0&&t.indexOf('Update 2026-12-01: '+U)>t.indexOf(B); }
  // One paste, run first: new-run.js with the pieces given, then the update on the run it made.
  function runFirst(label,newArgs,updArgs,briefFile,after){
    var p=proj2(); if(after&&after.before)after.before(p);
    var r=node('new-run.js',newArgs.concat(['--name','both','--model','Test Model']),p), run=r.stdout.trim();
    var u=r.status===0?node('brief.js',['--update','u.md','--run',run,'--at','2026-12-01T00:00:00Z'].concat(updArgs),p):{status:'not run',stderr:''};
    check(r.status===0&&u.status===0,label+': new-run.js then brief.js --update --run must both exit 0, got '+r.status+' and '+u.status+' '+r.stderr+u.stderr);
    if(r.status===0&&u.status===0){
      check(both(path.join(p,briefFile)),label+': '+briefFile+' must hold the brief and then the update');
      check(both(path.join(run,'brief.md')),label+': the run\'s brief.md must hold the brief and then the update');
      if(newArgs.indexOf('--draft')>=0){
        var k=node('packet.js',['--run',run,'--round','01-sparring','--seat','seat-1'],p);
        check(k.status===0&&both(path.join(run,'rounds','01-sparring','seat-1.packet.md')),label+': the first packet must hold the brief and then the update, exit '+k.status+' '+k.stderr);
      }
      if(after&&after.then)after.then(p,label);
    }
    fs.rmSync(p,{recursive:true,force:true});
  }
  runFirst('brief: and brief update: with a draft',['--draft','d.md','--brief','b.md'],[],'combat-writing/brief.md');
  runFirst('brief: and brief update: with no draft',['--brief','b.md'],[],'combat-writing/brief.md');
  runFirst('brief grant: and brief update grant:',['--draft','d.md','--brief','b.md','--brief-name','grant'],['--name','grant'],'combat-writing/briefs/grant.md',
    {then:function(p,label){ check(!fs.existsSync(lib.projectBriefPath(p)),label+': the default brief must not be made'); }});
  runFirst('brief: grant picked and an unnamed brief update:',['--draft','d.md','--brief-name','grant'],[],'combat-writing/briefs/grant.md',
    {before:function(p){ fs.mkdirSync(path.join(p,'combat-writing','briefs'),{recursive:true}); fs.writeFileSync(lib.briefNamePath(p,'grant'),B+'\n'); fs.writeFileSync(lib.projectBriefPath(p),D); },
     then:function(p,label){ check(read(lib.projectBriefPath(p))===D,label+': the default brief must stay as it was, the update reaching the brief the run has'); }});
  // No brief in the paste: the update first, as before; the other order has nothing to start a run from.
  var p0=proj2();
  var n0=node('new-run.js',['--name','alone','--model','Test Model'],p0);
  check(n0.status===2&&!fs.existsSync(path.join(p0,'combat-writing','runs')),'an update alone, new-run.js first: no brief and no draft, so exit 2 and no run, got '+n0.status);
  var u0=node('brief.js',['--update','u.md','--at','2026-12-01T00:00:00Z'],p0), r0=node('new-run.js',['--name','alone','--model','Test Model'],p0);
  check(u0.status===0&&r0.status===0&&read(path.join(r0.stdout.trim(),'brief.md'))==='Update 2026-12-01: '+U+'\n'&&read(lib.projectBriefPath(p0))==='Update 2026-12-01: '+U+'\n','an update alone, the update first: the update is the project\'s brief and the run\'s, got '+u0.status+' '+r0.status+' '+r0.stderr);
  fs.rmSync(p0,{recursive:true,force:true});
})();

// A replaced brief is kept in the run that replaced it. Words typed into combat-writing/brief.md by hand stood in no
// run's folder, so a new `brief:` lost them. The old bytes go into the new run's folder as brief.replaced.md, before the
// brief is replaced; the log and the first short form name the file; no packet, record or board carries its text. The
// same for a brief saved by name. Where the bytes cannot be kept, the brief is left as it was and the short form says so.
(function(){
  var kp=fs.mkdtempSync(path.join(os.tmpdir(),'cw-brief-replaced-')), cw=path.join(kp,'combat-writing'), KEPT='brief.replaced.md';
  fs.writeFileSync(path.join(kp,'d.md'),'Dear board, buy the company before Friday.\n');
  // new-run.js with every write watched: the order of the kept copy and the replaced brief, and, asked to, a copy that cannot be written.
  var spy=path.join(kp,'spy.js');
  fs.writeFileSync(spy,"var fs=require('fs'),path=require('path');['openSync','linkSync','renameSync'].forEach(function(k){var was=fs[k];fs[k]=function(){var t=String(arguments[k==='openSync'?0:1]);if(k==='openSync'&&process.env.CW_TEST_FULL&&t.indexOf('brief.replaced')>=0){var e=new Error('ENOSPC: no space left on device, open');e.code='ENOSPC';throw e;}var r=was.apply(fs,arguments);if(k!=='openSync')fs.appendFileSync(process.env.CW_TEST_SEEN,path.basename(t)+'\\n');return r;};});\n");
  var seen=path.join(kp,'seen.txt');
  function run(text,extra,full){
    fs.writeFileSync(path.join(kp,'b.md'),text); fs.writeFileSync(seen,'');
    var env=Object.assign({},process.env,{CW_TEST_SEEN:seen}); if(full)env.CW_TEST_FULL='1';
    var r=cp.spawnSync(process.execPath,['-r',spy,path.join(scripts,'new-run.js'),'--draft','d.md','--brief','b.md','--model','Test Model'].concat(extra),{cwd:kp,encoding:'utf8',env:env});
    check(r.status===0,'replaced brief: new-run '+r.stderr); return r.stdout.trim();
  }
  function ev(r,name){ return logOf(r).filter(function(e){ return e.event===name; })[0]||{}; }
  function holds(p,bytes){ try{ return fs.readFileSync(p).equals(bytes); }catch(e){ return false; } }
  [{what:'the project\'s brief',file:'brief.md',rel:'combat-writing/brief.md',extra:[]},{what:'a brief saved by name',file:'cold-email.md',rel:'combat-writing/briefs/cold-email.md',extra:['--brief-name','cold-email']}].forEach(function(c){
    var f=path.join(kp,c.rel);
    var first=run('Brief A.\n',c.extra);
    check(!fs.existsSync(path.join(first,KEPT))&&ev(first,'brief.kept').replaced_kept===null&&short(first,kp).stdout.indexOf(KEPT)<0,c.what+': a first brief replaces nothing, and no kept file is made or named');
    // By hand, with bytes a rewrite as text would change: a byte-order mark, Windows line ends, a no-break space, a byte that is no UTF-8.
    var old=Buffer.concat([Buffer.from([0xEF,0xBB,0xBF]),Buffer.from('Brief A.\r\nTyped by hand: zebra crossing 25\u00A0kg.\r\n','utf8'),Buffer.from([0xE9,0x0A])]);
    fs.writeFileSync(f,old); var before=fs.readdirSync(path.dirname(f)).join();
    var r=run('Brief B.\n',c.extra), order=read(seen).split('\n'), l=ev(r,'brief.kept');
    check(holds(path.join(r,KEPT),old)&&read(f)==='Brief B.\n'&&read(path.join(r,'brief.md'))==='Brief B.\n',c.what+': the replaced bytes stand whole in the new run\'s folder; it holds '+fs.readdirSync(r).join(', '));
    check(order.indexOf(KEPT)>=0&&order.indexOf(KEPT)<order.indexOf(c.file),c.what+': the kept copy is written before the brief is replaced; the writes were '+order.join(' '));
    check(fs.readdirSync(path.dirname(f)).join()===before,c.what+': nothing is added beside the brief, where an ignore file may let it into git');
    check(l.replaced===sha(old)&&l.replaced_kept===KEPT,c.what+': brief.kept names the kept file, got '+JSON.stringify(l));
    var line='The brief this one replaced is kept whole in combat-writing/runs/'+path.basename(r)+'/'+KEPT+'.', s=short(r,kp).stdout;
    check(s.split('\n').indexOf(line)>0&&short(r,kp).stdout.indexOf(KEPT)<0,c.what+': the first short form names the kept file on a line of its own, once; got '+s);
    // Its text goes no further than the file: no packet, record, board, state or log line, and no later run reads it.
    var k=node('packet.js',['--run',r,'--round','01-sparring','--seat','seat-1'],kp); node('render-record.js',['--run',r],kp); node('render-board.js',['--run',r],kp);
    var carry=['rounds/01-sparring/seat-1.packet.md','record.md','board.html','log.jsonl'].filter(function(n){ return read(path.join(r,n)).indexOf('zebra')>=0; });
    check(k.status===0&&!carry.length&&node('render-state.js',['--run',r],kp).stdout.indexOf('zebra')<0,c.what+': the replaced brief\'s text is carried nowhere; found in '+carry.join(', '));
    check(node('briefs.js',['--names'],kp).stdout.indexOf('replaced')<0,c.what+': the kept copy is no saved brief');
    // The same brief again, and an empty file, keep nothing.
    check(!fs.existsSync(path.join(run('Brief B.\n',c.extra),KEPT)),c.what+': the same brief again keeps nothing');
    fs.writeFileSync(f,''); var e=run('Brief B.\n',c.extra); check(!fs.existsSync(path.join(e,KEPT))&&ev(e,'brief.kept').replaced_kept===null&&read(f)==='Brief B.\n',c.what+': an empty brief is replaced and not kept');
    // A copy that cannot be written: the brief is left as it was, the run has the brief it was given, and the line says so.
    fs.writeFileSync(f,old); var no=run('Brief C.\n',c.extra,true), said=short(no,kp).stdout;
    check(holds(f,old)&&read(path.join(no,'brief.md'))==='Brief C.\n'&&!fs.existsSync(path.join(no,KEPT))&&ev(no,'brief.kept').event===undefined&&ev(no,'brief.not_replaced').file===c.rel,c.what+': a copy that cannot be kept leaves the brief as it was; the log says '+JSON.stringify(ev(no,'brief.not_replaced')));
    check(said.indexOf(c.rel+' was not replaced: the text it holds could not be kept first. The brief you gave is this run\'s alone.')>=0&&said.indexOf('is kept whole in')<0&&short(no,kp).stdout.indexOf('was not replaced')<0&&said.indexOf('saved from this paste')<0&&created(no).brief.name===null,c.what+': the first short form says the brief was not replaced, once; got '+said);
  });
  // The log's word is a file of the run: a name that is not the plugin's own is not printed.
  fs.writeFileSync(path.join(cw,'brief.md'),'Typed by hand.\n'); var hand=run('Brief E.\n',[]), lf=path.join(hand,'log.jsonl');
  fs.writeFileSync(lf,read(lf).replace(/"replaced_kept":"[^"]*"/,'"replaced_kept":"INJECTED text"')); check(short(hand,kp).stdout.indexOf('INJECTED')<0,'a kept file\'s name in the log that is not the plugin\'s own is not printed');
  fs.rmSync(kp,{recursive:true,force:true});
})();

failures.forEach(function(f){console.log('FAIL '+f);});
console.log((failures.length?'brief_check: '+failures.length+' failure(s), ':'brief_check: all passed, ')+passes+' checks');
process.exit(failures.length?1:0);
