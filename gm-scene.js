/** Condução de cenas do mestre (Playtest Gamma v1.0): dados e regras, sem HTML.
 * O estado fica só no navegador do mestre e nunca é transmitido aos jogadores.
 */
import {makeId,clampInt,derive,skillLabel} from './core.js';
import {skillDie,patamarIndex} from './oficial.js';
import {itemSkillBonus} from './arsenal.js';
import {LESIONS,TRAUMAS,CONFUSION,HUNTER_ACTIONS,OVERLOAD,COMBAT_PHASES,lookup,getCondition,plain} from './gm-rules.js';

export const GM_SCENE_KEY='ficha-op2-comunidade/v1/mestre-cena';
export const STEP_DICE=[4,6,8,10,12];
export const SCENE_MODES=Object.freeze([{id:'combate',name:'Combate'},{id:'furtividade',name:'Furtividade'},{id:'perseguicao',name:'Perseguição'},{id:'investigacao',name:'Investigação'}]);
const ACTOR_LIMIT=40,CASE_LIMIT=30,POINT_LIMIT=120,CLUE_LIMIT=60,LOG_LIMIT=60;

// ---------- Dados ----------
export function rollDie(sides,random=Math.random){return Math.min(sides,Math.max(1,Math.floor(Number(random())*sides)+1));}
/** Rola uma notação simples, como “2d6” ou “1”. */
export function rollNotation(text,random=Math.random){
 const m=/^(\d{1,2})d(\d{1,3})$/i.exec(String(text||'').trim());
 if(!m)return {dice:[],total:Number(text)||0};
 const dice=Array.from({length:Number(m[1])},()=>rollDie(Number(m[2]),random));
 return {dice,total:dice.reduce((a,b)=>a+b,0)};
}
export function stepDie(die,steps){
 if(die===20)return 20; // Dado paranormal: fora da escala de passos.
 const i=STEP_DICE.indexOf(die);return STEP_DICE[Math.max(0,Math.min(STEP_DICE.length-1,(i<0?0:i)+steps))];
}
/** O jogador escolhe o dado; aqui o aumento vai para o maior e a redução para o menor que ainda possa mudar. */
export function stepDice(dice,steps){
 const out=[...dice],up=steps>0;
 for(let n=Math.abs(up?Math.min(2,steps):steps);n>0;n--){
  const options=out.map((die,i)=>({die,i})).filter(x=>x.die!==20&&(up?x.die<12:x.die>4)).sort((a,b)=>up?b.die-a.die:a.die-b.die);
  if(!options.length)break;
  out[options[0].i]=stepDie(options[0].die,up?1:-1);
 }
 return out;
}
/** Avalia valores já rolados: RA, RB, críticos, pavor e DT (p. 48–53 e 61). */
export function evaluateRoll(values,{modifier=0,dt=null,fear=null}={}){
 const kept=[...values].sort((a,b)=>b-a).slice(0,3),mod=Math.min(2,Number(modifier)||0);
 const counted=fear===null?kept:kept.filter(v=>v>=fear);
 const cancelled=kept.length>0&&!counted.length;
 const fumble=cancelled||values.length>0&&values.every(v=>v===1);
 const critical=!fumble&&values.some((v,i)=>v>=6&&values.indexOf(v)!==i);
 const total=cancelled?0:counted.reduce((a,b)=>a+b,0)+mod;
 return {values:[...values],high:kept[0]||0,low:kept.at(-1)||0,topTwo:(kept[0]||0)+(kept[1]||0),total,modifier:mod,critical,fumble,fear,
  passed:fumble?false:critical?true:dt===null?null:total>=dt};
}
export function rollTest({dice=[6,4],bonus=[],steps=0,modifier=0,dt=null,fear=0}={},random=Math.random){
 const sides=[...stepDice(dice,steps),...bonus.filter(Boolean).slice(0,2)];
 const values=sides.map(d=>rollDie(d,random));
 return {...evaluateRoll(values,{modifier,dt,fear:fear?rollDie(fear,random):null}),sides,fearDie:fear||0};
}
/** Lê o que o jogador rolou na mesa: “5 3 +1”. Até quatro dados e um modificador. */
export function parseRoll(text){
 const tokens=String(text||'').replace(/([+\-−])\s+/g,'$1').match(/[+\-−]?\d+/g)||[];
 const values=[],mods=[];
 for(const t of tokens){const n=Number(t.replace('−','-'));if(/^[+\-−]/.test(t))mods.push(n);else if(n>=1&&n<=20)values.push(n);}
 return {values:values.slice(0,4),modifier:mods.reduce((a,b)=>a+b,0)};
}
export const extraTestDt=count=>7+3*Math.max(0,count);
export function describeRoll(r){
 const dice=r.sides?r.values.map((v,i)=>`d${r.sides[i]}: ${v}`).join(' · '):r.values.join(' · ');
 return `${dice}${r.modifier?` · ${r.modifier>0?'+':'−'}${Math.abs(r.modifier)}`:''}${r.fear!==null?` · pavor ${r.fear}`:''} = ${r.total} (RA ${r.high}, RB ${r.low})${r.critical?' · SUCESSO CRÍTICO':r.fumble?' · FALHA CRÍTICA':''}`;
}
export function rollOnTable(table,{sides=20,bonus=0,best=false}={},random=Math.random){
 const dice=[rollDie(sides,random),...(best?[rollDie(sides,random)]:[])],value=Math.max(...dice)+bonus;
 return {dice,bonus,value,row:lookup(table,value)};
}

