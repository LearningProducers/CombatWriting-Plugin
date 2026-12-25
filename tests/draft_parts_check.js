// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// draft_parts_check.js: THE LABELED DRAFT (Part 79, issue 116, 2026-10-28). lib.draftParts measures
// a draft into greeting, opening sentence, body and closer by position, and draftPartsLines
// renders them with the first words only, so a task that says "opening line" lands on one
// sentence for every seat and never on the greeting.
//
// What it pins, on invented texts:
//   - A four-block email with a bare link last: greeting paragraph 1; opening paragraph 2
//     sentence 1; body paragraph 2 from sentence 2; closer paragraphs 3 to 4 (the link folded
//     into the block before it).
//   - "Hi Dana," and "Dear Dr. Smith:" are greetings; a first line that is a sentence is not.
//   - A one-paragraph email of three sentences: no greeting; opening sentence 1; body sentence 2;
//     closer sentence 3 of paragraph 1.
//   - A draft of one sentence: opening only, no body, no closer.
//   - A blog post with no greeting and two paragraphs: opening paragraph 1; closer paragraph 2.
//   - The run of 2026-10-28: a greeting, one paragraph of three sentences, a bare link: the closer
//     is the paragraph's last sentence with the link, the body the sentence between.
//   - An address inside the opening sentence does not end it.
//   - The rendered lines name parts by position and carry at most eight words of each, with an
//     ellipsis when the sentence runs longer; an empty draft renders every part as none.
//   - A title before a name ends no sentence: a draft that opens "Ms. Rivera approved the grant." has that whole
//     sentence for its opening, never "Ms.", and the parts number the sentences as the counts count them; a sentence
//     that closes on another short form ("at 5 p.m.") ends there as before; the packet the real scripts build says
//     so (new-run.js and packet.js, run as child processes).
//
// Run from the repo root:   node tests/draft_parts_check.js
// Exit 0 on pass; exit 1 on any failure.

var path=require('path');
var lib=require(path.join(__dirname,'..','plugins','combat-writing','scripts','lib.js'));
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function J(x){ return JSON.stringify(x); }

var email='Dana,\n\nYour Draft Studio page says AI assistance, human direction: faster with AI in the loop. With no rep on the line, the page carries every objection alone.\n\nCombat Writing runs a draft through rival AI models. Put the next launch post through it:\n\nhttps://example.invalid/cw\n';
var p=lib.draftParts(email);
check(p.greeting&&p.greeting.paragraph===1&&p.greeting.text==='Dana,','email: greeting: '+J(p.greeting));
check(p.opening&&p.opening.paragraph===2&&p.opening.sentence===1&&p.opening.words==='Your Draft Studio page says AI assistance, human …','email: opening: '+J(p.opening));
check(p.body&&p.body.paragraph_from===2&&p.body.sentence_from===2&&p.body.paragraph_to===2,'email: body: '+J(p.body));
check(p.closer&&p.closer.paragraph_from===3&&p.closer.paragraph_to===4&&p.closer.words==='Combat Writing runs a draft through rival AI …','email: closer folds the bare link into the block before it: '+J(p.closer));
var lines=lib.draftPartsLines(p);
check(lines[0]===lib.PARTS_HEADING+':'&&lines[1]==='- GREETING: paragraph 1, "Dana,"'&&lines[2]==='- OPENING SENTENCE: paragraph 2, sentence 1, beginning "Your Draft Studio page says AI assistance, human …"'&&lines[3]==='- BODY: paragraph 2 from sentence 2 through paragraph 2'&&lines[4]==='- CLOSER: paragraphs 3 to 4, beginning "Combat Writing runs a draft through rival AI …"','email: rendered lines: '+J(lines));

check(lib.draftParts('Hi Dana,\n\nOne line.\n\nTwo.\n').greeting.text==='Hi Dana,','"Hi Dana," is a greeting');
check(lib.draftParts('Dear Dr. Smith:\n\nOne line.\n\nTwo.\n').greeting.text==='Dear Dr. Smith:','"Dear Dr. Smith:" is a greeting');
check(lib.draftParts('Your page says a lot.\n\nTwo.\n').greeting===null,'a first line that is a sentence is not a greeting');
check(lib.draftParts('This is a long first line that goes on and on,\n\nTwo.\n').greeting===null,'a long first line ending in a comma is not a greeting');

