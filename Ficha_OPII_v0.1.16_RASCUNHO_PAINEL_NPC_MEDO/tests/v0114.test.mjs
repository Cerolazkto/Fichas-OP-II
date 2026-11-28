import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {WEAPON_FAMILIES,weaponStats,ammoPack,canAddWeaponMod} from '../weapons.js';
import {PROTECTION_MODS,canAddProtectionMod,applyProtectionMod,addWeaponMod,weaponModDescription,createAmmoEntry,changeAmmo,changeCharges,addAmmoPack,prepareArrow} from '../equipment.js';
import {EQUIPMENT_CATALOG,PROTECTION_ITEMS,TABLE_CONSUMABLES,VULCAN_VOCATIONS,vocationPrerequisite} from '../vulcan.js';
import {makeCharacter,normalizeCharacter,makeExport,parseCollection,derive} from '../core.js';
const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
const css=await readFile(new URL('../style.css',import.meta.url),'utf8');

test('v0.1.14: custos das seis armas e nenhuma sobretaxa automática para fogo',()=>{
 assert.deepEqual([1,2].flatMap(h=>['Improvisada','Simples','Tática'].map(p=>weaponStats({hands:h,proficiency:p}).cost)),[0,2,5,0,4,7]);
 assert.equal(weaponStats({hands:1,proficiency:'Tática',family:'fogo'}).cost,5);
 assert.deepEqual(WEAPON_FAMILIES.map(x=>x.id),['branca','disparo','fogo']);
});
test('v0.1.14: modificações de armas respeitam os três tipos de dano',()=>{
 for(const [damageType,allowed,forbidden] of [
  ['corte',['afiada','macica'],['letalidade']],
  ['perfuracao',['afiada','letalidade'],['macica']],
  ['impacto',['macica','letalidade'],['afiada']]
 ]){
  const w={family:'branca',proficiency:'Tática',damageType,mods:{}};
  for(const id of allowed)assert.equal(canAddWeaponMod(w,id),true,`${damageType}+${id}`);
  for(const id of forbidden)assert.equal(canAddWeaponMod(w,id),false,`${damageType}+${id}`);
  assert.equal(canAddWeaponMod(w,'mira_laser'),false);
 }
 assert.equal(canAddWeaponMod({family:'branca',proficiency:'Improvisada',damageType:'corte',mods:{}},'afiada'),false);
});
test('v0.1.14: Mira Laser e Calibre Grosso só para armas de fogo',()=>{
 for(const f of ['branca','disparo'])assert.equal(canAddWeaponMod({family:f,proficiency:'Tática',mods:{}},'mira_laser'),false);
 assert.equal(canAddWeaponMod({family:'fogo',proficiency:'Tática',mods:{}},'mira_laser'),true);
 assert.equal(canAddWeaponMod({family:'fogo',proficiency:'Tática',mods:{}},'calibre_grosso'),true);
 assert.equal(canAddWeaponMod({family:'disparo',proficiency:'Tática',mods:{}},'precisao'),true);
 assert.equal(canAddWeaponMod({family:'fogo',proficiency:'Tática',mods:{}},'precisao'),false);
});
test('v0.1.14: Afiada II, Maciça, Precisão II aplicam bônus acumulados corretos',()=>{
 const sword={family:'branca',damageType:'corte',proficiency:'Tática',hands:1,mods:{afiada:2,macica:1}};
 assert.equal(weaponStats({...sword}).damage,'RA+12');
 assert.equal(weaponStats({...sword}).attackBonus,2);
 const bow={family:'disparo',proficiency:'Tática',hands:2,mods:{precisao:2}};
 assert.equal(weaponStats({...bow}).attackBonus,8);
 const entry={name:'Espada',cost:5,weapon:{...sword,mods:{}}};
 assert.equal(addWeaponMod(entry,'afiada'),true);assert.equal(addWeaponMod(entry,'afiada'),true);
 assert.equal(addWeaponMod(entry,'afiada'),false);assert.equal(entry.cost,7);
 assert.match(weaponModDescription(entry.weapon),/RA\+7/);
});
test('v0.1.14: crítico com Calibre Grosso usa RA + RB + RB; pode combinar com Mira Laser',()=>{
 const w={family:'fogo',proficiency:'Tática',hands:1,mods:{calibre_grosso:1,mira_laser:1}};
 const x=weaponStats(w);
 assert.equal(x.normalDamage,'RA+RB+5');assert.equal(x.criticalDamage,'RA+RB+RB+5');
 assert.equal(x.attackBonus,3);
});
test('v0.1.14: munições curtas, longas, flechas comuns/explosivas custam corretamente',()=>{
 for(const [type,calibre,modification,cost,uses] of [
  ['Balas','Curto','comum',0,10],['Balas','Grosso','comum',1,10],
  ['Balas','Curto','explosiva',2,10],['Balas','Grosso','explosiva',3,10],
  ['Flechas','Curto','comum',1,10],['Flechas','Grosso','comum',1,10],
  ['Flechas','Curto','explosiva',3,10],['Flechas','Grosso','explosiva',3,10]
 ]){const p=ammoPack({type,calibre,modification});assert.ok(p);assert.equal(p.cost,cost);assert.equal(p.uses,uses);assert.equal(p.load,1);}
 assert.match(ammoPack({type:'Balas',calibre:'Grosso'}).name,/Balas Longas/);
 assert.equal(ammoPack({type:'Cartuchos',calibre:'Curto',modification:'explosiva'}),null);
});
test('v0.1.14: reserva manual mantém pacotes zerados, restaura até limite de compra',()=>{
 const entry=createAmmoEntry(ammoPack({type:'Balas',calibre:'Curto'}),'ammo1');
 for(let i=0;i<12;i++)changeAmmo(entry,-1);
 assert.equal(entry.ammo.remaining,0);assert.equal(entry.quantity,1);
 for(let i=0;i<12;i++)changeAmmo(entry,1);
 assert.equal(entry.ammo.remaining,10);
 addAmmoPack(entry);assert.equal(entry.quantity,2);assert.equal(entry.ammo.remaining,20);
});
test('v0.1.14: prepara flechas venenosas e flamejantes, sem duplicar estoque de flechas',()=>{
 const arrows=createAmmoEntry(ammoPack({type:'Flechas',calibre:'Curto'}),'a');
 const poison={name:'Pote de Veneno',quantity:1,consumable:{remaining:4,total:4}};
 const oil={name:'Pote de Óleo',quantity:1,consumable:{remaining:4,total:4}};
 const gear=[arrows,poison,oil];
 assert.equal(prepareArrow(gear,'Curto','venenosa','v').ok,true);
 assert.equal(arrows.ammo.remaining,9);assert.equal(poison.consumable.remaining,3);
 assert.equal(gear.find(g=>g.name.includes('Venenosas')).ammo.remaining,1);
 assert.equal(prepareArrow(gear,'Curto','flamejante','f').ok,true);
 assert.equal(arrows.ammo.remaining,8);assert.equal(oil.consumable.remaining,3);
 assert.equal(gear.filter(g=>g.ammo).reduce((sum,g)=>sum+g.ammo.remaining,0),10);
 assert.equal(changeCharges(poison,-1),true);
});
test('v0.1.14: proteções especializadas e modificações mutuamente exclusivas',()=>{
 const gas=PROTECTION_ITEMS.find(i=>i.name==='Máscara de Gás');
 const haz=PROTECTION_ITEMS.find(i=>i.name==='Traje Hazmat');
 const ballistic=PROTECTION_ITEMS.find(i=>i.name==='Escudo Balístico');
 assert.deepEqual([gas.cost,gas.load,haz.cost,haz.load,ballistic.cost,ballistic.load],[2,.5,4,2,4,3]);
 assert.match(ballistic.effect,/corpo a corpo reduz 2/);
 assert.equal(TABLE_CONSUMABLES.length,2);
 const item={category:'Proteções',protectionSlot:'tronco',load:1,modifications:{}};
 assert.equal(applyProtectionMod(item,'reforcada'),true);
 assert.equal(canAddProtectionMod(item,'leve'),false);
 assert.equal(canAddProtectionMod(item,'amortecedora'),true);
 assert.equal(applyProtectionMod(item,'amortecedora'),true);
 assert.equal(item.load,2);
 const other={category:'Proteções',protectionSlot:'tronco',load:2,modifications:{}};
 assert.equal(applyProtectionMod(other,'leve'),true);
 assert.equal(canAddProtectionMod(other,'reforcada'),false);
 const shield={category:'Proteções',protectionSlot:'escudo',load:3,modifications:{}};
 assert.equal(canAddProtectionMod(shield,'empunhadura_estabilizada'),true);
 assert.equal(canAddProtectionMod(shield,'amortecedora'),false);
});
test('v0.1.14: vocações aprovadas requerem treinamento e preservam especialidade',()=>{
 const required={assombrado:'ocultismo',diligente:'escolha',explorador:'sobrevivencia',herborista:'sobrevivencia',vigia:'percepcao',fotografo:'percepcao',adestrador:'sobrevivencia',farmaceutico:'medicina',sobrevivente:'vigor',herdeiro:'aptidao',ferreiro:'aptidao'};
 for(const [id,skill] of Object.entries(required)){const v=VULCAN_VOCATIONS.find(x=>x.id===id);assert.equal(v.skill,skill);assert.equal(vocationPrerequisite(makeCharacter(),v).valid,false);}
 assert.equal(VULCAN_VOCATIONS.find(v=>v.id==='herdeiro').specialty,'Burocracia');
});
test('v0.1.14: equipamento com modificações e reservas sobrevive a exportar/importar',()=>{
 const c=makeCharacter('Teste');c.gear.push({...createAmmoEntry(ammoPack({type:'Balas',calibre:'Grosso',modification:'explosiva'}),'test'),quantity:2,ammo:{type:'Balas',calibre:'Grosso',modification:'explosiva',remaining:4,total:10,perPack:5}});
 const gun={family:'fogo',proficiency:'Tática',hands:1,mods:{calibre_grosso:1,mira_laser:1}};
 c.gear.push({id:'g',name:'Pistola',quantity:1,notes:'Arma',cost:10,load:2,category:'Armas',weapon:gun});
 c.relations='Uma anotação antiga';
 const [copy]=parseCollection(makeExport([c]));
 assert.equal(copy.gear[0].ammo.remaining,4);
 assert.equal(copy.gear[1].weapon.mods.mira_laser,1);
 assert.equal(copy.relationEntries[0].name,'Relações anteriores');
 assert.equal(copy.relations,'');
});
test('v0.1.14: interface liga botões, seletores e estilos de modificação',()=>{
 for(const token of ['weapon-mod-buy','protection-mod-buy','arrow-prepare','ammo-change','charges-change','data-weapon-family','data-weapon-damage-type','data-prep-modification','data-diligente-skill'])assert.ok(app.includes(token),token);
 assert.match(css,/\.gear-extra/);
 assert.doesNotMatch(app,/Relações com outros personagens \(Vulcan\)/);
});
