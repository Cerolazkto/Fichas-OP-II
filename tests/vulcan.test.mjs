import test from 'node:test';import assert from 'node:assert/strict';
import {makeCharacter,derive,normalizeCharacter,makeExport,parseCollection,rollSkillTest} from '../core.js';
import {VULCAN_VOCATIONS,VULCAN_ITEMS,VULCAN_TALENTS,VULCAN_PROFILE_ABILITIES,getVulcanItem,getVulcanVocation,vocationPrerequisite,impetoCapacity} from '../vulcan.js';
test('ficha nova nasce com as regras Vulcan e fichas antigas sem marcador ficam na base antiga',()=>{
 const n=makeCharacter();assert.equal(n.ruleset,'vulcan');assert.equal(derive(n).attrBudget,2);assert.equal(derive(n).skillBudget,6);
 const old=normalizeCharacter({level:2,occupation:'universitario'});assert.equal(old.ruleset,'static');assert.equal(derive(old).attrBudget,2);assert.equal(derive(old).pdOccupation,2);
});
test('progressão Vulcan altera atributos nos níveis 4,7,10 e graus nos 3,6,9',()=>{
 const c=makeCharacter();assert.equal(derive(c).levelSlots,0);
 c.level=3;assert.equal(derive(c).skillBudget,12);assert.equal(derive(c).attrBudget,2);assert.equal(derive(c).levelSlots,1);
 c.level=4;assert.equal(derive(c).attrBudget,3);
 c.level=6;assert.equal(derive(c).skillBudget,18);
 c.level=7;assert.equal(derive(c).attrBudget,4);
 c.level=9;assert.equal(derive(c).skillBudget,24);
 c.level=10;assert.equal(derive(c).attrBudget,5);assert.equal(derive(c).levelSlots,3);
});
test('patamares e pontos de compra sugeridos não são somados automaticamente por nível',()=>{
 const c=makeCharacter();assert.equal(derive(c).patamar,'Iniciante');assert.equal(derive(c).wealthSuggested,1);
 c.level=2;assert.equal(derive(c).patamar,'Veterano');assert.equal(derive(c).wealthSuggested,2);
 c.level=5;assert.equal(derive(c).patamar,'Elite');assert.equal(derive(c).wealthSuggested,3);
 c.level=8;assert.equal(derive(c).patamar,'Lenda');assert.equal(derive(c).wealthSuggested,4);
 assert.equal(derive(c).pcCurrent,5);
});
test('catalogo contém 73 itens distintos e valores de PC/carga fiéis às tabelas',()=>{
 assert.equal(VULCAN_ITEMS.length,73);assert.equal(new Set(VULCAN_ITEMS.map(i=>i.id)).size,73);
 assert.equal(VULCAN_ITEMS.filter(i=>i.name==='Granada de PEM').length,1);
 assert.equal(getVulcanItem('v_kit_de_primeiros_socorros').load,3);
 assert.equal(getVulcanItem('v_mochila').load,null);
 assert.equal(getVulcanItem('v_trajes_elegantes').cost,null);
 assert.equal(getVulcanItem('v_celular').load,.5);
});
test('carga em frações e itens especiais, sem inventar peso',()=>{
 const c=makeCharacter();c.attributes.fisico=6;c.gear=[{name:'Celular',quantity:2,load:.5,cost:1},{name:'Mochila',quantity:1,load:null,cost:1}];
 assert.equal(derive(c).usedSlots,1);assert.equal(derive(c).overloaded,false);
 c.gear.push({name:'Kit',quantity:2,load:3});assert.equal(derive(c).usedSlots,7);assert.equal(derive(c).overloaded,true);
});
test('vocação exige perícia d6 e aptidão especializada, sem conceder treino invisível',()=>{
 const c=makeCharacter();assert.equal(VULCAN_VOCATIONS.length,28);const v=getVulcanVocation('artista');
 assert.equal(v.wip,false);assert.equal(v.specialty,'Artes');assert.equal(vocationPrerequisite(c,v).valid,false);
 const sk=c.skills.find(x=>x.id==='aptidao');sk.die=6;assert.equal(vocationPrerequisite(c,v).valid,false);
 sk.specialty='Artes';assert.equal(vocationPrerequisite(c,v).valid,true);
});
test('tres perfis e talentos próprios Vulcan',()=>{assert.equal(VULCAN_PROFILE_ABILITIES.length,3);assert.equal(VULCAN_TALENTS.length,19);assert.equal(VULCAN_PROFILE_ABILITIES.find(p=>p.id==='analista').ability,'Análise');});
test('exportação JSON mantém as duas regras e novos itens, PC, vocação, talentos',()=>{
 const a=makeCharacter('Lia'),b=makeCharacter('Davi','static');a.occupation='medico';a.economy.pcCurrent=2;a.economy.wealthLevel=2;
 a.vulcanTalents=['v_an_escanear'];a.gear=[{id:'one',name:'Celular',quantity:1,sourceId:'v_celular',category:'Eletrônicos',cost:1,load:.5,notes:'teste'}];
 const payload=JSON.parse(JSON.stringify(makeExport([a,b])));assert.equal(payload.version,3);
 const [one,two]=parseCollection(payload);assert.equal(one.ruleset,'vulcan');assert.equal(two.ruleset,'static');assert.equal(one.occupation,'medico');assert.equal(one.gear[0].load,.5);assert.equal(one.vulcanTalents[0],'v_an_escanear');assert.equal(one.economy.pcCurrent,2);
});
test('rolagens combinadas permanecem duas parcelas na base Vulcan',()=>{
 const c=makeCharacter();const s=c.skills.find(s=>s.id==='medicina');s.die=6;c.attributes.mente=10;
 const seq=[.1,.5];const v=rollSkillTest(s,c.attributes,()=>seq.shift());assert.equal(v.notation,'d6 + d10');assert.equal(v.total,1+6);
});

