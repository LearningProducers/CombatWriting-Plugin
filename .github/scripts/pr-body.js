// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// pr-body.js: the four-section gate on a pull request body (ruled 2026-10-14).
//
// Reads the body on stdin and checks that it carries the four headings, WHAT CHANGED,
// WHY, HOW IT WAS TESTED and WHAT COULD BREAK, each with text under it. A heading is a
// Markdown heading of any level, any case, a trailing colon allowed. A section runs to the
// next heading of the same or a higher level, to the next of the four headings at any
// level, or to a line starting DOCS OWED (the template's footer), so the footer never
// counts as the last section's text. HTML comments (the template's hints) and \r (GitHub's
// web editor writes CRLF bodies) are stripped before anything is matched, so a hint left
// in place is not text and a CRLF body is read like any other. A bold label such as
// **WHAT CHANGED** is not a heading.
//
// The body also carries no session link (issue 156): a body holding the text
// claude.ai/code/session anywhere, comments included, fails naming it, because such a link
// opens for one account only and is a dead link to every other reader. A session that
// opens a pull request reads the body back and deletes any footer the tool route appended
// before it reports.
//
// Prints one line per problem naming the section and exits 1; prints one line and exits 0
// when all four sections carry text. Run by .github/workflows/pr-body.yml on every pull
// request; a session runs it before opening one:
//   gh pr view --json body --jq .body | node .github/scripts/pr-body.js
//
// The usage line (issue 212): started with the argument --help, or with a terminal on
// standard input, the script reads nothing, prints one usage line on standard error and
// exits 2, so it never waits for a body nobody is sending and its exit is neither a pass
// (0) nor a failed body (1). --help wins over a body on the pipe: the body is not read.
// No other argument is an option (-h is none), and the script reads no environment
// variable, so nothing in a body and nothing a workflow sets reaches the usage line.
// Not cured: with no --help, a standard input that is neither a terminal nor ever closed
// (a pipe some other process holds open) is still waited on, as any pipe is.
//
// THE PUBLISH WALL, this repository's half (lpi-ops card 1201): the owner's own words and
// an outside reader's answer reach this public repository only on his word. The wall that
// knows his words is the crew's own, on the machine that posts; it reads what he typed and
// what outside readers answered, and none of that is ever in this repository. This half
// reads the body alone, by shape, and refuses three shapes unless the body carries, outside
// any HTML comment and any fenced block, a line of its own `Publish: lpi-ops #<N>` naming the card his word was
// given for (the crew's wall checks that word for that card when the body is posted). The body is
// read in order, as the page reads it: a fence closes only on a line holding its marker and
// nothing else, the marker indented three spaces at most past a list item's content column (four
// make it the fence's text), a fence opened inside a block quote or a list item is read there too,
// a block quote inside a list item is a block quote, a comment marker inside a fence is the
// fence's text, a marker inside a code span opens no comment and leaves the fences after it
// fences, and an HTML comment that never closes is refused
// with or without the line, because the page hides the rest of the body and the body still holds
// it. The three shapes:
//   - a quote of K (10) words or more attributed to him: "the founder", "the owner", his
//     first name as the credit line in NOTICE gives it (so his full name and the possessive
//     forms too), "his words" or "he said|wrote|typed|asked|ruled", in any case, with
//     emphasis marks (* or _) around it or not, then, in the same sentence on the same
//     line, a span in double quotes (straight or curly) of K words or more, its opening mark
//     after a space, a colon, a bracket, emphasis (* or _) or a dash; or the same
//     attribution ending its line with a colon, and under it a block quote or a fenced
//     block of K words or more;
//   - a rating line, `RATING: <n>/10` in any case, opening a line past any quote or list marks and a
//     backtick: the first line of a reader's answer under the method;
//   - a block quote or a fenced block whose first line is a reader's head,
//     `<NAME> READ|PASS|STOP <commit>`, and which holds more lines: a pasted answer. A head
//     whose name is the crew's own (CROSS-READ, FABLE) passes, and a head line alone, a
//     verdict, passes.
// A sentence ends at a stop (. ! ?), any closing quote marks or brackets after it, a space and a
// capital letter, and not at the stop of a short abbreviation (Dec., Dr., e.g.). Words are runs
// of letters and digits, and a straight or curly apostrophe between letters joins them into one
// word; the crew's wall splits a word at an apostrophe, so a quote it counts as ten words can
// count as fewer here when it holds a contraction. The refusal names the line and the shape,
// never the words. HTML comments are read: a comment is hidden on
// the page and public in the body. Named limits: a quote in single quotes, one broken
// across lines, a paraphrase, a quote of nine words or fewer, an attribution by another
// name, and an answer pasted with no rating line and no head all pass; the line is the
// writer's to add, and only the crew's wall checks it against his word, so a body written
// outside the crew's machine (GitHub's web form) passes here with any line; and the check
// runs from the pull request's own tree, as every check of this workflow does.
// Pinned by tests/pr_body_check.js.
'use strict';
var fs = require('fs');
var tty = require('tty');

