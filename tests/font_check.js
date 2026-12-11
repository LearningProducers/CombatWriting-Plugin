// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// font_check.js: THE FONTS' NOTICES AND NAMES. The board embeds four typefaces under the SIL Open
// Font License 1.1. The licence asks that each font's copyright notice be kept, and that a
// Modified Version (a subset is one) carry no Reserved Font Name a font declares. Every font file
// is read here with Node's built-in Brotli (the WOFF2 table directory, the one compressed stream,
// the `name` table of the font); no font tool and no dependency.
//
// What it pins:
//   1. Every .woff2 under plugins/*/fonts/ is a WOFF2 file whose stored length, compressed size
//      and table lengths add up, and whose length is a multiple of four.
//   2. NOTICE holds each font's copyright line (name ID 0, the Windows records) exactly as the
//      font carries it, and names the file; the copies of NOTICE in the plugins are held
//      byte-identical by tests/license_check.js.
//   3. No name record of a font but ID 0 holds a Reserved Font Name that font's ID 0 declares.
//   4. The serif (fonts/source-serif-4.woff2) differs from the file it was cut from in its `name`
//      table alone: every other table's directory entry and stored bytes are held to their
//      values below, read from that file. NOTICE says it is a subset of Source Serif 4, renamed
//      because "Source" is a Reserved Font Name.
//   5. The board's @font-face family for each file is the font's own family name (name ID 1),
//      or for a file whose ID 1 names one weight of a family (Manrope's names its first
//      instance), the words of ID 1 before that weight.
//
// Run from the repo root:   node tests/font_check.js
// Exit 0 on pass; exit 1 on any failure.

var fs=require('fs'), path=require('path'), zlib=require('zlib'), crypto=require('crypto');
var root=path.join(__dirname,'..');
var failures=[], passes=0;
function check(cond,msg){ if(cond)passes++; else failures.push(msg); }
function read(rel){ return fs.readFileSync(path.join(root,rel),'utf8'); }

// The WOFF2 table directory (the W3C WOFF2 format, 5.2): a flags byte whose low six bits index
// the known tags (63: the tag follows), the original length as UIntBase128, and for a transformed
// table its transformed length. glyf and loca are transformed unless their version bits read 3;
// any other table is transformed unless they read 0.
var KNOWN=['cmap','head','hhea','hmtx','maxp','name','OS/2','post','cvt ','fpgm','glyf','loca','prep','CFF ','VORG','EBDT','EBLC','gasp','hdmx','kern','LTSH','PCLT','VDMX','vhea','vmtx','BASE','GDEF','GPOS','GSUB','EBSC','JSTF','MATH','CBDT','CBLC','COLR','CPAL','SVG ','sbix','acnt','avar','bdat','bloc','bsln','cvar','fdsc','feat','fmtx','fvar','gvar','hsty','just','lcar','mort','morx','opbd','prop','trak','Zapf','Silf','Glat','Gloc','Feat','Sill'];
function base128(b,o){ var v=0; for(var i=0;i<5;i++){ var x=b[o.p++]; if(i===0&&x===0x80)throw new Error('a UIntBase128 with a leading zero'); v=v*128+(x&0x7f); if(!(x&0x80))return v; } throw new Error('a UIntBase128 over five bytes'); }
function woff2(buf){
  if(buf.toString('latin1',0,4)!=='wOF2')throw new Error('not a WOFF2 file');
  var h={length:buf.readUInt32BE(8),numTables:buf.readUInt16BE(12),totalCompressedSize:buf.readUInt32BE(20),metaOffset:buf.readUInt32BE(28),privOffset:buf.readUInt32BE(40)};
  var o={p:48}, tables=[];
  for(var i=0;i<h.numTables;i++){
    var at=o.p, flags=buf[o.p++], idx=flags&0x3f, tag;
    if(idx===63){ tag=buf.toString('latin1',o.p,o.p+4); o.p+=4; } else tag=KNOWN[idx];
    var v=(flags>>6)&3, orig=base128(buf,o), transformed=(tag==='glyf'||tag==='loca')?v!==3:v!==0;
    var stored=transformed?base128(buf,o):orig;
    tables.push({tag:tag,origLength:orig,transformed:transformed,stored:stored,entryHex:buf.slice(at,o.p).toString('hex')});
  }
  var stream=zlib.brotliDecompressSync(buf.slice(o.p,o.p+h.totalCompressedSize)), p=0;
  tables.forEach(function(t){ t.data=stream.slice(p,p+t.stored); p+=t.stored; });
  return {header:h,tables:tables,dirEnd:o.p,streamLength:stream.length,sum:p};
}
function swap(b){ var c=Buffer.from(b); for(var i=0;i+1<c.length;i+=2){ var t=c[i]; c[i]=c[i+1]; c[i+1]=t; } return c; }
function nameRecords(name){
  var count=name.readUInt16BE(2), so=name.readUInt16BE(4), out=[];
  for(var i=0;i<count;i++){
    var r=6+12*i, platform=name.readUInt16BE(r), id=name.readUInt16BE(r+6), len=name.readUInt16BE(r+8), off=name.readUInt16BE(r+10);
    var raw=name.slice(so+off,so+off+len);
    out.push({platform:platform,id:id,text:(platform===3||platform===0)?swap(raw).toString('utf16le'):raw.toString('latin1')});
  }
  return out;
}

