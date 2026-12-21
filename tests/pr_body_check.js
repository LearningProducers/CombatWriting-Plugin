// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// pr_body_check.js: pins .github/scripts/pr-body.js, the four-section gate on a pull
// request body that .github/workflows/pr-body.yml runs (ruled 2026-10-14), the template
// and the workflow.
//   - The six bodies: a filled body passes; the same body with CRLF line ends passes; a
//     body whose last section holds nothing above the DOCS OWED footer fails naming it;
//     a body with a blank middle section fails naming it; a bold label in place of a
//     heading fails naming it; a body missing a heading fails naming it. Each failure
//     names only the sections at fault and exits 1.
//   - Any heading level, any case, a trailing colon accepted; HTML comments are not text;
//     a lower heading inside a section does not end it.
//   - The shipped template, unfilled, fails naming all four sections (so every hint is a
//     comment); the template with one line written under each heading passes; its
//     footer is DOCS OWED: none.
//   - The workflow: the four event types, permissions: {}, every action pinned to a
//     40-hex commit, the script run from stdin.
//   - The session link (issue 156): a filled body carrying claude.ai/code/session, as plain
//     text or inside an HTML comment, fails naming the link and no section; the same body
//     without it passes; a 'Generated with Claude Code' line alone is not refused.
//   - The usage line (issue 212): the script started with --help, its standard input a
//     pipe nobody writes to or closes, ends by itself with exit 2, nothing on standard
//     output and the one usage line on standard error; --help beside a filled body or an
//     empty one on the pipe gives the same and checks neither; -h is no option, and a
//     body whose text is --help is a body. A terminal on standard input is not started
//     here, because a CI runner has none: the test calls the script's own decision,
//     wantsUsage(arguments, whether standard input is a terminal), with true and with
//     false, and holds that the script's source calls it with tty.isatty(0), reads no
//     environment variable and never touches process.stdin.
//   - THE PUBLISH WALL (lpi-ops card 1201): a body carrying a quote of 10 words or more
//     attributed to the owner (in straight or curly quotes, under a colon in a block quote or
//     a fence, inside an HTML comment, in bold or italics, after a dash, after an abbreviation,
//     of exactly ten words, the attribution itself in italics or bold), a rating line (bare, in a block quote, in a fence, on a block's
//     second line, after a list number or bullet) or a block opened by a reader's head over an
//     answer (in a fence inside a block quote, first or lower, or inside a list item, or in a
//     block quote inside a list item, or after a fence closed flush, three spaces in, at a list
//     item's column plus three, or four spaces in under a numbered step) fails
//     naming the wall and the line the shape stands on, never a section and never three words
//     in a row of the quote; each passes with Publish: lpi-ops #<N> as the first line. An HTML comment
//     left open is refused, the line or none. A crew verdict line, the crew's own reader's head
//     (CROSS-READ, FABLE) over its read, a reader's verdict alone (bare or in a block quote), a
//     nine-word quote, an unattributed quote, a sentence end between (one inside a closing quote
//     included), the rating contract described in prose, an unattributed block and a comment
//     marker in a code span or a fence pass, and so does a block after a marker four spaces in,
//     which does not close the fence. A comment left open below a code-span marker is found. The publish line counts with trailing spaces and in
//     a CRLF body; on line 2, indented, in a fence, a comment, a quote or a list, with no card,
//     card 0, other words on it, another repository, a second space, or lower in the body it does
//     not. A 60,000-character line, and eight bodies built to make a reader go back over the
//     text, are each read in under a second.
//   - Every child process started here is stopped after CHILD_MS, so a script that waits
//     for input fails the test and never hangs it.
// Run from the repo root:   node tests/pr_body_check.js
'use strict';
var cp = require('child_process');
var fs = require('fs');
var path = require('path');
var ROOT = path.join(__dirname, '..');
var SCRIPT = path.join(ROOT, '.github', 'scripts', 'pr-body.js');
var failures = 0;
function fail(msg) { failures++; console.log('FAIL ' + msg); }
function check(ok, msg) { if (!ok) fail(msg); }
var CHILD_MS = 5000;
function runArgs(args, input) {
  var r = cp.spawnSync(process.execPath, [SCRIPT].concat(args), { input: input, encoding: 'utf8', timeout: CHILD_MS });
  return { code: r.status, out: r.stdout, err: r.stderr, signal: r.signal };
}
function run(input) { return runArgs([], input); }
function named(out) {
  return ['WHAT CHANGED', 'WHY', 'HOW IT WAS TESTED', 'WHAT COULD BREAK'].filter(function (s) {
    return new RegExp('^pr-body: ' + s + ':', 'm').test(out);
  });
}
function expectFail(label, body, sections) {
  var r = run(body);
  check(r.code === 1, label + ': exit ' + r.code + ', expected 1');
  var got = named(r.out);
  check(got.join('|') === sections.join('|'), label + ': named ' + JSON.stringify(got) + ', expected ' + JSON.stringify(sections) + '\n' + r.out);
}
function expectPass(label, body) {
  var r = run(body);
  check(r.code === 0 && /all four sections carry text/.test(r.out), label + ': exit ' + r.code + '\n' + r.out);
}

