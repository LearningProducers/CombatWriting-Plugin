// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// gitignore_check.js: on the first run inside a git repository the plugin writes
// combat-writing/.gitignore, which keeps the whole combat-writing/ folder out of git but the file
// itself and carries one commented line for each thing a person may share; it says so once in
// the result, never overwrites a file already there, and writes nothing outside a repository
// (issue 36, ruled 2026-10-19; private by default, issue 263, decided 2026-12-08).
//
// Runs the REAL new-run.js, champion.js and render-record.js from plugins/combat-writing/scripts
// as child processes in temporary folders (never a re-implementation), one of them made a git
// repository with `git init`. When git is not on PATH the git-status checks are reported as
// skipped; everything else still runs.
//
// What it pins:
//   - In a fresh git repository, new-run.js writes combat-writing/.gitignore holding exactly the
//     lines of FILE below, logs gitignore.written with the file and its lines, and prints the run
//     folder alone on stdout.
//   - `git status --porcelain -uall` then shows only combat-writing/.gitignore, the project brief
//     the run wrote kept out; after a champion insight, still only that file.
//   - Taking the # off one share line lets git see that one thing and nothing else, for each of
//     the five, measured in a temporary repository with invented files in every place the plugin
//     writes; runs/ and inbox/ have no share line; a file committed before the ignore file stays
//     tracked (the limit the pages name).
//   - The short form of that run carries the ignore-file line once (the first --short), never
//     again (the second), and the log holds gitignore.printed exactly once; the line sits
//     after the crew line and before the scoreboard or the no-rounds line.
//   - A second run in the same repository writes nothing new: the file's bytes and mtime are
//     unchanged, its log holds no gitignore.written, and its short form carries no such line.
//   - A combat-writing/.gitignore already there, with other content, is kept byte for byte,
//     and no log line claims a write.
//   - A link already standing at combat-writing/.gitignore, one that points at nothing included,
//     is kept as it is: nothing is written through it, and no log line claims a write.
//   - Outside a git repository nothing is written and nothing is logged.
//   - The help and the map page carry the first-run sentence, the share rule and the limit in one
//     wording each, and no page (CLAUDE.md among them) says the briefs, the vault or the settings
//     ride with the project in git.
//   - new-run.js and lib.js run no command: no child_process (pinned by open_board_check.js
//     too), and the repository is found by a .git entry.
//
// Run from the repo root:   node tests/gitignore_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var root=path.join(__dirname,'..');
var plugin=path.join(root,'plugins','combat-writing');
var scripts=path.join(plugin,'scripts');
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function read(p){ return fs.readFileSync(p,'utf8'); }
function node(script,args,cwd){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:cwd,encoding:'utf8'}); }
function logOf(run){ return read(path.join(run,'log.jsonl')).split('\n').filter(Boolean).map(function(l){return JSON.parse(l);}); }
var git=cp.spawnSync('git',['--version'],{encoding:'utf8'}).status===0;
function status(cwd){ return cp.spawnSync('git',['status','--porcelain','-uall'],{cwd:cwd,encoding:'utf8'}).stdout.split('\n').filter(Boolean).sort(); }
// The line says what is kept out of git and that the lines to share any of it are inside the file (issue 263).
var IGNORE_LINE='Wrote combat-writing/.gitignore: git now leaves out the whole combat-writing/ folder, the runs, the inbox, your briefs, the vault and your settings. To share one of them, take the # off its line in that file; a file git already tracks stays tracked.';
// The file, line for line: the folder out but the file itself, then a plain comment and a commented line per share.
var SHARES=[['brief.md','the project\'s brief'],['briefs/','the briefs saved by name'],['insight-vault.md','the Insight Vault'],['seats.json','your model picks for the readers'],['picker.json','the Next picker\'s off switch']];
var FILE=['# Written by Combat Writing: git leaves out this whole folder but this file.','/*','!/.gitignore','# To share one thing, take the # off the start of its line.'];
SHARES.forEach(function(s){ FILE.push('# Shares '+s[1]+':','#!/'+s[0]); });
var FILE_TEXT=FILE.join('\n')+'\n';

