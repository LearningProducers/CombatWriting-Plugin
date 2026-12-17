// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// champion.js: records the Champion stage (steps 15 to 19) on a run: the piece as shipped, each
// result as it comes, and the insights that outlive the run (issue 13). The
// only writer of canon, results and the vault.
//
//   node champion.js --run <run folder> --kind shipped|result|insight --file <inbox file>
//                    [--page <inbox file> [--digest]] [--live no|unreached] [--at <time>]
//   node champion.js --run <run folder> --next
//
// Everything the person typed reaches this script as a file cut from the inbox, never as inline
// text (the packet rule, applied to champion). --at dates an entry to when it happened (any form
// Date parses; stored as ISO, UTC); it defaults to now. The log's ts stays the write time.
//
// shipped: freezes the newest draft as canon, byte for byte. The first `shipped` writes canon.md;
//   a later one compares the newest draft's SHA-256 with the newest canon's: equal, the same
//   canon shipped again through another channel and no file is written; different, a revised
//   draft came after the canon and canon-2.md is written, numbered like the drafts. The files
//   decide. The text: the first address in it (lib.URL_RE) is the link, the host name cut from
//   it by string; the rest of the words are the channel ("LinkedIn post", "email to Dana Ruiz").
//   The page: the host opens the address once, by its own route (a shell fetch, or its web tool
//   when it has no shell), and saves what came back whole; --page hands that file here and is
//   the proof the link was live, and its source is searched for the canon sentence by sentence
//   (lib.canonMatch: N of M in the page's source, or cannot tell); --page with --digest says the
//   host's tool returned a digest, not the page, which is recorded and never measured (issue 40);
//   --live no says the host opened the address and got a response that was no page; --live unreached
//   says no response came at all, which is recorded as not checked (reached: false), never as
//   not live; neither flag, with an address, is recorded as not checked. This script never fetches. Logs champion.shipped with page_kind
//   (text, html or digest); prints the Shipped line (lib.shippedLine).
// result: one dated line in the person's words, silence included (steps 16 to 18 all land here;
//   the plugin computes and fetches no metric). Logs champion.result; prints "Result recorded
//   <date>: <text>". No gate on a prior `shipped`: a piece shipped by hand still has results.
// insight: one dated, run-tagged line appended to the project's vault, combat-writing/
//   insight-vault.md (lib.vaultPath, from the run folder alone), created with its heading on the
//   first write. A lexicon term is an insight written as one. Logs champion.insight; prints
//   "Insight recorded <date> in combat-writing/insight-vault.md: <text>".
//
// --next: prints the text Next line for the run (lib.championNextLine: the entries still open,
//   the first gone once the run holds a canon, and the return to the piece) and nothing else. It
//   records nothing and writes nothing, and rides alone: with any other flag but --run it is
//   refused. The champion skill runs it last and shows the line as printed.
//
// Refusals, exit 2 with one line on stderr: a missing --run, --kind or --file; a kind not among
// the three; a missing or empty file; an --at that is not a date; shipped on a run with no draft;
// --page or --live with no address in the text; --live not "no" or "unreached"; --live with --page; --live unreached with --status; a missing
// or empty page file; --page or --live on result or insight; insight on a run not under
// combat-writing/runs/; --next with any flag but --run, or with a value. No network module, no fetch, no address literal of its own.

