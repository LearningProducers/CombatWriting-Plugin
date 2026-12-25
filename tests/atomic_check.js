// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// atomic_check.js: two runs never share a folder and two drafts never share a file, and a folder
// handed where a file belongs is refused before anything is written (card 625, the atomic-writes
// items of the second review of 5a75a1c).
//
// What it pins, with the REAL scripts in a temporary project, real processes started together:
//   - add-draft.js, twelve calls on one run at once: twelve drafts, each file holding the bytes of
//     the call that wrote it, and twelve draft.added lines naming twelve different files. The name
//     was chosen by existsSync and then written, so two calls could take one name and the second
//     overwrite the first.
//   - new-run.js, twelve calls at once with one draft name in one minute: twelve run folders, each
//     with one run.created line and its own draft. The folder was chosen by existsSync and then
//     made with a recursive mkdir, so two calls could write into one folder.
//   - a folder given as --brief or --draft to new-run.js is refused, exit 2, before the run folder or
//     the project's brief is written; a folder as --file or --reader to add-draft.js, and a run whose
//     reader.md is a folder, are refused before the draft is written.
//   - champion.js shipped, when another call wrote canon.md after this one listed the run (staged
//     by a preload that hides the canon files from the listing): the other call's canon.md keeps
//     its bytes, this call's canon is canon-2.md, and its champion.shipped line names canon-2.md.
//     The name was chosen by listing and then written, so it could overwrite another's canon.
//   - a draft or a canon is never seen half written (Astra's recheck of 0f0d0dc, P1 1). A name taken
//     by an exclusive open shows the file before its bytes: a write stopped by the file-size limit
//     (EFBIG, under `ulimit -f 8`) left a partial file under the final name, and a writer paused
//     just after its open (a preload) left a 0-byte one another call could read. new-run.js's
//     draft.md, add-draft.js's revision and champion.js's canon: under the limit no partial file
//     stands under a draft or canon name, and during the pause the final name is absent or whole.
//   - the third round of card 625 (Astra's items 6 to 9 and 16):
//     - two reader updates at once (a preload holds one's read of reader.md): each reader.set line
//       carries the hash of the reader it wrote, and reader.md holds one of the two whole (6);
//     - a reader the file-size limit stops, given with a draft: no revision, no draft.added line, no
//       reader and no temp file are left, and the stop is one error line (7);
//     - the project's brief, a named brief and a brief update, each replaced while a run starts (a
//       preload stretches writeFileSync's truncate-then-write): the run inherits a whole brief (8);
//     - new-run.js and add-draft.js with a draft emptied just after its first read (a preload): the
//       bytes saved are the bytes the word check read (9);
//     - outside the six direct cases, a folder where a file belongs and a file given as --root, in
//       brief.js, new-run.js, picker.js, seats.js, briefs.js, runs.js, champion.js and
//       check-answer.js: exit 2, one line saying which it is, nothing written (16).
//   - a symbolic link planted under combat-writing/ is followed by no script (the outside rating of b79292d: a
//     link at combat-writing/brief.md put the file it pointed at into the run's brief, every packet, the record
//     and the board, and left a regular file holding it in the link's place). THE RULE: a script follows no
//     symbolic link at a place it reads or writes through, and ends exit 2 with one line naming the place before
//     it reads or writes anything. Generated: every place (the folder itself, runs/, inbox/, briefs/, the
//     project's brief, the vault, the picks file, the picker file, a saved brief, the three locks; a run folder,
//     its brief, reader, revised draft, log, seats, rounds folder, a round folder, an answer, a packet, its lock,
//     an entry no script names) x where the link points (a file or folder outside the project, one inside it,
//     nothing) x every script and flag form that takes --root or --run. Each must refuse by the place's name,
//     and after all of them the project and the outside folder hold what they held. With the link inside one
//     run, the scripts given another run and the ones that read no run go on as they do with no link. A project
//     reached through a link, and a run kept outside combat-writing/runs/, work as before. And a read of
//     scripts/: a script that takes --root calls lib.plainProject, one that takes --run calls lib.plainRun.
//     Not places, pinned elsewhere: the ignore file (gitignore_check.js) and an inbox hold (inbox_check.js).
//   - a typed file that stands behind the link (the cross-read of 6dca5da). The typed files of the cases above
//     stand outside the project, so they could not see brief.js open its --update file, typed as
//     combat-writing/inbox/typed.md with combat-writing/ a link, before it looked; its line then said nothing
//     was read through the link. A preload records every fs call a script makes on a path through the link.
//     Generated: the place (a folder the typed path passes through, or the typed path itself) x where the link
//     points and what stands there x every script and flag that takes a typed file x the path typed whole or
//     from the project. Each call refuses by the link's name with no call recorded. The recorder is proved
//     first on a project with no link, where each of those calls must be seen at its typed file.
//
// Run from the repo root:   node tests/atomic_check.js
// Exit 0 on pass; exit 1 on any failure, one printed line per failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var root=path.join(__dirname,'..');
var scripts=path.join(root,'plugins','combat-writing','scripts');
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
var tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cw-atomic-'));
var proj=path.join(tmp,'project'); fs.mkdirSync(proj);
function node(script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:proj,encoding:'utf8'}); }
function nodeLater(script,args){
  return new Promise(function(resolve){
    var c=cp.spawn(process.execPath,[path.join(scripts,script)].concat(args),{cwd:proj});
    var out='', err='';
    c.stdout.on('data',function(d){out+=d;}); c.stderr.on('data',function(d){err+=d;});
    c.on('close',function(code){ resolve({status:code,stdout:out,stderr:err}); });
  });
}
var lib=require(path.join(scripts,'lib.js'));
function read(p){ return fs.readFileSync(p,'utf8'); }
function logOf(run){ return read(path.join(run,'log.jsonl')).split('\n').filter(Boolean).map(function(l){return JSON.parse(l);}); }
function tree(dir){ var out=[]; (function walk(d){ fs.readdirSync(d).sort().forEach(function(f){ var p=path.join(d,f); if(fs.statSync(p).isDirectory()){out.push(path.relative(dir,p)+'/');walk(p);} else out.push(path.relative(dir,p)+':'+fs.statSync(p).size); }); })(dir); return out.join('|'); }
var N=12;

