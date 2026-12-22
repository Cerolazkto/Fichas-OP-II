import test from 'node:test';
import assert from 'node:assert/strict';
import {ESOTERIC_ITEMS,ESOTERIC_ELEMENTS,EQUIPMENT_CATEGORIES,getVulcanItem,getEquipmentUseRule} from '../vulcan.js';
import {addCatalogEquipment,changeEquipmentUses,inventoryUsedSlots} from '../equipment.js';
import {makeCharacter,normalizeCharacter} from '../core.js';
import {addNpcCatalogItem,createNpcInventoryUI,renderNpcInventory} from '../gm-inventory.js';

const COMPONENTS='mesa_componentes_ritualisticos',AMPLIFIER='mesa_catalisador_ampliador';

test('Esotéricos: categoria com os valores aprovados pela mesa',()=>{
 assert.ok(EQUIPMENT_CATEGORIES.includes('Esotéricos'));
 assert.deepEqual(ESOTERIC_ITEMS.map(i=>[i.name,i.cost,i.load,getEquipmentUseRule(i).uses]),[
  ['Ampliador',1,.5,1],['Perturbador',2,.5,1],['Potencializador',2,.5,1],['Prolongador',1,.5,1],['Componentes Ritualísticos',1,1,20]]);
 assert.deepEqual([...ESOTERIC_ELEMENTS].sort(),['Conhecimento','Energia','Morte','Sangue']);
});
test('Esotéricos: catalisadores agrupam só com o mesmo elemento e são consumidos ao usar',()=>{
 const gear=[],item=getVulcanItem(AMPLIFIER);
 addCatalogEquipment(gear,item,'a',{element:'Morte'});
 addCatalogEquipment(gear,item,'b',{element:'Morte'});
 addCatalogEquipment(gear,item,'c',{element:'Energia'});
 assert.deepEqual(gear.map(g=>[g.name,g.quantity]),[['Ampliador (Morte)',2],['Ampliador (Energia)',1]]);
 changeEquipmentUses(gear[1],-1);
 assert.equal(gear[1].quantity,0);assert.equal(inventoryUsedSlots(gear),1);
});
test('Esotéricos: elemento e componentes restantes sobrevivem ao salvamento, mesmo renomeando',()=>{
 const c=makeCharacter('Teste');
 const pack=addCatalogEquipment(c.gear,getVulcanItem(COMPONENTS),'p',{element:'Conhecimento'});
 changeEquipmentUses(pack,-5);pack.name='Bolsa';
 const saved=normalizeCharacter(JSON.parse(JSON.stringify(c))).gear[0];
 assert.equal(saved.modifications.elemento,'Conhecimento');
 assert.deepEqual(saved.consumable,{remaining:15,total:20});
});
test('Esotéricos: mestre escolhe o elemento e gasta 5 componentes por ritual',()=>{
 const items=[],ui={...createNpcInventoryUI(),category:'Esotéricos',selected:COMPONENTS,element:'Energia'};
 assert.ok(addNpcCatalogItem(items,COMPONENTS,[],'Fogo',false,ui.element).ok);
 const html=renderNpcInventory(items,ui,new Set([items[0].id]));
 assert.match(html,/data-gm-inventory-control="element"/);
 assert.match(html,/data-delta="-5"[^>]*>− Usar 5</);
 assert.equal(items[0].name,'Componentes Ritualísticos (Energia)');
});
