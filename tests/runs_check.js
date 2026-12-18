// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// runs_check.js: open runs, and the way back (Part 85, 2026-10-31). Asked for by the
// founder: a clear way to return to a run not finished, whatever the piece, and to start fresh on
// a new one at any time; and he asked whether publishing or sending makes a run complete.
//
// What it pins, with the REAL scripts in a temporary project:
//   - runs.js lists every run newest first, one line each: the id, the brief by name (default, or
//     none), the reader's first words, the last round or "no round", the drafts, and OPEN or
//     SHIPPED <date> once champion.js froze a canon; then the closing line; with no run, one line.
//   - runs.js --pick [N] (issue 186): the N open runs touched last, any stage, as JSON for the
//     picker, ordered by the latest ts in each run's log (an older run worked later sorts first),
//     each with its stage (sparring, battle, none) and the listing line as its description;
//     shipped runs absent; [] on an empty project; it writes and logs nothing.
//   - runs.js --match <word>: one match prints the folder alone (exit 0); several print the count
//     and their lines (exit 3); none prints "No run matches" and the listing (exit 1); the match is
//     case-insensitive on the id; it writes and logs nothing.
//   - lib.runSlug, lib.thisRunLine, lib.runSummary, lib.matchRuns.
//   - Every text Next line names the run and the line to leave it: render-record.js --next on a run
//     with rounds and on one without, record.md's Next line, and the state's next_line and run.slug.
//   - The skills: skills/runs/SKILL.md exists with its frontmatter and runs runs.js; the battle,
//     sparring and champion skills read `run:` as a folder or a word; the help has "Returning and
//     starting fresh", the command and the topic; the rules skill, both READMEs and CLAUDE.md name
//     the seventh command and the runs script.
//   - runs.js --pick names a run left after a debate as the sparring stage and one left after the
//     final reads as the battle stage, so every stage is one the runs skill names (the Fable read of
//     34597fd, finding 6).
//
// Run from the repo root:   node tests/runs_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var root=path.join(__dirname,'..');
var plugin=path.join(root,'plugins','combat-writing');
var scripts=path.join(plugin,'scripts');
var lib=require(path.join(scripts,'lib.js'));
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function read(p){ return fs.readFileSync(p,'utf8'); }
// The value a YAML reader takes from one line of a skill's header: the quotes dropped, an escape read.
function headerValue(text,key){
  var m=new RegExp('^'+key+': (.*)$','m').exec(text.split('\n---')[0]); if(!m)return null;
  var v=m[1].trim();
  if(/^".*"$/.test(v)){ try{ return JSON.parse(v); }catch(e){ return null; } }
  if(/^'.*'$/.test(v))return v.slice(1,-1).replace(/''/g,"'");
  return v;
}
function skill(name){ return read(path.join(plugin,'skills',name,'SKILL.md')); }
var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-runs-'));
function node(script,args,cwd){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:cwd||proj,encoding:'utf8'}); }

// An empty project.
var e=node('runs.js',[]);
check(e.status===0&&e.stdout==='No run yet. Paste a draft with battle: or sparring: to start one.\n','runs.js with no run: one line, got '+JSON.stringify(e.stdout));

fs.writeFileSync(path.join(proj,'draft.md'),'Hi,\n\nA draft.\n');
fs.writeFileSync(path.join(proj,'cold.md'),'Cold email rules.\n');
fs.writeFileSync(path.join(proj,'reader.md'),'The prospect, a founder of a warehouse firm, whose June post the draft answers in one line.\n');
var r1=node('new-run.js',['--draft','draft.md','--brief','cold.md','--brief-name','cold-email','--reader','reader.md','--name','First Piece','--stage','battle','--model','Test Model']);
var run1=r1.stdout.trim();
var r2=node('new-run.js',['--draft','draft.md','--name','second','--stage','sparring','--model','Test Model']);
var run2=r2.stdout.trim();
check(r1.status===0&&r2.status===0,'two runs made');
// Round and ship the second.
node('packet.js',['--rate','--run',run2,'--round','01-sparring','--seat','seat-1']);
fs.writeFileSync(path.join(run2,'rounds','01-sparring','seat-1.answer.md'),'RATING: 8/10\nShips as is.\n');
fs.writeFileSync(path.join(proj,'ship.md'),'email to the board\n');
var sh=node('champion.js',['--run',run2,'--kind','shipped','--file','ship.md','--at','2026-10-31T12:00:00Z']);
check(sh.status===0&&fs.existsSync(path.join(run2,'canon.md')),'the second run is shipped: '+sh.stderr);
node('add-draft.js',['--run',run1,'--file','draft.md','--stage','battle']);

