import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeCharacter,normalizeCharacter,makeExport,parseCollection} from '../core.js';
import {protectionCardDetails,spendArmorPoint,correctArmorPoint} from '../equipment.js';
import {savedItem} from './legado.mjs';
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
const gear=savedItem;
test('v0.1.15: cada proteção corporal tem pontos consumíveis e não bônus de armadura permanente',()=>{
 const colete=gear('mesa_colete_tatico');
 assert.deepEqual(colete.armorPoints,{current:3,max:3});
 assert.equal(protectionCardDetails(colete).primaryValue,'3 / 3');
 let p=spendArmorPoint(colete);assert.deepEqual(p,{ok:true,destroyed:false});
 assert.equal(protectionCardDetails(colete).primaryValue,'2 / 3');
 assert.equal(correctArmorPoint(colete),true);assert.equal(colete.armorPoints.current,3);
 assert.equal(correctArmorPoint(colete),false);
 spendArmorPoint(colete);spendArmorPoint(colete);
 p=spendArmorPoint(colete);assert.deepEqual(p,{ok:true,destroyed:true});
 assert.deepEqual(spendArmorPoint(colete),{ok:false,destroyed:false});
});
test('v0.1.15: backup mantém desgaste e restaura armadura antiga cheia',()=>{
 const c=makeCharacter('Pessoa','vulcan');const colete=gear('mesa_colete_tatico');
 spendArmorPoint(colete);c.gear.push(colete);
 const [restored]=parseCollection(JSON.parse(JSON.stringify(makeExport([c]))));
 assert.deepEqual(restored.gear[0].armorPoints,{current:2,max:3});
 const old={...c,gear:[{id:'old',sourceId:'mesa_colete_tatico',category:'Proteções',protectionSlot:'tronco',name:'Colete Tático',quantity:1,load:2,cost:4,notes:'Legado',modifications:{}}]};
 assert.deepEqual(normalizeCharacter(old).gear[0].armorPoints,{current:3,max:3});
 assert.equal(protectionCardDetails(normalizeCharacter(old).gear[0]).primaryValue,'3 / 3');
});
test('v0.1.15: UI mostra desgaste com remoção no último ponto',()=>{
 assert.match(app,/data-action="armor-point-spend"/);
 assert.match(app,/data-action="armor-point-correct"/);
 assert.match(app,/if\(result\.destroyed\)/);
 assert.match(css,/\.op-armor-pips/);
});