async function main(){
  // ---- add-draft.js, twelve at once -----------------------------------------------------------
  fs.writeFileSync(path.join(proj,'first.md'),'Dear board, buy the company. The ask lands in the first line.\n');
  var run=node('new-run.js',['--draft','first.md','--name','atomic-drafts','--model','Test Model']).stdout.trim();
  check(!!run&&fs.existsSync(path.join(run,'draft.md')),'setup: new-run.js made no run');
  var files=[];
  for(var i=0;i<N;i++){ var f=path.join(proj,'rev-'+i+'.md'); fs.writeFileSync(f,'Dear board, revision '+i+' of the letter. The ask lands in line one.\n'); files.push(f); }
  var adds=await Promise.all(files.map(function(f){ return nodeLater('add-draft.js',['--run',run,'--file',f]); }));
  check(adds.every(function(r){return r.status===0;}),'add-draft.js at once: every call should exit 0, got '+adds.map(function(r){return r.status;}).join());
  var names=adds.map(function(r){return r.stdout.trim();});
  var unique=names.filter(function(n,k){return names.indexOf(n)===k;});
  check(unique.length===N,'add-draft.js at once: twelve calls should print twelve different files, got '+names.join(' '));
  var drafts=fs.readdirSync(run).filter(function(f){return /^draft-\d+\.md$/.test(f);});
  check(drafts.length===N,'add-draft.js at once: the run should hold twelve revisions beside draft.md, got '+drafts.length+' ('+drafts.join(' ')+')');
  var held=files.map(function(f,k){ var n=names[k]; return n&&fs.existsSync(path.join(run,n))&&read(path.join(run,n))===read(f); });
  check(held.every(Boolean),'add-draft.js at once: each file a call printed must hold that call\'s bytes; overwritten: '+names.filter(function(n,k){return !held[k];}).join(' '));
  var added=logOf(run).filter(function(e){return e.event==='draft.added'&&!e.first;}).map(function(e){return e.file;});
  check(added.length===N&&added.filter(function(n,k){return added.indexOf(n)===k;}).length===N,'add-draft.js at once: twelve draft.added lines naming twelve files, got '+added.join(' '));

  // ---- new-run.js, twelve at once ---------------------------------------------------------------
  var same=path.join(proj,'same.md'); fs.writeFileSync(same,'Dear board, one draft name for every run. The ask lands.\n');
  var made=await Promise.all(Array.from({length:N},function(){ return nodeLater('new-run.js',['--draft','same.md','--name','atomic-runs','--model','Test Model']); }));
  check(made.every(function(r){return r.status===0;}),'new-run.js at once: every call should exit 0, got '+made.map(function(r){return r.status+' '+r.stderr.trim();}).join(' | '));
  var runs=made.map(function(r){return r.stdout.trim();});
  check(runs.filter(function(n,k){return n&&runs.indexOf(n)===k;}).length===N,'new-run.js at once: twelve calls should print twelve folders, got '+runs.map(function(r){return path.basename(r);}).join(' '));
  var created=runs.map(function(r){ try{ return logOf(r).filter(function(e){return e.event==='run.created';}).length; }catch(e){ return -1; } });
  check(created.every(function(c){return c===1;}),'new-run.js at once: each folder should hold one run.created line, got '+created.join());

  // ---- a folder where a file belongs ------------------------------------------------------------
  var aFolder=path.join(proj,'a-folder'); fs.mkdirSync(aFolder);
  var runsDir=path.join(proj,'combat-writing','runs');
  var before=tree(path.join(proj,'combat-writing'));
  var r=node('new-run.js',['--draft','same.md','--brief','a-folder','--name','atomic-folder','--model','Test Model']);
  check(r.status===2&&/^error: /.test(r.stderr)&&/folder/.test(r.stderr),'new-run.js --brief <folder>: expected exit 2 naming the folder, got '+r.status+' '+JSON.stringify(r.stderr.trim().slice(0,200)));
  check(tree(path.join(proj,'combat-writing'))===before,'new-run.js --brief <folder>: nothing may be written, the project changed: '+fs.readdirSync(runsDir).filter(function(d){return /atomic-folder/.test(d);}).join(' '));
  r=node('new-run.js',['--draft','a-folder','--name','atomic-folder','--model','Test Model']);
  check(r.status===2&&/^error: /.test(r.stderr)&&/folder/.test(r.stderr)&&tree(path.join(proj,'combat-writing'))===before,'new-run.js --draft <folder>: expected exit 2 naming the folder and nothing written, got '+r.status+' '+JSON.stringify(r.stderr.trim().slice(0,200)));
  before=tree(run);
  r=node('add-draft.js',['--run',run,'--file','a-folder']);
  check(r.status===2&&/^error: /.test(r.stderr)&&/folder/.test(r.stderr)&&tree(run)===before,'add-draft.js --file <folder>: expected exit 2 naming the folder and nothing written, got '+r.status+' '+JSON.stringify(r.stderr.trim().slice(0,200)));
  r=node('add-draft.js',['--run',run,'--reader','a-folder']);
  check(r.status===2&&/^error: /.test(r.stderr)&&/folder/.test(r.stderr)&&tree(run)===before,'add-draft.js --reader <folder>: expected exit 2 naming the folder and nothing written, got '+r.status+' '+JSON.stringify(r.stderr.trim().slice(0,200)));
  fs.mkdirSync(path.join(run,'reader.md'));
  fs.writeFileSync(path.join(proj,'reader.txt'),'The board chair, who reads on a phone.\n');
  before=tree(run);
  r=node('add-draft.js',['--run',run,'--file',files[0],'--reader','reader.txt']);
  check(r.status===2&&/^error: /.test(r.stderr)&&/reader\.md/.test(r.stderr)&&tree(run)===before,'add-draft.js on a run whose reader.md is a folder: expected exit 2 naming reader.md and no draft written, got '+r.status+' '+JSON.stringify(r.stderr.trim().slice(0,200))+(tree(run)===before?'':' and the run changed'));

  // Astra's item 16: the same refusal outside the six direct cases. A folder where a file belongs, and a file
  // where a folder belongs (--root), is one line, exit 2, naming what it is, and nothing is written; a lister
  // given a file as its root says so instead of "nothing yet".
  var aFile=path.join(proj,'a-file'); fs.writeFileSync(aFile,'not a folder\n');
  fs.writeFileSync(path.join(proj,'upd.md'),'The vote is on Friday.\n');
  fs.writeFileSync(path.join(proj,'shiplink.md'),'https://example.com/letter\n');
  var cwTree=function(){ return tree(path.join(proj,'combat-writing')); };
  [['brief.js',['--update','a-folder'],/folder, not a file/],
   ['brief.js',['--update','upd.md','--root','a-file'],/file, not a folder/],
   ['new-run.js',['--draft','same.md','--root','a-file','--model','Test Model'],/file, not a folder/],
   ['picker.js',['--off','--root','a-file'],/file, not a folder/],
   ['seats.js',['--set','seat-2','Some Model','--root','a-file'],/file, not a folder/],
   ['briefs.js',['--root','a-file'],/file, not a folder/],
   ['runs.js',['--root','a-file'],/file, not a folder/],
   ['champion.js',['--run',run,'--kind','result','--file','a-folder'],/folder, not a file/],
   ['champion.js',['--run',run,'--kind','shipped','--file','shiplink.md','--page','a-folder'],/folder, not a file/],
   ['check-answer.js',[aFolder,'--run',run],/folder, not a file/]].forEach(function(c){
    var cwBefore=cwTree(), fileBefore=read(aFile);
    var r=node(c[0],c[1]), lines=String(r.stderr).trim().split('\n');
    check(r.status===2&&lines.length===1&&/^error: /.test(lines[0])&&c[2].test(lines[0])&&cwTree()===cwBefore&&fs.statSync(aFile).isFile()&&read(aFile)===fileBefore,c[0]+' '+c[1].join(' ').replace(proj,'<proj>').replace(run,'<run>')+': expected exit 2, one line saying '+c[2]+', nothing written; got '+r.status+' '+JSON.stringify(lines.slice(0,2).join(' | ').slice(0,160)));
  });

  // ---- champion.js shipped, a canon written by another call after the listing -------------------
  run=node('new-run.js',['--draft','first.md','--name','atomic-canon']).stdout.trim();
  check(!!run&&fs.existsSync(path.join(run,'log.jsonl')),'champion race, the ground: new-run.js should make the run; got '+JSON.stringify(run));
  if(!run||!fs.existsSync(path.join(run,'log.jsonl')))return;
  var other='Another call froze these bytes first.\n';
  fs.writeFileSync(path.join(run,'canon.md'),other);
  var hide=path.join(tmp,'hide-canons.js');
  fs.writeFileSync(hide,"var fs=require('fs'),real=fs.readdirSync;fs.readdirSync=function(p){var out=real.apply(fs,arguments);return String(p)===process.env.CW_HIDE_IN?out.filter(function(f){return !/^canon(-\\d+)?\\.md$/.test(typeof f==='string'?f:f.name);}):out;};\n");
  fs.writeFileSync(path.join(proj,'ship.md'),'email to the board\n');
  var sh=cp.spawnSync(process.execPath,['-r',hide,path.join(scripts,'champion.js'),'--run',run,'--kind','shipped','--file','ship.md'],{cwd:proj,encoding:'utf8',env:Object.assign({},process.env,{CW_HIDE_IN:run})});
  var shipped=logOf(run).filter(function(e){return e.event==='champion.shipped';}).pop()||{};
  check(sh.status===0&&read(path.join(run,'canon.md'))===other,'champion.js shipped after another call wrote canon.md: that canon must keep its bytes; got exit '+sh.status+' '+JSON.stringify(read(path.join(run,'canon.md')).slice(0,60))+' '+sh.stderr.slice(0,200));
  check(fs.existsSync(path.join(run,'canon-2.md'))&&read(path.join(run,'canon-2.md'))===read(path.join(run,'draft.md'))&&shipped.canon==='canon-2.md'&&shipped.canon_new===true,'champion.js shipped after another call wrote canon.md: this call\'s canon is canon-2.md, logged so; got '+JSON.stringify({canon:shipped.canon,isnew:shipped.canon_new}));
}

