// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// render-board.js: writes board.html for a run, a single self-contained page. The board is
// the result: after every sparring and battle round the host opens it in the
// person's browser (open-board.js), a local file, never published.
//
//   node render-board.js --run <run folder>
//
// The page (Part 106, one screen, the look as data; the strip's two lines since Part 118): the strip at
// the top (the motto and the run with the tabs Draft, Scoreboard and Run details and the Light / dark
// button on one line; the brief and the reader, condensed, under it); the latest round's task in one
// line from lib.roundTask with a rating asked said when one was and how many seats answered, in the column
// beside the draft; the
// top box with the newest draft in full at full width beside a column with the brief and the
// reader (the scoreboard of every round and the run details sit under the tabs in the same box);
// the hand, one card per seat side by side in its company's identity (the face, the frame's rule
// and shape, the accent; the seat's own number as the corner index; the company as the suit; the
// seat's opening line large; the citation to the model by name and company with the round;
// the seat's own note when that seat was asked something different; its rating or its state
// (critique, failed read, missing); the full read open on the card, scrolling inside it); the bar at the bottom (every seat's latest number in its company colour, the next
// commands). The scoreboard (one row per seat, one column per round, every rating on its own,
// a changed number shown beside the earlier one ("was N") or "held", nothing judged, missing (with the reason the crew
// add-on logged, on the seat's card and under the round's line), stopped (a reply the provider ended at
// the call's output tokens), not asked, failed
// reads, truncated reads) carries the round history under it and the final reads when a final
// round exists; the run details carry the crew line, the Seats line when the crew is short, the
// seat key, the drafts, the measured facts, the brief, the reader (Part 84), where the run
// started, the packets' price, and the one link, to record.md. Light and dark follow the system
// setting, with a toggle; the dark set is designed, not inverted. No external request of any
// kind: the four faces are embedded as data from plugins/combat-writing/fonts (OFL), and no
// script, style or image is fetched. Nothing is averaged. Every seat's words are escaped: an
// answer is text, never markup; a small markdown subset (lists, bold, italic, code) is then
// rendered, no link among it (lib.renderLite). Under 1100 px wide the rows stack and the page
// scrolls. Rebuilt after every round from the files and log.jsonl.
//
// Champion: when the run holds a champion.shipped line, a Shipped strip sits
// in the strip under the title line (the Shipped line, the address as text with its scheme cut, never a
// link, and the counts of results and insights); the draft heading says whether the newest
// draft is the canon or a revision after it; the draft panel gets two client-side controls on
// the canon: copy (the clipboard, the canon text exactly) and download (a .txt named for the
// run), and nothing is fetched for either; the board speaks nothing (the computer's own read-aloud
// reads the page, the listing README says how); a "Champion" heading under
// the Run details tab carries the record's Shipped, Result and Insight lines. With no canon the
// controls are not on the page. Run details also carries a Log line when a line of log.jsonl
// could not be read (lib.logDamageLine), as the record does.
//
// Prints the page's path on stdout and appends board.rendered to the log.

var fs=require('fs'), path=require('path');
var lib=require('./lib.js');
var args=lib.parseArgs(process.argv.slice(2));
if(!args.run||args.run===true)lib.die('--run is required');
var runDir=path.resolve(args.run);
lib.plainRun(runDir);
var seats=lib.readSeats(runDir).seats;
var log=lib.readLog(runDir);
var rounds=lib.listRounds(runDir);
var tableRounds=rounds.filter(function(r){return !lib.isFinalRound(r);});
var finalRounds=rounds.filter(lib.isFinalRound);
var drafts=lib.listDrafts(runDir);
var newestDraft=lib.latestDraft(runDir);
var hasBrief=fs.existsSync(path.join(runDir,'brief.md'));
var readerText=lib.readReader(runDir);
// The brief by name (Part 86), from run.created.
var briefName=(lib.runBrief(log)||{}).name||null;

var esc=lib.escapeHtml;
// A seat's read: lib.renderLite, the markdown subset after escaping. The draft keeps paras(): the author's text as pasted.
var read=lib.renderLite;
function paras(text){
  return String(text).replace(/\r\n/g,'\n').replace(/^﻿/,'').trim().split(/\n\s*\n/).map(function(p){return '<p>'+esc(p).replace(/\n/g,'<br>')+'</p>';}).join('');
}
// The fence lines (issue 108) stay in the
// file for the checker and leave the page: the fold's full read drops them.
// The read on the card drops its own RATING line (the number is the corner index, Part 106); the file keeps it.
// The rewrite block (the fences and the lines between them) leaves the read on the card when the card shows it above (Part 118): one copy.
// The fences and the rewrite are read as the checker reads them (lib.cardRead): a pair of fence lines in a code example
// or a quotation is the seat's text and stays.
// A second pass (the crew contract) is read the same way wherever the page prints one.
function cardText(t,dropRewrite,contract){ return lib.cardRead(t,dropRewrite,contract); }
// One seat in one round, and one seat in a final round: the state's own cells (lib.roundCell, lib.finalCell),
// the one place a cell's word and marks are decided; the board adds the reason a missing seat is missing.
function cell(seat,round){
  var c=lib.roundCell(runDir,seat,round,seats,log);
  if(c.kind==='missing')c.why=lib.missingWhy(c.reason);
  return c;
}
function finalCell(seat,round){
  var f=lib.finalCell(runDir,seat,round,log);
  var out=['sn','redflag'].map(function(k){ var x=Object.assign({c:k},f[k]); if(x.missing)x.why=lib.missingWhy(x.reason); return x; });
  out.text=f.text; out.draft=f.draft; out.drafts=f.drafts; out.mixed=f.mixed; out.newest=f.newest; out.earlier=f.earlier; out.draft_changed=f.draft_changed;
  return out;
}
function finalText(f){ return f.text; }
// The draft each final round read, in words under the final reads' note: named, and marked when a revision came after.
function finalDraftLine(round){
  var cells=seats.map(function(s){ return finalCell(s,round); }).filter(function(f){ return f.drafts&&f.drafts.length; });
  if(!cells.length)return '';
  var drafts=[].concat.apply([],cells.map(function(f){ return f.drafts; })).filter(function(d,i,a){ return a.indexOf(d)===i; }), newest=cells[0].newest;
  var earlier=drafts.some(function(d){ return d!==newest; });
  var changed=cells.filter(function(f){ return f.draft_changed; }).length>0;
  // A round whose reads judged two drafts (built before a final round was held to one) says so, never one of them.
  if(drafts.length>1)return '<p class="note">'+esc(round)+' read '+esc(drafts.join(' and '))+': its reads judged two drafts, each read named on its seat; the newest is '+esc(newest)+'.'+(changed?' A draft changed since it was read.':'')+'</p>';
  return '<p class="note">'+esc(round)+' read '+esc(drafts[0])+(earlier?', an earlier draft; the newest is '+esc(newest)+'.':', the newest draft.')+(changed?' '+esc(drafts[0])+' changed since it was read.':'')+'</p>';
}

var grid={}; seats.forEach(function(s){grid[s.id]={};tableRounds.forEach(function(r){grid[s.id][r]=cell(s,r);});});