// ---------- Estado ----------
const txt=(v,max)=>String(v??'').slice(0,max);
const int=(v,min,max,fallback)=>v===''||v===null||v===undefined?fallback:clampInt(v,min,max,fallback);
const oneOf=(v,list,fallback)=>list.includes(v)?v:fallback;
const list=(v,max)=>Array.isArray(v)?v.slice(0,max):[];
const die=(v,fallback)=>oneOf(Number(v),[...STEP_DICE,20],fallback);
const optionalDie=v=>oneOf(Number(v),[0,...STEP_DICE],0);

export function normalizeActor(a){
 if(!a||typeof a!=='object')return null;
 return {id:txt(a.id||makeId(),90),name:txt(a.name||'Sem nome',110),kind:oneOf(a.kind,['player','npc','monster','custom'],'custom'),ref:txt(a.ref,260),
  pv:int(a.pv,0,99999,0),pvMax:int(a.pvMax,0,99999,0),amount:txt(a.amount,5),done:a.done===true,
  conditions:[...new Set(list(a.conditions,40).filter(getCondition))],lesions:int(a.lesions,0,99,0),traumas:int(a.traumas,0,99,0),fear:optionalDie(a.fear),
  hidden:a.hidden===true,hide:list(a.hide,20).map(h=>({value:int(h?.value,1,20,1),die:die(h?.die,6)})),hideUses:int(a.hideUses,0,99,0),addValue:txt(a.addValue,3),
  pa:int(a.pa,0,9999,0),breath:int(a.breath,0,99,0),efforts:int(a.efforts,0,99,0),steps:int(a.steps,-6,2,0),dice:txt(a.dice,30)};
}
export function makeActor(source){return normalizeActor({...source,id:makeId()});}
function normalizeClue(c){return {id:txt(c?.id||makeId(),90),skill:txt(c?.skill,90),dt:int(c?.dt,0,99,7),text:txt(c?.text,3000),found:c?.found===true};}
function normalizePoint(p){return {id:txt(p?.id||makeId(),90),area:txt(p?.area,140),name:txt(p?.name,140),description:txt(p?.description,3000),notes:txt(p?.notes,12000),clues:list(p?.clues,CLUE_LIMIT).map(normalizeClue),open:p?.open===true,skill:txt(p?.skill,90),value:txt(p?.value,3)};}
export function normalizeCase(c){return {id:txt(c?.id||makeId(),90),name:txt(c?.name||'Investigação',140),points:list(c?.points,POINT_LIMIT).map(normalizePoint)};}
export function normalizeTools(raw){
 const s=raw&&typeof raw==='object'?raw:{},o=k=>s[k]&&typeof s[k]==='object'?s[k]:{};
 const combat=o('combat'),stealth=o('stealth'),chase=o('chase'),inv=o('investigation'),r=o('roller'),lock=o('lock'),ext=o('extended'),rules=o('rules'),tables=o('tables');
 const cases=list(s.cases,CASE_LIMIT).map(normalizeCase);
 return {v:1,mode:oneOf(s.mode,SCENE_MODES.map(m=>m.id),'combate'),actors:list(s.actors,ACTOR_LIMIT).map(normalizeActor).filter(Boolean),newActor:txt(s.newActor,110),
  combat:{round:int(combat.round,1,999,1),phase:int(combat.phase,0,2,0)},
  stealth:{round:int(stealth.round,1,999,1),goal:int(stealth.goal,0,99,0),perception:die(stealth.perception,6),distractions:int(stealth.distractions,0,99,0),numbers:txt(stealth.numbers,40)},
  chase:{round:int(chase.round,1,999,1),dt:int(chase.dt,1,40,10),goals:txt(chase.goals,160),cut:int(chase.cut,0,99,0),skill:oneOf(chase.skill,['atletismo','acrobacia','maquinas'],'atletismo')},
  investigation:{round:int(inv.round,1,999,1),environment:oneOf(inv.environment,OVERLOAD.map(x=>x.id),'normal'),recap:inv.recap===true,shared:inv.shared===true},
  cases,caseId:cases.some(c=>c.id===s.caseId)?s.caseId:cases[0]?.id||'',importText:txt(s.importText,400000),importing:s.importing===true,
  roller:{actor:txt(r.actor,90),skill:txt(r.skill,90),attribute:die(r.attribute,6),die:die(r.die,4),bonus1:optionalDie(r.bonus1),bonus2:optionalDie(r.bonus2),steps:int(r.steps,-6,2,0),modifier:int(r.modifier,-20,2,0),dt:int(r.dt,0,99,10),fear:optionalDie(r.fear)},
  tables:{last:txt(tables.last,20),value:int(tables.value,0,99,0),patamar:int(tables.patamar,0,3,0),nonLethal:tables.nonLethal===true},
  lock:{count:int(lock.count,1,8,3),sides:die(lock.sides,6),limit:int(lock.limit,1,99,6),secret:list(lock.secret,8).map(v=>int(v,1,20,1)),guess:txt(lock.guess,40),tries:list(lock.tries,99).map(t=>({guess:list(t?.guess,8).map(v=>int(v,1,20,1)),answer:list(t?.answer,8).map(v=>oneOf(v,['baixo','alto','exato'],'baixo'))}))},
  extended:{goal:int(ext.goal,1,999,35),dt:int(ext.dt,1,40,10),limit:int(ext.limit,1,20,3),points:int(ext.points,0,9999,0),failures:int(ext.failures,0,99,0),skill:txt(ext.skill,60),dice:txt(ext.dice,30),used:list(ext.used,60).map(u=>txt(u,60))},
  rules:{query:txt(rules.query,80),group:txt(rules.group,30)},
  log:list(s.log,LOG_LIMIT).map(l=>txt(l,700))};
}

