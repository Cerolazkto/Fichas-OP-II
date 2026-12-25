/** Controlador das ferramentas do mestre: guarda a cena neste navegador e responde aos botões e campos. */
import {LESIONS,TRAUMAS,FUMBLES,CONFUSION} from './gm-rules.js';
import * as scene from './gm-scene.js';

const UNDO_LIMIT=25;
// Digitar em campo não entra no Desfazer; só ações de botão e seletores de condição.
const NO_UNDO=new Set(['undo','mode','rules-group','point-toggle','case-import-open','case-import-cancel']);

export function createGmTools({storage,render,toast,ask,getSheets,getRemote,random=Math.random}){
 let state=load(),history=[],drawn='';
 function load(){try{return scene.normalizeTools(JSON.parse(storage.getItem(scene.GM_SCENE_KEY)||'{}'));}catch{return scene.normalizeTools({});}}
 function save(){
  try{storage.setItem(scene.GM_SCENE_KEY,JSON.stringify({...state,importText:''}));}
  catch(err){console.error(err);toast('Não foi possível salvar a cena neste navegador.',true);}
 }
 const actor=id=>state.actors.find(a=>a.id===id);
 const source=a=>scene.actorSource(a,getSheets(),getRemote());
 const log=text=>{if(text)state.log=[text,...state.log].slice(0,60);};
 function addActor(data){
  if(state.actors.length>=40){toast('A cena já tem 40 participantes.',true);return;}
  const taken=new Set(state.actors.map(a=>a.name));let name=data.name,n=2;
  while(taken.has(name))name=`${data.name} ${n++}`;
  state.actors.push(scene.makeActor({...data,name}));
 }
 const addPlayer=r=>addActor({kind:'player',ref:`${r.ownerId}:${r.character.id}`,name:r.character.identity?.name||'Agente'});
 const currentCase=()=>state.cases.find(c=>c.id===state.caseId);
 const findPoint=id=>currentCase()?.points.find(p=>p.id===id);
 function importCase(text,name){
  const found=scene.parseInvestigation(text,name);
  if(!found){toast('Não achei pontos de interesse nesse texto. Ele precisa ter títulos com #.',true);return false;}
  if(state.cases.length>=30){toast('Limite de 30 cenas preparadas. Exclua uma antes.',true);return false;}
  state.cases.push(found);state.caseId=found.id;state.importing=false;state.importText='';
  toast(`${found.points.length} pontos e ${found.points.reduce((n,p)=>n+p.clues.length,0)} pistas importados de “${found.name}”.`);return true;
 }
 function chaseMove(a,cut){
  const {values,modifier}=scene.parseRoll(a.dice);
  if(values.length<2){toast('Digite os dados rolados, como “5 3”, ou use o botão do dado.',true);return false;}
  const r=scene.chaseAdvance(a,values,{modifier,dt:state.chase.dt,cut});a.dice='';a.steps=0;
  log(`${a.name} ${cut?'corta caminho':'avança'} (DT ${state.chase.dt}): ${scene.describeRoll(r)}. ${r.passed?'Passou':'Falhou'}: +${r.gain} PA, total ${a.pa}.`);return true;
 }
 /** Cada verbo devolve false quando nada mudou. */
 const verbs={
  mode:(_,v)=>{state.mode=v;},
  'rules-group':(_,v)=>{state.rules.group=v;},
  'log-clear':()=>{state.log=[];},
  'actor-player':id=>{const r=getRemote().find(x=>`${x.ownerId}:${x.character.id}`===id);if(!r)return false;addPlayer(r);},
  'actor-players':()=>{for(const r of getRemote())if(!state.actors.some(a=>a.ref===`${r.ownerId}:${r.character.id}`))addPlayer(r);},
  'actor-sheet':id=>{const s=getSheets().find(x=>x.id===id);if(!s)return false;addActor({kind:s.kind,ref:s.id,name:s.name,pv:s.pvCurrent,pvMax:s.pvMax});},
  'actor-custom':()=>{const name=state.newActor.trim();if(!name){toast('Digite um nome primeiro.',true);return false;}addActor({kind:'custom',name});state.newActor='';},
  'actor-remove':id=>{state.actors=state.actors.filter(a=>a.id!==id);},
  'actor-done':id=>{const a=actor(id);if(!a)return false;a.done=!a.done;},
  'actor-damage':id=>changePv(id,-1),'actor-heal':id=>changePv(id,1),
  'random-actor':()=>{const a=state.actors[scene.rollDie(state.actors.length,random)-1];if(!a)return false;log(`Sorteio: ${a.name}.`);toast(`Sorteio: ${a.name}`);},
  'scene-end':()=>{if(!ask('Encerrar a cena? Condições, contadores, esconderijos e pontos de avanço serão zerados.'))return false;log(scene.endScene(state));},
  'scene-clear':()=>{if(!ask('Tirar todos os participantes da cena?'))return false;state.actors=[];},
  'condition-add':(id,v)=>{const a=actor(id);if(!a||!v)return false;if(v==='pavor')scene.gainFear(a);else scene.addCondition(a,v);},
  'condition-remove':(id,v)=>{const a=actor(id);if(!a)return false;scene.removeCondition(a,v);},
  'fear-down':id=>{const a=actor(id);if(!a)return false;a.fear=a.fear>4?scene.stepDie(a.fear,-1):0;},
  'lesion-test':id=>{const a=actor(id),text=a&&scene.lesionTest(a,source(a),random);if(!text)return false;log(`${a.name}. ${text}`);},
  'trauma-test':id=>{const a=actor(id),text=a&&scene.traumaTest(a,source(a),random);if(!text)return false;log(`${a.name}. ${text}`);},
  'lesion-count':id=>{const a=actor(id);if(!a)return false;a.lesions++;},
  'trauma-count':id=>{const a=actor(id);if(!a)return false;a.traumas++;},
  'phase-set':(_,v)=>{state.combat.phase=Number(v);},
  'phase-next':()=>{const closing=state.combat.phase===2,round=state.combat.round,notes=scene.nextCombatPhase(state,random);if(closing)log(`Fim da rodada ${round}. ${notes.join(' ')||'Nada pendente.'}`);},
  'hide-roll':id=>{const a=actor(id),r=a&&scene.rollHiding(a,source(a),random);if(!r)return false;a.steps=0;log(`${a.name} se esconde: dados ${a.hide.map(h=>h.value).join(', ')}${r.critical?' (crítico: dado extra)':''}.`);},
  'hide-add':id=>{const a=actor(id),n=Number(a?.addValue);if(!a||!Number.isInteger(n)||n<1||n>20){toast('Digite o valor do dado, de 1 a 20.',true);return false;}scene.addHideDie(a,n);a.addValue='';},
  'hide-drop':(id,v)=>{const a=actor(id);if(!a)return false;a.hide.splice(Number(v),1);},
  'hide-count':id=>{const a=actor(id);if(!a)return false;a.hideUses++;},
  'hide-numbers':()=>{
   const values=(state.stealth.numbers.match(/\d+/g)||[]).map(Number);if(!values.length){toast('Digite os números que o algoz achou.',true);return false;}
   const lost=scene.discardHiding(state.actors.filter(a=>a.hidden&&a.hide.length),values);
   log(`Números ${values.join(', ')}: ${lost.join('; ')||'ninguém perde dados'}.`);state.stealth.numbers='';
  },
  'distract-count':()=>{state.stealth.distractions++;},
  'stealth-goal':()=>{const n=scene.rollNotation('2d4',random).total;state.stealth.goal=state.stealth.round-1+n;log(`O grupo precisa ficar ${n} rodadas sem ser descoberto (2d4).`);},
  'hunter-turn':()=>{const round=state.stealth.round;log(`Rodada ${round}. ${scene.hunterTurn(state,random)}`);state.stealth.round++;},
  'pa-up':id=>{const a=actor(id);if(!a)return false;a.pa++;},
  'pa-down':id=>{const a=actor(id);if(!a||!a.pa)return false;a.pa--;},
  'breath-start':id=>{const a=actor(id),src=a&&source(a);if(!src)return false;
   a.breath=a.conditions.includes('exausto')?0:Math.max(0,scene.startBreath(src)-(a.conditions.includes('fatigado')?2:0));},
  'breath-use':id=>{const a=actor(id);if(!a?.breath)return false;const n=scene.rollDie(6,random);a.breath--;a.dice=`${a.dice} ${n}`.trim();log(`${a.name} usa fôlego: ${n} no d6.`);},
  'breath-recover':id=>{const a=actor(id);if(!a)return false;a.breath+=2;},
  'chase-roll':id=>{
   const a=actor(id),src=a&&source(a),r=src&&scene.rollActorTest(a,src,state.chase.skill,{steps:a.steps},random);if(!r)return false;
   // O pavor anula dados: aqui eles viram só os que contam, para o campo continuar editável.
   const values=r.fear===null?r.values:r.values.filter(v=>v>=r.fear);
   a.dice=`${(values.length>1?values:[...values,...r.values.filter(v=>r.fear!==null&&v<r.fear)].slice(0,2)).join(' ')}${r.modifier?` ${r.modifier>0?'+':''}${r.modifier}`:''}`;
   log(`${a.name} rola ${r.label}: ${scene.describeRoll(r)}.`);
  },
  'chase-advance':id=>{const a=actor(id);return a?chaseMove(a,false):false;},
  'chase-cut':id=>{const a=actor(id);return a?chaseMove(a,true):false;},
  'chase-effort':id=>{const a=actor(id);if(!a)return false;a.efforts++;const loss=scene.rollNotation(`${a.efforts}d4`,random).total;a.steps=Math.min(2,a.steps+1);
   if(a.kind!=='player'&&a.pvMax)a.pv=Math.max(0,a.pv-loss);log(`${a.name} faz esforço extra: perde ${loss} PV (${a.efforts}d4) e tem +1 passo neste teste.`);},
  'chase-end':()=>{log(scene.endChaseRound(state));},
  'investigation-end':()=>{log(scene.endInvestigationRound(state,random));},
  'point-toggle':id=>{const p=findPoint(id);if(!p)return false;p.open=!p.open;},
  'case-import-open':()=>{state.importing=true;},
  'case-import-cancel':()=>{state.importing=false;state.importText='';},
  'case-import':()=>importCase(state.importText),
  'case-delete':id=>{const c=state.cases.find(x=>x.id===id);if(!c||!ask(`Excluir a cena “${c.name}” deste navegador?`))return false;state.cases=state.cases.filter(x=>x.id!==id);state.caseId=state.cases[0]?.id||'';},
  roll:()=>{
   const r=state.roller,a=actor(r.actor),src=a&&source(a),options={bonus:[r.bonus1,r.bonus2],steps:r.steps,dt:r.dt||null};
   const result=src?scene.rollActorTest(a,src,src.skills.some(s=>s.id===r.skill)?r.skill:src.skills[0]?.id,options,random):scene.rollTest({...options,dice:[r.attribute,r.die],modifier:r.modifier,fear:r.fear},random);
   if(!result)return false;
   const verdict=result.passed===null?'':result.passed?` Passou${r.dt?` na DT ${r.dt}`:''}.`:` Falhou${r.dt?` na DT ${r.dt}`:''}.`;
   const text=`${src?`${a.name}, ${result.label}`:'Teste'}: ${scene.describeRoll(result)}.${verdict}`;log(text);toast(text);
  },
  'table-roll':(_,v)=>{
   const t=state.tables,[table,sides,label]={lesao:[LESIONS,20,'Lesão'],trauma:[TRAUMAS,20,'Trauma'],critica:[FUMBLES,8,'Falha crítica'],confuso:[CONFUSION,6,'Confuso']}[v]||[];if(!table)return false;
   const hit=scene.rollOnTable(table,{sides,bonus:sides===20?t.patamar:0,best:v==='lesao'&&t.nonLethal},random);
   t.last=v;t.value=hit.value;log(`${label} (${hit.dice.join(' e ')}${hit.bonus?` +${hit.bonus}`:''}): ${hit.row.name}. ${hit.row.text}`);
  },
  'lock-new':()=>{scene.newLock(state.lock,random);},
  'lock-try':()=>{const r=scene.tryLock(state.lock);if(!r.ok){toast(r.reason,true);return false;}toast(r.open?'Abriu!':r.answer.join(', '));},
  'extended-goal':(_,v)=>{state.extended.goal=Number(v);},
  'extended-add':()=>{const r=scene.extendedStep(state.extended);if(!r){toast('Digite os dados rolados, como “5 3”.',true);return false;}log(`Teste estendido: ${scene.describeRoll(r)}. ${r.passed?`+${r.gain} pontos`:'Falha'} (${state.extended.points}/${state.extended.goal}).`);},
  'extended-reset':()=>{Object.assign(state.extended,{points:0,failures:0,used:[],skill:'',dice:''});}
 };
 function changePv(id,sign){
  const a=actor(id),n=Math.trunc(Number(a?.amount));if(!a||!(n>0)){toast('Digite a quantidade de PV primeiro.',true);return false;}
  a.pv=Math.max(0,Math.min(a.pvMax,a.pv+sign*n));a.amount='';
  log(`${a.name} ${sign<0?'sofre':'recupera'} ${n} PV: ${a.pv}/${a.pvMax}.${sign<0&&a.pv===0?` Chegou a 0 PV: teste de lesão DT ${scene.extraTestDt(a.lesions)}, ou caia direto se for só um capanga.`:''}`);
 }
 function act(verb,id='',value=''){
  if(verb==='undo'){const last=history.pop();if(last){state=scene.normalizeTools(JSON.parse(last));save();render();}return;}
  if(!Object.hasOwn(verbs,verb))return;
  state=scene.normalizeTools(state);
  const before=JSON.stringify(state);
  if(verbs[verb](id,value)===false)return;
  if(!NO_UNDO.has(verb)){history.push(before);if(history.length>UNDO_LIMIT)history.shift();}
  save();render();
 }
 const direct=new Set(['newActor','importText','caseId']);
 const groups=new Set(['stealth','chase','investigation','roller','tables','lock','extended','rules']);
 /** Campos da tela, pelo caminho em data-gm-tool. Só redesenha quando `commit` é verdadeiro. */
 function edit(path,value,commit){
  const [root,id,prop]=String(path).split('.');let target=null,key='';
  if(root==='actors'){target=actor(id);key=prop;}
  else if(root==='points'){target=findPoint(id);key=prop;}
  else if(root==='clues'){target=findPoint(id)?.clues.find(c=>c.id===prop);key='found';}
  else if(direct.has(root)){target=state;key=root;}
  else if(groups.has(root)){target=state[root];key=id;}
  if(!target||!Object.hasOwn(target,key))return;
  target[key]=value;
  if(path==='roller.actor'){const src=source(actor(value)||{});state.roller.skill=src?.skills[0]?.id||'';}
  // Durante a digitação o valor fica como está; ao confirmar, é conferido e limitado.
  if(commit)state=scene.normalizeTools(state);
  save();if(commit||path==='rules.query'||root==='points')render();
 }
 /** Ajustes da cena (metas, DT, rodadas) valem na tela quando o foco sai. Rascunhos de dados e nomes não redesenham nada. */
 function commit(path){
  const [root,key]=String(path).split('.');
  if(!groups.has(root)||['numbers','guess','dice','skill','query'].includes(key))return;
  const before=JSON.stringify(state);state=scene.normalizeTools(state);if(before!==drawn){save();render();}
 }
 async function importFile(file){
  if(!file)return;
  if(file.size>1_000_000){toast('Arquivo muito grande para uma cena (máximo 1 MB).',true);return;}
  const text=await file.text(),before=JSON.stringify(state);
  if(importCase(text,file.name.replace(/\.[^.]+$/,''))){history.push(before);save();render();}
 }
 return {
  act,edit,commit,importFile,
  get state(){return state;},
  context:()=>{drawn=JSON.stringify(state);return {state,sheets:getSheets(),remote:getRemote(),canUndo:history.length>0};},
  /** O backup leva só as cenas preparadas; rodada e contadores são da sessão atual. */
  exportCases:()=>state.cases,
  importCases(cases){
   if(!Array.isArray(cases))return 0;
   const room=Math.max(0,30-state.cases.length),incoming=cases.slice(0,room).map(c=>scene.normalizeCase({...c,id:''}));
   state.cases.push(...incoming);if(!state.caseId)state.caseId=state.cases[0]?.id||'';save();return incoming.length;
  }
 };
}