function project(name){ var p=fs.mkdtempSync(path.join(os.tmpdir(),'cw-gitignore-'+name+'-')); fs.writeFileSync(path.join(p,'draft.md'),'Dear board,\n\nBuy the company.\n'); fs.writeFileSync(path.join(p,'brief.md'),'CEO. Get a yes.\n'); return p; }

// A fresh git repository.
var repo=project('repo');
if(git){
  var init=cp.spawnSync('git',['init','-q'],{cwd:repo,encoding:'utf8'});
  check(init.status===0,'git init: exit '+init.status+' '+init.stderr);
  // The fixture's draft and brief are committed first, so the status after a run shows the plugin's writes alone.
  cp.spawnSync('git',['add','-A'],{cwd:repo});
  var c=cp.spawnSync('git',['-c','user.name=fixture','-c','user.email=fixture@example.invalid','commit','-q','-m','fixture'],{cwd:repo,encoding:'utf8'});
  check(c.status===0&&status(repo).length===0,'git commit of the fixture: exit '+c.status+' '+c.stderr+'; status '+JSON.stringify(status(repo)));
}else fs.mkdirSync(path.join(repo,'.git'));
var r1=node('new-run.js',['--draft','draft.md','--brief','brief.md','--name','first','--stage','strategy','--model','Test Model'],repo);
check(r1.status===0&&r1.stdout.trim().split('\n').length===1&&fs.existsSync(r1.stdout.trim()),'new-run (repo): must print the run folder alone; got '+r1.status+' '+JSON.stringify(r1.stdout)+r1.stderr);
var run1=r1.stdout.trim();
var ignoreFile=path.join(repo,'combat-writing','.gitignore');
check(fs.existsSync(ignoreFile)&&read(ignoreFile)===FILE_TEXT,'gitignore: must hold exactly the folder out, the file in and the five commented share lines; got '+JSON.stringify(fs.existsSync(ignoreFile)?read(ignoreFile):null));
var w=logOf(run1).filter(function(e){return e.event==='gitignore.written';});
check(w.length===1&&w[0].file==='combat-writing/.gitignore'&&JSON.stringify(w[0].lines)===JSON.stringify(FILE),'gitignore: one gitignore.written line with the file and its lines; got '+JSON.stringify(w));
// The brief given to the first run is the project's too (issue 72): combat-writing/brief.md is written, and git leaves it out.
check(fs.existsSync(path.join(repo,'combat-writing','brief.md')),'first run: the project brief must be written');
if(git)check(JSON.stringify(status(repo))==='["?? combat-writing/.gitignore"]','git status after the first run: must show combat-writing/.gitignore only, the project brief left out; got '+JSON.stringify(status(repo)));
else console.log('note: git not on PATH; the git status checks were skipped here (CI runs them)');

// The short form says so once.
var s1=node('render-record.js',['--run',run1,'--short'],repo);
var lines1=s1.stdout.split('\n');
check(s1.status===0&&lines1.indexOf(IGNORE_LINE)>0&&lines1.indexOf(IGNORE_LINE)<lines1.findIndex(function(l){return /^No rounds yet/.test(l);})&&lines1.indexOf(IGNORE_LINE)>lines1.findIndex(function(l){return l.indexOf('**Crew:**')===0;}),'short form (first): must carry the ignore-file line after the crew line and before the no-rounds line; got\n'+s1.stdout);
var s2=node('render-record.js',['--run',run1,'--short'],repo);
check(s2.status===0&&s2.stdout.indexOf(IGNORE_LINE)<0,'short form (second): must not carry the ignore-file line again');
check(logOf(run1).filter(function(e){return e.event==='gitignore.printed';}).length===1,'log: gitignore.printed exactly once');
check(!/\.gitignore/.test(read(path.join(run1,'record.md'))),'record.md: carries no ignore-file line (it is said in the terminal once)');

// After an insight: the vault is written, and git still sees the ignore file alone.
fs.mkdirSync(path.join(repo,'combat-writing','inbox'),{recursive:true});
fs.writeFileSync(path.join(repo,'combat-writing','inbox','i.insight.md'),'Lead with the ask.\n');
var ins=node('champion.js',['--run',run1,'--kind','insight','--file','combat-writing/inbox/i.insight.md'],repo);
check(ins.status===0&&fs.existsSync(path.join(repo,'combat-writing','insight-vault.md')),'champion insight: exit '+ins.status+' '+ins.stderr);
if(git)check(JSON.stringify(status(repo))==='["?? combat-writing/.gitignore"]','git status after an insight: must show the ignore file only; got '+JSON.stringify(status(repo)));