// ---------- Fichas ligadas à cena ----------
/** Lê a ficha de origem na hora, para usar sempre os dados atuais. */
export function actorSource(actor,sheets=[],remote=[]){
 if(actor?.kind==='player'){
  const c=remote.find(r=>`${r.ownerId}:${r.character.id}`===actor.ref)?.character;if(!c)return null;
  const d=derive(c);
  return {name:c.identity?.name||actor.name,attributes:c.attributes||{},level:Number(c.level)||1,pv:Number(c.resources?.pvCurrent)||0,pvMax:d.pvMax,pd:Number(c.resources?.pdCurrent)||0,pdMax:d.pdMax,
   skills:(c.skills||[]).map(s=>({id:s.id,label:skillLabel(s),attribute:s.attribute,die:skillDie(c,s),bonus:itemSkillBonus(c.gear||[],s.id)}))};
 }
 const s=sheets.find(x=>x.id===actor?.ref&&x.kind===actor.kind);if(!s)return null;
 return {name:s.name,attributes:s.attributes,level:1,pv:actor.pv,pvMax:actor.pvMax,pd:null,pdMax:null,
  skills:s.skills.map(k=>({id:k.id,label:skillLabel(k),attribute:k.attribute,die:k.die,bonus:0}))};
}
/** Passos perdidos num atributo pelas condições. O pior efeito vale; não somamos nomes iguais. */
export function attributeLoss(actor,attribute){return Math.min(2,(actor?.conditions||[]).reduce((n,id)=>Math.max(n,getCondition(id)?.weaken?.[attribute]||0),0));}
/** Teste de perícia com a ficha de origem, já com condições de atributo, pavor e bônus de item. */
export function rollActorTest(actor,source,skillId,{steps=0,dt=null,bonus=[]}={},random=Math.random){
 const skill=source?.skills.find(s=>s.id===skillId);if(!skill)return null;
 const attribute=stepDie(Number(source.attributes?.[skill.attribute])||6,-attributeLoss(actor,skill.attribute));
 const roll=rollTest({dice:[attribute,skill.die],bonus,steps,modifier:skill.bonus,dt,fear:actor?.fear||0},random);
 if(actor&&roll.fear===1)actor.fear=0; // Tirar 1 no dado de pavor encerra o efeito (p. 61).
 return {...roll,label:skill.label};
}
export function addCondition(actor,id){
 if(!getCondition(id)||actor.conditions.includes(id))return escalate(actor,id);
 actor.conditions.push(id);if(id==='moribundo')addCondition(actor,'inconsciente');if(id==='inconsciente'&&!actor.conditions.includes('caido'))actor.conditions.push('caido');
 return id;
}
/** Receber de novo uma condição que progride (p. 62). */
function escalate(actor,id){
 const next=id==='fatigado'?'exausto':id==='exausto'?'inconsciente':id.startsWith('enfraquecido-')?id.replace('enfraquecido','debilitado'):'';
 if(!next)return id;
 if(id==='fatigado'||id.startsWith('enfraquecido-'))removeCondition(actor,id);
 if(!actor.conditions.includes(next))addCondition(actor,next);return next;
}
export function removeCondition(actor,id){actor.conditions=actor.conditions.filter(x=>x!==id);}