var fonts=[];
fs.readdirSync(path.join(root,'plugins')).forEach(function(pl){
  var d=path.join(root,'plugins',pl,'fonts');
  if(fs.existsSync(d))fs.readdirSync(d).filter(function(n){ return /\.woff2$/.test(n); }).sort().forEach(function(n){ fonts.push(path.join('plugins',pl,'fonts',n)); });
});
check(fonts.length===4,'the test\'s own ground: four .woff2 files under plugins/*/fonts/, found '+fonts.length);
var notice=read('NOTICE');
var css=read('plugins/combat-writing/scripts/render-board.js');
var parsed={};
// The board's faces as render-board.js lists them: {family:'<name>',file:'<file>'}.
var boardFaces=[], faceRe=/\{family:'([^']+)',file:'([^']+)'/g, fm;
while((fm=faceRe.exec(css)))boardFaces.push({family:fm[1],file:fm[2]});
check(boardFaces.length===4,'the test\'s own ground: render-board.js lists four faces, found '+boardFaces.length);
fonts.forEach(function(rel){
  var buf=fs.readFileSync(path.join(root,rel)), f;
  try{ f=woff2(buf); }catch(e){ check(false,rel+': not read as WOFF2: '+e.message); return; }
  parsed[rel]=f;
  // 1. The file's own sums.
  check(f.header.length===buf.length&&buf.length%4===0&&f.sum===f.streamLength&&f.header.metaOffset===0&&f.header.privOffset===0,rel+': its length, its compressed stream or its table lengths do not add up');
  var name=f.tables.filter(function(t){ return t.tag==='name'; })[0];
  if(!name){ check(false,rel+': no name table'); return; }
  check(!name.transformed&&name.data.length===name.origLength,rel+': the name table\'s stored bytes must be its own length');
  var recs=nameRecords(name.data).filter(function(r){ return r.platform===3; });
  var id0=(recs.filter(function(r){ return r.id===0; })[0]||{}).text, id1=(recs.filter(function(r){ return r.id===1; })[0]||{}).text;
  // 2. The copyright line, exactly, and the file named.
  check(!!id0&&notice.indexOf(id0)>=0,rel+': NOTICE must hold the font\'s copyright line exactly as its name ID 0 reads: '+JSON.stringify(id0));
  check(notice.indexOf(path.basename(rel))>=0,rel+': NOTICE must name the file');
  // 3. No Reserved Font Name the font declares in any record but ID 0.
  var rfn=[], re=/Reserved Font Names? ((?:[‘'"“][^’'"”]+[’'"”](?:,? (?:and )?)?)+)/g, m;
  while((m=re.exec(id0||''))){ (m[1].match(/[‘'"“][^’'"”]+[’'"”]/g)||[]).forEach(function(q){ rfn.push(q.slice(1,-1)); }); }
  var holding=recs.filter(function(r){ return r.id!==0&&rfn.some(function(n){ return r.text.indexOf(n)>=0; }); });
  check(holding.length===0,rel+': a name record holds a Reserved Font Name its ID 0 declares ('+rfn.join(', ')+'): IDs '+holding.map(function(r){ return r.id; }).join(', '));
  // 5. The board's family for this file is the font's own.
  var fam=(boardFaces.filter(function(f){ return f.file===path.basename(rel); })[0]||{}).family;
  var own=id1&&id1.replace(/ (Thin|ExtraLight|Light|Regular|Medium|SemiBold|Bold|ExtraBold|Black)$/,'');
  check(!!fam&&fam===own,rel+': the board\'s @font-face family must be the font\'s own family name: the board says '+JSON.stringify(fam)+', the font '+JSON.stringify(own));
});

// 4. The serif: its name table alone differs from the file it was cut from.
var SERIF='plugins/combat-writing/fonts/source-serif-4.woff2';
var KEPT=[['BASE','1946','ec13f424db60f4a0'],['GDEF','1a818875','c3306e1a781bcbec'],['GPOS','1b83a52a','604c6c9919c71c6f'],['GSUB','1c9100','0eeaa019a262e6e4'],['HVAR','3f48564152902a','34e704af12621743'],['OS/2','0660','bca6fda3b016f662'],['STAT','3f535441548304','a0f343f8cf7f71b3'],['avar','2730','9cb68fd286499fa8'],['cmap','00845a','ffbb8bbe284221f9'],['fvar','2f8128','f9ef174708283021'],['gasp','1108','4ca731f86ad506ac'],['glyf','0a81d04881a747','473133e87de95bca'],['loca','0b851800','e3b0c44298fc1c14'],['gvar','30898d06','d2c9865b27434677'],['head','0136','f3679ded22e3b244'],['hhea','0224','5b58ebc366a888c7'],['hmtx','038a2c','824e98b63fe6458b'],['maxp','0420','2b77814212e6fed7'],['post','0720','a884d5ca6f3f1c95']];
var serif=parsed[SERIF];
check(!!serif,'the test\'s own ground: '+SERIF+' was not read');
if(serif){
  var others=serif.tables.filter(function(t){ return t.tag!=='name'; }).map(function(t){ return [t.tag,t.entryHex,crypto.createHash('sha256').update(t.data).digest('hex').slice(0,16)]; });
  check(JSON.stringify(others)===JSON.stringify(KEPT),SERIF+': every table but name must keep its directory entry and its bytes: '+JSON.stringify(others.filter(function(t,i){ return JSON.stringify(t)!==JSON.stringify(KEPT[i]); })));
}
check(/subset of Source Serif 4/.test(notice)&&/renamed because "Source" is a Reserved Font Name/.test(notice),'NOTICE must say the serif is a subset of Source Serif 4, renamed because "Source" is a Reserved Font Name');

failures.forEach(function(f){ console.log('FAIL '+f); });
console.log('font_check: '+(failures.length?failures.length+' failure(s), ':'all passed, ')+(passes+failures.length)+' checks');
process.exit(failures.length?1:0);