var filled = [
  '## WHAT CHANGED', '', '<!-- hint -->', 'The gate.', '',
  '## WHY', '', 'The ruling of 2026-10-14.', '',
  '## HOW IT WAS TESTED', '', 'node tests/pr_body_check.js', '',
  '## WHAT COULD BREAK', '', 'Nothing known.', '',
  'DOCS OWED: none', ''
].join('\n');

// 1. Filled passes.
expectPass('filled', filled);

// 2. CRLF filled passes.
expectPass('CRLF filled', filled.replace(/\n/g, '\r\n'));

// 3. The last section emptied above the footer fails naming it: the footer is not its text.
expectFail('last section empty above the footer', filled.replace('Nothing known.\n', ''), ['WHAT COULD BREAK']);

// 4. A blank middle section fails naming it; a comment there is not text either.
expectFail('blank middle section', filled.replace('The ruling of 2026-10-14.', ''), ['WHY']);
expectFail('comment-only middle section', filled.replace('The ruling of 2026-10-14.', '<!-- say why -->'), ['WHY']);

// 5. A bold label in place of a heading fails naming it.
expectFail('bold label', filled.replace('## HOW IT WAS TESTED', '**HOW IT WAS TESTED**'), ['HOW IT WAS TESTED']);

// 6. A missing heading fails naming it.
expectFail('missing heading', filled.replace('## WHY\n\nThe ruling of 2026-10-14.\n', ''), ['WHY']);

// Every section at fault is named; an empty body names all four.
expectFail('empty body', '', ['WHAT CHANGED', 'WHY', 'HOW IT WAS TESTED', 'WHAT COULD BREAK']);
expectFail('null-ish body', '\r\n\r\n', ['WHAT CHANGED', 'WHY', 'HOW IT WAS TESTED', 'WHAT COULD BREAK']);

// Any level, any case, a colon; a lower heading inside a section is kept.
expectPass('levels and case', '# What changed:\nA.\n### Detail\nB.\n#### why\nC.\n## How it was tested\nD.\n###### WHAT COULD BREAK:\nE.\nDOCS OWED: the README\n');
// A same-level heading that is none of the four ends the section.
expectFail('other heading ends the section', filled.replace('The gate.', '## Notes\nNot the section.'), ['WHAT CHANGED']);
// A lower heading alone is not text.
expectFail('a lower heading alone', filled.replace('The gate.', '### Sub'), ['WHAT CHANGED']);
// A comment spanning lines around the only text hides it.
expectFail('multi-line comment', filled.replace('The gate.', '<!--\nThe gate.\n-->'), ['WHAT CHANGED']);