// ---------- Lesão e trauma ----------
const patamarBonus=source=>patamarIndex(source?.level||1);
export function lesionTest(actor,source,random=Math.random){
 const dt=extraTestDt(actor.lesions),roll=rollActorTest(actor,source,'vigor',{dt},random);if(!roll)return null;
 actor.lesions++;
 let text=`Teste de lesão DT ${dt}: ${describeRoll(roll)}. `;
 if(roll.fumble)text+='Morre.';
 else if(roll.critical){
  for(const id of ['moribundo','inconsciente'])removeCondition(actor,id);
  if(actor.kind!=='player'&&actor.pvMax)actor.pv=Math.min(actor.pvMax,actor.pv+1);
  text+='Recupera 1 PV e não está mais inconsciente nem moribundo.';
 }else if(roll.passed){addCondition(actor,'moribundo');text+='Fica inconsciente e moribundo.';}
 else{
  const hit=rollOnTable(LESIONS,{bonus:patamarBonus(source)},random);
  removeCondition(actor,'moribundo');
  if(hit.value>=20&&actor.kind!=='player'&&actor.pvMax)actor.pv=Math.min(actor.pvMax,actor.pv+1);
  text+=`Sofre uma lesão (${hit.value}): ${hit.row.name}. ${hit.row.text}`;
 }
 return text;
}
export function traumaTest(actor,source,random=Math.random){
 const dt=extraTestDt(actor.traumas),roll=rollActorTest(actor,source,'disciplina',{dt},random);if(!roll)return null;
 actor.traumas++;
 let text=`Teste de trauma DT ${dt}: ${describeRoll(roll)}. `;
 if(roll.passed)return `${text}Resiste, sem efeito.`;
 const hit=rollOnTable(TRAUMAS,{bonus:patamarBonus(source)},random);
 if(hit.row.name==='Confusão')addCondition(actor,'confuso');
 if(hit.row.name==='Onda de Medo')gainFear(actor);
 return `${text}Sofre um trauma (${hit.value}): ${hit.row.name}. ${hit.row.text}`;
}
export function gainFear(actor){actor.fear=actor.fear?stepDie(actor.fear,1):6;return actor.fear;}

