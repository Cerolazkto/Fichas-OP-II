import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {makeCharacter,derive,normalizeCharacter} from '../core.js';
import {getVulcanItem,VULCAN_ITEMS,getEquipmentUseRule,VULCAN_ITEM_EFFECTS} from '../vulcan.js';
import {addCatalogEquipment,isBackpack,backpackSpace,backpackCapacityBonus,setBackpackEquipped,upgradeBackpack,inventoryUsedSlots,reconcileBackpacks} from '../equipment.js';
import {createGmSheet,normalizeGmSheet} from '../gm-data.js';
import {createNpcInventoryUI,addNpcCatalogItem,renderNpcInventory} from '../gm-inventory.js';
import {renderGmEditor} from '../gm-view.js';
const ui=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');

test('v0.1.16 mochila: ocupa zero espaços, só acrescenta +4 ao ser vestida',()=>{
 const c=makeCharacter();const item=addCatalogEquipment(c.gear,VULCAN_ITEMS.find(x=>x.name==='Mochila'),'mochila');
 // source IDs são gerados a partir do catálogo; a compra real deve ter custo e carga corretos.
 assert.ok(isBackpack(item));assert.equal(item.load,0);assert.equal(item.cost,1);
 assert.equal(derive(c).inventoryCapacity,6);
 assert.ok(setBackpackEquipped(c.gear,item.id,true));assert.equal(derive(c).inventoryCapacity,10);
 assert.equal(backpackSpace(item),4);assert.equal(inventoryUsedSlots(c.gear),0);
 assert.ok(setBackpackEquipped(c.gear,item.id,false));assert.equal(derive(c).inventoryCapacity,6);
});
test('v0.1.16 mochila: aprimoramento para 8 com +1 PC e custo corrigido',()=>{
 const c=makeCharacter();const item=addCatalogEquipment(c.gear,VULCAN_ITEMS.find(x=>x.name==='Mochila'),'m');
 assert.equal(upgradeBackpack(item),true);assert.equal(item.cost,2);
 assert.equal(upgradeBackpack(item),false);assert.equal(item.cost,2);
 setBackpackEquipped(c.gear,'m',true);
 assert.equal(derive(c).inventoryCapacity,14);
 const fromCatalog=addCatalogEquipment(c.gear,VULCAN_ITEMS.find(x=>x.name==='Mochila'),'m2',{backpackUpgraded:true});
 assert.equal(fromCatalog.cost,2);assert.equal(c.gear.length,2);
});
test('v0.1.16 mochila: não acumula duas; ao vestir outra, a primeira é guardada',()=>{
 const c=makeCharacter();const ref=VULCAN_ITEMS.find(x=>x.name==='Mochila');
 const a=addCatalogEquipment(c.gear,ref,'a'),b=addCatalogEquipment(c.gear,ref,'b',{backpackUpgraded:true});
 setBackpackEquipped(c.gear,'a',true);assert.equal(derive(c).backpackBonus,4);
 setBackpackEquipped(c.gear,'b',true);assert.equal(a.equipped,false);assert.equal(derive(c).backpackBonus,8);
 a.equipped=true;reconcileBackpacks(c.gear);
 assert.equal(c.gear.filter(x=>x.equipped).length,1);
});
test('v0.1.16 mochila: carga, Fraco por excesso e bônus manual ainda são somados',()=>{
 const c=makeCharacter();c.economy.slotsBonus=2;
 const ref=VULCAN_ITEMS.find(x=>x.name==='Mochila');const backpack=addCatalogEquipment(c.gear,ref,'a');
 c.gear.push({id:'heavy',name:'Carga',quantity:1,load:11});
 assert.equal(derive(c).usedSlots,11);assert.equal(derive(c).inventoryCapacity,8);assert.equal(derive(c).overloaded,true);
 setBackpackEquipped(c.gear,'a',true);assert.equal(derive(c).inventoryCapacity,12);assert.equal(derive(c).overloaded,false);
});
test('v0.1.16 mochila: dados antigos migram sem perder notas, upgrade e estado',()=>{
 const c=makeCharacter();const ref=VULCAN_ITEMS.find(x=>x.name==='Mochila');
 const item=addCatalogEquipment(c.gear,ref,'m',{backpackUpgraded:true});item.notes='Mochila vermelha';
 setBackpackEquipped(c.gear,'m',true);
 const result=normalizeCharacter(JSON.parse(JSON.stringify(c)));
 assert.equal(result.gear[0].notes,'Mochila vermelha');assert.equal(result.gear[0].modifications.mochila_ampliada,true);
 assert.equal(result.gear[0].equipped,true);assert.equal(derive(result).inventoryCapacity,14);
 const legacy=normalizeCharacter({...c,gear:[{id:'old',name:'Mochila',sourceId:ref.id,quantity:1,cost:1,load:null,notes:'legacy'}]});
 assert.equal(derive(legacy).inventoryCapacity,6);
 assert.ok(setBackpackEquipped(legacy.gear,'old',true));assert.equal(derive(legacy).inventoryCapacity,10);
});
test('v0.1.16 NPC: aplica mochila na capacidade usando seu Físico e preserva no backup',()=>{
 const npc=createGmSheet('npc');npc.attributes.fisico=8;
 const result=addNpcCatalogItem(npc.items,VULCAN_ITEMS.find(x=>x.name==='Mochila').id,[],'Fogo',true);
 assert.ok(result.ok);assert.equal(result.item.cost,2);
 const start=renderGmEditor(npc,{inventoryState:createNpcInventoryUI(),expandedNpcItems:new Set([result.item.id])});
 assert.ok(start.includes('0 / 8'));
 setBackpackEquipped(npc.items,result.item.id,true);
 const saved=normalizeGmSheet(npc);
 const html=renderGmEditor(saved,{inventoryState:createNpcInventoryUI(),expandedNpcItems:new Set([result.item.id])});
 assert.ok(html.includes('0 / 16'));assert.ok(html.includes('gm-inv-backpack-toggle'));
 assert.equal(saved.items[0].modifications.mochila_ampliada,true);
});
test('v0.1.16 UI da mochila tem compra com upgrade, vestir, guardar e aprimorar no inventário',()=>{
 for(const key of ['data-catalog-backpack-upgrade','backpack-toggle','backpack-upgrade','catalogBackpackUpgrade','item.equipped'])assert.ok(ui.includes(key),key);
 assert.ok(renderNpcInventory([addCatalogEquipment([],VULCAN_ITEMS.find(x=>x.name==='Mochila'),'z')],createNpcInventoryUI(),new Set(['z']),6).includes('gm-inv-backpack-upgrade'));
});
test('v0.1.16 catálogo: todos os 73 itens estão descritos e 25 têm controles de uso',()=>{
 assert.equal(VULCAN_ITEMS.length,73);
 assert.ok(VULCAN_ITEMS.every(x=>typeof VULCAN_ITEM_EFFECTS[x.name]==='string'&&VULCAN_ITEM_EFFECTS[x.name].length>0));
 assert.equal(VULCAN_ITEMS.filter(x=>getEquipmentUseRule(x)).length,25);
});
