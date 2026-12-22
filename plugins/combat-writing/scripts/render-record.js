// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// render-record.js: renders record.md for a run from the files on disk and log.jsonl.
//
//   node render-record.js --run <run folder> [--short [--print]]
//
// record.md opens with the crew line, then the drafts, the brief and the reader (Part 84: who
// this one piece is for, from reader.md, shown under the brief), the
// scoreboard (one row per seat, one column per round, every rating shown on its own, a changed
// number beside the earlier one ("was N") or "held", nothing judged, missing seats
// marked missing, a seat the round was not put to marked "not asked" (a round of seat lines
// alone goes to the named seats only), a round that asked for no rating marked "critique", an outside
// seat's second overrun the add-on or the checker cut marked "truncated at N words", an outside seat's reply the
// provider stopped marked "stopped at N tokens", the final round's S/N and
// red-flag counts per seat), then every answer in full by round under its seat's name (a missing
// seat with the reason the add-on logged for it, lib.missingReason, when there is one), then
// the log of what was sent, and under it the models measured: one line per fresh reader per
// round with the model id it ran on, the model choice passed at its start and where the
// line was read from (lib.measuredLines, the log's seat.model lines; nothing when none was
// measured). A Log line under the crew lines, there and in the short form, when a line of
// log.jsonl could not be read (lib.logDamageLine). A Champion section sits between the scoreboard
// and the answers only when the log holds a champion.* line: the Shipped, Result and Insight
// lines in order. Nothing is averaged, summed or ranked. Rebuilt after every round; the log
// and the answer files are the truth.
//
// --short prints what the person sees in the terminal after a round (the board is
// the result, the terminal is short): the scoreboard first, then the crew line, the Seats line when
// the crew is short, the scoreboard legend the first time this run prints it and never again (the log
// line legend.printed), the ignore-file line once when this run wrote combat-writing/.gitignore (the
// log line gitignore.printed), the brief line, the board's path, and last the seat key (one line, every
// seat by id and short name, from the live crew). On a run with no round it prints the no-rounds
// line and the Started-at line instead of the scoreboard. It still writes record.md. With --print
// beside --short it writes nothing: no record.md and no log line, and the text is the last --short's,
// its lines said once among them (the result hook's call, so the hook's child writes nothing). --next
// prints the text Next line alone (the picker's "Done for now", or a host with no picker).
// Without either, prints the record's path.

var fs=require('fs'), path=require('path');
var lib=require('./lib.js');
var args=lib.parseArgs(process.argv.slice(2));
if(!args.run||args.run===true)lib.die('--run is required');
var runDir=path.resolve(args.run);
// --print with --short: the short form on stdout and nothing written, no record.md and no log line.
var WRITE=!(args.print===true&&args.short===true);
function logLine(obj){ if(WRITE)lib.appendLog(runDir,obj); }
var seatsFile=lib.readSeats(runDir), seats=seatsFile.seats;
var log=lib.readLog(runDir);
// Lines of the log that could not be read are counted and said (lib.logDamageLine), under the
// crew lines of the record and of its short form: a page built without a line may say less than happened.
var damageLine=lib.logDamageLine(lib.logDamage(runDir));
var rounds=lib.listRounds(runDir);
// A run strategy made and nothing has read yet: the record and the short form say
// what is stored and name the next move, so the person is never left without one. The order
// of the stages is the person's choice, so the next move is sparring or battle, and a run
// that holds a brief alone says the draft joins it when either command brings one.
var hasBrief=fs.existsSync(path.join(runDir,'brief.md')), hasDraft=!!lib.latestDraft(runDir);
var noRoundsLine=hasDraft
  ?'No rounds yet. The draft'+(hasBrief?' and the brief are':' is')+' stored; no seat has read it. Next: '+lib.CMD.sparring+' for the first reads (add rate for ratings), or '+lib.CMD.battle+' to start with the discussion.'
  :'No rounds yet. The brief is stored; there is no draft yet. Next: '+lib.CMD.sparring+' or '+lib.CMD.battle+' with the draft pasted; it joins this run.';
var drafts=lib.listDrafts(runDir);
var created=log.filter(function(e){return e.event==='run.created';})[0]||{};

function bar(n){ return n===null?'          ':new Array(n+1).join('█')+new Array(11-n).join('░'); }
function lastLog(pred){ for(var i=log.length-1;i>=0;i--){ if(pred(log[i]))return log[i]; } return null; }

