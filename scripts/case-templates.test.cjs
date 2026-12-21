'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {render,run,labels,navigation,heading}=require('./case-templates.cjs');
function fixture(){return '<main><div id="legacy-index">'+navigation()+'</div>'+labels.map((_,i)=>heading(i+1)+'<p id="legacy-'+i+'">Evidence '+i+'</p></section>').join('')+'</main>';}
test('all nine committed pages match canonical templates',()=>assert.deepEqual(run(),{pages:9,chapters:54,updated:0}));
test('render is idempotent and preserves unrelated content and legacy IDs',()=>{const before=fixture();assert.equal(render(before),before);const changed=before.replace('Minha atuação</a>','Outdated label</a>').replace('Minha atuação</h2>','Outdated heading</h2>');assert.equal(render(changed),before);});
test('missing and out-of-order chapters fail closed',()=>{const before=fixture();assert.throws(()=>render(before.replace(heading(2),'')));assert.throws(()=>render(before.replace(heading(2),heading(3))));});
test('duplicate navigation fails closed',()=>assert.throws(()=>render(navigation()+fixture())));
