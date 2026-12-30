/* Local-only aggregate report. Never commit actual discovery records. */
'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const count=n=>Number.isSafeInteger(n)&&n>=0;
const ratio=(a,b)=>b>0?Math.round(a/b*10000)/100:null;
const stages=['contact','interview','offer','hire'];
const sources=['portfolio_reported','portfolio_assisted','other','unknown'];
const hypotheses=['H01','H02','H03','H04','H05'];
function report(data,start,end){
  assert.ok(date(start)&&date(end)&&Date.parse(end)-Date.parse(start)===7*86400000,'Use a seven-day half-open UTC interval');
  assert.equal(data.schema_version,1,'Unsupported schema');
  for(const k of ['analytics_weeks','feedback','opportunities'])assert.ok(Array.isArray(data[k]),'Missing '+k);
  const inside=d=>d>=start&&d<end;
  const seenWeeks=new Set();
  for(const w of data.analytics_weeks){
    assert.ok(date(w.start)&&date(w.end)&&Date.parse(w.end)-Date.parse(w.start)===7*86400000,'Invalid analytics interval');
    assert.ok(!seenWeeks.has(w.start),'Duplicate weekly baseline');seenWeeks.add(w.start);
    assert.ok(['blocked','pending','validated'].includes(w.status),'Invalid analytics status');
    if(w.status==='validated'){
      assert.equal(w.measurement_version,'s15','Incompatible North Star definition');
      for(const k of ['eligible_sessions','intent_sessions','exploration_sessions','missing_session_id_events'])assert.ok(count(w[k]),'Invalid '+k);
      assert.ok(w.intent_sessions<=w.eligible_sessions&&w.exploration_sessions<=w.eligible_sessions,'Invalid numerator');
      assert.ok(w.source_verified===true,'Validate project and receipt before reporting');
      // Optional ordered funnel breakdown (Sprint 29); older verified weeks remain comparable.
      const keys=['exploration_then_intent','direct_intent_sessions','cv_sessions','contact_sessions','unclassified_intent_sessions'];
      if(keys.some(k=>Object.hasOwn(w,k))){
        for(const k of keys)assert.ok(count(w[k])&&w[k]<=w.intent_sessions,'Invalid '+k);
        assert.ok(w.exploration_then_intent<=w.exploration_sessions,'Invalid exploration conversion');
        assert.ok(w.exploration_then_intent+w.direct_intent_sessions>=w.intent_sessions,'Intent paths must cover the North Star');
        assert.ok(w.cv_sessions+w.contact_sessions+w.unclassified_intent_sessions>=w.intent_sessions,'Intent kinds must cover the North Star');
      }
    }
  }
  const week=data.analytics_weeks.find(w=>w.start===start&&w.end===end);
  const metrics=week?.status==='validated'?{
    status:'validated',eligible_sessions:week.eligible_sessions,north_star:week.intent_sessions,
    intent_rate_pct:ratio(week.intent_sessions,week.eligible_sessions),
    exploration_rate_pct:ratio(week.exploration_sessions,week.eligible_sessions),
    missing_session_id_events:week.missing_session_id_events
  }:{status:week?.status||'not_recorded',eligible_sessions:null,north_star:null,intent_rate_pct:null,exploration_rate_pct:null,missing_session_id_events:null};
  metrics.funnel=week?.status==='validated'&&Object.hasOwn(week,'direct_intent_sessions')?{
    direct_intent_sessions:week.direct_intent_sessions,
    exploration_then_intent:week.exploration_then_intent,
    both_paths_sessions:week.direct_intent_sessions+week.exploration_then_intent-week.intent_sessions,
    exploration_to_intent_rate_pct:ratio(week.exploration_then_intent,week.exploration_sessions),
    cv_sessions:week.cv_sessions,contact_sessions:week.contact_sessions,
    unclassified_intent_sessions:week.unclassified_intent_sessions,
    cv_rate_pct:ratio(week.cv_sessions,week.eligible_sessions),
    contact_rate_pct:ratio(week.contact_sessions,week.eligible_sessions),
    note:'Paths and intent kinds may overlap. Clicks are not confirmed contacts or downloads.'
  }:null;
  const feedbackIds=new Set(),respondents=new Set(),signals={};
  for(const f of data.feedback){
    assert.ok(typeof f.id==='string'&&f.id&&!feedbackIds.has(f.id)&&date(f.date),'Invalid/duplicate feedback');feedbackIds.add(f.id);
    assert.ok(typeof f.participant_id==='string'&&f.participant_id,'Use a private pseudonymous participant ID');
    assert.ok(hypotheses.includes(f.hypothesis)&&['supports','contradicts','unclear'].includes(f.signal),'Invalid feedback signal');
    if(inside(f.date)){
      respondents.add(f.participant_id);
      const h=signals[f.hypothesis]||(signals[f.hypothesis]={supports:new Set(),contradicts:new Set(),unclear:new Set()});
      h[f.signal].add(f.participant_id);
    }
  }
  const feedback=Object.fromEntries(Object.entries(signals).map(([k,v])=>[k,Object.fromEntries(Object.entries(v).map(([s,ids])=>[s,ids.size]))]));
  const opportunities=Object.fromEntries(stages.map(s=>[s,Object.fromEntries(sources.map(k=>[k,0]))]));
  const oppIds=new Set();
  for(const o of data.opportunities){
    assert.ok(typeof o.id==='string'&&o.id&&!oppIds.has(o.id),'Invalid/duplicate opportunity ID');oppIds.add(o.id);
    assert.ok(sources.includes(o.source),'Invalid attribution');
    let previous='';
    assert.ok(o.stage_dates&&typeof o.stage_dates==='object','Missing stage dates');
    for(const s of stages){
      const d=o.stage_dates[s];
      if(d==null)continue;
      assert.ok(date(d)&&d>=previous,'Invalid stage chronology');
      previous=d;
      if(inside(d))opportunities[s][o.source]++;
    }
  }
  return {period_utc:{start,end_exclusive:end},analytics:metrics,
    feedback:{participants_recorded:respondents.size,signals_by_hypothesis:feedback,note:'Recorded participants only; one participant can support and contradict a hypothesis.'},
    opportunities:{stage_events_recorded:opportunities,note:'Counts of recorded opportunities reaching each stage within the interval; not cohort conversion or causal attribution. Empty tracker is not proof of zero real outcomes.'}};
}
if(require.main===module){
  const [file,start,end]=process.argv.slice(2);
  if(!file||!start||!end){console.error('Usage: node scripts/discovery-report.cjs PRIVATE_FILE START_UTC END_UTC');process.exit(2);}
  console.log(JSON.stringify(report(JSON.parse(fs.readFileSync(file,'utf8')),start,end),null,2));
}
module.exports={report};