// A cut read: lib.truncationOf, the add-on's cut or the checker's, held to the answer as it stands.
function truncMark(t){ return t?' · truncated at '+t.at+' words':''; }
// A reply the provider stopped (lib.stoppedOf): the mark beside the truncated mark, never in its place.
function stopMark(s){ return s?' · '+lib.stoppedMark(s):''; }

// One seat in one round: the state's own cell (lib.roundCell, lib.finalCell), the one place a cell's word
// and marks are decided, written here in the record's text form.
function cell(seat,round){
  if(lib.isFinalRound(round)){
    var f=lib.finalCell(runDir,seat,round,log), snP=f.sn, rfP=f.redflag;
    var snText=(snP.missing?(snP.notAsked?'S/N not asked':'S/N missing'):snP.ok?'S/N '+snP.value+'%':'S/N failed read')+(snP.truncated?' (truncated at '+snP.truncated.at+' words)':'')+(snP.stopped?' ('+lib.stoppedMark(snP.stopped)+')':'');
    var rfText=(rfP.missing?(rfP.notAsked?'red flags not asked':'red flags missing'):rfP.ok?(rfP.value===0?'no red flags':rfP.value+' red flag'+(rfP.value===1?'':'s')):'red-flag read failed')+(rfP.truncated?' (truncated at '+rfP.truncated.at+' words)':'')+(rfP.stopped?' ('+lib.stoppedMark(rfP.stopped)+')':'');
    return {text:snText+' · '+rfText+lib.earlierDraftMark(f),rating:null,final:true,sn:snP,redflag:rfP};
  }
  var c=lib.roundCell(runDir,seat,round,seats,log);
  if(c.kind==='missing')return {text:'missing',rating:null,missing:true};
  if(c.kind==='not-asked')return {text:'not asked',rating:null,missing:true,notAsked:true};
  var tail=(c.copy?' · copy of '+c.copy.model:'')+(c.rewrite_missing?' · no rewrite':'')+truncMark(c.truncated)+stopMark(c.stopped);
  if(c.kind==='failed')return {text:'failed read ('+c.reasons[0]+')'+(c.wrote!==null&&c.wrote!==undefined?' · wrote '+c.wrote+'/10':'')+truncMark(c.truncated)+stopMark(c.stopped),rating:null,failed:true,reasons:c.reasons,truncated:c.truncated};
  if(c.kind==='critique')return {text:'critique'+tail,rating:null,critique:true,truncated:c.truncated,copy:c.copy};
  // A changed number is shown beside the earlier one, nothing judged: the seat's reasons are in its read.
  var mark=c.kind==='held'?' · held':c.kind==='changed'?' · was '+c.from+'/10':'';
  return {text:c.rating+'/10'+mark+tail,rating:c.rating,flip:c.flip,truncated:c.truncated,copy:c.copy};
}

var grid={}; seats.forEach(function(s){grid[s.id]={};rounds.forEach(function(r){grid[s.id][r]=cell(s,r);});});

