import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeCharacter,normalizeCharacter,makeExport,parseCollection} from '../core.js';
import {getVulcanItem} from '../vulcan.js';
import {addCatalogEquipment,planProtectionPurchase,protectionCardDetails,ensureArmorPoints,spendArmorPoint,correctArmorPoint,applyProtectionMod} from '../equipment.js';
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
function gear(id){const list=[];addCatalogEquipment(list,getVulcanItem(id),'test-'+id);return list[0];}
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
test('v0.1.15: reforçar armadura aumenta max e atual, sem apagar desgaste anterior',()=>{
 const colete=gear('mesa_colete_tatico');spendArmorPoint(colete);
 assert.equal(applyProtectionMod(colete,'reforcada'),true);
 assert.deepEqual(colete.armorPoints,{current:3,max:4});
 assert.equal(protectionCardDetails(colete).primaryValue,'3 / 4');
});
test('v0.1.15: compra pode incluir modificações e mostra preço e carga acumulados',()=>{
 const colete=getVulcanItem('mesa_colete_tatico');
 const planned=planProtectionPurchase(colete,['reforcada','isolante'],'Frio','nova');
 assert.equal(planned.cost,8);assert.equal(planned.load,3);
 assert.deepEqual(planned.armorPoints,{current:4,max:4});
 assert.equal(planned.modifications.isolante,'Frio');
 assert.equal(planProtectionPurchase(colete,['leve','reforcada'],'Fogo'),null);
 assert.equal(planProtectionPurchase(colete,['reforcada','leve'],'Fogo'),null);
 const shield=planProtectionPurchase(getVulcanItem('mesa_escudo_balistico'),['empunhadura_estabilizada']);
 assert.equal(shield.cost,6);assert.equal(shield.armorPoints,null);
 const mask=planProtectionPurchase(getVulcanItem('mesa_mascara_gas'),[]);
 assert.equal(mask.armorPoints,null);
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
test('v0.1.15: UI incorpora modificação durante compra, desconto total e desgate com remoção no último ponto',()=>{
 assert.match(app,/data-catalog-protection-mod/);
 assert.match(app,/data-catalog-isolation/);
 assert.match(app,/planProtectionPurchase\(item,catalogProtectionMods,catalogIsolationType/);
 assert.match(app,/payFor\(c,totalCost\)/);
 assert.match(app,/data-action="armor-point-spend"/);
 assert.match(app,/data-action="armor-point-correct"/);
 assert.match(app,/if\(result\.destroyed\)/);
 assert.match(css,/\.op-armor-pips/);
 assert.match(css,/\.op-catalog-protection-option/);
});
