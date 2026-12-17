// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// credit.js: the credit reader. An answer is read once (readAnswer): which lines are the seat's own, which are code,
// a rewrite or a quote, and which own line is a credit. The rating check, the credit check and the board read that
// one result. The words of a credit are matched against the passage it names by one rule (normalizeTracked,
// whereWords), and the place they were found is kept, so the sentence shown is the one that holds them. Plain Node,
// no dependencies; lib.js requires it and passes every name on, so the scripts read lib.
//
// THE CREDIT, in one form. A credit is one line of the seat's own, indented three spaces or fewer, that reads in
// this order and holds nothing else: a list mark and a space, or none; "**" or "__" around the whole line, or none;
// the label MOVED BY in capitals, one space between its words; one space and the reference in square brackets, one
// to four digits and a letter ([2A]); a colon straight after the bracket and one space or more; the words between
// one pair of double quote marks, straight or curly, the opening mark first and the closing mark the last on the
// line, everything between them the credited text as written; after the closing mark a full stop, the closing
// "**" or "__" and spaces, or nothing. A line that opens on the label in capitals in any other form, or on the label
// in other capitals before a bracketed reference, is a credit that fails (CREDIT_FORM); so is a line that holds the
// label in capitals and a reference anywhere else (creditInForm). A line indented four spaces or more is none.

