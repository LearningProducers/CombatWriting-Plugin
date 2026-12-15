// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// credit.js: what else a credit sentence holds, and what it leaves of a flip's credit.
//
// No command line: lib.js loads it and hands it the four things of its own it reads (lib.nameWords,
// lib.seatIdPattern, lib.seatShortName and the word for a model that was not reported). It reads no file and
// writes none. lib.attributedQuotes calls creditLeft for each quote it has credited to one seat.
//
module.exports=function(h){
var nameWords=h.nameWords, seatIdPattern=h.seatIdPattern, seatShortName=h.seatShortName, MODEL_UNREPORTED=h.MODEL_UNREPORTED;
// What else a credit sentence holds, and what it leaves of the credit (the rule is stated in check-flip.js's
// header). attributedQuotes finds the one seat a sentence credits; this reading runs after it and only takes
// away: it names no seat and widens no passage, so no quote counts with it that did not count without it.
// `scope` is the credit sentence with the quote's place (quoteAt to quoteEnd) and, from coreEnd on, the sentence
// after it, of which only what stands with the quote is read; `alone` says the quote stands in a sentence of its own. Names are read by their words (lib.nameWords): a
// run counts when it is a whole name or a seat key's name, when it holds two words (one of three letters, or a
// word first), one word of three letters that is not common (NAME_COMMON), or when it is glued to the id.
// Returns {bits, by} (1 the answer, 2 the second pass) or {unresolved, other}.
var NAME_COMMON=['model','models','seat','seats','the','and','for','with','latest','large','small','medium','mini','max','pro','plus','fast','flash','open','local','code','chat','instruct','preview','turbo','nano','lite','ultra','deep','think','thinking','reasoning','vision','free','new','base','tiny','instant','high','low','beta','alpha','editor','writer','reader','text'];
var SAY_WORDS=['wrote','writes','said','says','noted','notes','argued','argues','observed','observes','flagged','flags','stated','states','put','puts','called','calls','pointed','points','out','that','it','this','is','was','right','line','point','words','here','written','came','comes','belongs','credited','author','did','i','think','believe'];
var SAY_VERBS=SAY_WORDS.slice(0,20).concat(['is','was','did','came','comes','belongs']);
var LINK_WORDS=['i.e','e.g','a.k.a','aka','viz','cf','as','on','at','in','by','of','is','was','the','a','an','running','runs','now','formerly','known','called','labelled','labeled','which','that','model','llm','seat','reader','read','answer','critique','point','line','pass','from','for','with','via','using','per','to','c/o','h/t','re','credit','courtesy','source','according','what'];
// The joining words that set a name against an id; past any other, the sentence's first word may be a plain one ("Sharp point from seat-2").
var NAME_LINKS=['i.e','e.g','a.k.a','aka','viz','cf','as','on','at','in','is','was','running','runs','now','formerly','known','called','labelled','labeled','model','llm','seat','reader','using','via'];
var OPENERS=['yes','no','agreed','true','right','fair','indeed','overall','however','instead','rather','first','second','third','next','still','again','here','now','then','thus','also','so','well','okay','correct','note','see','per','and','but','this','it','what','my','we','they','there','one','both','all','each','everyone','someone','nobody'];
var PLAIN_CAPS=['i','round','stand','rating','sn','sfq','fq','draft','brief','answer','crew','contract','seat','monday','tuesday','wednesday','thursday','friday','saturday','sunday','january','february','march','april','may','june','july','august','september','october','november','december'];
var COUNT_WORDS=['round','draft','point','paragraph','line','pass','item','step','option','sentence','section','part','page','version','number','rating','score','about','from','than','under','over','all','both','top','last','first','next','and','not'];
var DENY_WORDS=['not','never','no','nor','neither','cannot','unlike','versus','vs','than','instead','without','except','contrary'];
// After a name, a word of denial takes its credit away only before a word of saying or at the clause's end
// ("Cedar did not write", "Cedar did not."); "seat-2 did not hedge" denies no credit.
// A sentence's first word that opens a clause of the writer's own ("Given Dana, seat-2 wrote") is no part of a name.
var CLAUSE_OPENERS=['given','since','with','after','before','when','while','if','because','unlike','like','considering','following','regarding','reading','rereading','having','seeing','knowing','despite','although','though','once','until','during','about','for','not'];
var AUTHOR_WORDS=['wrote','writes','written','said','says','noted','notes','argued','argues','observed','observes','flagged','flags','stated','states','author','authored','credited','belongs','came','comes','attributed','wording','phrasing','source','credit','courtesy','borrowed','owe','thanks','deserves','per','straight'];
var AUX_WORDS=['did','does','do','has','had','have','would','could','can','will','is','was','may','might','should'];
var SAY_STEMS=['write','writes','wrote','written','say','says','said','state','states','stated','note','notes','noted','argue','argues','argued','put','flag','flagged','observe','observed','claim','claimed','author','authored','writer','source','make','made','it','this','that','so'];
var NAME_CHUNK='[\\p{L}\\p{N}][\\p{L}\\p{N}._\\-\\/:@\'’]*';
var CHUNK_ALL=new RegExp(NAME_CHUNK,'gu');
function passBits(wrote){ return wrote==='answer'?1:wrote==='crew'?2:wrote==='none'?0:3; }
function creditLeft(scope,quoteAt,quoteEnd,coreEnd,citedId,everyone,alone){
  scope=scope.replace(/[*`]/g,' ');
  // `tail`: the names and ids of the sentence after; one of them counts when the walk from the quote meets it.
  var idents=[], company=Object.create(null), ids=[], tail=[], m, seen=Object.create(null), foreign=null;
  company.served=company.by=true;
  everyone.forEach(function(s){
    if(seen[s.id])return; seen[s.id]=true;
    var re=seatIdPattern(s.id); re.lastIndex=0;
    while((m=re.exec(scope))){
      var pl=s.id===citedId?{at:m.index,end:m.index+m[0].length,bits:3,id:true}:{at:m.index,end:m.index+m[0].length,other:s.id};
      if(pl.at>=coreEnd)tail.push(pl); else if(pl.other)foreign=pl.other; else ids.push(pl);
    }
  });
  if(foreign)return {unresolved:'other',other:foreign};
  everyone.forEach(function(s){
    if(s.id===citedId)nameWords((s.company||'')+' '+(s.served_by||'')).forEach(function(t){ company[t.w]=true; });
    if(!s.model||s.model===MODEL_UNREPORTED)return;
    var seq=nameWords(s.model).map(function(t){return t.w;});
    if(seq.length)idents.push({seat:s,seq:seq,short:nameWords(seatShortName(s)||'').map(function(t){return t.w;}).join(' '),bits:s.id===citedId?passBits(s.wrote):null});
  });
  var starts=Object.create(null); idents.forEach(function(n,ni){ n.seq.forEach(function(w,k){ (starts[w]=starts[w]||[]).push([ni,k]); }); });
  // A gap that glues two places: marks alone, or the credited seat's company in its parentheses, and short.
  function glue(from,to){
    if(to<from||to-from>80)return false;
    var gap=scope.slice(from,to).replace(/^['\u2019]s(?!\p{L})/u,'');
    return gap.indexOf(';')<0&&nameWords(gap).every(function(t){ return company[t.w]||LINK_WORDS.indexOf(t.w)>=0; });
  }
  var toks=nameWords(scope), mentions=[], i=0, nextId=0;
  while(i<toks.length){
    var cands=starts[toks[i].w];
    if(!Array.isArray(cands)){ i++; continue; }
    var best=0, span=0, hold=[];
    cands.forEach(function(c){
      // `len` words of the name over `ti` of the text: a "v" set against a number is the number's ("Sonnet v4.5").
      var n=idents[c[0]], len=0, ti=0, tk;
      while(c[1]+len<n.seq.length&&(tk=toks[i+ti])){
        if(len&&!/^[^\p{L}\p{N},;()"]{0,3}$/u.test(scope.slice(toks[i+ti-1].end,tk.at)))break;
        if(len&&tk.w==='v'&&n.seq[c[1]+len]!=='v'&&toks[i+ti+1]&&toks[i+ti+1].at===tk.end){ ti++; continue; }
        if(tk.w!==n.seq[c[1]+len])break;
        len++; ti++;
      }
      if(len>best){ best=len; span=ti; hold=[{n:n,k:c[1]}]; } else if(len&&len===best){ hold.push({n:n,k:c[1]}); span=Math.max(span,ti); }
    });
    var run=toks.slice(i,i+span), at=run[0].at, end=run[span-1].end, words=run.map(function(t){return t.w;}).join(' ');
    // A run that is one name whole is that name, and no longer name that holds it.
    var whole=hold.filter(function(h){ return h.k===0&&h.n.seq.length===best; });
    if(whole.length)hold=whole;
    while(nextId<ids.length&&ids[nextId].at<end)nextId++;
    var glued=(nextId<ids.length&&glue(end,ids[nextId].at))||(nextId>0&&ids[nextId-1].end<=at&&glue(ids[nextId-1].end,at));
    var letter=function(t){ return /\p{L}/u.test(t.w); };
    var counts=whole.length>0||hold.some(function(h){ return h.n.short===words; })
      ||(best>=2&&(letter(run[0])||run.some(function(t){ return letter(t)&&t.w.length>=3; })))
      ||(best===1&&letter(run[0])&&run[0].w.length>=3&&NAME_COMMON.indexOf(run[0].w)<0)
      ||(glued&&(best>=2||(letter(run[0])&&run[0].w.length>=2)));
    // A number that runs on past the name ("Sonnet 4.7" where the seat holds 4.6 and 4.5) is no model of the round.
    // A version that is no model's of the round: a number that runs on past the name ("Sonnet 4.7"), a letter set
    // against it ("4.6b"), a version cut short ("Sonnet 4" for 4.6), a number the name does not hold ("Claude 3").
    var nx=toks[i+span], gap=nx?scope.slice(end,nx.at):null, lastNum=!letter(run[span-1]), short=function(w){ return w!==undefined&&/^\p{N}{1,3}$/u.test(w); };
    var odd=nx&&lastNum&&((short(nx.w)&&/^[.\-_]$/.test(gap))||(letter(nx)&&nx.at===end));
    if(!odd&&!whole.length&&lastNum)odd=hold.every(function(h){ return short(h.n.seq[h.k+best]); });
    if(!odd&&!whole.length&&!lastNum&&nx&&short(nx.w)&&/^[\s.\-_]?$/.test(gap)){
      var num=[nx.w]; for(var j=i+span+1;toks[j]&&!letter(toks[j])&&/^[.\-_]$/.test(scope.slice(toks[j-1].end,toks[j].at));j++)num.push(toks[j].w);
      var fits=hold.filter(function(h){ var q=h.n.seq; for(var a=0;a+num.length<=q.length;a++){ if(num.every(function(w,b){ return q[a+b]===w; })&&!(a&&!/\p{L}/u.test(q[a-1]))&&!short(q[a+num.length]))return true; } return false; });
      if(fits.length){ hold=fits; span+=num.length; end=toks[i+span-1].end; } else odd=true;
    }
    if(counts){
      var mine=hold.filter(function(h){ return h.n.bits!==null; }), bits=0; mine.forEach(function(h){ bits|=h.n.bits; });
      var place=!mine.length?{at:at,end:end,other:hold[0].n.seat.id}:odd?{at:at,end:end,fault:{unresolved:'unknown'}}:{at:at,end:end,bits:bits,by:mine.length===1?mine[0].n.seat:null};
      if(at>=coreEnd)tail.push(place); else if(place.fault)return place.fault; else if(place.other)return {unresolved:'other',other:place.other}; else mentions.push(place);
    }
    i+=span;
  }
  // Rules 4 and 5. Every chunk of the sentence is judged where a credit is read: before the quote, beside the id,
  // just after the quote.
  function over(list,c){
    var lo=0, hi=list.length-1;
    while(lo<=hi){ var mid=(lo+hi)>>1; if(list[mid].end<=c.at)lo=mid+1; else if(list[mid].at>=c.end)hi=mid-1; else return true; }
    return false;
  }
  var chunks=[], cm; CHUNK_ALL.lastIndex=0;
  while((cm=CHUNK_ALL.exec(scope))){
    if(/^s$/i.test(cm[0])&&/['’]/.test(scope.charAt(cm.index-1)))continue;
    var bare=cm[0].replace(/['’]s$/,'');
    chunks.push({at:cm.index,end:cm.index+cm[0].length,text:bare.replace(/[._\-:\/@'’]+$/,''),poss:bare!==cm[0],n:chunks.length});
  }
  function chunkLeft(pos){ var lo=0, hi=chunks.length-1, k=-1; while(lo<=hi){ var mid=(lo+hi)>>1; if(chunks[mid].end<=pos){ k=mid; lo=mid+1; } else hi=mid-1; } return k<0?null:chunks[k]; }
  function chunkRight(pos){ var c=chunkLeft(pos), k=c?c.n+1:0; while(k<chunks.length&&chunks[k].at<pos)k++; return chunks[k]||null; }
  tail.sort(function(x,y){ return x.at-y.at; });
  var extras=[], fault=null, tailFirst=chunkRight(coreEnd), took=false;
  function numberNo(c){ return /^no$/i.test(c.text)&&/^\.?\s?\p{N}/u.test(scope.slice(c.at+2,c.at+5)); }
  // One chunk: 'stop' for a name of the seat, its id or its company; 'link' for a word that joins a name to an id;
  // 'num' for a number; 'word' for a plain word; else a fault is set. `lax` lets the sentence's first word be a
  // plain word when a space and no word of saying follows it ("Reading seat-2", never "Gemini wrote").
  function judge(c,lax){
    if(over(mentions,c)||over(ids,c))return 'name';
    var t=c.text, low=t.toLowerCase();
    if(LINK_WORDS.indexOf(low)>=0||numberNo(c))return 'link';
    if(!/\p{L}/u.test(t))return 'num';
    if(!(/\p{Lu}/u.test(t)||/\p{N}/u.test(t))||PLAIN_CAPS.indexOf(low)>=0||/^(?:i['’]\p{L}+|\p{N}+(?:st|nd|rd|th))$/u.test(low))return 'word';
    if((c.n===0||c===tailFirst)&&!c.poss&&/^\p{Lu}\p{Ll}+$/u.test(t)){
      var nx=chunks[c.n+1];
      if(/ly$/.test(t)||OPENERS.indexOf(low)>=0||(lax&&(!nx||(!scope.slice(c.end,nx.at).trim()&&SAY_VERBS.indexOf(nx.text.toLowerCase())<0&&(/^\p{Ll}/u.test(nx.text)||over(mentions,nx)||over(ids,nx))))))return 'word';
    }
    if(nameWords(t).every(function(w){ return company[w.w]; }))return 'stop';
    // A name written with no space ("ClaudeSonnet4.6") is read by its letters and digits run together.
    var squash=low.replace(/[^\p{L}\p{N}]/gu,''), held=squash.length>=4?idents.filter(function(n){ return n.seq.join('').indexOf(squash)>=0; }):[];
    if(!held.length){ fault={unresolved:'unknown'}; return 'stop'; }
    var mine=held.filter(function(n){ return n.bits!==null; });
    if(!mine.length){ fault={unresolved:'other',other:held[0].seat.id}; return 'stop'; }
    var bits=0; mine.forEach(function(n){ bits|=n.bits; });
    extras.push({at:c.at,end:c.end,bits:bits,by:mine.length===1?mine[0].seat:null});
    return 'stop';
  }
  // Where a word can be the writer it is judged: in the clause of a name or an id that credits, before that
  // name and after it up to a word of saying ("Grok 4 wrote in seat-2", "Cedar and GPT wrote"). A word in a
  // clause of its own ("On Dana's request, ...") or after the word of saying ("... is right about Dana's
  // deadline:") is the writer's own matter. With no credit before the quote, every chunk from the quote to the
  // last credit after it is judged.
  var places=mentions.concat(ids).sort(function(x,y){ return x.at-y.at; });
  var lastAfter=places.length&&places[0].at>=quoteEnd?places[places.length-1].end:-1, BREAK=/[,;:\u2013\u2014]/;
  // One pass: in a clause, up to its last credit every chunk is judged, and after it up to a word of saying.
  for(var pi=0;pi<places.length&&!fault&&places[pi].at<quoteAt;){
    var pl=places[pi], c=chunkLeft(pl.at), first=null;
    while(c&&!BREAK.test(scope.slice(c.end,first?first.at:pl.at))){ first=c; c=chunks[c.n-1]; }
    var lastPl=pl, pj=pi+1;
    for(;pj<places.length&&places[pj].at<quoteAt&&!BREAK.test(scope.slice(lastPl.end,places[pj].at));pj++)lastPl=places[pj];
    for(c=first||chunkRight(pl.at);c&&!fault&&c.end<=lastPl.at;c=chunks[c.n+1])judge(c,true);
    var pos=lastPl.end;
    while(!fault&&(c=chunkRight(pos))&&c.end<=quoteAt&&!BREAK.test(scope.slice(pos,c.at))&&SAY_VERBS.indexOf(c.text.toLowerCase())<0){ judge(c,true); pos=c.end; }
    pi=pj;
  }
  for(var k=0;k<chunks.length&&!fault&&lastAfter>=0;k++)if(chunks[k].at>=quoteEnd&&chunks[k].end<=lastAfter)judge(chunks[k],true);
  // The clause that leads into the quote names its writer: every chunk of it up to its first word of saying is
  // judged ("..., Grok 4 wrote", "seat-2 said, via GPT 5,"); what follows the word of saying is the writer's own
  // matter ("... is right about Dana's deadline:").
  if(!fault&&quoteAt>0){
    var qe=quoteAt; while(qe>0&&/[\s,:]/.test(scope.charAt(qe-1)))qe--;
    var qs=qe; while(qs>0&&!BREAK.test(scope.charAt(qs-1)))qs--;
    var w=chunkRight(qs), subject=0;
    for(;w&&w.end<=qe&&!fault&&SAY_VERBS.indexOf(w.text.toLowerCase())<0;w=chunks[w.n+1]){ judge(w,true); subject++; }
    // A clause that opens on its word of saying has its writer before an aside ("GPT-5, echoing Cedar, wrote"),
    // and a quote that stands alone is credited by the whole sentence before it: every chunk before the quote is judged.
    // An aside that opens on a preposition of place or time is the writer's own ("..., on the API, wrote").
    var skip=false;
    if(!subject||alone)for(var k2=0;k2<chunks.length&&!fault&&chunks[k2].end<=quoteAt;k2++){
      if(!k2||BREAK.test(scope.slice(chunks[k2-1].end,chunks[k2].at)))skip=['on','at','in','about','for','with','during','after','before','regarding'].indexOf(chunks[k2].text.toLowerCase())>=0;
      if(!skip)judge(chunks[k2],true);
    }
  }
  // After the quote a name is read as its credit only where the words claim it: a word of authorship follows it
  // ("Cedar wrote it.", "No, Cedar did."), or it closes its clause, or a word for the line follows it, after a
  // word of authorship or of source, "is" or "was", a dash or a parenthesis from the quote, or as a possessive
  // ("... was written by Cedar.", "... per Cedar", "It was Cedar.", "(Cedar)", "... is Cedar's.", "Cedar's
  // line."); a word of denial claims a name of the round alone ("Not Cedar."). A capitalised word in the
  // writer's own reason claims nothing ("The API needs a default.", "That said, OAuth2 is fine.", "Not HTTP.",
  // "Dana's deadline is Friday.").
  function claims(c,st,known){
    var j=c.n+1;
    while(j<chunks.length&&j<c.n+4&&!scope.slice(chunks[j-1].end,chunks[j].at).trim()&&(/\p{Lu}/u.test(chunks[j].text)||/\p{N}/u.test(chunks[j].text))&&[SAY_WORDS,DENY_WORDS,LINK_WORDS,OPENERS].every(function(l){ return l.indexOf(chunks[j].text.toLowerCase())<0; }))j++;
    var last=chunks[j-1], rest=scope.slice(last.end), next=[];
    for(var k=c.n+1;k<chunks.length&&k<c.n+6&&!/[.;!?]/.test(scope.slice(chunks[k-1].end,chunks[k].at));k++)next.push(chunks[k].text.toLowerCase());
    if(next.some(function(w){ return AUTHOR_WORDS.indexOf(w)>=0||w==='did'; }))return true;
    var closes=/^\s*(?:\([^()]{0,24}\))?\s*(?:[.,;:!?)]|$)/.test(rest)||['line','point','words','quote','sentence','read','answer','critique','phrasing','wording'].indexOf(next[j-c.n-1])>=0;
    return closes&&(st.author||st.be||st.src||st.marked||c.poss||last.poss||(st.nay&&!!known));
  }
  function walk(from,right,say){
    var pos=from, num=false, named=false, crossed=false, st={author:false,be:false,src:false,marked:false,nay:false};
    for(var step=0;step<(say?6:5)&&!fault;step++){
      var c=right?chunkRight(pos):chunkLeft(pos);
      if(!c||(right&&from<=quoteAt&&c.at>=quoteAt)||(!right&&from>=quoteEnd&&c.end<=quoteAt)||(!say&&c.at>=coreEnd))return;
      var gap=(right?scope.slice(pos,c.at):scope.slice(c.end,pos)).replace(/^\s*['’]s(?!\p{L})/u,'');
      // Past a name of the seat, a comma ends what stands with the id ("Unlike GPT, Cedar (seat-2)" credits Cedar).
      if(gap.length>12||/[\p{L}\p{N};]/u.test(gap)||(named&&!say&&gap.indexOf(',')>=0))return;
      var low=c.text.toLowerCase(), r=null, c2=right&&chunks[c.n+1];
      // Across a comma from the id, a preposition opens the writer's own clause ("seat-2, on the API, wrote").
      if(!say&&gap.indexOf(',')>=0&&['on','at','in','by','of','for','with','from','to','per','via','as'].indexOf(low)>=0)return;
      if(!say&&!right){
        crossed=crossed||gap.indexOf(',')>=0;
        if(crossed&&LINK_WORDS.indexOf(low)<0&&/\p{L}/u.test(c.text)){ var lp=chunkLeft(c.at); while(lp&&(LINK_WORDS.indexOf(lp.text.toLowerCase())>=0||((lp.n>0||CLAUSE_OPENERS.indexOf(lp.text.toLowerCase())<0)&&(/\p{Lu}/u.test(lp.text)||/\p{N}/u.test(lp.text))))&&!scope.slice(lp.end,c.at).replace(/[\p{L}\p{N}\s'"\u2018\u2019\u201C\u201D]/gu,''))lp=chunkLeft(lp.at); if(lp&&!/[,;:()\[\]\u2013\u2014]/.test(scope.slice(lp.end,c.at)))return; }
      }
      if(say){
        if(!step)st.marked=/[-–—(\[]/.test(gap);
        // A word of denial after the quote takes the credit before it away only when a name follows it and is
        // claimed ("...? No, Cedar did."); alone it is the writer's own reason ("Without an hour ...").
        if(DENY_WORDS.indexOf(low)>=0&&!numberNo(c)){ st.nay=true; r='link'; }
        else if(AUTHOR_WORDS.indexOf(low)>=0||SAY_WORDS.indexOf(low)>=0||LINK_WORDS.indexOf(low)>=0||/^\p{L}{3,}ly$/u.test(low)){ r='link'; if(AUTHOR_WORDS.indexOf(low)>=0)st.author=true; if(low==='is'||low==='was')st.be=true; if(['from','by','per','via','to','of'].indexOf(low)>=0)st.src=true; }
        else if(!claims(c,st,c.at>=coreEnd?tail.some(function(tp){ return tp.at<c.end&&tp.end>c.at; }):over(mentions,c)||over(ids,c)))return;
      }
      // A name or an id of the sentence after is the credit that trails the quote.
      if(!r&&c.at>=coreEnd)tail.forEach(function(tp){
        if(tp.end<=c.at||tp.at>=c.end||r||fault)return;
        if(tp.fault||tp.other){ fault=tp.fault||{unresolved:'other',other:tp.other}; return; }
        if(st.nay){ fault={unresolved:'denied'}; return; }
        if(!tp.used){ tp.used=true; (tp.id?ids:mentions).push(tp); took=true; }
        r='name';
      });
      if(fault)return;
      if(!r)r=judge(c,(!step&&!gap.trim())||c===tailFirst||named);
      if(say&&st.nay&&r==='name'&&!fault)fault={unresolved:'denied'};
      if(r==='link'&&NAME_LINKS.indexOf(low)<0)named=true;
      if(r==='word'&&NAME_COMMON.indexOf(low)>=0&&low!=='the')r='link';
      if(r==='word'&&right&&gap.indexOf('(')>=0&&c2&&/^\p{N}/u.test(c2.text)&&!scope.slice(c.end,c2.at).trim())num=true;
      else if(right)num=false;
      // A plain word and a number beside the id ("gemini 3 (seat-2)") is a name's shape; a word that counts is none.
      if(r==='word'&&num&&low.length>=3&&COUNT_WORDS.indexOf(low)<0)fault={unresolved:'unknown'};
      if(r!=='link'&&r!=='num'&&r!=='name')return;
      num=r==='num'; named=named||r==='name'; pos=right?c.end:c.at;
    }
  }
  for(var d=0;d<ids.length&&!fault;d++){ walk(ids[d].at,false,false); walk(ids[d].end,true,false); }
  if(!fault&&quoteEnd<scope.length)walk(quoteEnd,true,true);
  if(took){ mentions.sort(function(x,y){ return x.at-y.at; }); ids.sort(function(x,y){ return x.at-y.at; }); }
  if(fault)return fault;
  // A credit after the quote stands with it when only words of saying and joining words lie between ("..." says Cedar).
  function trails(){
    var pos=quoteEnd, c;
    for(var step=0;step<6&&(c=chunkRight(pos))&&!/[\p{L}\p{N};]/u.test(scope.slice(pos,c.at));step++){
      if(over(mentions,c)||over(ids,c))return true;
      if(SAY_WORDS.indexOf(c.text.toLowerCase())<0&&LINK_WORDS.indexOf(c.text.toLowerCase())<0)return false;
      pos=c.end;
    }
    return false;
  }
  if(lastAfter>=0&&!trails())return {unresolved:'apart'};
  if(extras.length){ mentions=mentions.concat(extras).sort(function(x,y){ return x.at-y.at; }); places=mentions.concat(ids).sort(function(x,y){ return x.at-y.at; }); }
  // The groups: a name glued to the id is one credit. A comma glues a name to the id, never one name to another
  // ("Unlike Beacon, Cedar (seat-2) wrote" is two groups).
  var group=null, groups=[], prev=null;
  places.forEach(function(p){
    if(group&&glue(group.end,p.at)&&(prev.id||p.id||scope.slice(group.end,p.at).indexOf(',')<0)){ group.end=Math.max(group.end,p.end); group.bits&=p.bits; if(p.by)group.by=p.by; }
    else groups.push(group={at:p.at,end:p.end,bits:p.bits,by:p.by||null});
    prev=p;
  });
  // Rule 5: a credit denied in its own clause. Before it, a word of denial over joining words alone ("not
  // Cedar", "instead of the Cedar model"); after it, past a helping verb, a word of denial before a word of
  // saying or the clause's end ("Cedar did not write", "Cedar never said"), or "vs.".
  var denied=false, CUT=/[,;:\u2013\u2014]/;
  function deny(c){ var low=c.text.toLowerCase(); return (DENY_WORDS.indexOf(low)>=0&&!numberNo(c))||/n['\u2019]t$/.test(low); }
  function sameSide(a,b){ return (a<=quoteAt)===(b<=quoteAt)||(a>=quoteEnd&&b>=quoteEnd); }
  groups.forEach(function(g){
    var c, pos=g.at, step;
    for(step=0;step<3&&(c=chunkLeft(pos))&&!CUT.test(scope.slice(c.end,pos))&&sameSide(c.at,g.at);step++){
      if(deny(c)){ g.denied=true; break; }
      if(LINK_WORDS.indexOf(c.text.toLowerCase())<0)break;
      pos=c.at;
    }
    pos=g.end;
    for(step=0;step<3&&!g.denied&&(c=chunkRight(pos))&&!CUT.test(scope.slice(pos,c.at))&&sameSide(g.end,c.end);step++){
      var low=c.text.toLowerCase();
      if(deny(c)){
        var n2=chunkRight(c.end);
        var n3=n2&&chunks[n2.n+1], said=function(x){ return x&&SAY_STEMS.indexOf(x.text.toLowerCase())>=0; };
        if(low==='vs'||low==='versus'||!n2||CUT.test(scope.slice(c.end,n2.at))||!sameSide(c.end,n2.end)||said(n2)||(said(n3)&&sameSide(c.end,n3.end)&&!CUT.test(scope.slice(n2.end,n3.at))))g.denied=true;
        break;
      }
      if(AUX_WORDS.indexOf(low)<0)break;
      pos=c.end;
    }
    if(g.denied)denied=true;
  });
  var all=3, kinds=Object.create(null); mentions.forEach(function(x){ all&=x.bits; kinds[x.bits]=true; });
  var by=null; mentions.forEach(function(x){ if(x.by&&x.bits===all)by=x.by; });
  var clash=all===0&&Object.keys(kinds).length>1, why={unresolved:clash?'two':'denied'};
  if(!denied&&!clash)return {bits:all,by:by};
  // Rule 3: two names that share no passage, or a credit denied. The credit is the group tied to the quote, or
  // it is unresolved.
  var tied=null; groups.forEach(function(g){ if(g.end<=quoteAt)tied=g; });
  if(!tied||tied.bits===0||tied.denied||trails())return why;
  // A joining word before the name opens the clause with it ("the Cedar model").
  var open=tied.at, lw; while((lw=chunkLeft(open))&&!scope.slice(lw.end,open).trim()&&LINK_WORDS.indexOf(lw.text.toLowerCase())>=0)open=lw.at;
  var lead=scope.slice(Math.max(0,open-8),open).trimEnd();
  var bridge=/^\)?(?:['’]s)?([^,;:()–—]*)[:,]?\s*$/.exec(scope.slice(tied.end,quoteAt));
  var said=bridge?nameWords(bridge[1]):null;
  if((open>0&&lead!==''&&!/(?:[,;:–—]|\s-|--)$/.test(lead))||!said||said.length>5||!said.every(function(t){ return SAY_WORDS.indexOf(t.w)>=0; }))return why;
  return {bits:tied.bits,by:tied.by};
}
return {creditLeft:creditLeft,passBits:passBits};
};
