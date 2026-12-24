// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// inbox_check.js: pins scripts/inbox.js, the step before a command's first inbox write.
//   - Inside a git repository it writes combat-writing/.gitignore before any inbox file exists,
//     says so once, and never writes over the file on a later call.
//   - The slug asked for is printed when no inbox file starts with it; else the first free
//     <slug>-N, kept to 40 characters; outside a repository no ignore file is written.
//   - The slug printed is held at once by one empty file, <slug>.held, made only where none stands
//     (THE HOLD): a second call before the first paste is written gets another slug, and so does
//     every one of eight calls that all listed the same empty inbox before any of them went on.
//   - The hold is no draft: its name does not end in .md, it is empty, and the host's first write
//     of <slug>.paste.md and <slug>.md finds no file there. A link planted at its name is not
//     followed, and an inbox that takes no file gives an error and no slug.
//   - A slug that is not lower case letters, digits and dashes is refused.
//   - The four skills that cut a paste run it before their first inbox write.
// Run from the repository root: node tests/inbox_check.js
var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var root=path.resolve(__dirname,'..'), plugin=path.join(root,'plugins','combat-writing');
var script=path.join(plugin,'scripts','inbox.js'), lib=require(path.join(plugin,'scripts','lib.js'));
var failures=[], checks=0;
function check(ok,msg){ checks++; if(!ok)failures.push(msg); }
function run(args){ return cp.spawnSync(process.execPath,[script].concat(args),{encoding:'utf8',timeout:20000}); }
var tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cw-inbox-'));
var repo=path.join(tmp,'repo'); fs.mkdirSync(path.join(repo,'.git'),{recursive:true});
var ignore=path.join(repo,'combat-writing','.gitignore');

var r1=run(['--slug','dear-board','--root',repo]);
check(r1.status===0&&r1.stdout==='Slug: dear-board\n'+lib.GITIGNORE_LINE+'\n','first call in a repository: the slug and the ignore line, got '+r1.status+' '+JSON.stringify(r1.stdout+r1.stderr));
check(fs.existsSync(ignore)&&fs.readdirSync(path.join(repo,'combat-writing','inbox')).join()==='dear-board.held','first call: the ignore file stands and the inbox holds the hold and nothing else');
fs.writeFileSync(ignore,'# the person\'s own\n');
fs.writeFileSync(path.join(repo,'combat-writing','inbox','dear-board.paste.md'),'x');
var r2=run(['--slug','dear-board','--root',repo]);
check(r2.status===0&&r2.stdout==='Slug: dear-board-2\n'&&fs.readFileSync(ignore,'utf8')==='# the person\'s own\n','second call: the next free slug, no ignore line, the file as the person left it; got '+JSON.stringify(r2.stdout));
fs.writeFileSync(path.join(repo,'combat-writing','inbox','old-note.fq.md'),'x');
check(run(['--slug','old-note','--root',repo]).stdout==='Slug: old-note-2\n','a slug taken by any inbox file of its name is skipped, one with no hold beside it too');
var long=new Array(41).join('a');
fs.writeFileSync(path.join(repo,'combat-writing','inbox',long+'.paste.md'),'x');
var r4=run(['--slug',long,'--root',repo]).stdout;
check(r4==='Slug: '+long.slice(0,38)+'-2\n','a 40-character slug keeps to 40 with its number, got '+JSON.stringify(r4));
var loose=path.join(tmp,'loose'); fs.mkdirSync(loose);
var r5=run(['--slug','dear-board','--root',loose]);
check(r5.status===0&&r5.stdout==='Slug: dear-board\n'&&!fs.existsSync(path.join(loose,'combat-writing','.gitignore')),'outside a repository: the slug and no ignore file');
['Dear','a b','',"a'b",new Array(42).join('a')].forEach(function(s){ var r=run(['--slug',s,'--root',loose]); check(r.status!==0&&r.stdout==='','a slug '+JSON.stringify(s)+' is refused'); });

