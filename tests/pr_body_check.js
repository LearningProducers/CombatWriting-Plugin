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
