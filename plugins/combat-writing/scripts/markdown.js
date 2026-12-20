// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// markdown.js: the reading of a seat's answer as Markdown, and nothing more. Each line's kind (readAnswer): own, the
// seat's own line; quote, a line that opens on ">" and the lines of its paragraph, or the lines of a <blockquote>;
// code, a fence, an HTML comment or an indented block; rewrite, a rewrite fence line or a line between a pair of them.
// The rewrite, the two sections, the card and the spoken read read that one result. The emphasis and code-span
// rules serve the board's renderer and the spoken read. No word of an answer is read for its meaning here. Plain
// Node, no dependencies; lib.js requires it and passes every name on, so the scripts read lib.

var REWRITE_BEGIN='=== REWRITE BEGIN ===', REWRITE_END='=== REWRITE END ===';
// A line with the spaces and the emphasis or code marks at its two ends dropped, in one walk: the pattern it
// replaces reread a long run of marks inside a line once for each of its characters (200,000 asterisks, 24 s).
function bareLine(l){
  var t=String(l).trim(), a=0, b=t.length;
  while(a<b&&'`*_'.indexOf(t.charAt(a))>=0)a++;
  while(b>a&&'`*_'.indexOf(t.charAt(b-1))>=0)b--;
  return t.slice(a,b).trim();
}
// A code fence opens on three or more backticks or tildes, after spaces and list marks (a backtick fence with no
// backtick after its run); it closes on a line holding only a run of the same mark, as long or longer, so a fence
// of four holds one of three and tildes hold backticks. A fence never closed runs to the answer's end.
var FENCE_OPEN=/^\s*(?:(?:[-*+]|\d{1,9}[.)])\s+)*(`{3,}|~{3,})(.*)$/, FENCE_CLOSE=/^\s*(`{3,}|~{3,})\s*$/;
// THE ONE READING of an answer, each line's kind: own, the seat's own line; quote, a line that opens on ">" (a space
// after it or none, never a number or "=" after it: ">5 users" is a comparison), the lines of its paragraph after it up
// to a list item, a heading or a rule, and the lines of a <blockquote> element; code, a fence line or a line inside a
// fence, an HTML comment's lines (a comment that opens after words on a line makes the lines after it code to its
// close; one that closes on its line before words leaves them the seat's), and an indented block (four spaces or a tab
// past the margin, after a blank line; inside a list item the margin is the item's text, so code under an item is
// code); rewrite, a rewrite fence line or a line between a pair of them (a line holding only REWRITE_BEGIN, the seat's
// own, opens one when a line holding only REWRITE_END outside code follows it, and inside it a code fence is the
// rewrite's text; `rw` marks the two fence lines).
var LIST_LEAD=/^\s*(?:[-*+]|\d{1,9}[.)])\s/, LIST_MARK=/^(\s*)([-*+]|\d{1,9}[.)])([ \t]+)/, QUOTE_LEAD=/^\s*(?:(?:[-*+]|\d{1,9}[.)])\s+)*>(?![\d=.,])/, BREAK_LINE=/^\s{0,3}(?:#{1,6}\s|([-*_])(?:\s*\1){2,}\s*$)/;
function leadWidth(l){ var w=0; for(var i=0;i<l.length;i++){ var c=l.charAt(i); if(c===' ')w++; else if(c==='\t')w+=4-(w%4); else break; } return w; }
function readAnswer(text){
  text=String(text||'');
  var lines=text.replace(/^\uFEFF/,'').split(/\r?\n/), n=lines.length, out=new Array(n), base=new Array(n), rwEnd=-1, endAfter=new Array(n+1), i, m;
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
  endAfter[n]=-1;
  for(i=n-1;i>=0;i--)endAfter[i]=base[i]!=='code'&&bareLine(lines[i])===REWRITE_END?i:endAfter[i+1];
  for(i=0;i<n;i++){
    var kind=base[i], rw=null;
    if(rwEnd>=0){ kind='rewrite'; if(i===rwEnd){ rwEnd=-1; rw='end'; } }
    else if(kind==='own'&&bareLine(lines[i])===REWRITE_BEGIN&&endAfter[i+1]>=0){ kind='rewrite'; rwEnd=endAfter[i+1]; rw='begin'; }
    out[i]={text:lines[i],kind:kind,rw:rw};
  }
  return out;
}
// The seat's own lines, as the rating line's checks read them: a quoted line, code and a rewrite are not (a rating
// quoted from another review is that review's).
// The seat's own lines: a quoted line, code and a rewrite are not.
function ownLines(lines){ return readAnswer(lines.join('\n')).map(function(r){ return r.kind==='own'; }); }

// Emphasis marks are no part of the words ("__missing price information__" reads "missing price information"): a run of one to three asterisks or underscores goes only as a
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

module.exports={
  REWRITE_BEGIN:REWRITE_BEGIN, REWRITE_END:REWRITE_END, bareLine:bareLine, readAnswer:readAnswer, ownLines:ownLines,
  CODE_HOLD:CODE_HOLD, EM_PASSES:EM_PASSES, charBefore:charBefore, charAt:charAt, emphasisPairs:emphasisPairs,
  emphasisPass:emphasisPass, codeSpans:codeSpans, holdCodeSpans:holdCodeSpans, freeMark:freeMark, codeBody:codeBody, dropEmphasis:dropEmphasis
};