// ---------- Combate ----------
export function endCombatRound(state,random=Math.random){
 const notes=[];
 for(const a of state.actors){
  if(a.conditions.includes('fustigado'))notes.push(`${a.name} está fustigado: ${rollDie(6,random)} de dano (d6).`);
  if(a.conditions.includes('moribundo'))notes.push(`${a.name} está moribundo: teste de lesão DT ${extraTestDt(a.lesions)}, se não caiu nesta rodada.`);
  a.done=false;
 }
 state.combat.round++;state.combat.phase=0;
 for(const a of state.actors)if(a.conditions.includes('confuso')){
  const hit=rollOnTable(CONFUSION,{sides:6},random);
  notes.push(`${a.name} está confuso (${hit.value}): ${hit.row.text}`);
  if(hit.value===6)removeCondition(a,'confuso');
 }
 return notes;
}
export function nextCombatPhase(state,random=Math.random){
 if(state.combat.phase<COMBAT_PHASES.length-1){state.combat.phase++;return [];}
 return endCombatRound(state,random);
}

// ---------- Furtividade ----------
export function rollHiding(actor,source,random=Math.random){
 const roll=rollActorTest(actor,source,'furtividade',{steps:actor.steps},random);if(!roll)return null;
 actor.hide=roll.values.map((value,i)=>({value,die:roll.sides[i]}));
 if(roll.critical){const sides=Math.max(...roll.sides);actor.hide.push({value:rollDie(sides,random),die:sides});}
 actor.hidden=true;return roll;
}
/** Dado aproximado quando só o valor é conhecido: o menor que poderia tê-lo rolado. */
export const dieForValue=value=>STEP_DICE.find(d=>d>=value)||20;
export function addHideDie(actor,value,sides=dieForValue(value)){actor.hide.push({value,die:sides});actor.hidden=true;}
/** Dados do algoz numa ação de procura (p. 72). Nas caçadas a um só, o maior dado do alvo define a mistura. */
export function hunterDice(action,perception,target=null){
 if(action.kind==='all')return {sides:stepDie(perception,action.steps),count:1+action.extra};
 if(action.kind!=='one')return null;
 const largest=Math.max(4,...(target?.hide||[]).map(h=>h.die));
 const options=[3,2,1].map((count,i)=>({sides:stepDie(perception,action.power-2+i),count}));
 return options.find(o=>o.sides>=largest)||options.at(-1);
}
export function discardHiding(actors,values){
 const lost=[];
 for(const a of actors){
  const before=a.hide.length;a.hide=a.hide.filter(h=>!values.includes(h.value));
  if(a.hide.length<before)lost.push(`${a.name} perde ${before-a.hide.length}${a.hide.length?'':' e é ENCONTRADO'}`);
 }
 return lost;
}
export function hunterTurn(state,random=Math.random){
 const action=HUNTER_ACTIONS[rollDie(10,random)-1],hiding=state.actors.filter(a=>a.hidden&&a.hide.length);
 let text=`Algoz (d10: ${action.roll}) · ${action.name}. `;
 if(action.kind==='all'||action.kind==='one'){
  const target=action.kind==='one'&&hiding.length?hiding[rollDie(hiding.length,random)-1]:null;
  if(action.kind==='one'&&!target)return `${text}Não há ninguém escondido para procurar.`;
  const dice=hunterDice(action,state.stealth.perception,target),values=Array.from({length:dice.count},()=>rollDie(dice.sides,random));
  const lost=discardHiding(target?[target]:hiding,values);
  return `${text}${target?`Alvo: ${target.name}. `:''}Rolou ${dice.count}d${dice.sides}: ${values.join(', ')}. ${lost.length?lost.join('; ')+'.':'Ninguém perde dados.'}`;
 }
 if(action.kind==='close'){
  const target=hiding.length?hiding[rollDie(hiding.length,random)-1]:null,loss=rollNotation('2d6',random).total;
  return `${text}${target?`Alvo: ${target.name}. Parado: perde ${loss} PD (2d6). Saindo: fica com um só dado de esconderijo${target.hide.length===1?', mas só tem um, então é encontrado':''}.`:'Não há ninguém escondido.'}`;
 }
 return text+action.text;
}