// A writer stopped part way, and one paused after its open: no draft or canon name ever holds part of its bytes.
async function partial(){
  var big=''; for(var i=0;big.length<20000;i++)big+='Paragraph '+i+' of a long letter to the board, with the ask and the date in it.\n\n';
  fs.writeFileSync(path.join(proj,'big.md'),big);
  var bigLen=Buffer.byteLength(big);
  // The shell sets the file-size limit and runs node on the script. The two paths reach it as environment
  // values the constant command reads, never as part of the command or its arguments.
  function limited(script,args){ return cp.spawnSync('/bin/sh',['-c','ulimit -f 8; exec "$CW_NODE" "$CW_SCRIPT" "$@"','sh'].concat(args),{cwd:proj,encoding:'utf8',env:Object.assign({},process.env,{CW_NODE:process.execPath,CW_SCRIPT:path.join(scripts,script)})}); }
  function partials(dir){ return fs.readdirSync(dir).filter(function(f){ return /^(draft|canon)(-\d+)?\.md$/.test(f)&&fs.statSync(path.join(dir,f)).size!==bigLen&&fs.statSync(path.join(dir,f)).size<bigLen&&read(path.join(dir,f))!==read(path.join(proj,'first.md')); }); }
  var runsDir=path.join(proj,'combat-writing','runs');
  // new-run.js under the limit: no run folder holds a partial draft.md.
  var nr=limited('new-run.js',['--draft','big.md','--name','atomic-efbig']);
  var efRuns=fs.readdirSync(runsDir).filter(function(d){ return /atomic-efbig/.test(d); });
  var nrPartial=efRuns.filter(function(d){ var f=path.join(runsDir,d,'draft.md'); return fs.existsSync(f)&&fs.statSync(f).size<bigLen; });
  check(nr.status!==0&&nrPartial.length===0,'new-run.js stopped by the file-size limit: no draft.md may hold part of the draft; got exit '+nr.status+', partial in '+nrPartial.join(' '));
  // The stop is one line, never a stack trace, and new-run.js leaves no run folder it made for nothing (the
  // cross-read of 30ecf22: a folder holding only rounds/, which the runs list skips).
  function oneLine(r){ var lines=String(r.stderr).trim().split('\n'); return lines.length===1&&/^error: /.test(lines[0])&&/EFBIG/.test(lines[0]); }
  check(oneLine(nr)&&efRuns.length===0,'new-run.js stopped by the file-size limit: one error line naming EFBIG, and no run folder left; got '+JSON.stringify(String(nr.stderr).trim().split('\n').slice(0,2))+', folders '+efRuns.join(' '));
  // add-draft.js under the limit: no revision holds part of the draft.
  var run=node('new-run.js',['--draft','first.md','--name','atomic-partial']).stdout.trim();
  check(!!run&&fs.existsSync(path.join(run,'log.jsonl')),'partial writes, the ground: new-run.js should make the run');
  if(!run||!fs.existsSync(path.join(run,'log.jsonl')))return;
  var ad=limited('add-draft.js',['--run',run,'--file','big.md']);
  check(ad.status!==0&&partials(run).length===0,'add-draft.js stopped by the file-size limit: no revision may hold part of the draft; got exit '+ad.status+', partial '+partials(run).join(' '));
  check(oneLine(ad),'add-draft.js stopped by the file-size limit: one error line naming EFBIG; got '+JSON.stringify(String(ad.stderr).trim().split('\n').slice(0,2)));
  // champion.js under the limit, on a run whose newest draft is the long one: no canon holds part of it.
  check(node('add-draft.js',['--run',run,'--file','big.md']).status===0,'partial writes, the ground: the long revision is added with no limit');
  fs.writeFileSync(path.join(proj,'ship2.md'),'email to the board\n');
  var ch=limited('champion.js',['--run',run,'--kind','shipped','--file','ship2.md']);
  var canonPartial=fs.readdirSync(run).filter(function(f){ return /^canon(-\d+)?\.md$/.test(f)&&fs.statSync(path.join(run,f)).size<bigLen; });
  check(ch.status!==0&&canonPartial.length===0,'champion.js stopped by the file-size limit: no canon may hold part of the draft; got exit '+ch.status+', partial '+canonPartial.join(' '));
  check(oneLine(ch),'champion.js stopped by the file-size limit: one error line naming EFBIG; got '+JSON.stringify(String(ch.stderr).trim().split('\n').slice(0,2)));
  // A reader the limit stops, given with a draft (Astra's item 7): the call adds nothing, neither the revision
  // nor its line nor the reader, and leaves no file of its own behind.
  var draftsBefore=fs.readdirSync(run).filter(function(f){ return /^draft(-\d+)?\.md$/.test(f); }).length;
  var linesBefore=logOf(run).length, readerHad=fs.existsSync(path.join(run,'reader.md'));
  var rl=limited('add-draft.js',['--run',run,'--file','first.md','--reader','big.md']);
  var draftsAfter=fs.readdirSync(run).filter(function(f){ return /^draft(-\d+)?\.md$/.test(f); }).length;
  var leftovers=fs.readdirSync(run).filter(function(f){ return /\.tmp$/.test(f); });
  check(rl.status!==0&&draftsAfter===draftsBefore&&logOf(run).length===linesBefore&&fs.existsSync(path.join(run,'reader.md'))===readerHad&&leftovers.length===0,'add-draft.js with a reader the file-size limit stops: no revision, no log line, no reader and no temp file may be left; got exit '+rl.status+', drafts '+draftsBefore+' to '+draftsAfter+', lines '+linesBefore+' to '+logOf(run).length+', leftovers '+leftovers.join(' '));
  check(oneLine(rl),'add-draft.js with a reader the file-size limit stops: one error line naming EFBIG; got '+JSON.stringify(String(rl.stderr).trim().split('\n').slice(0,2)));
  // A writer paused just after it opens a draft or canon file: while it sleeps, the final name is absent or whole.
  var pause=path.join(tmp,'pause-after-open.js');
  fs.writeFileSync(pause,"var fs=require('fs'),o=fs.openSync,dir=process.env.CW_PAUSE_IN&&fs.realpathSync(process.env.CW_PAUSE_IN);fs.openSync=function(p,f){var fd=o.apply(fs,arguments);if(dir&&String(p).indexOf(dir)===0&&/[wa]/.test(String(f))&&/^\\.?(draft|canon)(-\\d+)?\\.md/.test(require('path').basename(String(p)))){fs.appendFileSync(process.env.CW_PAUSE_LOG,String(p)+'\\n');Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,1500);}return fd;};\n");
  var pauseLog=path.join(tmp,'pauses.log'); fs.writeFileSync(pauseLog,'');
  function pausedOn(){ return read(pauseLog).split('\n').filter(Boolean).length; }
  function paused(script,args,dir){
    return new Promise(function(resolve){
      var c=cp.spawn(process.execPath,['-r',pause,path.join(scripts,script)].concat(args),{cwd:proj,env:Object.assign({},process.env,{CW_PAUSE_IN:dir,CW_PAUSE_LOG:pauseLog})});
      var out=''; c.stdout.on('data',function(d){out+=d;}); c.on('close',function(code){ resolve({status:code,stdout:out}); });
    });
  }
  function seen(dir,re,want){ return fs.readdirSync(dir).filter(function(f){ return re.test(f)&&fs.statSync(path.join(dir,f)).size!==want; }); }
  var wait=function(ms){ return new Promise(function(r){ setTimeout(r,ms); }); };
  var run2=node('new-run.js',['--draft','first.md','--name','atomic-pause']).stdout.trim();
  var firstLen=fs.statSync(path.join(proj,'first.md')).size;
  var pa=paused('add-draft.js',['--run',run2,'--file','big.md'],run2); await wait(700);
  var midAdd=seen(run2,/^draft-\d+\.md$/,bigLen); var ra=await pa;
  var na=pausedOn(); check(na>0,'add-draft.js paused after its open: the stub should have paused it'); check(ra.status===0&&midAdd.length===0,'add-draft.js paused after its open: no revision may be seen with part of its bytes; seen '+midAdd.join(' '));
  var pc=paused('champion.js',['--run',run2,'--kind','shipped','--file','ship2.md'],run2); await wait(700);
  var midCanon=seen(run2,/^canon(-\d+)?\.md$/,bigLen); var rc=await pc;
  var nc=pausedOn(); check(nc>na,'champion.js paused after its open: the stub should have paused it'); check(rc.status===0&&midCanon.length===0&&fs.existsSync(path.join(run2,'canon.md'))&&fs.statSync(path.join(run2,'canon.md')).size===bigLen,'champion.js paused after its open: no canon may be seen with part of its bytes; seen '+midCanon.join(' '));
  var before=fs.readdirSync(runsDir);
  var pn=paused('new-run.js',['--draft','first.md','--name','atomic-pause-run'],runsDir); await wait(700);
  var midRun=fs.readdirSync(runsDir).filter(function(d){ return before.indexOf(d)<0; }).filter(function(d){ var f=path.join(runsDir,d,'draft.md'); return fs.existsSync(f)&&fs.statSync(f).size!==firstLen; });
  var rn=await pn;
  var nn=pausedOn(); check(nn>nc,'new-run.js paused after its open: the stub should have paused it'); check(rn.status===0&&midRun.length===0,'new-run.js paused after its open: no draft.md may be seen with part of its bytes; seen in '+midRun.join(' '));
  // A filesystem with no hard links: link fails with EPERM, and the draft and the canon still land whole, the old name kept.
  var nolink=path.join(tmp,'no-link.js');
  fs.writeFileSync(nolink,"require('fs').linkSync=function(){ var e=new Error('EPERM: operation not permitted, link'); e.code='EPERM'; throw e; };\n");
  var run3=node('new-run.js',['--draft','first.md','--name','atomic-nolink']).stdout.trim();
  var nl=cp.spawnSync(process.execPath,['-r',nolink,path.join(scripts,'add-draft.js'),'--run',run3,'--file','big.md'],{cwd:proj,encoding:'utf8'});
  var nlc=cp.spawnSync(process.execPath,['-r',nolink,path.join(scripts,'champion.js'),'--run',run3,'--kind','shipped','--file','ship2.md'],{cwd:proj,encoding:'utf8'});
  var nl2=cp.spawnSync(process.execPath,['-r',nolink,path.join(scripts,'add-draft.js'),'--run',run3,'--file','big.md'],{cwd:proj,encoding:'utf8'});
  check(nl.status===0&&nl.stdout.trim()==='draft-2.md'&&read(path.join(run3,'draft-2.md'))===big,'no hard links: add-draft.js should still write draft-2.md whole; got exit '+nl.status+' '+nl.stdout.trim()+nl.stderr.trim());
  check(nlc.status===0&&fs.existsSync(path.join(run3,'canon.md'))&&read(path.join(run3,'canon.md'))===big,'no hard links: champion.js should still write canon.md whole; got exit '+nlc.status+' '+nlc.stderr.trim());
  check(nl2.status===0&&nl2.stdout.trim()==='draft-3.md'&&read(path.join(run3,'draft-2.md'))===big,'no hard links: a second revision takes the next name and keeps draft-2.md; got '+nl2.stdout.trim()+nl2.stderr.trim());
  var leftovers=[run2,run3].concat(fs.readdirSync(runsDir).map(function(d){return path.join(runsDir,d);})).filter(function(d){ return fs.statSync(d).isDirectory()&&fs.readdirSync(d).some(function(f){ return /\.tmp$/.test(f); }); });
  check(leftovers.length===0,'no private file is left in a run folder: '+leftovers.join(' '));
}

