import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {VULCAN_ITEMS,PROTECTION_ITEMS,EQUIPMENT_CATALOG,EQUIPMENT_CATEGORIES,getVulcanItem} from '../vulcan.js';
import {makeCharacter,makeExport,parseCollection} from '../core.js';
const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
const css=await readFile(new URL('../style.css',import.meta.url),'utf8');
const icon=await readFile(new URL('../icon.svg',import.meta.url),'utf8');
const equipment=await readFile(new URL('../equipment.js',import.meta.url),'utf8');

test('preserva catálogo base e expande proteções aprovadas na v0.1.14',()=>{
 assert.equal(VULCAN_ITEMS.length,73);
 assert.equal(PROTECTION_ITEMS.length,8);
 assert.equal(EQUIPMENT_CATALOG.length,81);
 assert.equal(new Set(EQUIPMENT_CATALOG.map(i=>i.id)).size,81);
 assert.ok(EQUIPMENT_CATEGORIES.includes('Proteções'));
 assert.ok(PROTECTION_ITEMS.some(i=>i.name==='Traje Hazmat'&&i.cost===4&&i.load===2));
 assert.ok(PROTECTION_ITEMS.some(i=>i.name==='Máscara de Gás'&&i.cost===2&&i.load===.5));
});
test('proteções detalham seus efeitos; catálogo usa valores da mesa',()=>{
 for(const [name,cost,load] of [['Capacete',1,1],['Colete à prova de balas',2,1],['Escudo policial',2,2],['Escudo Balístico',4,3],['Colete Tático',4,2],['Jaqueta Reforçada',1,.5]]){
  const item=PROTECTION_ITEMS.find(i=>i.name===name);
  assert.ok(item,`Faltando ${name}`);assert.equal(item.cost,cost);assert.equal(item.load,load);
  assert.equal(item.origin,'mesa');assert.strictEqual(getVulcanItem(item.id),item);
 }
 assert.match(PROTECTION_ITEMS.find(i=>i.name==='Escudo Balístico').effect,/distância.*RB.*\+3/);
 assert.match(PROTECTION_ITEMS.find(i=>i.name==='Máscara de Gás').effect,/Imunidade/);
 assert.match(app,/class="protection-mechanics"/);
});
test('proteção no inventário continua disponível após backup e não altera fichas existentes',()=>{
 const c=makeCharacter('Teste');
 c.gear.push({id:'protetor',name:'Capacete',quantity:1,notes:PROTECTION_ITEMS[0].effect,sourceId:'mesa_capacete',category:'Proteções',cost:PROTECTION_ITEMS[0].cost,load:PROTECTION_ITEMS[0].load});
 const [back]=parseCollection(JSON.parse(JSON.stringify(makeExport([c]))));
 assert.equal(back.gear.length,1);
 assert.equal(back.gear[0].name,'Capacete');
 assert.equal(back.gear[0].sourceId,'mesa_capacete');
 assert.equal(back.gear[0].cost,1);
 assert.equal(back.gear[0].load,1);
});
test('comprar proteção usa PC definidos e inventário recebe custo e carga',()=>{
 assert.match(app,/if\(item\.cost==null\)return toast/);
 assert.match(app,/c\.economy\.pcCurrent-=totalCost/);
 assert.match(equipment,/cost:item\.cost,load:item\.load/);
 for (const [name,cost,load] of [
  ['Capacete',1,1],
  ['Colete à prova de balas',2,1],
  ['Escudo policial',2,2],
 ]) {
  const item=PROTECTION_ITEMS.find(i=>i.name===name);
  assert.ok(item,`Faltando proteção ${name}`);
  assert.equal(item.cost,cost);
  assert.equal(item.load,load);
 }
});
test('d8 tem caixa e fonte menores e sem cruz, sem alterar outros dados',()=>{
 assert.match(css,/\.op-die\.op-die-octa\{width:28px;min-width:28px;height:29px;min-height:29px/);
 assert.match(css,/\.op-die-octa-value\{[^}]*font-size:15px/);
 assert.match(css,/\.op-mini-skill \.op-die\.op-die-octa\{width:23px;min-width:23px;height:24px;min-height:24px/);
 assert.match(css,/\.op-mini-skill \.op-die\.op-die-octa>\.op-die-octa-value\{font-size:12px/);
 assert.doesNotMatch(app,/M20 1 L20 43 M1 22 L39 22/);
});
test('ícone independente é um papel simples com ponta dobrada',()=>{
 assert.match(icon,/papel com canto dobrado/);
 assert.match(icon,/M41 5V17H53Z/);
 assert.doesNotMatch(icon,/circle|Brasão|Ordem Paranormal/);
});
