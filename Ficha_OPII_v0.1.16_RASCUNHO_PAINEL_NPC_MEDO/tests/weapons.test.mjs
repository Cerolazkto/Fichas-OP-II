import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {VULCAN_WEAPON_EXAMPLES,WEAPON_PROFICIENCIES,WEAPON_AMMO_TYPES,weaponStats,ammoPack} from '../weapons.js';

test('PDF lista nove armas de exemplo e não inclui escudo/proteções',()=>{
 assert.equal(VULCAN_WEAPON_EXAMPLES.length,9);
 assert.ok(VULCAN_WEAPON_EXAMPLES.some(w=>w.name==='Lança de javali'&&w.damage==='RA+2'));
 assert.ok(VULCAN_WEAPON_EXAMPLES.some(w=>w.id==='espada_castelo'&&w.effect.includes('5')));
 assert.ok(VULCAN_WEAPON_EXAMPLES.every(w=>!/[Ee]scudo|[Pp]roteção/.test(w.name)));
 assert.ok(VULCAN_WEAPON_EXAMPLES.every(w=>w.proficiency==null&&w.hands==null));
});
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
test('pacotes de munição: 1 PC, 1 carga e 10 ou 5 ataques',()=>{
 const p=ammoPack({type:'Flechas',calibre:'Curto'});assert.equal(p.cost,1);assert.equal(p.load,1);assert.equal(p.uses,10);
 const g=ammoPack({type:'Balas',calibre:'Longo'});assert.equal(g.uses,10);assert.equal(g.cost,1);
 assert.ok(WEAPON_AMMO_TYPES.includes('Combustível'));
 assert.equal(ammoPack({type:'qualquer',calibre:'Curto'}),null);
});
test('criador de armas na interface, com separação de proteções e compra opcional',async()=>{
 const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
 assert.match(app,/renderWeaponCreator\(\)/);assert.match(app,/data-action="weapon-buy"/);
 assert.match(app,/data-action="weapon-add"/);assert.match(app,/data-action="ammo-buy"/);
 assert.match(app,/stats\.normalDamage/);
 assert.match(app,/c\.economy\.pcCurrent-=totalCost/);
});