// The session link (issue 156): refused wherever it stands; the Generated line alone is not.
var LINK = 'https://claude.ai/code/session_01ABCDEFGHIJKLMNOPQRSTUVWX';
var footer = 'DOCS OWED: none\n';
var withGenerated = filled.replace(footer, footer + '\n\u{1F916} Generated with [Claude Code](https://claude.com/claude-code)\n\nCo-Authored-By: Claude <noreply@anthropic.com>\n');
expectPass('the Generated line alone', withGenerated);
function expectLinkFail(label, body) {
  var r = run(body);
  check(r.code === 1, label + ': exit ' + r.code + ', expected 1');
  check(/^pr-body: session link: .*claude\.ai\/code\/session/m.test(r.out), label + ': the output must name the session link\n' + r.out);
  check(named(r.out).length === 0, label + ': no section should be named\n' + r.out);
}
expectLinkFail('the session link after the footer', withGenerated.replace('Co-Authored-By', LINK + '\n\nCo-Authored-By'));
expectLinkFail('the session link inside a comment', filled.replace('The gate.', 'The gate. <!-- ' + LINK + ' -->'));
expectLinkFail('the session link in CRLF', withGenerated.replace('Co-Authored-By', LINK + '\n\nCo-Authored-By').replace(/\n/g, '\r\n'));
// A link and an empty section are both named.
(function () {
  var r = run(filled.replace('The ruling of 2026-10-14.', '').replace(footer, footer + LINK + '\n'));
  check(r.code === 1 && named(r.out).join('|') === 'WHY' && /^pr-body: session link:/m.test(r.out), 'link and empty section: both named\n' + r.out);
})();

