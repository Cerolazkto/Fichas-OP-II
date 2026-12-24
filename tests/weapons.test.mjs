import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPON_PROFICIENCIES,weaponStats} from '../weapons.js';

test('regras da mesa v0.1.9 em seis combinações de classificação e mãos',()=>{
 for(const [proficiency,hands,damage,attackBonus,cost,load] of [
  ['Improvisada',1,'RA+1',0,0,1],['Improvisada',2,'RA+2',0,0,1],
  ['Simples',1,'RA+3',0,2,1],['Simples',2,'RA+4',1,4,1],
  ['Tática',1,'RA+5',3,5,2],['Tática',2,'RA+d12',5,7,2]
 ]){
  const result=weaponStats({proficiency,hands});
  assert.equal(result.damage,damage);assert.equal(result.attackBonus,attackBonus);
  assert.equal(result.cost,cost);assert.equal(result.load,load);
 }
 assert.equal(weaponStats({proficiency:''}),null);
 assert.equal(weaponStats({proficiency:'Não reconhecida'}),null);
 assert.equal(weaponStats({proficiency:'Pesada'}),null);
 assert.deepEqual(WEAPON_PROFICIENCIES,['Improvisada','Simples','Tática']);
});
test('arma tática de duas mãos sem sobretaxa automática por fogo',()=>{
 const martial=weaponStats({proficiency:'Tática',hands:2,kind:'ranged'});
 assert.equal(martial.hands,2);assert.equal(martial.damage,'RA+d12');assert.equal(martial.attackBonus,5);
 assert.equal(martial.calibre,'Longo');
 const gun=weaponStats({proficiency:'Tática',hands:2,kind:'ranged',firearm:true});
 assert.equal(gun.cost,7);assert.equal(gun.skill,'Pontaria');
 assert.equal(weaponStats({proficiency:'Simples',hands:1,kind:'melee'}).skill,'Luta');
});
