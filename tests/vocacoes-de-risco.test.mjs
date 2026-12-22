import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCharacter,normalizeCharacter,derive} from '../core.js';
import {getVulcanVocation,vocationPrerequisite,dominioCapacity,PERMANENT_TRAUMAS} from '../vulcan.js';
import {renderReadOnlyCharacter} from '../gm-view.js';

const agent=(occupation,ruleset='vulcan')=>{const c=makeCharacter('Teste',ruleset);c.occupation=occupation;return c;};

test('Possuído exige Ocultismo e Traumatizado exige Disciplina',()=>{
 for(const [id,skill] of [['possuido','ocultismo'],['traumatizado','disciplina']]){
  const v=getVulcanVocation(id),c=agent(id);
  assert.equal(v.skill,skill);assert.equal(vocationPrerequisite(c,v).valid,false);
  c.skills.find(s=>s.id===skill).die=6;assert.equal(vocationPrerequisite(c,v).valid,true);
 }
});
test('barra de Domínio tem 5 espaços, 7 na versão evoluída, e some nas outras vocações',()=>{
 const c=agent('possuido');assert.equal(dominioCapacity(c),5);
 c.vulcanUpgrades=['vocacao'];assert.equal(dominioCapacity(c),7);
 c.occupation='assombrado';assert.equal(dominioCapacity(c),0);
});
test('Domínio é preservado no backup e limitado à capacidade',()=>{
 const c=agent('possuido');c.resources.dominio=3;assert.equal(normalizeCharacter(c).resources.dominio,3);
 c.resources.dominio=7;assert.equal(normalizeCharacter(c).resources.dominio,5);
 c.vulcanUpgrades=['vocacao'];assert.equal(normalizeCharacter(c).resources.dominio,7);
});
test('Traumatizado perde 4 PD máximos, e a Chaga da Alma tira mais 2',()=>{
 const base=derive(agent('')).pdMax,c=agent('traumatizado');
 assert.equal(derive(c).pdMax,base-4);
 c.vulcanUpgrades=['vocacao'];assert.equal(derive(c).pdMax,base-4);
 c.vocationTrauma='chaga';assert.equal(derive(c).pdMax,base-6);
 c.occupation='assombrado';assert.equal(derive(c).pdMax,base);
});
test('trauma permanente é preservado e não inclui Colapso Total',()=>{
 const c=agent('traumatizado');c.vocationTrauma='macula';assert.equal(normalizeCharacter(c).vocationTrauma,'macula');
 c.vocationTrauma='inexistente';assert.equal(normalizeCharacter(c).vocationTrauma,'');
 assert.equal(PERMANENT_TRAUMAS.some(t=>/colapso/i.test(t.name)),false);
});
test('fichas antigas carregam sem Domínio nem trauma',()=>{
 const c=makeCharacter();delete c.resources.dominio;delete c.vocationTrauma;
 const n=normalizeCharacter(c);assert.equal(n.resources.dominio,0);assert.equal(n.vocationTrauma,'');
});
test('mestre vê Domínio, trauma permanente e versão evoluída',()=>{
 const p=agent('possuido');p.resources.dominio=5;assert.match(renderReadOnlyCharacter(p),/Domínio: 5 \/ 5.*a entidade assumiu/);
 p.vulcanUpgrades=['vocacao'];const html=renderReadOnlyCharacter(p);assert.match(html,/Domínio: 5 \/ 7/);assert.doesNotMatch(html,/a entidade assumiu/);assert.match(html,/sete espaços/);
 const t=agent('traumatizado');t.vocationTrauma='macula';assert.match(renderReadOnlyCharacter(t),/Mácula Psíquica/);
});
