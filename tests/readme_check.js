// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// readme_check.js: the plugin README and the repository README say what the directory
// and the rulings require, and nothing they forbid.
//
// What it pins, on plugins/combat-writing/README.md and README.md:
//   - ™ follows the first use of the name "Combat Writing" in the file.
//   - "source-available" appears; "open source" and "open-source" do not.
//   - The plugin README's example prompts (one each for help, strategy, sparring, battle and
//     champion) are fenced blocks that begin with /cw:<command>, each naming a skill folder
//     that exists under plugins/combat-writing/skills/<command>/SKILL.md, and each is followed by a
//     fenced block of real output that carries no credit line (ruled 2026-10-12), except the help
//     block, which is the card, the one place the credit line stands (issue 158, 2026-11-04): the
//     strategy block opens with the crew line, the sparring and battle blocks with the scoreboard and
//     the crew line under it (the order render-record.js --short prints, held on the fixture run of THE
//     TERMINAL SENTENCE), the help block with the motto,
//     the champion block with its Shipped, Result or Insight line (2026-10-19).
//   - The disclosures: what the plugin runs, sends and fetches; that every record opens
//     the credit line stands at the foot of the help guide, quoted in full; that the add-on exists, is a local MCP server
//     and calls other providers on the person's own keys; that keys are never stored in
//     a file; that the draft is untrusted content; the run folder and the inbox as the
//     write locations; board.html and record.md.
//   - No endorsement wording: the README says the plugin is not made or endorsed by
//     Anthropic (a listing in the directory is read by Anthropic, so "reviewed" would not
//     stay true), and never says "official", "partner", "certified",
//     "approved by Anthropic" or "in partnership with".
//   - The plugin README has more than 40 words outside code blocks.
//   - No Markdown file in the tree says the credit line "stands once" (issue 158: the credit line
//     stands at the foot of the help card and of the help guide; the phrase outlived the change in
//     three READMEs after six other files were cured). PLAN.md, PLAN_ARCHIVE.md (Parts 1 to 90,
//     frozen; issue 166), PLAN_ARCHIVE_2.md (Parts 91 to 140, frozen; issue 249), PLAN_ARCHIVE_3.md (Parts 141
//     to 170, frozen; card 625) and
//     .github/release-notes/ keep their history and are not read;
//     node_modules, .git and virtual environments are skipped.
//   - What must be installed: the Install section of both plugin READMEs and the root README's
//     "Run the checks" section name Node, each with the major version CI's workflow sets up
//     (`node-version` in .github/workflows/checks.yml, the place that runs it on every pull
//     request) and no other but the one the suite has also passed on outside it. The plugin README's first paragraph says "built for Claude Code".
//   - The root README's "Run the checks" section names the command, `node tests/run_all.js`,
//     the `claude` CLI for the validate step, uv for the screen's tests, and the documentation
//     page that names the Claude Code version the one-step install line needs (a version has a
//     home, second_copy_check.js: the root README points, the add-on's README carries it beside
//     its install line, and the plugin's README names the later version the plugin needs, the one
//     floor: equal to the floor the manifest's `engines` holds, and no
//     Markdown file in the plugin's folder names another "or later" version; issue 260); the
//     manifest's `engines` holds that floor, and the Install section says from which version
//     Claude Code reads the field and which versions refuse a manifest that holds it; every `--flag` the section names is one tests/run_all.js reads, and
//     `--profile directory`, the validator's directory profile, is named there and read there.
//   - The key sentence in the plugin README's "What one install brings": with no key the
//     add-on can find, the crew is its two fresh readers, and where a key is read from is the
//     add-on's README, under a heading that file holds. The paragraph copies no list of routes.
//   - The ceiling (issue 270), on both READMEs: at most 1,100 words outside code blocks on the
//     listing page (the plugin's README) and 1,000 on the root README, and no paragraph over 120 words. A paragraph is a block of lines with no blank line in it; a list
//     item and a table row are each a paragraph of their own, so a long sentence cannot hide in a
//     cell. A word is a run of characters that holds a letter or a digit; fenced code blocks and
//     HTML comments are not counted. The paragraph ceiling also holds two sections of
//     docs/plugin-map.md, "What is written where" and "What runs where", where the detail the
//     READMEs point at stands. The counter is proved on invented text first.
//   - The listing README's section on what it runs, sends and fetches says each provider's own
//     terms apply to every packet it receives, "your draft and brief included".
//   - THE SANDBOX (card 625, HIGH 1): the root README, the listing README and the checklist page
//     say of no act of the plugin that it runs "outside the sandbox": the hook opens nothing and
//     renders no voice, and tests/hook_check.js holds the code to that. Every page the plugin
//     ships or the repository shows (every skill, the method text and its mirror, PRIVACY.md, the
//     map page, both READMEs, the checklist) says of no act that the plugin opens, renders or
//     records it outside the sandbox, or itself where the sandboxed shell could not; a page may
//     still say the hooks run outside it, which is true. On the same pages, a sentence that says the
//     board opens in the browser after every round says "where the shell can", and one that says the
//     opener's line carries the command to open the board by hand says it is the failed opener's; a
//     sentence that says the board opens after `shipped` says "where the shell can"; and no page says
//     the hook re-runs a command (it starts render-record.js --short --print alone).
//   - THE TERMINAL SENTENCE (card 625, MEDIUM 4): the listing README's sentence on what the
//     terminal shows after a round names the short form and points at the map page, and never
//     closes on "and nothing else". The map page's Shows row is held to the short form's real
//     lines: a fixture run's first result, printed by the real render-record.js --short, is split
//     into its paragraphs, each paragraph is matched to the phrase that names it, and a paragraph
//     no phrase names, or a phrase the row does not hold, fails.
//   - THE COST LINE (card 625, MEDIUM 5): the listing README's cost paragraph names its measured
//     round: "Measured" with a date, the Claude Code version, the command, a dollar figure, and
//     that the figure holds the host session as well as the readers.
//
// Run from the repo root:   node tests/readme_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path');
var root=path.join(__dirname,'..');
var CREDIT='Combat Writing — Learning Producers Inc., Israel Hernandez, founder';
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function read(rel){ return fs.readFileSync(path.join(root,rel),'utf8'); }