// THE PUBLISH WALL (lpi-ops card 1201): the owner's words and a reader's answer only with
// the line naming his publish card. Every quote here is invented, so no real words of his
// ride in this file.
var PUB = 'Publish: lpi-ops #1201';
var DQ = String.fromCharCode(34);   // the quote mark, built so that no line here holds the shape tests/truth_pages_check.js refuses
var TEN = 'the board should open beside the draft every single time we run';      // 12 words
var NINE = 'the board should open beside the draft every time';                       // 9 words
var EXACT = 'the board should open beside the draft every single time';               // 10 words, the least the wall refuses
// The body's line 6 is the first line `at` adds; a refusal names the line it found, never another.
function at(body, line) { return filled.replace('The gate.', 'The gate.\n\n' + line); }
function withPub(body) { return PUB + '\n' + body; }
// No refusal carries three words in a row of an invented quote or answer: the words never leave the body.
var LEAKS = [TEN, EXACT, 'Part 1. Fixed.', 'The close asks for nothing.', 'The draft holds.', 'A copper bell rang twice.'];
function leaked(out) {
  var said = out.toLowerCase().replace(/[^a-z0-9]+/g, ' ');
  return LEAKS.some(function (q) {
    var w = q.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ');
    for (var k = 0; k + 3 <= w.length; k++) if (said.indexOf(' ' + w.slice(k, k + 3).join(' ') + ' ') >= 0) return true;
    return false;
  });
}
function expectWall(label, body, kind, line) {
  var r = run(body);
  check(r.code === 1, label + ': exit ' + r.code + ', expected 1\n' + r.out);
  check(new RegExp('^pr-body: publish wall: line ' + (line || 6) + ' ' + kind, 'm').test(r.out), label + ': the output must name the publish wall, line ' + (line || 6) + ', and ' + kind + '\n' + r.out);
  check(named(r.out).length === 0, label + ': no section should be named\n' + r.out);
  check(!leaked(' ' + r.out + ' '), label + ': the refusal must not echo the quoted words\n' + r.out);
  expectPass(label + ', with the publish line', withPub(body));
}
expectWall('his words in quotes', at(filled, 'The founder\'s words, 2026-12-13: ' + DQ + TEN + DQ + '.'), 'carries a quote');
expectWall('his words in curly quotes', at(filled, 'In his words: \u201c' + TEN + '\u201d'), 'carries a quote');
expectWall('the owner said', at(filled, 'The owner said "' + TEN + '" at the review.'), 'carries a quote');
expectWall('he typed, the quote after another quote', at(filled, 'He typed "go" and then "' + TEN + '".'), 'carries a quote');
expectWall('his words over a block quote', at(filled, 'His words, at the review:\n\n> ' + TEN), 'carries a quoted block');
expectWall('his words over a fence', at(filled, 'The founder wrote:\n```\n' + TEN + '\n```'), 'carries a quoted block');
expectWall('his words inside an HTML comment', at(filled, '<!-- the founder\'s words: ' + DQ + TEN + DQ + ' -->'), 'carries a quote');
expectWall('his first name said', at(filled, 'Israel said ' + DQ + TEN + DQ + ' at the review.'), 'carries a quote');
expectWall('his full name wrote', at(filled, 'Israel Hernandez wrote, in the card, ' + DQ + TEN + DQ + '.'), 'carries a quote');
expectWall('his first name\'s words', at(filled, 'Israel\u2019s line: ' + DQ + TEN + DQ), 'carries a quote');
expectWall('the founder\'s line', at(filled, 'The founder\'s line on the board: ' + DQ + TEN + DQ), 'carries a quote');
expectWall('his first name over a block quote', at(filled, 'Israel, at the review:\n\n> ' + TEN), 'carries a quoted block');
expectWall('a rating line', at(filled, 'RATING: 6/10\nThe close asks for nothing.'), 'is a rating line');
expectWall('a rating line in another case', at(filled, 'Rating: 8/10\nThe close asks for nothing.'), 'is a rating line');
expectWall('a rating line in a block quote', at(filled, '> RATING: 9/10\n> The close asks for nothing.'), 'is a rating line');
expectWall('a rating line in a fence, after a backtick', at(filled, '```\n`RATING: 8 / 10`\n```'), 'is a rating line', 7);
expectWall('a rating line on the second line of a block quote', at(filled, '> The read, as it came:\n> RATING: 5/10'), 'is a rating line', 7);
expectWall('a reader\'s head over an answer', at(filled, '> GROK READ 2477f02\n> The draft holds.'), 'opens a block with a reader\'s head');
expectWall('a reader\'s head over an answer, fenced', at(filled, '```\nASTRA READ 5591958b637accaf848b81bd90217529f386fc3e\nPart 1. Fixed.\n```'), 'opens a block with a reader\'s head');
// The outside read of e718a7e (lpi-ops card 1201): each shape below passed there.
expectWall('a quote of exactly ten words', at(filled, 'The founder\'s words: ' + DQ + EXACT + DQ + '.'), 'carries a quote');
expectWall('a block of exactly ten words', at(filled, 'The founder wrote:\n\n> ' + EXACT), 'carries a quoted block');
expectWall('his words in bold', at(filled, 'He wrote: **' + DQ + EXACT + DQ + '**'), 'carries a quote');
expectWall('his words in italics', at(filled, 'He wrote: _' + DQ + EXACT + DQ + '_'), 'carries a quote');
expectWall('his words after a dash', at(filled, 'The owner wrote\u2014' + DQ + EXACT + DQ), 'carries a quote');
expectWall('his words after a hyphen', at(filled, 'The owner wrote -' + DQ + EXACT + DQ), 'carries a quote');
expectWall('an abbreviation before his words', at(filled, 'The founder said on Dec. 8, ' + DQ + EXACT + DQ), 'carries a quote');
expectWall('an abbreviation before a name before his words', at(filled, 'The founder wrote to Dr. Ada Lee, ' + DQ + EXACT + DQ), 'carries a quote');
expectWall('a reader\'s answer in a fence inside a block quote', at(filled, '> ~~~text\n> ORBIT READ abc1234\n> A copper bell rang twice.\n> ~~~'), 'opens a block with a reader\'s head');
expectWall('a reader\'s answer in a fence lower in a block quote', at(filled, '> The read:\n> ~~~\n> ORBIT READ abc1234\n> A copper bell rang twice.\n> ~~~'), 'opens a block with a reader\'s head', 7);
expectWall('a reader\'s answer in a fence in a numbered list', at(filled, '1. ```\n   ORBIT READ abc1234\n   A copper bell rang twice.\n   ```'), 'opens a block with a reader\'s head');
expectWall('a reader\'s answer in a fence in a bullet list', at(filled, '- ~~~\n  ORBIT READ abc1234\n  A copper bell rang twice.\n  ~~~'), 'opens a block with a reader\'s head');
expectWall('a rating line after a number', at(filled, '1. RATING: 4/10\n2. The close asks for nothing.'), 'is a rating line');
expectWall('a rating line after a bullet', at(filled, '- RATING: 4/10'), 'is a rating line');
// The mailbox read of 28133a7 (lpi-ops card 625): each shape below passed there.
expectWall('a reader\'s answer in a block quote inside a list item', at(filled, '- > ORBIT READ abc1234\n  > A copper bell rang twice.'), 'opens a block with a reader\'s head');
expectWall('his words after emphasis on the attribution', at(filled, '_The founder_ said ' + DQ + EXACT + DQ), 'carries a quote');
expectWall('his words after bold on the attribution', at(filled, '__The owner__ wrote ' + DQ + EXACT + DQ), 'carries a quote');
// Where a fence closes (Fable's read of 46b17e9): a reader's answer after a closed fence is still read.
var ANSWER = '> ORBIT READ abc1234\n> A copper bell rang twice.';
expectWall('an answer after a fence closed flush', at(filled, '```\nx\n```\n\n' + ANSWER), 'opens a block with a reader\'s head', 10);
expectWall('an answer after a fence closed three spaces in', at(filled, '```\nx\n   ```\n\n' + ANSWER), 'opens a block with a reader\'s head', 10);
expectWall('an answer after a list item\'s fence closed at its column plus three', at(filled, '1. ```\n   x\n      ```\n\n' + ANSWER), 'opens a block with a reader\'s head', 10);
expectWall('an answer after a fence four spaces in under a numbered step', at(filled, '1. Run the check:\n\n    ```\n    node tests/run_all.js\n    ```\n\n2. Read the result.\n\n' + ANSWER), 'opens a block with a reader\'s head', 14);
expectPass('a marker four spaces in does not close a fence', at(filled, '```\n    ```\n' + ANSWER + '\n```'));
// After a marker in a code span that nothing closes, a real comment left open lower down is still found.
(function () {
  var r = run(at(filled, 'A hint opens with `<!--`.\nThe close.\n<!--'));
  check(r.code === 1 && /^pr-body: publish wall: line 8 opens an HTML comment that never closes/m.test(r.out), 'a comment left open after a code-span marker: refused naming line 8\n' + r.out);
})();
// An HTML comment that never closes hides the rest of the page and leaves it in the body: refused, with the publish line too.
(function () {
  var body = at(filled, 'The close.\n<!--\nRATING: 4/10');
  [body, withPub(body)].forEach(function (b, k) {
    var r = run(b);
    check(r.code === 1 && new RegExp('^pr-body: publish wall: line ' + (7 + k) + ' opens an HTML comment that never closes', 'm').test(r.out), 'an HTML comment left open' + (k ? ', with the publish line first' : '') + ': refused naming line ' + (7 + k) + '\n' + r.out);
  });
  expectPass('a comment marker in a code span', at(filled, 'A hint opens with `<!--`, and the template closes each one.'));
  expectPass('a comment marker in a fence', at(filled, '```html\n<!--\n```'));
})();
// What passes untouched: crew verdict lines, a head alone, short or unattributed quotes, a sentence end between.
expectPass('a crew verdict line', at(filled, 'CROSS-READ PASS d2fd429'));
expectPass('the crew\'s own reader over its read', at(filled, '> FABLE PASS ece21a61f198740259c742dbf049efef6f928a5a\n> No STOP.'));
expectPass('a reader\'s verdict line alone', at(filled, 'ASTRA PASS d2fd429'));
expectPass('a reader\'s verdict alone in a block quote', at(filled, '> ASTRA PASS d2fd429'));
expectPass('a quote of nine words', at(filled, 'The founder\'s words: ' + DQ + NINE + DQ + '.'));
expectPass('a long quote attributed to no one', at(filled, 'The packet says "' + TEN + '".'));
expectPass('a sentence end between', at(filled, 'The founder ruled. The packet says "' + TEN + '".'));
expectPass('a sentence end inside a closing quote', at(filled, 'He said ' + DQ + 'Yes.' + DQ + ' Ada added ' + DQ + EXACT + DQ));
expectPass('the crew\'s cross-read over its read', at(filled, '> CROSS-READ STOP d2fd429\n> Two holes, both cured.'));
expectPass('the crew\'s cross-read over its read, fenced', at(filled, '```\nCROSS-READ PASS d2fd429\nNo STOP.\n```'));
expectPass('the rating contract described', at(filled, 'A rated answer opens with `RATING: X/10` and the checker reads it.'));
expectPass('a block quote not under his words', at(filled, 'The skill reads:\n\n> ' + TEN));
// The publish line counts only as the body's first line, whole, with a card number, trailing spaces allowed.
(function () {
  var body = at(filled, 'The founder\'s words: ' + DQ + TEN + DQ + '.');
  expectPass('the publish line with trailing spaces', PUB + '  \n' + body);
  expectPass('the publish line in a CRLF body', withPub(body).replace(/\n/g, '\r\n'));
  ['\n' + PUB, ' ' + PUB, '    ' + PUB, '```\n' + PUB + '\n```', '<!-- ' + PUB + ' -->', '<!--\n' + PUB + '\n-->', '> ' + PUB, '- ' + PUB,
   'Publish: lpi-ops #0', 'Publish: lpi-ops #', 'Publish lpi-ops #1201', PUB + ' and more', 'Publish: other #1201', 'Publish:  lpi-ops #1201']
    .forEach(function (l) { var r = run(l + '\n' + body); check(r.code === 1 && /publish wall/.test(r.out), 'the first line ' + JSON.stringify(l) + ' must not count\n' + r.out); });
  var r = run(body.replace(footer, PUB + '\n\n' + footer));
  check(r.code === 1 && /publish wall/.test(r.out), 'the publish line lower in the body must not count\n' + r.out);
  var mod2 = require(SCRIPT);
  check(typeof mod2.publishProblems === 'function' && mod2.K === 10, 'the script exports publishProblems and K = 10, the run the crew\'s wall counts');
  // Linear on a long line: an attribution and an opening quote that never closes.
  if (typeof mod2.publishProblems !== 'function') return;
  var t0 = Date.now(); mod2.publishProblems('the founder said ' + '"a '.repeat(20000));
  check(Date.now() - t0 < 1000, 'publishProblems took ' + (Date.now() - t0) + ' ms on a 60,000-character line');
  // Many attributions before many short quotes: each attribution must not read the line again.
  [filled + 'he said '.repeat(1000) + '"x" '.repeat(1000), 'he said '.repeat(1000) + '"x" '.repeat(1000), 'he said \u201c'.repeat(4000) + '\u201d',
   '> ~~~a\n'.repeat(6000), '> he said:\n'.repeat(6000), 'he said:\n~~~a\n'.repeat(4000), '<!-<!-- -->-'.repeat(1000) + '\n' + '-->\n'.repeat(1000), '<!-'.repeat(20000) + '<!-- -->' + '--->'.repeat(20000)].forEach(function (b) {
    var t1 = Date.now(); mod2.publishProblems(b);
    check(Date.now() - t1 < 1000, 'publishProblems took ' + (Date.now() - t1) + ' ms on a body of ' + b.length + ' characters opening ' + JSON.stringify(b.slice(0, 16)));
  });
})();