// ---------- Perseguição ----------
/** Metas por rodada, na ordem: “-, 8, 15”. Traço ou zero significa rodada sem meta. */
export function chaseGoals(text){return String(text||'').split(/[,;\s]+/).filter(Boolean).slice(0,30).map(t=>/^\d+$/.test(t)?Number(t):0);}
export function chaseGoal(chase,round=chase.round){const goal=chaseGoals(chase.goals)[round-1]||0;return goal?Math.max(0,goal-chase.cut):0;}
export function startBreath(source){const vigor=source?.skills.find(s=>s.id==='vigor')?.die;return vigor?vigor/2:0;}
export function chaseAdvance(actor,values,{modifier=0,dt=10,cut=false,fear=null}={}){
 const r=evaluateRoll(values,{modifier,dt,fear}),gain=r.passed?(cut?r.topTwo:r.high):r.low;
 actor.pa+=gain;return {...r,gain};
}
/** Monstros ficam fora da meta: normalmente são eles que perseguem. */
export function endChaseRound(state){
 const goal=chaseGoal(state.chase),behind=goal?state.actors.filter(a=>a.kind!=='monster'&&a.pa<goal):[];
 const text=goal?`Perseguição, fim da rodada ${state.chase.round}: meta ${goal}. ${behind.length?`Abaixo da meta: ${behind.map(a=>`${a.name} (${a.pa})`).join(', ')}.`:'Todos bateram a meta.'}`:`Perseguição, fim da rodada ${state.chase.round}: sem meta nesta rodada.`;
 state.chase.round++;return text;
}

