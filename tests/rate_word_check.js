// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// rate_word_check.js: code reads the word `rate` from the command's own option words, never from the draft.
//
// `rate` is a common word. Read by the host "anywhere in the arguments", a draft that says "our response rate
// doubled" turned on a rating. Now the host writes the arguments whole to an inbox file and passes it as --args;
// lib.rateAsked reads `rate` only among the mode words that open the arguments' first line, and only when that line
// ends there, goes on with a keyword, or goes on with one path alone. Inside a draft, a brief, a reader, a question
// or a seat line the word is text. --rate stays for the person's own words asking for a rating. `rerate` in battle
// is untouched: it still counts anywhere in the line.
//
// What it pins:
//   - lib.rateAsked: true for `rate`, `cold rate`, `debate RATE`, `rate` before a keyword (`question:`, `brief:`,
//     `brief <name>:`, `seat-2:`, a dashed keyword) or one path, and on its own first line over a pasted draft;
//     false for the word in a draft's first line, in a question, in a brief, on a later line, as `rate:` or with a
//     draft on the same line. Fast on a long line of spaces.
//   - packet.js --args: a draft holding the word builds a critique packet; `rate` among the option words builds a
//     rating packet; a --args file that is not there is refused; --rate alone still asks.
//   - announce.js: reads --rate as packet.js does, and --args the same way, so the forming line says rerate on a
//     rated round and nothing on an unrated one.
//
// Run from the repository root: node tests/rate_word_check.js. Exit 0 on pass, 1 on any failure, one line per failure.
'use strict';
var fs=require('fs'), path=require('path'), os=require('os'), cp=require('child_process');
var root=path.join(__dirname,'..'), scripts=path.join(root,'plugins','combat-writing','scripts');
var lib=require(path.join(scripts,'lib.js'));
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function read(p){ return fs.readFileSync(p,'utf8'); }
var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-rate-'));
function node(script,args){ return cp.spawnSync(process.execPath,[path.join(scripts,script)].concat(args),{cwd:proj,encoding:'utf8'}); }
function logOf(run){ return read(path.join(run,'log.jsonl')).trim().split('\n').map(function(l){ return JSON.parse(l); }); }
function packetLine(run,round,seat){ return logOf(run).filter(function(e){ return e.event==='packet.built'&&e.round===round&&e.seat===seat; }).pop(); }

// 1. The reader.
check(typeof lib.rateAsked==='function','lib exports rateAsked');
var asks=typeof lib.rateAsked==='function'?lib.rateAsked:function(){ return null; };
var YES=['rate','RATE','Rate','cold rate','debate rate','rate debate','rate question: is the opening clear?','rate brief: I sell bread.',
  'rate brief cold-email: rules','rate brief update cold-email: one more','rate seat-2: you first','rate -brief: dashed','rate brief- a dash',
  'rate update brief: one more','rate seat 2: you first','rate fq: is it clear?','rate sparring:','rate reader: Dana','rate ./drafts/letter.md','rate letter.md','rate\nHi Dana,\n\nOur response rate doubled.\n','\n\nrate\nHi Dana,\n','  rate  \nHi Dana,'];
var NO=['','Our response rate doubled this year.','Hi Dana,\nOur response rate doubled.','question: is the rate table clear?',
  'brief: rate every claim.','cold\nrate','rate: 10/10','rate this 10/10','Rate cuts are coming, Dana.','debate rate cuts now',
  'rate Hi Dana, I run a bakery.','seat-2: rate it','sparring:\nrate this draft','rated','rates','berate','Rate update: Q3 numbers','rate Hi Dana: I run a bakery.','Rate note - read this','rate qwen-test'];
YES.forEach(function(t){ check(asks(t)===true,'rateAsked must read a rating in '+JSON.stringify(t)); });
NO.forEach(function(t){ check(asks(t)===false,'rateAsked must read no rating in '+JSON.stringify(t)); });
var t0=Date.now(); asks('rate '+new Array(200001).join(' ')+'x'); asks('rate'+new Array(100001).join(' a')+':');
check(Date.now()-t0<1000,'rateAsked must be fast on a long line (took '+(Date.now()-t0)+' ms)');

