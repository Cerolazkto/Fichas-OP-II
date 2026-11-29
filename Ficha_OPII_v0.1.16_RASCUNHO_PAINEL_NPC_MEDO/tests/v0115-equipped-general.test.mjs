import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeCharacter,makeExport,normalizeCharacter,parseCollection,derive} from '../core.js';
import {getVulcanItem} from '../vulcan.js';
import {addCatalogEquipment,protectionSlotOf,isProtectionEquipped,protectionConflicts,setProtectionEquipped,activeProtectionSummary,spendArmorPoint} from '../equipment.js';
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
function equip(id,i=0){const list=[];const r=getVulcanItem(id);assert.ok(r,`catálogo precisa incluir ${id}`);return addCatalogEquipment(list,r,`equip-${i||id}`);}
function characterWith(...items){const c=makeCharacter('Teste','vulcan');c.gear.push(...items);return c;}

test('v0.1.15: slots separados não se combinam indevidamente e a mesma categoria não acumula',()=>{
 const jacket=equip('mesa_jaqueta_reforcada','jaqueta'),tactical=equip('mesa_colete_tatico','colete');
 const helmet=equip('mesa_capacete','helmet'),mask=equip('mesa_mascara_gas','mask');
 const shield=equip('mesa_escudo_policial','shield'),shield2=equip('mesa_escudo_balistico','shield2'),hazmat=equip('mesa_traje_hazmat','hazmat');
 assert.equal(protectionSlotOf(jacket),'tronco');
 assert.equal(protectionConflicts(jacket,tactical),true);
 assert.equal(protectionConflicts(helmet,mask),true);
 assert.equal(protectionConflicts(shield,shield2),true);
 assert.equal(protectionConflicts(hazmat,jacket),true);
 assert.equal(protectionConflicts(hazmat,mask),true);
 assert.equal(protectionConflicts(hazmat,helmet),true);
 assert.equal(protectionConflicts(hazmat,shield),false);
 assert.equal(protectionConflicts(jacket,helmet),false);
 assert.equal(protectionConflicts(mask,shield),false);
});

test('v0.1.15: vestir troca proteção conflitante e mantém escudo independente',()=>{
 const jacket=equip('mesa_jaqueta_reforcada','jaqueta'),tactical=equip('mesa_colete_tatico','colete');
 const helmet=equip('mesa_capacete','helmet'),mask=equip('mesa_mascara_gas','mask');
 const shield=equip('mesa_escudo_policial','shield'),hazmat=equip('mesa_traje_hazmat','hazmat');
 const list=[jacket,tactical,helmet,mask,shield,hazmat];
 assert.equal(setProtectionEquipped(list,jacket.id).ok,true);
 assert.equal(setProtectionEquipped(list,shield.id).ok,true);
 assert.deepEqual(setProtectionEquipped(list,tactical.id).unequipped,[jacket.name]);
 assert.equal(jacket.equipped,false);assert.equal(tactical.equipped,true);assert.equal(shield.equipped,true);
 assert.deepEqual(setProtectionEquipped(list,helmet.id).unequipped,[]);
 assert.deepEqual(setProtectionEquipped(list,mask.id).unequipped,[helmet.name]);
 assert.deepEqual(setProtectionEquipped(list,hazmat.id).unequipped,[tactical.name,mask.name]);
 assert.equal(shield.equipped,true);
 assert.equal(setProtectionEquipped(list,hazmat.id,false).ok,true);
 assert.equal(hazmat.equipped,false);
 assert.equal(setProtectionEquipped(list,'missing').ok,false);
});

test('v0.1.15: só proteções em uso conferem Armadura, RD, imunidades e escudo',()=>{
 const tactical=equip('mesa_colete_tatico','colete'),mask=equip('mesa_mascara_gas','mask'),shield=equip('mesa_escudo_balistico','shield');
 tactical.modifications={isolante:'Fogo'};
 const c=characterWith(tactical,mask,shield);
 assert.equal(derive(c).activeProtection.armorPoints,0);
 setProtectionEquipped(c.gear,tactical.id);
 setProtectionEquipped(c.gear,shield.id);
 let d=derive(c).activeProtection;
 assert.equal(d.armorPoints,3);assert.deepEqual(d.shields,[shield.name]);
 assert.deepEqual(d.resistances,[{type:'Fogo',rd:3,item:tactical.name}]);
 assert.deepEqual(d.immunities,[]);
 setProtectionEquipped(c.gear,mask.id);d=activeProtectionSummary(c.gear);
 assert.deepEqual(d.immunities,[mask.name]);
 assert.equal(spendArmorPoint(tactical).ok,true);
 assert.equal(activeProtectionSummary(c.gear).armorPoints,2);
 setProtectionEquipped(c.gear,tactical.id,false);
 assert.equal(activeProtectionSummary(c.gear).armorPoints,0);
});

test('v0.1.15: backup preserva vestidas e guarda conflitos importados sem perder equipamento',()=>{
 const jacket=equip('mesa_jaqueta_reforcada','j'),tactical=equip('mesa_colete_tatico','t');
 const mask=equip('mesa_mascara_gas','m'),shield=equip('mesa_escudo_policial','s');
 const c=characterWith(jacket,tactical,mask,shield);
 jacket.equipped=true;tactical.equipped=true;mask.equipped=true;shield.equipped=true;
 const restored=normalizeCharacter(c);
 assert.deepEqual(restored.gear.map(x=>x.equipped),[true,false,true,true]);
 assert.equal(restored.gear[1].armorPoints.current,3);
 const [again]=parseCollection(JSON.parse(JSON.stringify(makeExport([restored]))));
 assert.deepEqual(again.gear.map(x=>x.equipped),[true,false,true,true]);
 assert.equal(again.gear[1].armorPoints.current,3);
 const legacy={...c,gear:c.gear.map(({equipped,...x})=>x)};
 assert.deepEqual(normalizeCharacter(legacy).gear.map(x=>x.equipped),[false,false,false,false]);
});

test('v0.1.15: cards de itens comuns só editáveis quando expandidos; resumo mantém nome e quantidade',()=>{
 assert.match(app,/function renderGeneralItemCard\(item\)/);
 assert.match(app,/data-action="general-card-toggle"/);
 assert.match(app,/data-action="general-card-edit"/);
 assert.match(app,/class="op-general-editor"/);
 assert.match(app,/data-prop="quantity"/);
 assert.match(app,/renderGeneralItemCard\(item\)/);
 assert.match(app,/data-action="protection-equip-toggle"/);
 assert.match(app,/setProtectionEquipped\(c\.gear,id,equip\)/);
 assert.match(app,/data-action="ammo-change"/);
 assert.match(app,/op-quick-item-compact/);
 assert.match(css,/\.op-general-card/);
 assert.match(css,/\.op-protection-equipped-status/);
 assert.match(css,/\.op-general-editor textarea/);
});