var fs=require('fs'), path=require('path');
var lib=require('./lib.js');
// A flag and its value are two words: "--status=404" would be read as a flag named "status=404" and its
// value dropped, so the equals form is refused before anything is read or written.
process.argv.slice(2).forEach(function(a){
  var m=/^--([^=\s]+)=(.*)$/.exec(a);
  if(m)lib.die('write the flag and its value apart, --'+m[1]+' '+m[2]+', not '+a+'; nothing was recorded');
});
var args=lib.parseArgs(process.argv.slice(2));
if(args.next!==undefined){
  if(args.next!==true||args._.length||Object.keys(args).some(function(k){ return k!=='_'&&k!=='next'&&k!=='run'; }))lib.die('--next rides alone: it prints the Next line for the run and records nothing; give it --run and no other flag');
  if(!args.run||args.run===true)lib.die('--run is required');
  lib.readSeats(path.resolve(args.run));
  process.stdout.write(lib.championNextLine(path.resolve(args.run))+'\n');
  process.exit(0);
}
['run','kind','file'].forEach(function(k){ if(!args[k]||args[k]===true)lib.die('--'+k+' is required'); });
var KINDS=['shipped','result','insight'];
var kind=String(args.kind).trim().toLowerCase();
if(KINDS.indexOf(kind)<0)lib.die('--kind must be shipped, result or insight; got '+args.kind);
var runDir=path.resolve(args.run);
lib.readSeats(runDir);
if(!fs.existsSync(args.file))lib.die('file not found: '+args.file);
lib.refuseFolder(args.file,'--file','nothing was recorded');
var text=lib.readText(args.file).replace(/\r\n/g,'\n').replace(/^﻿/,'').trim();
if(!text)lib.die('the file is empty: '+args.file+'; the words come from the inbox cut, never inline');
var at=new Date().toISOString();
if(args.at!==undefined){
  if(args.at===true)lib.die('--at needs a time');
  var d=new Date(String(args.at));
  if(isNaN(d.getTime()))lib.die('--at is not a date: '+args.at);
  at=d.toISOString();
}
var source=path.basename(args.file);
function oneLine(s){ return s.replace(/\s+/g,' ').trim(); }

if(kind!=='shipped'){
  if(args.page!==undefined)lib.die('--page belongs to shipped; '+kind+' checks no page');
  if(args.live!==undefined)lib.die('--live belongs to shipped; '+kind+' checks no page');
  if(args.digest!==undefined)lib.die('--digest belongs to shipped; '+kind+' checks no page');
  if(args.status!==undefined)lib.die('--status belongs to shipped; '+kind+' checks no page');
}
// The HTTP status the host's fetch ended on, when its route reports one: three digits, 100 to 599,
// with --page or --live no. It rides on the log line and the shipped line; a page is live only for a
// status with content (lib.statusLive: 200 to 299 but 204 and 205), and a 206 is live and not measured.
var status=null;
if(args.status!==undefined){
  // curl prints 000 when no response came at all: that is no status, and no page.
  if(String(args.status).trim()==='000')lib.die('--status 000 is the fetch\'s code for no response at all: pass --live unreached without --status; nothing was recorded');
  if(!/^[1-5][0-9][0-9]$/.test(String(args.status).trim()))lib.die('--status takes the HTTP status the fetch ended on, three digits from 100 to 599; got '+args.status);
  status=parseInt(String(args.status).trim(),10);
  if(args.page===undefined&&args.live===undefined)lib.die('--status goes with --page or --live no: it is the status of the fetch that gave the page, or gave none');
}
if(args.digest!==undefined&&args.digest!==true)lib.die('--digest takes no value: it says the page file holds a digest the host\'s tool returned, not the page');
if(args.digest===true&&args.page===undefined)lib.die('--digest goes with --page: the digest the tool returned is the page file');

