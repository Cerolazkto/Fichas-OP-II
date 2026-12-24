import test from 'node:test';
import assert from 'node:assert/strict';
import {ESOTERIC_ITEMS} from '../vulcan.js';
import {ARSENAL_CATEGORIES} from '../arsenal.js';
import {changeEquipmentUses} from '../equipment.js';
import {createNpcInventoryUI,renderNpcInventory} from '../gm-inventory.js';
import {savedItem} from './legado.mjs';

test('Esotéricos saíram do catálogo, mas os guardados mantêm elemento e usos',()=>{
 assert.ok(!ARSENAL_CATEGORIES.includes('Esotéricos'));
 for(const ref of ESOTERIC_ITEMS)assert.equal(savedItem(ref.id).sourceId,ref.id);
 const pack=savedItem('mesa_componentes_ritualisticos',{name:'Bolsa',modifications:{elemento:'Conhecimento'}});
 changeEquipmentUses(pack,-5);
 const saved=savedItem(pack.sourceId,JSON.parse(JSON.stringify(pack)));
 assert.equal(saved.modifications.elemento,'Conhecimento');assert.deepEqual(saved.consumable,{remaining:15,total:20});
 assert.match(renderNpcInventory([saved],createNpcInventoryUI(),new Set([saved.id])),/data-delta="-5"[^>]*>− Usar 5</);
});
