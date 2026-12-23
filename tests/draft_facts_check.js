// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// draft_facts_check.js: the draft's counts measured by code (2026-10-15, Part 22): lib.draftFacts
// gives words, lines (non-blank) and paragraphs (blank-line separated blocks); draftFactsLine
// prints them; oneLineWarning fires only for a draft of more than 60 words on one line.
//
// What it pins, on invented texts:
//   - One line of 80 words: 1 paragraph, 1 line, the warning.
//   - Three blank-line paragraphs: 3 paragraphs, 3 lines, no warning.
//   - Single newlines without blank lines: 1 paragraph, 4 lines, no warning (the breaks are there).
//   - CRLF, a BOM, trailing blank lines and leading spaces do not change the counts.
//   - An empty text: all zeros.
//   - The line's wording and its plurals.
//   - Part 21: sentences by the stated rule, exact when no abbreviation or decimal is present and
//     "about" otherwise; em and en dashes and double hyphens; each link by paragraph, line,
//     alone-on-its-line, last-in-draft and in-sentence, never its address; the full line's wording.
//   - A TITLE BEFORE A NAME ENDS NO SENTENCE: "Ms. Rivera approved the grant." is one sentence. Inside a line the rule
//     passes over the stop of a title the code lists (Mr., Mrs., Ms., Mx., Mt., Dr., Drs.), whatever word follows it, and
//     of a short form it lists before a number ("No. 5", "Dec. 5"), and no other: a count it passed a stop over prints as
//     "about", the two shapes it counts one low among them ("I asked the Dr. Then I left."). Every other
//     short form ends a sentence as before ("at 5 p.m. Bring it.", "posts, etc. Then we ship."), and so does a stop at the
//     end of a line. Sixty-four pairs written by a reader outside the build, each two sentences on one line with the
//     first closing on a short form, count two; four of them the rule miscounted before this and may not count worse.
//     The end of a word is no form when a combining mark stands before it (an accent written apart).
//
// Run from the repo root:   node tests/draft_facts_check.js
// Exit 0 on pass; exit 1 on any failure.

var path=require('path');
var lib=require(path.join(__dirname,'..','plugins','combat-writing','scripts','lib.js'));
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function same(a,b){ return JSON.stringify(a)===JSON.stringify(b); }
function three(f){ return {words:f.words,lines:f.lines,paragraphs:f.paragraphs}; }

var one=new Array(81).join('word ').trim()+'\n';
var f1=lib.draftFacts(one);
check(same(three(f1),{words:80,lines:1,paragraphs:1}),'one line: '+JSON.stringify(f1));
check(lib.oneLineWarning(f1)==='The draft arrived as one line of 80 words; if it had paragraph breaks, paste it again.','one line: the warning is missing or worded differently: '+lib.oneLineWarning(f1));
check(lib.draftFactsLine(f1)==='80 words · 1 paragraph · 1 line','one line: the line reads '+lib.draftFactsLine(f1));

var threePara='Dear board,\n\nBuy the company. It is cheap.\n\nYours.\n';
var f3=lib.draftFacts(threePara);
check(same(three(f3),{words:9,lines:3,paragraphs:3})&&lib.oneLineWarning(f3)===null,'three paragraphs: '+JSON.stringify(f3));
check(lib.draftFactsLine(f3)==='9 words · 3 paragraphs · 3 lines','three paragraphs: the line reads '+lib.draftFactsLine(f3));

var soft='Dear board,\nBuy the company.\nIt is cheap.\nYours.\n';
var fs_=lib.draftFacts(soft);
check(same(three(fs_),{words:9,lines:4,paragraphs:1})&&lib.oneLineWarning(fs_)===null,'single newlines: '+JSON.stringify(fs_));

var messy='\uFEFF  Dear board,\r\n\r\n   Buy the company.\r\n\r\n\r\n\r\nYours.\r\n\r\n\r\n';
check(same(three(lib.draftFacts(messy)),{words:6,lines:3,paragraphs:3}),'CRLF, BOM and blank runs: '+JSON.stringify(lib.draftFacts(messy)));
check(same(three(lib.draftFacts('')),{words:0,lines:0,paragraphs:0})&&lib.oneLineWarning(lib.draftFacts(''))===null,'empty text: '+JSON.stringify(lib.draftFacts('')));
check(lib.draftFactsLine({words:1,paragraphs:1,lines:1})==='1 word · 1 paragraph · 1 line','singulars wrong');
var short=lib.draftFacts(new Array(61).join('word ').trim());
check(short.words===60&&lib.oneLineWarning(short)===null&&lib.ONE_LINE_WORDS===60,'a one-line draft of 60 words gets no warning; 61 does: '+JSON.stringify(short));
check(lib.oneLineWarning(lib.draftFacts(new Array(62).join('word ').trim()))!==null,'a one-line draft of 61 words should warn');


