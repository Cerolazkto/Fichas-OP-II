import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {configureWeapon} from '../weapons.js';
const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
const css=await readFile(new URL('../style.css',import.meta.url),'utf8');

test('v0.1.15: criador não usa seletor nem lista de armas de exemplo',()=>{
 assert.doesNotMatch(app,/data-weapon-example|VULCAN_WEAPON_EXAMPLES|Arma de exemplo/);
 assert.match(app,/Criar arma personalizada/);
 assert.match(app,/data-weapon-mod/);
 assert.match(app,/weapon-mod-option/);
});
test('v0.1.15: compra arma de fogo com modificações selecionadas',()=>{
 const res=configureWeapon({proficiency:'Tática',hands:2,family:'fogo',mods:{mira_laser:1,calibre_grosso:1}});
 assert.equal(res.stats.normalDamage,'RA+RB+d12');
 assert.equal(res.stats.criticalDamage,'RA+RB+RB+d12');
 assert.equal(res.stats.attackBonus,5);
 assert.equal(res.modCost,5);
 assert.equal(res.totalCost,12);
 assert.equal(res.weapon.mods.mira_laser,1);
 assert.match(app,/c\.economy\.pcCurrent-=totalCost/);
 assert.match(app,/cost:totalCost,load:stats\.load,weapon/);
});
test('v0.1.15: modificações e compatibilidades para armas brancas',()=>{
 const sword=configureWeapon({proficiency:'Tática',hands:1,family:'branca',damageType:'corte',mods:{afiada:2,macica:1,letalidade:1}});
 assert.deepEqual(sword.weapon.mods,{afiada:2,macica:1});
 assert.equal(sword.totalCost,9);
 assert.equal(sword.stats.normalDamage,'RA+12');
 assert.equal(sword.stats.attackBonus,2);
 const lance=configureWeapon({proficiency:'Simples',hands:2,family:'branca',damageType:'perfuracao',mods:{afiada:1,letalidade:1,macica:1}});
 assert.deepEqual(lance.weapon.mods,{afiada:1,letalidade:1});
});
test('v0.1.15: Armas de Disparo obrigatoriamente duas mãos e Precisão II',()=>{
 const bow=configureWeapon({proficiency:'Tática',hands:1,family:'disparo',mods:{precisao:2,mira_laser:1}});
 assert.equal(bow.stats.hands,2);
 assert.equal(bow.stats.attackBonus,8);
 assert.equal(bow.totalCost,9);
 assert.deepEqual(bow.weapon.mods,{precisao:2});
});
test('v0.1.15: improvisadas são gratuitas, sem mods, e podem ser arremessadas',()=>{
 const club=configureWeapon({proficiency:'Improvisada',hands:2,family:'fogo',mods:{calibre_grosso:1},attackKind:'melee'});
 assert.equal(club.stats.normalDamage,'RA+2');
 assert.equal(club.stats.skill,'Luta');
 assert.equal(club.totalCost,0);
 assert.deepEqual(club.weapon.mods,{});
 const thrower=configureWeapon({proficiency:'Improvisada',hands:1,family:'branca',attackKind:'ranged'});
 assert.equal(thrower.stats.skill,'Pontaria');
 assert.equal(thrower.stats.range,'Curto');
 assert.equal(thrower.stats.calibre,null);
});
test('v0.1.15: consumíveis não exibem ícone, notas completas e resumo somente nome+quantidade',()=>{
 assert.doesNotMatch(app,/<span class="op-consumable-icon"/);
 assert.match(app,/<textarea rows="4" data-kind="gear"/);
 assert.match(css,/\.op-consumable-notes textarea/);
 const summary=app.slice(app.indexOf('function renderSheetGear(c)'),app.indexOf('function drawAvatarCrop'));
 assert.doesNotMatch(summary,/g\.notes/);
 assert.match(summary,/×\$\{g\.quantity\}/);
});