// ---------- Investigação ----------
export function overloadDamage(environment,round){return (OVERLOAD.find(o=>o.id===environment)||OVERLOAD[0]).damage[Math.min(5,Math.max(1,round))-1];}
export function endInvestigationRound(state,random=Math.random){
 const {environment,round}=state.investigation,damage=overloadDamage(environment,round);
 state.investigation.round++;
 if(!damage)return `Investigação, fim da rodada ${round}: sem sobrecarga mental.`;
 const players=state.actors.filter(a=>a.kind==='player'||a.kind==='custom');
 const roll=()=>rollNotation(damage,random).total;
 return `Investigação, fim da rodada ${round}: dano emocional ${damage} para quem ficou. ${players.length?players.map(a=>`${a.name}: ${roll()}`).join(' · '):`Resultado: ${roll()}`}.`;
}
/** Pistas que o valor alcança. O livro usa a mesma comparação para o dado e para o resultado do teste. */
export function reachedClues(point){
 const value=Number(point.value)||0;if(!value)return new Set();
 return new Set(point.clues.filter(c=>c.dt<=value&&(!point.skill||c.skill===point.skill)).map(c=>c.id));
}
const cleanMarkdown=text=>text.replace(/\*\*(.+?)\*\*/g,'$1').replace(/(^|[\s(])\*(\S(?:.*?\S)?)\*(?=$|[\s).,;:!?])/g,'$1$2').replace(/^>\s?/,'').trim();
/** Lê as cenas no formato do Obsidian: títulos, “Descrição:” e tabela Perícia | DT | Informação. */
export function parseInvestigation(markdown,fallbackName='Investigação'){
 let name='',area='',point=null;const points=[];
 const open=(title,where)=>{point={id:makeId(),area:where,name:title,description:'',notes:'',clues:[]};points.push(point);};
 const lines=String(markdown||'').replace(/\r/g,'').slice(0,400000).split('\n');
 for(const raw of lines){
  const line=raw.trim(),heading=/^(#{1,6})\s+(.+?)\s*#*$/.exec(line);
  if(heading){
   const level=heading[1].length,title=cleanMarkdown(heading[2]);
   if(level===1&&!name){name=title;point=null;continue;}
   if(level<=3){area=title;open(title,'');}else if(level<=4||!point)open(title,area);else point.notes+=`\n${title}\n`;
   continue;
  }
  if(!line||/^-{3,}$/.test(line)){if(point?.notes&&!point.notes.endsWith('\n\n'))point.notes+='\n';continue;}
  if(!point){if(!name)continue;open('Abertura','');}
  if(line.startsWith('|')){
   const cells=line.replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(c=>cleanMarkdown(c.replace(/\\\|/g,'|')));
   if(cells.every(c=>/^:?-*:?$/.test(c)))continue;
   const dt=/^(?:DT\s*)?(\d{1,2})\+?$/i.exec(cells[1]||'');
   if(cells.length>=3&&dt&&!/^\d+$/.test(cells[0])){point.clues.push({id:makeId(),skill:cells[0],dt:Number(dt[1]),text:cells.slice(2).join(' | ')});continue;}
   if(plain(cells[1])==='dt'&&/^informac/.test(plain(cells[2])))continue;
   point.notes+=`${cells.join(' | ')}\n`;continue;
  }
  const description=/^\**descri[cç][aã]o:?\**:?\s*(.+)$/i.exec(line);
  if(description&&!point.description){point.description=cleanMarkdown(description[1]);continue;}
  point.notes+=`${cleanMarkdown(line)}\n`;
 }
 const useful=points.map(p=>({...p,notes:p.notes.trim()})).filter(p=>p.clues.length||p.description||p.notes);
 return useful.length?normalizeCase({id:makeId(),name:name||fallbackName,points:useful}):null;
}

// ---------- Desafios ----------
/** Resposta sobre a senha, como no exemplo da p. 77: senha 3-5-2, tentativa 4-5-1 = baixo, exato, alto. */
export function lockAnswer(secret,guess){return secret.map((n,i)=>n===guess[i]?'exato':n<guess[i]?'baixo':'alto');}
export function newLock(lock,random=Math.random){lock.secret=Array.from({length:lock.count},()=>rollDie(lock.sides,random));lock.tries=[];lock.guess='';}
export function tryLock(lock){
 const guess=(lock.guess.match(/\d+/g)||[]).map(Number);
 if(!lock.secret.length||lock.tries.length>=lock.limit||lock.tries.at(-1)?.answer.every(a=>a==='exato'))return {ok:false,reason:'Gere uma senha nova para continuar.'};
 if(guess.length!==lock.secret.length||guess.some(n=>n<1||n>lock.sides))return {ok:false,reason:`Digite ${lock.secret.length} números de 1 a ${lock.sides}.`};
 const answer=lockAnswer(lock.secret,guess);lock.tries.push({guess,answer});lock.guess='';
 return {ok:true,answer,open:answer.every(a=>a==='exato'),broken:lock.tries.length>=lock.limit};
}
export function extendedStep(ext){
 const {values,modifier}=parseRoll(ext.dice);if(values.length<2)return null;
 const r=evaluateRoll(values,{modifier,dt:ext.dt}),gain=r.passed?(r.critical?r.topTwo:r.high):0;
 if(r.passed)ext.points+=gain;else ext.failures++;
 if(ext.skill.trim())ext.used.push(ext.skill.trim());
 ext.dice='';ext.skill='';
 return {...r,gain,status:extendedStatus(ext)};
}
export const extendedStatus=ext=>ext.points>=ext.goal?'success':ext.failures>=ext.limit?'failure':'open';

/** Encerra a cena: condições, contadores e marcadores somem; participantes e PV ficam. */
export function endScene(state){
 const zero=state.actors.filter(a=>a.kind!=='player'&&a.pvMax&&a.pv===0).map(a=>a.name);
 state.actors=state.actors.map(a=>normalizeActor({id:a.id,name:a.name,kind:a.kind,ref:a.ref,pv:a.pv,pvMax:a.pvMax}));
 for(const key of ['combat','stealth','chase','investigation'])delete state[key];
 Object.assign(state,normalizeTools(state));
 return `Fim da cena: condições, pavor, lesões e traumas contados na cena foram zerados. Quem sobreviveu com 0 PV recupera 1 PV${zero.length?` (${zero.join(', ')})`:''}. Ímpeto e análise também acabam.`;
}