// Part 21: sentences by the stated rule, exact or about; dashes; each link by position, never its address.
var email='Hi,\nThe doc you wrote is read by people. What was obvious to you is where a new hire loses the thread, and you cannot see where. It puts a doc in front of models that attack it. Run that doc through it.\nhttps://example.invalid/x\n';
var fe=lib.draftFacts(email);
check(fe.sentences===4&&fe.sentences_exact===true&&fe.em_dashes===0&&fe.en_dashes===0&&fe.double_hyphens===0,'email: 4 exact sentences and no dash: '+JSON.stringify(fe));
check(fe.links.length===1&&same(fe.links[0],{paragraph:1,line:3,alone_on_line:true,last_in_draft:true,in_sentence:false}),'email: one link alone on the last line: '+JSON.stringify(fe.links));
var full=lib.draftFactsFull(fe);
check(full==='44 words · 1 paragraph · 3 lines · 4 sentences · 0 em dashes, 0 en dashes, 0 double hyphens · 1 link: link 1 in paragraph 1, line 3, alone on its line, the last thing in the draft','email: the full line reads '+full);
check(full.indexOf('example.invalid')<0,'email: the address must never be in the facts');
var abbr='Dr. Smith paid 3.5 million. See e.g. the U.S. data at https://example.invalid/a. Done!\n\nNext — and this — is it -- really?\n';
var fa=lib.draftFacts(abbr);
check(fa.sentences_exact===false&&fa.em_dashes===2&&fa.en_dashes===0&&fa.double_hyphens===1,'abbreviations: the count is about, two em dashes, one double hyphen: '+JSON.stringify(fa));
check(/about \d+ sentences \(the rule may miscount abbreviations or decimals\)/.test(lib.draftFactsFull(fa)),'abbreviations: the full line should say about');
check(fa.links.length===1&&fa.links[0].alone_on_line===false&&fa.links[0].in_sentence===true&&fa.links[0].last_in_draft===false&&fa.links[0].paragraph===1,'abbreviations: the link sits inside a sentence in paragraph 1: '+JSON.stringify(fa.links));
var enDash='Pages 3–5 cover it. A link inside: see https://example.invalid/b and then more.\n\nLast line. https://example.invalid/c\n';
var fn=lib.draftFacts(enDash);
check(fn.en_dashes===1&&fn.em_dashes===0&&fn.sentences===3&&fn.sentences_exact===true,'en dash: one en dash, three exact sentences: '+JSON.stringify(fn));
check(fn.links.length===2&&fn.links[0].in_sentence===true&&fn.links[0].alone_on_line===false&&fn.links[1].alone_on_line===false&&fn.links[1].last_in_draft===true&&fn.links[1].paragraph===2&&fn.links[1].line===2,'en dash: two links, the second last in the draft but not alone on its line: '+JSON.stringify(fn.links));
check(lib.draftFacts('One line no end\n').sentences===0&&/0 sentences · /.test(lib.draftFactsFull(lib.draftFacts('One line no end\n')))&&/ · no link$/.test(lib.draftFactsFull(lib.draftFacts('One line no end\n'))),'no end mark: zero sentences, no link');
check(lib.draftFacts('Ask him. "Really?" she said. Yes!\n').sentences===4,'an end mark before a closing quote counts, by the stated rule');
check(lib.FACTS_HEADING==='Measured by code (facts, not a judgment)','the heading changed');
// Item 12 (Astra's report of 2026-12-13, on the Fable read of 10d4ea3): an address takes no closing point and keeps a
// balanced pair of parentheses, so "We won. See https://example.org. Call today." is three sentences, and an address
// ending "_(Chicago)" keeps it.
var f12=lib.draftFacts('We won. See https://example.org. Call today.\n');
check(f12.sentences===3&&f12.links.length===1&&f12.links[0].in_sentence===true,'item 12: an address before a closing point leaves the point to the sentence, 3 sentences; got '+JSON.stringify(f12));
var u12=function(t){var m=new RegExp(lib.URL_RE.source,'i').exec(t);return m?m[0]:null;};
check(u12('see https://example.org/wiki/Workshop_(Chicago) today')==='https://example.org/wiki/Workshop_(Chicago)','item 12: a balanced pair of parentheses stays in the address; got '+u12('see https://example.org/wiki/Workshop_(Chicago) today'));
check(u12('(see https://example.org/a)')==='https://example.org/a'&&u12('Go to www.example.org/b, then call.')==='www.example.org/b'&&u12('https://example.org/x?y=1!')==='https://example.org/x?y=1','item 12: an unbalanced closing parenthesis and a closing comma or mark stay out of the address');