if(kind==='shipped'){
  var draft=lib.latestDraft(runDir);
  if(!draft)lib.die('no draft in this run; nothing to ship');
  var re=new RegExp(lib.URL_RE.source,'i');
  var m=re.exec(text);
  var url=m?m[0].replace(/[.,;:!?]+$/,''):null;
  var host=url?lib.hostOf(url):null;
  var channel=oneLine(m?text.slice(0,m.index)+' '+text.slice(m.index+m[0].length).replace(/^[.,;:!?]+/,''):text)||null;
  if(!url&&(args.page!==undefined||args.live!==undefined))lib.die('--page and --live need an address in the text; without a link there is no page to check');
  // --live no: a response came and it was no page. --live unreached: no response came at all (a timeout, a
  // refused or failed connection, a certificate that did not verify, a fetch the sandbox or the tool refused),
  // which proves nothing about the page, so it is recorded as not checked and never as not live.
  var liveArg=args.live!==undefined?String(args.live).trim().toLowerCase():null;
  if(liveArg!==null&&liveArg!=='no'&&liveArg!=='unreached')lib.die('--live takes "no" (the address answered and gave no page) or "unreached" (no response came at all); a page that came back goes in --page');
  if(liveArg!==null&&args.page!==undefined)lib.die('--live '+liveArg+' and --page together say two things; give one');
  if(liveArg==='unreached'&&status!==null)lib.die('--live unreached says no response came, and a status is a response: pass --live no with the status; nothing was recorded');
  var page=null, pageText=null;
  if(args.page!==undefined){
    if(args.page===true)lib.die('--page needs a file');
    if(!fs.existsSync(args.page))lib.die('page file not found: '+args.page);
    lib.refuseFolder(args.page,'--page','nothing was recorded');
    pageText=lib.readText(args.page).replace(/^﻿/,'');
    if(!pageText.trim())lib.die('the page file is empty: '+args.page+'; if the address gave nothing, say so with --live no');
    page=path.basename(args.page);
  }
  var draftBuf=fs.readFileSync(path.join(runDir,draft));
  var sha=lib.sha256(draftBuf);
  var canons=lib.listCanons(runDir);
  var canon, canonNew;
  // A canon's name is taken by publishing its file whole (lib.publishNew, the add-draft cure), never by looking
  // first: a canon another call wrote in the meantime is never written over, and no canon name ever stands for
  // part of the draft. Found holding these same bytes, it is this canon shipped again and nothing is written;
  // holding other bytes, this call moves on to the next number.
  function claim(name){
    var made;
    try{ made=lib.publishNew(runDir,name,draftBuf); }
    catch(e){ lib.die('the canon could not be written ('+String(e.message).split('\n')[0]+'); nothing was recorded'); }
    if(made)return 'new';
    return lib.sha256(fs.readFileSync(path.join(runDir,name)))===sha?'same':'taken';
  }
  var newest=canons.length?canons[canons.length-1]:null;
  if(newest&&lib.sha256(fs.readFileSync(path.join(runDir,newest)))===sha){ canon=newest; canonNew=false; }
  else{
    var n=canons.length+1, got;
    canon=n===1?'canon.md':'canon-'+n+'.md';
    while((got=claim(canon))==='taken')canon='canon-'+(++n)+'.md';
    canonNew=got==='new';
  }
  var live=page?lib.statusLive(status):liveArg==='no'?false:null;
  var digest=args.digest===true;
  // The page's source is searched for canon's sentences (lib.canonMatch); a digest is recorded, never measured, and so
  // is a page the fetch ended on a redirect or an error for.
  var measured=page&&!digest;
  var match=measured&&live&&status!==206?lib.canonMatch(draftBuf.toString('utf8'),pageText):null;
  var e={event:'champion.shipped',at:at,canon:canon,canon_new:canonNew,draft:draft,sha256:sha,url:url,host:host,channel:channel,page:page,page_kind:page?(digest?'digest':match&&match.source||null):null,digest:page?digest:null,live:live,reached:liveArg==='unreached'?false:undefined,status:status,match:match,source:source};
  lib.appendLog(runDir,e);
  process.stdout.write(lib.shippedLine(e)+'\n');
}else if(kind==='result'){
  lib.appendLog(runDir,{event:'champion.result',at:at,text:text,source:source});
  process.stdout.write('Result recorded '+lib.dateUtc(at)+': '+oneLine(text)+'\n');
}else{
  var vault=lib.vaultPath(runDir);
  if(!vault)lib.die('the run folder is not under combat-writing/runs/, so the vault has no place: '+runDir);
  var line=oneLine(text);
  var entry='- '+lib.dateUtc(at)+' · '+path.basename(runDir)+' · '+line+'\n';
  // One writer at a time, from the look to the write (the brief's lock): two calls that both found no vault each
  // wrote it whole, and the second wrote over the first's line while both printed "recorded".
  var first=lib.withLock(vault,function(){
    var none=!fs.existsSync(vault);
    if(none)fs.writeFileSync(vault,lib.VAULT_HEADING+'\n\n'+lib.VAULT_INTRO+'\n\n'+entry);
    else{
      var existing=fs.readFileSync(vault,'utf8');
      fs.appendFileSync(vault,(existing.length&&!/\n$/.test(existing)?'\n':'')+entry);
    }
    return none;
  });
  lib.appendLog(runDir,{event:'champion.insight',at:at,text:line,vault:lib.VAULT_REL.split(path.sep).join('/'),first:first,source:source});
  process.stdout.write('Insight recorded '+lib.dateUtc(at)+' in '+lib.VAULT_REL.split(path.sep).join('/')+': '+line+'\n');
}
