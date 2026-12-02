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
  return out;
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

module.exports = { problems: problems, SECTIONS: SECTIONS, SESSION_LINK: SESSION_LINK, USAGE: USAGE, wantsUsage: wantsUsage };
