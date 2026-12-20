// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// map_check.js: docs/plugin-map.md, the plugin on one page (Part 89, 2026-11-02), cannot drift
// from the folders it describes. The founder, 2026-11-02: he could not name everything in the
// plugin nor all its commands; the map is the page he reads, and a list copied by hand rots
// (the living law's Section 8), so every row set on it is compared to its source here.
//
// What it pins (the row sets, never the prose beside them):
//   - section 1: the `/cw:<name>` rows equal the skill folders under plugins/combat-writing/skills/
//     less `combat-writing`, the method skill, which is no command.
//   - section 5: the hook rows equal the script basenames hooks.json runs; the `crew_*` rows equal
//     the tool names server.js registers; the key-field rows equal the add-on's userConfig fields.
//   - section 6: the script rows equal the files in plugins/combat-writing/scripts/.
//   - section 7: the check rows equal the files in tests/ and screen/tests/; the eval names equal
//     the case folders under plugins/combat-writing/evals/; every count of cases the evals README
//     writes ("Ten cases", "the ten cases together"), as a word or in digits, equals the number of
//     those folders (card 625, LOW 11: it said nine where it held ten).
//   - the checklist's count of the files under hooks/ the live proofs' hash covers equals the hooks/
//     files in PROVED_FILES of tests/live_all.js (card 625, the Fable read's LOW 6: it said five where
//     the list held six).
//   - the map carries the CC header, as every file under docs/ does (license_check.js holds the rule;
//     this check reads the first line so a map without it fails here by name too).
//
// Run from the repository root: node tests/map_check.js. Exit 0 on pass, 1 on any failure, one
// printed line per missing or extra row.

var fs=require('fs'), path=require('path');
var root=path.resolve(__dirname,'..');
var plugin=path.join(root,'plugins','combat-writing');
var addon=path.join(root,'plugins','combat-writing-crew');
var mapPath=path.join(root,'docs','plugin-map.md');
var fails=[];
function fail(s){ fails.push(s); }

var map=fs.readFileSync(mapPath,'utf8');
if(map.split('\n')[0]!=='<!-- SPDX-License-Identifier: CC-BY-NC-SA-4.0 -->')fail('docs/plugin-map.md: the first line is not the CC header');

