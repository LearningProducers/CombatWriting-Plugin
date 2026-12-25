// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// add-draft.js: adds a revised draft to an existing run.
//
//   node add-draft.js --run <run folder> [--file <path>] [--reader <file>]
//
// Copies the file into the run as draft-2.md, draft-3.md, ... (draft.md is never
// changed), logs draft.added with the SHA-256 and the draft's counts (words, lines,
// paragraphs, lib.draftFacts), and prints the new
// draft's file name. packet.js reads the newest draft unless told otherwise.
//
// A run with no draft.md (strategy stored a brief alone; any stage may be
// skipped) gets the file as draft.md, the snapshot, and the log line says so (first: true).
// --stage names the command that brought it, for the record's Started-at line.
//
// The reader (Part 84): --reader <file> writes who this piece is for into the run as
// reader.md, the newest standing (a reader may change with a revised draft, rare), logged
// reader.set with the draft it came with; with --reader alone no draft is added. Never the
// project's brief: the reader is one run's and travels with it.
//
// A draft with no words (an empty file, or spaces and line ends alone, by lib.wordCount) is
// refused with one line, exit 2, before anything is written: no draft file, no reader, no log line.

var fs=require('fs'), path=require('path');
var lib=require('./lib.js');
var args=lib.parseArgs(process.argv.slice(2));
if(!args.run||args.run===true)lib.die('--run is required');
if(args.file===true)lib.die('--file takes a file path');
if(args.reader===true)lib.die('--reader takes a file path');
var hasFile=!!args.file, hasReader=args.reader!==undefined;
if(!hasFile&&!hasReader)lib.die('--file <path> is required (or --reader <file> alone, to set the reader of the run)');
var runDir=path.resolve(args.run);
lib.plainRun(runDir);
lib.readSeats(runDir);
if(hasFile&&!fs.existsSync(args.file))lib.die('file not found: '+args.file);
// A folder where a file belongs is refused before anything is read or written.
if(hasFile&&fs.statSync(args.file).isDirectory())lib.die('--file is a folder, not a file: '+args.file+'; nothing was added to the run');
// The draft is read once: the bytes checked for words are the bytes saved.
var fileBuf=hasFile?fs.readFileSync(args.file):null;
if(hasFile&&!lib.wordCount(fileBuf.toString('utf8')))lib.die(lib.NO_WORDS+args.file+'; nothing was added to the run');
if(hasReader&&!fs.existsSync(args.reader))lib.die('reader not found: '+args.reader);
if(hasReader&&fs.statSync(args.reader).isDirectory())lib.die('--reader is a folder, not a file: '+args.reader+'; nothing was added to the run');
if(hasReader&&fs.existsSync(lib.readerPath(runDir))&&!fs.statSync(lib.readerPath(runDir)).isFile())lib.die(lib.READER_FILE+' in the run is a folder, not a file: '+lib.readerPath(runDir)+'; nothing was added to the run');
// The reader is read and judged before the draft is written, so a refusal writes nothing.
var readerText=hasReader?lib.readText(args.reader).replace(/\r\n/g,'\n').trim():null;
if(hasReader&&!readerText)lib.die('the reader file is empty: '+args.reader);
var stage=(args.stage&&args.stage!==true)?String(args.stage).toLowerCase():null;
var name=null;
// A name is taken by publishing its file whole (lib.publishNew), never by looking first: a file another
// call made in the meantime is never written over, this call moves on to the next number, and no name
// ever stands for part of the draft.
// A write the system stops part way (a full disk, the file-size limit) is one line, and nothing is added.
// The reader is staged first, whole, before the draft takes a name: a reader the system stops part way adds
// nothing, neither the revision nor its line, and a draft that fails takes the staged reader with it.
var staged=null;
if(hasReader){
  try{ staged=lib.stageWhole(runDir,lib.READER_FILE,Buffer.from(readerText+'\n','utf8')); }
  catch(e){ lib.die('the reader could not be written ('+String(e.message).split('\n')[0]+'); nothing was added to the run'); }
}
function writeNew(p,buf){
  try{ return lib.publishNew(path.dirname(p),path.basename(p),buf); }
  catch(e){
    if(staged)try{ fs.unlinkSync(staged.tmp); }catch(_){}
    lib.die('the draft could not be written ('+String(e.message).split('\n')[0]+'); nothing was added to the run');
  }
}
if(hasFile){
  var buf=fileBuf;
  var first=writeNew(path.join(runDir,'draft.md'),buf);
  name='draft.md';
  if(!first){
    var n=lib.listDrafts(runDir).length+1;
    name='draft-'+n+'.md';
    while(!writeNew(path.join(runDir,name),buf))name='draft-'+(++n)+'.md';
  }
  lib.appendLog(runDir,Object.assign({event:'draft.added',file:name,first:first,stage:stage,source:path.basename(args.file),sha256:lib.sha256(buf)},lib.draftFacts(buf.toString('utf8'))));
}
if(hasReader){
  // The reader replaces reader.md whole (lib.stageWhole, then a rename), and the line logs the hash of the
  // bytes this call wrote, never the file read back: a second call may replace it in between.
  var had=fs.existsSync(lib.readerPath(runDir));
  lib.replaceStaged(staged);
  lib.appendLog(runDir,{event:'reader.set',file:lib.READER_FILE,replaced:had,with_draft:name,stage:stage,source:path.basename(args.reader),sha256:staged.sha256,words:lib.wordCount(readerText)});
}
process.stdout.write((name?name:lib.READER_FILE)+'\n');