// 1. lib.
check(lib.runSlug('2026-10-31-2303-first-piece')==='first-piece'&&lib.runSlug('odd')==='odd','lib.runSlug: the id after its date and time');
check(lib.thisRunLine('2026-10-31-2303-first-piece')===' This run: 2026-10-31-2303-first-piece (run: first-piece returns to it). A new piece: paste it with battle: or sparring:.'&&lib.thisRunLine(null)==='','lib.thisRunLine: the sentence, empty with no id');
var s1=lib.runSummary(run1), s2=lib.runSummary(run2);
check(s1.id===path.basename(run1)&&s1.slug==='first-piece'&&s1.brief==='cold-email'&&s1.brief_name==='cold-email'&&/^The prospect, a founder of a warehouse firm/.test(s1.reader)&&s1.last_round===null&&s1.rounds===0&&s1.drafts===2&&s1.shipped===false&&s1.shipped_date===null,'runSummary of the open run: '+JSON.stringify(s1));
check(s2.brief==='none'&&s2.reader===null&&s2.last_round==='01-sparring'&&s2.drafts===1&&s2.shipped===true&&s2.shipped_date==='2026-10-31'&&s2.canon==='canon.md','runSummary of the shipped run: '+JSON.stringify(s2));
check(lib.runsLine(s1)===s1.id+' · brief: cold-email · reader: '+s1.reader+' · no round · 2 drafts · OPEN','lib.runsLine on the open run: '+lib.runsLine(s1));
check(lib.runsLine(s2)===s2.id+' · brief: none · reader: none · last round 01-sparring · 1 draft · SHIPPED 2026-10-31','lib.runsLine on the shipped run: '+lib.runsLine(s2));
check(lib.matchRuns(proj,'FIRST').length===1&&lib.matchRuns(proj,'2026').length===2&&lib.matchRuns(proj,'zzz').length===0&&lib.matchRuns(proj,'').length===0,'lib.matchRuns: case-insensitive on the id, nothing on an empty word');

// 2. runs.js.
var l=node('runs.js',[]);
var lines=l.stdout.trim().split('\n');
check(l.status===0&&lines.length===3&&lines[0]===lib.runsLine(s2)&&lines[1]===lib.runsLine(s1),'runs.js: newest first, one line each: '+l.stdout);
check(/^run: <word> on any stage command returns to a run \(a word of its id\); a new piece: paste it with battle: or sparring:\. A run is OPEN until \/cw:champion shipped freezes its canon\.$/.test(lines[2]),'runs.js: the closing line');
var m1=node('runs.js',['--match','first']);
check(m1.status===0&&m1.stdout===run1+'\n','runs.js --match one: the folder alone, exit 0: '+m1.stdout);
var m2=node('runs.js',['--match','2026']);
check(m2.status===3&&/^2 runs match 2026:\n/.test(m2.stdout)&&m2.stdout.indexOf(lib.runsLine(s2))>0&&m2.stdout.indexOf(lib.runsLine(s1))>0,'runs.js --match several: the count and the lines, exit 3: '+m2.stdout);
var m0=node('runs.js',['--match','zzz']);
check(m0.status===1&&/^No run matches zzz\.\n/.test(m0.stdout)&&m0.stdout.indexOf(lib.runsLine(s1))>0,'runs.js --match none: the line and the listing, exit 1');
check(node('runs.js',['--match']).status===2,'runs.js --match with no word is refused');
var before=read(path.join(run1,'log.jsonl')); node('runs.js',[]); node('runs.js',['--match','first']);
check(read(path.join(run1,'log.jsonl'))===before,'runs.js logs nothing');
var other=fs.mkdtempSync(path.join(os.tmpdir(),'cw-runs-root-'));
check(node('runs.js',['--root',proj],other).stdout===l.stdout,'runs.js --root reads another project');
fs.rmSync(other,{recursive:true,force:true});