// The sections, by their `## ` heading; each holds its lines.
var sections={}, current=null;
map.split('\n').forEach(function(line){
  var m=/^## (.*)$/.exec(line);
  if(m){ current=m[1]; sections[current]=[]; return; }
  if(current)sections[current].push(line);
});
function section(prefix){
  var key=Object.keys(sections).filter(function(k){ return k.indexOf(prefix)===0; })[0];
  if(!key){ fail('docs/plugin-map.md: no section headed "'+prefix+'"'); return []; }
  return sections[key];
}
// The first code span of every table row in a section, filtered by a pattern.
function rowSpans(lines,pattern){
  var out=[];
  lines.forEach(function(line){
    if(line.charAt(0)!=='|')return;
    var cell=line.split('|')[1]||'';
    var m=/`([^`]+)`/.exec(cell);
    if(m&&pattern.test(m[1]))out.push(m[1]);
  });
  return out;
}
function compare(label,rows,disk){
  var seen={};
  rows.forEach(function(r){ if(seen[r])fail(label+': the map lists '+r+' twice'); seen[r]=true; });
  disk.forEach(function(d){ if(!seen[d])fail(label+': on disk and not on the map: '+d); });
  var ondisk={}; disk.forEach(function(d){ ondisk[d]=true; });
  rows.forEach(function(r){ if(!ondisk[r])fail(label+': on the map and not on disk: '+r); });
}
function listDir(dir,keep){
  return fs.readdirSync(dir).filter(function(f){ return keep(f,path.join(dir,f)); }).sort();
}

// 1. The commands.
var skills=listDir(path.join(plugin,'skills'),function(f,p){ return fs.statSync(p).isDirectory()&&f!=='combat-writing'; });
compare('commands',rowSpans(section('1.'),/^\/cw:/).map(function(s){ return s.replace(/^\/cw:/,''); }),skills);

// 5. The hooks, the add-on's tools, the key fields.
var hooksJson=JSON.parse(fs.readFileSync(path.join(plugin,'hooks','hooks.json'),'utf8'));
var hookFiles=[];
Object.keys(hooksJson.hooks).forEach(function(ev){
  hooksJson.hooks[ev].forEach(function(entry){
    (entry.hooks||[]).forEach(function(h){
      var m=/hooks\/([a-z-]+\.js)/.exec(h.command||'');
      if(m&&hookFiles.indexOf(m[1])<0)hookFiles.push(m[1]);
    });
  });
});
var five=section('5.');
compare('hooks',rowSpans(five,/\.js$/),hookFiles.sort());
var server=fs.readFileSync(path.join(addon,'server.js'),'utf8');
var tools=[], re=/\{name:'(crew_[a-z_]+)'/g, m;
while((m=re.exec(server)))if(tools.indexOf(m[1])<0)tools.push(m[1]);
compare('add-on tools',rowSpans(five,/^crew_/),tools.sort());
var manifest=JSON.parse(fs.readFileSync(path.join(addon,'.claude-plugin','plugin.json'),'utf8'));
var fields=Object.keys(manifest.userConfig||{}).sort();
compare('key fields',rowSpans(five,/_(key|model)$/),fields);

// 6. The scripts.
var scripts=listDir(path.join(plugin,'scripts'),function(f){ return /\.js$/.test(f); });
compare('scripts',rowSpans(section('6.'),/^[a-z-]+\.js$/),scripts);

// 7. The checks and the evals.
var seven=section('7.');
var tests=listDir(path.join(root,'tests'),function(f){ return /\.js$/.test(f); }).map(function(f){ return 'tests/'+f; });
var screenTests=listDir(path.join(root,'screen','tests'),function(f){ return /\.py$/.test(f); }).map(function(f){ return 'screen/tests/'+f; });
compare('checks',rowSpans(seven,/^(tests|screen\/tests)\//),tests.concat(screenTests));
var evalsDir=path.join(plugin,'evals');
var evals=listDir(evalsDir,function(f,p){ return fs.statSync(p).isDirectory()&&f!=='results'; });
var evalLine=seven.filter(function(l){ return l.indexOf('eval cases')>=0; })[0]||'';
var evalNames=[], er=/`([a-z0-9-]+)`/g;
while((m=er.exec(evalLine)))evalNames.push(m[1]);
compare('evals',evalNames,evals);
(function(){
  var WORDS=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
  var text=fs.readFileSync(path.join(evalsDir,'README.md'),'utf8'), counts=[], cr=/\b([A-Za-z]+|\d+) cases\b/g, c;
  while((c=cr.exec(text))){ var w=c[1].toLowerCase(), n=/^\d+$/.test(w)?Number(w):WORDS.indexOf(w); if(n>=0||/^\d+$/.test(w))counts.push([c[0],n]); }
  if(!counts.length)fail('evals/README.md: names no count of its cases ("Ten cases"), so the count cannot be held to the folders');
  counts.forEach(function(x){ if(x[1]!==evals.length)fail('evals/README.md: "'+x[0]+'" counts '+x[1]+' cases, and the folder holds '+evals.length); });
})();
// Item 18d (Astra's report on 10d4ea3): the validator lists eight skills, cw:combat-writing among them, while the READMEs
// and the map said the plugin runs skills as "the seven commands". Each place that counts the skills names the eighth.
['plugins/combat-writing/README.md','README.md','docs/plugin-map.md'].forEach(function(rel){
  var t=fs.readFileSync(path.join(root,rel),'utf8');
  if(/the seven commands are skills\)/.test(t)||!/eight skills \([^)]*`combat-writing`/.test(t))fail('item 18d: '+rel+' must count eight skills and name the eighth, combat-writing');
});
if(!fs.existsSync(path.join(plugin,'skills','combat-writing','SKILL.md')))fail('item 18d: the eighth skill is gone; this check reads it');
// Item 18c (Astra's report on 10d4ea3): the evals README said every case is capped at 40 turns while date-after-cutoff
// allows 60. Every case whose max_turns is not the README's stated cap is named beside its own number.
var evReadme=fs.readFileSync(path.join(evalsDir,'README.md'),'utf8'), capM=/capped at (\d+) turns/.exec(evReadme), cap=capM?parseInt(capM[1],10):null;
evals.forEach(function(e){
  var pm=/^max_turns:\s*(\d+)/m.exec(fs.readFileSync(path.join(evalsDir,e,'prompt.md'),'utf8')), t=pm?parseInt(pm[1],10):null;
  if(t!==null&&t!==cap&&!new RegExp('`'+e+'`[^.|]*\\b'+t+' turns|'+t+' turns[^.|]*`'+e+'`').test(evReadme))fail('item 18c: evals/'+e+' allows '+t+' turns and the evals README says '+cap+' without naming it');
});
// Item 18b (Astra's report on 10d4ea3): a second count of the eval cases, "six cases", sat beside the list of eight.
// A number written next to the word cases anywhere in the map must be the count of the folders.
var NUMS={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12};
(map.match(/\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+) eval cases\b|`evals\/`, (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+) cases\b/gi)||[]).forEach(function(hit){
  var w=hit.replace(/^`evals\/`, /,'').split(' ')[0].toLowerCase(), n=NUMS[w]!==undefined?NUMS[w]:parseInt(w,10);
  if(n!==evals.length)fail('item 18b: the map says "'+hit+'" and plugins/combat-writing/evals/ holds '+evals.length);
});

// The cloud audit of 7eaa8d8 (L5): two rows still told the old method, a sparring read that rates first and a check of
// the number against the words. Feedback is the default, and no check reads a rating against what the words say.
var sparRow=(/^\| `\/cw:sparring` \|[^\n]*/m.exec(map)||[''])[0], ratingRow=(/^\| `tests\/rating_contract_check\.js` \|[^\n]*/m.exec(map)||[''])[0];
if(!sparRow||/answers with `RATING: X\/10` first/.test(sparRow)||!/with `rate`/.test(sparRow))fail('L5: the /cw:sparring row must say feedback by default and the rating line only with `rate`');
if(!ratingRow||/number against the words/.test(ratingRow))fail('L5: the rating_contract_check row must not say the number is held against the words');

// The checklist's count of the files under hooks/ the live proofs' hash covers equals the list in tests/live_all.js (card 625, the Fable read's LOW 6).
(function(){
  var WORDS=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
  var listed=(/var PROVED_FILES=\[([^\]]*)\]/.exec(fs.readFileSync(path.join(root,'tests','live_all.js'),'utf8'))||['',''])[1].match(/'hooks\/[^']+'/g)||[];
  var m=/The hash covers the (\w+) files under `hooks\/`/.exec(fs.readFileSync(path.join(root,'docs','directory-checklist.md'),'utf8'));
  var said=m?(WORDS.indexOf(m[1].toLowerCase())>=0?WORDS.indexOf(m[1].toLowerCase()):Number(m[1])):null;
  if(!listed.length)fail('tests/live_all.js: no file under hooks/ found in PROVED_FILES');
  else if(said!==listed.length)fail('docs/directory-checklist.md: "The hash covers the '+(m?m[1]:'?')+' files under `hooks/`", and tests/live_all.js hashes '+listed.length);
})();
if(fails.length){ fails.forEach(function(f){ console.log('FAIL '+f); }); process.exit(1); }
console.log('map_check: pass ('+skills.length+' commands, '+hookFiles.length+' hooks, '+tools.length+' tools, '+fields.length+' key fields, '+scripts.length+' scripts, '+(tests.length+screenTests.length)+' checks, '+evals.length+' evals)');
