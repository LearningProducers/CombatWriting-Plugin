// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// inbox_check.js: pins scripts/inbox.js, the step before a command's first inbox write.
//   - Inside a git repository it writes combat-writing/.gitignore before any inbox file exists,
//     says so once, and never writes over the file on a later call.
//   - The slug asked for is printed when no inbox file starts with it; else the first free
//     <slug>-N, kept to 40 characters; outside a repository no ignore file is written.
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
check(fs.existsSync(ignore)&&fs.readdirSync(path.join(repo,'combat-writing','inbox')).length===0,'first call: the ignore file stands and the inbox is made and empty');
fs.writeFileSync(ignore,'# the person\'s own\n');
fs.writeFileSync(path.join(repo,'combat-writing','inbox','dear-board.paste.md'),'x');
var r2=run(['--slug','dear-board','--root',repo]);
check(r2.status===0&&r2.stdout==='Slug: dear-board-2\n'&&fs.readFileSync(ignore,'utf8')==='# the person\'s own\n','second call: the next free slug, no ignore line, the file as the person left it; got '+JSON.stringify(r2.stdout));
fs.writeFileSync(path.join(repo,'combat-writing','inbox','dear-board-2.md'),'x');
check(run(['--slug','dear-board','--root',repo]).stdout==='Slug: dear-board-3\n','a slug taken by any inbox file of its name is skipped');
var long=new Array(41).join('a');
fs.writeFileSync(path.join(repo,'combat-writing','inbox',long+'.paste.md'),'x');
var r4=run(['--slug',long,'--root',repo]).stdout;
check(r4==='Slug: '+long.slice(0,38)+'-2\n','a 40-character slug keeps to 40 with its number, got '+JSON.stringify(r4));
var loose=path.join(tmp,'loose'); fs.mkdirSync(loose);
var r5=run(['--slug','dear-board','--root',loose]);
check(r5.status===0&&r5.stdout==='Slug: dear-board\n'&&!fs.existsSync(path.join(loose,'combat-writing','.gitignore')),'outside a repository: the slug and no ignore file');
['Dear','a b','',"a'b",new Array(42).join('a')].forEach(function(s){ var r=run(['--slug',s,'--root',loose]); check(r.status!==0&&r.stdout==='','a slug '+JSON.stringify(s)+' is refused'); });
['sparring','battle','strategy','champion'].forEach(function(n){
  var t=fs.readFileSync(path.join(plugin,'skills',n,'SKILL.md'),'utf8');
  var at=t.indexOf("scripts/inbox.js --slug '<slug>'"), first=t.search(/combat-writing\/inbox\/<slug>\./);
  check(at>=0&&(first<0||at<first),n+': the skill runs inbox.js before it names its first inbox file');
});
var STEP="THE INBOX STEP (the same words in sparring, battle, strategy and champion): before the first file of a paste is written, run `node ${CLAUDE_PLUGIN_ROOT}/scripts/inbox.js --slug '<slug>'` from the project root, show every line after its first as printed, and write every inbox file of this paste under the slug its first line names (`Slug: <slug>`): the step keeps the inbox out of git from its first byte, inside a git repository, and gives the paste a name no earlier paste holds.";
['sparring','battle','strategy','champion'].forEach(function(n){ check(fs.readFileSync(path.join(plugin,'skills',n,'SKILL.md'),'utf8').split('\n').indexOf(STEP)>=0,n+': THE INBOX STEP stands as its own paragraph, word for word'); });
fs.rmSync(tmp,{recursive:true,force:true});
failures.forEach(function(f){ console.log('FAIL '+f); });
console.log((failures.length?'inbox_check: '+failures.length+' failure(s), ':'inbox_check: all passed, ')+checks+' checks');
process.exit(failures.length?1:0);