// A second run writes nothing new.
var st=fs.statSync(ignoreFile);
var r2=node('new-run.js',['--draft','draft.md','--name','second','--stage','sparring','--model','Test Model'],repo);
check(r2.status===0,'new-run (second): exit '+r2.status+' '+r2.stderr);
var run2=r2.stdout.trim();
var st2=fs.statSync(ignoreFile);
check(read(ignoreFile)===FILE_TEXT&&st2.mtimeMs===st.mtimeMs,'second run: the ignore file must be untouched');
check(!logOf(run2).some(function(e){return /^gitignore\./.test(e.event);}),'second run: its log must hold no gitignore line');
var s3=node('render-record.js',['--run',run2,'--short'],repo);
check(s3.status===0&&s3.stdout.indexOf(IGNORE_LINE)<0,'second run: its short form must carry no ignore-file line');
if(git)check(JSON.stringify(status(repo))==='["?? combat-writing/.gitignore"]','git status after the second run: unchanged; got '+JSON.stringify(status(repo)));

// One # taken off shares that one thing and nothing else (issue 263), in a temporary repository with invented
// files in every place the plugin writes; with none taken off, git sees the ignore file alone.
var PLACES={'brief.md':['combat-writing/brief.md'],'briefs/':['combat-writing/briefs/cold-email.md','combat-writing/briefs/memo.md'],'insight-vault.md':['combat-writing/insight-vault.md'],'seats.json':['combat-writing/seats.json'],'picker.json':['combat-writing/picker.json']};
var OTHERS=['combat-writing/runs/2026-01-01-0000-x/log.jsonl','combat-writing/runs/2026-01-01-0000-x/rounds/01-sparring/seat-1.answer.md','combat-writing/inbox/x.paste.md','combat-writing/inbox/x.brief.md'];
function shareRepo(uncomment){
  var d=fs.mkdtempSync(path.join(os.tmpdir(),'cw-gitignore-share-'));
  cp.spawnSync('git',['init','-q'],{cwd:d});
  Object.keys(PLACES).forEach(function(k){ PLACES[k].forEach(function(f){ fs.mkdirSync(path.dirname(path.join(d,f)),{recursive:true}); fs.writeFileSync(path.join(d,f),'invented\n'); }); });
  OTHERS.forEach(function(f){ fs.mkdirSync(path.dirname(path.join(d,f)),{recursive:true}); fs.writeFileSync(path.join(d,f),'invented\n'); });
  var text=FILE_TEXT; if(uncomment)text=text.replace('\n#!/'+uncomment+'\n','\n!/'+uncomment+'\n');
  fs.writeFileSync(path.join(d,'combat-writing','.gitignore'),text);
  var s=status(d); fs.rmSync(d,{recursive:true,force:true}); return s;
}
if(git){
  check(JSON.stringify(shareRepo(null))==='["?? combat-writing/.gitignore"]','share: with no # taken off, git must see the ignore file alone; got '+JSON.stringify(shareRepo(null)));
  SHARES.forEach(function(s){
    var want=['?? combat-writing/.gitignore'].concat(PLACES[s[0]].map(function(f){return '?? '+f;})).sort();
    var got=shareRepo(s[0]);
    check(JSON.stringify(got)===JSON.stringify(want),'share '+s[0]+': taking its # off must let git see it and nothing else; got '+JSON.stringify(got));
  });
  // The limit the pages name: a file committed before the ignore file stays tracked.
  var lim=fs.mkdtempSync(path.join(os.tmpdir(),'cw-gitignore-limit-'));
  cp.spawnSync('git',['init','-q'],{cwd:lim});
  fs.mkdirSync(path.join(lim,'combat-writing'),{recursive:true});
  fs.writeFileSync(path.join(lim,'combat-writing','brief.md'),'invented\n');
  cp.spawnSync('git',['add','-A'],{cwd:lim}); cp.spawnSync('git',['-c','user.name=fixture','-c','user.email=fixture@example.invalid','commit','-q','-m','fixture'],{cwd:lim});
  fs.writeFileSync(path.join(lim,'combat-writing','.gitignore'),FILE_TEXT);
  fs.writeFileSync(path.join(lim,'combat-writing','brief.md'),'invented, changed\n');
  var ls=status(lim); fs.rmSync(lim,{recursive:true,force:true});
  check(JSON.stringify(ls)==='[" M combat-writing/brief.md","?? combat-writing/.gitignore"]','limit: a file committed before the ignore file must stay tracked; got '+JSON.stringify(ls));
}
check(SHARES.every(function(s){return FILE.indexOf('#!/'+s[0])>0;})&&!FILE.some(function(l){return /runs|inbox/.test(l);}),'gitignore: five share lines, and none for runs/ or inbox/');

