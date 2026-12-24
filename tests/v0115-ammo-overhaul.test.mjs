import test from 'node:test';
import assert from 'node:assert/strict';
import {weaponStats} from '../weapons.js';
import {makeCharacter,normalizeCharacter,makeExport,parseCollection,STORAGE_KEY} from '../core.js';

test('v0.1.15: migração de flechas curtas/grossas e Balas Grosso preserva quantidade e notas',()=>{
 const c=makeCharacter('Teste');
 c.gear=[
  {id:'a1',name:'Pacote de Flechas Grossas',category:'Munições',quantity:2,notes:'Minhas flechas',ammo:{type:'Flechas',calibre:'Grosso',modification:'comum',remaining:7,total:10,perPack:5}},
  {id:'b1',name:'Pacote de Balas Longas',category:'Munições',quantity:2,notes:'Reserva antiga',ammo:{type:'Balas',calibre:'Grosso',modification:'comum',remaining:4,total:10,perPack:5}},
  {id:'w1',name:'Rifle',category:'Armas',quantity:1,weapon:{family:'fogo',proficiency:'Tática',hands:2,ammoType:'Balas',mods:{}}}
 ];
 const copy=normalizeCharacter(c);
 assert.equal(copy.gear[0].name,'Pacote de Flechas');
 assert.equal(copy.gear[0].ammo.calibre,'Único');assert.equal(copy.gear[0].ammo.remaining,7);assert.equal(copy.gear[0].notes,'Minhas flechas');
 assert.equal(copy.gear[1].ammo.calibre,'Longo');assert.equal(copy.gear[1].ammo.total,10);
 assert.equal(copy.gear[2].weapon.ammoType,'Balas Longas');
 const [again]=parseCollection(makeExport([copy]));
 assert.equal(again.gear[0].ammo.remaining,7);assert.equal(again.gear[1].notes,'Reserva antiga');
 assert.equal(again.gear[2].weapon.ammoType,'Balas Longas');
 assert.equal(STORAGE_KEY,'ficha-op2-comunidade/v1');
});
test('armas antigas com munição especial mantêm o dano calculado',()=>{
 const damage=o=>weaponStats({family:'fogo',...o})?.normalDamage;
 assert.equal(damage({proficiency:'Simples',hands:1,ammoType:'Balas Curtas'}),'RA+3');
 assert.equal(damage({proficiency:'Simples',hands:1,ammoType:'Balas Longas'}),'RA+5');
 assert.equal(damage({proficiency:'Tática',hands:2,ammoType:'Foguetes'}),'RA+4d12');
 assert.equal(damage({proficiency:'Tática',hands:1,ammoType:'Foguetes'}),undefined);
});
