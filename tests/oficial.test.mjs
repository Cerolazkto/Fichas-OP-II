import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCharacter,normalizeCharacter,derive,makeAptitude,skillLabel,parseCollection,makeExport,withTestDie,FIXED_SKILLS} from '../core.js';
import {OFFICIAL_OCCUPATIONS,OFFICIAL_VOCATIONS,OFFICIAL_PROFILES,applyOccupation,occupationWouldOverwrite,skillDie,relationPoints,purchaseSlots,spendPurchaseSlot,suggestedPrice,officialPowerSlots,officialSkillBudget,wornItems} from '../oficial.js';
import {vocationPrerequisite,getVulcanVocation,impetoCapacity} from '../vulcan.js';
import fs from 'node:fs';
import {renderReadOnlyCharacter,renderGmEditor} from '../gm-view.js';
import {createGmSheet} from '../gm-data.js';

const agent=(career='',vocation='')=>{const c=makeCharacter('Teste','oficial');c.occupation=vocation;if(career)applyOccupation(c,career,makeAptitude,derive);return c;};

// Tabela da p. 96: Físico, Mente, Emoção, PV, PD.
const TABLE={artista:[6,6,10,9,13],atleta:[8,6,8,12,10],cientista:[6,10,6,8,10],criminoso:[8,8,6,11,9],desgarrado:[8,6,8,11,11],espiritualista:[6,6,10,8,14],estudante:[6,8,8,9,11],lutador:[10,6,6,13,9],medico:[6,10,6,9,9],militar:[8,8,6,12,8],operario:[10,6,6,14,8],escritorio:[6,8,8,8,12]};
test('oficial: as 12 ocupações dão os atributos, PV e PD da tabela e gastam todas as perícias',()=>{
 assert.deepEqual(OFFICIAL_OCCUPATIONS.map(o=>o.id).sort(),Object.keys(TABLE).sort());
 for(const [id,[f,m,e,pv,pd]] of Object.entries(TABLE)){
  const c=agent(id),d=derive(c);
  assert.deepEqual([c.attributes.fisico,c.attributes.mente,c.attributes.emocao,d.pvMax,d.pdMax],[f,m,e,pv,pd],id);
  assert.equal(d.skillLeft,0,id);assert.equal(d.attrLeft,0,id);
  assert.equal(c.resources.pvCurrent,pv);assert.equal(c.resources.pdCurrent,pd);
  for(const s of OFFICIAL_OCCUPATIONS.find(o=>o.id===id).skills)assert.ok(FIXED_SKILLS.some(x=>x.id===s),s);
 }
 assert.equal(OFFICIAL_VOCATIONS.length,10);assert.equal(OFFICIAL_PROFILES.length,3);
});
test('oficial: nomes atuais das perícias, com os ids antigos preservados',()=>{
 const name=id=>FIXED_SKILLS.find(s=>s.id===id).name;
 assert.deepEqual([name('persuasao'),name('pesquisar'),name('intimidacao')],['Carisma','Inspecionar','Intimidar']);
 const old=normalizeCharacter({ruleset:'vulcan',skills:[{id:'persuasao',name:'Persuasão',die:8},{id:'pesquisar',name:'Pesquisar',die:10}]});
 assert.equal(old.skills.find(s=>s.name==='Carisma').die,8);assert.equal(old.skills.find(s=>s.name==='Inspecionar').die,10);assert.equal(old.skills.length,20);
});
test('oficial: exemplo do livro no 3º nível e bônus de Robusto e Resoluto por patamar',()=>{
 const c=agent();c.nature='equilibrada';c.level=3;c.attributes={fisico:6,mente:8,emocao:8};
 assert.deepEqual([derive(c).pvMax,derive(c).pdMax],[15,17]);
 c.occupation='robusto';assert.equal(derive(c).pvMax,21);c.level=9;assert.equal(derive(c).pvMax,6+27+12);
 c.occupation='resoluto';assert.equal(derive(c).pdMax,8+27+12);
});
test('oficial: patamares, limites e treinamento retroativo pela Mente',()=>{
 const c=agent('medico');
 const at=n=>{c.level=n;const d=derive(c);return [d.patamar,d.limits.attribute,d.limits.skill,d.skillBudget,d.levelSlots];};
 assert.deepEqual(at(2),['Iniciante',10,6,8,1]);assert.deepEqual(at(3),['Veterano',10,8,16,1]);
 assert.deepEqual(at(6),['Elite',12,10,24,3]);assert.deepEqual(at(10),['Lenda',12,12,32,6]);
 assert.equal(officialSkillBudget(12,3),18);assert.equal(officialSkillBudget(4,1),6);
 c.occupation='talentoso';c.level=1;assert.equal(officialPowerSlots(c),1);c.level=6;assert.equal(officialPowerSlots(c),5);
});
test('oficial: aptidões separadas sobrevivem ao salvar e a troca de ocupação não as acumula',()=>{
 const c=agent('cientista');
 const labels=x=>x.skills.filter(s=>s.name==='Aptidão').map(skillLabel);
 assert.deepEqual(labels(c),['Aptidão (Exatas)','Aptidão (Humanas)','Aptidão (Burocracia)']);
 const [back]=parseCollection(JSON.parse(JSON.stringify(makeExport([c]))));
 assert.equal(back.ruleset,'oficial');assert.equal(back.career,'cientista');assert.deepEqual(labels(back),labels(c));assert.equal(back.archivedSkills.length,0);
 assert.deepEqual(back.skills.map(s=>s.die),c.skills.map(s=>s.die));
 assert.equal(occupationWouldOverwrite(back),false);
 applyOccupation(back,'militar',makeAptitude,derive);assert.deepEqual(labels(back),['Aptidão (Tática)']);
 back.skills.find(s=>s.id==='crime').die=6;assert.equal(occupationWouldOverwrite(back),true);
 assert.equal(occupationWouldOverwrite(agent()),false);
});
test('oficial: Perito sobe a perícia no teste sem gastar aumentos',()=>{
 const c=agent('criminoso','perito');c.vocationSkillChoice='crime';const s=c.skills.find(x=>x.id==='crime');
 assert.equal(skillDie(c,s),8);assert.equal(withTestDie(c,s).die,8);assert.equal(s.die,6);assert.equal(derive(c).skillLeft,0);
 c.level=6;assert.equal(skillDie(c,s),12);c.ruleset='vulcan';assert.equal(skillDie(c,s),6);
});
test('oficial: pontos de relação e Cativante',()=>{
 const c=agent('artista','cativante');c.relationEntries=[{rating:3},{rating:5},{rating:1}];
 assert.deepEqual(relationPoints(c),{total:6,spent:7});
});
test('oficial: espaço de compra maior cobre preço menor e nulo não gasta',()=>{
 const c=agent();assert.deepEqual(purchaseSlots(c).map(s=>s.total),[4,2,0,0,0,0]);
 assert.equal(spendPurchaseSlot(c,0),0);assert.equal(spendPurchaseSlot(c,3),-1);
 for(let i=0;i<4;i++)assert.equal(spendPurchaseSlot(c,1),1);
 assert.equal(spendPurchaseSlot(c,1),2);assert.equal(spendPurchaseSlot(c,2),2);assert.equal(spendPurchaseSlot(c,1),-1);
 assert.deepEqual([0,1,2,3,4,6,7].map(suggestedPrice),[0,1,2,2,3,3,4]);
});
test('oficial: carga usa o Físico, com limite no dobro, e escudo não conta como vestido',()=>{
 const c=agent();c.gear=[{name:'X',quantity:1,load:7}];let d=derive(c);
 assert.equal(d.overloaded,true);assert.equal(d.cannotCarry,false);assert.equal(d.maxCarry,12);
 c.gear[0].load=13;assert.equal(derive(c).cannotCarry,true);
 assert.equal(wornItems([{equipped:true,protectionSlot:'escudo'},{equipped:true,protectionSlot:'tronco'},{equipped:false}]),1);
});
test('oficial: vocações da mesa continuam valendo, e a regra oficial vence nos conflitos',()=>{
 const c=agent('espiritualista','traumatizado');assert.equal(derive(c).pdMax,10);
 c.profile='executor';c.level=5;assert.equal(impetoCapacity(c),3);
 assert.equal(normalizeCharacter(c).occupation,'traumatizado');
 assert.equal(vocationPrerequisite(agent('artista'),getVulcanVocation('artista')).valid,true);
 assert.equal(vocationPrerequisite(agent('cientista'),getVulcanVocation('herdeiro')).valid,true);
 assert.equal(vocationPrerequisite(agent('lutador'),getVulcanVocation('medico')).reason,'Requer Medicina treinada (mínimo d6).');
});
test('fichas Vulcan e Static salvas não mudam de regra nem de valores',()=>{
 const v=normalizeCharacter({ruleset:'vulcan',level:3,occupation:'medico',resources:{pvExtra:6,pdExtra:3}});
 assert.equal(v.ruleset,'vulcan');assert.equal(derive(v).pvMax,16);assert.equal(derive(v).pdMax,13);assert.equal(derive(v).patamar,'Veterano');
 assert.equal(normalizeCharacter({level:2}).ruleset,'static');
});
test('mestre vê a ficha oficial com ocupação, vocação e espaços de compra',()=>{
 const c=agent('militar','perito');c.profile='vigilante';c.vocationSkillChoice='pontaria';
 const html=renderReadOnlyCharacter(c);
 for(const text of ['Ocupação: Militar','Perito','Prontidão','Humilde','I 4/4'])assert.ok(html.includes(text),text);
 assert.ok(!html.includes('undefined')&&!html.includes('NaN'));
});

test('só vocações oficiais podem ser escolhidas, e a ocupação aparece em toda ficha',()=>{
 const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
 assert.match(app,/kind==='career'\?OFFICIAL_OCCUPATIONS:OFFICIAL_VOCATIONS;/);
 assert.doesNotMatch(app,/\$\{official\?`<span class="op-heading-dot">/);
 const npc=v=>renderGmEditor({...createGmSheet('npc'),vocation:v});
 assert.doesNotMatch(npc(''),/Possuído|Fotógrafo/);
 assert.match(npc('possuido'),/Possuído \(antiga\)/);
});