// A file already there is kept.
var kept=project('kept');
if(git)cp.spawnSync('git',['init','-q'],{cwd:kept}); else fs.mkdirSync(path.join(kept,'.git'));
fs.mkdirSync(path.join(kept,'combat-writing'),{recursive:true});
var mine='# mine\nruns/\n';
fs.writeFileSync(path.join(kept,'combat-writing','.gitignore'),mine);
var rk=node('new-run.js',['--draft','draft.md','--name','kept','--stage','battle','--model','Test Model'],kept);
check(rk.status===0&&read(path.join(kept,'combat-writing','.gitignore'))===mine,'kept: a file already there must be byte-identical after the run');
check(!logOf(rk.stdout.trim()).some(function(e){return e.event==='gitignore.written';}),'kept: no gitignore.written line');
check(node('render-record.js',['--run',rk.stdout.trim(),'--short'],kept).stdout.indexOf(IGNORE_LINE)<0,'kept: the short form must not claim a write');

// A link already there is kept too, one that points at nothing included: the file is made only
// where no entry of any kind stands, and nothing is written through a link.
var linked=project('linked');
if(git)cp.spawnSync('git',['init','-q'],{cwd:linked}); else fs.mkdirSync(path.join(linked,'.git'));
fs.mkdirSync(path.join(linked,'combat-writing'),{recursive:true});
var target=path.join(linked,'target-of-the-link.txt');
fs.symlinkSync(target,path.join(linked,'combat-writing','.gitignore'));
var rl=node('new-run.js',['--draft','draft.md','--name','linked','--stage','battle','--model','Test Model'],linked);
check(rl.status===0,'linked: the run must still be made: '+rl.stderr.slice(0,200));
check(!fs.existsSync(target),'linked: a link that points at nothing must not be written through');
check(fs.lstatSync(path.join(linked,'combat-writing','.gitignore')).isSymbolicLink(),'linked: the link must stay as it was');
check(rl.status===0&&!logOf(rl.stdout.trim()).some(function(e){return e.event==='gitignore.written';}),'linked: no gitignore.written line');

// Outside a repository: nothing.
var none=project('none');
var lib=require(path.join(scripts,'lib.js'));
if(lib.inGitRepo(none))console.log('note: the temporary folder sits inside a git repository; the outside-a-repository checks were skipped here');
else{
  var rn=node('new-run.js',['--draft','draft.md','--name','none','--stage','sparring','--model','Test Model'],none);
  check(rn.status===0&&!fs.existsSync(path.join(none,'combat-writing','.gitignore')),'outside a repository: no ignore file may be written');
  check(!logOf(rn.stdout.trim()).some(function(e){return /^gitignore\./.test(e.event);}),'outside a repository: no gitignore line in the log');
}
check(lib.GITIGNORE_LINE===IGNORE_LINE,'lib: the ignore-file line must say what is kept out of git and that the lines to share any of it are in the file, got '+lib.GITIGNORE_LINE);
check(lib.inGitRepo(root)===true&&JSON.stringify(lib.GITIGNORE_LINES)===JSON.stringify(FILE),'lib: inGitRepo finds this repository and the file\'s lines are the folder out, the file in and the five share lines');

