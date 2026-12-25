import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {RULES,RULE_GROUPS,CONDITIONS,LESIONS,TRAUMAS,FUMBLES,CONFUSION,HUNTER_ACTIONS,searchRules,lookup} from '../gm-rules.js';
import * as s from '../gm-scene.js';
import {createGmTools} from '../gm-tools.js';
import {renderGmTools} from '../gm-tools-view.js';
import {renderGmScreen} from '../gm-view.js';
import {createGmSheet} from '../gm-data.js';
import {makeCharacter} from '../core.js';

/** Cada valor vira a face pedida: face(3,6) sai 3 num d6. */
const face=(n,sides)=>(n-1)/sides+.0001;
const seq=(...v)=>{let i=0;return ()=>{assert.ok(i<v.length,'rolagem inesperada');return v[i++];};};
const memory=(data={})=>({data,getItem:k=>data[k]??null,setItem(k,v){data[k]=v;}});
function setup({sheets=[],remote=[],random=()=>0,storage=memory()}={}){
 const messages=[];const tools=createGmTools({storage,render(){},toast:(t,bad)=>messages.push([t,!!bad]),ask:()=>true,getSheets:()=>sheets,getRemote:()=>remote,random});
 return {tools,messages,storage};
}

test('tabelas cobrem todos os valores sem buraco',()=>{
 for(const [table,sides] of [[LESIONS,20],[TRAUMAS,20],[FUMBLES,8],[CONFUSION,6]])for(let n=1;n<=sides;n++)assert.equal(table.filter(r=>n>=r.from&&n<=r.to).length,1);
 assert.equal(lookup(LESIONS,23).name,'Surto de Adrenalina');assert.deepEqual(HUNTER_ACTIONS.map(a=>a.roll),[1,2,3,4,5,6,7,8,9,10]);
});
test('regras têm página, grupo válido e busca sem acento por começo de palavra',()=>{
 assert.equal(new Set(RULES.map(r=>r.id)).size,RULES.length);
 for(const r of RULES){assert.ok(RULE_GROUPS.includes(r.group));assert.ok(r.page>0&&r.page<=111);assert.ok(r.text||r.table);}
 assert.equal(searchRules('lesao')[0].id,'lesao');assert.ok(!searchRules('porta').some(r=>r.id==='relacoes'));assert.equal(searchRules('.*(').length,0);
 assert.ok(searchRules('','Perseguição').every(r=>r.group==='Perseguição'));
});
test('teste: crítico, falha crítica, limite de bônus e descarte com quatro dados',()=>{
 assert.equal(s.evaluateRoll([6,6],{dt:25}).passed,true);assert.equal(s.evaluateRoll([5,5]).critical,false);
 assert.equal(s.evaluateRoll([1,1],{dt:2,modifier:2}).passed,false);assert.equal(s.evaluateRoll([1,1,4]).fumble,false);
 assert.equal(s.evaluateRoll([6,4],{modifier:5}).total,12);assert.equal(s.evaluateRoll([6,4],{modifier:-3}).total,7);
 const four=s.evaluateRoll([2,7,3,8]);assert.equal(four.total,18);assert.equal(four.low,3);
});
test('pavor: exemplos da p. 61',()=>{
 assert.equal(s.evaluateRoll([7,2],{fear:4}).total,7);
 const all=s.evaluateRoll([3,1],{fear:5,modifier:2});assert.equal(all.total,0);assert.equal(all.fumble,true);
 assert.equal(s.evaluateRoll([6,5],{fear:3}).total,11);
});
test('passos respeitam d4, D12 e o máximo de dois aumentos',()=>{
 assert.deepEqual(s.stepDice([8,6],1),[10,6]);assert.deepEqual(s.stepDice([8,6],5),[12,6]);assert.deepEqual(s.stepDice([12,6],1),[12,8]);
 assert.deepEqual(s.stepDice([6,4],-2),[4,4]);assert.deepEqual(s.stepDice([8,6],-2),[8,4].map((d,i)=>i?4:6));assert.equal(s.stepDie(20,-2),20);
});
test('leitura dos dados digitados',()=>{
 assert.deepEqual(s.parseRoll('5 3 +1'),{values:[5,3],modifier:1});assert.deepEqual(s.parseRoll('10,4,2 − 1'),{values:[10,4,2],modifier:-1});assert.deepEqual(s.parseRoll('oi'),{values:[],modifier:0});
});
test('lesão: DT sobe 3, sucesso deixa moribundo, falha rola na tabela e tira moribundo',()=>{
 const sheet={...createGmSheet('npc'),name:'Vera'},a=s.makeActor({kind:'npc',ref:sheet.id,name:'Vera',pv:0,pvMax:10}),src=s.actorSource(a,[sheet]);
 assert.match(s.lesionTest(a,src,seq(face(5,6),face(3,4))),/DT 7.*moribundo/);assert.deepEqual(a.conditions.sort(),['caido','inconsciente','moribundo']);
 assert.match(s.lesionTest(a,src,seq(face(2,6),face(1,4),face(20,20))),/DT 10.*Surto de Adrenalina/);assert.ok(!a.conditions.includes('moribundo'));assert.equal(a.pv,1);assert.equal(s.extraTestDt(a.lesions),13);
});
test('trauma: falha aplica pavor; 1 no pavor encerra o efeito',()=>{
 const sheet=createGmSheet('npc'),a=s.makeActor({kind:'npc',ref:sheet.id,name:'V'}),src=s.actorSource(a,[sheet]);
 s.traumaTest(a,src,seq(face(2,6),face(2,4),face(12,20)));assert.equal(a.fear,6);assert.equal(s.gainFear(a),8);
 s.rollActorTest(a,src,'luta',{},seq(face(3,6),face(3,4),face(1,8)));assert.equal(a.fear,0);
});
test('condições progridem e reduzem o atributo na rolagem',()=>{
 const a=s.makeActor({name:'A'});s.addCondition(a,'enfraquecido-fisico');assert.equal(s.attributeLoss(a,'fisico'),1);
 s.addCondition(a,'enfraquecido-fisico');assert.deepEqual(a.conditions,['debilitado-fisico']);assert.equal(s.attributeLoss(a,'fisico'),2);assert.equal(s.attributeLoss(a,'mente'),0);
 s.addCondition(a,'fatigado');s.addCondition(a,'fatigado');assert.ok(a.conditions.includes('exausto')&&!a.conditions.includes('fatigado'));
 assert.ok(CONDITIONS.every(c=>c.text));
});
test('combate: três fases, fim de rodada lembra pendências e libera ações',()=>{
 const st=s.normalizeTools({actors:[{name:'A',done:true,conditions:['fustigado','confuso']},{name:'B',conditions:['moribundo'],lesions:1}]});
 s.nextCombatPhase(st);s.nextCombatPhase(st);assert.equal(st.combat.phase,2);
 const notes=s.nextCombatPhase(st,seq(face(4,6),face(6,6)));
 assert.equal(st.combat.round,2);assert.equal(st.combat.phase,0);assert.equal(st.actors[0].done,false);assert.match(notes[0],/4 de dano/);assert.match(notes[1],/DT 10/);assert.ok(!st.actors[0].conditions.includes('confuso'));
});
test('algoz: dados de cada ação seguem os exemplos da p. 72',()=>{
 const dice=(roll,die)=>{const d=s.hunterDice(HUNTER_ACTIONS[roll-1],6,{hide:[{die}]});return `${d.count}d${d.sides}`;};
 assert.deepEqual([3,4,5,6,7].map(n=>dice(n,6)),['1d10','2d8','3d6','1d8','2d6']);
 assert.deepEqual([12,10,8,4].map(d=>dice(8,d)),['1d12','2d10','3d8','3d8']);assert.deepEqual([12,10,8,6].map(d=>dice(9,d)),['1d10','1d10','2d8','3d6']);
});
test('furtividade: procura descarta valores iguais e revela quem ficou sem dados',()=>{
 const st=s.normalizeTools({actors:[{name:'A',hidden:true,hide:[{value:5,die:6},{value:5,die:8}]},{name:'B',hidden:true,hide:[{value:2,die:6}]}],stealth:{perception:6}});
 const text=s.hunterTurn(st,seq(face(7,10),face(5,6),face(3,6)));assert.match(text,/A perde 2 e é ENCONTRADO/);assert.equal(st.actors[1].hide.length,1);
});
test('esconderijo com crítico ganha um dado extra e não soma',()=>{
 const sheet=createGmSheet('npc');sheet.skills.find(k=>k.id==='furtividade').die=6;const a=s.makeActor({kind:'npc',ref:sheet.id,name:'A'});
 s.rollHiding(a,s.actorSource(a,[sheet]),seq(face(6,6),face(6,6),face(2,6)));assert.deepEqual(a.hide.map(h=>h.value),[6,6,2]);
});
test('perseguição: RA, RB, cortar caminho e metas com rodada livre',()=>{
 const a=s.makeActor({name:'A'});assert.equal(s.chaseAdvance(a,[8,4],{dt:10}).gain,8);assert.equal(s.chaseAdvance(a,[5,2],{dt:10}).gain,2);assert.equal(s.chaseAdvance(a,[7,5],{dt:10,cut:true}).gain,12);assert.equal(a.pa,22);
 const st=s.normalizeTools({chase:{goals:'-, 8, 15, 22, 30',cut:2},actors:[{name:'A',pa:6},{name:'B',pa:5}]});
 assert.equal(s.chaseGoal(st.chase),0);assert.match(s.endChaseRound(st),/sem meta/);assert.equal(s.chaseGoal(st.chase),6);assert.match(s.endChaseRound(st),/Abaixo da meta: B \(5\)/);
});
test('sobrecarga mental segue a tabela da p. 74',()=>{
 assert.deepEqual([1,2,3,4,5,9].map(r=>s.overloadDamage('normal',r)),['','','','1','1d4','1d4']);assert.deepEqual([1,2,3,4,5].map(r=>s.overloadDamage('perturbador',r)),['','1','1d4','1d6','2d4']);
});
const markdown=`# Hotel\n\nAbertura.\n\n## Recepção\nPoeira grossa.\n\n#### Balcão\nDescrição: um balcão **velho**.\n\n| Perícia | DT | Informação |\n| --- | --- | --- |\n| Percepção | 7 | Livro de *1987*. |\n| Percepção | 10 | Tinta fresca. |\n| Persuasão ou Intimidar | 13 | Ele conta. |\n**DESAFIO DE ACESSO - GAVETA**\nSenha: 3d4\n\n#### Fuga\n|RODADA|ALCANÇA|\n|---|---|\n|2|8 PA|\n`;
test('importa cena do Obsidian e acende as pistas alcançadas',()=>{
 const c=s.parseInvestigation(markdown);assert.equal(c.name,'Hotel');
 const p=c.points.find(x=>x.name==='Balcão');assert.equal(p.area,'Recepção');assert.equal(p.description,'um balcão velho.');assert.deepEqual(p.clues.map(x=>[x.skill,x.dt]),[['Percepção',7],['Percepção',10],['Persuasão ou Intimidar',13]]);assert.equal(p.clues[0].text,'Livro de 1987.');assert.match(p.notes,/GAVETA\nSenha: 3d4/);
 assert.match(c.points.find(x=>x.name==='Fuga').notes,/2 \| 8 PA/);
 p.skill='Percepção';p.value='8';assert.deepEqual([...s.reachedClues(p)],[p.clues[0].id]);assert.equal(s.parseInvestigation('texto solto'),null);
});
test('fechadura responde como no exemplo da p. 77 e emperra no limite',()=>{
 assert.deepEqual(s.lockAnswer([3,5,2],[4,5,1]),['baixo','exato','alto']);
 const lock={count:2,sides:6,limit:1,secret:[1,2],tries:[],guess:'3 3'};assert.equal(s.tryLock(lock).broken,true);lock.guess='1 2';assert.equal(s.tryLock(lock).ok,false);
});
test('teste estendido soma RA, crítico soma duas e três falhas encerram',()=>{
 const x=s.normalizeTools({}).extended;x.dice='6 6';s.extendedStep(x);assert.equal(x.points,12);x.dice='8 3';s.extendedStep(x);assert.equal(x.points,20);
 for(let i=0;i<3;i++){x.dice='2 1';s.extendedStep(x);}assert.equal(s.extendedStatus(x),'failure');
});
test('estado salvo corrompido é normalizado',()=>{
 const st=s.normalizeTools({mode:'x',actors:[null,{name:'A',conditions:['nada','caido'],hide:'x'}],combat:{phase:99},cases:'x',log:{}});
 assert.equal(st.mode,'combate');assert.equal(st.actors.length,1);assert.deepEqual(st.actors[0].conditions,['caido']);assert.equal(st.combat.phase,2);assert.deepEqual(st.cases,[]);
 assert.deepEqual(s.normalizeTools(st),st);
});
test('controlador: cópias do mesmo NPC, dano, desfazer e persistência sem mexer na ficha',()=>{
 const sheet={...createGmSheet('npc'),name:'Cultista'},{tools,storage}=setup({sheets:[sheet]});
 tools.act('actor-sheet',sheet.id);tools.act('actor-sheet',sheet.id);assert.deepEqual(tools.state.actors.map(a=>a.name),['Cultista','Cultista 2']);
 const id=tools.state.actors[1].id;tools.edit(`actors.${id}.amount`,'4',false);tools.act('actor-damage',id);
 assert.deepEqual(tools.state.actors.map(a=>a.pv),[10,6]);assert.equal(sheet.pvCurrent,10);tools.act('undo');assert.equal(tools.state.actors[1].pv,10);
 assert.equal(JSON.parse(storage.data[s.GM_SCENE_KEY]).actors.length,2);tools.edit('actors.__proto__.x','1',true);tools.edit('roller.constructor','1',true);assert.equal({}.x,undefined);
});
test('jogador compartilhado usa a ficha atual e o fôlego vem do Vigor',()=>{
 const c=makeCharacter('Lívia');c.skills.find(k=>k.id==='vigor').die=8;const {tools}=setup({remote:[{ownerId:'p',ownerName:'P',character:c}]});
 tools.act('actor-players');tools.act('actor-players');assert.equal(tools.state.actors.length,1);const id=tools.state.actors[0].id;tools.act('breath-start',id);assert.equal(tools.state.actors[0].breath,4);
});
test('todas as telas renderizam, escapam nomes e ficam só para o mestre',()=>{
 const evil='<img src=x onerror=1>',{tools}=setup();tools.edit('newActor',evil,false);tools.act('actor-custom');tools.act('condition-add',tools.state.actors[0].id,'pavor');
 tools.edit('importText',markdown.replace('Balcão',evil),false);tools.act('case-import');tools.act('lock-new');tools.act('table-roll','','lesao');for(const p of tools.state.cases[0].points)tools.act('point-toggle',p.id);
 for(const {id} of s.SCENE_MODES){tools.act('mode','',id);const html=renderGmTools('cena',tools.context());assert.ok(!html.includes('<img')&&!/undefined|NaN/.test(html),id);}
 for(const mode of ['rolagens','regras'])assert.ok(!/<img|undefined|NaN/.test(renderGmTools(mode,tools.context())));
 const base={mode:'cena',sheets:[],remote:[],sharedIndex:[],characters:[]};
 assert.ok(renderGmScreen({...base,isMaster:true,tools:tools.context()}).includes('gt-tabs'));assert.ok(!renderGmScreen({...base,isMaster:false,tools:null}).includes('gt-'));
});
test('encerrar cena zera contadores e mantém participantes, PV e cenas preparadas; backup volta com ids novos',()=>{
 const {tools}=setup();tools.edit('newActor','Ana',false);tools.act('actor-custom');const id=tools.state.actors[0].id;tools.act('condition-add',id,'caido');tools.act('phase-next');tools.edit('importText',markdown,false);tools.act('case-import');tools.act('scene-end');
 assert.deepEqual(tools.state.actors[0].conditions,[]);assert.equal(tools.state.combat.phase,0);assert.equal(tools.state.cases.length,1);
 const old=tools.exportCases()[0].id;assert.equal(tools.importCases(tools.exportCases()),1);assert.notEqual(tools.state.cases[1].id,old);assert.equal(tools.importCases(undefined),0);
});
test('servidor local entrega todos os módulos importados',async()=>{
 const server=await readFile('server.mjs','utf8');for(const f of ['gm-rules.js','gm-scene.js','gm-tools.js','gm-tools-view.js'])assert.ok(server.includes(`'/${f}'`));
});