// 2b. runs.js --pick (issue 186): the runs touched last, any stage, for the picker.
var r3=node('new-run.js',['--draft','draft.md','--name','third','--stage','battle','--model','Test Model']);
var run3=r3.stdout.trim();
node('packet.js',['--run',run3,'--round','01-battle','--seat','seat-1']);
var r4=node('new-run.js',['--draft','draft.md','--name','fourth','--stage','sparring','--model','Test Model']);
var run4=r4.stdout.trim();
node('packet.js',['--rate','--run',run4,'--round','01-sparring','--seat','seat-1']);
var pk=node('runs.js',['--pick']);
var picked=JSON.parse(pk.stdout);
check(pk.status===0&&picked.length===3&&picked.every(function(e){return e.id&&e.slug&&e.dir&&e.label===e.slug&&typeof e.description==='string'&&e.stage&&e.active;}),'runs.js --pick: a JSON array of the open runs with id, slug, dir, label, description, stage, active: '+pk.stdout);
check(picked.map(function(e){return e.id;}).indexOf(path.basename(run2))<0,'runs.js --pick leaves the shipped run out');
check(picked[0].id===path.basename(run4)&&picked[0].stage==='sparring'&&picked[1].id===path.basename(run3)&&picked[1].stage==='battle'&&picked[2].id===path.basename(run1)&&picked[2].stage==='none','runs.js --pick: by last activity, the stage from the last round or none: '+picked.map(function(e){return e.slug+':'+e.stage;}).join(' '));
check(picked[2].description===lib.runsLine(lib.runSummary(run1)).slice(path.basename(run1).length+3)&&/^brief: cold-email · reader: /.test(picked[2].description),'runs.js --pick: the description is the listing line without the id');
fs.appendFileSync(path.join(run1,'log.jsonl'),JSON.stringify({ts:new Date(Date.now()+60000).toISOString(),event:'reader.set'})+'\n');
var pk2=JSON.parse(node('runs.js',['--pick']).stdout);
check(pk2[0].id===path.basename(run1)&&pk2[0].stage==='none','runs.js --pick: an older run touched later sorts first (activity, not creation): '+pk2.map(function(e){return e.slug;}).join(' '));
var pk1=JSON.parse(node('runs.js',['--pick','2']).stdout);
check(pk1.length===2&&pk1[0].id===path.basename(run1)&&pk1[1].id===path.basename(run4),'runs.js --pick 2: two, the same order');
check(node('runs.js',['--pick','0']).status===2&&node('runs.js',['--pick','x']).status===2,'runs.js --pick with no count is refused');
var emptyRoot=fs.mkdtempSync(path.join(os.tmpdir(),'cw-runs-empty-'));
var pe=node('runs.js',['--pick'],emptyRoot);
check(pe.status===0&&pe.stdout==='[]\n','runs.js --pick on an empty project: [] and exit 0: '+JSON.stringify(pe.stdout));
fs.rmSync(emptyRoot,{recursive:true,force:true});
var before3=read(path.join(run3,'log.jsonl')); node('runs.js',['--pick']);
check(read(path.join(run3,'log.jsonl'))===before3,'runs.js --pick logs nothing');
// The Fable read of 34597fd (finding 6): a run left after a debate or the final reads gave the stage `debate` or `final`, which
// the runs skill has no rule for. A debate is a sparring round and the final reads are battle's, so --pick names those two stages.
fs.mkdirSync(path.join(run4,'rounds','02-debate'),{recursive:true}); fs.mkdirSync(path.join(run3,'rounds','02-final'),{recursive:true});
var pkd=JSON.parse(node('runs.js',['--pick']).stdout), byId={}; pkd.forEach(function(e){byId[e.id]=e;});
check(byId[path.basename(run4)]&&byId[path.basename(run4)].stage==='sparring'&&byId[path.basename(run3)]&&byId[path.basename(run3)].stage==='battle','runs.js --pick: a debate round is the sparring stage and a final round the battle stage: '+pkd.map(function(e){return e.slug+'='+e.stage;}).join(' '));
check(pkd.every(function(e){return ['sparring','battle','none'].indexOf(e.stage)>=0;}),'runs.js --pick: every stage is one the runs skill names');

