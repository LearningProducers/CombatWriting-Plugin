// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// known_limits_check.js: docs/known-limits.md holds the bug bar, the scope and every known limit, and
// each limit names what holds it.
//
// What it pins:
//   - The file has three sections, in order: "## The bug bar", "## Scope" and "## Known limits", each with text.
//   - Every limit is a "### " heading under "## Known limits" with an id line `Id: KL-<word>` and one
//     "Held by:" line. The line names either test files, each in backticks and present under tests/, and each
//     holding the limit's id (the check that pins it carries the id in its text), or "a decision", followed on
//     the same line by the place the decision is recorded (PLAN.md and a Part number present there).
//   - No two limits share an id.
//   - The check refuses a doc whose limit names no test and no decision, and one whose named test does not
//     hold the id: it is run on two such documents written here before it reads the real one.
//
// Run from the repository root: node tests/known_limits_check.js. Exit 0 on pass, 1 on any failure, one line per failure.
'use strict';
var fs=require('fs'), path=require('path');
var root=path.join(__dirname,'..');
var failures=[], checks=0;
function check(ok,msg){ checks++; if(!ok)failures.push(msg); }

function read(rel){ try{ return fs.readFileSync(path.join(root,rel),'utf8'); }catch(e){ return null; } }

// The faults of one document, as lines; none when it holds.
function faultsOf(doc,fileText){
  var out=[];
  if(typeof doc!=='string'){ out.push('docs/known-limits.md is missing'); return out; }
  var heads=['## The bug bar','## Scope','## Known limits'], at=heads.map(function(h){ return doc.indexOf('\n'+h+'\n'); });
  heads.forEach(function(h,i){ if(at[i]<0)out.push('no section "'+h+'"'); });
  if(out.length)return out;
  if(!(at[0]<at[1]&&at[1]<at[2]))out.push('the three sections are out of order');
  [0,1].forEach(function(i){ if(!doc.slice(at[i]+heads[i].length+2,at[i+1]).trim())out.push('section "'+heads[i]+'" is empty'); });
  var limits=doc.slice(at[2]+heads[2].length+2).split(/\n(?=### )/).filter(function(b){ return /^### /.test(b); });
  if(!limits.length)out.push('no limit under "## Known limits"');
  var seen={};
  limits.forEach(function(b){
    var title=b.split('\n')[0].slice(4).trim(), id=(/^Id: (KL-[a-z0-9-]+)$/m.exec(b)||[])[1];
    if(!id){ out.push('"'+title+'": no line "Id: KL-<word>"'); return; }
    if(seen[id])out.push('"'+title+'": the id '+id+' is used twice'); seen[id]=true;
    var held=b.split('\n').filter(function(l){ return /^Held by: /.test(l); });
    if(held.length!==1){ out.push('"'+title+'": '+(held.length?'more than one':'no')+' "Held by:" line'); return; }
    var line=held[0], tests=[], m, re=/`(tests\/[A-Za-z0-9_.-]+\.js)`/g;
    while((m=re.exec(line)))tests.push(m[1]);
    if(tests.length){
      tests.forEach(function(t){
        var src=fileText(t);
        if(src===null)out.push('"'+title+'": '+t+' does not exist');
        else if(src.indexOf(id)<0)out.push('"'+title+'": '+t+' holds no check carrying '+id);
      });
    }else if(/^Held by: a decision\b/.test(line)){
      var part=/PLAN\.md Part (\d+)/.exec(line), plan=fileText('PLAN.md')||'';
      if(!part)out.push('"'+title+'": the decision names no PLAN.md Part');
      else if(plan.indexOf('\n## Part '+part[1]+'.')<0&&plan.indexOf('\n## Part '+part[1]+' ')<0&&plan.indexOf('\n## Part '+part[1]+'\n')<0)out.push('"'+title+'": PLAN.md has no Part '+part[1]);
    }else out.push('"'+title+'": "Held by:" names no test and no decision');
  });
  return out;
}

// The check refuses what it exists to refuse.
var good='# x\n\n## The bug bar\n\nA bar.\n\n## Scope\n\nA scope.\n\n## Known limits\n\n';
var noHold=faultsOf(good+'### A limit\n\nId: KL-a\n\nIt is so.\n\nHeld by: nothing at all\n',read);
check(noHold.length===1&&/names no test and no decision/.test(noHold[0]),'the check refuses a limit that names no test and no decision; got '+JSON.stringify(noHold));
var noId=faultsOf(good+'### A limit\n\nId: KL-not-in-any-test-zz9\n\nHeld by: `tests/known_limits_check.js`\n',function(t){ return t==='tests/known_limits_check.js'?'no such id here':read(t); });
check(noId.length===1&&/holds no check carrying KL-not-in-any-test-zz9/.test(noId[0]),'the check refuses a test that does not hold the id; got '+JSON.stringify(noId));
check(faultsOf(null,read).length===1,'the check refuses a missing document');

// The real document.
faultsOf(read('docs/known-limits.md'),read).forEach(function(f){ check(false,'docs/known-limits.md: '+f); });

failures.forEach(function(f){ console.log('FAIL '+f); });
console.log('known_limits_check: '+(failures.length?failures.length+' failure(s), ':'all passed, ')+checks+' checks');
process.exit(failures.length?1:0);