var SECTIONS = ['WHAT CHANGED', 'WHY', 'HOW IT WAS TESTED', 'WHAT COULD BREAK'];
var SESSION_LINK = 'claude.ai/code/session';
var USAGE = 'pr-body: usage: node .github/scripts/pr-body.js < body.md (the pull request body on standard input; no body was read and nothing was checked)';

// Whether to print the usage line and read nothing: argv is the arguments after the
// script's name, terminal whether standard input is a terminal.
function wantsUsage(argv, terminal) {
  return terminal === true || argv.indexOf('--help') >= 0;
}

var K = 10;
var PUBLISH_LINE = /^[ \t]*Publish:[ \t]*lpi-ops[ \t]*#[1-9][0-9]{0,5}[ \t]*$/m;
var ATTRIBUTION = /(?<![\p{L}\p{N}])(?:the (?:founder|owner)|Israel|his (?:own )?words|he (?:said|wrote|typed|asked|ruled))(?![\p{L}\p{N}])/giu;
var MARKS = /^[ \t]*(?:(?:>|[-*+]|[0-9]+[.)])[ \t]*)*`?/;
var RATING_LINE = /^RATING:[ \t]*[0-9]+[ \t]*\/[ \t]*10(?![0-9])/i;
var HEAD = /^([A-Z][A-Z0-9-]*(?: [A-Z][A-Z0-9-]*)?) (?:READ|PASS|STOP) [0-9a-f]{7,40}(?![0-9A-Za-z])/;
var CREW_HEADS = ['CROSS-READ', 'FABLE'];
// Quote marks and list markers before a line's text: the containers a fence may open inside.
var LEAD = /^(?:[ \t]*(?:>|[-*+](?=[ \t])|[0-9]{1,9}[.)](?=[ \t])))*[ \t]*/;
// A block quote's line: a quote mark among its leading marks, after a list marker too.
function quoteLine(l) { return LEAD.exec(l)[0].indexOf('>') >= 0; }
var FENCE_OPEN = /^(`{3,}|~{3,})/;
var FENCE_CLOSE = /^ {0,3}(`{3,}|~{3,})[ \t]*$/;
// What may stand right before an opening quote mark: the line's start, a space, a colon, a bracket,
// emphasis (`*`, `_`) or a dash (hyphen, en dash, em dash).
var OPEN_BEFORE = /[\s:(\[*_\u2013\u2014-]/;
// A sentence end: a stop, then any closing quote marks or brackets, then a space, then a capital
// letter. A stop after one of these abbreviations ends no sentence.
var SENTENCE_END = /[.!?]["'\u201d\u2019)\]]*[ \t]+(?=\p{Lu})/gu;
var ABBREVIATIONS = ['Jan', 'Feb', 'Mar', 'Apr', 'Jun', 'Jul', 'Aug', 'Sep', 'Sept', 'Oct', 'Nov', 'Dec', 'Mr', 'Mrs', 'Ms', 'Dr', 'St', 'No', 'vs', 'e.g', 'i.e'];

function wordCount(s) { return (String(s).match(/[\p{L}\p{N}]+(?:['\u2019][\p{L}]+)*/gu) || []).length; }

// One line read once (linear in its length): its sentence ends, its quoted spans and, for each
// span, where the first quote of K words or more stands in the chain of spans read from it on.
// The spans from a point are the ones the reader pairs from there: the first opening mark after
// it, its closing mark (the next " for a straight one, the next \u201d for a curly one), then
// the first opening mark at least two characters after that close.
function lineScan(line) {
  var n = line.length, i, m;
  var ends = [];
  SENTENCE_END.lastIndex = 0;
  while ((m = SENTENCE_END.exec(line))) {
    var w = m.index, k = 0;
    while (w > 0 && k < 5 && /[\p{L}.]/u.test(line[w - 1])) { w--; k++; }
    if (!(line[m.index] === '.' && ABBREVIATIONS.indexOf(line.slice(w, m.index)) >= 0)) ends.push(m.index);
  }
  var starts = new Int32Array(n + 1), wr = /[\p{L}\p{N}]+(?:['\u2019][\p{L}]+)*/gu;
  while ((m = wr.exec(line))) starts[m.index + 1] = 1;
  for (i = 1; i <= n; i++) starts[i] += starts[i - 1];   // starts[x]: words begun before x
  var nextStraight = new Int32Array(n + 1).fill(-1), nextCurly = new Int32Array(n + 1).fill(-1);
  for (i = n - 1; i >= 0; i--) {
    nextStraight[i] = line[i] === '"' ? i : nextStraight[i + 1];
    nextCurly[i] = line[i] === '\u201d' ? i : nextCurly[i + 1];
  }
  var opens = [];
  for (i = 0; i < n; i++) if ((line[i] === '"' || line[i] === '\u201c') && (i === 0 || OPEN_BEFORE.test(line[i - 1]))) opens.push(i);
  var firstLong = new Float64Array(opens.length + 1).fill(Infinity);
  for (var o = opens.length - 1; o >= 0; o--) {
    var q = opens[o], close = q + 1 <= n - 1 ? (line[q] === '"' ? nextStraight[q + 1] : nextCurly[q + 1]) : -1;
    if (close < 0) continue;
    if (starts[close] - starts[q + 1] >= K) { firstLong[o] = q; continue; }
    firstLong[o] = firstLong[firstAtLeast(opens, close + 2)];
  }
  return { ends: ends, opens: opens, firstLong: firstLong };
}
// The index of the first value at least x in a sorted list (its length when none).
function firstAtLeast(list, x) {
  var lo = 0, hi = list.length;
  while (lo < hi) { var mid = (lo + hi) >> 1; if (list[mid] < x) lo = mid + 1; else hi = mid; }
  return lo;
}

// A fenced block opening at line i, inside a block quote or a list item or neither: its content
// lines and the index after it. It closes only on a line that holds its marker (the same
// character, at least as long) and nothing but spaces; one opened inside a block quote ends with
// the quote, one opened inside a list item at the first line that is neither blank nor indented,
// and one at the top runs to the end when it never closes. With `cap`, reading stops once the
// content holds that many words (the index after it is then not the block's end).
function fenceAt(lines, i, cap) {
  var lead = LEAD.exec(lines[i])[0], f = FENCE_OPEN.exec(lines[i].slice(lead.length));
  if (!f) return null;
  var quoted = lead.indexOf('>') >= 0, listed = /(?:[-*+]|[0-9][.)])[ \t]/.test(lead);
  // A list item's content column: its lines lose that much indent before the closing marker is read.
  var indent = new RegExp('^ {0,' + (listed ? lead.replace(/^[ \t]*(?:>[ \t]?)+/, '').length : 0) + '}');
  var c = [], j, words = 0;
  for (j = i + 1; j < lines.length && !(cap && words >= cap); j++) {
    var l = lines[j];
    if (quoted) { if (!/^[ \t]*>/.test(l)) break; l = l.replace(/^[ \t]*(?:>[ \t]?)+/, ''); }
    else if (listed && l.trim() && !/^[ \t]/.test(l)) break;
    var cl = FENCE_CLOSE.exec(l.replace(indent, ''));
    if (cl && cl[1][0] === f[1][0] && cl[1].length >= f[1].length) return { lines: c, next: j + 1 };
    c.push(l);
    if (cap) words += wordCount(l);
  }
  return { lines: c, next: j };
}

// A block quote or a fenced block starting at line i: its content lines and the index after it.
// A block quote whose first line opens a fence is read as that fence's content. With `cap`, as
// in fenceAt.
function blockAt(lines, i, cap) {
  if (quoteLine(lines[i]) && !FENCE_OPEN.test(lines[i].slice(LEAD.exec(lines[i])[0].length))) {
    var q = [], words = 0;
    while (i < lines.length && quoteLine(lines[i]) && !(cap && words >= cap)) {
      q.push(lines[i].slice(LEAD.exec(lines[i])[0].length));
      if (cap) words += wordCount(q[q.length - 1]);
      i++;
    }
    return { lines: q, next: i };
  }
  return fenceAt(lines, i, cap);
}

// One pass over the body in reading order: a fenced block's lines are blanked, and an HTML
// comment's text is blanked to its first closing --> (its line breaks kept). A fence opening inside
// a comment is the comment's text, and a comment marker inside a fence is the fence's text, as the
// page reads them. A marker inside a backtick code span opens no comment. Returns the lines and the
// line (counted from 1) where a comment opens that never closes, else 0.
function shownPass(lines) {
  var cur = lines.slice(), noClose = false;
  for (var i = 0; i < cur.length; i++) {
    var f = fenceAt(cur, i);
    if (f) { for (var k = i; k < f.next && k < cur.length; k++) cur[k] = ''; i = f.next - 1; continue; }
    // Nothing closes from here on: the first marker outside a code span and outside a fence is the
    // one left open; the fences after a marker in a code span are still read as fences.
    if (noClose) { if (cur[i].replace(/`[^`]*`/g, '').indexOf('<!--') >= 0) return { lines: cur, unclosed: i + 1 }; continue; }
    var pos = 0;
    while ((pos = cur[i].indexOf('<!--', pos)) >= 0) {
      var j = i, from = pos + 4, end;
      while ((end = cur[j].indexOf('-->', from)) < 0 && j + 1 < cur.length) { j++; from = 0; }
      if (end < 0) {
        noClose = true;
        if (cur[i].replace(/`[^`]*`/g, '').indexOf('<!--') >= 0) return { lines: cur, unclosed: i + 1 };
        break;
      }
      var head = cur[i].slice(0, pos), rest = cur[j].slice(end + 3);
      for (var k2 = i + 1; k2 < j; k2++) cur[k2] = '';
      if (j === i) cur[i] = head + rest;
      else { cur[i] = head; cur[j] = rest; i = j; pos = 0; }
    }
  }
  return { lines: cur, unclosed: 0 };
}

// The body as the page shows it, line for line: passes until nothing changes, so a comment cut in
// two around another (`<!-<!-- -->-`) cannot leave a hidden line standing as if it showed.
function shown(lines) {
  var r = { lines: lines }, prev;
  do { prev = r.lines.join('\n'); r = shownPass(r.lines); } while (r.lines.join('\n') !== prev);
  return r;
}

// The publish wall's problems with a body: an empty array when it passes.
function publishProblems(body) {
  var raw = String(body || '').replace(/\r/g, '');
  var lines = raw.split('\n'), out = [], fenceEnd = -1;
  var tail = ' Such words go out only on the owner\'s word: add the line "Publish: lpi-ops #<N>" for the card he gave it for, or take the words out.';
  // An HTML comment that never closes hides the rest of the page and leaves it in the body: refused, line or no line.
  var vis = shown(lines), open = vis.unclosed;
  if (open) out.push('publish wall: line ' + open + ' opens an HTML comment that never closes, so the page hides what follows and the body still holds it. Close it with -->, or take it out.');
  else if (PUBLISH_LINE.test(vis.lines.join('\n'))) return [];
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i], n = i + 1, a, hit = null, last = null, scan = null;
    ATTRIBUTION.lastIndex = 0;
    while (!hit && (a = ATTRIBUTION.exec(line))) {
      scan = scan || lineScan(line);
      var after = a.index + a[0].length;
      var stop = scan.ends[firstAtLeast(scan.ends, after)], first = scan.firstLong[firstAtLeast(scan.opens, after + 1)];
      if (first < (stop === undefined ? Infinity : stop)) hit = 'a quote of ' + K + ' words or more after "' + a[0] + '"';
      last = a;
    }
    if (!hit && last && /:[ \t]*$/.test(line) && firstAtLeast(scan.ends, last.index + last[0].length) === scan.ends.length) {
      var j = i + 1;
      while (j < lines.length && !lines[j].trim()) j++;
      var b = j < lines.length ? blockAt(lines, j, K) : null;
      if (b && wordCount(b.lines.join(' ')) >= K) hit = 'a quoted block of ' + K + ' words or more under "' + last[0] + '"';
    }
    if (hit) out.push('publish wall: line ' + n + ' carries ' + hit + ', the owner\'s words by their shape.' + tail);
    if (RATING_LINE.test(line.replace(MARKS, ''))) out.push('publish wall: line ' + n + ' is a rating line, the first line of a reader\'s answer.' + tail);
    // A block is judged from its first line: not a quote line under another (unless it opens a
    // fence inside the quote), not inside a fence.
    var blk = null;
    if (i >= fenceEnd) {
      var opensFence = FENCE_OPEN.test(line.slice(LEAD.exec(line)[0].length));
      var quoteUnder = quoteLine(line) && i > 0 && quoteLine(lines[i - 1]) && !opensFence;
      if (!quoteUnder) blk = blockAt(lines, i);
    }
    if (blk) {
      if (FENCE_OPEN.test(line.slice(LEAD.exec(line)[0].length))) fenceEnd = blk.next;
      var content = blk.lines.filter(function (l) { return l.trim(); });
      var h = content.length ? HEAD.exec(content[0].replace(MARKS, '')) : null;
      if (h && CREW_HEADS.indexOf(h[1]) < 0 && content.length > 1) out.push('publish wall: line ' + n + ' opens a block with a reader\'s head (' + h[1] + ') and the answer under it.' + tail);
    }
  }
  return out;
}

function headingName(line) {
  var h = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
  if (!h) return null;
  return { level: h[1].length, name: h[2].replace(/\s*:$/, '').trim().toUpperCase() };
}

// The problems with a body: an empty array when it passes.
function problems(body) {
  var raw = String(body || '').replace(/\r/g, '');
  var text = raw.replace(/<!--[\s\S]*?-->/g, '');
  var lines = text.split('\n');
  var seen = {};
  var current = null, level = 0;
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i];
    if (/^\s*DOCS OWED/i.test(line)) { current = null; continue; }
    var h = headingName(line);
    if (h) {
      if (SECTIONS.indexOf(h.name) >= 0) {
        current = h.name; level = h.level;
        if (!(current in seen)) seen[current] = false;
      } else if (current && h.level <= level) {
        current = null;
      }
      continue;
    }
    if (current && line.trim()) seen[current] = true;
  }
  var out = [];
  SECTIONS.forEach(function (s) {
    if (!(s in seen)) out.push(s + ': the heading is missing. Add "## ' + s + '" with text under it.');
    else if (!seen[s]) out.push(s + ': nothing under the heading but blank lines or comments. Write the section.');
  });
  if (raw.indexOf(SESSION_LINK) >= 0) out.push('session link: the body carries a ' + SESSION_LINK + ' address, which opens for one account only. Delete the line that holds it.');
  return out.concat(publishProblems(raw));
}

if (require.main === module) {
  if (wantsUsage(process.argv.slice(2), tty.isatty(0))) {
    process.stderr.write(USAGE + '\n');
    process.exit(2);
  }
  var raw = '';
  try { raw = fs.readFileSync(0, 'utf8'); } catch (e) { raw = ''; }
  var p = problems(raw);
  if (p.length) {
    p.forEach(function (m) { process.stdout.write('pr-body: ' + m + '\n'); });
    process.stdout.write('pr-body: edit the pull request body on GitHub (the pencil on the first comment); the check reruns on every edit.\n');
    process.exit(1);
  }
  process.stdout.write('pr-body: all four sections carry text.\n');
}

module.exports = { problems: problems, publishProblems: publishProblems, K: K, SECTIONS: SECTIONS, SESSION_LINK: SESSION_LINK, USAGE: USAGE, wantsUsage: wantsUsage };