var one=lib.draftParts('Your page promises privacy. The first reader will hunt for the breach. Run the next one through Combat Writing.\n');
check(one.greeting===null&&one.opening.paragraph===1&&one.opening.sentence===1&&one.opening.words==='Your page promises privacy.','one paragraph: opening: '+J(one.opening));
check(one.body&&one.body.paragraph_from===1&&one.body.sentence_from===2&&one.body.sentence_to===2,'one paragraph: body is sentence 2: '+J(one.body));
check(one.closer&&one.closer.paragraph_from===1&&one.closer.sentence===3&&one.closer.words==='Run the next one through Combat Writing.','one paragraph: closer is sentence 3: '+J(one.closer));
var oneLines=lib.draftPartsLines(one);
check(oneLines[3]==='- BODY: paragraph 1 from sentence 2 through paragraph 1 sentence 2'&&oneLines[4]==='- CLOSER: paragraph 1, sentence 3, beginning "Run the next one through Combat Writing."','one paragraph: rendered: '+J(oneLines));

var single=lib.draftParts('Only one sentence here.\n');
check(single.opening&&single.opening.words==='Only one sentence here.'&&single.body===null&&single.closer===null,'one sentence: opening only: '+J(single));
check(lib.draftPartsLines(single)[3]==='- BODY: none (the opening sentence runs straight into the closer)'&&lib.draftPartsLines(single)[4]==='- CLOSER: none','one sentence: rendered none lines: '+J(lib.draftPartsLines(single)));

var blog=lib.draftParts('Agents read more than people now. That changes who the reader is.\n\nSo the method has to be text an agent can read.\n');
check(blog.greeting===null&&blog.opening.paragraph===1&&blog.closer.paragraph_from===2&&blog.closer.paragraph_to===2&&blog.body&&blog.body.paragraph_from===1&&blog.body.sentence_from===2,'blog: no greeting, opening paragraph 1, body sentence 2, closer paragraph 2: '+J(blog));

var linked=lib.draftParts('See https://example.invalid/a.b for the page that says it. Then the rest.\n\nClose.\n');
check(linked.opening.words==='See https://example.invalid/a.b for the page that says it.','an address inside the opening sentence does not end it: '+J(linked.opening));

var real='Dana,\n\nYour Draft Studio page says AI assistance, human direction. Combat Writing runs a draft through rival AI models and a judge. Put the next launch post through it:\n\nhttps://example.invalid/cw\n';
var rp=lib.draftParts(real);
check(rp.greeting&&rp.greeting.text==='Dana,'&&rp.opening.paragraph===2&&rp.opening.sentence===1,'the run of 2026-10-28: greeting and opening: '+J(rp));
check(rp.body&&rp.body.paragraph_from===2&&rp.body.sentence_from===2&&rp.body.sentence_to===2,'the run of 2026-10-28: body is the middle sentence: '+J(rp.body));
check(rp.closer&&rp.closer.paragraph_from===2&&rp.closer.sentence===3&&rp.closer.paragraph_to===3&&rp.closer.words==='Put the next launch post through it:','the run of 2026-10-28: closer is the call to action with the link: '+J(rp.closer));
check(lib.draftPartsLines(rp)[4]==='- CLOSER: paragraph 2 from sentence 3 through paragraph 3, beginning "Put the next launch post through it:"','the run of 2026-10-28: rendered closer: '+lib.draftPartsLines(rp)[4]);
var empty=lib.draftParts('');
check(empty.greeting===null&&empty.opening===null&&empty.body===null&&empty.closer===null,'empty: every part null');
check(lib.draftPartsLines(empty).slice(1).every(function(l){return /: none/.test(l);}),'empty: every rendered part none');
check(lib.draftParts('Dana,\n').opening===null&&lib.draftParts('Dana,\n').greeting.text==='Dana,','greeting only: greeting found, no opening');
check(typeof lib.PARTS_LINE==='string'&&/OPENING SENTENCE/.test(lib.PARTS_LINE)&&/never the greeting/.test(lib.PARTS_LINE),'PARTS_LINE names the opening sentence and bars the greeting');

