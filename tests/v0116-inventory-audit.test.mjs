import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCharacter,derive,normalizeCharacter} from '../core.js';
import {getVulcanItem,VULCAN_ITEMS,getEquipmentUseRule,VULCAN_ITEM_EFFECTS} from '../vulcan.js';
import {isBackpack,backpackSpace,backpackCapacityBonus,setBackpackEquipped,inventoryUsedSlots,reconcileBackpacks} from '../equipment.js';
import {savedItem} from './legado.mjs';
const REF=VULCAN_ITEMS.find(x=>x.name==='Mochila');
const backpack=(gear,id,upgraded=false)=>{const item=savedItem(REF.id,{id,name:'Mochila',load:0,modifications:upgraded?{mochila_ampliada:true}:{}});gear.push(item);return item;};

test('v0.1.16 mochila: ocupa zero espaços, só acrescenta +4 ao ser vestida',()=>{
 const c=makeCharacter();const item=backpack(c.gear,'mochila');
 assert.ok(isBackpack(item));assert.equal(item.load,0);assert.equal(item.cost,1);
 assert.equal(derive(c).inventoryCapacity,6);
 assert.ok(setBackpackEquipped(c.gear,item.id,true));assert.equal(derive(c).inventoryCapacity,10);
 assert.equal(backpackSpace(item),4);assert.equal(inventoryUsedSlots(c.gear),0);
 assert.ok(setBackpackEquipped(c.gear,item.id,false));assert.equal(derive(c).inventoryCapacity,6);
});
test('v0.1.16 mochila: não acumula duas; ao vestir outra, a primeira é guardada',()=>{
 const c=makeCharacter();
 const a=backpack(c.gear,'a'),b=backpack(c.gear,'b',true);
 setBackpackEquipped(c.gear,'a',true);assert.equal(derive(c).backpackBonus,4);
 setBackpackEquipped(c.gear,'b',true);assert.equal(a.equipped,false);assert.equal(derive(c).backpackBonus,8);
 a.equipped=true;reconcileBackpacks(c.gear);
 assert.equal(c.gear.filter(x=>x.equipped).length,1);
});
test('v0.1.16 mochila: carga, Fraco por excesso e bônus manual ainda são somados',()=>{
 const c=makeCharacter();c.economy.slotsBonus=2;
 backpack(c.gear,'a');
 c.gear.push({id:'heavy',name:'Carga',quantity:1,load:11});
 assert.equal(derive(c).usedSlots,11);assert.equal(derive(c).inventoryCapacity,8);assert.equal(derive(c).overloaded,true);
 setBackpackEquipped(c.gear,'a',true);assert.equal(derive(c).inventoryCapacity,12);assert.equal(derive(c).overloaded,false);
});
test('v0.1.16 mochila: dados antigos migram sem perder notas, upgrade e estado',()=>{
 const c=makeCharacter();
 const item=backpack(c.gear,'m',true);item.notes='Mochila vermelha';
 setBackpackEquipped(c.gear,'m',true);
 const result=normalizeCharacter(JSON.parse(JSON.stringify(c)));
 assert.equal(result.gear[0].notes,'Mochila vermelha');assert.equal(result.gear[0].modifications.mochila_ampliada,true);
 assert.equal(result.gear[0].equipped,true);assert.equal(derive(result).inventoryCapacity,14);
 const legacy=normalizeCharacter({...c,gear:[{id:'old',name:'Mochila',sourceId:REF.id,quantity:1,cost:1,load:null,notes:'legacy'}]});
 assert.equal(derive(legacy).inventoryCapacity,6);
 assert.ok(setBackpackEquipped(legacy.gear,'old',true));assert.equal(derive(legacy).inventoryCapacity,10);
});
test('v0.1.16 catálogo: todos os 73 itens estão descritos e 25 têm controles de uso',()=>{
 assert.equal(VULCAN_ITEMS.length,73);
 assert.ok(VULCAN_ITEMS.every(x=>typeof VULCAN_ITEM_EFFECTS[x.name]==='string'&&VULCAN_ITEM_EFFECTS[x.name].length>0));
 assert.equal(VULCAN_ITEMS.filter(x=>getEquipmentUseRule(x)).length,25);
});