// A reader update records the reader it wrote (Astra's recheck of 0f0d0dc, item 6). add-draft.js wrote reader.md,
// then read it back to log its hash, so a second call writing between the two logged the other call's hash under
// this call's words and draft. A preload holds the first call's read of reader.md for 1.2 s while a second call
// sets another reader: each reader.set line must carry the hash of its own reader, and reader.md is one of the two whole.
async function readers(){
  var run=node('new-run.js',['--draft','first.md','--name','atomic-readers']).stdout.trim();
  check(!!run&&fs.existsSync(path.join(run,'log.jsonl')),'readers, the ground: new-run.js should make the run');
  if(!run||!fs.existsSync(path.join(run,'log.jsonl')))return;
  fs.writeFileSync(path.join(proj,'ra.md'),'Reader A, the chair.\n'); fs.writeFileSync(path.join(proj,'rb.md'),'Reader B, the treasurer of the fund.\n');
  fs.writeFileSync(path.join(proj,'da.md'),'Dear board, buy it now.\n'); fs.writeFileSync(path.join(proj,'db.md'),'Dear board, buy it today.\n');
  var hold=path.join(tmp,'hold-reader-read.js');
  fs.writeFileSync(hold,"var fs=require('fs'),o=fs.readFileSync;fs.readFileSync=function(p){ if(/reader\\.md$/.test(String(p)))Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,1200); return o.apply(fs,arguments); };\n");
  var first=new Promise(function(resolve){ var c=cp.spawn(process.execPath,['-r',hold,path.join(scripts,'add-draft.js'),'--run',run,'--file','da.md','--reader','ra.md'],{cwd:proj}); c.on('close',resolve); });
  await new Promise(function(r){ setTimeout(r,400); });
  node('add-draft.js',['--run',run,'--file','db.md','--reader','rb.md']);
  await first;
  var want={'ra.md':lib.sha256(Buffer.from('Reader A, the chair.\n')),'rb.md':lib.sha256(Buffer.from('Reader B, the treasurer of the fund.\n'))};
  var sets=logOf(run).filter(function(e){ return e.event==='reader.set'; });
  check(sets.length===2&&sets.every(function(e){ return e.sha256===want[e.source]; }),'readers: each reader.set line must carry the hash of the reader it wrote; got '+JSON.stringify(sets.map(function(e){ return [e.source,e.with_draft,String(e.sha256).slice(0,12)]; })));
  var now=lib.sha256(fs.readFileSync(path.join(run,'reader.md')));
  check(now===want['ra.md']||now===want['rb.md'],'readers: reader.md must hold one of the two readers whole');
}

// A brief replaced while a run starts (Astra's item 8): the project's brief, a named brief and a brief update
// are each replaced whole, so a run started in the middle inherits the old brief or the new one, never an
// empty one. The stub stretches the moment between the truncate and the write of writeFileSync on a brief.
async function briefs(){
  var bp=fs.mkdtempSync(path.join(tmp,'briefs-'));
  function at(script,args,pre){ return new Promise(function(resolve){ var c=cp.spawn(process.execPath,(pre?['-r',pre]:[]).concat([path.join(scripts,script)],args),{cwd:bp}); var out=''; c.stdout.on('data',function(d){out+=d;}); c.on('close',function(code){ resolve({status:code,stdout:out}); }); }); }
  var hold=path.join(tmp,'hold-brief-write.js');
  fs.writeFileSync(hold,"var fs=require('fs'),w=fs.writeFileSync;fs.writeFileSync=function(p){ if(/combat-writing[\\\\/](briefs[\\\\/][^\\\\/]+|brief)\\.md$/.test(String(p))){ fs.closeSync(fs.openSync(p,'w')); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,1200); } return w.apply(fs,arguments); };\n");
  fs.writeFileSync(path.join(bp,'d.md'),'Dear board, buy it now.\n');
  fs.writeFileSync(path.join(bp,'old.md'),'The old brief: the board reads on paper.\n');
  fs.writeFileSync(path.join(bp,'new.md'),'The new brief: the board reads on a phone.\n');
  fs.writeFileSync(path.join(bp,'line.md'),'The vote is on Friday.\n');
  var wait=function(ms){ return new Promise(function(r){ setTimeout(r,ms); }); };
  var made=await at('new-run.js',['--draft','d.md','--brief','old.md','--name','brief-ground','--model','Test Model']);
  var made2=await at('new-run.js',['--draft','d.md','--brief','old.md','--brief-name','board','--name','brief-ground-named','--model','Test Model']);
  check(made.status===0&&made2.status===0,'briefs, the ground: the project brief and the named brief should be kept');
  async function during(label,writerScript,writerArgs,readerArgs){
    var wr=at(writerScript,writerArgs,hold); await wait(500);
    var rd=await at('new-run.js',readerArgs); await wr;
    var run=rd.stdout.trim().split('\n')[0];
    var b=run&&fs.existsSync(path.join(run,'brief.md'))?fs.readFileSync(path.join(run,'brief.md'),'utf8'):'';
    check(rd.status===0&&/^The (old|new) brief/.test(b)&&b.trim().length>0,label+': a run started while the brief was replaced must inherit a whole brief; got '+JSON.stringify(b));
  }
  await during('briefs (the project brief, new-run.js)','new-run.js',['--draft','d.md','--brief','new.md','--name','brief-writer','--model','Test Model'],['--draft','d.md','--name','brief-inherit','--model','Test Model']);
  await during('briefs (a named brief, new-run.js)','new-run.js',['--draft','d.md','--brief','new.md','--brief-name','board','--name','brief-writer-named','--model','Test Model'],['--draft','d.md','--brief-name','board','--name','brief-pick','--model','Test Model']);
  await during('briefs (an update, brief.js)','brief.js',['--update','line.md'],['--draft','d.md','--name','brief-inherit-2','--model','Test Model']);
}

// The bytes checked are the bytes saved (Astra's item 9): new-run.js and add-draft.js read the draft once. The
// stub empties the draft file just after its first read, as another writer would; a second read would save a
// draft with no words that the check never saw.
function entries(){
  var ep=fs.mkdtempSync(path.join(tmp,'entries-'));
  var swap=path.join(tmp,'swap-after-read.js');
  fs.writeFileSync(swap,"var fs=require('fs'),r=fs.readFileSync,w=fs.writeFileSync,done=false;fs.readFileSync=function(p){ var out=r.apply(fs,arguments); if(!done&&/swap\\.md$/.test(String(p))){ done=true; w.call(fs,p,'\\n'); } return out; };\n");
  function run(script,args){ return cp.spawnSync(process.execPath,['-r',swap,path.join(scripts,script)].concat(args),{cwd:ep,encoding:'utf8'}); }
  var words='Dear board, buy the company before Friday.\n';
  fs.writeFileSync(path.join(ep,'swap.md'),words);
  var nr=run('new-run.js',['--draft','swap.md','--name','entries','--model','Test Model']);
  var dir=nr.stdout.trim().split('\n')[0], saved=dir&&fs.existsSync(path.join(dir,'draft.md'))?fs.readFileSync(path.join(dir,'draft.md'),'utf8'):null;
  check(nr.status===0&&saved===words,'new-run.js: the draft saved must be the bytes it checked; got exit '+nr.status+', saved '+JSON.stringify(saved));
  if(nr.status!==0||!dir)return;
  fs.writeFileSync(path.join(ep,'swap.md'),words.replace('Friday','Monday'));
  var ad=run('add-draft.js',['--run',dir,'--file','swap.md']);
  var name=ad.stdout.trim(), saved2=name&&fs.existsSync(path.join(dir,name))?fs.readFileSync(path.join(dir,name),'utf8'):null;
  check(ad.status===0&&saved2===words.replace('Friday','Monday'),'add-draft.js: the revision saved must be the bytes it checked; got exit '+ad.status+', saved '+JSON.stringify(saved2));
}

// Twelve brief updates at once lose none (item 8's named lost update, cured after the cross-read of 00faca3): each
// update reads the brief, adds its line and replaces it, so two at once could each keep only their own. The
// project's brief and the run's brief hold all twelve lines.
async function updates(){
  var up=fs.mkdtempSync(path.join(tmp,'updates-'));
  function at(script,args){ return new Promise(function(resolve){ var c=cp.spawn(process.execPath,[path.join(scripts,script)].concat(args),{cwd:up}); var err=''; c.stderr.on('data',function(d){err+=d;}); c.on('close',function(code){ resolve({status:code,stderr:err}); }); }); }
  fs.writeFileSync(path.join(up,'d.md'),'Dear board, buy the company before Friday.\n');
  fs.writeFileSync(path.join(up,'b.md'),'The board reads on a phone.\n');
  var made=cp.spawnSync(process.execPath,[path.join(scripts,'new-run.js'),'--draft','d.md','--brief','b.md','--name','updates','--model','Test Model'],{cwd:up,encoding:'utf8'});
  var run=made.stdout.trim().split('\n')[0];
  check(made.status===0&&!!run,'updates, the ground: new-run.js should make the run');
  if(made.status!==0||!run)return;
  var N=12, lines=Array.from({length:N},function(_,k){ return 'Update line '+(k<9?'0':'')+(k+1)+' of the twelve.'; });
  lines.forEach(function(l,k){ fs.writeFileSync(path.join(up,'u'+k+'.md'),l+'\n'); });
  var res=await Promise.all(lines.map(function(_,k){ return at('brief.js',['--update','u'+k+'.md','--run',run]); }));
  var project=read(path.join(up,'combat-writing','brief.md')), own=read(path.join(run,'brief.md'));
  var lostP=lines.filter(function(l){ return project.indexOf(l)<0; }).length, lostR=lines.filter(function(l){ return own.indexOf(l)<0; }).length;
  check(res.every(function(r){ return r.status===0; })&&lostP===0&&lostR===0,'updates: twelve brief updates at once must lose none; lost '+lostP+' of 12 in the project\'s brief and '+lostR+' of 12 in the run\'s; exits '+res.map(function(r){ return r.status; }).join(','));
  check(fs.readdirSync(path.join(up,'combat-writing')).filter(function(f){ return /\.lock$|\.tmp$/.test(f); }).length===0,'updates: no lock or temp file is left after the twelve');
}