var files={'plugins/combat-writing/README.md':read('plugins/combat-writing/README.md'),'README.md':read('README.md')};
Object.keys(files).forEach(function(rel){
  var t=files[rel];
  var first=t.indexOf('Combat Writing');
  check(first>=0&&t.slice(first,first+'Combat Writing™'.length)==='Combat Writing™',rel+': the first use of the name does not carry ™');
  check(/source-available/i.test(t),rel+': does not say source-available');
  check(!/open[\s-]source/i.test(t),rel+': says open source');
  check(/not made or endorsed by Anthropic/.test(t)&&!/reviewed or endorsed/.test(t),rel+': must say "not made or endorsed by Anthropic", with no "reviewed": a listing in the directory is read by Anthropic');
  check(!/\b(official|partner(ed|ship)?|certified|approved by Anthropic|in partnership with|Anthropic-backed)\b/i.test(t),rel+': endorsement wording appears');
  check(t.indexOf(CREDIT)>=0,rel+': the credit line is not quoted in full');
  check(/\bruns\b/i.test(t)&&/\bsends\b/i.test(t)&&/\bfetches\b/i.test(t),rel+': the runs/sends/fetches disclosure is incomplete');
  check(/add-on/.test(t)&&/MCP server/.test(t)&&/own (API )?keys/.test(t),rel+': the add-on disclosure is incomplete');
  check(/never stored in a file/.test(t),rel+': does not say keys are never stored in a file');
  // The checklist's row on credentials says the READMEs say the plugin holds no keys, pinned here; until issue 270 no line here held it.
  check(/holds no keys/.test(t),rel+': does not say the plugin holds no keys');
  check(/untrusted content/.test(t),rel+': does not say the draft is untrusted content');
  check(/combat-writing\/runs\//.test(t)&&/combat-writing\/inbox\//.test(t),rel+': the two write locations are not both named');
  check(/record\.md/.test(t)&&/board\.html/.test(t),rel+': record.md and board.html are not both named');
});

// The plugin README's example prompts, each followed by real output.
var p=files['plugins/combat-writing/README.md'];
var blocks=[]; var re=/```\n([\s\S]*?)```/g, m;
while((m=re.exec(p)))blocks.push(m[1].replace(/\n$/,''));
var prompts=[]; blocks.forEach(function(b,i){ if(/^\/cw:[a-z]+/.test(b))prompts.push({text:b,index:i}); });
check(prompts.length>=3,'plugin README: expected at least three example prompts, found '+prompts.length);
var commands=fs.readdirSync(path.join(root,'plugins','combat-writing','skills')).filter(function(d){return fs.existsSync(path.join(root,'plugins','combat-writing','skills',d,'SKILL.md'));});
var named={};
prompts.forEach(function(pr){
  var cmd=/^\/cw:([a-z]+)/.exec(pr.text)[1];
  named[cmd]=true;
  check(commands.indexOf(cmd)>=0,'plugin README: example prompt names /cw:'+cmd+', which has no command file');
  var out=blocks[pr.index+1];
  if(cmd==='help')check(!!out&&out.indexOf(CREDIT)>=0,'plugin README: the output block after "/cw:help" is the card and closes with the credit line');
  else check(!!out&&out.indexOf(CREDIT)<0,'plugin README: the output block after "'+pr.text.slice(0,40)+'" carries the credit line');
  // The help block opens with the motto, a champion block with its Shipped, Result or Insight line
  // (ruled 2026-10-19; champion is not a round and prints no crew line), the strategy block with the crew line (no round has
  // run), and a round's block with the scoreboard, the crew line under it, as the short form prints them.
  var first=(out||'').split('\n')[0];
  check(!!out&&(cmd==='help'?first==='Reading is Peace. Writing is War.':cmd==='champion'?/^(Shipped|Result recorded|Insight recorded) /.test(first):cmd==='strategy'?/^\*\*Crew:\*\*/.test(first):/^\| Seat \|/.test(first)&&/\n\n\*\*Crew:\*\*/.test(out||'')),'plugin README: the output block after "'+pr.text.slice(0,40)+'" does not open with '+(cmd==='help'?'the motto':cmd==='champion'?'a Shipped, Result or Insight line':cmd==='strategy'?'the crew line':'the scoreboard, the crew line under it'));
});
['help','strategy','sparring','battle','champion'].forEach(function(c){ check(named[c],'plugin README: no example prompt for /cw:'+c); });
var prose=p.replace(/```[\s\S]*?```/g,' ').replace(/<!--[\s\S]*?-->/g,' ');
check(prose.split(/\s+/).filter(Boolean).length>40,'plugin README: 40 words or fewer outside code blocks');

// What must be installed, and how the checks are run.
function sectionOf(text,heading){ var m=new RegExp('\\n## '+heading+'\\n([\\s\\S]*?)(?=\\n## |$)').exec(text); return m?m[1]:''; }
var crewReadme=read('plugins/combat-writing-crew/README.md'), rootReadme=files['README.md'];
var ciNode=(/node-version: *['"]?(\d+)/.exec(read('.github/workflows/checks.yml'))||[])[1];
check(!!ciNode,'.github/workflows/checks.yml: no node-version to hold the READMEs to');
// The suite has also passed whole on this major outside the workflow (run_all on a Mac, 2026-12-24), so the two pages that said "Node 22 alone" were false.
var ALSO_RUN=['24'];
['plugins/combat-writing/README.md','README.md'].forEach(function(f){ check(!/Node 22[^.\n]*\balone\b/.test(files[f])&&/Node 24/.test(files[f]),f+': must not say the checks ran on Node 22 alone; they have run on Node 24 too'); });
[['plugins/combat-writing/README.md',sectionOf(p,'What it needs'),'What it needs'],['plugins/combat-writing-crew/README.md',sectionOf(crewReadme,'Install'),'Install'],['README.md',sectionOf(rootReadme,'Run the checks'),'Run the checks']].forEach(function(r){
  var majors=(r[1].match(/\bNode(?:\.js)? (\d+)\b/g)||[]).map(function(x){return /(\d+)$/.exec(x)[1];});
  check(r[1].length>0,r[0]+': no "'+r[2]+'" section');
  check(/\bNode(\.js)?\b/.test(r[1]),r[0]+': the "'+r[2]+'" section does not name Node');
  check(majors.indexOf(ciNode)>=0&&majors.every(function(v){return v===ciNode||ALSO_RUN.indexOf(v)>=0;}),r[0]+': the "'+r[2]+'" section must name Node '+ciNode+', the version the workflow runs, and no other but '+ALSO_RUN.join(', ')+', which the suite has also passed on (it names '+(majors.join(', ')||'none')+')');
});
var firstPara=p.split('\n').filter(function(l){ return l.trim()&&!/^(<!--|#|\*\*)/.test(l); })[0]||'';
check(/built for Claude Code/.test(firstPara),'plugins/combat-writing/README.md: the first paragraph does not say "built for Claude Code"');
var runSec=sectionOf(rootReadme,'Run the checks');
check(/`node tests\/run_all\.js`/.test(runSec),'README.md: "Run the checks" does not give the command, `node tests/run_all.js`');
check(/`claude` CLI/.test(runSec)&&/validate/.test(runSec),'README.md: "Run the checks" does not name the `claude` CLI for the validate step');
check(/\buv\b/.test(runSec)&&/screen/.test(runSec),'README.md: "Run the checks" does not name uv for the screen\'s tests');
check(/\]\(https:\/\/code\.claude\.com\/docs\/[^)]+\)/.test(runSec)&&/install line/.test(runSec),'README.md: "Run the checks" does not point at the documentation page for the Claude Code version the install line needs');
var runAll=read('tests/run_all.js');
(runSec.match(/--[a-z][a-z-]+/g)||[]).filter(function(v,i,a){return a.indexOf(v)===i;}).forEach(function(flag){
  check(runAll.indexOf("'"+flag+"'")>=0,'README.md: "Run the checks" names '+flag+', which tests/run_all.js does not read');
});
// The validator's directory profile: named in the section, read by the runner, passed by the
// workflow on the two plugin folders, and on by default in the runner, so the one command is
// the set CI runs. `--no-profile` leaves it out.
check(/`--profile directory`/.test(runSec),'README.md: "Run the checks" does not name `--profile directory`, the flag that adds the validator\'s directory profile');
check(/'--profile'/.test(runAll)&&/'directory'/.test(runAll),'tests/run_all.js: does not read --profile directory');
var folderSteps=read('.github/workflows/checks.yml').split('\n').filter(function(l){ return /claude plugin validate --strict\b.*plugins\/combat-writing/.test(l); });
check(folderSteps.length===2&&folderSteps.every(function(l){ return /--profile directory/.test(l); }),'.github/workflows/checks.yml: the two validate steps on the plugin folders must pass --profile directory ('+folderSteps.length+' such steps, '+folderSteps.filter(function(l){ return /--profile directory/.test(l); }).length+' with the profile)');
check(/noProfile\?null:'directory'/.test(runAll)&&/'--no-profile'/.test(runAll),'tests/run_all.js: the directory profile must be on by default, as in the workflow, and left out by --no-profile');
check(/`--no-profile`/.test(runSec)&&!/off by default/.test(runSec),'README.md: "Run the checks" must name `--no-profile` and must not say the profile is off by default');
// A sentence that says a plugin folder has no icon is false while both hold one.
var bothIcons=['plugins/combat-writing','plugins/combat-writing-crew'].every(function(d){ return fs.existsSync(path.join(root,d,'.claude-plugin','icon.png')); });
check(!bothIcons||!/neither folder has one|has no icon,? and|no icon yet/.test(rootReadme),'README.md: says a plugin folder has no icon; both hold .claude-plugin/icon.png');
// A list of the cw commands in the add-on's README names every command or is no list: the
// commands' home is the skills folder.
var commandSkills=fs.readdirSync(path.join(root,'plugins/combat-writing/skills')).filter(function(n){ return n!=='combat-writing'&&fs.existsSync(path.join(root,'plugins/combat-writing/skills',n,'SKILL.md')); });
crewReadme.split('\n').forEach(function(l,i){
  if(!/its commands are/.test(l))return;
  var missing=commandSkills.filter(function(n){ return l.indexOf('/cw:'+n)<0; });
  check(missing.length===0,'plugins/combat-writing-crew/README.md:'+(i+1)+': lists the cw commands and leaves out /cw:'+missing.join(', /cw:'));
});
// One floor (issue 260). The Install section names one version, the one the plugin needs, equal to the floor the
// manifest's `engines` holds (its one home since the hooks carry no onFailure: the outside rating of 23bf809); every
// "Claude Code X or later" in the file is that version; and the add-on's install line needs no later one.
var cwInstall=sectionOf(p,'Install');
var need=function(t){ return (/Claude Code (\d+\.\d+\.\d+) or later/.exec(t)||[])[1]; };
var floor=(/^>=(\d+\.\d+\.\d+)$/.exec(((JSON.parse(read('plugins/combat-writing/.claude-plugin/plugin.json')).engines)||{})['claude-code']||'')||[])[1];
var newer=function(a,b){ var x=String(a).split('.').map(Number), y=String(b).split('.').map(Number); for(var i=0;i<3;i++){ if(x[i]!==y[i])return x[i]>y[i]; } return false; };
check(!!floor,'plugins/combat-writing/.claude-plugin/plugin.json: engines must hold the floor as {"claude-code": ">=X.Y.Z"}');
check(/--marketplace/.test(cwInstall)&&/The plugin needs Claude Code \d+\.\d+\.\d+ or later/.test(cwInstall)&&need(cwInstall)===floor,'plugins/combat-writing/README.md: the Install section must say "The plugin needs Claude Code '+floor+' or later", the manifest\'s floor; it names '+need(cwInstall));
var laters=(p.match(/Claude Code \d+\.\d+\.\d+ or later/g)||[]).map(need).filter(function(v,i,a){ return a.indexOf(v)===i; });
check(laters.length===1&&laters[0]===floor,'plugins/combat-writing/README.md: names more than one "Claude Code X or later", or one that is not the plugin\'s floor: '+laters.join(', '));
// No second floor inside the plugin's folder: every Markdown file there that says "Claude Code X or later" names the floor.
var pluginMd=[]; (function walk(d){ fs.readdirSync(d).forEach(function(n){ var q=path.join(d,n), st=fs.statSync(q); if(st.isDirectory()){ if(n!=='results'&&n!=='node_modules'&&n.charAt(0)!=='.')walk(q); } else if(/\.md$/.test(n))pluginMd.push(q); }); })(path.join(root,'plugins','combat-writing'));
check(pluginMd.length>5,'the test\'s own ground: the Markdown files of the plugin\'s folder were not found');
pluginMd.forEach(function(f){
  var other=(fs.readFileSync(f,'utf8').match(/Claude Code \d+\.\d+\.\d+ or later/g)||[]).map(need).filter(function(v){ return v!==floor; });
  check(other.length===0,path.relative(root,f)+': names a Claude Code version "or later" that is not the plugin\'s floor: '+other.join(', '));
});
// The manifest states the same floor (the `engines` field, a semver range under `claude-code`), and the Install
// section says which versions read it: from ENGINES_READ on, the versions the reference names as refusing a
// manifest that holds it, and that the ones between pass it by. In the listing page that detail stands under "What it
// needs", after the first run: a person who does not program meets one plain line on install and nothing more.
check(/\bNode\b/.test(cwInstall)&&!/`engines`|\bPATH\b|\bhook/.test(cwInstall)&&p.indexOf('\n## What it needs\n')>p.indexOf('\n## Your first run\n'),'plugins/combat-writing/README.md: Install names Node in plain words and leaves the manifest, the PATH and the hooks to "What it needs", after the first run');
var ENGINES_READ='2.1.323', ENGINES_REFUSED='2.1.75';
var manifest=JSON.parse(read('plugins/combat-writing/.claude-plugin/plugin.json'));
check(!!manifest.engines&&Object.keys(manifest.engines).join()==='claude-code'&&manifest.engines['claude-code']==='>='+floor,'plugins/combat-writing/.claude-plugin/plugin.json: engines must hold the one floor, {"claude-code": ">='+floor+'"}; it holds '+JSON.stringify(manifest.engines));
var cwNeeds=sectionOf(p,'What it needs');
check(/`engines`/.test(cwNeeds)&&cwNeeds.indexOf(ENGINES_READ)>=0&&cwNeeds.indexOf(ENGINES_REFUSED)>=0,'plugins/combat-writing/README.md: "What it needs" must say the manifest holds the floor in `engines`, read from Claude Code '+ENGINES_READ+', and that '+ENGINES_REFUSED+' and earlier refuse a manifest that holds it');
var crewNeed=need(sectionOf(crewReadme,'Install'));
check(!!crewNeed&&!newer(crewNeed,floor),'the add-on\'s README names a Claude Code version for its install line that is later than the plugin\'s floor: '+crewNeed+' against '+floor);

// The key sentence: no key the add-on can find, and a pointer, never a copied list.
var brings=p.split('\n').filter(function(l){ return l.indexOf('**What one install brings.**')===0; })[0]||'';
check(brings.length>0,'plugins/combat-writing/README.md: no "What one install brings" paragraph');
// The keyless road (card 625): a local Ollama model named seats a seat with no key, so the two-reader crew needs both absent.
check(/with none found and no local Ollama model named, the crew is its two fresh readers/.test(brings),'plugins/combat-writing/README.md: "What one install brings" does not say that with no key and no local Ollama model named, the crew is its two fresh readers');
// The one-reader road (card 625): one model offered seats one reader; with no agent tool, or no Node, the host reads alone.
check(/One model offered: one reader\. No agent tool, or no Node: the host alone\./.test(p),'plugins/combat-writing/README.md: the crew paragraph does not name the one-reader road and the host alone');
check(!/prompt left empty/.test(brings),'plugins/combat-writing/README.md: "What one install brings" still says a prompt left empty decides the crew');
var pointer=/the add-on's README, under "([^"]+)"/.exec(brings);
check(!!pointer&&new RegExp('^## '+(pointer?pointer[1].replace(/[.*+?^${}()|[\]\\]/g,'\\$&'):'x')+'$','m').test(crewReadme),'plugins/combat-writing/README.md: "What one install brings" does not point at a heading the add-on\'s README holds for where a key is read from');
check(!/environment variable|key file/.test(brings),'plugins/combat-writing/README.md: "What one install brings" copies the list of places a key is read from; it points at the add-on\'s README');

// The phrase "stands once" in any Markdown file outside PLAN.md, its three archive files and the release notes.
var SKIP={'node_modules':1,'.git':1,'.venv':1,'results':1};
// A folder whose name opens with a dot is no page of the repository but `.github` (issue 261: an untracked folder a tool
// leaves in a working tree, read here, made this file's count of checks differ between a working tree and a clean clone).
function mdFiles(dir){ var out=[]; fs.readdirSync(dir).forEach(function(n){ if(SKIP[n]||(n.charAt(0)==='.'&&n!=='.github'))return; var p=path.join(dir,n); var st=fs.statSync(p); if(st.isDirectory()){ if(path.relative(root,p)==='.github/release-notes')return; out=out.concat(mdFiles(p)); } else if(/\.md$/.test(n)&&['PLAN.md','PLAN_ARCHIVE.md','PLAN_ARCHIVE_2.md','PLAN_ARCHIVE_3.md'].indexOf(path.relative(root,p))<0)out.push(p); }); return out; }
mdFiles(root).forEach(function(p){ read(path.relative(root,p)).split('\n').forEach(function(l,i){ check(l.indexOf('stands once')<0,path.relative(root,p)+':'+(i+1)+': says the credit line "stands once"; it stands at the foot of the help card and of the help guide'); }); });

// The ceiling (issue 270). The two READMEs said true things in a form nobody reads: one paragraph of
// 1,705 words in the plugin's, one of 1,646 in the root's. The listing page (the plugin's README) is held
// to 1,100 words outside code blocks and the root README to 1,000, and a paragraph, a list item or a
// table row to 120.
var MAX_WORDS=1000, MAX_PARAGRAPH=120;
function wordsOf(s){ return s.split(/\s+/).filter(function(w){ return /[A-Za-z0-9]/.test(w); }).length; }
// The paragraphs of a Markdown text, each with the line it opens on: fenced code blocks and HTML
// comments left out, a blank line ending a paragraph, a heading, a list item and a table row each
// opening one of their own, a line under a list item that opens nothing joined to that item.
function paragraphs(text){
  var out=[], cur=null, fence=false, comment=false;
  function close(){ if(cur&&cur.text.trim())out.push(cur); cur=null; }
  text.split('\n').forEach(function(line,i){
    if(/^\s*(```|~~~)/.test(line)){ fence=!fence; close(); return; }
    if(fence)return;
    var l='', rest=line;
    while(rest.length){
      if(comment){ var e=rest.indexOf('-->'); if(e<0){ rest=''; } else { comment=false; rest=rest.slice(e+3); } }
      else { var b=rest.indexOf('<!--'); if(b<0){ l+=rest; rest=''; } else { l+=rest.slice(0,b)+' '; comment=true; rest=rest.slice(b+4); } }
    }
    if(!l.trim()){ if(!comment||!line.trim())close(); return; }
    if(/^\s*(\||#|[-*+] |\d+[.)] )/.test(l)){ close(); cur={line:i+1,text:l,row:/^\s*[|#]/.test(l)}; if(cur.row)close(); return; }
    if(cur)cur.text+=' '+l; else cur={line:i+1,text:l};
  });
  close();
  return out;
}
// The counter's own ground, on invented text.
(function(){
  var w=function(n){ var a=[]; for(var i=0;i<n;i++)a.push('word'); return a.join(' '); };
  var longest=function(t){ return paragraphs(t).reduce(function(m,p){ return Math.max(m,wordsOf(p.text)); },0); };
  var total=function(t){ return paragraphs(t).reduce(function(m,p){ return m+wordsOf(p.text); },0); };
  check(longest(w(120))===120&&longest(w(121))===121,'the test\'s own ground: a paragraph of 120 words counts 120 and one of 121 counts 121');
  check(longest(w(70)+'\n'+w(70))===140,'the test\'s own ground: two lines with no blank line between them are one paragraph');
  check(longest(w(70)+'\n\n'+w(70))===70,'the test\'s own ground: a blank line ends a paragraph');
  check(longest('- '+w(70)+'\n- '+w(70))===70&&longest('- '+w(70)+'\n  '+w(70))===140,'the test\'s own ground: a list item is a paragraph of its own, and a line under it that opens nothing is part of it');
  check(longest('| '+w(130)+' | '+w(5)+' |\n| '+w(5)+' | x |')===135,'the test\'s own ground: a table row is a paragraph of its own, its cells counted together');
  check(total('```\n'+w(500)+'\n```\n'+w(3)+' <!-- '+w(40)+' -->\n<!--\n'+w(40)+'\n-->\n')===3,'the test\'s own ground: a fenced code block and an HTML comment are not counted');
  check(wordsOf('a | — · b2 ---')===2,'the test\'s own ground: a word holds a letter or a digit; a rule, a pipe or a dash alone is none');
})();
function ceiling(rel,text,label){
  paragraphs(text).forEach(function(pg){
    var n=wordsOf(pg.text);
    check(n<=MAX_PARAGRAPH,rel+':'+pg.line+(label?' ('+label+')':'')+': a paragraph of '+n+' words; the ceiling is '+MAX_PARAGRAPH+' ("'+pg.text.trim().slice(0,60)+'...")');
  });
}
Object.keys(files).forEach(function(rel){
  var n=paragraphs(files[rel]).reduce(function(m,pg){ return m+wordsOf(pg.text); },0);
  var max=rel==='README.md'?MAX_WORDS:1100;
  check(n<=max,rel+': '+n+' words outside code blocks; the ceiling is '+max);
  ceiling(rel,files[rel]);
});
// After the first run the listing page names the method's next steps in their order, the permission questions and the wait
// (card 625, the simulated first-time user's walk): revise, the final reads, shipped. Each line is a command, never what to write.
(function(){
  var run=sectionOf(files['plugins/combat-writing/README.md'],'Your first run'), at=['`/cw:battle draft: <your new draft>`','`/cw:battle final`','`/cw:champion shipped '].map(function(c){ return run.indexOf(c); });
  check(run.indexOf('(`rerate draft:` rates it too)')>0,'the first run says how a changed draft is rated again');
  check(at[0]>0&&at[0]<at[1]&&at[1]<at[2],'plugins/combat-writing/README.md: the first run must go on to a changed draft, the final reads and shipped, in that order; found at '+at.join(', '));
  check(/Claude Code may ask before/.test(run)&&/The result comes by itself\./.test(run)&&/Closing the session stops the readers; answers already written are kept\./.test(run),'plugins/combat-writing/README.md: the first run must say that Claude Code may ask, that the result comes by itself, and that closing the session stops the readers');
})();
// S/N in plain words at its first use, before any code word of the rounds, and the reasons said to be on the board.
(function(){
  var prose=files['plugins/combat-writing/README.md'].replace(/```[\s\S]*?```/g,''), at=prose.indexOf('S/N');
  check(at>0&&/^S\/N, signal to noise: how much of the draft does work/.test(prose.slice(at)),'plugins/combat-writing/README.md: the first S/N outside the code blocks must say what it is; it reads '+JSON.stringify(prose.slice(at,at+60)));
  check(/The reasons are on the board/.test(sectionOf(prose,'Your first run')),'plugins/combat-writing/README.md: the first run must say the reasons are on the board');
  var early=prose.slice(0,prose.indexOf('\n## Commands\n'));
  check(!/\b(seat|crew|sn:|sfq:)\b/i.test(early.replace(/Seats line/,'')),'plugins/combat-writing/README.md: seat, crew, sn: and sfq: wait until the Commands section; found '+JSON.stringify((/[^.\n]{0,40}\b(seat|crew|sn:|sfq:)\b[^.\n]{0,20}/i.exec(early.replace(/Seats line/,''))||[''])[0]));
})();
// The two sections of the map the READMEs point at: the paragraph ceiling holds them too.
var mapPage=read('docs/plugin-map.md');
['What is written where','What runs where'].forEach(function(h){
  var m=new RegExp('(^|\\n)## [^\\n]*'+h+'\\n([\\s\\S]*?)(?=\\n## |$)').exec(mapPage);
  check(!!m&&m[2].trim().length>0,'docs/plugin-map.md: no section headed "'+h+'"');
  if(!m)return;
  var before=mapPage.slice(0,m.index+m[1].length).split('\n').length;
  paragraphs(m[2]).forEach(function(pg){
    var n=wordsOf(pg.text);
    check(n<=MAX_PARAGRAPH,'docs/plugin-map.md:'+(before+pg.line)+' ("'+h+'"): a paragraph of '+n+' words; the ceiling is '+MAX_PARAGRAPH+' ("'+pg.text.trim().slice(0,60)+'...")');
  });
});
// Each README points at the map, by its path, in its section on what the plugin runs, sends and fetches.
Object.keys(files).forEach(function(rel){
  check(/docs\/plugin-map\.md/.test(sectionOf(files[rel],rel==='README.md'?'What the plugin does, sends and fetches':'What it runs, sends and fetches')),rel+': the section on what the plugin runs, sends and fetches does not link the map page, docs/plugin-map.md, where the detail stands');
});

// The listing README says what an outside provider receives and whose terms then govern it: every
// packet, the person's draft and brief in it, under the provider's own terms. A cut made for the
// word ceiling dropped the draft and brief once; this holds the sentence whole.
(function(){
  var rel='plugins/combat-writing/README.md', sec=sectionOf(files[rel],'What it runs, sends and fetches');
  check(/provider's own terms[^.]*apply to every packet it receives, your draft and brief included\./.test(sec),rel+': the section on what it runs, sends and fetches must say each provider\'s own terms apply to every packet it receives, "your draft and brief included"');
})();

// The listing README's own list says when each hook runs and names each program the plugin starts besides Node.
(function(){
  var sec=sectionOf(files['plugins/combat-writing/README.md'],'What it runs, sends and fetches');
  var decl=JSON.parse(read('plugins/combat-writing/hooks/hooks.json')).hooks;
  check(Object.keys(decl).join(',')==='SessionStart,PreToolUse,SubagentStop,PostToolUse'&&decl.PreToolUse[0].matcher==='Read|Write|Agent|Task'&&decl.SubagentStop[0].matcher==='^cw:seat$'&&decl.PostToolUse.map(function(e){ return e.matcher; }).join(',')==='Bash,Agent|Task','the test\'s own ground: the hooks are declared on the session start, before Read, Write and the tool that starts an agent, when a fresh reader ends its turn, and after a shell command and that tool');
  check(/when a fresh reader ends its turn/.test(sec),'plugins/combat-writing/README.md: the list of what the plugin runs must say a hook runs when a fresh reader ends its turn');
  check(/at session start/.test(sec)&&/before every Read, Write and start of an agent/.test(sec)&&/after every shell command and start of an agent/.test(sec),'plugins/combat-writing/README.md: the list of what the plugin runs must say when each hook runs: at session start, before every Read, Write and start of an agent, after every shell command and start of an agent');
  check(/`claude plugin list`/.test(sec)&&!/`say`/.test(sec)&&/file opener/.test(sec),'plugins/combat-writing/README.md: the list of what the plugin runs must name the programs it starts besides Node, `claude plugin list` and the system\'s file opener, and no `say`');
  check(/runs `claude plugin list` until one check succeeds/.test(sec),'plugins/combat-writing/README.md: session start runs `claude plugin list` only until one check has come back; the list must say so');
  // Each hook is one `node` line (the outside rating of 23bf809): no `sed` filter, named on the page the directory reads.
  check(/Each is one `node` command/.test(sec)&&!/`sed`/.test(sec),'plugins/combat-writing/README.md: the list of what the plugin runs must say each hook is one `node` command, and name no `sed`');
})();

// THE SANDBOX (card 625, HIGH 1): no page the directory or a reader of the repository reads first says the plugin acts
// outside the sandbox.
['README.md','plugins/combat-writing/README.md','docs/directory-checklist.md'].forEach(function(f){
  var t=read(f), hit=/[^.\n]{0,80}\boutside (?:the |its |Claude Code's |that )?sandbox[^.\n]{0,40}|[^.\n]{0,80}\bruns? them outside it\b/i.exec(t);
  check(!hit,f+': says the plugin acts outside the sandbox, which it no longer does: '+JSON.stringify(hit&&hit[0]));
});
// The same wall over every page the plugin ships and the repository shows, held to an act: a verb of opening,
// rendering, recording or running, then "outside the sandbox", or "itself" where the sandboxed shell could not.
var ACT_OUTSIDE=/\b(?:open(?:s|ed|ing)?|render(?:s|ed|ing)?|record(?:s|ed|ing)?|re-?runs?|ran|starts?)\b[^.;\n]{0,60}\boutside (?:the |its |Claude Code's |that )?sandbox|\b(?:open(?:s|ed|ing)?|render(?:s|ed|ing)?|record(?:s|ed|ing)?)\b[^.;\n]{0,40}\bitself\b[^.;\n]{0,20}\b(?:when|where) the sandboxed shell could not/i;
(function(){
  var skills=fs.readdirSync(path.join(root,'plugins','combat-writing','skills')).map(function(d){ return 'plugins/combat-writing/skills/'+d+'/SKILL.md'; }).filter(function(f){ return fs.existsSync(path.join(root,f)); });
  check(skills.length>=8,'THE SANDBOX: the skills folder must hold the eight skills this wall reads, found '+skills.length);
  skills.concat(['plugins/combat-writing/method/combat-writing.md','docs/combat-writing.md','PRIVACY.md','docs/plugin-map.md','README.md','plugins/combat-writing/README.md','docs/directory-checklist.md']).forEach(function(f){
    var hit=ACT_OUTSIDE.exec(read(f));
    check(!hit,f+': says the plugin opens, renders or records something outside the sandbox, which it no longer does: '+JSON.stringify(hit&&hit[0]));
  });
  // The wall is proved on invented sentences first: it bites on an act, and passes a fact about where the hooks run.
  ['when the shell\'s opener fails, the hook opens the board outside the sandbox and says so','opening the board itself when the sandboxed shell could not','the hook renders them outside its sandbox'].forEach(function(t){ check(ACT_OUTSIDE.test(t),'THE SANDBOX: the wall must bite on '+JSON.stringify(t)); });
  ['They run with the session\'s full access, outside the sandbox the host\'s shell runs in','where the sandboxed shell could not open the board, that line carries its path, and the hook opens nothing'].forEach(function(t){ check(!ACT_OUTSIDE.test(t),'THE SANDBOX: the wall must pass '+JSON.stringify(t)); });
  var t0=Date.now(); ACT_OUTSIDE.test('open'+new Array(200001).join(' ')+'x'); check(Date.now()-t0<1000,'THE SANDBOX: the wall must not stall on a long run of spaces');
  // THE BOARD WHERE THE SHELL CAN (card 625, the Fable read's LOW 2 and LOW 3): a sentence that says the board opens in the
  // browser after a round says "where the shell can", since a sandboxed shell opens nothing and the hook opens nothing for it;
  // and a sentence that says the opener's line carries the command to open the board by hand says it is the failed opener's.
  skills.concat(['plugins/combat-writing/method/combat-writing.md','docs/combat-writing.md','PRIVACY.md','docs/plugin-map.md','README.md','plugins/combat-writing/README.md','docs/directory-checklist.md','plugins/combat-writing/hooks/show-result.js']).forEach(function(f){
    read(f).split(/(?<=[.;])\s+/).forEach(function(sent){
      if(/\bopens? (?:one page )?in (?:your|the person's) browser\b[^.]{0,60}\bafter every\b/i.test(sent)&&!/where the shell can/.test(sent))check(false,f+': says the board opens in the browser after every round with no "where the shell can": '+JSON.stringify(sent.slice(0,200)));
      if(/\bAfter `shipped` the board opens\b/.test(sent)&&!/where the shell can/.test(sent))check(false,f+': says the board opens after `shipped` with no "where the shell can": '+JSON.stringify(sent.slice(0,200)));
      if(/re-?run by the hook|the hook re-?runs/i.test(sent))check(false,f+': says the hook re-runs a command; it starts render-record.js --short --print alone: '+JSON.stringify(sent.slice(0,200)));
      if(/command that opens it by hand/.test(sent)&&!/fail/.test(sent))check(false,f+': says the opener\'s line carries the command to open the board by hand without saying it is the failed opener\'s: '+JSON.stringify(sent.slice(0,200)));
    });
  });
})();

// THE TERMINAL SENTENCE (card 625, MEDIUM 4): the README points at the map page for the short form's lines, and the map page's
// Shows row names every paragraph a real first result prints.
(function(){
  var cp=require('child_process'), os=require('os');
  var sent=(/[^.]*\bthe terminal shows\b[^.]*\./.exec(prose)||[''])[0];
  check(/short form/.test(sent)&&/map page/.test(sent)&&/opener's line/.test(sent)&&!/and nothing else/.test(sent),'plugins/combat-writing/README.md: the sentence on what the terminal shows after a round must name the short form, point at the map page for its lines, name the opener\'s line and not close on "and nothing else"; it reads '+JSON.stringify(sent));
  var map=read('docs/plugin-map.md'), shows=(/^\| Shows \| ([^\n]*)\|$/m.exec(map)||['',''])[1];
  var S=path.join(root,'plugins','combat-writing','scripts'), proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-readme-sf-'));
  try{
    var run1=function(a){ return cp.spawnSync(process.execPath,a,{cwd:proj,encoding:'utf8'}); };
    fs.mkdirSync(path.join(proj,'.git'));
    fs.writeFileSync(path.join(proj,'draft.md'),'Dear board, buy the company. See https://example.com/x for the numbers.\n');
    fs.writeFileSync(path.join(proj,'brief.md'),'CEO. Get a yes.\n');
    var run=run1([path.join(S,'new-run.js'),'--draft','draft.md','--brief','brief.md','--name','sf','--session-model','Test Session Model','--model-2','Test Model B']).stdout.trim();
    ['seat-1','seat-2'].forEach(function(seat){
      run1([path.join(S,'packet.js'),'--rate','--run',run,'--round','01-sparring','--seat',seat]);
      var a=path.join(run,'rounds','01-sparring',seat+'.answer.md'); fs.writeFileSync(a,'RATING: 6/10\nThe ask lands late.\n');
      run1([path.join(S,'check-answer.js'),a,'--run',run]);
    });
    var out=run1([path.join(S,'render-record.js'),'--run',run,'--short']).stdout;
    var NAMES=[['**Crew:**','crew line'],['**Seats:**','Seats line'],['**Models:**','Models line'],['**Log:**','Log line'],['Wrote combat-writing/.gitignore','ignore file'],['This brief is now the project','kept brief'],['Every number is one seat','legend'],['The model seat-2 reads on','rank'],['The draft holds an address','link'],['|','scoreboard'],['Brief:','brief line'],['Board:','board\'s path'],['Seat key:','seat key']];
    var paras=out.split(/\n\s*\n/).map(function(x){ return x.trim(); }).filter(Boolean);
    check(paras.length>=10,'the terminal sentence\'s fixture: render-record.js --short printed '+paras.length+' paragraphs, too few to prove anything: '+JSON.stringify(out.slice(0,300)));
    // The order the README's sparring and battle blocks are held to is the renderer's own.
    check(/^\| Seat \|/.test(paras[0]||'')&&/^\*\*Crew:\*\*/.test(paras[1]||''),'render-record.js --short: a round\'s result opens with the scoreboard, the crew line under it; got '+JSON.stringify(paras.slice(0,2).map(function(x){ return x.slice(0,60); })));
    paras.forEach(function(para){
      var n=NAMES.filter(function(x){ return para.indexOf(x[0])===0; })[0];
      check(!!n,'docs/plugin-map.md: the short form prints a paragraph no phrase of this test names, so the Shows row cannot be said to list it: '+JSON.stringify(para.slice(0,120)));
      if(n)check(shows.indexOf(n[1])>=0,'docs/plugin-map.md: the Shows row of the result hook must name the '+n[1]+', which the short form prints ('+JSON.stringify(para.slice(0,80))+')');
    });
  }finally{ fs.rmSync(proj,{recursive:true,force:true}); }
})();

// THE COST LINE (card 625, MEDIUM 5): a measured round, named, host included.
(function(){
  var cost=(/^\*\*Cost\.\*\*[^\n]*$/m.exec(p)||[''])[0];
  check(/Measured \d{4}-\d\d-\d\d on Claude Code \d+\.\d+\.\d+/.test(cost)&&/`\/cw:[a-z]+[^`]*`/.test(cost)&&/\$\d+\.\d\d/.test(cost)&&/\bhost\b/.test(cost),'plugins/combat-writing/README.md: the cost paragraph must name its measured round: "Measured" with the date and the Claude Code version, the command, a dollar figure, and the host session in the figure; it reads '+JSON.stringify(cost));
})();

failures.forEach(function(f){console.log('FAIL '+f);});
console.log((failures.length?'readme_check: '+failures.length+' failure(s), ':'readme_check: all passed, ')+passes+' checks');
process.exit(failures.length?1:0);
