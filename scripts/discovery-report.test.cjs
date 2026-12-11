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