// The final round the cards show: the run's last round, when it is one. Its reads then stand on the cards, the round
// before it goes where the older rounds stand (the scoreboard, its read under a fold there), and the next round takes
// the cards back.
var finalNow=rounds.length&&lib.isFinalRound(rounds[rounds.length-1])?rounds[rounds.length-1]:null;
// A seat's reads of that round, the asked ones alone: null for a seat it was not put to, whose card keeps its latest turn.
function finalReads(seat){
  if(!finalNow)return null;
  var asked=finalCell(seat,finalNow).filter(function(x){ return !x.notAsked; });
  return asked.length?asked:null;
}
function readName(c){ var n=lib.FINAL_NAMES[c]; return n.charAt(0).toUpperCase()+n.slice(1); }
function readMarks(x){ return (x.truncated?' · truncated at '+x.truncated.at+' words':'')+(x.stopped?' · '+lib.stoppedMark(x.stopped):''); }
// The card of a seat in the final round: its numbers as the badge, its own first sentence as the quote (of the red-flag
// read when it found one, else of the S/N read; a read that failed or is missing is never the quote while the other
// stands), and both reads in full under their names. The line under the quote names the model of the read quoted; the
// other read's heading names its own model when that is another (a fallback took over one of the two reads).
function finalCard(s,reads){
  var f=finalCell(s,finalNow), sound=reads.filter(function(x){ return x.ok; }), there=reads.filter(function(x){ return !x.missing; });
  var flags=sound.filter(function(x){ return x.c==='redflag'&&x.value>0; })[0], lead=flags||sound[0]||there[0]||null;
  var order=lead?[lead].concat(there.filter(function(x){ return x!==lead; })):[];
  var words=there.reduce(function(n,x){ return n+x.words; },0);
  function by(x){ return lib.seatAt(runDir,finalNow,s,s.id+'.'+x.c+'.answer.md',log); }
  function other(x){ return x!==lead&&by(x).model!==by(lead).model?' · '+lib.seatLabel(by(x)):''; }
  return {kind:sound.length?'critique':there.length?'failed':'missing',
    badge:'<span class="badge '+(sound.length?'critique':there.length?'failed':'missing')+'">'+esc(finalText(f))+'</span>',
    quote:!lead?'No answer this round. Nothing stands in for it.':lead.ok?lib.verdictFrame(lead.answer,lead.c):'Failed read: '+lead.reasons[0]+'.',
    file:lead?s.id+'.'+lead.c+'.answer.md':null,
    why:reads.filter(function(x){ return x.missing&&x.why; }).map(function(x){ return '<p class="final why">'+esc(readName(x.c)+': missing. '+x.why)+'</p>'; }).join(''),
    fold:!order.length?'':'<div class="full"><div class="read'+(sound.length?'':' failed')+'">'+order.map(function(x){
      return '<p><strong>'+esc(readName(x.c)+other(x)+(x.ok?'':', a failed read: '+x.reasons[0])+readMarks(x))+'</strong></p>'+(x===lead?'':startNote(finalNow,s,s.id+'.'+x.c+'.answer.md','mismatch'))+read(x.ok?lib.shownAnswer(x.answer,x.c):x.answer);
    }).join('')+'</div><button type="button" class="fold" aria-expanded="false">+ The full final read'+(order.length>1?'s':'')+' ('+words+' words)</button></div>'};
}

// Each seat's latest turn: the newest non-final round it was asked in, whatever came of it.
function latestTurn(seat){
  for(var i=tableRounds.length-1;i>=0;i--){ var c=grid[seat.id][tableRounds[i]]; if(c.kind!=='not-asked')return {round:tableRounds[i],cell:c}; }
  return null;
}
// Each seat's latest rating: its newest sound rated answer, the scoreboard's Latest column.
function latestRating(seat){
  return lib.latestRating(runDir,seat,tableRounds,grid[seat.id],log);
}

var noRoundsLine=newestDraft?'No rounds yet. The draft'+(hasBrief?' and the brief are':' is')+' stored; no seat has read it. Next: '+lib.CMD.sparring+' for the first reads (add rate for ratings), or '+lib.CMD.battle+' to start with the discussion.'
  :'No rounds yet. The brief is stored; there is no draft yet. Next: '+lib.CMD.sparring+' or '+lib.CMD.battle+' with the draft pasted; it joins this run.';

