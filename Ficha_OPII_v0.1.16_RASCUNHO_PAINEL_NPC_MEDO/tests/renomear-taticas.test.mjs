import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {weaponStats,WEAPON_PROFICIENCIES} from '../weapons.js';
import {normalizeCharacter,makeCharacter,makeExport,parseCollection} from '../core.js';
import {VULCAN_VOCATIONS} from '../vulcan.js';

const app=await readFile(new URL('../app.js',import.meta.url),'utf8');

test('classificação Tática mantém os danos e bônus de antiga Marcial',()=>{
 assert.deepEqual(WEAPON_PROFICIENCIES,['Improvisada','Simples','Tática']);
 assert.equal(weaponStats({proficiency:'Tática',hands:1}).damage,'RA+5');
 assert.equal(weaponStats({proficiency:'Tática',hands:1}).attackBonus,3);
 assert.equal(weaponStats({proficiency:'Tática',hands:2}).damage,'RA+d12');
 assert.equal(weaponStats({proficiency:'Tática',hands:2}).attackBonus,5);
 assert.equal(weaponStats({proficiency:'Marcial',hands:2}).proficiency,'Tática');
 assert.match(app,/Tática: 5\/7 PC/);
 assert.doesNotMatch(app,/<strong>Marciais:<\/strong>/);
});

test('inventário antigo migra classificação da arma sem alterar anotações livres',()=>{
 const c=makeCharacter();c.gear=[
  {id:'a',name:'Machado',category:'Armas',quantity:1,cost:1,load:2,notes:'Arma corpo a corpo · Marcial · 2 mão(s) · Dano RA+d12 · Bônus no ataque +5 · Luta · Alcance Curto'},
  {id:'b',name:'Lembrança',category:'Livre',quantity:1,cost:0,load:1,notes:'Estudo de arte marcial'}
 ];
 const imported=normalizeCharacter(c);
 assert.match(imported.gear[0].notes,/· Tática · 2 mão/);
 assert.match(imported.gear[0].notes,/RA\+d12/);
 assert.equal(imported.gear[0].cost,1);assert.equal(imported.gear[0].load,2);
 assert.equal(imported.gear[1].notes,'Estudo de arte marcial');
 const [roundTrip]=parseCollection(makeExport([imported]));
 assert.equal(roundTrip.gear[0].notes,imported.gear[0].notes);
});

test('Ferreiro usa nomenclatura tática e Aptidão (Ferraria) como pré-requisito',()=>{
 assert.match(VULCAN_VOCATIONS.find(v=>v.id==='ferreiro').description,/equipamentos táticos/i);
 assert.equal(VULCAN_VOCATIONS.filter(v=>!v.skill).length,0);
 const ferreiro=VULCAN_VOCATIONS.find(v=>v.id==='ferreiro');
 assert.equal(ferreiro.skill,'aptidao');assert.equal(ferreiro.specialty,'Ferraria');
});