// 3. The Next line names the run.
var n2=node('render-record.js',['--run',run2,'--next']);
check(n2.status===0&&n2.stdout.trim().split('\n').length===1&&/^Next: \/cw:battle fq:/.test(n2.stdout)&&n2.stdout.trim().slice(-lib.thisRunLine(s2.id).trim().length)===lib.thisRunLine(s2.id).trim(),'--next on a run with rounds ends with This run: '+n2.stdout);
var n1=node('render-record.js',['--run',run1,'--next']);
check(n1.status===0&&/^No rounds yet\./.test(n1.stdout)&&n1.stdout.indexOf('This run: '+s1.id+' (run: first-piece returns to it). A new piece: paste it with battle: or sparring:.')>0,'--next on a run with no round ends with This run: '+n1.stdout);
var rec=read(path.join(run2,'record.md'));
check(rec.indexOf('**Next:** /cw:battle fq:')>=0&&rec.indexOf('This run: '+s2.id+' (run: second returns to it).')>0,'record.md: the Next line names the run');
var st=JSON.parse(node('render-state.js',['--run',run2]).stdout);
check(st.run.slug==='second'&&st.next_line===lib.nextLine(st.seats,st.run.id)&&/This run: /.test(st.next_line),'state: run.slug and next_line with the run');
var st1=JSON.parse(node('render-state.js',['--run',run1]).stdout);
check(st1.next_line===st1.no_rounds_line+lib.thisRunLine(st1.run.id),'state on a run with no round: next_line is the no-rounds line plus This run');
// The short form does not carry the Next line (the picker does), so nothing moved there.
check(node('render-record.js',['--run',run2,'--short']).stdout.indexOf('This run:')<0,'the short form carries no This run line (the picker and the text Next line do)');

