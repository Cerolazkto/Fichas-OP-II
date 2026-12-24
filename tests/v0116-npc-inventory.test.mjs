import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {FEAR_ELEMENTS,createGmSheet,normalizeGmSheet,normalizeGmCollection,normalizeNpcItems} from '../gm-data.js';
import {renderGmEditor,renderGmReadOnlySheet,renderGmScreen} from '../gm-view.js';
import {createNpcInventoryUI,renderNpcInventory,addNpcCustomItem,npcRocketAction} from '../gm-inventory.js';
import {setProtectionEquipped,spendArmorPoint,changeEquipmentUses} from '../equipment.js';
import {savedItem} from './legado.mjs';
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../style.css',import.meta.url),'utf8');
test('v0.1.16: Outra categoria excluída; backups com Outro migram para um elemento válido',()=>{
 assert.deepEqual(FEAR_ELEMENTS,['Sangue','Morte','Conhecimento','Energia','Medo']);
 const old=createGmSheet('monster');old.element='Outro';old.elements=['Outro','Medo'];
 const n=normalizeGmSheet(old);assert.equal(n.element,'Sangue');assert.deepEqual(n.elements,['Sangue','Medo']);
 assert.ok(!renderGmEditor(n).includes('value="Outro"'));
 for(const el of FEAR_ELEMENTS)assert.ok(renderGmEditor(n).includes(`data-gm-element="${el}"`));
});
test('v0.1.16: NPC dispõe do arsenal dos personagens dentro da ficha',()=>{
 const s=createGmSheet('npc');const ui=createNpcInventoryUI();
 const html=renderGmEditor(s,{inventoryState:ui,expandedNpcItems:new Set()});
 for(const marker of ['Inventário do NPC','Arsenal da Van','data-action="gm-inv-add-catalog"','data-action="gm-inv-add-custom"'])assert.ok(html.includes(marker),marker);
 assert.ok(!html.includes('data-action="gm-add-entry" data-entry-type="items"'));
 assert.equal(s.profile,undefined);assert.deepEqual(s.attributes,{fisico:6,mente:6,emocao:6});
 assert.ok(html.includes('NPCs não gastam espaços de compra'));
 assert.ok(!renderGmEditor(createGmSheet('monster')).includes('Inventário do NPC'));
});
test('v0.1.16: item antigo de NPC mantém o contador de usos',()=>{
 const items=[savedItem('mesa_pote_veneno',{name:'Pote de Veneno'})];
 assert.deepEqual(items[0].consumable,{remaining:4,total:4});
 changeEquipmentUses(items[0],-2);assert.equal(items[0].consumable.remaining,2);
 const saved=normalizeGmSheet({...createGmSheet('npc'),items:JSON.parse(JSON.stringify(items))});
 assert.equal(saved.items[0].consumable.remaining,2);
 const expanded=renderNpcInventory(saved.items,createNpcInventoryUI(),new Set([items[0].id]));
 assert.ok(expanded.includes('Usos restantes'));assert.ok(expanded.includes('data-action="gm-inv-stock"'));
 assert.ok(expanded.includes('Pote de Veneno'));
});
test('v0.1.16: proteções de NPC mantêm modificações, vestida, pontos de armadura no backup',()=>{
 const items=[savedItem('mesa_colete_tatico',{modifications:{reforcada:true,isolante:'Frio'}})];
 assert.equal(items[0].armorPoints.current,4);
 assert.ok(setProtectionEquipped(items,items[0].id,true).ok);
 assert.ok(spendArmorPoint(items[0]).ok);
 const restored=normalizeGmSheet({...createGmSheet('npc'),items});
 assert.equal(restored.items[0].armorPoints.current,3);
 assert.equal(restored.items[0].modifications.isolante,'Frio');
 assert.equal(restored.items[0].equipped,true);
 const html=renderGmEditor(restored,{inventoryState:createNpcInventoryUI(),expandedNpcItems:new Set([restored.items[0].id])});
 assert.ok(html.includes('PONTOS DE ARMADURA'));
 assert.ok(html.includes('data-action="gm-inv-armor-spend"'));
 assert.ok(html.includes('data-action="gm-inv-equip"'));
});
test('v0.1.16: legado de NPC com itens simples migra sem perder nomes, notas ou quantidades',()=>{
 const old=createGmSheet('npc');old.items=[{id:'old-id',name:'Corda',quantity:3,notes:'Usada na torre'}];
 const next=normalizeGmSheet(old);assert.equal(next.items[0].id,'old-id');assert.equal(next.items[0].name,'Corda');assert.equal(next.items[0].quantity,3);assert.equal(next.items[0].notes,'Usada na torre');
 assert.equal(next.items[0].category,'Livre');
 assert.ok(renderGmReadOnlySheet(next).includes('×3'));
 assert.ok(renderNpcInventory(next.items,createNpcInventoryUI(),new Set()).includes('Corda'));
});
test('v0.1.16: edição de NPC é isolada do inventário de agentes; dados de jogador seguem consulta somente leitura',()=>{
 for(const pattern of ['gmInventoryCurrent','gmInventoryEditField','gmInventoryAction','saveGM()','data-gm-item-id'])assert.ok(app.includes(pattern),pattern);
 const npc=createGmSheet('npc');addNpcCustomItem(npc.items);
 const editor=renderGmScreen({mode:'editor',sheets:[npc],remote:[],sharedIndex:[],editId:npc.id,isMaster:true,inventoryState:createNpcInventoryUI(),expandedNpcItems:new Set()});
 assert.ok(editor.includes('gm-inventory-panel'));
 assert.ok(!editor.includes('data-kind="gear"'));
 assert.ok(css.includes('.gm-inventory-card'));
 const build=fs.readFileSync(new URL('../scripts/build.mjs',import.meta.url),'utf8');assert.ok(build.includes("'gm-inventory.js'"));const server=fs.readFileSync(new URL('../server.mjs',import.meta.url),'utf8');assert.ok(server.includes("'/gm-inventory.js':'gm-inventory.js'"));
 const playerHTML=renderGmScreen({mode:'token',isMaster:false,sheets:[],remote:[],characters:[],tokenLink:{kind:'npc',id:npc.id},tokenId:'abc',playerId:'j',standalone:false});
 assert.ok(playerHTML.includes('reservada ao mestre'));
 assert.ok(!playerHTML.includes('gm-inv-add-catalog'));
});
test('v0.1.16: lança-foguetes antigo de NPC ainda recarrega da reserva',()=>{
 const items=[{id:'g',weapon:{family:'fogo',proficiency:'Tática',hands:2,ammoType:'Foguetes',rocketLoaded:false,mods:{}}},{id:'a',ammo:{type:'Foguetes',remaining:1,total:1}}];
 assert.ok(npcRocketAction(items,'g','reload').ok);assert.equal(items[1].ammo.remaining,0);
 assert.ok(npcRocketAction(items,'g','fire').ok);assert.equal(npcRocketAction(items,'g','reload').ok,false);
});
