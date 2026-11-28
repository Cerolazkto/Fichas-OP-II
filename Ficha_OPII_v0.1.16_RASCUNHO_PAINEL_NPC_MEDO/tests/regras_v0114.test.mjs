import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCharacter,derive,makeExport,parseCollection} from '../core.js';
import {getVulcanVocation,vocationPrerequisite} from '../vulcan.js';
import {readFile} from 'node:fs/promises';

test('v0.1.14: perícias base de Vulcan são 4 + valor do dado de Mente',()=>{
 const c=makeCharacter();
 assert.equal(derive(c).skillBudget,10);
 for (const mente of [4,6,8,10,12]) { c.attributes.mente=mente; assert.equal(derive(c).skillBudget,4+mente); }
 c.attributes.mente=8;c.level=3;assert.equal(derive(c).skillBudget,18);
 c.level=6;assert.equal(derive(c).skillBudget,24);
 c.level=9;assert.equal(derive(c).skillBudget,30);
});
test('v0.1.14: mudar o limite não apaga perícias já treinadas nem modifica a base Static',()=>{
 const c=makeCharacter();c.skills.find(s=>s.id==='medicina').die=10;
 assert.equal(derive(c).spentOnSkills,3);
 assert.equal(derive(parseCollection(makeExport([c]))[0]).skillBudget,10);
 assert.equal(derive(makeCharacter('Antigo','static')).skillBudget,7);
});
test('v0.1.14: Ferreiro exige Aptidão (Ferraria) d6; demais aptidões não satisfazem',()=>{
 const v=getVulcanVocation('ferreiro');const c=makeCharacter();
 assert.equal(v.skill,'aptidao');assert.equal(v.specialty,'Ferraria');
 assert.equal(vocationPrerequisite(c,v).valid,false);
 const skill=c.skills.find(s=>s.id==='aptidao');skill.die=6;skill.specialty='Tática';
 assert.equal(vocationPrerequisite(c,v).valid,false);
 skill.specialty='Ferraria';assert.equal(vocationPrerequisite(c,v).valid,true);
 skill.die=4;assert.equal(vocationPrerequisite(c,v).valid,false);
});
test('v0.1.14: interface anuncia 4 + Mente e deixa preparar pré-requisito',async()=>{
 const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
 assert.match(app,/4 \+ o valor máximo do dado de Mente/);
 assert.match(app,/data-action="train-vocation"/);
});
