import test from 'node:test';
import assert from 'node:assert/strict';
import {getVulcanItem,EQUIPMENT_CATALOG,getEquipmentUseRule} from '../vulcan.js';
import {addCatalogEquipment,changeEquipmentUses,prepareArrow} from '../equipment.js';
import {makeCharacter,normalizeCharacter,derive,makeExport,parseCollection} from '../core.js';
import {readFileSync} from 'node:fs';
const find=(name)=>EQUIPMENT_CATALOG.find(i=>i.name===name);
const max=(name)=>getEquipmentUseRule(find(name))?.uses;
test('v0.1.15: itens com usos explícitos preservam o total exato',()=>{
 for(const [name,uses] of Object.entries({'Garrafa de Álcool':2,'Incenso':3,'Kit de Análise de Evidências':3,'Kit de Fabricação':3,'Kit de Primeiros Socorros':3,'Maço de Cigarro':20,'Pote de Óleo':4,'Pote de Veneno':4}))assert.equal(max(name),uses,name);
 assert.equal(getEquipmentUseRule(find('Notebook')),null);
});
test('v0.1.15: duas garrafas independentes e uso manual limitado',()=>{
 const gear=[];const item=find('Garrafa de Álcool');
 const first=addCatalogEquipment(gear,item,'a');
 assert.equal(first.consumable.total,2);
 changeEquipmentUses(first,-1);
 const second=addCatalogEquipment(gear,item,'b');
 assert.equal(gear.length,2);
 assert.equal(first.consumable.remaining,1);
 assert.equal(second.consumable.remaining,2);
 assert.equal(changeEquipmentUses(first,2),true);
 assert.equal(first.consumable.remaining,2);
 assert.equal(changeEquipmentUses(first,2),false);
});
test('v0.1.15: uso único atualiza pilha e mantém esgotados',()=>{
 const gear=[],item=find('Cafeína');
 addCatalogEquipment(gear,item,'a');addCatalogEquipment(gear,item,'b');
 assert.equal(gear.length,1);assert.equal(gear[0].quantity,2);
 changeEquipmentUses(gear[0],-1);assert.equal(gear[0].quantity,1);
 changeEquipmentUses(gear[0],-1);assert.equal(gear[0].quantity,0);
 assert.equal(gear[0].consumable.remaining,0);
 changeEquipmentUses(gear[0],1);assert.equal(gear[0].quantity,1);
});
test('v0.1.15: kits perdem carga a cada uso sem reduzir a quantidade do kit',()=>{
 for(const name of ['Kit de Análise de Evidências','Kit de Fabricação','Kit de Primeiros Socorros']){
  const c=makeCharacter();addCatalogEquipment(c.gear,find(name),'k');
  assert.equal(derive(c).usedSlots,3);
  changeEquipmentUses(c.gear[0],-1);assert.equal(derive(c).usedSlots,2);
  changeEquipmentUses(c.gear[0],-1);assert.equal(derive(c).usedSlots,1);
  changeEquipmentUses(c.gear[0],-1);assert.equal(derive(c).usedSlots,0);
  assert.equal(c.gear[0].quantity,1);
 }
});
test('v0.1.15: backup antigo de vários kits migra sem perder quantidades',()=>{
 const original=makeCharacter();
 original.gear=[{id:'k',name:'Kit de Fabricação',sourceId:find('Kit de Fabricação').id,category:'Consumíveis',quantity:2,cost:1,load:3,notes:''}];
 const c=normalizeCharacter(original);
 assert.deepEqual(c.gear[0].consumable,{remaining:6,total:6});
 changeEquipmentUses(c.gear[0],-2);
 const saved=makeExport([c]);
 const after=normalizeCharacter(saved.characters[0]);
 assert.equal(after.gear[0].consumable.remaining,4);
 assert.equal(after.gear[0].consumable.total,6);
 assert.equal(after.gear[0].quantity,2);
 assert.equal(derive(after).usedSlots,4);
});
test('v0.1.15: flecha venenosa ainda consome uma aplicação do pote, manualmente',()=>{
 const gear=[];
 addCatalogEquipment(gear,find('Pote de Veneno'),'pot');
 gear.push({id:'flechas',name:'Flechas Curtas',quantity:1,category:'Munições',ammo:{type:'Flechas',calibre:'Curto',modification:'comum',remaining:10,total:10,perPack:10}});
 const result=prepareArrow(gear,'Curto','venenosa','veneno-1');
 assert.equal(result.ok,true);
 assert.equal(gear[0].consumable.remaining,3);
 assert.equal(gear[1].ammo.remaining,9);
});
test('v0.1.15: card usa nome, progresso, controles e recolhe inicialmente',()=>{
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 const css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
 assert.match(app,/function renderConsumableCard/);
 assert.match(app,/expandedConsumables=new Set/);
 assert.match(app,/data-action=\"consumable-toggle\"/);
 assert.match(app,/data-action=\"charges-change\"/);
 assert.match(app,/item\.consumable\?renderConsumableCard/);
 assert.match(css,/\.op-consumable-track/);
});
