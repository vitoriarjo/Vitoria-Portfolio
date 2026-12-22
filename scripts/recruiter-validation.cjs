/* Private, local-only recruiter research aggregation. No network or personal records. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const tasks=['positioning','case_selection','evidence','cv','contact'];
const outcomes=['independent','assisted','failed','not_attempted'];
const roles=['recruiter','product_leader'];
const methods=['moderated','async'];
const frictions={unclear_role:'H02',unclear_impact:'H02',case_discovery:'H04',unclear_evidence:'H04',cv_discovery:'H03',contact_discovery:'H03',accessibility_blocker:'guardrail'};
const date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const exact=(obj,keys,label)=>{
  assert.ok(obj&&typeof obj==='object'&&!Array.isArray(obj),label+' must be an object');
  assert.deepEqual(Object.keys(obj).sort(),keys.slice().sort(),label+' has missing or unsupported fields');
};
const count=(list,key)=>list.filter(x=>x===key).length;
const rate=(n,d)=>d?Math.round(n/d*1000)/10:null;
function report(data,start,end){
  exact(data,['schema_version','sessions'],'source');
  assert.equal(data.schema_version,1,'Unsupported schema');
  assert.ok(date(start)&&date(end)&&start<end,'Use a valid half-open UTC date interval');
  assert.ok(Array.isArray(data.sessions),'sessions must be an array');
  const seen=new Set();
  for(const s of data.sessions){
    exact(s,['participant_id','date','role','method','device','consent','tasks','frictions'],'session');
    assert.ok(/^P[0-9]{3,6}$/.test(s.participant_id)&&!seen.has(s.participant_id),'Use a unique opaque participant ID');
    seen.add(s.participant_id);
    assert.ok(s.consent===true,'Only voluntarily consented sessions may be recorded');
    assert.ok(date(s.date)&&roles.includes(s.role)&&methods.includes(s.method)&&['mobile','desktop','other','unknown'].includes(s.device),'Invalid session metadata');
    assert.ok(Array.isArray(s.tasks)&&Array.isArray(s.frictions),'Missing tasks/frictions');
    assert.ok(s.method==='moderated'||s.tasks.length===0,'Async feedback cannot be counted as observed task performance');
    assert.ok(new Set(s.frictions).size===s.frictions.length&&s.frictions.every(f=>Object.hasOwn(frictions,f)),'Unknown or duplicate friction code');
    const seenTasks=new Set();
    for(const t of s.tasks){
      exact(t,['task','outcome','seconds'],'task');
      assert.ok(tasks.includes(t.task)&&!seenTasks.has(t.task)&&outcomes.includes(t.outcome),'Invalid or duplicate task');
      seenTasks.add(t.task);
      assert.ok(t.seconds===null||(Number.isSafeInteger(t.seconds)&&t.seconds>=0&&t.seconds<=3600),'Invalid duration');
      assert.ok(t.outcome!=='not_attempted'||t.seconds===null,'Unattempted task must not have duration');
    }
  }
  const selected=data.sessions.filter(s=>s.date>=start&&s.date<end);
  const byRole=Object.fromEntries(roles.map(r=>[r,count(selected.map(s=>s.role),r)]));
  const byMethod=Object.fromEntries(methods.map(m=>[m,count(selected.map(s=>s.method),m)]));
  const taskResults=Object.fromEntries(tasks.map(task=>{
    const observations=selected.flatMap(s=>s.tasks).filter(t=>t.task===task&&t.outcome!=='not_attempted');
    const counts=Object.fromEntries(outcomes.slice(0,3).map(o=>[o,count(observations.map(t=>t.outcome),o)]));
    const durations=observations.filter(t=>t.outcome==='independent'&&t.seconds!==null).map(t=>t.seconds).sort((a,b)=>a-b);
    const mid=Math.floor(durations.length/2);
    const median=durations.length?(durations.length%2?durations[mid]:(durations[mid-1]+durations[mid])/2):null;
    return [task,{attempted:observations.length,...counts,independent_pct:rate(counts.independent,observations.length),independent_timed_n:durations.length,independent_median_seconds:median}];
  }));
  const signals=Object.entries(frictions).map(([code,hypothesis])=>({code,hypothesis,participants:selected.filter(s=>s.frictions.includes(code)).length}));
  const review=signals.filter(s=>s.participants>=2||(s.code==='accessibility_blocker'&&s.participants>0));
  return {period_utc:{start,end_exclusive:end},status:selected.length?'recorded':'not_recorded',participants_recorded:selected.length,by_role:byRole,by_method:byMethod,target:{total:5,recruiter:3,product_leader:2},target_reached:selected.length>=5&&byRole.recruiter>=3&&byRole.product_leader>=2,task_results:taskResults,signals,review_candidates:review,note:'Private descriptive evidence only. Empty tracker is not zero real outcomes; mixed methods and small samples are not representative. Signals are review prompts, not proof of causation.'};
}
if(require.main===module){
  try{
    const [file,start,end]=process.argv.slice(2);
    assert.ok(file&&start&&end,'Usage: node scripts/recruiter-validation.cjs PRIVATE_FILE START_UTC END_UTC');
    const source=fs.realpathSync(file),root=fs.realpathSync(path.resolve(__dirname,'..'));
    const relative=path.relative(root,source);
    assert.ok(relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative),'Keep actual research data OUTSIDE the repository');
    console.log(JSON.stringify(report(JSON.parse(fs.readFileSync(source,'utf8')),start,end),null,2));
  }catch(e){console.error('Validation failed:',e.code==='ERR_ASSERTION'?'Check schema, interval and private file location.':e.code||'Unable to read input');process.exitCode=1;}
}
module.exports={report};
