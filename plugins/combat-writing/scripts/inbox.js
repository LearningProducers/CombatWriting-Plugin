// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// inbox.js: the step before the first inbox write of a command that takes a paste.
//
//   node inbox.js --slug <slug> [--root <dir>]
//
// The host runs it before it writes anything to <project>/combat-writing/inbox/. It does four
// things and nothing else: it makes the inbox folder; inside a git repository it writes the
// ignore file, combat-writing/.gitignore, when none is there (lib.writeGitignore, never over a
// file already there), so the paste is out of git from its first byte; it finds the slug the host
// writes under, the one asked for when no inbox file starts with it, else the first of <slug>-2,
// <slug>-3, ... that none does, so a paste never lands on an earlier one's files; and it holds that
// slug before it prints it.
//
// THE HOLD: one empty file, <slug>.held, made only where none stands (the 'wx' flag, one act of the
// file system), so of two calls that both found a slug free one gets it and the other goes on to
// the next. It is no .md file, so it is no draft, and the host's own files have other names. Nothing
// removes it: a hold taken away by its age could be a newer call's. The most that stays is one empty
// file for each call, and a call no paste followed keeps its name from being given again.
//
// Output: `Slug: <slug>` on the first line; when it wrote the ignore file, the line that says so
// (lib.GITIGNORE_LINE) after it. It reads no file of the inbox, starts nothing and logs nothing.

var fs=require('fs'), path=require('path');
var lib=require('./lib.js');
var args=lib.parseArgs(process.argv.slice(2));
var SLUG=/^[a-z0-9-]{1,40}$/;
if(typeof args.slug!=='string'||!SLUG.test(args.slug))lib.die('usage: --slug <lower case letters, digits and dashes, 40 at most> [--root <dir>]');
var root=lib.refuseFileRoot(args.root&&args.root!==true?path.resolve(args.root):process.cwd());
lib.plainProject(root);
var inbox=path.join(root,'combat-writing','inbox');
fs.mkdirSync(inbox,{recursive:true});
var ignore=lib.writeGitignore(root);
var names=fs.readdirSync(inbox);
function hold(s){
  if(names.some(function(n){ return n.indexOf(s+'.')===0; }))return false;
  try{ fs.closeSync(fs.openSync(path.join(inbox,s+'.held'),'wx')); return true; }
  catch(e){ if(e&&e.code==='EEXIST')return false; lib.die('no name could be held in '+inbox+': '+(e&&e.message)); }
}
var slug=args.slug;
for(var n=2;!hold(slug);n++){ var tail='-'+n; slug=args.slug.slice(0,40-tail.length).replace(/-+$/,'')+tail; }
var out=['Slug: '+slug];
if(ignore.state==='written')out.push(lib.GITIGNORE_LINE);
process.stdout.write(out.join('\n')+'\n');
