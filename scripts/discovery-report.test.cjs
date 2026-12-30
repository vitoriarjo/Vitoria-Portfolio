'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {report}=require('./discovery-report.cjs');
const blank=()=>({schema_version:1,analytics_weeks:[],feedback:[],opportunities:[]});
const start='2026-12-14',end='2026-12-21';
test('missing data is null, not a zero baseline',()=>{
  const r=report(blank(),start,end);assert.equal(r.analytics.north_star,null);assert.equal(r.analytics.status,'not_recorded');
});
test('validated aggregate rate and denominator',()=>{
  const d=blank();d.analytics_weeks.push({start,end,status:'validated',measurement_version:'s15',source_verified:true,eligible_sessions:20,intent_sessions:5,exploration_sessions:10,missing_session_id_events:2});
  const r=report(d,start,end);assert.equal(r.analytics.north_star,5);assert.equal(r.analytics.intent_rate_pct,25);assert.equal(r.analytics.exploration_rate_pct,50);
  d.analytics_weeks[0].eligible_sessions=0;assert.throws(()=>report(d,start,end));
});
test('blocked analytics stays null',()=>{const d=blank();d.analytics_weeks.push({start,end,status:'blocked'});assert.equal(report(d,start,end).analytics.north_star,null);});
test('feedback counts distinct participants per signal, excluding end date',()=>{
  const d=blank();d.feedback=[{id:'f1',participant_id:'p1',date:start,hypothesis:'H02',signal:'supports'},{id:'f2',participant_id:'p1',date:start,hypothesis:'H02',signal:'supports'},{id:'f3',participant_id:'p2',date:end,hypothesis:'H02',signal:'supports'}];
  const r=report(d,start,end);assert.equal(r.feedback.participants_recorded,1);assert.equal(r.feedback.signals_by_hypothesis.H02.supports,1);
});
test('opportunity stages counted separately from attribution and analytics',()=>{
  const d=blank();d.opportunities=[{id:'o1',source:'portfolio_reported',stage_dates:{contact:start,interview:'2026-12-17'}},{id:'o2',source:'unknown',stage_dates:{contact:start,interview:end}}];
  const r=report(d,start,end);assert.equal(r.opportunities.stage_events_recorded.contact.portfolio_reported,1);assert.equal(r.opportunities.stage_events_recorded.interview.unknown,0);assert.equal(r.analytics.north_star,null);
  d.opportunities.push(d.opportunities[0]);assert.throws(()=>report(d,start,end));
});

const orderedWeek=()=>({start,end,status:'validated',measurement_version:'s15',source_verified:true,eligible_sessions:20,intent_sessions:8,exploration_sessions:10,missing_session_id_events:1,exploration_then_intent:5,direct_intent_sessions:5,cv_sessions:4,contact_sessions:6,unclassified_intent_sessions:0});
test('ordered paths may overlap and preserve unique north star',()=>{
  const d=blank();d.analytics_weeks=[orderedWeek()];
  const a=report(d,start,end).analytics;
  assert.equal(a.north_star,8);assert.equal(a.funnel.both_paths_sessions,2);
  assert.equal(a.funnel.exploration_to_intent_rate_pct,50);
  assert.equal(a.funnel.cv_rate_pct,20);assert.equal(a.funnel.contact_rate_pct,30);
});
test('missing optional data and blocked weeks never fabricate path rates',()=>{
  const d=blank();d.analytics_weeks=[{start,end,status:'blocked'}];assert.equal(report(d,start,end).analytics.funnel,null);
  const w=orderedWeek();for(const k of ['exploration_then_intent','direct_intent_sessions','cv_sessions','contact_sessions','unclassified_intent_sessions'])delete w[k];
  d.analytics_weeks=[w];assert.equal(report(d,start,end).analytics.funnel,null);
});
test('reject incomplete and inconsistent funnel aggregates',()=>{
  for(const patch of [{direct_intent_sessions:2},{exploration_then_intent:11},{cv_sessions:9},{cv_sessions:0,contact_sessions:0},{contact_sessions:null},{unclassified_intent_sessions:-1}]){
    const d=blank();d.analytics_weeks=[{...orderedWeek(),...patch}];assert.throws(()=>report(d,start,end));
  }
  const d=blank();const w=orderedWeek();delete w.cv_sessions;d.analytics_weeks=[w];assert.throws(()=>report(d,start,end));
});
test('verified empty interval has zero counts and undefined rates',()=>{
  const d=blank();const w=orderedWeek();for(const k of Object.keys(w))if(typeof w[k]==='number')w[k]=0;
  d.analytics_weeks=[w];const a=report(d,start,end).analytics;
  assert.equal(a.north_star,0);assert.equal(a.funnel.contact_rate_pct,null);assert.equal(a.funnel.exploration_to_intent_rate_pct,null);
});
