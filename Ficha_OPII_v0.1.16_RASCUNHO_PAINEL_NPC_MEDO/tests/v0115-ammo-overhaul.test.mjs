import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {WEAPON_AMMO_TYPES,WEAPON_AMMO_CALIBRES,weaponStats,configureWeapon,weaponAmmoChoices,cartridgeDamage,ammoPack,ROCKET_RULES,canAddWeaponMod} from '../weapons.js';
import {createAmmoEntry,addAmmoPack,prepareArrow,changeAmmo} from '../equipment.js';
import {makeCharacter,normalizeCharacter,makeExport,parseCollection,STORAGE_KEY} from '../core.js';

test('v0.1.15: Calibre Curto e Longo, sem Balas Grossas',()=>{
 assert.deepEqual(WEAPON_AMMO_CALIBRES,['Curto','Longo']);
 const short=ammoPack({type:'Balas',calibre:'Curto'}),long=ammoPack({type:'Balas',calibre:'Longo'});
 assert.equal(short.cost,0);assert.equal(long.cost,1);assert.equal(long.cost-short.cost,1);
 assert.equal(short.uses,10);assert.equal(long.uses,10);
 assert.match(long.name,/Balas Longas/);assert.doesNotMatch(long.name,/Grossas/);
 assert.match(long.effect,/\+2/);
 assert.equal(weaponStats({proficiency:'Simples',hands:1,family:'fogo',ammoType:'Balas Curtas'}).normalDamage,'RA+3');
 assert.equal(weaponStats({proficiency:'Simples',hands:1,family:'fogo',ammoType:'Balas Longas'}).normalDamage,'RA+5');
 assert.equal(weaponStats({proficiency:'Simples',hands:1,family:'fogo',ammoType:'Balas Longas'}).criticalDamage,'RA+RB+5');
});

test('v0.1.15: Cartuchos dobram até <4,5, normal entre 4,5 e <9 e metade a partir de 9',()=>{
 assert.equal(cartridgeDamage(17,0),34);assert.equal(cartridgeDamage(17,4.49),34);
 assert.equal(cartridgeDamage(17,4.5),17);assert.equal(cartridgeDamage(17,8.99),17);
 assert.equal(cartridgeDamage(17,9),8);assert.equal(cartridgeDamage(17,30),8);
 assert.equal(cartridgeDamage(1,9),0);assert.equal(cartridgeDamage(17,-1),null);
 const p=ammoPack({type:'Cartuchos'});assert.equal(p.cost,1);assert.equal(p.uses,5);assert.match(p.effect,/4,5 m/);
});

test('v0.1.15: foguetes custam 3 PC, lançador tático 2 mãos 10 PC e dano em área',()=>{
 const ammo=ammoPack({type:'Foguetes'});
 assert.equal(ammo.cost,3);assert.equal(ammo.uses,1);assert.equal(ammo.name,'Foguete — unidade');
 assert.match(ammo.effect,/metade do dano/);assert.match(ammo.effect,/Acrobacia/);
 const launcher=configureWeapon({family:'fogo',proficiency:'Tática',hands:2,ammoType:'Foguetes'});
 assert.ok(launcher);assert.equal(launcher.totalCost,10);assert.equal(launcher.weapon.rocketLoaded,false);
 assert.equal(launcher.stats.normalDamage,'RA+4d12');assert.equal(launcher.stats.areaRadius,ROCKET_RULES.radius);
 assert.equal(launcher.stats.acrobaticsDT,ROCKET_RULES.acrobaticsDT);
 assert.equal(configureWeapon({family:'fogo',proficiency:'Simples',hands:2,ammoType:'Foguetes'}),null);
 assert.equal(configureWeapon({family:'fogo',proficiency:'Tática',hands:1,ammoType:'Foguetes'}),null);
 assert.equal(configureWeapon({family:'disparo',proficiency:'Tática',hands:2,ammoType:'Foguetes'}),null);
 assert.equal(configureWeapon({family:'fogo',proficiency:'Tática',hands:2}).totalCost,7);
 assert.equal(canAddWeaponMod(launcher.weapon,'calibre_grosso'),false);
});