// The shipped template.
var tpl = fs.readFileSync(path.join(ROOT, '.github', 'PULL_REQUEST_TEMPLATE.md'), 'utf8');
expectFail('the template unfilled', tpl, ['WHAT CHANGED', 'WHY', 'HOW IT WAS TESTED', 'WHAT COULD BREAK']);
var tplFilled = tpl.replace(/^(## [A-Z ]+)\n/gm, '$1\n\nOne line.\n');
expectPass('the template filled', tplFilled);
check(/^## WHAT CHANGED$[\s\S]*^## WHY$[\s\S]*^## HOW IT WAS TESTED$[\s\S]*^## WHAT COULD BREAK$/m.test(tpl), 'template: the four headings in order');
check(/^DOCS OWED: none\s*$/m.test(tpl), 'template: the footer line DOCS OWED: none');
check(tpl.split('\n')[0] === '<!-- SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0 -->', 'template: SPDX comment on line 1');

// The workflow.
var wf = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'pr-body.yml'), 'utf8');
check(/types:\s*\[opened,\s*edited,\s*reopened,\s*synchronize\]/.test(wf), 'workflow: the four pull_request types');
check(/^permissions:\s*\{\}\s*$/m.test(wf), 'workflow: permissions: {}');
var uses = wf.match(/uses:\s*\S+/g) || [];
check(uses.length > 0, 'workflow: at least one action');
uses.forEach(function (u) { check(/@[0-9a-f]{40}\s*$/.test(u), 'workflow: not pinned to a commit: ' + u); });
check(/node \.github\/scripts\/pr-body\.js/.test(wf), 'workflow: runs .github/scripts/pr-body.js');
check(/BODY:\s*\$\{\{\s*github\.event\.pull_request\.body\s*\}\}/.test(wf), 'workflow: the body comes in through the BODY variable');

// The usage line (issue 212).
var mod = require(SCRIPT);
var USAGE = mod.USAGE;
check(typeof USAGE === 'string' && /^pr-body: usage: /.test(USAGE) && USAGE.indexOf('\n') < 0, 'usage: the script exports USAGE, one line starting "pr-body: usage: " (got ' + JSON.stringify(USAGE) + ')');
check(!/all four sections carry text/.test(String(USAGE)), 'usage: the line must not hold the words of a pass');
function expectUsage(label, r) {
  check(r.code === 2, label + ': exit ' + r.code + (r.signal ? ' (stopped by ' + r.signal + ' after ' + CHILD_MS + ' ms: the script waited for input)' : '') + ', expected 2');
  check(r.out === '', label + ': standard output must be empty, got ' + JSON.stringify(r.out));
  check(typeof USAGE === 'string' && r.err === USAGE + '\n', label + ': standard error must be the usage line alone, got ' + JSON.stringify(r.err));
}
// --help wins over a body on the pipe: the body is not read, so neither a pass nor a
// section's name is printed.
expectUsage('--help beside a filled body', runArgs(['--help'], filled));
expectUsage('--help beside an empty body', runArgs(['--help'], ''));
expectUsage('--help after another argument', runArgs(['x', '--help'], filled));
// -h is no option: beside a body on the pipe the body is checked as before.
(function () {
  var r = runArgs(['-h'], filled);
  check(r.code === 0 && r.out === 'pr-body: all four sections carry text.\n' && r.err === '', '-h beside a filled body: the body is checked\n' + JSON.stringify(r));
})();
// A body cannot ask for the usage line: its text is never an argument.
(function () {
  var r = run('--help\n');
  check(r.code === 1 && named(r.out).length === 4 && r.err === '', 'a body whose text is --help: checked as a body\n' + JSON.stringify(r));
})();
// A pass and a failure print nothing on standard error.
check(run(filled).err === '', 'a filled body: nothing on standard error');
check(run('').err === '', 'an empty body: nothing on standard error');
// The decision itself, which the test can call with a terminal it does not have.
if (typeof mod.wantsUsage !== 'function') fail('usage: the script exports no wantsUsage(arguments, terminal)');
else {
  check(mod.wantsUsage([], true) === true, 'wantsUsage: a terminal on standard input, no argument: the usage line');
  check(mod.wantsUsage(['x'], true) === true, 'wantsUsage: a terminal, any argument: the usage line');
  check(mod.wantsUsage([], false) === false, 'wantsUsage: no terminal, no argument: the body is read');
  check(mod.wantsUsage(['--help'], false) === true, 'wantsUsage: --help with no terminal: the usage line');
  check(mod.wantsUsage(['-h'], false) === false, 'wantsUsage: -h is no option');
  check(mod.wantsUsage(['--helpful', 'help', '--HELP'], false) === false, 'wantsUsage: only the exact argument --help');
}
// The wiring: the one call of the decision, on the real arguments and the real descriptor.
var src = fs.readFileSync(SCRIPT, 'utf8');
check(src.split('wantsUsage(process.argv.slice(2), tty.isatty(0))').length === 2, 'source: one call wantsUsage(process.argv.slice(2), tty.isatty(0))');
check((src.match(/wantsUsage\(/g) || []).length === 2, 'source: wantsUsage is named twice with a bracket, its definition and its one call');
check(src.indexOf('process.env') < 0, 'source: the script reads no environment variable');
check(src.indexOf('process.stdin') < 0, 'source: the script never touches process.stdin (it would change how descriptor 0 reads)');

// --help with standard input a pipe that stays open and empty: the call of the issue. The
// child is stopped after CHILD_MS, so a script that waits fails here and the test ends.
var child = cp.spawn(process.execPath, [SCRIPT, '--help'], { stdio: ['pipe', 'pipe', 'pipe'], timeout: CHILD_MS });
var cout = '', cerr = '';
child.stdout.setEncoding('utf8'); child.stderr.setEncoding('utf8');
child.stdout.on('data', function (d) { cout += d; });
child.stderr.on('data', function (d) { cerr += d; });
child.stdin.on('error', function () {});
child.on('close', function (code, signal) {
  expectUsage('--help with standard input left open', { code: code, signal: signal, out: cout, err: cerr });
  child.stdin.destroy();
  if (failures) { console.log(failures + ' failure(s)'); process.exit(1); }
  console.log('pr_body_check: ok');
});