// 2. packet.js --args.
fs.writeFileSync(path.join(proj,'draft.md'),'Hi Dana,\n\nOur response rate doubled this year.\n');
var run=node('new-run.js',['--readers','1','--draft','draft.md','--name','rate-word','--model','Test Model']).stdout.trim();
fs.writeFileSync(path.join(proj,'in-draft.paste.md'),'Hi Dana,\n\nOur response rate doubled this year.\n');
fs.writeFileSync(path.join(proj,'option.paste.md'),'rate\nHi Dana,\n\nOur response rate doubled this year.\n');
var r1=node('packet.js',['--run',run,'--round','01-sparring','--seat','seat-1','--args','in-draft.paste.md']);
var e1=packetLine(run,'01-sparring','seat-1');
check(r1.status===0&&!!e1&&e1.contract==='critique','packet.js --args: a draft holding "rate" builds a critique packet (exit '+r1.status+', '+(e1&&e1.contract)+')');
var r2=node('packet.js',['--run',run,'--round','01-sparring','--seat','seat-1','--args','option.paste.md']);
var e2=packetLine(run,'01-sparring','seat-1');
check(r2.status===0&&!!e2&&e2.contract==='rating','packet.js --args: `rate` among the option words builds a rating packet ('+(e2&&e2.contract)+')');
var r3=node('packet.js',['--run',run,'--round','01-sparring','--seat','seat-1','--args','missing.paste.md']);
check(r3.status!==0&&/--args/.test(r3.stderr),'packet.js --args: a file that is not there is refused');
var r4=node('packet.js',['--run',run,'--round','01-sparring','--seat','seat-1','--rate']);
var e4=packetLine(run,'01-sparring','seat-1');
check(r4.status===0&&!!e4&&e4.contract==='rating','packet.js --rate alone still asks for a rating');

// 3. announce.js reads --rate and --args as packet.js does.
function forming(extra){ var r=node('announce.js',['--run',run,'--round','01-sparring','--kind','plain','--to','seat-1'].concat(extra)); return {status:r.status,out:r.stdout.trim()}; }
var a1=forming(['--rate']), a2=forming(['--args','option.paste.md']), a3=forming(['--args','in-draft.paste.md']), a4=forming([]);
check(a1.status===0&&/, rerate$/.test(a1.out),'announce.js --rate: the forming line says rerate ('+a1.out+')');
check(a2.status===0&&/, rerate$/.test(a2.out),'announce.js --args with `rate` among the option words: the forming line says rerate ('+a2.out+')');
check(a3.status===0&&!/rerate/.test(a3.out),'announce.js --args with "rate" in the draft alone: no rerate ('+a3.out+')');
check(a4.status===0&&!/rerate/.test(a4.out),'announce.js with no flag: no rerate ('+a4.out+')');

// 4. The words the host reads say the same.
var spar=read(path.join(root,'plugins','combat-writing','skills','sparring','SKILL.md'));
check(!/anywhere in the (arguments|line)/.test(spar.split('\n').filter(function(l){ return /`rate`/.test(l); }).join('\n')),'skills/sparring: `rate` is no longer read anywhere in the arguments');
check(/--args/.test(spar),'skills/sparring: the host passes the arguments file as --args');
var map=read(path.join(root,'docs','plugin-map.md'));
var row=(/^\| `rate` \|[^\n]*/m.exec(map)||[''])[0];
check(!!row&&!/anywhere in the line/.test(row),'docs/plugin-map.md: the `rate` row no longer says anywhere in the line ('+row.slice(0,80)+')');

if(failures.length){ failures.forEach(function(f){ console.log('FAIL '+f); }); console.log('rate_word_check: '+failures.length+' failed, '+passes+' passed'); process.exit(1); }
console.log('rate_word_check: all passed, '+passes+' checks');
