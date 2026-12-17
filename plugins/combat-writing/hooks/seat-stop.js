// SPDX-License-Identifier: LicenseRef-PolyForm-Shield-1.0.0
// seat-stop.js: the rating line, sent back inside the seat's own turn. A SubagentStop hook,
// matched in hooks.json to the plugin's reader alone (`^cw:seat$`), so it starts for no other agent
// and for no call of the person's.
//
// When a fresh reader ends its turn, the hook finds the seat's answer file by the record
// hooks/seat-scope.js keeps of that seat (<data>/seat-scope/<session_id>/agent-<agent_id>.json,
// read by seat-scope's own rule), and asks the run's log which contract the seat's packet was sent
// (lib.contractSent). Only a packet that asked for a rating is judged: the answer file must be
// there and its first line must be the rating line, `RATING: X/10`, X a whole number from 1 to 10,
// never 7 (lib.checkAnswer's first-line reasons, the same words the checker prints). When it is
// not, the hook answers with `decision: "block"` and the reason, and the host keeps the seat
// running with that reason, so the seat writes its answer again in the same turn. Nothing else
// is judged here: the cap, the sections and the rewrite stay with scripts/check-answer.js, which
// checks every answer after the seat returns and sends a seat back once as before.
//
// Once only. When the host says the seat is already running on a stop hook's word
// (`stop_hook_active`), the hook says nothing, and check-answer.js records what the seat wrote.
// A packet that asked for no rating, a seat with no record, a run the hook cannot read, input
// that does not parse, a fault in this file: silence and exit 0, because a hook that holds a seat
// it cannot judge would trap it. The words of the answer are never read for meaning, and none of
// them is quoted in the reason: the reason is the checker's own words and the answer file's path.
//
// Outside seats answer through the add-on and never end a turn as `cw:seat`; check-answer.js and
// the add-on keep their send-back.
//
// Run by the host with the hook input on stdin. Requires fs and path, the plugin's lib.js and
// seat-scope.js (whose stdin handler does not run when it is required).
'use strict';
var fs=require('fs'), path=require('path');

function quiet(){ process.exit(0); }
process.on('uncaughtException',quiet);

var raw='';
process.stdin.setEncoding('utf8');
process.stdin.on('data',function(c){ raw+=c; });
process.stdin.on('end',function(){
  var input; try{ input=JSON.parse(raw); }catch(e){ return quiet(); }
  var scope=require('./seat-scope.js');
  if(!input||input.hook_event_name!=='SubagentStop'||input.agent_type!==scope.SEAT_TYPE)return quiet();
  if(input.stop_hook_active===true)return quiet();
  var aid=input.agent_id;
  if(typeof aid!=='string'||!scope.ID.test(aid))return quiet();
  var where=scope.recordsOf(input);
  if(!where.dir||!scope.plainDir(where.dir))return quiet();
  var rec=scope.readRecord(path.join(where.dir,'agent-'+aid+'.json'));
  if(!rec)return quiet();
  var lib=require('../scripts/lib.js');
  var round=path.basename(path.dirname(rec.packet));
  if(lib.contractSent(rec.run,round,rec.answer)!=='rating')return quiet();
  var fault=null, st=null;
  try{ st=fs.lstatSync(rec.answer); }catch(e){ if(e.code!=='ENOENT')return quiet(); }
  if(!st)fault='no answer file is written';
  else{
    if(!st.isFile()||st.size>4*1024*1024)return quiet();
    var faults=lib.checkAnswer(fs.readFileSync(rec.answer,'utf8'),null,'rating').reasons.filter(function(r){ return /^(first line|rating )/.test(r); });
    if(!faults.length)return quiet();
    fault=faults[0];
  }
  var reason='Combat Writing: your packet asks for a rating, and '+fault+'. Write your answer file again, '+rec.answer+', with its first line exactly `RATING: X/10`, X a whole number from 1 to 10, never 7, nothing else on that line, then your answer.';
  process.stdout.write(JSON.stringify({decision:'block',reason:reason})+'\n');
  process.exit(0);
});