// The text: one wording for the first-run sentence, the share rule and the limit, in two places (issue 263).
var FIRST='On the first run inside a git repository, the plugin writes `combat-writing/.gitignore`, which keeps the whole `combat-writing/` folder out of git, and says so once in the result; a file already there is never overwritten.';
var RULE='To share one thing in git, the project\'s brief, the briefs saved by name, the vault or one of the two settings files, take the `#` off its line in that file; `runs/` and `inbox/` have no such line.';
var LIMIT='An ignore file does not take a file out of git that is already committed.';
// Issue 270: the two READMEs were cut to short pages and the rule moved, in the same words, to the map page, under
// "What is written where"; each README names the ignore file's place or points at the map.
[['help',path.join(plugin,'skills','help','SKILL.md')],['plugin map',path.join(root,'docs','plugin-map.md')]].forEach(function(p){
  var t=read(p[1]);
  check(t.indexOf(RULE)>=0,p[0]+': must carry the share rule in its one wording');
  check(t.indexOf(FIRST)>=0,p[0]+': must carry the first-run sentence in its one wording');
  check(t.indexOf(LIMIT)>=0,p[0]+': must carry the limit in its one wording');
});
[['plugin README',path.join(plugin,'README.md')],['repository README',path.join(root,'README.md')]].forEach(function(p){
  check(/docs\/plugin-map\.md/.test(read(p[1])),p[0]+': must point at the map page, where the gitignore rule stands');
});
check(/`combat-writing\/\.gitignore`/.test(read(path.join(plugin,'README.md'))),'plugin README: must name the ignore file among the files written');
// No page says any more that the briefs, the vault or the settings ride with the project in git (issue 263).
[path.join(root,'README.md'),path.join(plugin,'README.md'),path.join(root,'docs','plugin-map.md'),path.join(root,'PRIVACY.md'),path.join(root,'CLAUDE.md')].concat(fs.readdirSync(path.join(plugin,'skills')).map(function(s){return path.join(plugin,'skills',s,'SKILL.md');})).concat(['lib.js','new-run.js'].map(function(n){return path.join(scripts,n);})).forEach(function(p){
  var t=read(p);
  check(!/rides? with the project|stays with the project|`, two lines, written by|never `combat-writing\/`|with exactly two lines|with two lines, runs\/ and inbox\//.test(t),path.relative(root,p)+': must not say the briefs, the vault or the settings ride with the project in git, or that the file holds two lines');
});
// The source: no command run.
['new-run.js','lib.js'].forEach(function(n){ check(!/require\(['"]child_process['"]\)/.test(read(path.join(scripts,n))),n+': must run no command'); });

// The kept-brief line says of git only what holds in every project (the outside rating of b79292d). The line a run
// prints once when a brief becomes the project's ended "Git leaves it out until you take the # off its line in
// combat-writing/.gitignore; an older two-line file lets it in.", a fact about every project; the plugin knows it only
// of the file it writes now, and an ignore file already there is kept and never read. With a file of other rules, an
// empty one, or the brief already committed, git did not leave the brief out. THE RULE: the sentence carries its
// conditions, names the file by what it is and not by who wrote it, and no file is read to print it.
//   - The sentence: its first half as it was, and the end word for word.
//   - Each clause held to what git does, with the real scripts and real git, in nine states of the ignore file. The
//     file the plugin now writes, written by this run or kept from an earlier one: git ignores the brief. Its line
//     with the # taken off: git sees the brief, as the person chose. Any other ignore file (other rules, the older
//     two-line file, an empty file, the plugin's file with its first rule deleted): git sees the brief. The brief
//     already committed: git shows it changed. No repository: no ignore file is written.
//   - In every state the run prints the same sentence, the constant: it is chosen by nothing the run reads.
(function(){
  var lib=require(path.join(scripts,'lib.js')), LINE=lib.PROJECT_BRIEF_KEPT_LINE;
  var HEAD='This brief is now the project\'s (combat-writing/brief.md): every new run here uses it until you type a new one with brief:, and brief update: adds a line to it. ';
  var END='Git leaves it out when combat-writing/.gitignore is the file the plugin now writes, until you take the # off its line there; any other ignore file, the older two-line file among them, may let it in, and a file git already tracks stays tracked.';
  check(LINE===HEAD+END,'the kept-brief line: its first half as it was and its end word for word; got '+JSON.stringify(LINE));
  if(!git){ console.log('note: git not on PATH; the nine states of the ignore file were not run here (CI runs them)'); return; }
  function g(cwd,a){ return cp.spawnSync('git',a,{cwd:cwd,encoding:'utf8'}); }
  var made=[];
  function state(name,prep,inRepo){
    var p=project('kept-'+name), cw=path.join(p,'combat-writing'); made.push(p);
    if(inRepo!==false)g(p,['init','-q']);
    if(prep){ fs.mkdirSync(cw,{recursive:true}); prep(p,cw); }
    var r=node('new-run.js',['--draft','draft.md','--brief','brief.md','--name','s','--stage','strategy','--model','Test Model'],p);
    var printed=r.status===0?node('render-record.js',['--run',r.stdout.trim(),'--short'],p).stdout.split('\n').filter(function(l){ return l.indexOf('This brief is now the project')===0; }):[];
    check(r.status===0&&printed.length===1&&printed[0]===LINE,name+': the run must print the one kept-brief line, the same in every state; got exit '+r.status+' '+JSON.stringify(printed));
    return {dir:p,ignored:inRepo===false?null:g(p,['check-ignore','-q','combat-writing/brief.md']).status===0,
      status:inRepo===false?[]:status(p).filter(function(l){ return / combat-writing\/brief\.md$/.test(l); })};
  }
  var s;
  s=state('written-now',null);
  check(s.ignored===true&&read(path.join(s.dir,'combat-writing','.gitignore'))===FILE_TEXT,'the file the plugin now writes, written by this run: git must ignore the brief');
  s=state('own-kept',function(p,cw){ fs.writeFileSync(path.join(cw,'.gitignore'),FILE_TEXT); });
  check(s.ignored===true,'the file the plugin now writes, kept from an earlier run: git must ignore the brief');
  s=state('own-shared',function(p,cw){ fs.writeFileSync(path.join(cw,'.gitignore'),FILE_TEXT.replace('#!/brief.md','!/brief.md')); });
  check(s.ignored===false,'the # taken off the brief\'s line: git must see the brief, as the person chose');
  [['other-rules','/runs/\n/inbox/\n*.log\n'],['two-line','runs/\ninbox/\n'],['empty',''],['own-first-rule-deleted',FILE_TEXT.replace('/*\n','')]].forEach(function(o){
    check(o[1]!==FILE_TEXT,'the ground ('+o[0]+'): the file must differ from the one the plugin writes');
    var x=state(o[0],function(p,cw){ fs.writeFileSync(path.join(cw,'.gitignore'),o[1]); });
    check(x.ignored===false&&read(path.join(x.dir,'combat-writing','.gitignore'))===o[1],'any other ignore file ('+o[0]+'): it is kept as it was and git sees the brief, which is why the sentence says it may let it in');
  });
  s=state('committed',function(p,cw){ fs.writeFileSync(path.join(cw,'.gitignore'),FILE_TEXT); fs.writeFileSync(path.join(cw,'brief.md'),'An older brief.\n'); g(p,['add','-f','combat-writing/brief.md','combat-writing/.gitignore']); g(p,['-c','user.name=fixture','-c','user.email=fixture@example.invalid','commit','-q','-m','fixture']); });
  check(s.status.length===1&&/^ ?M /.test(s.status[0]),'the brief already committed: git must show it changed under the plugin\'s own file, which is why the sentence says a tracked file stays tracked; got '+JSON.stringify(s.status));
  s=state('no-repository',null,false);
  check(!fs.existsSync(path.join(s.dir,'combat-writing','.gitignore')),'no repository: no ignore file is written, and the sentence\'s condition is not met');
  made.forEach(function(d){ fs.rmSync(d,{recursive:true,force:true}); });
})();


[repo,kept,linked,none].forEach(function(d){ fs.rmSync(d,{recursive:true,force:true}); });
failures.forEach(function(f){console.log('FAIL '+f);});
console.log((failures.length?'gitignore_check: '+failures.length+' failure(s), ':'gitignore_check: all passed, ')+passes+' checks');
process.exit(failures.length?1:0);