// THE HOLD. Two calls one after the other, neither paste written yet.
function project(name){ var p=path.join(tmp,name); fs.mkdirSync(p); return p; }
function inboxOf(p){ return path.join(p,'combat-writing','inbox'); }
var two=project('two'), a=run(['--slug','dear-board','--root',two]).stdout, b=run(['--slug','dear-board','--root',two]).stdout;
check(a==='Slug: dear-board\n'&&b==='Slug: dear-board-2\n','two calls before either paste is written must print two slugs, got '+JSON.stringify([a,b]));
var held=fs.readdirSync(inboxOf(two));
check(held.sort().join()==='dear-board-2.held,dear-board.held'&&held.every(function(n){return fs.statSync(path.join(inboxOf(two),n)).size===0;}),'each call leaves one empty hold and no .md file, got '+JSON.stringify(held));
['dear-board.paste.md','dear-board.md','dear-board-2.paste.md'].forEach(function(n){
  var ok=true; try{ fs.writeFileSync(path.join(inboxOf(two),n),'x',{flag:'wx'}); }catch(e){ ok=false; }
  check(ok,'the hold leaves '+n+' free for the host to write as a new file');
});
var target=path.join(tmp,'target'), planted=project('planted'); fs.mkdirSync(inboxOf(planted),{recursive:true});
var linked=true; try{ fs.symlinkSync(target,path.join(inboxOf(planted),'dear-board.held')); }catch(e){ linked=false; }
if(linked)check(run(['--slug','dear-board','--root',planted]).stdout==='Slug: dear-board-2\n'&&!fs.existsSync(target),'a link planted at the hold\'s name is not followed');
if(process.platform!=='win32'&&process.getuid()!==0){
  var shut=project('shut'); fs.mkdirSync(inboxOf(shut),{recursive:true}); fs.chmodSync(inboxOf(shut),0o555);
  var rs=run(['--slug','dear-board','--root',shut]); fs.chmodSync(inboxOf(shut),0o755);
  check(rs.status===2&&rs.stdout===''&&/^error: no name could be held in /.test(rs.stderr),'an inbox that takes no file: one error line and no slug, got '+rs.status+' '+JSON.stringify(rs.stdout+rs.stderr));
}
// Eight calls at once. The preload holds each process after it listed the inbox until all eight
// have, so every one of them read the same empty folder; one that waited ten seconds says so. A
// call that asks whether a hold exists is paused after the answer, so a script that asks and then
// writes, in place of the one act, is caught every time and not by luck.
var N=8, gate=path.join(tmp,'gate.js');
fs.writeFileSync(gate,[
  "var fs=require('fs'),path=require('path'),list=fs.readdirSync,dir=process.env.INBOX_GATE,n=+process.env.INBOX_GATE_N;",
  "fs.readdirSync=function(p){",
  "  var out=list.apply(fs,arguments);",
  "  if(path.basename(String(p))!=='inbox')return out;",
  "  fs.writeFileSync(path.join(dir,'listed-'+process.pid),'');",
  "  var end=Date.now()+10000, cell=new Int32Array(new SharedArrayBuffer(4));",
  "  while(list(dir).filter(function(f){return f.indexOf('listed-')===0;}).length<n){",
  "    if(Date.now()>end){ process.stderr.write('gate: waited ten seconds'); break; }",
  "    Atomics.wait(cell,0,0,5);",
  "  }",
  "  return out;",
  "};",
  "var there=fs.existsSync;",
  "fs.existsSync=function(p){ var y=there(p); if(/\\.held$/.test(String(p)))Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,150); return y; };"].join('\n'));
function atOnce(name,slug){
  var p=project(name), g=project(name+'-gate');
  return Promise.all(Array.from({length:N},function(){ return new Promise(function(done){
    cp.execFile(process.execPath,['-r',gate,script,'--slug',slug,'--root',p],{encoding:'utf8',timeout:30000,env:Object.assign({},process.env,{INBOX_GATE:g,INBOX_GATE_N:String(N)})},function(e,out,err){ done({ok:!e,out:out,err:err}); });
  }); })).then(function(rs){
    var want=[slug]; for(var i=2;i<=N;i++)want.push(slug.slice(0,40-('-'+i).length)+'-'+i);
    var got=rs.map(function(r){ return r.out.replace(/^Slug: /,'').trim(); }).sort();
    check(rs.every(function(r){return r.ok&&r.err==='';}),name+': every call ends clean, all '+N+' listed before any went on; got '+JSON.stringify(rs.map(function(r){return r.err;})));
    check(got.join()===want.sort().join(),name+': '+N+' calls at once must print '+N+' slugs, got '+JSON.stringify(got));
    check(fs.readdirSync(inboxOf(p)).sort().join()===want.map(function(s){return s+'.held';}).sort().join(),name+': one hold for each call and nothing else, got '+JSON.stringify(fs.readdirSync(inboxOf(p))));
  });
}
['sparring','battle','strategy','champion'].forEach(function(n){
  var t=fs.readFileSync(path.join(plugin,'skills',n,'SKILL.md'),'utf8');
  var at=t.indexOf("scripts/inbox.js --slug '<slug>'"), first=t.search(/combat-writing\/inbox\/<slug>\./);
  check(at>=0&&(first<0||at<first),n+': the skill runs inbox.js before it names its first inbox file');
});
var STEP="THE INBOX STEP (the same words in sparring, battle, strategy and champion): before the first file of a paste is written, run `node ${CLAUDE_PLUGIN_ROOT}/scripts/inbox.js --slug '<slug>'` from the project root, show every line after its first as printed, and write every inbox file of this paste under the slug its first line names (`Slug: <slug>`): the step keeps the inbox out of git from its first byte where it writes the ignore file, inside a git repository, and gives the paste a name no earlier paste holds.";
['sparring','battle','strategy','champion'].forEach(function(n){ check(fs.readFileSync(path.join(plugin,'skills',n,'SKILL.md'),'utf8').split('\n').indexOf(STEP)>=0,n+': THE INBOX STEP stands as its own paragraph, word for word'); });
atOnce('at-once','dear-board').then(function(){ return atOnce('at-once-long',long); }).then(function(){
  fs.rmSync(tmp,{recursive:true,force:true});
  failures.forEach(function(f){ console.log('FAIL '+f); });
  console.log((failures.length?'inbox_check: '+failures.length+' failure(s), ':'inbox_check: all passed, ')+checks+' checks');
  process.exit(failures.length?1:0);
}).catch(function(e){ console.log('FAIL inbox_check: '+(e&&e.stack||e)); process.exit(1); });
