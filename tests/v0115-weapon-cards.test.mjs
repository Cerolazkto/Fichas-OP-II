import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeCharacter,normalizeCharacter,makeExport,parseCollection} from '../core.js';
import {weaponStats} from '../weapons.js';
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
test('v0.1.15: cards de armas são recolhidos por padrão e têm ações de expandir e editar',()=>{
 assert.match(app,/const expandedWeaponCards=new Set\(\)/);
 assert.match(app,/const expanded=expandedWeaponCards\.has\(item\.id\)/);
 assert.match(app,/data-action="weapon-card-toggle"/);
 assert.match(app,/data-action="weapon-card-edit"/);
 assert.match(app,/item\.weapon\?renderWeaponCard\(item\)/);
 assert.match(app,/op-weapon-stats/);
 assert.match(css,/\.op-weapon-card/);
});
test('v0.1.15: valores do card derivam das regras existentes, com Luta e Pontaria',()=>{
 assert.match(app,/weaponStats\(weapon\)/);
 assert.match(app,/stats\?\.skill/);
 assert.match(app,/stats\.normalDamage/);
 assert.match(app,/stats\.criticalDamage/);
 const bow=weaponStats({proficiency:'Tática',hands:2,family:'disparo',mods:{precisao:2}});
 const sword=weaponStats({proficiency:'Tática',hands:1,family:'branca',damageType:'corte',mods:{afiada:2}});
 const rifle=weaponStats({proficiency:'Tática',hands:2,family:'fogo',mods:{calibre_grosso:1,mira_laser:1}});
 assert.deepEqual([bow.skill,bow.attackBonus],['Pontaria',8]);
 assert.deepEqual([sword.skill,sword.attackBonus,sword.normalDamage],['Luta',4,'RA+7']);
 assert.deepEqual([rifle.skill,rifle.normalDamage,rifle.criticalDamage],['Pontaria','RA+RB+d12','RA+RB+RB+d12']);
});
test('v0.1.15: armas antigas e suas modificações permanecem após backup e importação',()=>{
 const c=makeCharacter('Arqueiro','vulcan');
 c.gear.push({id:'arma-antiga',name:'Arco existente',quantity:1,notes:'Anotação que quero manter',cost:8,load:2,category:'Armas',weapon:{family:'disparo',proficiency:'Tática',hands:2,mods:{precisao:1}}});
 const parsed=normalizeCharacter(JSON.parse(JSON.stringify(c)));
 const old=parsed.gear.find(g=>g.id==='arma-antiga');
 assert.equal(old.notes,'Anotação que quero manter');
 assert.equal(weaponStats(old.weapon).attackBonus,6);
 assert.equal(old.weapon.mods.precisao,1);
});
