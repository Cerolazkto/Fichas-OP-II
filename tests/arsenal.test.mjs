import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ARSENAL_ITEMS,ARSENAL_CATEGORIES,WEAPON_ABILITIES,getArsenalItem,addArsenalItem,arsenalAction,itemSkillBonus,ammoAvailable,weaponDamage,weaponAbilities} from '../arsenal.js';
import {renderArsenalPicker,renderArsenalCard} from '../arsenal-view.js';
import {makeCharacter,derive,parseCollection,makeExport,FIXED_SKILLS} from '../core.js';
import {isLegacyItem} from '../equipment.js';
import {createGmSheet,normalizeGmSheet} from '../gm-data.js';
import {addNpcCatalogItem,createNpcInventoryUI,renderNpcInventory} from '../gm-inventory.js';
import {renderReadOnlyCharacter} from '../gm-view.js';
import {savedItem} from './legado.mjs';

const byName=name=>ARSENAL_ITEMS.find(i=>i.name===name);
const kit=(...names)=>{const c=makeCharacter('Teste','oficial');names.forEach((n,i)=>addArsenalItem(c.gear,byName(n),`i${i}`));return c;};
const act=(c,id,verb)=>arsenalAction(c.gear,id,verb);

test('arsenal: quantidade de itens por categoria do PDF, com ids únicos e dados válidos',()=>{
 assert.deepEqual(ARSENAL_CATEGORIES.map(c=>ARSENAL_ITEMS.filter(i=>i.category===c).length),[8,6,2,4,18,5,10,4,10]);
 assert.equal(new Set(ARSENAL_ITEMS.map(i=>i.id)).size,67);
 for(const i of ARSENAL_ITEMS){
  assert.ok([1,2,3].includes(i.price)&&[0,.5,1,2].includes(i.load)&&i.effect,i.name);
  for(const a of i.weapon?.abilities||[])assert.ok(WEAPON_ABILITIES[a],a);
  if(i.bonus)assert.ok(FIXED_SKILLS.some(s=>s.id===i.bonus.skill),i.name);
  if(i.weapon?.ammo)assert.ok(ARSENAL_ITEMS.some(p=>p.ammo?.type===i.weapon.ammo),i.name);
 }
});
test('arsenal: armas com preço, espaço, dano e habilidades da tabela',()=>{
 const row=n=>{const i=byName(n);return [i.price,i.load,weaponDamage(i),weaponAbilities(i).map(a=>a.name).join(', ')];};
 assert.deepEqual(row('Soco-inglês'),[1,1,'RA+1 Impacto','Ágil, Funcional, Pequena']);
 assert.deepEqual(row('Arco'),[2,1,'RA+1 Perfuração','Disparo (1), Recarga livre']);
 assert.deepEqual(row('Besta'),[2,2,'RA+2 Perfuração','Disparo (1)']);
 assert.deepEqual(row('Submetralhadora'),[3,1,'RA+4 Perfuração','Disparo (20), Fogo, Rajada']);
 assert.deepEqual(row('Espingarda'),[3,2,'RA+5 Perfuração','Disparo (6), Fogo']);
 assert.deepEqual(row('Machado de Bombeiro'),[2,2,'RA+4 Corte','Pungente']);
 assert.deepEqual(row('Espada'),[2,1,'RA+4 Corte','']);
 assert.deepEqual(row('Taser'),[2,2,'Veja o texto','']);
});
test('arsenal: disparar, rajada e recarregar gastam os pacotes, e pacote vazio não ocupa espaço',()=>{
 const c=kit('Submetralhadora','Balas curtas (10)','Balas curtas (10)','Balas longas (10)');
 assert.equal(c.gear.length,3);assert.equal(derive(c).usedSlots,2.5);
 assert.equal(act(c,'i0','fire').ok,false);
 assert.equal(ammoAvailable(c.gear,c.gear[0]),20);
 assert.ok(act(c,'i0','reload').ok);assert.equal(c.gear[0].loaded,20);
 assert.equal(c.gear[1].quantity,0);assert.equal(derive(c).usedSlots,1.5);
 assert.ok(act(c,'i0','burst').ok);assert.ok(act(c,'i0','fire').ok);assert.equal(c.gear[0].loaded,9);
 assert.equal(act(c,'i0','burst').ok,false);assert.equal(act(c,'i0','reload').ok,false);
 assert.equal(arsenalAction(kit('Pistola').gear,'i0','burst').ok,false);
});
test('arsenal: metade das flechas disparadas volta no fim da cena',()=>{
 const c=kit('Arco','Flechas (10)');
 for(let i=0;i<5;i++){act(c,'i0','reload');act(c,'i0','fire');}
 act(c,'i0','reload');
 assert.deepEqual([c.gear[0].loaded,c.gear[1].ammo.remaining],[1,4]);
 assert.ok(act(c,'i1','recover').ok);assert.equal(c.gear[1].ammo.remaining,6);
 assert.equal(act(c,'i1','recover').ok,false);
});
test('arsenal: só dois itens vestidos, bônus nas perícias e mochila de 2 espaços',()=>{
 const c=kit('Amuleto','Mochila','Coturno','Notebook','Máscara Espelhada');
 assert.equal(itemSkillBonus(c.gear,'disciplina'),0);assert.equal(itemSkillBonus(c.gear,'tecnologia'),1);
 assert.ok(act(c,'i0','wear').ok);assert.ok(act(c,'i1','wear').ok);
 assert.equal(itemSkillBonus(c.gear,'disciplina'),1);assert.equal(derive(c).inventoryCapacity,8);
 assert.equal(act(c,'i2','wear').ok,false);
 act(c,'i1','wear');assert.equal(derive(c).inventoryCapacity,6);
 assert.ok(act(c,'i4','wear').ok);assert.equal(itemSkillBonus(c.gear,'percepcao'),-2);
 act(c,'i4','use');assert.equal(itemSkillBonus(c.gear,'percepcao'),0);assert.equal(c.gear[4].equipped,false);
});
test('arsenal: armadura só gasta vestida e o item não se perde ao zerar',()=>{
 const c=kit('Proteção Balística');
 assert.equal(act(c,'i0','armor').ok,false);act(c,'i0','wear');
 assert.ok(act(c,'i0','armor').ok);assert.ok(act(c,'i0','armor').ok);assert.equal(act(c,'i0','armor').ok,false);
 assert.equal(c.gear.length,1);assert.deepEqual(c.gear[0].armorPoints,{current:0,max:2});
});
test('arsenal: consumíveis e estado sobrevivem ao salvar',()=>{
 const c=kit('Cicatrizante','Cicatrizante','Pó Revelador','Pistola','Balas curtas (10)','Proteção Térmica');
 assert.equal(c.gear[0].quantity,2);act(c,'i0','use');act(c,'i2','use');act(c,'i3','reload');act(c,'i3','fire');act(c,'i5','wear');act(c,'i5','armor');
 const [back]=parseCollection(JSON.parse(JSON.stringify(makeExport([c]))));
 const state=x=>x.gear.map(g=>[g.name,g.quantity,g.load,g.loaded,g.equipped,g.consumable,g.ammo,g.armorPoints]);
 assert.deepEqual(state(back),state(c));
 assert.equal(back.gear[0].quantity,1);assert.equal(back.gear[1].consumable.remaining,4);
 const html=renderReadOnlyCharacter(back);assert.match(html,/9\/10 na arma/);assert.match(html,/1\/2 de armadura/);assert.doesNotMatch(html,/undefined|NaN/);
});
test('arsenal: itens antigos saem do catálogo, mas continuam na ficha e são sinalizados',()=>{
 const old=savedItem('mesa_colete_tatico');
 assert.equal(isLegacyItem(old),true);assert.equal(old.load,2);
 assert.equal(isLegacyItem(kit('Pistola').gear[0]),false);assert.equal(isLegacyItem({name:'Diário',quantity:1}),false);
 assert.equal(getArsenalItem('mesa_colete_tatico'),null);
 const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
 assert.doesNotMatch(app,/weapon-buy|ammo-buy|weapon-mod-buy|protection-mod-buy|EQUIPMENT_CATALOG/);
});
test('arsenal: telas mostram todos os itens, e o NPC usa as mesmas ações',()=>{
 const picker=renderArsenalPicker('Todos','',{category:'data-c',item:'data-i'});
 for(const i of ARSENAL_ITEMS){
  assert.ok(picker.includes(`value="${i.id}"`),i.name);
  const c=kit(i.name),html=renderArsenalCard(c.gear[0],c.gear,{expanded:true});
  assert.doesNotMatch(html,/undefined|NaN|null/,i.name);
 }
 const npc=createGmSheet('npc');
 assert.ok(addNpcCatalogItem(npc.items,byName('Revólver').id).ok);assert.equal(addNpcCatalogItem(npc.items,'mesa_capacete').ok,false);
 const saved=normalizeGmSheet(npc),html=renderNpcInventory(saved.items,createNpcInventoryUI(),new Set([saved.items[0].id]));
 assert.match(html,/data-action="gm-inv-do" data-verb="reload"/);assert.match(html,/data-action="gm-inv-remove"/);
});