test('v0.1.15: munição é definida pela arma, arcos usam flechas universais',()=>{
 assert.deepEqual(weaponAmmoChoices('disparo','Simples',2),['Flechas']);
 assert.deepEqual(weaponAmmoChoices('branca','Tática',2),[]);
 assert.ok(!weaponAmmoChoices('fogo','Simples',1).includes('Foguetes'));
 assert.ok(weaponAmmoChoices('fogo','Tática',2).includes('Foguetes'));
 assert.equal(configureWeapon({proficiency:'Simples',family:'disparo',hands:2,ammoType:'Balas Longas'}),null);
 const arrows=ammoPack({type:'Flechas'});
 assert.equal(arrows.uses,10);assert.equal(arrows.cost,1);assert.equal(arrows.calibre,'Único');
 assert.equal(arrows.name,'Pacote de Flechas');
 assert.deepEqual(WEAPON_AMMO_TYPES,['Flechas','Balas','Cartuchos','Combustível','Foguetes']);
});

test('v0.1.15: flechas explosivas não recebem veneno/fogo nem modificação adicional',()=>{
 const gear=[createAmmoEntry(ammoPack({type:'Flechas',modification:'explosiva'}),'a1'),{id:'po',name:'Pote de Óleo',consumable:{remaining:4,total:4}}];
 assert.equal(prepareArrow(gear,'Único','flamejante','fl1').ok,false);
 assert.equal(prepareArrow(gear,'Único','venenosa','v1').ok,false);
 assert.equal(prepareArrow(gear,'Único','explosiva','v1').ok,false);
 assert.equal(gear[0].ammo.remaining,10);
 gear.push(createAmmoEntry(ammoPack({type:'Flechas'}),'a2'));
 const result=prepareArrow(gear,'Único','flamejante','fl1');assert.equal(result.ok,true);
 assert.equal(gear[0].ammo.remaining,10);
 assert.equal(gear[2].ammo.remaining,9);
 assert.equal(gear.find(g=>g.id==='fl1').ammo.remaining,1);
 assert.equal(gear[1].consumable.remaining,3);
});

test('v0.1.15: antigo pacote de 5 disparos recebe mais 10 sem apagar reserva',()=>{
 const entry={id:'legacy',quantity:1,ammo:{type:'Flechas',calibre:'Único',modification:'comum',remaining:2,total:5,perPack:5}};
 const newer=ammoPack({type:'Flechas'});
 assert.equal(addAmmoPack(entry,newer),true);
 assert.equal(entry.ammo.total,15);assert.equal(entry.ammo.remaining,12);
 assert.equal(entry.ammo.perPack,10);assert.equal(entry.quantity,2);
 assert.equal(changeAmmo(entry,-1),true);assert.equal(entry.ammo.remaining,11);
});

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

test('v0.1.15: arquivo contém criador, reservas manuais, preparo expansível e recarga explícita',async()=>{
 const s=await readFile(new URL('../app.js',import.meta.url),'utf8');
 for(const marker of ['function renderAmmoCreator(pack)','data-action="ammo-buy"','data-action="ammo-add"','data-action="ammo-prep-toggle"','data-action="arrow-prepare"','data-action="rocket-fire"','data-action="rocket-reload"','data-ammo-type','data-ammo-calibre','data-ammo-modification'])assert.ok(s.includes(marker),marker);
 assert.ok(s.includes('changeAmmo(reserve,-1)'));
 const manifest=JSON.parse(await readFile(new URL('../manifest.json',import.meta.url),'utf8'));
 assert.equal(manifest.description,'Fichas editáveis para Ordem II. Projeto não oficial.');
 assert.equal(manifest.version,'0.1.16');
});