var MOVED_BY_LABEL='MOVED BY';
var REWRITE_BEGIN='=== REWRITE BEGIN ===', REWRITE_END='=== REWRITE END ===';
var CREDIT_FORM='holds '+MOVED_BY_LABEL+' outside the one form of a credit: the label in capitals, the reference in square brackets, a colon, then the words between double quote marks with nothing after them';
// THE MOVED BY LINE: how a seat credits the words that changed its rating. A packet prints a reference in square
// brackets over every passage it carries (passageLine: [2A] is seat-2's answer, [2B] its second pass), and a seat
// whose rating changed writes one line of its own, MOVED BY [2A]: "the words". The line is read by its form and
// never by its sentence. No name, no word of saying and no word of denial is read anywhere in an answer, so
// nothing a seat writes in its own prose gives a credit, and only a line that shows the label in capitals with a
// reference, a credit in form (creditInForm), takes one away; who wrote the credited words is said
// from the packet (checkFlip).
// A line with the spaces and the emphasis or code marks at its two ends dropped, in one walk: the pattern it
// replaces reread a long run of marks inside a line once for each of its characters (200,000 asterisks, 24 s).
function bareLine(l){
  var t=String(l).trim(), a=0, b=t.length;
  while(a<b&&'`*_'.indexOf(t.charAt(a))>=0)a++;
  while(b>a&&'`*_'.indexOf(t.charAt(b-1))>=0)b--;
  return t.slice(a,b).trim();
}
// A credit in form that movedByOf cannot read marks the change INVALID: no such line is passed over beside a line
// that holds.
var ZERO_WIDTH_RE=/[\u200B-\u200D\u2060\uFEFF\u00AD]/g;
var CREDIT_LABEL_RE=/(?<![\p{Lu}\p{N}])MOVED[^\p{L}\p{N}\n]{0,3}BY(?!\p{L})/gu, REF_TOKEN='(?<![\\p{L}\\p{N}])\\d{1,4} ?[A-Za-z](?![\\p{L}\\p{N}])';
var CREDIT_REF_RE=new RegExp(REF_TOKEN,'u'), CREDIT_REF_ALL=new RegExp(REF_TOKEN,'gu');
var CREDIT_NEXT_RE=new RegExp('[^\\p{L}\\p{N}\\n]{0,6}(?:passage ?)?(?:\\\\?[\\p{Ps}<][^\\p{Pe}>]{0,40}?)?'+REF_TOKEN,'iuy');
var LINE_MARK_RE=/\(?(?<![\p{L}\p{N}])(?:\d{1,3}|[A-Za-z])[.)]|\[[ xX]\]|\[(?:\d{1,3}|[A-Za-z])\]|(?<![\p{L}\p{N}])\d{1,3}:?(?![\p{L}\p{N}])/gu;
var CREDIT_UNREADABLE=CREDIT_FORM;
function creditFold(t){
  if(/[^\x00-\x7F]/.test(t))t=t.normalize('NFKD').replace(/[\u115F\u1160\u3164\uFFA0\u2800]/g,' ').replace(/[\p{M}\p{Cf}\p{Default_Ignorable_Code_Point}\u{1D159}]/gu,'');
  // A tag of HTML's inline or block names is no word: "<b>MOVED BY</b>" opens on the label. "<MOVED BY>" is no such tag.
  return t.replace(/\x1B\[[0-9;]{0,12}[A-Za-z]/g,'').replace(/[\x00-\x08\x0B-\x1F\x7F-\u009F]/g,'').replace(/<\/?(?:a|abbr|b|big|br|cite|code|del|div|em|font|i|ins|kbd|mark|p|q|s|samp|small|span|strike|strong|sub|sup|tt|u|var)(?:\s[^<>]{0,80})?\/?>/gi,' ').replace(/&(?:#\d{1,7}|#x[0-9A-Fa-f]{1,6}|[A-Za-z]{2,8});|\\[nrt]/g,' ').replace(/[*_~]/g,'').replace(/\s+/g,' ');
}
// One walk: whether words stand before the label is asked once, for the first label on the line (they stand before
// every later one too); each label is then judged by the two characters before it and by what stands straight
// after it, read in place.
function creditInForm(s){
  if(/^ *>/.test(s))return null;
  // A reference glued to the label ("MOVED BY2B", "MOVED BYPassage 2B") is read as one set off by a space.
  var f=creditFold(s).replace(/(MOVED[^\p{L}\p{N}\n]{0,3}BY)(?=\d|[Pp]assage)/gu,'$1 '), g=f.replace(/`/g,''), m, first=true, named=Object.create(null);
  if(g.indexOf('MOVED')<0)return null;
  var form={ok:false,form:true,why:CREDIT_UNREADABLE};
  CREDIT_LABEL_RE.lastIndex=0;
  while((m=CREDIT_LABEL_RE.exec(g))){
    if(first){ first=false; if(!/[\p{L}\p{N}]/u.test(g.slice(0,m.index).replace(LINE_MARK_RE,'').replace(CREDIT_REF_ALL,'')))return form; }
    // After other words: the label that opens a quotation is quoted material, and one that opens a code span is the
    // line named.
    var k=g.charAt(m.index-1)===' '?m.index-2:m.index-1, q=k<0?'':g.charAt(k), q0=k<1?'':g.charAt(k-1);
    if((q!==''&&'\u201C\u2018\u00AB'.indexOf(q)>=0)||((q==='"'||q==="'")&&(q0===''||/[\s(\[{]/.test(q0))))continue;
    CREDIT_NEXT_RE.lastIndex=m.index+m[0].length;
    if(!CREDIT_NEXT_RE.test(g))continue;
    if(named[m[0]]===undefined)named[m[0]]=codeNamed(f,m[0]);
    if(!named[m[0]])return form;
  }
  return null;
}
// Whether every writing of the label in a folded line (code marks kept) opens a code span: the line named, as prose
// names it ("the `MOVED BY [2A]` line above").
function codeNamed(f,label){
  var at=f.indexOf(label), any=false;
  for(;at>=0;at=f.indexOf(label,at+1)){ if(f.charAt(at-1)!=='`')return false; any=true; }
  return any;
}
// A code fence opens on three or more backticks or tildes, after spaces and list marks (a backtick fence with no
// backtick after its run); it closes on a line holding only a run of the same mark, as long or longer, so a fence
// of four holds one of three and tildes hold backticks. A fence never closed runs to the answer's end.
var FENCE_OPEN=/^\s*(?:(?:[-*+]|\d{1,9}[.)])\s+)*(`{3,}|~{3,})(.*)$/, FENCE_CLOSE=/^\s*(`{3,}|~{3,})\s*$/;
// THE ONE READING of an answer, each line's kind: own, the seat's own line; quote, a line that opens on ">" (a space
// after it or none, never a number or "=" after it: ">5 users" is a comparison), the lines of its paragraph after it up to a list item, a heading or a rule, the lines of a
// <blockquote> element, and a line that starts inside a quotation of the seat's own prose (quotedRanges, read across
// its paragraphs: a curly quotation may cross a blank line, a straight one closes in its paragraph or not at all);
// code, a fence line or a line inside a fence, an HTML comment's lines (a comment that opens after words on a line
// makes the lines after it code to its close; one that closes on its line before words leaves them the seat's), and
// an indented block (four spaces or a tab past the margin, after a blank line; inside a list item the margin is the
// item's text, so code under an item is code); rewrite, a rewrite fence line or a line between a pair of them (a line
// holding only REWRITE_BEGIN, the seat's own and not inside a quotation, opens one when a line holding only
// REWRITE_END outside code follows it, and inside it a code fence is the rewrite's text; `rw` marks the two fence
// lines). The quotations are read before the rewrite's fence lines, so a quoted pair of them is quoted material. Each
// own line carries its credit (creditOf), null when it is none.
var LIST_LEAD=/^\s*(?:[-*+]|\d{1,9}[.)])\s/, LIST_MARK=/^(\s*)([-*+]|\d{1,9}[.)])([ \t]+)/, QUOTE_LEAD=/^\s*(?:(?:[-*+]|\d{1,9}[.)])\s+)*>(?![\d=.,])/, BREAK_LINE=/^\s{0,3}(?:#{1,6}\s|([-*_])(?:\s*\1){2,}\s*$)/;
function leadWidth(l){ var w=0; for(var i=0;i<l.length;i++){ var c=l.charAt(i); if(c===' ')w++; else if(c==='\t')w+=4-(w%4); else break; } return w; }
function readAnswer(text){
  text=String(text||'');
  var lines=text.replace(/^\uFEFF/,'').split(/\r?\n/), n=lines.length, out=new Array(n), base=new Array(n), within=new Array(n), rwEnd=-1, endAfter=new Array(n+1), i, m;
  var fence=null, comment=false, quoted=false, htmlQuote=false, prevBlank=true, list=false, listIndent=0, indent=false;
  for(i=0;i<n;i++){
    var l=lines[i], blank=!l.trim(), k='own';
    if(fence){ k='code'; if((m=FENCE_CLOSE.exec(l))&&m[1].charAt(0)===fence.charAt(0)&&m[1].length>=fence.length)fence=null; }
    else if(comment){ k='code'; if(l.indexOf('-->')>=0)comment=false; }
    else if(htmlQuote){ k='quote'; if(/<\/blockquote\s*>/i.test(l))htmlQuote=false; }
    else if(blank){ quoted=false; if(indent)k='code'; }
    else if((m=FENCE_OPEN.exec(l))&&!(m[1].charAt(0)==='`'&&m[2].indexOf('`')>=0)){ k='code'; fence=m[1]; }
    else if((m=/^\s{0,3}<!--/.exec(l))){ var ce=l.indexOf('-->',m[0].length); if(ce<0){ k='code'; comment=true; } else if(!l.slice(ce+3).trim())k='code'; }
    else if(leadWidth(l)>=(list?listIndent+4:4)&&(indent||prevBlank)){ k='code'; indent=true; }
    else if(/^\s{0,3}<blockquote\b/i.test(l)){ k='quote'; htmlQuote=!/<\/blockquote\s*>/i.test(l); }
    else if(QUOTE_LEAD.test(l)||(quoted&&!LIST_LEAD.test(l)&&!BREAK_LINE.test(l))){ k='quote'; quoted=true; }
    else quoted=false;
    if(k==='own'&&!blank){ var co=l.lastIndexOf('<!--'); if(co>0&&l.indexOf('-->',co+4)<0)comment=true; }
    if(!blank&&k!=='code')indent=false;
    if(!blank&&k!=='code'){
      if((m=LIST_MARK.exec(l))){ list=true; var sp=leadWidth(m[3]); listIndent=leadWidth(m[1])+m[2].length+(sp>4?1:sp); }
      else if(prevBlank&&!/^\s/.test(l))list=false;
    }
    prevBlank=blank; base[i]=k;
  }
  // A quotation across the seat's own prose: a line that starts inside one is quoted. One sweep: the ranges by their
  // start, the furthest end of those opened before each line's start.
  for(i=0;i<n;){
    if(base[i]!=='own'||!lines[i].trim()){ i++; continue; }
    var j=i, starts=[], at=0;
    while(j<n&&base[j]==='own'){ starts.push(at); at+=lines[j].length+1; j++; }
    if(j-i>1){
      var r=quotedRanges(lines.slice(i,j).join('\n')).ranges.sort(function(x,y){ return x[0]-y[0]; }), p=0, far=-1;
      for(var q=1;q<starts.length;q++){
        while(p<r.length&&r[p][0]<starts[q]){ if(r[p][1]>far)far=r[p][1]; p++; }
        if(far>=starts[q]&&lines[i+q].trim()){ base[i+q]='quote'; within[i+q]=true; }
      }
    }
    i=j;
  }
  endAfter[n]=-1;
  for(i=n-1;i>=0;i--)endAfter[i]=base[i]!=='code'&&bareLine(lines[i])===REWRITE_END?i:endAfter[i+1];
  for(i=0;i<n;i++){
    var kind=base[i], rw=null;
    if(rwEnd>=0){ kind='rewrite'; if(i===rwEnd){ rwEnd=-1; rw='end'; } }
    else if(kind==='own'&&bareLine(lines[i])===REWRITE_BEGIN&&endAfter[i+1]>=0){ kind='rewrite'; rwEnd=endAfter[i+1]; rw='begin'; }
    out[i]={text:lines[i],kind:kind,credit:null,rw:rw};
    if(kind==='quote'&&within[i])out[i].within=true;
  }
  // A line judged the seat's own is read without its indent: four spaces under a list item or a paragraph are no code.
  for(i=0;i<n;i++)if(out[i].kind==='own')out[i].credit=creditOf(lines[i].replace(/^[ \t]+/,''));
  return out;
}
// The seat's own lines, as the rating line's checks read them: a quoted line, code and a rewrite are not (a rating
// quoted from another review is that review's).
function ownLines(lines){ return readAnswer(lines.join('\n')).map(function(r){ return r.kind==='own'; }); }
// One line as a credit: null when it is none, {ok:true, ref, words} when it is one in the form, {ok:false, form:true,
// why} when it fails. The line is read with every blank as a plain space; a character of no width before the label
// is dropped, and one among the words is a character of them.
function creditOf(raw){
  var t=String(raw);
  if(/^(?: {0,3}\t| {4})/.test(t))return null;
  // The line is read with every blank as a space; the words are taken from the line as written, place for place, a
  // character of no width among them (a joiner makes two pictographs one).
  var s=t.replace(/[^\S\n ]/g,' ').replace(/^[\u200B-\u200D\u2060\uFEFF]+/,'');
  var lead=/^ {0,3}(?:(?:[-*+]|\d{1,3}[.)]) +)?(\*\*|__)?/.exec(s), i=lead[0].length, wrap=lead[1]||'';
  var lb=/^moved {1,8}by(?![\p{L}\p{N}_])/iu.exec(s.slice(i,i+24));
  if(!lb)return creditInForm(s);
  var fail={ok:false,form:true,why:CREDIT_FORM}, rest=s.slice(i+lb[0].length);
  // "Moved by" in other capitals is prose, unless a reference follows it in brackets of any kind (square, round, curly), then the
  // line's end, a colon, a dash or a quote mark ("Moved by [2A]'s point" and "Moved by [2A] x" are prose).
  if(lb[0]!==MOVED_BY_LABEL)return /^ *[\[({] *\d{1,4} ?[A-Za-z](?!\p{L}) *[\])}] *(?:$|[:\-\u2010-\u2015"\u201C])/u.test(rest)?fail:null;
  var f=/^ \[(\d{1,4})([A-Za-z])\]: +(["\u201C])/.exec(rest);
  if(!f)return fail;
  var body=rest.slice(f[0].length), close=f[3]==='"'?'"':'\u201D', e=body.length, k;
  while(e>0&&body.charAt(e-1)===' ')e--;
  for(k=e;k>0&&'.*_ '.indexOf(body.charAt(k-1))>=0;)k--;
  var after=body.slice(k,e).replace(/ /g,'');
  if(k<1||body.charAt(k-1)!==close||(wrap?[wrap,wrap+'.','.'+wrap]:['','.']).indexOf(after)<0)return fail;
  var w0=i+lb[0].length+f[0].length;
  return {ok:true,ref:String(parseInt(f[1],10))+f[2].toUpperCase(),words:t.slice(w0,w0+k-1)};
}
// Every credit of an answer, in order, each with its line number: the own lines' credits, as readAnswer reads them.
function movedByLines(text){
  var out=[];
  readAnswer(text).forEach(function(r,i){ if(r.credit){ var c=Object.assign({},r.credit); c.line=i+1; out.push(c); } });
  return out;
}
// The line a credit outside the one form should have been, for the seat's send-back (creditParts): the reference,
// read from the line when one reference stands in it (the label in any dress, the reference in any brackets or
// none), and the words as the seat copied them, character for character, when they can be taken whole: between one
// pair of quote marks of any kind that closes the line (a full stop, emphasis, code marks or a closing bracket after
// it), or the whole rest of the line when it holds no quote mark, or the rest after one opening mark that never closes
// when no other mark of its kind follows (the seat left the closing mark out); a code span inside the quote marks stays
// code, and one that stands in their place is the words. A placeholder stands for what cannot be read, and for the
// words when the line holds other words before the label, between it and the reference, or after the closing mark (a
// denial is never made a credit). Never a verdict on the credit.
var SUGGEST_REF_HOLDER='<the reference printed over that passage, such as 2A>', SUGGEST_WORDS_HOLDER='the words, copied from that passage';
var SUGGEST_PAIRS={'"':'"\u201d','\u201c':'\u201d"','\u201e':'\u201c\u201d"',"'":"'\u2019",'\u2018':'\u2019\'','\u00AB':'\u00BB','\u2039':'\u203A','\u00BB':'\u00AB','\u300C':'\u300D','\u300E':'\u300F','\u201A':'\u2018\u2019'};
var SUGGEST_OPEN=/["'\u201C\u201E\u2018\u201A\u00AB\u2039\u00BB\u300C\u300E]/, SUGGEST_TAIL_CHAR=/[\s.*_~`)\]}>\u3011\uFF3D\uFF09]/;
// The marks after a closing quote mark, walked back from the end (one pass, never a pattern rescanning a long run).
function dropSuggestTail(x){ var e=x.length; while(e>0&&SUGGEST_TAIL_CHAR.test(x.charAt(e-1)))e--; return x.slice(0,e); }
function creditParts(raw){
  var t=String(raw||''), s=t.replace(/[^\S\n ]/g,' ');
  var lb=/moved[ *_~`\-\u2010-\u2015]{0,12}by(?![\p{L}\p{N}_])/iu.exec(s), ref=null, words=null, pos=lb?lb.index+lb[0].length:0, m;
  var refs={}, RR=/[\[\u3010\uFF3B] *0*(\d{1,4}) ?([A-Za-z]) *[\]\u3011\uFF3D]/g;
  while((m=RR.exec(s)))refs[String(parseInt(m[1],10))+m[2].toUpperCase()]=1;
  var denied=lb&&/[\p{L}\p{N}]/u.test(s.slice(0,lb.index).replace(/^\s*(?:(?:[-*+]|\d{1,3}[.)])\s+)?/,''));
  while(pos<s.length&&' *_~`'.indexOf(s.charAt(pos))>=0)pos++;
  var rm=/^(?:passages? *)?\\?[\[(<{\u3010\uFF3B\uFF08]? *(?:passages? *)?0*(\d{1,4}) ?([A-Za-z])(?![\p{L}\p{N}]) *\\?[\])>}\u3011\uFF3D\uFF09]?/iu.exec(s.slice(pos));
  if(rm)pos+=rm[0].length;
  else if(lb&&(m=/[\[\u3010\uFF3B] *0*(\d{1,4}) ?([A-Za-z]) *[\]\u3011\uFF3D]/.exec(s.slice(pos)))){ if(/[\p{L}\p{N}]/u.test(s.slice(pos,pos+m.index).replace(/passages?/ig,'')))denied=true; rm=m; pos+=m.index+m[0].length; }
  if(rm&&Object.keys(refs).length<=1)ref=String(parseInt(rm[1],10))+rm[2].toUpperCase();
  var sep=/^[ *_~`]*:?(?:[*_~]+(?=[\s"'\u201C\u2018\u00AB]))? *(?:[-\u2010-\u2015\u2212]+(?=[ "'`*_\u201C\u2018\u00AB]|$) *)?/.exec(s.slice(pos));
  var w=t.slice(pos+sep[0].length).trim(), q=w.search(SUGGEST_OPEN), wrap=lb&&/^\s*(?:(?:[-*+]|\d{1,3}[.)])\s+)?(\*\*|__|\*|_)/.exec(s.slice(0,lb.index));
  if(wrap&&q<0&&w.slice(-wrap[1].length)===wrap[1])w=w.slice(0,-wrap[1].length).trim();
  // Marks alone before the first quote mark (a bracket, an arrow), or words a reference never followed (a seat's id),
  // are no part of the words.
  if(q>0&&(!rm||!/[\p{L}\p{N}]/u.test(w.slice(0,q))))w=w.slice(q);
  w=w.replace(/^<q>([\s\S]*)<\/q>$/i,'$1');
  // A line that names two references names no words for sure either.
  var sure=!denied&&Object.keys(refs).length<=1, layers=0;
  for(var layer=0;layer<2&&sure;layer++){
    w=w.replace(/^\\(?=["'])/,'');
    var closes=SUGGEST_PAIRS[w.charAt(0)];
    if(!closes)break;
    var body=dropSuggestTail(w).replace(/\\(?=.$)/,''), end=body.length-1;
    if(end<1||closes.indexOf(body.charAt(end))<0){
      // One opening mark and no mark of its kind after it: the rest of the line is the words, as the seat wrote them.
      var rest=w.slice(1).replace(/[\s*_~]+$/,'');
      if(!layer&&rest&&rest.indexOf(w.charAt(0))<0&&!closes.split('').some(function(x){ return rest.indexOf(x)>=0; })){ w=rest; layers++; }
      else sure=false;
      break;
    }
    w=body.slice(1,end); layers++;
  }
  if(sure&&!layers&&/^`[^`]+`$/.test(w))w=w.slice(1,-1);
  if(sure&&w.trim())words=w;
  return {ref:ref,words:words};
}
function creditSuggestion(raw){ var c=creditParts(raw); return MOVED_BY_LABEL+' ['+(c.ref||SUGGEST_REF_HOLDER)+']: "'+(c.words||SUGGEST_WORDS_HOLDER)+'"'; }
// The seat's own words in a stretch of its prose, every quoted stretch blank, place for place (a line's end kept): a
// code span; a curly double quotation or a guillemet or corner one, nested by its own marks, one never closed left as
// written; a low one, closed by the next high mark; a curly single one, a closing mark between two letters an
// apostrophe; a straight double one, each mark read by the side that touches a word, the emphasis beside it passed
// over: a mark with a word after it and a space or nothing before it (or an opening bracket, a quote mark or a
// backslash) opens one, a mark with a word before it closes the open one, and a mark that closes nothing ("5" wide")
// is no quote mark. A quotation never closed is left as written. quotedRanges gives the stretches, dropQuoted the text.
function quotedRanges(s){
  s=String(s);
  var c=s.split(''), n=c.length, t, k, st, ranges=[], filled=new Array(n), cut=new Array(n), bl=/\n[^\S\n]*\n/g, bm;
  while((bm=bl.exec(s))){ cut[bm.index+1]=true; bl.lastIndex=bm.index+1; }
  function blank(a,b){ ranges.push([a,b]); for(var j=a;j<=b&&j<n;j++){ filled[j]=true; if(c[j]!=='\n')c[j]=' '; } }
  // What touches a mark: a stretch already blank (code, a quotation) is a word beside it, never a space.
  function side(p,d){ var j=p+d; while(j>=0&&j<n&&!filled[j]&&'*_~'.indexOf(t.charAt(j))>=0)j+=d; return j>=0&&j<n?(filled[j]?'x':t.charAt(j)):''; }
  codeSpans(s).forEach(function(r){ blank(r[0],r[1]-1); });
  // A low opening mark closes on the next high one, either way round.
  t=c.join(''); st=-1;
  for(k=0;k<n;k++){ var lo=t.charAt(k); if(lo==='\u201E'&&st<0)st=k; else if((lo==='\u201C'||lo==='\u201D')&&st>=0){ blank(st,k); st=-1; } }
  t=c.join(''); st=-1;
  for(k=0;k<n;k++){ var sl=t.charAt(k); if(sl==='\u201A'&&st<0)st=k; else if((sl==='\u2018'||sl==='\u2019')&&st>=0&&!(LETTER_DIGIT.test(t.charAt(k-1))&&LETTER_DIGIT.test(t.charAt(k+1)))){ blank(st,k); st=-1; } }
  [['\u201C','\u201D'],['\u00AB','\u00BB'],['\u2039','\u203A'],['\u300C','\u300D'],['\u300E','\u300F'],['\u00BB','\u00AB']].forEach(function(pair){
    t=c.join(''); var depth=0;
    for(var j=0;j<n;j++){ var x=t.charAt(j); if(x===pair[0]){ if(!depth)st=j; depth++; } else if(x===pair[1]&&depth&&--depth===0)blank(st,j); }
  });
  t=c.join(''); st=-1;
  for(k=0;k<n;k++){
    var y=t.charAt(k);
    if(y==='\u2018'&&st<0)st=k;
    else if(y==='\u2019'&&st>=0&&!(LETTER_DIGIT.test(t.charAt(k-1))&&LETTER_DIGIT.test(t.charAt(k+1)))){ blank(st,k); st=-1; }
  }
  t=c.join('');
  // A straight double mark: one with a word after it and a space, nothing, an opening bracket, a quote mark or a
  // backslash before it opens; one with a word before it closes the open one; one with a mark of punctuation before it
  // and a word after it (wrote:"It) closes the open one or opens. No pair crosses a blank line.
  function pairs(skipInch){
    var depth=0, start=-1, got=[], stray=false;
    for(var j=0;j<n;j++){
      if(cut[j]){ if(depth)stray=true; depth=0; }
      if(t.charAt(j)!=='"')continue;
      var b=side(j,-1), a=side(j,1), opens=a!==''&&!/\s/.test(a), closes=b!==''&&!/\s/.test(b);
      if(skipInch&&DIGIT_CHAR.test(b))continue;
      if(opens&&(!closes||/[(\[{"'\u201C\u2018\\]/.test(b)||(!depth&&!LETTER_DIGIT.test(b)))){ if(!depth)start=j; depth++; }
      else if(closes&&depth){ if(--depth===0)got.push([start,j]); }
      else stray=true;
    }
    return {got:got,even:!depth&&!stray};
  }
  // A mark after a digit is an inch mark when the other marks pair without it ("5" wide" inside a quotation).
  var p1=pairs(true);
  (p1.even?p1:pairs(false)).got.forEach(function(x){ blank(x[0],x[1]); });
  // A straight single quotation: a mark between two letters or digits is an apostrophe; one after a space, nothing, an
  // opening bracket, a double mark or a colon, with no space after it, opens; one with no space before it and no letter
  // or digit after it closes the open one. It closes in its paragraph or not at all.
  t=c.join(''); st=-1;
  for(k=0;k<n;k++){
    if(cut[k])st=-1;
    if(t.charAt(k)!=="'")continue;
    var pb=k?t.charAt(k-1):'', nx=k+1<n?t.charAt(k+1):'';
    if(LETTER_DIGIT.test(pb)&&LETTER_DIGIT.test(nx))continue;
    if(st<0){ if((pb===''||/[\s(\[{"\u201C:]/.test(pb))&&nx!==''&&!/\s/.test(nx))st=k; }
    else if(pb!==''&&!/\s/.test(pb)&&!LETTER_DIGIT.test(nx)){ blank(st,k); st=-1; }
  }
  return {text:c.join(''),ranges:ranges};
}
function dropQuoted(s){ return quotedRanges(s).text; }
var LETTER_DIGIT=/[\p{L}\p{N}]/u;
// Word for word, whole words: needle is in hay only where the match starts and ends on a word
// edge, so a quote found inside longer words ("safe to publish" in "unsafe to publish") is not
// there. A word character is a letter, a mark, a digit or an underscore, in any script, so an
// underscore joins what stands beside it ("seat_total", "_total"). Some marks join what stands on
// both sides of them, so the edge is not there either: an apostrophe between two word characters
// ("don't"), an asterisk between two word characters ("2*3"; a run of asterisks counts as one mark),
// any mark that is no space between two digits ("1.25", "1,250", "1/2", "3:30", "80-100", a range written
// with any dash, a product, a ratio): a number is never cut at a mark inside it.
// A number keeps what is attached to it: a sign before it ("-100", "-.25", "-$100"), a point or a
// comma just before its digits (".25"), a currency sign before or after it ("$100", "100\u20AC"), a
// percent sign after it ("10%"). A hyphen between letters is an edge ("well-known"), and so is a
// double hyphen ("weak--the"), but a single sign after a word that ends the word is part of it (the
// grade "A-"). Both sides are normalized by the
// caller (normalizeQuote), which drops emphasis marks.
// A sign is a hyphen of any width, a plus, a minus, a plus-or-minus, raised or lowered; a dash that is wider than a
// hyphen (en, em) is a separator and no sign. A point or a comma of any width opens a decimal. A unit mark closes a
// number: percent and per mille, a degree, a prime, a degree of heat, a squared or cubed unit in one character.
var WORD_CHAR=/[\p{L}\p{M}\p{N}_]/u, DIGIT_CHAR=/\p{N}/u, SIGN_CHAR=/[-+\u2212\u2010\u2011\uFE63\uFF0D\u00B1\u2213\u207A\u207B\u208A\u208B]/, CURRENCY_CHAR=/\p{Sc}/u;
var DECIMAL_MARK=/[.,\uFF0E\uFF0C\u066B\u066C\u2024\u2027]/, UNIT_MARK=/[%\u2030\u2031\u00B0\u2032-\u2034\u2103\u2109\u3371-\u33DF]/, DASH_CHAR=/[\p{Pd}\u2212]/u;
// A narrow no-break space between two digits is a thousands mark (normalizeTracked keeps it), so it joins them.
function joinedBy(prev,mark,next){
  if(!prev||!next)return false;
  if(mark==='*'||mark==="'"||mark==='\u2019')return WORD_CHAR.test(prev)&&WORD_CHAR.test(next);
  return (mark==='\u202F'||!/\s/.test(mark))&&DIGIT_CHAR.test(prev)&&DIGIT_CHAR.test(next);
}
// A range or a ratio between two quantities ("$10-$20", "10%/20%", "5'-10'", "10kg-20kg", "-10--5") is one number,
// as "10-20" is: a dash or a slash after a quantity's end and before a number's start, a sign before it or not, is no
// edge. A quantity ends on a digit, or on up to four unit marks, currency signs, foot or inch marks or letters glued
// to one ("5\u00B0C", "10kg").
var RANGE_MARK=/[\p{Pd}\u2212\/]/u, UNIT_AFTER=/[%\u2030\u2031\u00B0\u2032-\u2034\u2103\u2109\u3371-\u33DF'"\p{Sc}\p{L}]/u;
function numberEnds(s,p){ var c=charBefore(s,p); for(var k=0;k<4&&c&&!DIGIT_CHAR.test(c)&&UNIT_AFTER.test(c);k++){ p-=c.length; c=charBefore(s,p); } return DIGIT_CHAR.test(c); }
// A number starts at cps[i]: a digit, a point or a comma just before a digit, or a currency sign before either.
function numberAt(cps,i){
  var c=cps[i]||'';
  if(DIGIT_CHAR.test(c))return true;
  if((c==='.'||c===',')&&DIGIT_CHAR.test(cps[i+1]||''))return true;
  return CURRENCY_CHAR.test(c)&&!CURRENCY_CHAR.test(cps[i+1]||'')&&numberAt(cps,i+1);
}
function signedAt(cps,i){ return numberAt(cps,i)||(SIGN_CHAR.test(cps[i]||'')&&numberAt(cps,i+1)); }
// The token that ends at p is a number ("3", "-5", "$7", "20kg"), never an identifier that ends in digits ("word79").
function numberTokenEnds(s,p){
  if(!numberEnds(s,p))return false;
  var k=p; while(k>0&&!/\s/.test(s.charAt(k-1)))k--;
  return signedAt(Array.from(s.slice(k,p).replace(/^[(\[{"'\u201C\u2018\u00AB]+/,'')),0);
}
// A cut beside a number is refused when it can take part of a quantity (exact or refuse): a credit that opens on a
// digit, a sign, a currency sign, a unit mark, a range mark or a power after one of them, a point or a comma after a digit, a mark after the same mark or a
// character after a backslash (the second of "<<" or "\\\\", the one an escape protects), or after a number, across
// one space at most; a word straight after a number (no identifier) and a space, or after a unit mark (it may be the unit), or inside a pair joined by a slash ("km/h", "and/or"); a
// credit that ends on a quantity before anything but a clause's closing mark ("The limit is 5" of "5 kg"), a quote
// mark after a number closing only words quoted whole; a cut inside a hyphenated word ("refundable" of
// "non-refundable").
// A range in words ("5 to 10", "9 through 12"): neither end is cut from it.
var RANGE_WORD_END=/\p{N}[%\u2030\u00B0'"\p{Sc}\p{L}]{0,4} (?:to|through|thru)$/u, RANGE_WORD_BEFORE=/\p{N}[%\u2030\u00B0'"\p{Sc}\p{L}]{0,4} (?:to|through|thru) $/u;
var QTY_CHAR=/[\p{N}\p{Sc}%\u2030\u2031\u00B0\u2032-\u2034\u2103\u2109\u3371-\u33DF\-\u2010-\u2013\u2212+\u00B1\u2213\/^\u00D7]/u, CLAUSE_END=/[.,;:!?\u2026)\]}\u2014]/, HYPHEN_CHAR=/[-\u2010\u2011]/;
// THE TOKEN EDGE (one rule for credit and canon, at both ends): a match stands only where it cuts no expression. Before
// it: nothing, a space, or an opening mark after a space, a line's start, another opening mark or a clause mark ("(",
// a quote mark); an em dash or a double hyphen between two words; a mark that ends a sentence in a script written with
// no spaces. After it: nothing, a space, or a run of closing marks (a point, a comma, a bracket, a quote mark) before
// a space or the end; the same dashes between two words; such a sentence mark. Anything else touching it is part of
// the same expression, and a cut there is refused: "C" of "C++", "km" of "km/h", "<" of "<=", "12" of "K-12", "id"
// of "_id", "dry-run" of "--dry-run".
var OPEN_PUNCT='([{"\'\u201C\u2018\u00AB\u2039\u300C\u300E\u201E\u201A', CLOSE_PUNCT='.,;:!?\u2026)]}"\'\u201D\u2019\u00BB\u203A\u300D\u300F', CJK_STOP='\u3002\uFF01\uFF1F\u3001\uFF0C\uFF1B\uFF1A\u300D\u300F\uFF09';
function tokenOpen(hay,i,first){
  var b1=charBefore(hay,i);
  if(!b1||/\s/.test(b1)||CJK_STOP.indexOf(b1)>=0)return true;
  var b2=charBefore(hay,i-b1.length);
  // An em dash or a horizontal bar is a separator, never a sign, unless a digit stands on its other side (a range).
  if(b1==='\u2014'||b1==='\u2015')return !/\p{N}/u.test(b2||'');
  if(OPEN_PUNCT.indexOf(b1)>=0)return !b2||/\s/.test(b2)||OPEN_PUNCT.indexOf(b2)>=0||/[:;,\u2014]/.test(b2);
  if(!/\p{L}/u.test(first))return false;
  return b1==='-'&&b2==='-'&&/\p{L}/u.test(charBefore(hay,i-2));
}
function tokenClose(hay,j,last){
  var a1=charAt(hay,j);
  if(!a1||/\s/.test(a1)||CJK_STOP.indexOf(a1)>=0)return true;
  if(a1==='\u2014'||a1==='\u2015')return !/\p{N}/u.test(charAt(hay,j+1)||'');
  if(/\p{L}/u.test(last)){
    if(a1==='-'&&hay.charAt(j+1)==='-'&&/\p{L}/u.test(charAt(hay,j+2)))return true;
  }
  var k=j; while(k<hay.length&&CLOSE_PUNCT.indexOf(hay.charAt(k))>=0)k++;
  if(k===j)return false;
  var after=charAt(hay,k); return !after||/\s/.test(after)||CJK_STOP.indexOf(after)>=0;
}
// A range or a ratio across spaces ("5 kg to 10 kg", "10 TO 20", "5% \u2014 10%", "5 : 10", "3 of 10"): a quote that opens on
// the second quantity or ends on the first is refused. The joining word or mark stands between the two (any case), and
// a digit stands in one of the two words on its far side.
var CONNECTOR=/^(?:to|through|thru|till|until|and|or|x|by|of|in|per|vs\.?|versus|[\p{Pd}\u2212:\/~\u00D7]+)$/iu;
function tokensBefore(hay,i,n){ var out=[], k=i; while(out.length<n){ while(k>0&&/\s/.test(hay.charAt(k-1)))k--; if(k<=0)break; var e=k; while(k>0&&!/\s/.test(hay.charAt(k-1)))k--; out.push(hay.slice(k,e)); } return out; }
function tokensAfter(hay,j,n){ var out=[], k=j; while(out.length<n){ while(k<hay.length&&/\s/.test(hay.charAt(k)))k++; if(k>=hay.length)break; var b=k; while(k<hay.length&&!/\s/.test(hay.charAt(k)))k++; out.push(hay.slice(b,k)); } return out; }
function rangeSide(t){ return t.length>=2&&CONNECTOR.test(t[0])&&(/\p{N}/u.test(t[1])||/\p{N}/u.test(t[2]||'')); }
function asciiWord(c){ return (c>=48&&c<=57)||(c>=65&&c<=90)||(c>=97&&c<=122)||c===95; }
// Where needle stands in hay on word edges, or -1 (holdsWords is the yes or no of it).
function whereWords(hay,needle){
  hay=String(hay||''); needle=String(needle||'');
  if(!needle||needle.length>hay.length)return -1;
  var cps=Array.from(needle.slice(0,8)), first=cps[0], last=charBefore(needle,needle.length);
  var startsNumber=signedAt(cps,0), firstWord=WORD_CHAR.test(first), lastUnit=UNIT_MARK.test(last)&&DIGIT_CHAR.test(charBefore(needle,needle.length-last.length));
  var endsQty=QTY_CHAR.test(last)||numberEnds(needle,needle.length);
  // A needle that opens on a letter, a mark, a digit or an underscore, in any script, cannot stand right after
  // one: the places after a match that follow such a character are passed in one walk, never matched and judged
  // one by one (a short needle inside a long run of its own letters was judged at every letter of the run, and an
  // accented letter was no letter to the walk). The walk starts on the needle's own first character, so it moves
  // for no other needle. The characters beside a match are read where they stand, two on each side.
  for(var i=hay.indexOf(needle), next;i>=0;i=hay.indexOf(needle,next)){
    next=i+first.length;
    if(firstWord)while(next<hay.length){ var c=hay.charCodeAt(next-1); if(c<128?!asciiWord(c):!WORD_CHAR.test(charBefore(hay,next)))break; next+=charAt(hay,next).length; }
    var j=i+needle.length, b1=charBefore(hay,i), a1=charAt(hay,j), b2, a2;
    // An asterisk run joins as one mark ("2**3"): the character past the run is the other side, the run read 64
    // characters at most.
    if(b1==='*'){ var p=i-1, lb=Math.max(0,i-64); while(p>lb&&hay.charCodeAt(p-1)===42)p--; b2=p>lb?charBefore(hay,p):''; }
    else b2=charBefore(hay,i-b1.length);
    if(a1==='*'){ var r=j+1, ub=Math.min(hay.length,j+64); while(r<ub&&hay.charCodeAt(r)===42)r++; a2=r<ub?charAt(hay,r):''; }
    else a2=charAt(hay,j+a1.length);
    // A needle that opens on a sign or a dash before a number, after a quantity's end, opens on a range's mark
    // ("-10%" in "5%-10%"): no edge.
    var bx=b1===' '?b2:b1, ax=a1===' '?a2:a1;
    var openEdge=!b1?true
      :b1==='\\'||(!firstWord&&!/\s/.test(first)&&b1===first)?false
      :(first==='.'||first===',')&&DIGIT_CHAR.test(b1)?false
      :startsNumber&&RANGE_WORD_BEFORE.test(hay.slice(Math.max(0,i-16),i))?false
      :(startsNumber||QTY_CHAR.test(first))&&bx&&(QTY_CHAR.test(bx)||numberEnds(hay,b1===' '?i-1:i))&&!(b1===bx&&RANGE_MARK.test(b1)&&/\p{L}$/u.test(b2)&&!/\p{N} ?\p{L}{1,4}$/u.test(hay.slice(Math.max(0,i-12),i-1)))?false
      :firstWord&&!startsNumber&&(UNIT_MARK.test(b1)||(b1===' '&&numberTokenEnds(hay,i-1))||((HYPHEN_CHAR.test(b1)||b1==='/')&&WORD_CHAR.test(b2)))?false
      :(SIGN_CHAR.test(first)||RANGE_MARK.test(first))&&numberAt(cps,1)&&numberEnds(hay,i)?false
      :(RANGE_MARK.test(first)||UNIT_MARK.test(first)||first==="'"||first==='"')&&(DIGIT_CHAR.test(b1)||numberEnds(hay,i)||(b1===' '&&DIGIT_CHAR.test(b2)&&(!RANGE_MARK.test(first)||(/[-\u2013\u2212]/.test(first)&&cps[1]===' '))))?false
      :firstWord&&(UNIT_MARK.test(b1)||(b1==='/'&&numberEnds(hay,i-1)))?false
      :startsNumber&&/\p{N}[%\u2030\u00B0'"\p{Sc}\p{L}]{0,4} [-\u2013\u2212] $/u.test(hay.slice(Math.max(0,i-10),i))?false
      :WORD_CHAR.test(b1)?!firstWord&&!startsNumber
      :joinedBy(b2,b1,first)?false
      :DECIMAL_MARK.test(b1)&&DIGIT_CHAR.test(first)?false
      :(CURRENCY_CHAR.test(b1)||SIGN_CHAR.test(b1))&&startsNumber?false
      :RANGE_MARK.test(b1)&&startsNumber&&numberEnds(hay,i-b1.length)?false
      :true;
    // A letter after a unit mark that ends a number is the unit's ("30\u00B0" in "30\u00B0C"); a foot or an inch mark
    // after a number is the number's unless it closes a quotation.
    var closeEdge=!a1?true
      :RANGE_WORD_END.test(needle)&&/^ [-+\u2212]?\p{Sc}?\p{N}/u.test(hay.slice(j,j+4))?false
      :endsQty&&ax&&!CLAUSE_END.test(ax)&&!(ax===b1&&(ax==='"'||ax==="'"))?false
      :WORD_CHAR.test(last)&&HYPHEN_CHAR.test(a1)&&WORD_CHAR.test(a2)?false
      :(RANGE_MARK.test(last)||UNIT_MARK.test(last)||last==="'"||last==='"'||CURRENCY_CHAR.test(last)||SIGN_CHAR.test(last)||last==='^')&&signedAt(Array.from(hay.slice(j,j+6)),0)?false
      :UNIT_MARK.test(last)&&WORD_CHAR.test(a1)?false
      :a1==='/'&&numberEnds(needle,needle.length)&&/\p{L}/u.test(a2)?false
      :DIGIT_CHAR.test(last)&&a1===' '&&UNIT_MARK.test(a2)?false
      :numberEnds(needle,needle.length)&&/^ [-\u2013\u2212] [-+\u2212]?\p{Sc}?\p{N}/u.test(hay.slice(j,j+8))?false
      :last==='/'&&WORD_CHAR.test(a1)&&numberEnds(needle,needle.length-1)?false
      :WORD_CHAR.test(a1)?!WORD_CHAR.test(last)&&!lastUnit
      :joinedBy(last,a1,a2)?false
      :(UNIT_MARK.test(a1)||CURRENCY_CHAR.test(a1))&&DIGIT_CHAR.test(last)?false
      :RANGE_MARK.test(a1)&&numberEnds(needle,needle.length)&&signedAt(Array.from(hay.slice(j+a1.length,j+a1.length+6)),0)?false
      :SIGN_CHAR.test(a1)&&WORD_CHAR.test(last)&&!WORD_CHAR.test(a2)&&!SIGN_CHAR.test(a2)?false
      :true;
    if(openEdge)openEdge=tokenOpen(hay,i,first)&&!(startsNumber&&/\s/.test(b1)&&rangeSide(tokensBefore(hay,i,3)));
    if(closeEdge)closeEdge=tokenClose(hay,j,last)&&!(/\s/.test(a1)&&/\p{N}/u.test(tokensBefore(needle,needle.length,2).join(' '))&&rangeSide(tokensAfter(hay,j,3)));
    if(openEdge&&closeEdge)return i;
  }
  return -1;
}
function holdsWords(hay,needle){ return whereWords(hay,needle)>=0; }
// A quote in a passage, word for word and letter for letter: a letter in the other case is another word, at a
// sentence's opening too ("Mg" is not "mg", "MW" is not "mW").
function whereQuote(hay,quote){ return whereWords(hay,quote); }
function holdsQuote(hay,quote){ return whereQuote(hay,quote)>=0; }
// The cited passage's sentences that hold a quote (the record-integrity plan, item 7), one line, so a reader sees
// what the quote was cut from ("safe to publish" from "It is not safe to publish."): the whole sentences around the
// place the words were found. The place is the match's own, carried back to the raw block through the normalizer's
// map (normalizeTracked), never looked for again. A window past SOURCE_CAP characters is cut around that place,
// as much as fits of the words with up to 80 characters before them, with an ellipsis on each cut side. `tr` is
// the block as normalizeTracked left it, when the caller holds it. quotePlace gives the place too: {source, start,
// end}, the words' raw start and end in the block.
var SOURCE_CAP=280;
function quotePlace(passage,quote,tr,at){
  var raw=String(passage||''), n=raw.length, m;
  if(!tr)tr=normalizeTracked(raw,true);
  if(at===undefined||at===null)at=whereQuote(tr.text,quote);
  if(at<0||!quote)return null;
  var qs=tr.at[at], qe=tr.end[at+quote.length-1];
  // The sentences: a run of whitespace ends one where it follows a closing mark, holds a blank line, or holds a line's
  // end before a list mark, a quote mark or a heading; a single line end inside a sentence is a soft break.
  var ws=0, we=n, gap=/\s+/g;
  while((m=gap.exec(raw))){
    var g=m[0], nx=raw.slice(m.index+g.length,m.index+g.length+12);
    if(m.index===0||!('.!?\u2026'.indexOf(raw.charAt(m.index-1))>=0||/\n[^\S\n]*\n/.test(g)||(g.indexOf('\n')>=0&&/^(?:[-*+>]|\d{1,9}[.)]|#{1,6})\s/.test(nx))))continue;
    if(m.index+m[0].length<=qs)ws=m.index+m[0].length;
    else if(m.index>=qe){ we=m.index; break; }
  }
  var w=flatSpaces(raw.slice(ws,we)).trim();
  if(w.length<=SOURCE_CAP)return {source:w,start:qs,end:qe};
  // The quote's own closing marks, which the normal form trims (a full stop, a quote mark, emphasis), ride with it.
  var e=qe;
  while(e<we&&e-qe<4&&/[.!?\u2026"'\u201D\u2019)\]*_`]/.test(raw.charAt(e)))e++;
  var a=qs-80;
  if(a+SOURCE_CAP<e)a=e-SOURCE_CAP;
  if(a>qs)a=qs;
  a=Math.max(ws,Math.min(a,we-SOURCE_CAP));
  var b=Math.min(we,a+SOURCE_CAP);
  if(a>ws&&raw.charCodeAt(a)>=0xDC00&&raw.charCodeAt(a)<=0xDFFF)a++;
  if(b<we&&raw.charCodeAt(b-1)>=0xD800&&raw.charCodeAt(b-1)<=0xDBFF)b--;
  return {source:(a>ws?'\u2026':'')+flatSpaces(raw.slice(a,b)).trim()+(b<we?'\u2026':''),start:qs,end:qe};
}
// Each run of whitespace as one space, outside code spans: code's own spaces are its characters.
function flatSpaces(s){ var out='', pos=0; codeSpans(s).forEach(function(r){ out+=s.slice(pos,r[0]).replace(/\s+/g,' ')+s.slice(r[0],r[1]); pos=r[1]; }); return out+s.slice(pos).replace(/\s+/g,' '); }
function quoteSource(passage,quote,tr){ var p=quotePlace(passage,quote,tr); return p?p.source:null; }
// Emphasis marks are no part of the words ("__missing price information__" holds the quote
// "missing price information"): a run of one to three asterisks or underscores goes only as a
// balanced pair in a formatting place, the opening run after no word character and before no space,
// the closing run the same run, after no space and before no word character. Anything else is
// literal and stays: a name such as seat_total or _total, a product such as 2*3 or 2 * 3, seat_*total.
// A run after a closing bracket or before an opening one belongs to an expression ("(2)*3*(4)"), and
// nothing inside a code span (backticks) is emphasis ("`__init__`"): the spans stand aside, whole, while
// the pairs outside them go, so a pair around a code span still goes.
var CODE_HOLD='\uE000';
// The emphasis rule in one walk (the sweep after the cross-read of 00faca3: the pattern it replaces followed each
// run that opened and never closed to the end of the text, so a text of such runs was read once per run). A run
// is a maximal run of one to three stars or underscores (of the lengths asked). It opens a pair when the character
// before it is no letter, mark, digit, underscore, star or closing bracket (or it starts the text) and the one
// after it is no space, star or underscore; it closes one when the character before it is no space, star,
// underscore or backslash and the one after it is no letter, mark, digit, underscore, star or opening bracket.
// Leftmost first, an opener takes the nearest closer of the same run after it, no pair begins inside the last
// pair, and an opener needs its character before it outside the last pair too: the pairs the pattern took.
// wrap(text) puts the pair's inside in place of the pair; null drops the marks. A pass is one walk; nested pairs
// take a pass each, EM_PASSES at most.
var EM_PASSES=16;
var EM_BEFORE=/[\p{L}\p{M}\p{N}_*)\]}]/u, EM_OPEN_NEXT=/[\s*_]/u, EM_CLOSE_PREV=/[\s*_\\]/u, EM_AFTER=/[\p{L}\p{M}\p{N}_*(\[{]/u;
function charBefore(s,i){
  if(i<=0)return '';
  var lo=s.charCodeAt(i-1);
  if(lo>=0xDC00&&lo<=0xDFFF&&i>=2){ var hi=s.charCodeAt(i-2); if(hi>=0xD800&&hi<=0xDBFF)return s.slice(i-2,i); }
  return s.charAt(i-1);
}
function charAt(s,i){ return i<s.length?String.fromCodePoint(s.codePointAt(i)):''; }
function emphasisPairs(s,lens){
  var runs=[], i=0, n=s.length;
  while(i<n){
    var ch=s.charAt(i);
    if(ch!=='*'&&ch!=='_'){ i++; continue; }
    var j=i; while(j<n&&s.charAt(j)===ch)j++;
    if(lens.indexOf(j-i)>=0){
      var before=charBefore(s,i), after=charAt(s,j);
      runs.push({start:i,end:j,str:s.slice(i,j),beforeLen:before.length,
        opener:(i===0||!EM_BEFORE.test(before))&&after!==''&&!EM_OPEN_NEXT.test(after),
        closer:before!==''&&!EM_CLOSE_PREV.test(before)&&(after===''||!EM_AFTER.test(after))});
    }
    i=j;
  }
  var nearest={}, closerAfter=new Array(runs.length);
  for(var k=runs.length-1;k>=0;k--){ closerAfter[k]=nearest[runs[k].str]; if(runs[k].closer)nearest[runs[k].str]=k; }
  var pairs=[], pos=0;
  for(var r=0;r<runs.length;r++){
    var o=runs[r];
    if(!o.opener||o.start<pos||(o.start>0&&o.start-o.beforeLen<pos)||closerAfter[r]===undefined)continue;
    var c=runs[closerAfter[r]];
    if(o.str.charAt(0)==='_'&&!/\s/.test(s.slice(o.end,c.start)))continue;
    pairs.push([o.start,o.end,c.start,c.end]);
    pos=c.end;
  }
  return pairs;
}
// One pass of the rule over a text: wrap(text) puts the pair's inside in place of the pair; null drops the marks.
function emphasisPass(s,lens,wrap){
  var out='', pos=0;
  emphasisPairs(s,lens).forEach(function(p){ var inside=s.slice(p[1],p[2]); out+=s.slice(pos,p[0])+(wrap?wrap(inside):inside); pos=p[3]; });
  return out+s.slice(pos);
}
// The code spans of a text, [start, end) each, in one walk over the runs of
// backticks (the pattern it replaces reread a long run with no partner once for every character of it and every
// length under it: 4,000 backticks took 6.6 s). A span opens on a run, or on the first backticks of one, and closes
// on the next run after it of exactly that many: the longest opening that has such a run is taken, as the pattern
// took it. A run with no later run of its length or under opens nothing. holdCodeSpans puts each aside whole (`held`)
// with CODE_HOLD in its place.
function codeSpans(s){
  if(s.indexOf('`')<0)return [];
  var runs=[], i=0, n=s.length, byLen=Object.create(null), lens=[], spans=[];
  while(i<n){ if(s.charCodeAt(i)!==96){ i++; continue; } var j=i; while(j<n&&s.charCodeAt(j)===96)j++; runs.push({at:i,len:j-i}); i=j; }
  runs.forEach(function(r,k){ if(!byLen[r.len]){ byLen[r.len]=[]; lens.push(r.len); } byLen[r.len].push(k); });
  lens.sort(function(a,b){ return b-a; });
  function after(len,k){ var list=byLen[len], lo=0, hi=list.length-1, found=-1; while(lo<=hi){ var mid=(lo+hi)>>1; if(list[mid]>k){ found=list[mid]; hi=mid-1; } else lo=mid+1; } return found; }
  var k=0;
  while(k<runs.length){
    var r=runs[k], close=-1;
    for(var li=0;li<lens.length&&close<0;li++)if(lens[li]<=r.len)close=after(lens[li],k);
    if(close<0){ k++; continue; }
    var c=runs[close];
    spans.push([r.at,c.at+c.len]); k=close+1;
  }
  return spans;
}
function holdCodeSpans(s,held,mark){
  var out='', pos=0;
  mark=mark||CODE_HOLD;
  codeSpans(s).forEach(function(r){ out+=s.slice(pos,r[0])+mark; held.push(s.slice(r[0],r[1])); pos=r[1]; });
  return pos?out+s.slice(pos):s;
}
// A mark from the private-use area that a text does not hold, to stand for its code spans while emphasis is read: a
// private-use character the seat wrote is its text, never a place held (the ninth recheck: U+E000 threw).
function freeMark(s){ s=String(s); for(var c=0xE000;c<=0xF8FF;c++){ var m=String.fromCharCode(c); if(s.indexOf(m)<0)return m; } return CODE_HOLD; }
// A held code span without the backticks that open and close it: the run that closes it is whole, so its length
// is counted from the end, and that many go from each end. A longer opening run leaves its extra backticks in.
function codeBody(span){ var n=span.length, t=0; while(t<n&&span.charCodeAt(n-1-t)===96)t++; return span.slice(t,n-t); }
// mark: the text's code spans are already held under that mark, and stay held; with none, they are held here under a
// mark the text does not hold and put back.
function dropEmphasis(s,mark){
  var held=[], own=!mark;
  if(own){ mark=freeMark(s); s=holdCodeSpans(s,held,mark); }
  for(var pass=0;pass<EM_PASSES;pass++){ var next=emphasisPass(s,[1,2,3],null); if(next===s)break; s=next; }
  return own&&held.length?s.split(mark).map(function(x,i){ return i?held[i-1]+x:x; }).join(''):s;
}

// normalizeTracked: the words as the match reads them, and for each of their code units the raw place it came from
// (at, its start; end, its end), so a place found in the words is a place in the text. Every character is kept as
// written, a character of no width among them (a joiner, a zero-width space, a soft hyphen), but these: the code
// spans found and left as written from here on (a quote mark or an escape inside one is code: `'name'` is not
// `"name"`); a backslash before a quote mark dropped (a seat that writes its inner quotes JSON-style, \"one ask\");
// the emphasis pairs dropped (dropEmphasis's rule, a code span one character to it, a pair of underscores only
// around words with a space between them, so __init__ is a name), so a mark beside a number is read beside it; a
// quote mark after a digit a foot or an inch mark (5' is never 5"); curly quote marks to straight ones of the same
// kind (a single mark stays single); a no-break, thin or narrow space between two digits one narrow no-break space
// (a thousands mark); a run of whitespace that holds a line's end one space, and any other whitespace character one
// space each, so two spaces are never one (collapse: every run one space, as a browser shows a page's text); the
// edge marks trimmed from both ends, a list mark and its space among them, but what belongs to a number stays (a
// sign or a point just before a digit, "-100", ".25"; a foot or an inch mark after one, "5'"), and so does a leading
// hyphen ("--dry-run") and a sign that ends a word (the grade "A-"): holdsWords holds them, so trimming them would
// refuse a quote whose source holds them and pass one whose source does not.
var NUM_SPACE='\u00A0\u2009\u202F';
function normalizeTracked(s,whole,collapse){
  s=String(s);
  var T={ch:s.split(''),at:[],end:[],span:[]}, i, drop, cur, pass;
  for(i=0;i<s.length;i++){ T.at.push(i); T.end.push(i+1); T.span.push(-1); }
  function str(){ return T.ch.join(''); }
  function keep(d){ var o={ch:[],at:[],end:[],span:[]}; for(var k=0;k<T.ch.length;k++){ if(d[k])continue; o.ch.push(T.ch[k]); o.at.push(T.at[k]); o.end.push(T.end[k]); o.span.push(T.span[k]); } T=o; }
  codeSpans(str()).forEach(function(r,id){ for(var k=r[0];k<r[1];k++)T.span[k]=id; });
  drop=[]; for(i=0;i+1<T.ch.length;i++)if(T.ch[i]==='\\'&&T.span[i]<0&&'"\'\u201C\u201D\u2018\u2019'.indexOf(T.ch[i+1])>=0){ drop[i]=1; i++; } keep(drop);
  for(pass=0;pass<EM_PASSES;pass++){
    var v=[], vmap=[];
    for(i=0;i<T.ch.length;i++){ if(T.span[i]>=0){ if(i>0&&T.span[i-1]===T.span[i])continue; v.push(CODE_HOLD); } else v.push(T.ch[i]); vmap.push(i); }
    var pairs=emphasisPairs(v.join(''),[1,2,3]);
    if(!pairs.length)break;
    drop=[];
    pairs.forEach(function(p){ var k; for(k=p[0];k<p[1];k++)drop[vmap[k]]=1; for(k=p[2];k<p[3];k++)drop[vmap[k]]=1; });
    keep(drop);
  }
  cur=str();
  for(i=0;i<T.ch.length;i++){ if(T.span[i]>=0)continue; var dm=T.ch[i]; if((dm==='"'||dm==="'"||dm==='\u2019')&&DIGIT_CHAR.test(charBefore(cur,i)))T.ch[i]=dm==='"'?'\u2033':'\u2032'; }
  for(i=0;i<T.ch.length;i++){ if(T.span[i]>=0)continue; var x=T.ch[i]; if(x==='\u201C'||x==='\u201D')T.ch[i]='"'; else if(x==='\u2018'||x==='\u2019')T.ch[i]="'"; }
  cur=str(); drop=[];
  for(var k=0;k<T.ch.length;k++){
    if(T.span[k]>=0||!/\s/.test(T.ch[k]))continue;
    var r=k, nl=false; while(r<T.ch.length&&T.span[r]<0&&/\s/.test(T.ch[r])){ if(T.ch[r]==='\n'||T.ch[r]==='\r')nl=true; r++; }
    if(r-k===1&&NUM_SPACE.indexOf(T.ch[k])>=0&&DIGIT_CHAR.test(charBefore(cur,k))&&DIGIT_CHAR.test(charAt(cur,k+1)))T.ch[k]='\u202F';
    else if(collapse||nl){ T.ch[k]=' '; for(var q=k+1;q<r;q++){ drop[q]=1; T.end[k]=T.end[q]; } }
    else for(var w=k;w<r;w++)T.ch[w]=' ';
    k=r-1;
  }
  keep(drop);
  cur=str();
  if(whole)return {text:cur,at:T.at,end:T.end};
  var lead=/^(?:[\s"';:!?\u2026]|[.,](?!\p{N})|-(?=\s))+/u.exec(cur), a=lead?lead[0].length:0, e=cur.length;
  while(e>a){
    var z=cur.charAt(e-1), zb=charBefore(cur,e-1);
    if(!/[\s"'.,;:!?\u2026-]/.test(z)||(z==='-'&&WORD_CHAR.test(zb))||((z==='"'||z==="'")&&DIGIT_CHAR.test(zb)))break;
    e--;
  }
  return {text:cur.slice(a,e),at:T.at.slice(a,e),end:T.end.slice(a,e)};
}
function normalizeQuote(s,collapse){ return normalizeTracked(s,false,collapse).text; }
var ZERO_WIDTH_ONE=/[\u200B-\u200D\u2060\uFEFF\u00AD]/;

module.exports={
  MOVED_BY_LABEL:MOVED_BY_LABEL, REWRITE_BEGIN:REWRITE_BEGIN, REWRITE_END:REWRITE_END, CREDIT_FORM:CREDIT_FORM,
  bareLine:bareLine, readAnswer:readAnswer, ownLines:ownLines, creditOf:creditOf, movedByOf:creditOf, creditSuggestion:creditSuggestion, creditParts:creditParts, movedByLines:movedByLines,
  creditInForm:creditInForm, dropQuoted:dropQuoted, quotedRanges:quotedRanges, flatSpaces:flatSpaces, ZERO_WIDTH_RE:ZERO_WIDTH_RE,
  WORD_CHAR:WORD_CHAR, DIGIT_CHAR:DIGIT_CHAR, SIGN_CHAR:SIGN_CHAR, CURRENCY_CHAR:CURRENCY_CHAR, DECIMAL_MARK:DECIMAL_MARK,
  UNIT_MARK:UNIT_MARK, DASH_CHAR:DASH_CHAR, joinedBy:joinedBy, numberEnds:numberEnds, numberAt:numberAt,
  whereWords:whereWords, holdsWords:holdsWords, whereQuote:whereQuote, holdsQuote:holdsQuote,
  SOURCE_CAP:SOURCE_CAP, quotePlace:quotePlace, quoteSource:quoteSource,
  CODE_HOLD:CODE_HOLD, EM_PASSES:EM_PASSES, charBefore:charBefore, charAt:charAt, emphasisPairs:emphasisPairs,
  emphasisPass:emphasisPass, codeSpans:codeSpans, holdCodeSpans:holdCodeSpans, freeMark:freeMark, codeBody:codeBody, dropEmphasis:dropEmphasis,
  normalizeTracked:normalizeTracked, normalizeQuote:normalizeQuote
};