// v0.1.6 — vocações adicionais e regras próprias da mesa.
test('as cinco novas opções são vocações sem pré-requisitos inventados',()=>{
 const c=makeCharacter();
 for(const [id,ability] of [['ferreiro','Segredo do Aço'],['adestrador','Parceiro animal'],['farmaceutico','Arsenal Medicinal'],['sobrevivente','Instinto de Sobrevivência'],['herdeiro','Herança']]){
   const v=getVulcanVocation(id);assert.equal(v.ability,ability);assert.equal(v.skill,'');assert.equal(vocationPrerequisite(c,v).valid,true);
 }
});
test('vocações sem habilidade definida não aparecem no seletor',()=>{
 for(const id of ['cientista','figura_religiosa','tecnico_informatica','trambiqueiro']) assert.equal(getVulcanVocation(id),undefined);
 assert.equal(VULCAN_VOCATIONS.some(v=>v.wip),false);
});
test('perfis novos e ímpeto: cinco espaços preenchíveis; no nível três sete',()=>{
 const c=makeCharacter();c.profile='executor';assert.equal(impetoCapacity(c),5);
 c.level=2;assert.equal(impetoCapacity(c),5);c.level=3;assert.equal(impetoCapacity(c),7);
 const ex=VULCAN_PROFILE_ABILITIES.find(p=>p.id==='executor');
 assert.match(ex.description,/espaços preenchidos/);assert.match(ex.description,/ação extra/);
 assert.match(VULCAN_PROFILE_ABILITIES.find(p=>p.id==='analista').description,/marcadores não usados/);
 assert.match(VULCAN_PROFILE_ABILITIES.find(p=>p.id==='vigilante').description,/alcance curto/);
});
test('nome do animal e seleção antiga removida sobrevivem ao backup',()=>{
 const c=makeCharacter();c.occupation='adestrador';c.vocationAnimalName='Pipoca';
 const [again]=parseCollection(JSON.parse(JSON.stringify(makeExport([c]))));
 assert.equal(again.vocationAnimalName,'Pipoca');assert.equal(again.occupation,'adestrador');
 const old=normalizeCharacter({...c,occupation:'cientista'});
 assert.equal(old.occupation,'');assert.equal(old.retiredVocation,'cientista');
 const [againOld]=parseCollection(JSON.parse(JSON.stringify(makeExport([old]))));
 assert.equal(againOld.retiredVocation,'cientista');assert.equal(againOld.vocationAnimalName,'Pipoca');
});
test('v0.1.7 mantém pastas e miniaturas quadradas dentro do backup',()=>{
 const c=makeCharacter('Personagem com sobrenome');c.folder='Equipe Alfa';c.identity.avatar='data:image/webp;base64,SGVsbG8=';
 const result=makeExport([c],['Equipe Alfa','Outro grupo']);
 assert.deepEqual(result.folders,['Equipe Alfa','Outro grupo']);
 const [roundtrip]=parseCollection(JSON.parse(JSON.stringify(result)));
 assert.equal(roundtrip.folder,'Equipe Alfa');assert.equal(roundtrip.identity.avatar,c.identity.avatar);
});
