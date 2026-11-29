import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCharacter,derive,normalizeCharacter,parseCollection,makeExport,DICE,LEVEL_ABILITIES,OCCUPATIONS,PROFILES,FIXED_SKILLS,migrateSkills,skillLabel,rollSkillTest} from '../core.js';
test('ficha inicial preserva 1 ponto de atributo e 3 recursos não distribuídos',()=>{const c=makeCharacter('Novo agente','static');const d=derive(c);assert.equal(d.attrLeft,1);assert.equal(d.unassigned,3);assert.equal(d.pvMax,10);assert.equal(d.pdMax,10);assert.equal(d.skillBudget,7);});
test('ajuste de atributos e alocação PV/PD',()=>{const c=makeCharacter('Novo agente','static');c.attributes.fisico=8;c.attributes.mente=4;c.resources.pvExtra=2;c.resources.pdExtra=1;const d=derive(c);assert.equal(d.pvMax,14);assert.equal(d.pdMax,11);assert.equal(d.attrLeft,1);assert.equal(d.skillBudget,6);assert.equal(d.unassigned,0);});
test('progressão indicativa até nível 10',()=>{const c=makeCharacter('Novo agente','static');c.level=10;c.attributes.mente=8;const d=derive(c);assert.equal(d.pool,30);assert.equal(d.attrBudget,4);assert.equal(d.skillBudget,29);assert.equal(d.levelSlots,3);});
test('bônus de ocupação homebrew',()=>{const c=makeCharacter('Novo agente','static');c.level=5;c.occupation='desgarrado';assert.equal(derive(c).pvMax,15);c.occupation='universitario';assert.equal(derive(c).pdMax,15);});
test('perícias consomem passos desde d4',()=>{const c=makeCharacter('Novo agente','static');c.skills=[{die:6},{die:8},{die:20}];c.spentSkillAbility=1;const d=derive(c);assert.equal(d.spentOnSkills,1+2+5);assert.equal(d.skillLeft,7-8-1);});
test('JSON exportado volta como coleção',()=>{const c=makeCharacter('Agente 01');c.notes='Teste';const result=parseCollection(JSON.parse(JSON.stringify(makeExport([c]))));assert.equal(result[0].identity.name,'Agente 01');assert.equal(result[0].notes,'Teste');});
test('importação recusa dados fora do formato',()=>{assert.throws(()=>parseCollection({characters:[]}));assert.throws(()=>normalizeCharacter(null));});
test('normalização limita entradas e valida valores',()=>{const c=normalizeCharacter({identity:{name:'A'.repeat(400)},attributes:{fisico:99},skills:[{die:999,attribute:'malicioso'}],level:400});assert.equal(c.identity.name.length,300);assert.equal(c.attributes.fisico,6);assert.equal(c.skills.length,20);assert.equal(c.skills[0].attribute,'fisico');assert.equal(c.skills[0].die,4);assert.equal(c.archivedSkills.length,1);assert.equal(c.level,10);});
test('tabelas do documento mapeadas',()=>{assert.equal(OCCUPATIONS.length,15);assert.equal(PROFILES.length,3);assert.equal(LEVEL_ABILITIES.length,9);assert.deepEqual(DICE,[4,6,8,10,12,20]);});

// Regras de v0.1.3: lista fixa e combinação de dados.
test('todas as 20 perícias têm nomes e atributos fixos',()=>{
 const c=makeCharacter();assert.equal(FIXED_SKILLS.length,20);assert.equal(c.skills.length,20);
 assert.equal(c.skills[0].name,'Acrobacia');assert.equal(c.skills.at(-1).name,'Vigor');
 assert.equal(c.skills.find(s=>s.id==='aptidao').attribute,'mente');
 assert.equal(c.skills.find(s=>s.id==='crime').attribute,'fisico');
 assert.equal(c.skills.find(s=>s.id==='disciplina').attribute,'emocao');
});
test('Aptidão mantém nome editável da especialização e treino após migração antiga',()=>{
 const legacy={name:'Exemplo',skills:[{id:'n1',name:'Aptidão (humanas)',attribute:'fisico',die:8,notes:'História'},
 {name:'Crime',attribute:'mente',die:6,notes:'Luvas'},
 {name:'Perícia caseira',attribute:'fisico',die:12,notes:'Preservar'}]};
 const c=normalizeCharacter(legacy),apt=c.skills.find(s=>s.id==='aptidao'),crime=c.skills.find(s=>s.id==='crime');
 assert.equal(skillLabel(apt),'Aptidão (humanas)');assert.equal(apt.die,8);assert.equal(apt.attribute,'mente');
 assert.equal(crime.die,6);assert.equal(crime.attribute,'fisico');assert.equal(crime.notes,'Luvas');
 assert.equal(c.archivedSkills.length,1);assert.equal(c.archivedSkills[0].name,'Perícia caseira');
 const after=parseCollection(makeExport([c]))[0];
 assert.equal(after.skills.find(s=>s.id==='aptidao').specialty,'humanas');
 assert.equal(after.archivedSkills.length,1);
});
test('teste de perícia soma resultados dos dois dados, não as faces',()=>{
 const c=makeCharacter();c.attributes.mente=8;const s=c.skills.find(s=>s.id==='medicina');s.die=6;
 let seq=[0.5,0.75];const result=rollSkillTest(s,c.attributes,()=>seq.shift());
 assert.deepEqual(result,{skillDie:6,attributeDie:8,skillResult:4,attributeResult:7,total:11,notation:'d6 + d8'});
});
test('dois dados são independentes e respeitam valores mínimo/máximo',()=>{
 const c=makeCharacter(),s=c.skills.find(s=>s.id==='vigor');s.die=4;c.attributes.fisico=12;
 const low=rollSkillTest(s,c.attributes,()=>0),high=rollSkillTest(s,c.attributes,()=>0.999999);
 assert.equal(low.total,2);assert.equal(high.total,16);assert.equal(high.attributeResult,12);
});