// The page (Part 106): one screen, the look as data. The frame is a grid of four rows: the
// strip (the motto, the run, the round line, the tabs, the theme button); the top box (the
// draft at full width beside a column with the brief and the reader; the scoreboard and the
// run details under the tabs in the same box); the hand (one card per seat, side by side, in
// its company's identity: the rating as the corner index, the company as the suit, the opening line
// large, the byline, the full read on the card scrolling inside it);
// the bar (every seat's latest number in its company colour, the next commands). Under
// 1100 px the rows stack and the page scrolls. The tokens and the identity table below are the
// data a theme changes; the markup never hard-wires a colour or a face.
// A company's identity: a class on the card and on its score in the bar, from the table in the
// CSS below; a company not in the table takes the default identity (`co-other`).
var IDENTITIES={anthropic:'anthropic',alibaba:'alibaba',openai:'openai'};
function coClass(company){ var k=String(company||'').trim().toLowerCase().replace(/[^a-z0-9]+/g,''); return 'co-'+(Object.prototype.hasOwnProperty.call(IDENTITIES,k)&&typeof IDENTITIES[k]==='string'?IDENTITIES[k]:'other'); }
// The four faces, embedded as data so every user sees the same board with no network (the OFL
// texts ride in LICENSES/ and NOTICE). Board Serif is a subset of Source Serif 4, renamed because
// "Source" is a Reserved Font Name; tests/font_check.js holds each family to the font's own name. A missing file falls back to the system face named in the CSS.
var FONTS=[
  {family:'Board Serif',file:'source-serif-4.woff2',weight:'400 700'},
  {family:'Manrope',file:'manrope.woff2',weight:'400 800'},
  {family:'JetBrains Mono',file:'jetbrains-mono.woff2',weight:'400 700'},
  {family:'Inter',file:'inter.woff2',weight:'400 800'}
];
function fontFaces(){
  return FONTS.map(function(f){
    var p=path.join(__dirname,'..','fonts',f.file);
    if(!fs.existsSync(p))return '';
    return '@font-face{font-family:"'+f.family+'";font-style:normal;font-weight:'+f.weight+';font-display:swap;src:url(data:font/woff2;base64,'+fs.readFileSync(p).toString('base64')+')format("woff2")}';
  }).join('');
}
var UI='Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
var html=[];
html.push('<!doctype html>');
// The page's own policy: what it uses and no network. Its script and its style are in the page,
// its fonts are data in the page, and it holds no image; every other kind of fetch is closed
// (connect: fetch, XMLHttpRequest, WebSocket, a beacon; object, frame, worker, manifest; a form's
// target and a base address, media too: the page plays no sound). No default-src, so a
// directive a browser does not know closes nothing the page uses.
var CSP="script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; connect-src 'none'; object-src 'none'; frame-src 'none'; child-src 'none'; worker-src 'none'; manifest-src 'none'; media-src 'none'; form-action 'none'; base-uri 'none'";
html.push('<html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+esc(CSP)+'"><meta name="viewport" content="width=device-width, initial-scale=1">');
html.push('<title>Combat Writing board — '+esc(path.basename(runDir))+'</title>');
html.push('<style>');
html.push(fontFaces());
// The tokens: light, then dark under the system setting and under the toggle. The dark set is
// designed for a dark surface, not inverted (the pinned pages, cw-crew-art comps/board/).
html.push(':root{color-scheme:light;--surface:#ECE9E1;--paper:#FFFDF8;--surface-2:#F6F3EC;--ink:#111111;--ink-2:#4A4640;--ink-3:#5E5952;--read-ink:#111111;--rule:#CFC9BC;--rule-2:#D9D4C8;--btn:#FFFDF8;--btn-rule:#B5AFA2;--cmd:#FFFDF8;--cmd-rule:#CFC9BC;--send:#1a6b3a;--good:#1a7f37;--bad:#c62828;--c-anthropic:#C2410C;--c-alibaba:#1D4ED8;--c-openai:#1F2937;--c-other:#4A4640;}');
var DARK='color-scheme:dark;--surface:#0F1114;--paper:#1B1E24;--surface-2:#171A1F;--ink:#F3F1EA;--ink-2:#B5B0A6;--ink-3:#A8A399;--read-ink:#E6E2D8;--rule:#2B3038;--rule-2:#343941;--btn:#23272E;--btn-rule:#3A404A;--cmd:#171A1F;--cmd-rule:#3A404A;--send:#2e8b57;--good:#4caf6e;--bad:#ef6b6b;--c-anthropic:#F09A74;--c-alibaba:#7FB0FF;--c-openai:#C9D4DE;--c-other:#B5B0A6;';
html.push('@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){'+DARK+'}}');
html.push(':root[data-theme="dark"]{'+DARK+'}');
// The frame.
html.push('*{box-sizing:border-box}html,body{height:100%}body{margin:0;background:var(--surface);color:var(--ink);font-family:'+UI+';-webkit-font-smoothing:antialiased}main.board{height:100dvh;min-height:900px;padding:12px 24px;display:grid;grid-template-rows:auto minmax(0,3fr) minmax(0,7fr) auto;gap:12px;overflow:hidden}main.board.norounds,main.board.draft-open{grid-template-rows:auto minmax(0,1fr) auto}main.board.draft-open .hand{display:none}#panel-draft{display:flex;flex-direction:column;min-height:0;height:100%}#panel-draft .paper{overflow:auto;min-height:0;flex:1 1 auto}#panel-draft[hidden]{display:none}.panel .draft-fold{margin-top:10px;flex:0 0 auto}');
html.push('@media (max-width:1100px){main.board,main.board.norounds{height:auto;min-height:100dvh;overflow:visible;grid-template-rows:auto auto auto auto}main.board .top{grid-template-columns:1fr}main.board .hand{grid-template-columns:1fr;overflow:visible}main.board .frame{max-height:80vh}}');
// The strip.
html.push('.strip{display:flex;flex-direction:column;gap:8px;border-bottom:1px solid var(--rule);padding-bottom:10px}.strip .row{display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap}.strip .left{display:flex;align-items:baseline;gap:22px;flex-wrap:wrap;min-width:0}.context{display:flex;gap:18px;flex-wrap:wrap;font:12.5px/1.45 '+UI+';color:var(--ink-2)}.context p{margin:0;flex:1 1 320px;overflow-wrap:anywhere}.context b{color:var(--ink)}.context .under{flex:1 1 100%;font-size:11.5px}.strip .right{display:flex;gap:4px;align-items:center;flex-wrap:wrap}.kicker{font:700 11px/1.4 '+UI+';letter-spacing:.16em;text-transform:uppercase;color:var(--ink-3);margin:0}h1{margin:0;font:700 15px/1.3 '+UI+';letter-spacing:-.01em}.round{margin:0;font:13.5px/1.5 '+UI+';color:var(--ink-2);overflow-wrap:anywhere}.round b{color:var(--ink)}.round.shipped{flex-basis:100%}');
html.push('.tab{font:700 11px/1 '+UI+';letter-spacing:.1em;text-transform:uppercase;color:var(--ink-2);background:transparent;border:1px solid transparent;padding:8px 12px;border-radius:6px;cursor:pointer;min-height:36px}.tab[aria-selected="true"]{color:var(--ink);background:var(--btn);border-color:var(--rule)}button.plain,#theme{font:600 12px/1 '+UI+';color:var(--ink);background:var(--btn);border:1px solid var(--btn-rule);border-radius:6px;padding:9px 12px;cursor:pointer;min-height:36px;margin-left:10px}');
// The top box: the panels under the tabs, the side column.
html.push('.top{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:24px;min-height:0;background:var(--surface-2);border:1px solid var(--rule);border-radius:8px;padding:16px 24px}.panels{overflow:auto;min-height:0}.panel[hidden]{display:none}h2{font:700 11px/1.4 '+UI+';letter-spacing:.16em;text-transform:uppercase;color:var(--ink-3);margin:0 0 10px}.panel h2+h2{margin-top:18px}.meta{color:var(--ink-2);font:13px/1.5 '+UI+';margin:8px 0}.note{font:12.5px/1.5 '+UI+';color:var(--ink-2)}');
html.push('.paper{font-family:"Board Serif",Georgia,serif;font-size:17.5px;line-height:1.5;overflow-wrap:anywhere}.paper p{margin:0 0 .8em}.paper p:last-child{margin:0}.canon-controls{margin:0 0 10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font:13px/1.5 '+UI+';color:var(--ink-2)}.canon-controls button:disabled{opacity:.5;cursor:default}');
html.push('.side{overflow:auto;min-height:0;display:flex;flex-direction:column;gap:8px;font:12.5px/1.45 '+UI+';border-left:1px solid var(--rule);padding-left:18px;color:var(--ink-2)}.side p{margin:0;overflow-wrap:anywhere}.side b{color:var(--ink)}.side .round{font-size:13px}');
// The hand: one card per seat in its company identity.
html.push('.hand{position:relative;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:18px;min-height:0;overflow:auto}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}.frame>.full{min-height:0;flex:1 1 auto}.frame>.suit,.frame>.badge,.frame>blockquote,.frame>figcaption,.frame>.final,.frame>.rewrite{flex:0 0 auto}');
html.push('.frame{position:relative;margin:0;background:var(--paper);padding:46px 24px 20px;display:flex;flex-direction:column;gap:9px;color:var(--ink);min-height:0;overflow:hidden;border:2px solid var(--c-other);border-radius:10px}.frame .ix{position:absolute;font:800 40px/1 '+UI+';letter-spacing:-.03em;font-variant-numeric:tabular-nums;color:var(--c-other)}.frame .ix small{display:block;font:700 10px/1.2 '+UI+';letter-spacing:.12em;text-transform:uppercase}.frame .ix.tl{top:14px;left:18px}.frame .ix.br{right:18px;bottom:12px;transform:rotate(180deg)}.frame .suit{font:800 11px/1 '+UI+';letter-spacing:.22em;text-transform:uppercase;text-align:center;color:var(--c-other)}');
html.push('.badge{font:600 11px/1.4 '+UI+';letter-spacing:.1em;text-transform:uppercase;text-align:center;color:var(--ink-2)}.badge.failed,.badge.missing{color:var(--bad)}.badge .mark{font-weight:400;letter-spacing:0;text-transform:none;margin-left:6px}');
html.push('.frame blockquote{margin:0;padding:0;font:700 20px/1.3 '+UI+';text-align:center;overflow-wrap:anywhere;white-space:pre-wrap}.frame figcaption{font:500 12px/1.5 '+UI+';color:var(--ink-2);text-align:center}.frame figcaption .seat{color:var(--ink-3)}.frame figcaption .note-line{display:block;margin-top:4px}.frame .final{font:12px/1.4 '+UI+';color:var(--ink-2);text-align:center;margin:0}.frame .final.why{overflow-wrap:anywhere}');
html.push('.frame .rewrite{font-size:14px;line-height:1.5;max-height:30%;overflow:auto;border-top:1px solid var(--rule-2);padding-top:8px}.canon-controls button{font:600 12px/1 '+UI+';color:var(--ink);background:var(--btn);border:1px solid var(--btn-rule);border-radius:999px;padding:9px 12px;cursor:pointer;min-height:36px}');
html.push('.full{display:flex;flex-direction:column;min-height:0;margin:0}.fold{font:600 12px/1.5 '+UI+';color:var(--ink-2);background:none;border:0;border-top:1px solid var(--rule-2);border-radius:0;padding:8px 44px 0;text-align:center;margin:8px 0 0;width:100%;cursor:pointer;min-height:0}.frame.open{position:absolute;top:0;left:0;right:0;bottom:0;height:auto;min-height:0;overflow:auto;z-index:2}.frame.open>.full{flex:0 0 auto}.frame.open .read{overflow:visible;max-width:76ch;margin:0 auto;width:100%}.frame.open>.rewrite{max-height:none}.read{text-align:left;font-size:14.5px;line-height:1.55;color:var(--read-ink);margin:0;overflow:auto;min-height:0;flex:1 1 auto;overflow-wrap:anywhere}.read p{margin:0 0 .7em}.read ul,.read ol{margin:0 0 .7em 1.3em;padding:0}.read li{margin:0 0 .3em}.read code{white-space:pre-wrap;font-size:13px;background:var(--surface-2);padding:0 4px;border-radius:3px}.read.failed{color:var(--ink-2)}details.fold{margin-top:8px}details.fold>summary{cursor:pointer;font:13px/1.5 '+UI+';color:var(--ink-2)}');
// The identity table, one entry per company: the face of the verdict and the read, the frame's
// rule and shape, the accent on the index, the suit and the score.
html.push('figure.co-anthropic{border:3px double var(--c-anthropic);border-radius:14px}figure.co-anthropic .ix,figure.co-anthropic .suit{color:var(--c-anthropic)}figure.co-anthropic blockquote{font:600 25px/1.3 "Board Serif",Georgia,serif;font-size:clamp(17px,1.75vw,25px)}figure.co-anthropic .read{font-family:"Board Serif",Georgia,serif;font-size:15.5px;line-height:1.55}');
html.push('figure.co-alibaba{border:2px solid var(--c-alibaba);border-radius:22px}figure.co-alibaba .ix,figure.co-alibaba .suit{color:var(--c-alibaba)}figure.co-alibaba blockquote{font:800 23px/1.3 Manrope,system-ui,sans-serif;letter-spacing:-.01em;font-size:clamp(16px,1.6vw,23px)}figure.co-alibaba .read{font-family:Manrope,system-ui,sans-serif;font-size:14.5px;line-height:1.6}');
html.push('figure.co-openai{border:4px solid var(--c-openai);border-radius:6px}figure.co-openai .ix,figure.co-openai .suit{color:var(--c-openai)}figure.co-openai blockquote{font:700 18px/1.4 "JetBrains Mono",ui-monospace,monospace;font-size:clamp(13px,1.3vw,18px)}figure.co-openai .read{font-family:"JetBrains Mono",ui-monospace,monospace;font-size:13px;line-height:1.55}');
html.push('.score.co-anthropic{color:var(--c-anthropic)}.score.co-alibaba{color:var(--c-alibaba)}.score.co-openai{color:var(--c-openai)}.score.co-other{color:var(--c-other)}');
// The bar, the tables.
html.push('.bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;border-top:1px solid var(--rule);padding-top:10px;font:12px/1.5 '+UI+';color:var(--ink-2)}.scores{display:flex;gap:12px;flex-wrap:wrap;font:700 13px/1.4 '+UI+'}.bar .kicker+.kicker,.bar .scores+.kicker{margin-left:14px}.cmd{font:500 12.5px/1 "JetBrains Mono",ui-monospace,monospace;color:var(--ink);padding:9px 9px 9px 0}');
html.push('table{border-collapse:collapse;width:100%;font:13px/1.45 '+UI+';margin-top:8px}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--rule);vertical-align:top;overflow-wrap:anywhere}th{color:var(--ink-2);font-weight:600}td.num{font-variant-numeric:tabular-nums;white-space:nowrap}.mark{color:var(--ink-2);font-size:12px}.missing,.failed{color:var(--ink-3);font-style:italic}.critique{color:var(--ink-2)}code{font-size:13px}.rounds{list-style:none;padding:0;margin:14px 0 0;font:13px/1.5 '+UI+';color:var(--ink-2)}.rounds li{padding:4px 0;border-bottom:1px solid var(--rule);overflow-wrap:anywhere}.rounds b{color:var(--ink)}.rounds li.why{padding-left:14px}a{color:inherit}');
html.push('</style></head><body>');

// The round line: the latest round's task, visible with nothing opened (beside the draft since Part 118; in the history under the Scoreboard tab for every round).
// roundLine renders one round for the strip and for the history under the scoreboard tab.
function answeredIn(round){
  var asked=lib.askedIn(runDir,round,log);
  var put=seats.filter(function(s){return !asked||asked[s.id];});
  // A final read counts only where its own packet asked for it (lib.finalAsked): a seat asked for S/N alone has no red-flag read.
  var has=function(suffix){return put.filter(function(s){return (!suffix||lib.finalAsked(log,round,s.id,suffix.slice(1)))&&fs.existsSync(path.join(runDir,'rounds',round,s.id+suffix+'.answer.md'));});};
  // A final round's two reads are counted apart (Astra's 14 on 10d4ea3): a seat that gave one and not the other is not
  // "answered" for one read and silent on the other.
  var fin=lib.isFinalRound(round), sn=fin?has('.sn'):null, rf=fin?has('.redflag'):null;
  return {put:put,done:fin?sn:has(''),redflag:rf,all:!asked||put.length===seats.length};
}
function seatsWord(n){ return n===1?'seat':'seats'; }
function seatNote(round,seatId){ return lib.askedOf(runDir,round,seatId,log).question; }
// A long text condensed for the strip and the side column (Part 117, issue 180): verbatim when it fits
// the cap, else cut at the last sentence end before the cap (or the last space) with an ellipsis.
function condense(text,cap){
  text=String(text||'').replace(/\s+/g,' ').trim();
  if(text.length<=cap)return text;
  var head=text.slice(0,cap), m=/^[\s\S]*[.!?](?=\s)/.exec(head), cut=m?m[0].length:-1;
  if(cut<cap*0.25)cut=head.lastIndexOf(' ');
  if(cut<1)cut=cap;
  return text.slice(0,cut).replace(/[\s,;:]+$/,'')+'\u2026';
}
var STRIP_CAP=160, BRIEF_CAP=280, READER_CAP=200, DRAFT_FOLD_WORDS=120;
function roundLine(round,condensed){
  var task=lib.roundTask(runDir,round,log);
  if(condensed&&task.text)task=Object.assign({},task,{text:condense(task.text,STRIP_CAP)});
  var a=answeredIn(round);
  var parts=[esc(lib.taskLine(task))];
  if(task.kind==='seat'||!a.all){
    parts[0]=(task.kind==='seat'?'seat lines to ':esc(lib.taskLine(task))+' · put to ')+a.put.map(function(s){var n=seatNote(round,s.id);return esc(s.id)+(n?' (“'+esc(n)+'”)':'');}).join(', ');
  }
  var r=lib.ratingLine(task,round); if(r)parts.push(esc(r));
  // The two final reads are one count only when the same seats gave both: two equal totals from different seats
  // are counted apart, each with its seats named, since the numbers alone would read as one group.
  var ids=function(l){ return l.map(function(s){return s.id;}).join(', '); };
  // A round that asked one read alone counts that read alone: nobody was asked the other.
  if(task.reads&&task.reads.length===1){ if(task.reads[0]==='redflag')a.done=a.redflag; a.redflag=null; }
  var apart=a.redflag&&ids(a.redflag)!==ids(a.done), who=apart&&a.redflag.length===a.done.length;
  if(apart)parts.push('S/N from '+a.done.length+' of '+a.put.length+' '+seatsWord(a.put.length)+(who?' ('+esc(ids(a.done))+')':'')+', red flags from '+a.redflag.length+' of '+a.put.length+' '+seatsWord(a.put.length)+(who?' ('+esc(ids(a.redflag))+')':''));
  else parts.push(a.done.length+' of '+a.put.length+' '+seatsWord(a.put.length)+' answered');
  return '<b>Round '+esc(round)+'</b> · '+parts.join(' · ');
}

// Why a seat is missing in a round, one line per seat and read the crew add-on logged a reason for.
function whyLines(round){
  var out=[];
  seats.forEach(function(s){
    if(lib.isFinalRound(round)){ finalCell(s,round).forEach(function(x){ if(x.missing&&x.why)out.push('<b>Round '+esc(round)+'</b> · '+esc(s.id)+' '+(x.c==='sn'?'S/N':'red flags')+' missing. '+esc(x.why)); }); return; }
    var c=grid[s.id][round];
    if(c&&c.kind==='missing'&&c.why)out.push('<b>Round '+esc(round)+'</b> · '+esc(s.id)+' missing. '+esc(c.why));
  });
  return out;
}

// The Shipped strip: the latest shipping, visible with nothing opened. The
// address is text with its scheme cut, never an href: the page keeps its one link.
var champ=lib.championEvents(log);
var shipped=champ.filter(function(e){return e.event==='champion.shipped';});
var lastShip=shipped.length?shipped[shipped.length-1]:null;
var nResults=champ.filter(function(e){return e.event==='champion.result';}).length;
var nInsights=champ.filter(function(e){return e.event==='champion.insight';}).length;
var canonFile=lib.latestCanon(runDir);
var canonText=canonFile?lib.readText(path.join(runDir,canonFile)):null;
// Which draft the newest canon froze, from the log line that wrote it (the files decide which
// canon is newest; the log says which draft it came from).
var canonFroze=null; shipped.forEach(function(e){ if(e.canon===canonFile&&e.canon_new)canonFroze=e.draft; });
var canonCurrent=!!canonFile&&!!newestDraft&&lib.sha256(fs.readFileSync(path.join(runDir,canonFile)))===lib.sha256(fs.readFileSync(path.join(runDir,newestDraft)));

// 1. The strip (Part 118, issue 183): the motto and the run with the tabs and the theme button on one line; under
// it the brief and the reader, condensed, with the pointer to Run details; the shipped strip when the run holds one.
html.push('<main class="board'+(rounds.length?'':' norounds')+'">');
html.push('<header class="strip"><div class="row"><div class="left"><p class="motto kicker">Reading is Peace. Writing is War.</p><h1>Combat Writing board — '+esc(path.basename(runDir))+'</h1></div><div class="right"><div class="tabs" role="tablist" aria-label="The board"><button type="button" role="tab" class="tab" id="tab-draft" aria-selected="true" aria-controls="panel-draft">Draft</button><button type="button" role="tab" class="tab" id="tab-scoreboard" aria-selected="false" aria-controls="panel-scoreboard">Scoreboard</button><button type="button" role="tab" class="tab" id="tab-details" aria-selected="false" aria-controls="panel-details">Run details</button></div><button type="button" id="theme" aria-label="Switch light and dark">Light / dark</button></div></div>');
if(lastShip)html.push('<p class="round shipped"><b>Shipped</b> · '+esc(lib.shippedLine(lastShip).replace(/^Shipped /,''))+(lastShip.url?' · '+esc(lib.stripScheme(lastShip.url)):'')+' · '+nResults+' result'+(nResults===1?'':'s')+' · '+nInsights+' insight'+(nInsights===1?'':'s')+'</p>');
// A fresh reader on a model other than the session's own, in the strip, seen with nothing opened (issue 189).
var modelsLine=lib.modelsLine(seats,log,runDir);
// The measured model beside a label (lib.startNote), or nothing.
function startNote(round,seat,file,cls){ var n=lib.startNote(runDir,round,seat,file,log); return n?'<p class="'+cls+'">'+esc(n)+'</p>':''; }
if(modelsLine)html.push('<p class="round models"><b>Models</b> · '+esc(modelsLine)+'</p>');
html.push('<div class="context">'+(hasBrief?'<p><b>Brief.</b> '+esc(condense(lib.readText(path.join(runDir,'brief.md')),BRIEF_CAP))+'</p>':'')+(readerText!==null?'<p><b>Reader.</b> '+esc(condense(readerText,READER_CAP))+'</p>':'')+(!hasBrief&&readerText===null?'<p>No brief and no reader on this run.</p>':'')+'<p class="under">Measured facts, the full brief and the record are under Run details.</p></div>');
html.push('</header>');

// 2. The top box: the draft panel, the scoreboard panel, the run details panel; the side column.
html.push('<section class="top"><div class="panels">');
html.push('<section class="panel" id="panel-draft" role="tabpanel" aria-labelledby="tab-draft">');
if(newestDraft){
  var canonClause=!canonFile?'':canonCurrent?' · shipped as '+esc(canonFile)+(canonFroze?', which froze '+esc(canonFroze):''):' · '+esc(canonFile)+' froze '+esc(canonFroze||'an earlier draft')+'; this revision is not shipped';
  html.push('<h2>The draft'+(newestDraft!=='draft.md'?' · '+esc(newestDraft)+', a revision':'')+canonClause+'</h2>');
  if(!rounds.length)html.push('<p class="meta">'+esc(noRoundsLine)+'</p>');
  // The canon controls, only when the run holds a canon: copy and download, both on the canon
  // text exactly, both in the browser, nothing fetched.
  if(canonFile){
    html.push('<div class="canon-controls" aria-label="The canon, '+esc(canonFile)+'"><span class="meta">Canon: '+esc(canonFile)+(canonFroze?' froze '+esc(canonFroze):'')+'</span> <button type="button" id="canon-copy" aria-label="Copy the canon text">Copy</button> <button type="button" id="canon-download" aria-label="Download the canon as a text file">Download .txt</button> <span class="meta" id="canon-status" aria-live="polite"></span></div>');
    html.push('<div id="canon-text" hidden>'+esc(canonText)+'</div>');
  }
  var draftText=lib.readText(path.join(runDir,newestDraft)), draftWords=lib.wordCount(draftText);
  html.push('<div class="paper">'+paras(draftText)+'</div>');
  // A long draft (Part 118): the fold under it opens the draft over the hand; a short one shows no button.
  if(draftWords>DRAFT_FOLD_WORDS)html.push('<button type="button" class="fold draft-fold" aria-expanded="false">+ The full draft ('+draftWords+' words)</button>');
}else{
  html.push('<h2>The draft</h2><p class="meta">None yet. The brief is stored; the draft joins the run when sparring or battle brings it.</p>');
  if(!rounds.length)html.push('<p class="meta">'+esc(noRoundsLine)+'</p>');
}
html.push('</section>');

// The scoreboard panel: every round.
html.push('<section class="panel" id="panel-scoreboard" role="tabpanel" aria-labelledby="tab-scoreboard" hidden>');
if(rounds.length){
  html.push('<h2>Every round: the scoreboard</h2>');
  html.push('<p class="note">'+esc(lib.SCOREBOARD_LEGEND).replace(/`rerate`/,'<code>rerate</code>')+'</p>');
  html.push('<table><thead><tr><th>Seat</th>'+rounds.map(function(r){return '<th>'+esc(r)+'</th>';}).join('')+'<th>Latest</th></tr></thead><tbody>');
  seats.forEach(function(s){
    html.push('<tr><td>'+esc(lib.seatRowLabel(runDir,s,tableRounds,log))+'</td>');
    rounds.forEach(function(r){
      if(lib.isFinalRound(r)){
        var f=finalCell(s,r);
        var tr=function(x){return (x.truncated?' <span class="mark">truncated at '+esc(String(x.truncated.at))+' words</span>':'')+(x.stopped?' <span class="mark">'+esc(lib.stoppedMark(x.stopped))+'</span>':'');};
        var snT=(f[0].missing?'<span class="missing">'+(f[0].notAsked?'S/N not asked':'S/N missing')+'</span>':f[0].ok?'S/N '+f[0].value+'%':'<span class="failed">S/N failed read</span>')+tr(f[0]);
        var rfT=(f[1].missing?'<span class="missing">'+(f[1].notAsked?'red flags not asked':'red flags missing')+'</span>':f[1].ok?(f[1].value===0?'no red flags':f[1].value+' red flag'+(f[1].value===1?'':'s')):'<span class="failed">red-flag read failed</span>')+tr(f[1]);
        html.push('<td class="num">'+snT+'<br>'+rfT+'</td>');
        return;
      }
      var c=grid[s.id][r];
      if(c.kind==='missing')html.push('<td class="num"><span class="missing"'+(c.why?' title="'+esc(c.why)+'"':'')+'>missing</span></td>');
      else if(c.kind==='not-asked')html.push('<td class="num"><span class="missing" title="the round was put to other seats only">not asked</span></td>');
      else if(c.kind==='failed')html.push('<td class="num"><span class="failed" title="'+esc(c.title)+'">failed read</span>'+(c.mark?'<br><span class="mark">'+esc(c.mark)+'</span>':'')+'</td>');
      else if(c.kind==='critique')html.push('<td class="num critique"><span class="critique" title="'+esc(c.title)+'">critique</span>'+(c.mark?'<br><span class="mark">'+esc(c.mark)+'</span>':'')+'</td>');
      else html.push('<td class="num '+c.kind+'">'+c.text+(c.mark?'<br><span class="mark"'+(c.title?' title="'+esc(c.title)+'"':'')+'>'+esc(c.mark)+'</span>':'')+'</td>');
    });
    var lr=latestRating(s);
    html.push('<td class="num">'+lib.latestRatingText(lr)+'</td></tr>');
  });
  html.push('</tbody></table>');
  // Under each round's line, why a seat is missing there, when the crew add-on logged a reason: readable with nothing hovered.
  html.push('<ul class="rounds">'+rounds.map(function(r){return '<li>'+roundLine(r)+'</li>'+whyLines(r).map(function(l){return '<li class="why">'+l+'</li>';}).join('');}).join('')+'</ul>');
  if(finalRounds.length){
    html.push('<h2>Final reads</h2>');
    html.push('<p class="note">The S/N ratio and red-flag reads, one pair per seat, never averaged.</p>');
    finalRounds.forEach(function(r){ html.push(finalDraftLine(r)); });
    html.push('<table><thead><tr><th>Seat</th>'+finalRounds.map(function(r){return '<th>'+esc(r)+' S/N</th><th>'+esc(r)+' red flags</th>';}).join('')+'</tr></thead><tbody>');
    seats.forEach(function(s){
      html.push('<tr><td>'+esc(lib.seatRowLabel(runDir,s,finalRounds,log))+'</td>'+finalRounds.map(function(r){
        var f=finalCell(s,r);
        return '<td class="num">'+(f[0].missing?'<span class="missing">'+(f[0].notAsked?'not asked':'missing')+'</span>':f[0].ok?f[0].value+'%':'<span class="failed">failed read</span>')+'</td><td class="num">'+(f[1].missing?'<span class="missing">'+(f[1].notAsked?'not asked':'missing')+'</span>':f[1].ok?(f[1].value===0?'none':String(f[1].value)):'<span class="failed">failed read</span>')+'</td>';
      }).join('')+'</tr>');
    });
    html.push('</tbody></table>');
    finalRounds.forEach(function(r){
      if(r===finalNow)return; // on the cards
      seats.forEach(function(s){
        var f=finalCell(s,r);
        f.forEach(function(x){
          if(x.missing)return;
          html.push('<details class="fold"><summary>'+esc(lib.seatLabel(lib.seatAt(runDir,r,s,s.id+'.'+x.c+'.answer.md',log)))+' · '+esc(r)+' · '+(x.c==='sn'?'S/N read':'red-flag read')+' ('+x.words+' words)</summary><div class="read">'+startNote(r,s,s.id+'.'+x.c+'.answer.md','mismatch')+read(x.ok?lib.shownAnswer(x.answer,x.c):x.answer)+'</div></details>');
        });
      });
    });
  }
  // The round the final reads took the cards from: each seat's latest read of it, in full, under a fold.
  var before=seats.filter(finalReads).map(function(s){ var t=latestTurn(s); return t&&t.cell.answer?{s:s,t:t}:null; }).filter(Boolean);
  if(before.length){
    html.push('<h2>Before the final reads</h2>');
    before.forEach(function(b){
      var c=b.t.cell, crew=lib.crewPassOf(runDir,b.t.round,b.s.id,log);
      html.push('<details class="fold"><summary>'+esc(lib.seatLabel(lib.seatAt(runDir,b.t.round,b.s,null,log)))+' · '+esc(b.t.round)+' · '+esc(c.text)+(c.mark?' · '+esc(c.mark):'')+' ('+c.words+' words)</summary><div class="read">'+startNote(b.t.round,b.s,b.s.id+'.answer.md','mismatch')+read(cardText(c.answer,false,c.contract))+(crew?'<p><strong>'+esc(lib.crewPassTitle(runDir,b.t.round,b.s,log))+'</strong></p>'+startNote(b.t.round,b.s,b.s.id+'.crew.answer.md','mismatch')+read(cardText(crew.text,false,'crew')):'')+'</div></details>');
    });
  }
}else{
  html.push('<h2>Every round: the scoreboard</h2><p class="meta">'+esc(noRoundsLine)+'</p>');
}
html.push('</section>');

// The run details panel: the champion's lines when the log holds any, then the run details.
html.push('<section class="panel" id="panel-details" role="tabpanel" aria-labelledby="tab-details" hidden>');
if(champ.length){
  html.push('<h2>Champion: shipped, results, insights</h2>');
  html.push('<p class="note">What was shipped, what came back, and what the run taught. The match marks are measured by code against the page you pasted, never by a seat.</p>');
  if(!shipped.length)html.push('<p class="meta"><strong>Shipped:</strong> not recorded.</p>');
  champ.forEach(function(e){
    if(e.event==='champion.shipped')html.push('<p class="meta"><strong>Shipped:</strong> '+esc(lib.shippedLine(e).replace(/^Shipped /,''))+(e.url?' · '+esc(lib.stripScheme(e.url)):'')+'</p>');
    else if(e.event==='champion.result')html.push('<p class="meta"><strong>Result:</strong> '+esc(lib.dateUtc(e.at))+' · '+esc(String(e.text||'').replace(/\s+/g,' ').trim())+'</p>');
    else if(e.event==='champion.insight')html.push('<p class="meta"><strong>Insight:</strong> '+esc(lib.dateUtc(e.at))+' · '+esc(e.text)+' · '+esc(e.vault)+'</p>');
  });
}
html.push('<h2>Run details</h2>');
html.push('<p class="meta"><strong>Crew:</strong> '+esc(lib.crewLine(seats,log))+'</p>');
lib.crewStateLines(runDir,seats,log).forEach(function(l){ html.push('<p class="meta"><strong>Seats:</strong> '+esc(l)+'</p>'); });
if(modelsLine)html.push('<p class="meta"><strong>Models:</strong> '+esc(modelsLine)+'</p>');
// Lines of the log that could not be read, counted and said (lib.logDamageLine), as the record says them.
var damageLine=lib.logDamageLine(lib.logDamage(runDir));
if(damageLine)html.push('<p class="meta"><strong>Log:</strong> '+esc(damageLine)+'</p>');
// The models measured, the record's lines: which model each fresh reader ran on, round by round.
var measuredLines=lib.measuredLines(seats,log);
if(measuredLines.length)html.push('<p class="meta"><strong>'+esc(lib.MEASURED_HEADING)+':</strong> '+esc(lib.MEASURED_NOTE)+measuredLines.map(function(l){ return '<br>'+esc(l); }).join('')+'</p>');
html.push('<p class="meta"><strong>Seat key:</strong> '+esc(lib.seatKey(seats))+'</p>');
html.push('<p class="meta"><strong>Drafts:</strong> '+(drafts.length?esc(drafts.map(function(d){return d+' ('+lib.draftFactsLine(lib.draftFacts(lib.readText(path.join(runDir,d))))+')';}).join(', '))+'.':'none yet; the draft joins the run when sparring or battle brings it.')+(hasBrief?' <strong>Brief'+(briefName?' ('+esc(briefName)+', combat-writing/briefs/'+esc(briefName)+'.md)':'')+':</strong> '+esc(lib.readText(path.join(runDir,'brief.md')).trim()):'')+'</p>');
// The counts every packet carries: the person sees what the seats were told.
if(newestDraft)html.push('<p class="meta facts"><strong>'+esc(lib.FACTS_HEADING)+':</strong> '+esc(lib.draftFactsFull(lib.draftFacts(lib.readText(path.join(runDir,newestDraft)))))+'.</p>');
// The reader (Part 84): under the brief, this run's own, as every packet but a cold read's and a final read's carries it.
if(readerText!==null)html.push('<p class="meta reader"><strong>Reader:</strong> '+esc(readerText)+' <span class="note">(who this piece is for, from the author; this run\'s own, carried after the brief in every packet but a cold read\'s and a final read\'s)</span></p>');
html.push('<p class="meta"><strong>Started at:</strong> '+esc(lib.startedAtLine(runDir,log,rounds))+'</p>');
// The price of every round (issue 95), here and not on the terminal: accessible, not presented.
var budgetLines=lib.budgetLines(runDir,log);
if(budgetLines.length)html.push('<p class="meta"><strong>Packets:</strong> '+esc('Tokens are estimated at four characters each, the add-on\'s rule. '+budgetLines.join(' '))+'</p>');
if(!rounds.length)html.push('<p class="note">'+esc(noRoundsLine)+'</p>');
html.push('<p class="note">The full record, with each answer as its file holds it and the log of what was sent, is <a href="record.md">record.md</a> in this folder.</p>');
html.push('</section>');
html.push('</div>');
// The side column: the latest round's task in one line (Part 118), beside the draft.
html.push('<aside class="side" aria-label="The round">');
if(rounds.length)html.push('<p class="round">'+roundLine(rounds[rounds.length-1],true)+'</p>');
var finalNote=rounds.length?lib.finalNote(runDir,rounds[rounds.length-1],seats,log):null; // what a final read is and did not see
if(finalNote)html.push('<p class="round note">'+esc(finalNote)+'</p>');
html.push('</aside></section>');

// 3. The hand: one card per seat.
if(rounds.length){
  html.push('<h2 class="sr">The seats</h2>');
  html.push('<section class="hand" aria-label="The seats">');
  seats.forEach(function(s){
    var reads=finalReads(s);
    if(reads){
      var fc=finalCard(s,reads);
      html.push('<figure class="frame '+fc.kind+' '+coClass(s.company)+'" data-seat="'+esc(s.id)+'"><span class="suit">'+esc(s.company)+'</span>'+fc.badge+'<blockquote>'+esc(fc.quote)+'</blockquote><figcaption>— '+esc(lib.seatLabel(lib.seatAt(runDir,finalNow,s,fc.file,log)))+' <span class="seat">· round '+esc(finalNow)+'</span></figcaption>'+(fc.file?startNote(finalNow,s,fc.file,'final mismatch'):'')+fc.why+fc.fold+'</figure>');
      return;
    }
    var t=latestTurn(s);
    var c=t?t.cell:null;
    var kind=c?c.kind:'unread';
    var badge, quote, fold='', ix='', whyLine='';
    if(!c){ badge='<span class="badge missing">Not yet read</span>'; quote='This seat has not been put to the draft yet.'; }
    else if(c.kind==='missing'){
      badge='<span class="badge missing">Missing</span>'; quote='No answer this round. Nothing stands in for it.'; if(c.why)whyLine='<p class="final why">'+esc(c.why)+'</p>';
      // A sound second pass with no first pass over it is still the seat's words: under the fold, with its heading.
      var only=lib.crewPassOf(runDir,t.round,s.id,log);
      if(only){
        quote='No first-pass answer this round; nothing stands in for it. The seat\'s second pass is under the fold.';
        fold='<div class="full"><div class="read"><p><strong>'+esc(lib.crewPassTitle(runDir,t.round,s,log))+'</strong></p>'+startNote(t.round,s,s.id+'.crew.answer.md','mismatch')+read(cardText(only.text,false,'crew'))+'</div><button type="button" class="fold" aria-expanded="false">+ The second pass ('+only.words+' words)</button></div>';
      }
    }
    else if(c.kind==='failed'){
      badge='<span class="badge failed">Failed read'+(c.mark?'<span class="mark">'+esc(c.mark)+'</span>':'')+'</span>';
      quote='Failed read: '+c.reasons[0]+'.';
      // The failed read in full, and the seat's sound second pass under it when it gave one.
      var after=lib.crewPassOf(runDir,t.round,s.id,log);
      fold='<div class="full"><div class="read failed">'+read(c.answer)+(after?'<p><strong>'+esc(lib.crewPassTitle(runDir,t.round,s,log))+'</strong></p>'+startNote(t.round,s,s.id+'.crew.answer.md','mismatch')+read(cardText(after.text,false,'crew')):'')+'</div><button type="button" class="fold" aria-expanded="false">+ The failed read ('+c.words+' words'+(after?', then '+after.words+' to the crew':'')+')</button></div>';
    }else{
      var lr=latestRating(s), old=!!(lr&&lr.earlier); // the card's own number is of an older draft
      badge=c.kind==='critique'
        ?'<span class="badge critique">'+(c.rewrite?(c.copy?'Rewrite · a copy of '+esc(c.copy.model)+'\'s':'Rewrite'):'Critique')+(c.mark&&!c.copy?'<span class="mark">'+esc(c.mark)+'</span>':c.mark&&c.copy&&c.mark!==lib.copyMark(c.copy)?'<span class="mark">'+esc(c.mark.replace(lib.copyMark(c.copy),'').replace(/^ · | · $/g,''))+'</span>':'')+'</span>'
        :'<span class="badge'+(c.rewrite||c.mark||old?'':' sr')+'">Rating '+(old?lib.latestRatingText(lr):c.rating+'/10')+(c.rewrite?' · rewrite':'')+(c.mark?'<span class="mark">'+esc(c.mark)+'</span>':'')+'</span>';
      // The corner index: the seat's own number, large, top-left and again bottom-right.
      if(c.rating!==null&&c.rating!==undefined)ix='<span class="ix tl" aria-hidden="true">'+c.rating+'<small>of 10</small></span><span class="ix br" aria-hidden="true">'+c.rating+'<small>of 10</small></span>';
      quote=lib.verdictFrame(c.answer,c.contract);
      // The second pass of a first round (issue 88): under the read.
      var crew=t?lib.crewPassOf(runDir,t.round,s.id,log):null;
      var crewHtml=crew?'<p><strong>'+esc(lib.crewPassTitle(runDir,t.round,s,log))+'</strong></p>'+startNote(t.round,s,s.id+'.crew.answer.md','mismatch')+read(cardText(crew.text,false,'crew')):'';
      // The rewrite (issue 103): the whole of it on the card, before the read; the quote above is its opening.
      fold=(c.rewrite?'<div class="read rewrite"><p class="meta">The rewrite, in full:</p>'+read(c.rewrite)+'</div>':'')
        +'<div class="full"><div class="read">'+read(cardText(c.answer,!!c.rewrite,c.contract))+crewHtml+'</div><button type="button" class="fold" aria-expanded="false">+ The full '+(c.kind==='critique'?'critique':'read')+' ('+c.words+' words'+(crew?', then '+crew.words+' to the crew':'')+')</button></div>';
    }
    var finalLine='';
    if(finalRounds.length){ var f=finalCell(s,finalRounds[finalRounds.length-1]); finalLine='<p class="final">'+esc(finalRounds[finalRounds.length-1])+': '+esc(finalText(f))+(f.some(function(x){ return !x.missing; })?' · the reasons: Scoreboard tab':'')+'</p>'; }
    var note=t?seatNote(t.round,s.id):null, apart=t?lib.askedOf(runDir,t.round,s.id,log).apart:null;
    html.push('<figure class="frame '+esc(kind)+' '+coClass(s.company)+'" data-seat="'+esc(s.id)+'">'+ix+'<span class="suit">'+esc(s.company)+'</span>'+badge+'<blockquote>'+esc(quote)+'</blockquote><figcaption>— '+esc(lib.seatLabel(t?lib.seatAt(runDir,t.round,s,null,log):s))+(t?' <span class="seat">· round '+esc(t.round)+'</span>':'')+(note?' <span class="note-line">· your note: “'+esc(note)+'”</span>':'')+(apart?' <span class="note-line">· asked of this seat, not the round\'s prompt: '+esc(apart)+'</span>':'')+'</figcaption>'+(c&&c.kind!=='missing'?startNote(t.round,s,s.id+'.answer.md','final mismatch'):'')+whyLine+finalLine+fold+'</figure>');
  });
  html.push('</section>');
}

// 4. The bar: every seat's latest number in its company colour, the next commands: the text Next line's own three, in its
// order for the run's moment (lib.nextMoment, lib.NEXT_ORDER), so the page and the line point at one step; debate after them.
var NEXT_CMDS={read:lib.CMD.sparring+' rate',draft:lib.CMD.battle+' draft: your changed draft',ask:lib.CMD.battle+' fq: a question for every seat',
  final:lib.CMD.battle+' final',ship:lib.CMD.champion+' shipped <link, or email to whom>',result:lib.CMD.champion+' result: what came back'};
var foot=lib.NEXT_ORDER[lib.nextMoment(runDir,seats,log)].map(function(k){ return NEXT_CMDS[k]; }).concat([lib.CMD.sparring+' debate']);
html.push('<footer class="bar"><span class="kicker">Every round</span><span class="scores">'+seats.map(function(s){var lr=latestRating(s);return '<span class="score '+coClass(s.company)+'">'+esc(s.id)+' '+lib.latestRatingText(lr)+'</span>';}).join('')+'</span>');
html.push('<span class="kicker">Next</span>'+foot.map(function(c){ return '<span class="cmd">'+esc(c)+'</span>'; }).join('')+'</footer>');
html.push('<script>');
html.push('(function(){var b=document.getElementById("theme");var r=document.documentElement;b.addEventListener("click",function(){var dark=r.getAttribute("data-theme")==="dark"||(r.getAttribute("data-theme")!=="light"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);r.setAttribute("data-theme",dark?"light":"dark");});})();');
// The tabs: one panel shown at a time in the top box; the draft first.
// The fold (Part 117, issue 180): the button under the read opens the card over the whole hand with the full read at reading width; the minus closes it.
// The draft fold (Part 118): the button under a long draft opens the top box over the hand; the minus closes it.
html.push('(function(){var b=document.querySelector(".draft-fold");if(!b)return;var m=document.querySelector("main.board");b.addEventListener("click",function(){var open=!m.classList.contains("draft-open");m.classList.toggle("draft-open",open);b.setAttribute("aria-expanded",open?"true":"false");b.textContent=(open?"\u2013 ":"+ ")+b.textContent.replace(/^[+\u2013] /,"");});})();');
html.push('(function(){var folds=document.querySelectorAll(".frame .fold");for(var i=0;i<folds.length;i++)folds[i].addEventListener("click",function(e){var b=e.currentTarget,f=b.closest(".frame");if(!f)return;var open=!f.classList.contains("open");f.classList.toggle("open",open);b.setAttribute("aria-expanded",open?"true":"false");b.textContent=(open?"\u2013 ":"+ ")+b.textContent.replace(/^[+\u2013] /,"");if(open&&f.scrollIntoView)f.scrollIntoView({block:"start"});});})();');
html.push('(function(){var tabs=document.querySelectorAll(".tab");function show(id){for(var i=0;i<tabs.length;i++){var t=tabs[i],on=t.getAttribute("aria-controls")===id;t.setAttribute("aria-selected",on?"true":"false");var p=document.getElementById(t.getAttribute("aria-controls"));if(p)p.hidden=!on;}}for(var i=0;i<tabs.length;i++)tabs[i].addEventListener("click",function(e){show(e.currentTarget.getAttribute("aria-controls"));});})();');
if(canonFile){
  // The canon controls: the clipboard, and a download built from the text in the page. The page's
  // own code loads nothing from the internet.
  html.push('(function(){var t=document.getElementById("canon-text");if(!t)return;var text=t.textContent;var copy=document.getElementById("canon-copy"),dl=document.getElementById("canon-download"),st=document.getElementById("canon-status");function say(m){st.textContent=m;}');
  html.push('copy.addEventListener("click",function(){function ok(){say("Canon copied to the clipboard.");}function fallback(){var ta=document.createElement("textarea");ta.value=text;ta.setAttribute("readonly","");ta.style.position="fixed";ta.style.left="-9999px";document.body.appendChild(ta);ta.select();var done=false;try{done=document.execCommand("copy");}catch(e){}document.body.removeChild(ta);if(done)ok();else say("Copy failed; select the draft and copy it by hand.");}if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(ok,fallback);else fallback();});');
  html.push('dl.addEventListener("click",function(){var a=document.createElement("a");a.setAttribute("href","data:text/plain;charset=utf-8,"+encodeURIComponent(text));a.download='+JSON.stringify(path.basename(runDir)+'-'+canonFile.replace(/\.md$/,'')+'.txt')+';document.body.appendChild(a);a.click();document.body.removeChild(a);say("Downloaded "+a.download+".");});');
  html.push('})();');
}
html.push('</script>');
html.push('</main></body></html>');
fs.writeFileSync(path.join(runDir,lib.BOARD_FILE),html.join('\n')+'\n');
lib.appendLog(runDir,{event:'board.rendered',file:lib.BOARD_FILE,rounds:rounds.length});
process.stdout.write(path.join(runDir,lib.BOARD_FILE)+'\n');