// A title before a name ends no sentence, in the parts as in the counts.
var ms=lib.draftParts('Ms. Rivera approved the grant.\n');
check(ms.opening.words==='Ms. Rivera approved the grant.'&&ms.body===null&&ms.closer===null,'a title opens the draft: the opening is the whole sentence, with no closer cut out of it: '+J(ms));
check(lib.draftParts('Dr. Lee will call.\n').opening.words==='Dr. Lee will call.'&&lib.draftParts('Dr. Lee will call.\n').closer===null,'"Dr. Lee will call." is one sentence');
var ms3=lib.draftParts('Hi Sam,\n\nMs. Rivera approved the grant. We start Monday.\n\nCan you call today?\n');
check(ms3.greeting.text==='Hi Sam,'&&ms3.opening.paragraph===2&&ms3.opening.words==='Ms. Rivera approved the grant.'&&ms3.body.paragraph_from===2&&ms3.body.sentence_from===2&&ms3.closer.paragraph_from===3,'a title in a normal email: '+J(ms3));
var ms1=lib.draftParts('We met in May. Then Dr. Lee and Mrs. Diaz signed. Please call Ms. Rivera at the office today.\n');
check(ms1.opening.words==='We met in May.'&&ms1.body.sentence_from===2&&ms1.body.sentence_to===2&&ms1.closer.sentence===3&&ms1.closer.words==='Please call Ms. Rivera at the office today.','titles inside later sentences: three sentences, as the counts say: '+J(ms1));
check(lib.draftFacts('We met in May. Then Dr. Lee and Mrs. Diaz signed. Please call Ms. Rivera at the office today.\n').sentences===3,'the counts number the same three');
var pm=lib.draftParts('We meet at 5 p.m. Bring the contract.\n');
check(pm.opening.words==='We meet at 5 p.m.'&&pm.closer.sentence===2&&pm.closer.words==='Bring the contract.','a sentence that closes on another short form ends there, as before: '+J(pm));
var cta=lib.draftParts('Sam,\n\nMs. Rivera approved it. See No. 5 on the list. Ask Dr. Lee here:\n\nhttps://example.invalid/cw\n');
check(cta.opening.words==='Ms. Rivera approved it.'&&cta.body.sentence_from===2&&cta.body.sentence_to===2&&cta.closer.sentence===3&&cta.closer.words==='Ask Dr. Lee here:','a call to action after short forms is sentence 3: '+J(cta));
var wrapped=lib.draftParts('Ask Ms.\nRivera today.\n');
check(wrapped.opening.words==='Ask Ms.'&&wrapped.closer.sentence===2,'a stop at the end of a line ends its sentence as before, a title\'s too: '+J(wrapped));
check(lib.draftParts('It was. Then it rained.\n').opening.words==='It was.'&&lib.draftParts('Ask him. "Really?" she said. Yes!\n').closer.sentence===4,'a true end before a capital, and a stop before a closing quote, are as they were');
// The packet the real scripts build.
var fs=require('fs'), os=require('os'), cp=require('child_process'), scripts=path.join(__dirname,'..','plugins','combat-writing','scripts');
var proj=fs.mkdtempSync(path.join(os.tmpdir(),'cw-parts-'));
function node(s,args){ return cp.spawnSync(process.execPath,[path.join(scripts,s)].concat(args),{cwd:proj,encoding:'utf8'}); }
fs.writeFileSync(path.join(proj,'draft.md'),'Ms. Rivera approved the grant.\n');
var nr=node('new-run.js',['--draft','draft.md','--name','title','--model','Test Model 1.0','--readers','1','--no-brief']);
check(nr.status===0,'new-run: '+nr.stderr);
var run=nr.stdout.trim().split('\n').pop(), pk=node('packet.js',['--run',run,'--round','01-sparring','--seat','seat-1','--session-model','Test Model 1.0']);
check(pk.status===0,'packet: '+pk.stderr);
var packet=pk.status===0?fs.readFileSync(path.join(run,'rounds','01-sparring','seat-1.packet.md'),'utf8'):'';
check(packet.indexOf('- OPENING SENTENCE: paragraph 1, sentence 1, beginning "Ms. Rivera approved the grant."')>=0&&packet.indexOf('- CLOSER: none')>=0&&packet.indexOf('beginning "Ms."')<0,'the packet names the whole sentence as the opening');
check(packet.indexOf(' · about 1 sentence (the rule may miscount abbreviations or decimals) · ')>=0&&!/ 2 sentences/.test(packet),'the packet counts one sentence, as about');
fs.rmSync(proj,{recursive:true,force:true});

if(failures.length){ console.log('draft_parts_check: '+failures.length+' failure(s), '+(passes+failures.length)+' checks'); failures.forEach(function(f){console.log('  FAIL '+f);}); }
else console.log('draft_parts_check: all passed, '+passes+' checks');
process.exit(failures.length?1:0);