var out=[];
out.push('# Combat Writing record — '+path.basename(runDir));
out.push('');
// The short form's own lines are kept as they are made, from the seats and the log, and never found again by
// searching the record, whose answers are the seats' own words (the outside rating of 23bf809).
var crewLine='**Crew:** '+lib.crewLine(seats,log);
out.push(crewLine);
out.push('');
// Fewer seats than expected: the reason and the next command, from the log.
var seatsLines=lib.crewStateLines(runDir,seats,log).map(function(l){ return '**Seats:** '+l; });
seatsLines.forEach(function(l){ out.push(l); out.push(''); });
// A fresh reader on a model other than the session's own is named, in one line (issue 189).
var modelsLine=lib.modelsLine(seats,log,runDir);
if(modelsLine){ out.push('**Models:** '+modelsLine); out.push(''); }
if(damageLine){ out.push('**Log:** '+damageLine); out.push(''); }
out.push('**Seat key:** '+lib.seatKey(seats));
out.push('');
// Each draft with its hash and its counts: words, paragraphs, lines, measured from the file.
// The hash of the draft as it stands (item 4), never the stored one alone: a hand edit says so beside it.
function draftLabel(d){var e=lastLog(function(x){return (x.event==='draft.added'&&x.file===d)||(x.event==='run.created'&&d==='draft.md');});var stored=e?(e.sha256||(e.draft&&e.draft.sha256)):null;var buf=fs.readFileSync(path.join(runDir,d)),sha=lib.sha256(buf);var f=lib.draftFacts(buf.toString('utf8'));return d+' (sha256 '+sha.slice(0,12)+'…'+(stored&&stored!==sha?', changed since it was stored, which was '+stored.slice(0,12)+'…':'')+'; '+lib.draftFactsLine(f)+')';}
out.push('**Drafts:** '+(drafts.length?drafts.map(draftLabel).join(', ')+'.':'none yet; the brief is stored and the draft joins the run when sparring or battle brings it.'));
var newestText=drafts.length?lib.readText(path.join(runDir,drafts[drafts.length-1])):null;
var newestFacts=newestText!==null?lib.draftFacts(newestText):null;
var oneLine=newestFacts?lib.oneLineWarning(newestFacts):null;
if(oneLine){out.push('');out.push('**Draft as stored:** '+oneLine);}
if(newestFacts){out.push('');out.push('**'+lib.FACTS_HEADING+':** '+lib.draftFactsFull(newestFacts)+'. Every packet carries this line.');}
out.push('');
// Where the run started (the order of the stages is the person's choice).
out.push('**Started at:** '+lib.startedAtLine(runDir,log,rounds));
var briefName=(lib.runBrief(log)||{}).name||null;
if(fs.existsSync(path.join(runDir,'brief.md'))){
  out.push('');
  // The brief by name (Part 86): the label names it, so a project with many briefs reads which one this run judged by.
  out.push(briefName?'**Brief** ('+briefName+', combat-writing/briefs/'+briefName+'.md):':'**Brief:**');
  out.push('');
  out.push(lib.readText(path.join(runDir,'brief.md')).trim());
}
// The reader (Part 84): under the brief, the run's own, never the project's.
var readerText=lib.readReader(runDir);
if(readerText!==null){
  out.push('');
  out.push('**Reader** (who this piece is for, from the author; this run\'s own, carried in every packet after the brief):');
  out.push('');
  out.push(readerText);
}
out.push('');
var tableStart=out.length;
out.push('## Scoreboard');
out.push('');
out.push(lib.SCOREBOARD_LEGEND);
out.push('');
if(rounds.length){
  out.push('| Seat | '+rounds.join(' | ')+' | Latest |');
  out.push('|---|'+rounds.map(function(){return '---|';}).join('')+'---|');
  seats.forEach(function(s){
    var latest=lib.latestRating(runDir,s,rounds,grid[s.id],log);
    out.push('| '+lib.seatRowLabel(runDir,s,rounds,log)+' | '+rounds.map(function(r){return grid[s.id][r].text;}).join(' | ')+' | '+(latest?bar(latest.rating)+' ':'')+lib.latestRatingText(latest)+' |');
  });
  out.push('');
  // The text Next line: kept here, and printed by --next for the host's picker; --short never carries it.
  out.push('**'+lib.nextLine(seats,path.basename(runDir),lib.revisionDue(runDir,log)).replace(/^Next: /,'Next:** '));
}else out.push(noRoundsLine);
// Champion: what was shipped, what came back, what the run taught, from the
// champion.* log lines in order, only when there are any (a run with none renders as before).
// No line here starts with |, so the --short slice never carries it: champion is not a round.
var champ=lib.championEvents(log);
if(champ.length){
  out.push('');
  out.push('## Champion');
  out.push('');
  out.push('What was shipped, what came back, and what the run taught. The match marks are measured by code against the page you pasted, never by a seat.');
  if(!champ.some(function(e){return e.event==='champion.shipped';})){ out.push(''); out.push('**Shipped:** not recorded.'); }
  champ.forEach(function(e){
    out.push('');
    if(e.event==='champion.shipped')out.push('**Shipped:** '+lib.shippedLine(e).replace(/^Shipped /,'')+(e.url?' · '+e.url:''));
    else if(e.event==='champion.result')out.push('**Result:** '+lib.dateUtc(e.at)+' · '+String(e.text||'').replace(/\s+/g,' ').trim());
    else if(e.event==='champion.insight')out.push('**Insight:** '+lib.dateUtc(e.at)+' · '+e.text+' · '+e.vault);
  });
}
out.push('');
var tableEnd=out.length;
out.push('## Answers');
// The seats a round's packets carried from before the round they read, each with its own round (packet.js, latestAskedAnswer).
function olderCarried(r,reads){
  var seen=[]; log.forEach(function(e){ if(e.event==='packet.built'&&e.round===r&&e.reads_round===reads)(e.older||[]).forEach(function(c){ var w=c.seat+' '+c.round; if(seen.indexOf(w)<0)seen.push(w); }); });
  return seen.length?'; from an earlier round, for a seat it was not put to: '+seen.sort().join(', '):'';
}
rounds.forEach(function(r){
  out.push('');
  out.push('### Round '+r);
  var pb=lib.roundLine(runDir,r,log);
  if(pb)out.push('');
  // The round's task in words, from the packet through lib.roundTask, never the inbox file name.
  var task=lib.roundTask(runDir,r,log);
  var newestDraft=lib.latestDraft(runDir);
  // A round built before one round was held to one draft names every draft it read.
  var readDrafts=log.filter(function(e){return e.event==='packet.built'&&e.round===r&&typeof e.draft==='string';}).map(function(e){return e.draft;}).filter(function(d,i,a){return a.indexOf(d)===i;});
  if(pb&&readDrafts.length>1)out.push('Draft read: '+readDrafts.join(' and ')+(lib.isFinalRound(r)?', two drafts in one final round: each seat\'s line in the scoreboard names the draft of each read;':', more than one draft in one round: the table under What was sent names each packet\'s;')+' the newest is '+newestDraft+'. Task: '+lib.taskLine(task)+'.');
  else if(pb)out.push('Draft read: '+pb.draft+(lib.isFinalRound(r)&&newestDraft&&pb.draft!==newestDraft?', an earlier draft (the newest is '+newestDraft+')':'')+(lib.draftChangedSince(runDir,pb)?', changed since this round read it':'')+'.'+(pb.reads_round?' Answers carried from round '+pb.reads_round+olderCarried(r,pb.reads_round)+'.':'')+(pb.mode==='navigation'?' Navigation round: no other seat\'s answer carried.':'')+(pb.mode==='focus'?' Focus-question round: no other seat\'s answer carried.':'')+(pb.contract==='critique'?' No rating this round.':pb.rerate?' Rerate: a new rating asked.':'')+' Task: '+lib.taskLine(task)+'.');
  var askedHere=lib.askedIn(runDir,r,log);
  var notAskedHere=askedHere?seats.filter(function(s){return !askedHere[s.id];}).map(function(s){return s.id;}):[];
  if(notAskedHere.length)out.push('');
  if(notAskedHere.length)out.push('Put to '+seats.filter(function(s){return askedHere[s.id];}).map(function(s){return s.id;}).join(', ')+' only; not asked: '+notAskedHere.join(', ')+'.');
  seats.forEach(function(s){
    var files=lib.isFinalRound(r)?[s.id+'.sn.answer.md',s.id+'.redflag.answer.md']:[s.id+'.answer.md'];
    files.forEach(function(f){
      var p=path.join(runDir,'rounds',r,f);
      out.push('');
      out.push('#### '+lib.seatLabel(lib.seatAt(runDir,r,s,f,log))+(f.indexOf('.sn.')>=0?' — S/N ratio':f.indexOf('.redflag.')>=0?' — red flags':''));
      var startNote=fs.existsSync(p)&&lib.fileAsked(runDir,r,f,log)?lib.startNote(runDir,r,s,f,log):null;
      if(startNote){out.push('');out.push('*'+startNote+'*');}
      out.push('');
      var readName=f.indexOf('.sn.')>=0?'sn':f.indexOf('.redflag.')>=0?'redflag':'rating';
      // A missing seat says why when the add-on logged a reason for it (lib.missingReason).
      // The second pass of a first round (issue 88), under the answer it belongs to, or under the Missing line
      // when the seat gave no first pass. A failed second pass is printed with its status, and a cut one marked
      // beside it: every answer in full. Its heading names the model that wrote it when that is not the
      // model named above (lib.crewPassTitle).
      function secondPass(){
        var crew=lib.crewPassRead(runDir,r,s.id,log);
        if(crew){out.push('');out.push('*'+lib.crewPassTitle(runDir,r,s,log)+(crew.ok?'':', a failed read: '+crew.reasons.join('; '))+(crew.truncated?', truncated at '+crew.truncated.at+' words':'')+':*');out.push('');var crewNote=lib.startNote(runDir,r,s,s.id+'.crew.answer.md',log);if(crewNote){out.push('*'+crewNote+'*');out.push('');}out.push(crew.text);}
      }
      var askedRead=lib.isFinalRound(r)?lib.finalAsked(log,r,s.id,readName):lib.wasAsked(runDir,r,s.id,log);
      if(!fs.existsSync(p)){
        var why=lib.missingWhy(lib.missingReason(log,s.id,r,readName));
        out.push(askedRead?'*Missing: no answer file.*'+(why?' '+why:''):'*Not asked this round.*');
        if(f===s.id+'.answer.md')secondPass();
        return;
      }
      // A file in a round never put to its seat: shown where it stands under the not-asked line, never as a read.
      if(!askedRead){out.push('*Not asked this round; this file has no packet behind it, so nothing in it is scored.*');out.push('');out.push(lib.readText(p).trimEnd());return;}
      var seatAsked=f===s.id+'.answer.md'?lib.askedOf(runDir,r,s.id,log):{};
      if(seatAsked.apart){out.push('*Asked of this seat, not the round\'s prompt:* '+seatAsked.apart);out.push('');}
      if(seatAsked.question){out.push('*Question to this seat:* '+seatAsked.question);out.push('');}
      var t=lib.truncationOf(log,s.id,r,readName,lib.sha256(fs.readFileSync(p)));
      if(t){out.push('*'+lib.truncationLine(t)+'*');out.push('');}
      var st=lib.stoppedOf(log,s.id,r,readName,lib.sha256(fs.readFileSync(p)));
      if(st){out.push('*'+lib.stoppedLine(st)+'*');out.push('');}
      out.push(lib.readText(p).trimEnd());
      if(f===s.id+'.answer.md')secondPass();
    });
  });
});
out.push('');
out.push('## What was sent');
out.push('');
out.push('| When (UTC) | Round | Seat | Packet | Draft | Mode | Carried | Missing | Cap | Tokens |');
out.push('|---|---|---|---|---|---|---|---|---|---|');
log.filter(function(e){return e.event==='packet.built';}).forEach(function(e){
  out.push('| '+e.ts+' | '+e.round+' | '+e.seat+' | '+e.file+' | '+e.draft+' | '+e.mode+(e.contract==='critique'?' (no rating)':e.rerate?' + rerate':'')+(e.question&&e.mode!=='seat'?' + question':'')+' | '+((e.carried||[]).map(function(c){return c.seat;}).join(', ')||'—')+' | '+((e.missing||[]).join(', ')||'—')+' | '+e.word_cap+' | '+(e.size?e.size.tokens:'—')+' |');
});
// The price of every round (issue 95): the largest packet by part, the wall and the room, one line per
// round, from the packets' sizes and the seats' walls; nothing a seat reads.
var budgetLines=lib.budgetLines(runDir,log);
if(budgetLines.length){ out.push(''); out.push('Tokens are estimated at four characters each, the add-on\'s rule. '+budgetLines.join(' ')); }
// The models measured: which model each fresh reader ran on, round by round, beside the
// names the run recorded; the labels above are never rewritten from it.
var measuredLines=lib.measuredLines(seats,log);
if(measuredLines.length){
  out.push(''); out.push('**'+lib.MEASURED_HEADING+':** '+lib.MEASURED_NOTE); out.push('');
  measuredLines.forEach(function(l){ out.push('- '+l); });
}
out.push('');
out.push('Full log: log.jsonl in this folder.');
out.push('');
if(WRITE)fs.writeFileSync(path.join(runDir,'record.md'),out.join('\n'));
logLine({event:'record.rendered',file:'record.md',rounds:rounds.length,short:args.short===true});
// The lines said once a run (the legend, the ignore file, a kept brief, the vault): said already when the log holds
// the line that says so. --print repeats the last --short, so there a line counts only when it was said before that one.
var lastShort=-1; log.forEach(function(e,i){ if(e.event==='record.rendered'&&e.short===true)lastShort=i; });
function said(name){ return log.some(function(e,i){ return e.event===name&&(WRITE||lastShort<0||i<lastShort); }); }
if(args.next===true){
  // The Next line names the run and the line that leaves it (Part 85), on a run with rounds and on one without.
  process.stdout.write((rounds.length?lib.nextLine(seats,path.basename(runDir),lib.revisionDue(runDir,log)):noRoundsLine+lib.thisRunLine(path.basename(runDir)))+'\n');
}else if(args.short===true){
  // The scoreboard first (the outside rating of 23bf809): on a run with rounds the person reads the ratings before
  // the crew lines; on a run with none the crew line leads.
  var table=rounds.length?out.slice(tableStart+1,tableEnd).filter(function(l){return l.indexOf('|')===0;}):[];
  var s=(table.length?table.concat(['']):[]).concat([crewLine,'']);
  var createdLine=log.filter(function(e){return e.event==='run.created';})[0]||null;
  var briefText=fs.existsSync(path.join(runDir,'brief.md'))?lib.readText(path.join(runDir,'brief.md')):null;
  seatsLines.forEach(function(l){ s.push(l,''); });
  // Under the crew line and the Seats line (issue 189); the scoreboard now stands above them.
  if(modelsLine)s.push('**Models:** '+modelsLine,'');
  if(damageLine)s.push('**Log:** '+damageLine,'');
  var latestRound=rounds[rounds.length-1];
  // The round before the latest, when it was sent and no answer came: the forming line said it, and only the result reaches
  // the screen by the plugin's own hand.
  var unanswered=latestRound?lib.unansweredBefore(runDir,latestRound,log):null;
  if(unanswered)s.push('**Not answered:** '+lib.unansweredLine(unanswered),'');
  // Under a final round's numbers: what a red flag is to that read, and that the reads carried no brief (lib.finalNote);
  // then, on a run that holds only its first draft, that they read that one: the forming line says it too, and a host may not pass that on.
  var finalWords=latestRound&&lib.isFinalRound(latestRound)?[lib.finalNote(runDir,latestRound,seats,log),lib.firstDraftOnly(runDir)?lib.FIRST_DRAFT_FINAL_LINE:null].filter(Boolean).join(' '):'';
  if(finalWords)s.push('**Final reads:** '+finalWords,'');
  // The ignore file, said once (issue 36): the run that wrote combat-writing/.gitignore says so in
  // its first short form and never again, like the legend.
  if(log.some(function(e){return e.event==='gitignore.written';})&&!said('gitignore.printed')){ s.push(lib.GITIGNORE_LINE,''); logLine({event:'gitignore.printed'}); }
  // The project brief, said once (issue 65): the run that kept the brief as the project's says so in its first short form.
  var keptLine=lastLog(function(e){return e.event==='brief.kept';});
  if(keptLine&&!said('brief.kept.printed')){ s.push(keptLine.name?lib.briefNameKeptLine(keptLine.name):lib.PROJECT_BRIEF_KEPT_LINE,''); logLine({event:'brief.kept.printed'}); }
  // The Insight Vault, said once: how many insights earlier runs left and how the person carries one (step 19).
  var vaultFound=lastLog(function(e){return e.event==='vault.found';});
  if(vaultFound&&!said('vault.printed')){ s.push(lib.vaultLine(vaultFound.insights,briefName),''); logLine({event:'vault.printed'}); }
  if(rounds.length){
    // The legend once per run: the first short form of the run prints it and logs that it did.
    var legendShown=said('legend.printed');
    if(!legendShown){ s.push(lib.SCOREBOARD_LEGEND,''); logLine({event:'legend.printed'}); }
    // The first result after a round also says whose rank seated a reader named at its start and that no seat opens a link:
    // with the legend, so one time among the results that follow a round. A run that began at strategy said both there too (below).
    var firstNotes=legendShown?[]:[lib.rankLine(seats),lib.linksNote(newestText,briefText)].filter(Boolean);
    firstNotes.forEach(function(l){ s.push(l,''); });
    // Which brief the run has, on every round (issue 72): the source and the newest dated update, so the hook's message names it.
    s.push(lib.briefLine(createdLine,briefText,log));
    s.push('','Board: '+path.join(runDir,lib.BOARD_FILE));
  }else{
    s.push(noRoundsLine,'','Started at: '+lib.startedAtLine(runDir,log,rounds));
    // After strategy: the draft's counts, and the one-line warning, before any seat reads it;
    // and which brief the run has (issue 65).
    if(newestFacts)s.push('','Draft: '+lib.draftFactsLine(newestFacts)+(oneLine?'\n'+oneLine:''));
    s.push('',lib.briefLine(createdLine,briefText,log));
    // The result before any round (strategy stored the draft, nothing read it): whose rank seated a reader named at its start, and
    // that no seat opens a link. The first result after a round says both again, with the legend (above).
    [lib.rankLine(seats),lib.linksNote(newestText,briefText)].filter(Boolean).forEach(function(l){ s.push('',l); });
  }
  // Last above the seat key: with both final reads standing on the newest draft, how to record it once it is out.
  var whenOut=latestRound?lib.whenOutLine(runDir,latestRound,seats,log):null;
  if(whenOut)s.push('',whenOut);
  s.push('','Seat key: '+lib.seatKey(seats));
  process.stdout.write(s.join('\n')+'\n');
}else process.stdout.write(path.join(runDir,'record.md')+'\n');
