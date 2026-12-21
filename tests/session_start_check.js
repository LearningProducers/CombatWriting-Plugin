// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// session_start_check.js: the first-session line (Part 83, 2026-10-31). How a person who installs
// the plugin learns the crew add-on is not there. No hook event fires on install, so the first
// SessionStart is the moment, and a sentinel in the plugin's data folder makes it fire once.
// Part 128: the hook learns that folder from its environment alone (CLAUDE_PLUGIN_DATA), the
// command in hooks.json names ${CLAUDE_PLUGIN_ROOT} and no other variable, and the check is
// skipped only when the hook can see its sentinel. Part 129 (issue 210): the sentinel is the proof
// the check ran, so it is written only when the measurement came back; a start where it did not
// writes nothing, and the next start measures again. The voice count of Part 83 is gone with the
// board's speech (the outside rating of 23bf809): the hook runs no `say`.
//
// What it pins, with the REAL hook as a child process, a fake `claude` (and a `say` that records
// any call, to prove none is made) in a folder that is the whole of the child's PATH, and a
// temporary data folder in the hook's CLAUDE_PLUGIN_DATA:
//   - The sweep of the fence's old records at every start.
//   - First start, the add-on absent: the ready line, then the add-on line (no install command in
//     it: it points at /cw:help crew), in hookSpecificOutput.additionalContext alone; the sentinel
//     `first-session` written with what was measured; only `plugin list` run.
//   - Second start on the same data folder: the ready line alone.
//   - First start with the add-on present: the ready line alone; the sentinel still written.
//   - A `claude` that fails: the plugin cache is read instead, present and absent; neither read:
//     no line, NO sentinel, and the next start measures again until it comes back.
//   - No data folder, or one that cannot be made: every start measures, nothing written.
//   - An argument is never read. The tests' old switch, CW_SESSION_PROBE, runs nothing.
//   - No case carries a systemMessage key (issue 165).
//   - hooks.json: the SessionStart command is node on the hook file under ${CLAUDE_PLUGIN_ROOT},
//     alone; the marketplace entry for cw depends on the add-on and plugin.json declares none.
//
// Run from the repo root:   node tests/session_start_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var root=path.join(__dirname,'..');
var plugin=path.join(root,'plugins','combat-writing');
var hook=path.join(plugin,'hooks','session-start.js');
var lib=require(path.join(plugin,'scripts','lib.js'));
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function read(p){ return fs.readFileSync(p,'utf8'); }
var LINE='Combat Writing ready. /cw:help for the guide.';
var outs=[];
var tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cw-session-'));
function fakes(dir,claudeOut,sayOut,claudeExit,sayExit){
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'claude'),'#!/bin/sh\necho "$@" >> "'+dir+'/calls"\n'+(claudeExit?'exit '+claudeExit+'\n':'')+'printf %s "'+claudeOut.replace(/"/g,'\\"')+'"\n');
  fs.writeFileSync(path.join(dir,'say'),'#!/bin/sh\necho "$@" >> "'+dir+'/calls"\n'+(sayExit?'exit '+sayExit+'\n':'')+'printf %s "'+sayOut.replace(/"/g,'\\"')+'"\n');
  fs.chmodSync(path.join(dir,'claude'),493); fs.chmodSync(path.join(dir,'say'),493);
}
// dataDir reaches the hook as production hands it, in CLAUDE_PLUGIN_DATA; null is a host that names
// no folder. args is for the one case that proves an argument is ignored.
// The fakes reach the hook the way the real commands do: the fake folder is the child's whole
// PATH, so `claude` and `say` are the fakes or are not there. The platform the child is started
// as is the fake folder's `platform` file, a Mac with none, set by a file of the test's own that
// node loads before the hook (NODE_OPTIONS); the hook itself reads no switch.
var asPlatform=path.join(tmp,'as-platform.js');
fs.writeFileSync(asPlatform,'if(process.env.FAKE_PLATFORM)Object.defineProperty(process,"platform",{value:process.env.FAKE_PLATFORM});\n');
function run(fakeDir,dataDir,env,args){
  var plat='darwin'; try{ plat=fs.readFileSync(path.join(fakeDir,'platform'),'utf8').trim()||'darwin'; }catch(x){}
  var e=Object.assign({},process.env,{PATH:fakeDir,NODE_OPTIONS:'--require '+JSON.stringify(asPlatform),FAKE_PLATFORM:plat},env||{});
  delete e.CW_SESSION_PROBE;
  if(env&&env.CW_SESSION_PROBE)e.CW_SESSION_PROBE=env.CW_SESSION_PROBE;
  delete e.CLAUDE_PLUGIN_DATA; if(dataDir)e.CLAUDE_PLUGIN_DATA=dataDir;
  var r=cp.spawnSync(process.execPath,[hook].concat(args||[]),{encoding:'utf8',env:e,cwd:tmp});
  var out=null; try{ out=JSON.parse((r.stdout||'').trim().split('\n')[0]); }catch(x){}
  outs.push(out);
  var ctx=out&&out.hookSpecificOutput&&typeof out.hookSpecificOutput.additionalContext==='string'?out.hookSpecificOutput.additionalContext:null;
  return {r:r,out:out,lines:ctx!==null?ctx.split('\n'):[]};
}
var LIST_ABSENT='Installed plugins:\n\n  cw@learning-producers\n    Version: 0.8.34\n';
var LIST_PRESENT='Installed plugins:\n\n  combat-writing-crew@learning-producers\n    Version: 0.5.12\n\n  cw@learning-producers\n';
var SAY_ONE='Ava (Premium)       en_US    # Hello! My name is Ava.\nAlbert              en_US    # Hello! My name is Albert.\nAmelie (Premium)    fr_CA    # Bonjour! Je m\'appelle Amelie.\n';
var SAY_THREE='Allison (Enhanced)  en_US    # Hello! My name is Allison.\nAva (Premium)       en_US    # Hello! My name is Ava.\nNathan (Enhanced)   en_US    # Hello! My name is Nathan.\nAlbert              en_US    # Hi.\n';

// THE SWEEP AT THE SESSION START (issue 261). The fence keeps one small file per start of a
// reader under <data>/seat-scope/<session>/, its paths carrying the run folder's name, and swept
// them only when a later reader started: a person who stopped running rounds kept them. Every
// session start now runs the fence's own sweep: a session's folder 30 days past its last start
// or first call loses the hook's record files and goes when nothing else is in it; a newer one
// stays; a file there that is not the hook's stays, and its folder with it; a link is never
// entered; with no folder of records nothing is made.
var dS=path.join(tmp,'d-sweep'), baseS=path.join(dS,'seat-scope'), fS=path.join(tmp,'f-sweep');
fakes(fS,LIST_PRESENT,SAY_THREE);
function agedDir(name,days,files){ var d=path.join(baseS,name); fs.mkdirSync(d,{recursive:true}); (files||[]).forEach(function(f){ fs.writeFileSync(path.join(d,f),'{}\n'); }); var t=new Date(Date.now()-days*86400000); fs.utimesSync(d,t,t); return d; }
var oldDir=agedDir('sess-old',31,['start-abc-1.json','agent-a1.json','claim-a1-abc-1.json']);
var newDir=agedDir('sess-new',29,['start-abc-2.json']);
var mixedDir=agedDir('sess-mixed',40,['agent-a2.json','notes.txt']);
var outsideS=path.join(tmp,'sweep-outside'); fs.mkdirSync(outsideS); fs.writeFileSync(path.join(outsideS,'start-abc-3.json'),'{}\n');
fs.symlinkSync(outsideS,path.join(baseS,'sess-link')); var tOld=new Date(Date.now()-40*86400000); try{ fs.lutimesSync(path.join(baseS,'sess-link'),tOld,tOld); }catch(x){}
fs.utimesSync(outsideS,tOld,tOld);
var sw=run(fS,dS);
check(sw.r.status===0&&sw.r.stderr===''&&sw.lines[0]===LINE,'the sweep: the session start answers as it always does, got exit '+sw.r.status+' '+sw.r.stderr);
check(!fs.existsSync(oldDir),'the sweep: a session\'s folder 31 days past its last record must be removed at the session start, found '+(fs.existsSync(oldDir)?fs.readdirSync(oldDir).join(','):''));
check(fs.existsSync(path.join(newDir,'start-abc-2.json')),'the sweep: a session\'s folder 29 days old must stay with its record');
check(fs.existsSync(mixedDir)&&fs.readdirSync(mixedDir).join(',')==='notes.txt','the sweep: the hook\'s own record files go, a file that is not the hook\'s stays and its folder with it, got '+(fs.existsSync(mixedDir)?fs.readdirSync(mixedDir).join(','):'no folder'));
check(fs.existsSync(path.join(outsideS,'start-abc-3.json'))&&fs.lstatSync(path.join(baseS,'sess-link')).isSymbolicLink(),'the sweep: a link standing as a session\'s folder is never entered, and the folder it points at keeps its files');
var dNone=path.join(tmp,'d-sweep-none'); run(fS,dNone);
check(!fs.existsSync(path.join(dNone,'seat-scope')),'the sweep: with no folder of records the session start makes none');
check(/require\('\.\/seat-scope\.js'\)\.sweepAll\(dataDir\)/.test(read(hook))&&!/unlinkSync|rmdirSync|rmSync/.test(read(hook)),'the sweep: the session start runs the fence\'s own sweep and holds no remove of its own');

// 1. First start: absent add-on.
var f1=path.join(tmp,'f1'), d1=path.join(tmp,'d1');
fakes(f1,LIST_ABSENT,SAY_ONE);
var a=run(f1,d1);
check(a.r.status===0&&a.r.stderr===''&&a.out,'first start: exit '+a.r.status+' '+a.r.stderr);
check(a.lines.length===2&&a.lines[0]===LINE,'first start: two lines, the ready line first: '+JSON.stringify(a.lines));
check(a.lines[1]==='The crew add-on is not installed: the crew is the two fresh readers, one company\'s models, and the plugin is whole that way. Other companies\' models sit only through the add-on, a separate plugin on the person\'s own keys: /cw:help crew says how. Say nothing of this unless the person asks.','first start: the add-on line: '+a.lines[1]);
// The first word about the add-on names no install command (issue 261): a copy of the plugin from the directory must not
// hand the host a line that installs a plugin the directory did not read. /cw:help crew is where the line stands.
check(a.lines.join('\n').indexOf(lib.ADDON_INSTALL)<0&&!/\/plugin install|--marketplace|Groq/.test(a.lines.join('\n'))&&/\/cw:help crew/.test(a.lines[1]),'first start: no line handed to the host holds an install command, a marketplace or a provider\'s name; the add-on line points at /cw:help crew: '+JSON.stringify(a.lines));
check(/\/plugin install combat-writing-crew --marketplace/.test(read(path.join(root,'plugins','combat-writing','skills','help','SKILL.md'))),'the test\'s own ground: /cw:help crew carries the install line');
check(a.out.hookSpecificOutput&&a.out.hookSpecificOutput.hookEventName==='SessionStart'&&Object.keys(a.out).join()==='hookSpecificOutput'&&Object.keys(a.out.hookSpecificOutput).sort().join()==='additionalContext,hookEventName','first start: hookSpecificOutput for SessionStart with additionalContext is the whole object, no systemMessage: '+JSON.stringify(Object.keys(a.out)));
var sent=path.join(d1,'first-session');
check(fs.existsSync(sent),'first start: the sentinel is written');
var sj=null; try{ sj=JSON.parse(read(sent)); }catch(x){}
check(sj&&sj.addon&&sj.addon.present===false&&sj.addon.by==='claude plugin list'&&sj.voices===undefined&&/^\d{4}-/.test(sj.at),'first start: the sentinel records what was measured: '+read(sent));
check(fs.readdirSync(d1).join()==='first-session','first start: nothing but the sentinel in the data folder');
var calls=read(path.join(f1,'calls')).trim().split('\n');
check(calls.length===1&&calls[0]==='plugin list','first start: only plugin list is run (never an install, never say): '+JSON.stringify(calls));
// 2. Second start: the ready line alone.
var b=run(f1,d1);
check(b.r.status===0&&b.lines.length===1&&b.lines[0]===LINE,'second start: the ready line alone: '+JSON.stringify(b.lines));
check(read(path.join(f1,'calls')).trim().split('\n').length===1,'second start: nothing measured again');
// 3. First start with everything there: the ready line alone, the sentinel written.
var f3=path.join(tmp,'f3'), d3=path.join(tmp,'d3');
fakes(f3,LIST_PRESENT,SAY_THREE);
var c=run(f3,d3);
check(c.r.status===0&&c.lines.length===1&&c.lines[0]===LINE,'all there: the ready line alone: '+JSON.stringify(c.lines));
var s3=JSON.parse(read(path.join(d3,'first-session')));
check(s3.addon.present===true&&s3.voices===undefined,'all there: the sentinel names the add-on present and no voices: '+JSON.stringify(s3));
// 5. claude fails: the plugin cache is read, present and absent.
var f5=path.join(tmp,'f5'), home5=path.join(tmp,'home5');
fakes(f5,'',SAY_THREE,1);
fs.mkdirSync(path.join(home5,'.claude','plugins','cache','learning-producers','combat-writing-crew','0.5.12'),{recursive:true});
var e5=run(f5,path.join(tmp,'d5'),{HOME:home5});
check(e5.lines.length===1&&JSON.parse(read(path.join(tmp,'d5','first-session'))).addon.by==='plugin cache'&&JSON.parse(read(path.join(tmp,'d5','first-session'))).addon.present===true,'claude fails, add-on in the cache: present by the cache: '+JSON.stringify(e5.lines));
var home6=path.join(tmp,'home6'); fs.mkdirSync(path.join(home6,'.claude','plugins','cache','learning-producers','cw'),{recursive:true});
var e6=run(f5,path.join(tmp,'d6'),{HOME:home6});
check(e6.lines.length===2&&/^The crew add-on is not installed/.test(e6.lines[1])&&JSON.parse(read(path.join(tmp,'d6','first-session'))).addon.by==='plugin cache','claude fails, add-on not in the cache: the add-on line by the cache: '+JSON.stringify(e6.lines));
// 5b. A measurement that did not come back (issue 210, Part 129). The sentinel is the proof the check
// ran, so a start where the add-on or the Mac's voice list could not be read writes none: the next
// start measures again, and the sentinel is written at the first start where both came back.
function sentinelOf(dir){ var p=path.join(dir,'first-session'); if(!fs.existsSync(p))return null; try{ return JSON.parse(read(p)); }catch(x){ return {unparsed:read(p)}; } }
function measuredWhole(s){ return !!s&&!!s.addon&&typeof s.addon.present==='boolean'&&s.addon.by!=='unmeasured'&&s.voices===undefined; }
// The add-on unmeasured: `claude` fails and there is no cache to read.
var home7=path.join(tmp,'home7'); fs.mkdirSync(home7);
var f5c=path.join(tmp,'f5c'), d7=path.join(tmp,'d7');
fakes(f5c,'',SAY_THREE,1);
var e7=run(f5c,d7,{HOME:home7});
check(e7.r.status===0&&e7.r.stderr===''&&e7.lines.length===1&&e7.lines[0]===LINE,'add-on unmeasured (claude fails, no cache): the ready line alone, no line for a part nobody measured: '+JSON.stringify(e7.lines));
check(sentinelOf(d7)===null&&fs.existsSync(d7)&&fs.readdirSync(d7).length===0,'add-on unmeasured: the sentinel is written although the add-on was never measured, so this host is never measured again: '+JSON.stringify(sentinelOf(d7)));
var e7b=run(f5c,d7,{HOME:home7});
check(e7b.r.status===0&&e7b.lines.length===1&&callsIn(f5c).length===2&&sentinelOf(d7)===null,'add-on unmeasured, second start: measured again (two calls), still no sentinel: calls '+callsIn(f5c).length+' sentinel '+JSON.stringify(sentinelOf(d7)));
// The measurement comes back at the third start (the cache can be read now): the line, and the sentinel.
fs.mkdirSync(path.join(home7,'.claude','plugins','cache','learning-producers','cw'),{recursive:true});
var e7c=run(f5c,d7,{HOME:home7});
var s7=sentinelOf(d7);
check(e7c.lines.length===2&&/^The crew add-on is not installed/.test(e7c.lines[1])&&measuredWhole(s7)&&s7.addon.present===false&&s7.addon.by==='plugin cache','add-on unmeasured twice, measured at the third start: the add-on line and the sentinel written then, holding what was measured: '+JSON.stringify(e7c.lines)+' '+JSON.stringify(s7));
var e7d=run(f5c,d7,{HOME:home7});
check(e7d.lines.length===1&&e7d.lines[0]===LINE&&callsIn(f5c).length===3,'after the sentinel: the ready line alone, nothing measured again: calls '+callsIn(f5c).length);
// 6. No data folder: no memory, so every start measures and nothing is written.
function tree(dir){ var out=[]; (function walk(d){ fs.readdirSync(d).sort().forEach(function(n){ var p=path.join(d,n); out.push(path.relative(dir,p)); if(fs.statSync(p).isDirectory())walk(p); }); })(dir); return out.join('\n'); }
function callsIn(dir){ var p=path.join(dir,'calls'); return fs.existsSync(p)?read(p).trim().split('\n'):[]; }
var f6=path.join(tmp,'f6');
fakes(f6,LIST_ABSENT,SAY_ONE);
var before6=tree(tmp);
var g=run(f6,null);
check(g.r.status===0&&g.r.stderr===''&&g.lines.length===2&&g.lines[0]===LINE&&g.lines[1]===a.lines[1]&&Object.keys(g.out).sort().join()==='hookSpecificOutput','no data folder: the hook still measures and hands the host the same lines a first start does, in additionalContext alone: '+JSON.stringify(g.lines));
check(callsIn(f6).join()==='plugin list','no data folder: plugin list is run, nothing else: '+JSON.stringify(callsIn(f6)));
var g2=run(f6,null);
check(g2.lines.join('\n')===g.lines.join('\n')&&callsIn(f6).length===2,'no data folder, second start: measured again, the same lines (no memory, never silence): '+JSON.stringify(g2.lines)+' calls '+callsIn(f6).length);
check(tree(tmp).replace(/(^|\n)f6\/calls(?=\n|$)/,'')===before6,'no data folder: the hook wrote something (only the fake commands\' own call record may be new)');
var f6b=path.join(tmp,'f6b');
fakes(f6b,LIST_PRESENT,SAY_THREE);
var g3=run(f6b,null);
check(g3.r.status===0&&g3.lines.length===1&&g3.lines[0]===LINE&&callsIn(f6b).length===1,'no data folder, nothing lacking: measured, the ready line alone: '+JSON.stringify(g3.lines));
// A data folder the hook cannot make (its parent is a file): no sentinel can be seen, so every start measures.
var f7=path.join(tmp,'f7'), blocker=path.join(tmp,'blocker');
fakes(f7,LIST_ABSENT,SAY_ONE);
fs.writeFileSync(blocker,'a file where a folder would go\n');
var u=run(f7,path.join(blocker,'data'));
check(u.r.status===0&&u.r.stderr===''&&u.lines.length===2&&u.lines.join('\n')===a.lines.join('\n')&&callsIn(f7).join()==='plugin list'&&read(blocker)==='a file where a folder would go\n','a data folder that cannot be made: the hook measures and hands the host the lines a first start does, and writes nothing: '+JSON.stringify(u.lines)+' calls '+callsIn(f7).length);
var u2=run(f7,path.join(blocker,'data'));
check(u2.r.status===0&&u2.lines.join('\n')===u.lines.join('\n')&&callsIn(f7).length===2&&read(blocker)==='a file where a folder would go\n','a data folder that cannot be made, second start: measured again, the same lines (no sentinel seen, never silence): '+JSON.stringify(u2.lines)+' calls '+callsIn(f7).length);
// An argument is never read: the folder comes from the environment alone.
var d8=path.join(tmp,'d8'), f8=path.join(tmp,'f8');
fakes(f8,LIST_ABSENT,SAY_ONE);
var h8=run(f8,null,null,[d8]);
check(h8.r.status===0&&h8.lines.length===2&&!fs.existsSync(d8),'a folder handed as an argument is not made and not used: '+JSON.stringify(h8.lines)+' exists '+fs.existsSync(d8));
var h9=run(f8,d8,null,[path.join(tmp,'d9')]);
check(h9.lines.length===2&&fs.existsSync(path.join(d8,'first-session'))&&!fs.existsSync(path.join(tmp,'d9')),'with CLAUDE_PLUGIN_DATA set and an argument beside it, the sentinel lands in the environment\'s folder');
// Every sentinel any case above wrote, found by walking the whole temporary folder, holds a whole
// measurement: none records an unmeasured add-on, and none holds a voice list.
var written=tree(tmp).split('\n').filter(function(rel){ return path.basename(rel)==='first-session'; });
function whole(rel){ return measuredWhole(sentinelOf(path.dirname(path.join(tmp,rel)))); }
check(written.length>=5&&written.every(whole),'a sentinel the suite wrote holds an unmeasured add-on or a voice list, or fewer were written than the cases above write: '+JSON.stringify(written.filter(function(rel){ return !whole(rel); }))+' of '+written.length);
// No case prints on the screen: no systemMessage key in any output (issue 165).
check(outs.length>=10&&outs.every(function(o){ return o&&!('systemMessage' in o); }),'no run carries a systemMessage key: nothing prints on the screen at session start; got '+outs.map(function(o){return o?Object.keys(o).join('+'):'(none)';}).join(', '));
// 7. hooks.json, the manifests, the docs.
var hooks=JSON.parse(read(path.join(plugin,'hooks','hooks.json')));
var sh=hooks.hooks.SessionStart[0].hooks[0];
check(sh.command==='node "${CLAUDE_PLUGIN_ROOT}/hooks/session-start.js"'&&sh.args===undefined&&sh.timeout>=12,'hooks.json: the SessionStart command is node on the hook file under ${CLAUDE_PLUGIN_ROOT}, alone, with no argument and no other variable, and the timeout covers the 5 s budget: '+JSON.stringify(sh));
check(!/CLAUDE_PLUGIN_DATA/.test(read(path.join(plugin,'hooks','hooks.json'))),'hooks.json names CLAUDE_PLUGIN_DATA: the hook reads its data folder from the environment, never from the command line');
var market=JSON.parse(read(path.join(root,'.claude-plugin','marketplace.json')));
var cw=market.plugins.filter(function(p){return p.name==='cw';})[0];
check(cw&&Array.isArray(cw.dependencies)&&cw.dependencies.join()==='combat-writing-crew','marketplace.json: the cw entry depends on combat-writing-crew');
var manifest=JSON.parse(read(path.join(plugin,'.claude-plugin','plugin.json')));
check(manifest.dependencies===undefined,'plugin.json: declares no dependency (the directory copy must stay installable)');
var src=read(hook);
check(!/process\.platform|['"]say['"]/.test(src.replace(/\/\/[^\n]*/g,'')),'session-start.js: runs no say and reads no platform: the voice count is gone');
// THE TESTS' SWITCH IS GONE (issue 239). CW_SESSION_PROBE named a folder whose `claude` and `say`
// the hook ran in place of the real ones, so whoever could set a variable in the session chose
// two programs the hook started at session start. A folder named by it now runs nothing: the
// commands the hook finds are the ones on its PATH, here the fakes that say the add-on is there.
var planted=path.join(tmp,'planted'), plantedMark=path.join(tmp,'planted-ran');
fs.mkdirSync(planted);
['claude','say'].forEach(function(n){ fs.writeFileSync(path.join(planted,n),'#!/bin/sh\necho ran >> "'+plantedMark+'"\nexit 0\n'); fs.chmodSync(path.join(planted,n),493); });
var fp=path.join(tmp,'fp'); fakes(fp,LIST_PRESENT,SAY_THREE);
var pr=run(fp,path.join(tmp,'dp'),{CW_SESSION_PROBE:planted});
check(!fs.existsSync(plantedMark),'the tests\' switch: a folder named by CW_SESSION_PROBE had its commands run by the hook');
check(pr.lines.length===1&&callsIn(fp).join()==='plugin list','the tests\' switch: the hook must measure with the commands on its PATH, got lines '+JSON.stringify(pr.lines)+' calls '+JSON.stringify(callsIn(fp)));
check(!/CW_SESSION_PROBE|CW_[A-Z_]+/.test(src.replace(/\/\/[^\n]*/g,'')),'session-start.js: the code reads a CW_ variable; the tests reach it through PATH alone');
check(!/plugin\s*,\s*['"]install|plugin install/.test(src.replace(/\/\/[^\n]*/g,''))&&!/\bfetch\(|https?:\/\//.test(src.replace(/\/\/[^\n]*/g,'')),'session-start.js: never installs, fetches or holds a URL');
check(/^- \*\*What one install brings\.\*\*|\*\*What one install brings\.\*\* Installed from the Learning Producers marketplace/m.test(read(path.join(plugin,'README.md'))),'the plugin README has the What one install brings paragraph');
var help=read(path.join(plugin,'skills','help','SKILL.md'));
check(!/^## Voices$/m.test(help)&&!/`help voices`/.test(help)&&/champion, briefs, runs, files/.test(help),'help: no Voices section and no voices topic');
check(/first-session/.test(read(path.join(root,'CLAUDE.md')))&&new RegExp('^- The session-start hook:[^\\n]* Held by: [^\\n]*tests/session_start_check\\.js','m').test(read(path.join(root,'CLAUDE.md')))&&/The first-session line \(Part 83/.test(read(path.join(root,'RULINGS.md'))),'CLAUDE.md names the first-session line and its bullet names this check (issue 226), and RULINGS.md (issue 224) names the line with its part');
var NEXT=/the next start measures again/;
// Issue 270: the two READMEs were cut to short pages and say nothing of a measurement any more; the sentence stands on the
// map page, in the session start's own table, and each README points there.
check(/docs\/plugin-map\.md/.test(read(path.join(root,'README.md')))&&/docs\/plugin-map\.md/.test(read(path.join(plugin,'README.md'))),'the two READMEs point at the plugin map, where what a start does after a measurement that did not come back stands');
check(NEXT.test(read(path.join(root,'RULINGS.md')))&&/\| Writes \| the sentinel, one file in the data folder, and only when every measurement the start owed came back[^|]*nothing is recorded and the next start measures again\. \|/.test(read(path.join(root,'docs','plugin-map.md')))&&NEXT.test(read(path.join(root,'docs','directory-checklist.md')))&&NEXT.test(src),'RULINGS.md (issue 226: the sentence left CLAUDE.md, the checks above hold it in the hook), the plugin map, the checklist and the hook\'s own header each say what a start does after a measurement that did not come back: "the next start measures again" (Part 129)');
check(!/the sentinel is still written/.test(read(path.join(root,'CLAUDE.md')))&&!/the sentinel is still written/.test(read(path.join(root,'RULINGS.md'))),'CLAUDE.md or RULINGS.md still says the sentinel is written after a failed measurement (issue 210)');
check(/never carries `systemMessage`/.test(read(path.join(root,'RULINGS.md')))&&/prints nothing to the person/.test(read(path.join(plugin,'README.md')))&&/prints nothing to the person/.test(read(path.join(root,'docs','plugin-map.md'))),'RULINGS.md (issue 226: the sentence left CLAUDE.md), the plugin README and the plugin map say the hook prints nothing to the person (issue 165)');

fs.rmSync(tmp,{recursive:true,force:true});
failures.forEach(function(f){console.log('FAIL '+f);});
console.log((failures.length?'session_start_check: '+failures.length+' failure(s), ':'session_start_check: all passed, ')+passes+' checks');
process.exit(failures.length?1:0);
