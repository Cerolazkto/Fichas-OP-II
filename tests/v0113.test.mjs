import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {VULCAN_ITEMS,PROTECTION_ITEMS,EQUIPMENT_CATALOG,EQUIPMENT_CATEGORIES,getVulcanItem} from '../vulcan.js';
import {makeCharacter,makeExport,parseCollection} from '../core.js';
const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
const css=await readFile(new URL('../style.css',import.meta.url),'utf8');
const icon=await readFile(new URL('../icon.svg',import.meta.url),'utf8');

test('preserva catálogo original e adiciona apenas três proteções da mesa',()=>{
 assert.equal(VULCAN_ITEMS.length,73);
 assert.equal(PROTECTION_ITEMS.length,3);
 assert.equal(EQUIPMENT_CATALOG.length,76);
 assert.equal(new Set(EQUIPMENT_CATALOG.map(i=>i.id)).size,76);
 assert.ok(EQUIPMENT_CATEGORIES.includes('Proteções'));
 assert.deepEqual(PROTECTION_ITEMS.map(i=>i.name),['Capacete','Colete à prova de balas','Escudo policial']);
});
test('proteções exibem descrição narrativa, mecânica e PC/carga definidos pela mesa',()=>{
 const [helmet,vest,shield]=PROTECTION_ITEMS;
 assert.equal(helmet.armor,1);
 assert.equal(vest.armor,2);
 assert.deepEqual(PROTECTION_ITEMS.map(i=>[i.cost,i.load]),[[1,1],[2,1],[2,2]]);
 assert.match(helmet.effect,/Fornece 1 ponto de armadura/);
 assert.match(vest.effect,/Fornece 2 pontos de armadura/);
 assert.match(shield.effect,/falha em um teste oposto de ataque.*maior que 7.*reduz a RB do dano recebido/);
 for(const item of PROTECTION_ITEMS){
  assert.ok(item.description.length>55);
  assert.ok(Number.isInteger(item.cost) && item.cost>0);
  assert.ok(Number.isInteger(item.load) && item.load>0);
  assert.equal(item.sourcePage,null);
  assert.equal(item.origin,'mesa');
  assert.strictEqual(getVulcanItem(item.id),item);
 }
 assert.match(app,/class="protection-mechanics"/);
 assert.ok(app.indexOf('catalogItem.description')<app.indexOf('catalogItem.effect'));
 assert.match(app,/EQUIPMENT_CATEGORIES\.map/);
 assert.match(app,/notes:item\.origin===\'mesa\'/);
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
 assert.match(app,/c\.economy\.pcCurrent-=item\.cost/);
 assert.match(app,/cost:item\.cost,load:item\.load/);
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