// A title before a name ends no sentence. The first two are the drafts a reviewer measured as two sentences.
function count(t){ var f=lib.draftFacts(t); return f.sentences+(f.sentences_exact?' exact':' about'); }
[['Ms. Rivera approved the grant.\n','1 about'],['Dr. Lee will call.\n','1 about'],['The grant was approved. Rivera will call.\n','2 exact'],
 ['Hi Sam,\n\nMs. Rivera approved the grant. We start Monday.\n\nCan you call today?\n','3 about'],['Dear Dr. Lee,\n\nThe grant was approved.\n','1 about'],
 ['We wrote to Mr. Lee and Mrs. Diaz. Both said yes.\n','2 about'],['Mx. Reed and Drs. Hale and Diaz climbed Mt. Hood.\n','1 about'],['He met "Dr." Diaz and (Ms.) Reed today.\n','1 about'],
 ['See No. 5 on the list.\n','1 about'],['It is due on Dec. 5 with the rest.\n','1 about'],['See Fig. 3 and pp. 12 to 14.\n','1 about'],
 ['Ask Ms.\nRivera today.\n','2 about'],['See Dr.  Lee (the dean.) Then go.\n','2 about'],['Go to www.example.invalid/a. Then ask Ms. Lee.\n','2 about'],
 // The cost that is left: a title with no name after it, and a numbered form before a sentence that opens with a number, are passed over; the count says "about", never a number as a fact.
 ['I asked the Dr. Then I left.\n','1 about'],['We closed in Dec. 5 firms signed.\n','1 about'],
 // Every other short form ends a sentence, as it did: a time, a company, a rank, a letter.
 ['We meet at 5 p.m. Bring the contract.\n','2 exact'],['We sell signs, posts, etc. Then we ship them.\n','2 exact'],['Send it to Acme Inc. They will sign.\n','2 exact'],
 ['Our guest is the new Prof. Students love the class.\n','2 exact'],['He was promoted to Sgt. We are proud.\n','2 exact'],['That was plan B. Then the grant arrived.\n','2 exact'],
 ['Meet me on Main St. The cafe is open.\n','2 exact'],['We sell signs, posts, etc.\nThen we ship them.\n','2 about'],
 ['It was. Then it rained.\n','2 exact'],['It says No. Then we go.\n','2 exact'],['So do I. Then we go.\n','2 exact'],['You ask Sam. Sam says yes!\n','2 exact'],['It is due in May. Pay then.\n','2 exact'],
 ['Ask him. "Really?" she said. Yes!\n','4 exact'],
 // A combining mark before the end of a word: an accent written apart. The first is a word that ends in the letters of a numbered form.
 ['Ba\u0301ch. 5 came.\n','2 exact'],['Noe\u0308l came. Then we ate.\n','2 exact'],['\u092e\u0947\u0930\u0940 \u0915\u093f\u0924\u093e\u092c. \u0905\u0917\u0932\u093e \u0926\u093f\u0928.\n','2 exact']
].forEach(function(x){ check(count(x[0])===x[1],'the sentence rule: '+JSON.stringify(x[0])+' is '+x[1]+'; got '+count(x[0])); });
check(lib.draftFactsFull(lib.draftFacts('Ms. Rivera approved the grant.\n'))==='5 words · 1 paragraph · 1 line · about 1 sentence (the rule may miscount abbreviations or decimals) · 0 em dashes, 0 en dashes, 0 double hyphens · no link','the full line of the title draft; got '+lib.draftFactsFull(lib.draftFacts('Ms. Rivera approved the grant.\n')));
// Sixty-four pairs, each two sentences on one line, the first closing on a short form: written by a reader outside the
// build, with invented names. Each counts two, and the parts number two.
var PAIRS=[
 'We ship posts, emails, etc. Then we bill.',
 'We sell in the U.S. Then we expand to Canada.',
 'That was plan B. Then the grant arrived.',
 'The call is at 5 p.m. Please dial in early.',
 'Doors open at 9 a.m. Lunch is at noon.',
 'Send it to Acme Inc. They will sign.',
 'I now work at Baker & Co. The hours are good.',
 'Ask for Sam Reed Jr. He runs the desk.',
 'We bought it from Lakeside Ltd. The invoice is attached.',
 'She has a Ph.D. We should cite it.',
 'Meet me on Main St. The cafe is open.',
 'Our biggest client is Harbor Corp. Renewal is in May.',
 'The firm is now Hale Bros. Everyone knows it.',
 'I passed it to the Sales Dept. They reply fast.',
 'Please see section A. It covers fees.',
 'We closed our Series A. Now we hire.',
 'She got an A. He got a B.',
 'He takes vitamin C. It helps.',
 'Turn to Appendix B. The table is there.',
 'Join Team A. Practice starts Monday.',
 'The winner is option C. We start Friday.',
 'Our office moved to Washington, D.C. Visit any time.',
 'The team flew in from the U.K. They land tonight.',
 'We support the E.U. Our policy says so.',
 'Bring snacks, drinks, etc. We have plates.',
 'The fee covers travel, meals, etc. Receipts are needed.',
 'It was signed by the Gov. Nobody expected that.',
 'He was promoted to Sgt. We are proud.',
 'Talk to the Sen. She has time today.',
 'Our guest is the new Prof. Students love the class.',
 'The offer ends at 11:59 p.m. Do not miss it.',
 'Payment is due by 5 p.m. EST works for us.',
 'I got my M.B.A. It paid off.',
 'The package came from the U.S.A. Customs cleared it.',
 'She is our new V.P. Welcome her warmly.',
 'The meeting moved to 3 P.M. Bring the deck.',
 'Sincerely yours, Sam Q. I will follow up.',
 'We rate it grade A. Ship it.',
 'The bug is in module X. Fix it today.',
 'My flight leaves from Gate C. Text me.',
 'Reply with Y or N. We will tally.',
 'Our rival is Northfield Inc. Their pitch is weak.',
 'I report to Ms. Hale and Mr. Lee Sr. Both agreed.',
 'The study was led by Reed et al. The sample was small.',
 'Chapter two ends with Part V. Read it tonight.',
 'Grab your gear, maps, etc. The bus leaves soon.',
 'We serve parents, teachers, etc. Everyone is welcome.',
 'Our HQ is in L.A. Come by.',
 'The shipment is for Summit Corp. Mark it urgent.',
 'Pick a day, Monday, Tuesday, etc. I am flexible.',
 'He asked about R&D. We showed him the lab.',
 'I scheduled the Q&A. Send your questions.',
 'The answer is no, per the Rev. He was firm.',
 'Thanks to all at Miller Co. You made it happen.',
 'The draft is due Friday, not Sat. Keep that in mind.',
 'Our new hire is from M.S.U. She starts Monday.',
 'That concludes Phase I. Phase two begins now.',
 'Upgrade to Plan A. It includes support.',
 'Everything is set for 8 a.m. See you there.',
 'We now ship to the U.A.E. Orders open today.'
];
PAIRS.forEach(function(t){ var f=lib.draftFacts(t+'\n'), c=lib.draftParts(t+'\n').closer; check(f.sentences===2&&c&&c.sentence===2,'a pair of two sentences: '+JSON.stringify(t)+'; counted '+f.sentences+', the parts '+(c&&c.sentence)); });
// Four the rule miscounted before this build, by a short form in the middle that is none of its titles: they count no worse.
[['We cover the basics, e.g. SEO, i.e. All of it, etc. Book now.',4],['We compared us vs. them, and Reds vs. Blues, etc. You win.',4],['The clinic is on St. Anne St. Parking is free.',3],['The team won 3 to 1 vs. Hill High, the champs, etc. What a night.',3]
].forEach(function(x){ var n=lib.draftFacts(x[0]+'\n').sentences; check(n>=2&&n<=x[1],'a pair the old rule miscounted counts no worse than '+x[1]+': '+JSON.stringify(x[0])+'; got '+n); });
check(PAIRS.length===60,'sixty pairs and four: '+PAIRS.length);
var t0=Date.now(); ['Go.'+new Array(60001).join(' ')+'Now.\n',new Array(30001).join('a.  ')+'\n',new Array(30001).join('a.')+' B\n',new Array(20001).join('Ms. Rivera came. ')+'\n','He said.'+new Array(60001).join('"')+' Then.\n',new Array(100001).join('a')+'. B. C\n'].forEach(function(t){ lib.draftFacts(t); lib.draftParts(t); });
check(Date.now()-t0<3000,'long runs of spaces, stops, titles and marks do not stall the sentence rule: '+(Date.now()-t0)+' ms');

failures.forEach(function(f){console.log('FAIL '+f);});
console.log((failures.length?'draft_facts_check: '+failures.length+' failure(s), ':'draft_facts_check: all passed, ')+passes+' checks');
process.exit(failures.length?1:0);