// A stale lock is taken over by one call alone (the cross-read of 1866080): a call that judged the lock stale and
// was paused before it took it over must never take the lock a faster call made in between, on a file system that
// gives the new lock the old one's inode at once (Linux, CI) as on one that does not. A preload, written here,
// pauses the slow call once on its first look at a lock, by its path or through a file opened on it (and writes a
// marker), and reports, as Linux does, the lock it moves aside under the inode it first saw; it pauses the fast
// call once on its first replace of a brief, so that call still holds the lock when the slow one wakes. Both lines
// must stand.
async function takeover(){
  var up=fs.mkdtempSync(path.join(tmp,'takeover-')), pre=path.join(up,'pause.js');
  fs.writeFileSync(pre,[
    "var fs=require('fs'), path=require('path');",
    "function sleep(ms){ Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,ms); }",
    "var statMs=+process.env.PAUSE_LOCK_STAT||0, renameMs=+process.env.PAUSE_BRIEF_RENAME||0, mark=process.env.PAUSE_MARK;",
    "var st=fs.statSync, fst=fs.fstatSync, op=fs.openSync, rn=fs.renameSync, lockFds={};",
    "function pause(){ if(!statMs)return; var ms=statMs; statMs=0; if(mark)fs.writeFileSync(mark,'paused'); sleep(ms); }",
    "var sameIno=!!process.env.PAUSE_SAME_INO, firstIno=null;",
    "fs.statSync=function(p){ var r=st.apply(fs,arguments); if(/\\.lock$/.test(String(p))){ if(firstIno===null)firstIno=r.ino; pause(); } else if(sameIno&&firstIno!==null&&/\\.taken$/.test(String(p)))r.ino=firstIno; return r; };",
    "fs.openSync=function(p){ var fd=op.apply(fs,arguments); if(/\\.lock$/.test(String(p)))lockFds[fd]=true; return fd; };",
    "fs.fstatSync=function(fd){ var r=fst.apply(fs,arguments); if(lockFds[fd])pause(); return r; };",
    "fs.renameSync=function(a,b){ if(renameMs&&path.basename(String(b))==='brief.md'){ var ms=renameMs; renameMs=0; sleep(ms); } return rn.apply(fs,arguments); };"
  ].join('\n')+'\n');
  fs.writeFileSync(path.join(up,'d.md'),'Dear board, buy the company before Friday.\n');
  fs.writeFileSync(path.join(up,'b.md'),'The board reads on a phone.\n');
  var made=cp.spawnSync(process.execPath,[path.join(scripts,'new-run.js'),'--draft','d.md','--brief','b.md','--name','takeover','--model','Test Model'],{cwd:up,encoding:'utf8'});
  check(made.status===0,'takeover, the ground: new-run.js should make the run');
  if(made.status!==0)return;
  var cw=path.join(up,'combat-writing'), lock=path.join(cw,'.brief.md.lock'), mark=path.join(up,'paused');
  fs.writeFileSync(lock,''); var old=(Date.now()-60000)/1000; fs.utimesSync(lock,old,old);
  fs.writeFileSync(path.join(up,'slow.md'),'The slow update line.\n'); fs.writeFileSync(path.join(up,'fast.md'),'The fast update line.\n');
  function run(file,env){ return new Promise(function(resolve){ var c=cp.spawn(process.execPath,['-r',pre,path.join(scripts,'brief.js'),'--update',file],{cwd:up,env:Object.assign({},process.env,env)}); var err=''; c.stderr.on('data',function(d){err+=d;}); c.on('close',function(code){ resolve({status:code,stderr:err}); }); }); }
  var slow=run('slow.md',{PAUSE_LOCK_STAT:'1000',PAUSE_MARK:mark,PAUSE_SAME_INO:'1'});
  var t=Date.now(); while(!fs.existsSync(mark)&&Date.now()-t<10000)await new Promise(function(r){ setTimeout(r,10); });
  check(fs.existsSync(mark),'takeover, the ground: the slow call should reach its pause');
  var fast=run('fast.md',{PAUSE_BRIEF_RENAME:'2500'});
  var res=await Promise.all([slow,fast]), brief=read(path.join(cw,'brief.md'));
  var kept=['The slow update line.','The fast update line.'].filter(function(l){ return brief.indexOf(l)>=0; });
  check(res.every(function(r){ return r.status===0; })&&kept.length===2,'takeover: a call paused between its look at a stale lock and its takeover must not take the lock a faster call made; '+kept.length+' of 2 lines stand; exits '+res.map(function(r){ return r.status; }).join(',')+(res[0].stderr?'; '+res[0].stderr.trim():''));
  check(fs.readdirSync(cw).filter(function(f){ return /\.lock/.test(f); }).length===0,'takeover: no lock file, and no lock taken over, is left after both: '+fs.readdirSync(cw).join(', '));
}

// A volume with no hard links (exFAT, FAT, some network shares; the cross-read of 6e3b26f): every link the plugin
// makes there fails, and the brief's lock takes another road. A preload, written here, makes each link fail with
// EPERM, as such a volume does. A brief given to new-run.js, an update through brief.js, and an update that takes
// over a stale lock each exit 0 with the line in the brief, and no lock is left.
async function nolinks(){
  var up=fs.mkdtempSync(path.join(tmp,'nolinks-')), pre=path.join(up,'nolink.js');
  fs.writeFileSync(pre,"var fs=require('fs'); fs.linkSync=function(a,b){ var e=new Error('EPERM: operation not permitted, link '+a+' -> '+b); e.code='EPERM'; throw e; };\n");
  function at(script,args){ return cp.spawnSync(process.execPath,['-r',pre,path.join(scripts,script)].concat(args),{cwd:up,encoding:'utf8'}); }
  fs.writeFileSync(path.join(up,'d.md'),'Dear board, buy the company before Friday.\n');
  fs.writeFileSync(path.join(up,'b.md'),'The board reads on a phone.\n');
  var made=at('new-run.js',['--draft','d.md','--brief','b.md','--name','nolinks','--model','Test Model']);
  var cw=path.join(up,'combat-writing'), bp=path.join(cw,'brief.md');
  check(made.status===0&&read(bp).indexOf('The board reads on a phone.')>=0,'no links: new-run.js --brief should exit 0 and keep the brief where no link can be made; exit '+made.status+'; '+String(made.stderr).trim().split('\n')[0]);
  var run=String(made.stdout).trim().split('\n')[0];
  fs.writeFileSync(path.join(up,'u1.md'),'The first update line.\n');
  var u1=at('brief.js',run?['--update','u1.md','--run',run]:['--update','u1.md']);
  check(u1.status===0&&read(bp).indexOf('The first update line.')>=0,'no links: brief.js --update should exit 0 and add its line where no link can be made; exit '+u1.status+'; '+String(u1.stderr).trim().split('\n')[0]);
  var lock=path.join(cw,'.brief.md.lock'); fs.mkdirSync(cw,{recursive:true}); fs.writeFileSync(lock,''); var old=(Date.now()-60000)/1000; fs.utimesSync(lock,old,old);
  fs.writeFileSync(path.join(up,'u2.md'),'The second update line.\n');
  var u2=at('brief.js',['--update','u2.md']);
  check(u2.status===0&&read(bp).indexOf('The second update line.')>=0,'no links: brief.js --update should take over a stale lock and add its line where no link can be made; exit '+u2.status+'; '+String(u2.stderr).trim().split('\n')[0]);
  var left=fs.existsSync(cw)?fs.readdirSync(cw).filter(function(f){ return /\.lock|\.tmp$|\.new$|\.taken$/.test(f); }):[];
  check(left.length===0,'no links: no lock or temp file is left: '+left.join(', '));
}