// 4. The skills and the docs.
var runs=skill('runs'), battle=skill('battle'), sparring=skill('sparring'), champion=skill('champion'), rules=skill('combat-writing'), help=skill('help');
check(runs.split('\n')[0]==='---'&&/^name: runs$/m.test(runs)&&headerValue(runs,'argument-hint')==='[<a word of the run id>]'&&/scripts\/runs\.js$/m.test(runs)&&/scripts\/runs\.js --match <word>/.test(runs)&&/Two or more \(exit 3\)/.test(runs)&&/None \(exit 1\)/.test(runs)&&/Never pick for the person\./.test(runs),'skills/runs/SKILL.md: the frontmatter, both calls, the three outcomes');
[['battle',battle],['sparring',sparring]].forEach(function(p){
  check(/`run: <folder or word>` names the run \(Part 85\): a folder path, or a word of a run id matched by `runs\.js --match <word>`/.test(p[1])&&/argument-hint: .*\[run: <folder or word>\]/.test(p[1]),p[0]+': run: reads a folder or a word, in the bullet and the hint');
});
check(/`run: <folder or word>` names the run \(Part 85: a folder path, or a word of a run id matched by `runs\.js --match <word>`/.test(champion)&&/\[run: <folder or word>\]$/.test(headerValue(champion,'argument-hint')||''),'champion: run: reads a folder or a word');
check(/^## Returning and starting fresh$/m.test(help)&&/Any number of runs stay open at once\./.test(help)&&/a run is open until `\/cw:champion shipped` freezes its canon, and nothing else closes it/.test(help)&&/^- `\/cw:runs` — lists every run in the project/m.test(help)&&/champion, briefs, runs, voices, files/.test(help)&&/that line names the run you are on, the word that returns to it and the line that starts a new piece/.test(help),'help: the section, the command, the topic, the picker sentence');
check(/`\/cw:briefs` and `\/cw:runs` \(each a skill/.test(rules)&&/scripts\/runs\.js \[--match <word>\] \[--pick \[N\]\]/.test(rules)&&/that line names the run it is on, the word that returns to it \(`run: <word>`\) and the line that leaves it \(Part 85\)/.test(rules),'the rules skill: the seventh command, the script row, the Next line');
check(/scripts\/runs\.js --pick$/m.test(runs)&&/AskUserQuestion/.test(runs)&&/`Which run do you want back\? \/cw:help for the full guide\.`/.test(runs)&&/the four open runs touched last, any stage/.test(runs)&&/`Returning to <id>\.`/.test(runs)&&/`battle`, do exactly what `\/cw:battle run: <id>` does bare/.test(runs)&&/`sparring`, exactly what `\/cw:sparring run: <id>` does bare/.test(runs)&&/`none`, exactly what a bare `\/cw:sparring` does on a run strategy made/.test(runs)&&!/"Other"/.test(runs),'the runs skill: --pick, the picker question, the four runs touched last any stage, the pick continues in the run\'s own stage, no extra row named (issue 186)');
check(/then a picker of the four runs you touched last, any stage: arrow, enter, and you are back in it where you left it\./.test(help),'the help: the runs bullet says arrow, enter, any stage (issue 186)');
check(/^- `\/cw:runs` lists every run in the project/m.test(read(path.join(plugin,'README.md')))&&/`\/cw:briefs` and `\/cw:runs`, which list your briefs and your runs/.test(read(path.join(plugin,'README.md'))),'the plugin README names /cw:runs');
var claude=read(path.join(root,'CLAUDE.md')), rulings=read(path.join(root,'RULINGS.md'));
check(/`\/cw:help`, `\/cw:briefs` and `\/cw:runs`;/.test(claude)&&/The seven commands are skills/.test(claude)&&/briefs\.js, runs\.js,/.test(claude)&&new RegExp('^- The Next picker:[^\\n]* Held by: [^\\n]*tests/runs_check\\.js','m').test(claude)&&/The runs and the way back \(Part 85, 2026-10-31/.test(rulings),'CLAUDE.md: the seventh command, the script, and the Next picker bullet names this check (issue 226); RULINGS.md (issue 224): the ruling');
check(/the seven commands/.test(read(path.join(root,'README.md'))),'the root README says seven commands');

// Item 16 (Astra's report on 10d4ea3): two runs made in one minute share the minute in their ids, so the listing sorted
// them by name: zulu, made first, came before alpha. Newest first is by when each run was made.
(function(){
  var p16=fs.mkdtempSync(path.join(os.tmpdir(),'cw-runs16-'));
  fs.writeFileSync(path.join(p16,'d.md'),'Dear board, buy it.\n');
  ['zulu','alpha'].forEach(function(slug){ node('new-run.js',['--root',p16,'--draft',path.join(p16,'d.md'),'--name',slug,'--no-brief'],p16); });
  var ids=lib.listRunSummaries(p16).map(function(x){return x.slug;});
  check(ids.join()==='alpha,zulu','item 16: newest first is by when the run was made, alpha (made last) first; got '+ids.join());
  fs.rmSync(p16,{recursive:true,force:true});
})();
fs.rmSync(proj,{recursive:true,force:true});
failures.forEach(function(f){console.log('FAIL '+f);});
console.log((failures.length?'runs_check: '+failures.length+' failure(s), ':'runs_check: all passed, ')+passes+' checks');
process.exit(failures.length?1:0);
