import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPON_FAMILIES,weaponStats} from '../weapons.js';
import {weaponModDescription} from '../equipment.js';
import {VULCAN_VOCATIONS,vocationPrerequisite} from '../vulcan.js';
import {makeCharacter,makeExport,parseCollection} from '../core.js';

test('v0.1.14: custos das seis armas e nenhuma sobretaxa automática para fogo',()=>{
 assert.deepEqual([1,2].flatMap(h=>['Improvisada','Simples','Tática'].map(p=>weaponStats({hands:h,proficiency:p}).cost)),[0,2,5,0,4,7]);
 assert.equal(weaponStats({hands:1,proficiency:'Tática',family:'fogo'}).cost,5);
 assert.deepEqual(WEAPON_FAMILIES.map(x=>x.id),['branca','disparo','fogo']);
});
test('v0.1.14: Afiada II, Maciça, Precisão II aplicam bônus acumulados corretos',()=>{
 const sword={family:'branca',damageType:'corte',proficiency:'Tática',hands:1,mods:{afiada:2,macica:1}};
 assert.equal(weaponStats({...sword}).damage,'RA+12');
 assert.equal(weaponStats({...sword}).attackBonus,2);
 const bow={family:'disparo',proficiency:'Tática',hands:2,mods:{precisao:2}};
 assert.equal(weaponStats({...bow}).attackBonus,8);
 assert.match(weaponModDescription({...sword,mods:{afiada:2}}),/RA\+7/);
});
test('v0.1.14: crítico com Calibre Grosso usa RA + RB + RB; pode combinar com Mira Laser',()=>{
 const w={family:'fogo',proficiency:'Tática',hands:1,mods:{calibre_grosso:1,mira_laser:1}};
 const x=weaponStats(w);
 assert.equal(x.normalDamage,'RA+RB+5');assert.equal(x.criticalDamage,'RA+RB+RB+5');
 assert.equal(x.attackBonus,3);
});
test('v0.1.14: vocações aprovadas requerem treinamento e preservam especialidade',()=>{
 const required={assombrado:'ocultismo',diligente:'escolha',explorador:'sobrevivencia',herborista:'sobrevivencia',vigia:'percepcao',fotografo:'percepcao',adestrador:'sobrevivencia',farmaceutico:'medicina',sobrevivente:'vigor',herdeiro:'aptidao',ferreiro:'aptidao'};
 for(const [id,skill] of Object.entries(required)){const v=VULCAN_VOCATIONS.find(x=>x.id===id);assert.equal(v.skill,skill);assert.equal(vocationPrerequisite(makeCharacter(),v).valid,false);}
 assert.equal(VULCAN_VOCATIONS.find(v=>v.id==='herdeiro').specialty,'Burocracia');
});
test('v0.1.14: equipamento com modificações e reservas sobrevive a exportar/importar',()=>{
 const c=makeCharacter('Teste');c.gear.push({id:'test',name:'Pacote de Balas Longas Explosivas',category:'Munições',load:1,quantity:2,ammo:{type:'Balas',calibre:'Grosso',modification:'explosiva',remaining:4,total:10,perPack:5}});
 const gun={family:'fogo',proficiency:'Tática',hands:1,mods:{calibre_grosso:1,mira_laser:1}};
 c.gear.push({id:'g',name:'Pistola',quantity:1,notes:'Arma',cost:10,load:2,category:'Armas',weapon:gun});
 c.relations='Uma anotação antiga';
 const [copy]=parseCollection(makeExport([c]));
 assert.equal(copy.gear[0].ammo.remaining,4);
 assert.equal(copy.gear[1].weapon.mods.mira_laser,1);
 assert.equal(copy.relationEntries[0].name,'Relações anteriores');
 assert.equal(copy.relations,'');
});