// Six first insights at once lose none (Astra's rating of e447d34, finding V): champion.js asked whether the vault
// stood and then wrote it whole, so every call that asked before the first write wrote the heading and its own line
// over the others, and each still printed "Insight recorded". A preload, written here, holds each call 300 ms after
// its first look at the vault, so all six look before any writes, as two calls did by chance in 22 of 60 races. The
// vault holds all six lines under one heading, every call exits 0, exactly one champion.insight line says first, and
// no lock is left.
async function vault(){
  var vp=fs.mkdtempSync(path.join(tmp,'vault-')), pre=path.join(vp,'hold.js');
  fs.writeFileSync(pre,[
    "var fs=require('fs'), held=false;",
    "function hold(p){ if(!held&&/insight-vault\\.md$/.test(String(p))){ held=true; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,300); } }",
    "var ex=fs.existsSync, st=fs.statSync;",
    "fs.existsSync=function(p){ var r=ex.apply(fs,arguments); hold(p); return r; };",
    "fs.statSync=function(p){ var r; try{ r=st.apply(fs,arguments); }finally{ hold(p); } return r; };"
  ].join('\n')+'\n');
  fs.writeFileSync(path.join(vp,'d.md'),'Dear board, buy the company before Friday.\n');
  var made=cp.spawnSync(process.execPath,[path.join(scripts,'new-run.js'),'--draft','d.md','--name','vault','--model','Test Model'],{cwd:vp,encoding:'utf8'});
  var run=made.stdout.trim().split('\n')[0];
  check(made.status===0&&!!run,'vault, the ground: new-run.js should make the run');
  if(made.status!==0||!run)return;
  var K=6, lines=Array.from({length:K},function(_,k){ return 'Insight number '+(k+1)+' of the six.'; });
  lines.forEach(function(l,k){ fs.writeFileSync(path.join(vp,'i'+k+'.md'),l+'\n'); });
  function at(k){ return new Promise(function(resolve){ var c=cp.spawn(process.execPath,['-r',pre,path.join(scripts,'champion.js'),'--run',run,'--kind','insight','--file','i'+k+'.md'],{cwd:vp}); var out='', err=''; c.stdout.on('data',function(d){out+=d;}); c.stderr.on('data',function(d){err+=d;}); c.on('close',function(code){ resolve({status:code,stdout:out,stderr:err}); }); }); }
  var res=await Promise.all(lines.map(function(_,k){ return at(k); }));
  var vf=path.join(vp,'combat-writing','insight-vault.md'), text=fs.existsSync(vf)?read(vf):'';
  var lost=lines.filter(function(l){ return text.indexOf(l)<0; }).length;
  check(res.every(function(r){ return r.status===0&&/^Insight recorded/.test(r.stdout); })&&lost===0,'vault: six first insights at once must lose none; lost '+lost+' of 6; exits '+res.map(function(r){ return r.status; }).join(',')+'; '+res.map(function(r){ return String(r.stderr).trim().split('\n')[0]; }).filter(Boolean).join(' | '));
  check((text.match(/^# Insight Vault$/mg)||[]).length===1,'vault: one heading, never one per call; got '+(text.match(/^# Insight Vault$/mg)||[]).length);
  var firsts=logOf(run).filter(function(e){ return e.event==='champion.insight'&&e.first===true; }).length;
  check(firsts===1,'vault: exactly one champion.insight line says first; got '+firsts);
  check(fs.readdirSync(path.join(vp,'combat-writing')).filter(function(f){ return /\.lock|\.tmp$|\.new$|\.taken$/.test(f); }).length===0,'vault: no lock or temp file is left after the six');
}

// ---- a symbolic link planted under combat-writing/ ------------------------------------------------
async function planted(){
  var base=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'cw-planted-')));
  var A=path.join(base,'args'), T=path.join(base,'template'); fs.mkdirSync(A); fs.mkdirSync(T);
  var SECRET='OUTSIDE-TEXT-4471';
  [['d.md','Dear board, buy the company before Friday.\n'],['d2.md','Dear board, buy the company before Friday. The price holds until then.\n'],['b.md','The board meets weekly.\n'],
   ['u.md','The vote moved to Friday.\n'],['r.md','The board chair, who reads on a phone.\n'],['res.md','Two replies by noon.\n'],['ship.md','sent by email\n'],['link.md','https://example.com/post\n']].forEach(function(f){ fs.writeFileSync(path.join(A,f[0]),f[1]); });
  var a=function(n){ return path.join(A,n); };
  function at(cwd,script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:cwd,encoding:'utf8',timeout:20000}); }
  // Started together, each under a time limit: a script that never returns is a failure, not a hung test.
  function later(cwd,script,args){ return new Promise(function(resolve){
    var c=cp.spawn(process.execPath,[path.join(scripts,script)].concat(args),{cwd:cwd}), out='', err='', done=false;
    var timer=setTimeout(function(){ if(!done){ done=true; try{ c.kill('SIGKILL'); }catch(e){} resolve({status:'no return in 20 s',stdout:out,stderr:err}); } },20000);
    c.stdout.on('data',function(d){out+=d;}); c.stderr.on('data',function(d){err+=d;});
    c.on('close',function(code){ if(!done){ done=true; clearTimeout(timer); resolve({status:code,stdout:out,stderr:err}); } });
  }); }
  // The template: a project with two runs, each with a read round, a brief, a saved brief, the vault, the picks, the picker file, the inbox.
  function mkRun(name){
    var r=at(T,'new-run.js',['--draft',a('d.md'),'--brief',a('b.md'),'--name',name,'--session-model','Test Model','--model-2','Test Model Two']), run=r.stdout.trim();
    ['seat-1','seat-2'].forEach(function(s){
      var k=at(T,'packet.js',['--run',run,'--round','01-sparring','--seat',s,'--session-model','Test Model']);
      var ans=path.join(run,'rounds','01-sparring',s+'.answer.md'); fs.writeFileSync(ans,'The ask is clear. The date has no reason beside it.\n');
      var c=at(T,'check-answer.js',[ans,'--run',run]);
      check(r.status===0&&k.status===0&&c.status===0,'planted, the ground: a run with a read round should be made, got '+r.status+' '+k.status+' '+c.status+' '+r.stderr+k.stderr+c.stderr);
    });
    at(T,'add-draft.js',['--run',run,'--file',a('d2.md'),'--reader',a('r.md')]);
    at(T,'render-record.js',['--run',run]); at(T,'render-board.js',['--run',run]);
    return path.basename(run);
  }
  var xId=mkRun('x'), yId=mkRun('y'), cwT=path.join(T,'combat-writing');
  fs.mkdirSync(path.join(cwT,'briefs')); fs.writeFileSync(path.join(cwT,'briefs','grant.md'),'The grant rules.\n');
  var g=[at(T,'champion.js',['--run',path.join(cwT,'runs',yId),'--kind','insight','--file',a('res.md')]),at(T,'seats.js',['--set','seat-2','Test Model Two']),at(T,'picker.js',['--off']),at(T,'inbox.js',['--slug','note'])];
  check(g.every(function(r){return r.status===0;})&&['insight-vault.md','seats.json','picker.json','inbox','brief.md'].every(function(n){ return fs.existsSync(path.join(cwT,n)); }),'planted, the ground: the vault, the picks, the picker file, the inbox and the brief should stand, exits '+g.map(function(r){return r.status;}).join());
  // A tree as it stands, a link read as a link: every entry's kind, and a file's bytes.
  function snap(dir){ var out=[]; (function walk(d){ var list=[]; try{ list=fs.readdirSync(d).sort(); }catch(e){ return; } list.forEach(function(f){ var p=path.join(d,f), st=fs.lstatSync(p), rel=path.relative(dir,p);
    if(st.isSymbolicLink())out.push(rel+'@'+fs.readlinkSync(p)); else if(st.isDirectory()){ out.push(rel+'/'); walk(p); } else out.push(rel+':'+lib.sha256(fs.readFileSync(p))); }); })(dir); return out.join('\n'); }
  // Every script and flag form that takes --root (cwd is the project) or --run.
  function rootCmds(){ return [
    ['new-run.js',['--draft',a('d.md'),'--name','n1','--model','Test Model']],
    ['new-run.js',['--draft',a('d.md'),'--brief',a('b.md'),'--name','n2','--model','Test Model']],
    ['new-run.js',['--draft',a('d.md'),'--brief-name','grant','--name','n3','--model','Test Model']],
    ['new-run.js',['--draft',a('d.md'),'--brief',a('b.md'),'--brief-name','letter','--name','n4','--model','Test Model']],
    ['new-run.js',['--draft',a('d.md'),'--no-brief','--name','n5','--model','Test Model']],
    ['new-run.js',['--name','n6','--model','Test Model']],
    ['brief.js',['--update',a('u.md')]],['brief.js',['--update',a('u.md'),'--name','grant']],
    ['briefs.js',[]],['briefs.js',['--names']],['inbox.js',['--slug','note']],
    ['runs.js',[]],['runs.js',['--match','x']],['runs.js',['--pick']],
    ['seats.js',[]],['seats.js',['--set','seat-1','Some Model']],['seats.js',['--clear','seat-2']],
    ['picker.js',[]],['picker.js',['--off']],['picker.js',['--on']]]; }
  function runCmds(run){ var ans=path.join(run,'rounds','01-sparring','seat-1.answer.md'); return [
    ['add-draft.js',['--run',run,'--file',a('d2.md')]],['add-draft.js',['--run',run,'--reader',a('r.md')]],
    ['announce.js',['--run',run,'--round','02-battle','--kind','plain','--to','seat-1,seat-2','--session-model','Test Model']],
    ['brief.js',['--update',a('u.md'),'--run',run]],
    ['budget.js',['--run',run,'--round','01-sparring']],
    ['champion.js',['--run',run,'--kind','result','--file',a('res.md')]],['champion.js',['--run',run,'--kind','insight','--file',a('res.md')]],
    ['champion.js',['--run',run,'--kind','shipped','--file',a('ship.md')]],['champion.js',['--run',run,'--next']],
    ['check-answer.js',[ans,'--run',run]],['crew-state.js',['--run',run,'--state','absent']],
    ['open-board.js',['--run',run,'--dry-run']],
    ['packet.js',['--run',run,'--round','02-battle','--seat','seat-1','--session-model','Test Model']],
    ['picker.js',['--run',run]],['picker.js',['--off','--run',run]],
    ['render-board.js',['--run',run]],['render-record.js',['--run',run]],['render-record.js',['--run',run,'--short']],['render-record.js',['--run',run,'--short','--print']],
    ['render-state.js',['--run',run]],['render-state.js',['--run',run,'--write']],
    ['seat-fallback.js',['--run',run,'--seat','seat-2','--to','Test Model Three','--round','01-sparring','--reason','not offered']]]; }
  // The scripts that read every run of the project, and so meet a link inside any of them.
  function readsEveryRun(c){ return c[0]==='runs.js'||(c[0]==='briefs.js'&&c[1].indexOf('--names')<0); }
  var PROJECT_PLACES=[[],['runs'],['inbox'],['briefs'],['brief.md'],['insight-vault.md'],['seats.json'],['picker.json'],['briefs','grant.md'],['.brief.md.lock'],['.insight-vault.md.lock'],['briefs','.grant.md.lock']];
  var RUN_PLACES=[[],['brief.md'],['reader.md'],['draft-2.md'],['log.jsonl'],['seats.json'],['rounds'],['rounds','01-sparring'],['rounds','01-sparring','seat-1.answer.md'],['rounds','01-sparring','seat-1.packet.md'],['.brief.md.lock'],['planted.md']];
  var TARGETS=['outside','inside','nothing'], n=0, refusedAll=0;
  // One case: a copy of the template, the link put in the place. What stood there is moved to where the link points
  // (outside the project or inside it), so a script that follows the link finds what it expects; a place that held
  // nothing points at a file that holds the outside text. `nothing` points at no entry.
  function plant(inRun,parts,target){
    var dir=path.join(base,'case-'+(++n)), proj=path.join(dir,'proj'), out=path.join(dir,'out');
    fs.mkdirSync(out,{recursive:true}); fs.cpSync(T,proj,{recursive:true});
    var cw=path.join(proj,'combat-writing'), X=path.join(cw,'runs',xId), Y=path.join(cw,'runs',yId);
    var place=path.join.apply(path,[inRun?X:cw].concat(parts)), away=target==='outside'?path.join(out,'moved'):target==='inside'?path.join(proj,'kept-elsewhere'):path.join(out,'nothing-here');
    var had=fs.existsSync(place);
    if(target==='nothing'){ if(had)fs.rmSync(place,{recursive:true,force:true}); }
    else if(had)fs.renameSync(place,away); else fs.writeFileSync(away,SECRET+'\n');
    fs.mkdirSync(path.dirname(place),{recursive:true});
    fs.symlinkSync(away,place);
    return {proj:proj,out:out,X:X,Y:Y,place:place,label:(inRun?'a run\'s ':'combat-writing/')+(parts.join('/')||(inRun?'own folder':'itself'))+' -> '+target};
  }
  function refusal(r,place){ var lines=String(r.stderr).trim().split('\n'); return r.status===2&&r.stdout===''&&lines.length===1&&lines[0]==='error: '+place+lib.LINK_REFUSED; }
  check(typeof lib.LINK_REFUSED==='string'&&/is a symbolic link/.test(lib.LINK_REFUSED)&&/nothing was read through it and nothing was written/.test(lib.LINK_REFUSED)&&/file or folder itself/.test(lib.LINK_REFUSED),'planted: lib.LINK_REFUSED must say the place is a symbolic link, that nothing was read or written, and what to put there');
  async function refuseAll(c,cmds,cwdOf){
    var projBefore=snap(c.proj), outBefore=snap(c.out);
    var res=await Promise.all(cmds.map(function(k){ return later(cwdOf,k[0],k[1]); }));
    var bad=cmds.filter(function(k,i){ return !refusal(res[i],c.place); }).map(function(k,i){ return k[0]+' '+k[1].filter(function(x){return /^--/.test(x);}).join(' '); });
    check(!bad.length,'planted, '+c.label+': '+bad.length+' of '+cmds.length+' calls did not end exit 2 with the one line naming the link: '+bad.slice(0,6).join('; ')+(bad.length>6?'; ...':''));
    check(snap(c.proj)===projBefore,'planted, '+c.label+': the project must hold what it held, the link still a link');
    check(snap(c.out)===outBefore,'planted, '+c.label+': the folder outside the project must hold what it held');
    if(!bad.length)refusedAll++;
  }
  // A link at a place of the project: every script refuses, whichever run it is given.
  for(var pi=0;pi<PROJECT_PLACES.length;pi++)for(var ti=0;ti<TARGETS.length;ti++){
    var c=plant(false,PROJECT_PLACES[pi],TARGETS[ti]);
    await refuseAll(c,rootCmds().concat(runCmds(c.Y)),c.proj);
  }
  // By name, the lock: a refusal on a lock link comes before new-run.js makes anything, so no run folder and no
  // other new entry is left (a refusal inside the lock itself would come after the run folder was made).
  var lk=plant(false,['.brief.md.lock'],'nothing'), runsBefore=fs.readdirSync(path.join(lk.proj,'combat-writing','runs')).sort().join(), allBefore=snap(lk.proj);
  var lr0=at(lk.proj,'new-run.js',['--draft',a('d.md'),'--brief',a('b.md'),'--name','locked','--model','Test Model']);
  check(refusal(lr0,lk.place)&&fs.readdirSync(path.join(lk.proj,'combat-writing','runs')).sort().join()===runsBefore&&snap(lk.proj)===allBefore,'planted, the brief\'s lock a link: new-run.js --brief must refuse before it makes a run folder or any other entry, got exit '+lr0.status+' '+JSON.stringify(String(lr0.stderr).trim().slice(0,160)));
  // What the scripts that should go on do with no link at all: the exits a link in another run must not change.
  function goOn(c){ return rootCmds().filter(function(k){ return !readsEveryRun(k); }).concat(runCmds(c.Y)); }
  var plain=path.join(base,'plain','proj'); fs.mkdirSync(path.dirname(plain)); fs.cpSync(T,plain,{recursive:true});
  var plainC={proj:plain,Y:path.join(plain,'combat-writing','runs',yId)};
  var exits=goOn(plainC).map(function(k){ return at(plain,k[0],k[1]).status; });
  check(exits.filter(function(s){return s===0;}).length>=exits.length-4,'planted, the ground: with no link nearly every call should exit 0, got '+exits.join());
  // A link inside one run: the scripts given that run refuse, and so do the ones that read every run; the rest go on.
  for(var ri=0;ri<RUN_PLACES.length;ri++)for(var tj=0;tj<TARGETS.length;tj++){
    var c2=plant(true,RUN_PLACES[ri],TARGETS[tj]);
    await refuseAll(c2,runCmds(c2.X).concat(rootCmds().filter(readsEveryRun)),c2.proj);
    var outBefore=snap(c2.out), linkOf=function(){ try{ return fs.readlinkSync(c2.place); }catch(e){ return null; } }, linkBefore=linkOf();
    var got=goOn(c2).map(function(k){ var r=at(c2.proj,k[0],k[1]); return /symbolic link/.test(r.stderr)?'refused':r.status; });
    check(got.join()===exits.join(),'planted, '+c2.label+': a script given another run, or one that reads no run, must go on as it does with no link; exits with no link '+exits.join()+', with the link '+got.join());
    check(snap(c2.out)===outBefore&&linkBefore!==null&&linkOf()===linkBefore,'planted, '+c2.label+': those calls must leave the folder outside the project and the link as they were');
  }
  check(refusedAll===(PROJECT_PLACES.length+RUN_PLACES.length)*TARGETS.length,'planted: every place and every target must be refused by every call that meets it; '+refusedAll+' of '+(PROJECT_PLACES.length+RUN_PLACES.length)*TARGETS.length+' were');
  // A project reached through a link, and a run kept outside combat-writing/runs/: as before. The check starts at
  // combat-writing/ and at the run folder, never above them.
  var real=path.join(base,'real','proj'); fs.mkdirSync(path.dirname(real)); fs.cpSync(T,real,{recursive:true});
  var door=path.join(base,'door'); fs.symlinkSync(real,door);
  var viaDoor=[at(base,'new-run.js',['--draft',a('d.md'),'--name','door','--model','Test Model','--root',door]),at(base,'runs.js',['--root',door]),at(base,'render-record.js',['--run',path.join(door,'combat-writing','runs',yId),'--short','--print'])];
  check(viaDoor.every(function(r){return r.status===0;}),'planted: a project reached through a link must work as before, exits '+viaDoor.map(function(r){return r.status;}).join()+' '+viaDoor.map(function(r){return r.stderr;}).join(''));
  var loose=path.join(base,'loose-run'); fs.cpSync(path.join(T,'combat-writing','runs',yId),loose,{recursive:true});
  var lr=at(base,'render-record.js',['--run',loose,'--short','--print']);
  check(lr.status===0,'planted: a run kept outside combat-writing/runs/ must work as before, exit '+lr.status+' '+lr.stderr);
  fs.symlinkSync(a('b.md'),path.join(loose,'reader.md.link')); fs.rmSync(path.join(loose,'reader.md')); fs.renameSync(path.join(loose,'reader.md.link'),path.join(loose,'reader.md'));
  var ll=at(base,'render-record.js',['--run',loose,'--short','--print']);
  check(refusal(ll,path.join(loose,'reader.md')),'planted: a link inside a run kept outside combat-writing/runs/ must be refused the same way, got '+ll.status+' '+JSON.stringify(ll.stderr.trim().slice(0,200)));
  // A typed file that stands behind the link. The typed files above stand outside the project, so a script that
  // opened its typed file first and looked for the link second passed every case: with combat-writing/ a link and
  // the update typed as combat-writing/inbox/typed.md, brief.js read the file through the link, then refused, and
  // its line said nothing was read. Here a preload records every fs call a script makes on a path through the link
  // (lstat and readlink of the link itself are the look, and are not recorded). Generated: the place (a folder the
  // typed path passes through, or the typed path itself) x where the link points and what stands there (a whole
  // file, an empty one, none, a folder; a file inside the project; nothing) x every script and flag that takes a
  // typed file x the path typed whole or from the project. Each call must refuse by the link's name with no call
  // recorded. First the recorder is proved on a project with no link: every one of those calls is seen at its file.
  var rec=path.join(base,'rec.js');
  fs.writeFileSync(rec,"var fs=require('fs'),path=require('path'),LINK=process.env.CW_LINK,LOG=process.env.CW_TOUCH_LOG,add=fs.appendFileSync;\n"+
    "if(LINK&&LOG)Object.keys(fs).forEach(function(k){ var f=fs[k]; if(!/Sync$/.test(k)||typeof f!=='function')return;\n"+
    "  var two=/^(rename|copyFile|link|symlink|cp)Sync$/.test(k);\n"+
    "  var w=function(){ for(var i=0;i<(two?2:1)&&i<arguments.length;i++){ var p=arguments[i]; if(typeof p!=='string'&&!Buffer.isBuffer(p))continue;\n"+
    "      var r=path.resolve(String(p)); if(r.indexOf(LINK+path.sep)===0||(r===LINK&&k!=='lstatSync'&&k!=='readlinkSync'))add(LOG,k+' '+r+'\\n'); }\n"+
    "    return f.apply(this,arguments); };\n"+
    "  Object.keys(f).forEach(function(n){ w[n]=f[n]; }); fs[k]=w; });\n");
  function rootTyped(t){ return [
    ['new-run.js',['--draft',t,'--name','t1','--model','Test Model']],
    ['new-run.js',['--draft',a('d.md'),'--brief',t,'--name','t2','--model','Test Model']],
    ['new-run.js',['--draft',a('d.md'),'--reader',t,'--name','t3','--model','Test Model']],
    ['brief.js',['--update',t]],['brief.js',['--update',t,'--name','grant']]]; }
  function runTyped(run,t){ return [
    ['add-draft.js',['--run',run,'--file',t]],['add-draft.js',['--run',run,'--reader',t]],
    ['brief.js',['--update',t,'--run',run]],
    ['champion.js',['--run',run,'--kind','result','--file',t]],['champion.js',['--run',run,'--kind','shipped','--file',a('link.md'),'--page',t]],
    ['check-answer.js',[t,'--run',run]],
    ['packet.js',['--run',run,'--round','02-battle','--seat','seat-1','--args',t,'--session-model','Test Model']],
  ].concat(['--question','--fq','--n','--sn','--sfq'].map(function(flag){ return ['packet.js',['--run',run,'--round','02-battle','--seat','seat-1',flag,t,'--session-model','Test Model']]; })).concat([
    ['announce.js',['--run',run,'--round','02-battle','--kind','plain','--to','seat-1,seat-2','--args',t,'--session-model','Test Model']],
    ['announce.js',['--run',run,'--round','02-battle','--kind','N','--to','seat-1,seat-2','--prompt',t,'--session-model','Test Model']]]); }
  function nameOf(k){ return k[0]+' '+k[1].filter(function(x){return /^--/.test(x);}).join(' '); }
  function recorded(cwd,k,link,log){ return new Promise(function(resolve){
    var c=cp.spawn(process.execPath,['-r',rec,path.join(scripts,k[0])].concat(k[1]),{cwd:cwd,env:Object.assign({},process.env,{CW_LINK:link,CW_TOUCH_LOG:log})}), out='', err='', done=false;
    function end(status){ if(done)return; done=true; clearTimeout(timer); resolve({status:status,stdout:out,stderr:err,touched:fs.existsSync(log)?read(log).trim().split('\n'):[]}); }
    var timer=setTimeout(function(){ try{ c.kill('SIGKILL'); }catch(e){} end('no return in 20 s'); },20000);
    c.stdout.on('data',function(d){out+=d;}); c.stderr.on('data',function(d){err+=d;}); c.on('close',end);
  }); }
  // The recorder, proved: no link, the typed file in the project's own inbox, one call after another.
  var seen=path.join(base,'seen'), seenProj=path.join(seen,'proj'); fs.mkdirSync(seen); fs.cpSync(T,seenProj,{recursive:true});
  var seenInbox=path.join(seenProj,'combat-writing','inbox'), seenFile=path.join(seenInbox,'typed.md'); fs.writeFileSync(seenFile,'The vote moved to Friday.\n');
  var seenCmds=rootTyped(seenFile).concat(runTyped(path.join(seenProj,'combat-writing','runs',yId),seenFile)), unseen=[];
  for(var si=0;si<seenCmds.length;si++){ var sr=await recorded(seenProj,seenCmds[si],seenInbox,path.join(seen,'touch-'+si)); if(!sr.touched.some(function(l){ return l.split(' ').slice(1).join(' ')===seenFile; }))unseen.push(nameOf(seenCmds[si])+' (exit '+sr.status+')'); }
  check(!unseen.length,'planted, the recorder: with no link every call must be seen at its typed file, or the cases below prove nothing; not seen: '+unseen.join('; '));
  var BEHIND_DIR=[['outside','whole'],['outside','empty'],['outside','none'],['outside','folder'],['inside','whole'],['nothing','none']];
  var BEHIND_FILE=[['outside','whole'],['outside','empty'],['outside','folder'],['inside','whole'],['nothing','none']];
  // [in a run, the place, the typed path under it (none: the typed path is the place)]
  var BEHIND=[[false,[],['inbox','typed.md']],[false,['inbox'],['typed.md']],[false,['runs'],['typed.md']],[false,['briefs'],['typed.md']],[false,['brief.md'],null],[false,['briefs','grant.md'],null],
    [true,[],['typed.md']],[true,['rounds'],['typed.md']],[true,['rounds','01-sparring'],['typed.md']],[true,['brief.md'],null],[true,['reader.md'],null]];
  var behindCases=0, behindCalls=0, behindClean=0;
  for(var bi=0;bi<BEHIND.length;bi++){
    var states=BEHIND[bi][2]?BEHIND_DIR:BEHIND_FILE;
    for(var bs=0;bs<states.length;bs++){
      var b=plant(BEHIND[bi][0],BEHIND[bi][1],states[bs][0]), sub=BEHIND[bi][2], what=states[bs][1];
      var typedPath=sub?path.join.apply(path,[b.place].concat(sub)):b.place, realPath=sub?path.join.apply(path,[fs.readlinkSync(b.place)].concat(sub)):fs.readlinkSync(b.place);
      if(states[bs][0]!=='nothing'){
        fs.rmSync(realPath,{recursive:true,force:true});
        if(what==='folder')fs.mkdirSync(realPath,{recursive:true});
        else if(what!=='none'){ fs.mkdirSync(path.dirname(realPath),{recursive:true}); fs.writeFileSync(realPath,what==='empty'?'':'The vote moved to Friday.\n'); }
      }
      var label=b.label+', the typed file behind it ('+(sub?sub.join('/'):'the place itself')+', '+what+')';
      var cmds=[typedPath,path.relative(b.proj,typedPath)].reduce(function(all,t){ return all.concat(BEHIND[bi][0]?runTyped(b.X,t):rootTyped(t).concat(runTyped(b.Y,t))); },[]);
      var caseDir=path.dirname(b.proj), projBefore=snap(b.proj), outBefore=snap(b.out);
      var got=await Promise.all(cmds.map(function(k,i){ return recorded(b.proj,k,b.place,path.join(caseDir,'touch-'+i)); }));
      var notRefused=cmds.filter(function(k,i){ return !refusal(got[i],b.place); }).map(nameOf);
      var touched=cmds.map(function(k,i){ return got[i].touched.length?nameOf(k)+': '+got[i].touched.slice(0,3).map(function(l){ return l.split(' ')[0]+' '+path.relative(b.proj,l.split(' ').slice(1).join(' ')); }).join(', '):null; }).filter(Boolean);
      check(!notRefused.length,'planted, '+label+': '+notRefused.length+' of '+cmds.length+' calls did not end exit 2 with the one line naming the link: '+notRefused.slice(0,6).join('; ')+(notRefused.length>6?'; ...':''));
      check(!touched.length,'planted, '+label+': '+touched.length+' of '+cmds.length+' calls read or wrote through the link before they refused: '+touched.slice(0,6).join('; ')+(touched.length>6?'; ...':''));
      check(snap(b.proj)===projBefore&&snap(b.out)===outBefore,'planted, '+label+': the project and the folder outside it must hold what they held');
      behindCases++; behindCalls+=cmds.length; if(!notRefused.length&&!touched.length)behindClean++;
    }
  }
  check(behindCases===BEHIND.reduce(function(n,p){ return n+(p[2]?BEHIND_DIR:BEHIND_FILE).length; },0)&&behindClean===behindCases&&behindCalls>0,'planted, a typed file behind the link: every case must be refused with nothing touched through the link; '+behindClean+' of '+behindCases+' were, over '+behindCalls+' calls');
  // The read of scripts/: no script that takes a root or a run goes without the check.
  fs.readdirSync(scripts).filter(function(f){ return /\.js$/.test(f)&&f!=='lib.js'&&f!=='markdown.js'; }).forEach(function(f){
    var src=read(path.join(scripts,f));
    if(/\bargs\.root\b/.test(src))check(src.indexOf('lib.plainProject(')>=0,'planted: scripts/'+f+' takes --root and must call lib.plainProject before it reads or writes');
    if(/\bargs\.run\b/.test(src))check(src.indexOf('lib.plainRun(')>=0,'planted: scripts/'+f+' takes --run and must call lib.plainRun before it reads or writes');
  });
  try{ fs.rmSync(base,{recursive:true,force:true}); }catch(e){}
}

main().then(partial).then(readers).then(briefs).then(entries).then(updates).then(takeover).then(nolinks).then(vault).then(planted).catch(function(e){ failures.push('the test itself threw: '+(e&&e.stack||e)); }).then(function(){
  try{ fs.rmSync(tmp,{recursive:true,force:true}); }catch(e){}
  failures.forEach(function(f){ console.log('FAIL '+f); });
  if(failures.length){ console.log('atomic_check: '+failures.length+' failure(s), '+passes+' checks'); process.exit(1); }
  console.log('atomic_check: all passed, '+passes+' checks');
  process.exit(0);
});
