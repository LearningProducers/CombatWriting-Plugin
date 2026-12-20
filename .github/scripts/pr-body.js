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
// given for (the crew's wall checks that word for that card when the body is posted):
//   - a quote of K (10) words or more attributed to him: "the founder", "the owner", his
//     first name as the credit line in NOTICE gives it (so his full name and the possessive
//     forms too), "his words" or "he said|wrote|typed|asked|ruled", in any case,
//     then, in the same sentence on the same
//     line, a span in double quotes (straight or curly) of K words or more; or the same
//     attribution ending its line with a colon, and under it a block quote or a fenced
//     block of K words or more;
//   - a rating line, `RATING: <n>/10` in any case, opening a line past any quote or list marks and a
//     backtick: the first line of a reader's answer under the method;
//   - a block quote or a fenced block whose first line is a reader's head,
//     `<NAME> READ|PASS|STOP <commit>`, and which holds more lines: a pasted answer. A head
//     whose name is the crew's own (CROSS-READ, FABLE) passes, and a head line alone, a
//     verdict, passes.
// Words are runs of letters and digits, as the crew's wall counts them. The refusal names
// the line and the shape, never the words. HTML comments are read: a comment is hidden on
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
var ATTRIBUTION = /\b(?:the (?:founder|owner)|Israel|his (?:own )?words|he (?:said|wrote|typed|asked|ruled))(?![\p{L}\p{N}])/giu;
var MARKS = /^[ \t]*(?:(?:>|[-*+]|[0-9]+[.)])[ \t]*)*`?/;
var RATING_LINE = /^RATING:[ \t]*[0-9]+[ \t]*\/[ \t]*10(?![0-9])/i;
var HEAD = /^([A-Z][A-Z0-9-]*(?: [A-Z][A-Z0-9-]*)?) (?:READ|PASS|STOP) [0-9a-f]{7,40}(?![0-9A-Za-z])/;
var CREW_HEADS = ['CROSS-READ', 'FABLE'];

function wordCount(s) { return (String(s).match(/[\p{L}\p{N}]+(?:['\u2019][\p{L}]+)*/gu) || []).length; }

// The quoted spans of a line from index `from` on: an opening double quote (straight or
// curly) at the line's start or after a space, a colon or a bracket, to its closing mark.
function quotesFrom(line, from) {
  var out = [], open = /(^|[\s:(\[])(["\u201c])/g, m;
  open.lastIndex = from;
  while ((m = open.exec(line))) {
    var at = m.index + m[1].length, close = m[2] === '"' ? '"' : '\u201d';
    var end = line.indexOf(close, at + 1);
    if (end < 0) break;
    out.push({ at: at, text: line.slice(at + 1, end) });
    open.lastIndex = end + 1;
  }
  return out;
}

// A block quote or a fenced block starting at line i: its content lines and the index after it.
function blockAt(lines, i) {
  if (/^[ \t]*>/.test(lines[i])) {
    var q = [];
    while (i < lines.length && /^[ \t]*>/.test(lines[i])) { q.push(lines[i].replace(/^[ \t]*(?:>[ \t]?)+/, '')); i++; }
    return { lines: q, next: i };
  }
  var f = /^[ \t]*(`{3,}|~{3,})/.exec(lines[i]);
  if (f) {
    var c = [];
    for (i++; i < lines.length && lines[i].trim().indexOf(f[1]) !== 0; i++) c.push(lines[i]);
    return { lines: c, next: i + 1 };
  }
  return null;
}

// The text outside HTML comments, stripped until nothing changes, so a comment cut in two
// around another (`<!-<!-- -->-`) cannot leave a hidden line standing as if it showed.
function outsideComments(s) {
  for (var prev = null; prev !== s;) { prev = s; s = s.replace(/<!--[\s\S]*?-->/g, ''); }
  return s;
}

// The text outside fenced code blocks: a publish line shown inside a fence is an example, never the line.
function outsideFences(s) {
  var lines = s.split('\n'), keep = [];
  for (var i = 0; i < lines.length; i++) {
    var f = /^[ \t]*(`{3,}|~{3,})/.exec(lines[i]);
    if (!f) { keep.push(lines[i]); continue; }
    for (i++; i < lines.length && lines[i].trim().indexOf(f[1]) !== 0; i++) {}
  }
  return keep.join('\n');
}

// The publish wall's problems with a body: an empty array when it passes.
function publishProblems(body) {
  var raw = String(body || '').replace(/\r/g, '');
  if (PUBLISH_LINE.test(outsideFences(outsideComments(raw)))) return [];
  var lines = raw.split('\n'), out = [], fenceEnd = -1;
  var tail = ' Such words go out only on the owner\'s word: add the line "Publish: lpi-ops #<N>" for the card he gave it for, or take the words out.';
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i], n = i + 1, a, hit = null;
    ATTRIBUTION.lastIndex = 0;
    while (!hit && (a = ATTRIBUTION.exec(line))) {
      var after = a.index + a[0].length;
      var spans = quotesFrom(line, after);
      for (var s = 0; s < spans.length; s++) {
        if (/[.!?][ \t]/.test(line.slice(after, spans[s].at))) break;
        if (wordCount(spans[s].text) >= K) { hit = 'a quote of ' + K + ' words or more after "' + a[0] + '"'; break; }
      }
      if (!hit && /:[ \t]*$/.test(line) && !/[.!?][ \t]/.test(line.slice(after))) {
        var j = i + 1;
        while (j < lines.length && !lines[j].trim()) j++;
        var b = j < lines.length ? blockAt(lines, j) : null;
        if (b && wordCount(b.lines.join(' ')) >= K) hit = 'a quoted block of ' + K + ' words or more under "' + a[0] + '"';
      }
    }
    if (hit) out.push('publish wall: line ' + n + ' carries ' + hit + ', the owner\'s words by their shape.' + tail);
    if (RATING_LINE.test(line.replace(MARKS, ''))) out.push('publish wall: line ' + n + ' is a rating line, the first line of a reader\'s answer.' + tail);
    // A block is judged from its first line: not a quote line under another, not inside a fence.
    var quoteUnder = /^[ \t]*>/.test(line) && i > 0 && /^[ \t]*>/.test(lines[i - 1]);
    var blk = i < fenceEnd || quoteUnder ? null : blockAt(lines, i);
    if (blk) {
      if (!/^[ \t]*>/.test(line)) fenceEnd = blk.next;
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
