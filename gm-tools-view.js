/** Telas das ferramentas do mestre: cena, rolagens e consulta de regras. Só HTML; as regras ficam em gm-scene.js. */
import {CONDITIONS,COMBAT_PHASES,STEALTH_ACTIONS,CHASE_ACTIONS,INVESTIGATION_ACTIONS,OVERLOAD,CHASE_DIFFICULTIES,TEST_DIFFICULTIES,EXTENDED_LENGTHS,LESIONS,TRAUMAS,FUMBLES,CONFUSION,RULE_GROUPS,searchRules,getCondition} from './gm-rules.js';
import {SCENE_MODES,STEP_DICE,actorSource,extraTestDt,chaseGoal,chaseGoals,overloadDamage,reachedClues,extendedStatus,startBreath} from './gm-scene.js';

const e=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const dn=n=>n===12?'D12':`d${n}`;
export const GM_TABS=Object.freeze([{id:'list',name:'Fichas'},{id:'cena',name:'Cena'},{id:'rolagens',name:'Rolagens'},{id:'regras',name:'Regras'}]);
export const isGmTool=mode=>['cena','rolagens','regras'].includes(mode);
export function renderGmTabs(mode){return `<nav class="gt-tabs" aria-label="Áreas do mestre">${GM_TABS.map(t=>`<button type="button" class="gt-tab" data-action="gm-tab" data-id="${t.id}" ${t.id===mode?'aria-current="page"':''}>${t.name}</button>`).join('')}</nav>`;}

const btn=(verb,label,{id='',value='',kind='quiet',title='',disabled=false}={})=>`<button type="button" class="btn ${kind}" data-action="gm-tool" data-verb="${verb}" ${id?`data-id="${e(id)}"`:''} ${value!==''?`data-value="${e(value)}"`:''} ${title?`title="${e(title)}" aria-label="${e(title)}"`:''} ${disabled?'disabled':''}>${label}</button>`;
// Campo numérico é texto com teclado de número: assim o cursor sobrevive quando a tela é redesenhada.
const input=(path,value,{label='',type='text',placeholder='',extra='',hidden=false}={})=>`<label class="gt-field"><span${hidden?' class="gt-sr"':''}>${e(label)}</span><input data-gm-tool="${e(path)}" ${type==='number'?'type="text" inputmode="numeric"':`type="${type}"`} value="${e(value)}" placeholder="${e(placeholder)}" autocomplete="off" ${extra}></label>`;
const select=(path,value,options,label,hidden=false)=>`<label class="gt-field"><span${hidden?' class="gt-sr"':''}>${e(label)}</span><select data-gm-tool="${e(path)}">${options.map(o=>`<option value="${e(o.value)}" ${String(o.value)===String(value)?'selected':''}>${e(o.label)}</option>`).join('')}</select></label>`;
const check=(path,value,label)=>`<label class="gt-check"><input type="checkbox" data-gm-tool="${e(path)}" ${value?'checked':''}>${e(label)}</label>`;
const dice=(extra=[])=>[...extra,...STEP_DICE.map(n=>({value:n,label:dn(n)}))];
const none=[{value:0,label:'Nenhum'}];
const stepOptions=[-4,-3,-2,-1,0,1,2].map(n=>({value:n,label:n?`${n>0?'+':'−'}${Math.abs(n)} passo${Math.abs(n)>1?'s':''}`:'Sem passos'}));
const page=n=>`<span class="gt-page">p. ${n}</span>`;
const actionList=rows=>`<dl class="gt-actions">${rows.map(([name,text])=>`<div><dt>${e(name)}</dt><dd>${e(text)}</dd></div>`).join('')}</dl>`;
const help=(title,rows,open=true)=>`<details class="gm-panel gt-help" data-key="help" ${open?'open':''}><summary>${e(title)}</summary>${actionList(rows)}</details>`;

function logPanel(state,limit=12){return `<section class="gm-panel gt-log"><header class="gm-panel-title"><h3>Registro</h3>${state.log.length?btn('log-clear','Limpar'):''}</header>${state.log.length?`<ol>${state.log.slice(0,limit).map((l,i)=>`<li ${i?'':'class="is-new"'}>${e(l)}</li>`).join('')}</ol>`:'<p class="hint">As rolagens e os avisos da cena aparecem aqui.</p>'}</section>`;}

// ---------- Cena ----------
function rosterAdd(ctx){
 const {state,sheets,remote}=ctx,used=new Set(state.actors.filter(a=>a.kind==='player').map(a=>a.ref));
 const players=remote.filter(r=>!used.has(`${r.ownerId}:${r.character.id}`));
 return `<details class="gm-panel gt-add" data-key="add" ${state.actors.length?'':'open'}><summary>Colocar na cena</summary>
 <div class="gt-row">${players.map(r=>btn('actor-player',`+ ${e(r.character.identity?.name||'Agente')}`,{id:`${r.ownerId}:${r.character.id}`})).join('')}${players.length>1?btn('actor-players','+ Todos os jogadores',{kind:'primary'}):''}${sheets.map(s=>btn('actor-sheet',`+ ${e(s.name)}`,{id:s.id})).join('')}</div>
 ${!remote.length?'<p class="hint">Jogadores aparecem aqui quando compartilham a ficha. Você também pode digitar o nome.</p>':''}
 <div class="gt-row gt-inline">${input('newActor',state.newActor,{label:'Nome',placeholder:'Ex.: Capanga',extra:'maxlength="110" data-enter="actor-custom"'})}${btn('actor-custom','Adicionar pelo nome')}</div>
 <p class="hint">NPCs e monstros entram com uma cópia dos PV: dá para pôr a mesma ficha várias vezes, e a ficha original não muda.</p></details>`;
}
function actorHeader(a,source,extra=''){
 const pv=source?.pvMax?`<span class="gt-pv ${source.pv<=0?'is-zero':''}">PV ${e(source.pv)}/${e(source.pvMax)}</span>`:'',pd=source?.pdMax?`<span class="gt-pv ${source.pd<=0?'is-zero':''}">PD ${e(source.pd)}/${e(source.pdMax)}</span>`:'';
 const missing=a.kind!=='custom'&&!source?'<span class="gt-off">ficha indisponível agora</span>':'';
 return `<header class="gt-actor-head"><div class="gt-actor-id"><strong>${e(a.name)}</strong><span>${pv}${pd}${missing}</span></div><div class="gt-actor-tools">${extra}${btn('actor-remove','✕',{id:a.id,title:`Tirar ${a.name} da cena`})}</div></header>`;
}
const emptyScene='<p class="gm-empty">Ninguém na cena ainda. Use “Colocar na cena”.</p>';
const actorPath=(a,prop)=>`actors.${a.id}.${prop}`;

function combatMode(ctx){
 const {state}=ctx,phase=COMBAT_PHASES[state.combat.phase];
 const cards=state.actors.map(a=>{
  const source=actorSource(a,ctx.sheets,ctx.remote),free=CONDITIONS.filter(c=>!a.conditions.includes(c.id)||['fatigado','exausto'].includes(c.id)||c.id.startsWith('enfraquecido-'));
  return `<article class="gt-actor ${a.done?'is-done':''}">${actorHeader(a,source,btn('actor-done',a.done?'Agiu ✓':'Marcar que agiu',{id:a.id}))}
  ${a.kind!=='player'&&a.pvMax?`<div class="gt-row gt-inline gt-amount">${input(actorPath(a,'amount'),a.amount,{label:`Quantidade de PV de ${a.name}`,hidden:true,type:'number',placeholder:'PV'})}${btn('actor-damage','Dano',{id:a.id})}${btn('actor-heal','Cura',{id:a.id})}</div>`:''}
  <div class="gt-row gt-conditions">${a.conditions.map(id=>{const c=getCondition(id);return `<button type="button" class="gt-chip" data-action="gm-tool" data-verb="condition-remove" data-id="${e(a.id)}" data-value="${id}" data-note="${e(c.text)}" aria-label="Remover ${e(c.name)}">${e(c.name)} ✕</button>`;}).join('')}
   ${a.fear?`<span class="gt-chip gt-fear" data-note="O dado de pavor entra nas rolagens feitas por aqui e some se tirar 1.">Pavor ${dn(a.fear)}</span>${btn('fear-down','−1 passo',{id:a.id,title:`Reduzir o pavor de ${a.name}`})}`:''}
   <label class="gt-field"><span class="gt-sr">Condição para ${e(a.name)}</span><select data-gm-pick="condition-add" data-id="${e(a.id)}"><option value="">+ Condição</option><option value="pavor">${a.fear?'Pavor (+1 passo)':'Pavor (d6)'}</option>${free.map(c=>`<option value="${c.id}">${e(c.name)}</option>`).join('')}</select></label></div>
  <div class="gt-row gt-tests"><span>Lesão <b>DT ${extraTestDt(a.lesions)}</b></span>${source?btn('lesion-test','Rolar',{id:a.id,title:`Rolar teste de lesão de ${a.name}`}):''}${btn('lesion-count','+1',{id:a.id,title:'Contar um teste de lesão rolado na mesa'})}
   <span>Trauma <b>DT ${extraTestDt(a.traumas)}</b></span>${source?btn('trauma-test','Rolar',{id:a.id,title:`Rolar teste de trauma de ${a.name}`}):''}${btn('trauma-count','+1',{id:a.id,title:'Contar um teste de trauma rolado na mesa'})}</div></article>`;
 }).join('');
 return {bar:`<div class="gt-round"><strong>Rodada ${state.combat.round}</strong><ol class="gt-phases">${COMBAT_PHASES.map((p,i)=>`<li><button type="button" data-action="gm-tool" data-verb="phase-set" data-value="${i}" ${i===state.combat.phase?'aria-current="step"':''}>${e(p.name)}</button></li>`).join('')}</ol>${btn('phase-next',state.combat.phase===2?'Fechar rodada':'Próxima fase',{kind:'primary'})}</div>`,
  main:cards||emptyScene,side:help(`${phase.name}. ${phase.hint}`,phase.actions)};
}
function stealthMode(ctx){
 const {state}=ctx,s=state.stealth,left=s.goal?Math.max(0,s.goal-s.round+1):0;
 const cards=state.actors.map(a=>{
  const source=actorSource(a,ctx.sheets,ctx.remote),found=a.hidden&&!a.hide.length;
  return `<article class="gt-actor ${found?'is-found':''}">${actorHeader(a,source,found?'<span class="gt-status">ENCONTRADO</span>':'')}
  <div class="gt-row gt-hide">${a.hide.map((h,i)=>`<button type="button" class="gt-die" data-action="gm-tool" data-verb="hide-drop" data-id="${e(a.id)}" data-value="${i}" title="Descartar este dado" aria-label="Descartar dado ${h.value} de ${e(a.name)}">${h.value}<small>${dn(h.die)}</small></button>`).join('')||`<span class="hint">${found?'Sem dados de esconderijo.':'Ainda não se escondeu.'}</span>`}</div>
  <div class="gt-row gt-inline">${source?`${select(actorPath(a,'steps'),a.steps,stepOptions,`Passos de ${a.name}`,true)}${btn('hide-roll',a.hidden?'Rolar de novo':'Rolar esconderijo',{id:a.id})}`:''}${input(actorPath(a,'addValue'),a.addValue,{label:`Dado de esconderijo de ${a.name}`,hidden:true,type:'number',placeholder:'Valor',extra:`data-enter="hide-add" data-id="${e(a.id)}"`})}${btn('hide-add','+ Dado',{id:a.id,title:`Adicionar dado de esconderijo a ${a.name}`})}</div>
  <div class="gt-row gt-tests"><span>Esconder-se <b>DT ${10+3*a.hideUses}</b></span>${btn('hide-count','Usou',{id:a.id,title:`${a.name} usou Esconder-se`})}</div></article>`;
 }).join('');
 return {bar:`<div class="gt-round"><strong>Rodada ${s.round}${s.goal?` de ${s.goal}`:''}</strong><span class="gt-round-note">${s.goal?left?`Faltam ${left} para o algoz desistir`:'O algoz desiste: o grupo escapou':'Defina por quantas rodadas precisam se esconder'}</span>${btn('stealth-goal','Sortear 2d4 rodadas')}${btn('hunter-turn','Fase do algoz',{kind:'primary'})}</div>
  <div class="gt-settings">${select('stealth.perception',s.perception,dice([]).concat({value:20,label:'d20'}),'Percepção do algoz')}${input('stealth.goal',s.goal||'',{label:'Rodadas até escapar',type:'number',placeholder:'livre'})}${input('stealth.numbers',s.numbers,{label:'Números achados',placeholder:'Ex.: 3, 5',extra:'data-enter="hide-numbers"'})}${btn('hide-numbers','Descartar esses números')}</div>
  <p class="gt-counter">Distrair: ${s.distractions?`<b>DT ${10+3*s.distractions}</b> no próximo uso`:'teste oposto à Intuição do algoz no primeiro uso'} ${btn('distract-count','Usaram')}</p>`,
  main:cards||emptyScene,side:help('Ações de furtividade',STEALTH_ACTIONS)};
}
function chaseMode(ctx){
 const {state}=ctx,c=state.chase,goal=chaseGoal(c),total=chaseGoals(c.goals).length;
 const cards=[...state.actors].sort((a,b)=>b.pa-a.pa).map(a=>{
  const source=actorSource(a,ctx.sheets,ctx.remote),racing=goal&&a.kind!=='monster',behind=racing&&a.pa<goal;
  return `<article class="gt-actor ${behind?'is-behind':''}">${actorHeader(a,source,racing?`<span class="gt-status">${behind?`Faltam ${goal-a.pa}`:'Na meta'}</span>`:'')}
  <div class="gt-chase"><div class="gt-pa"><strong>${a.pa}</strong><span>PA</span>${btn('pa-down','−',{id:a.id,title:'Tirar 1 PA'})}${btn('pa-up','+',{id:a.id,title:'Somar 1 PA'})}</div>
  <div class="gt-pa"><strong>${a.breath}</strong><span>fôlego</span>${source?btn('breath-start','Início',{id:a.id,title:`Fôlego inicial: ${startBreath(source)} dados (metade do Vigor)`}):''}${btn('breath-use','Usar',{id:a.id,disabled:!a.breath,title:'Rola 1d6 de fôlego e junta ao teste'})}${btn('breath-recover','+2',{id:a.id,title:'Recuperar fôlego'})}</div></div>
  <div class="gt-row gt-inline">${source?`${select(actorPath(a,'steps'),a.steps,stepOptions,`Passos de ${a.name}`,true)}${btn('chase-roll','🎲',{id:a.id,title:`Rolar o teste de ${a.name}`})}`:''}${input(actorPath(a,'dice'),a.dice,{label:`Dados rolados por ${a.name}`,hidden:true,placeholder:'Dados: 5 3 +1',extra:`data-enter="chase-advance" data-id="${e(a.id)}"`})}${btn('chase-advance','Avançar',{id:a.id,kind:'primary'})}${btn('chase-cut','Cortar caminho',{id:a.id,title:'Role com −2 passos. Se passar, soma as duas maiores.'})}</div>
  <div class="gt-row gt-tests"><span>Esforço extra custa <b>${a.efforts+1}d4 PV</b></span>${btn('chase-effort','Usar esforço',{id:a.id})}</div></article>`;
 }).join('');
 return {bar:`<div class="gt-round"><strong>Rodada ${c.round}${total?` de ${total}`:''}</strong><span class="gt-round-note">${goal?`Meta: ${goal} PA`:'Sem meta nesta rodada'}</span>${btn('chase-end','Fechar rodada',{kind:'primary'})}</div>
 <div class="gt-settings">${select('chase.dt',c.dt,[...CHASE_DIFFICULTIES.map(d=>({value:d.dt,label:`DT ${d.dt} · ${d.name}`})),...(CHASE_DIFFICULTIES.some(d=>d.dt===c.dt)?[]:[{value:c.dt,label:`DT ${c.dt}`}])],'Ambiente')}${select('chase.skill',c.skill,[{value:'atletismo',label:'A pé (Atletismo)'},{value:'acrobacia',label:'Skate, patins (Acrobacia)'},{value:'maquinas',label:'Veículo (Máquinas)'}],'Deslocamento')}${input('chase.goals',c.goals,{label:'Meta de PA por rodada',placeholder:'Ex.: -, 8, 15, 22, 30'})}${input('chase.cut',c.cut||'',{label:'Meta reduzida (Atrapalhar)',type:'number',placeholder:'0'})}</div>
 <p class="hint">Escreva as metas em ordem, uma por rodada. Use “-” na rodada em que ninguém é alcançado.</p>`,main:cards||emptyScene,side:help('Ações de perseguição',CHASE_ACTIONS)};
}
function pointCard(p){
 const reached=reachedClues(p),skills=[...new Set(p.clues.map(c=>c.skill))],found=p.clues.filter(c=>c.found).length;
 return `<article class="gt-point ${p.open?'is-open':''}"><button type="button" class="gt-point-head" data-action="gm-tool" data-verb="point-toggle" data-id="${e(p.id)}" aria-expanded="${p.open}"><span>${p.area?`<small>${e(p.area)}</small>`:''}<strong>${e(p.name)}</strong></span><span class="gt-point-count">${p.clues.length?`${found}/${p.clues.length} pistas`:'texto'}</span></button>
 ${p.open?`<div class="gt-point-body">${p.description?`<p class="gt-read">${e(p.description)}</p>`:''}
 ${p.clues.length?`<div class="gt-row gt-inline">${select(`points.${p.id}.skill`,p.skill,[{value:'',label:'Todas as perícias'},...skills.map(s=>({value:s,label:s}))],'Perícia usada')}${input(`points.${p.id}.value`,p.value,{label:'Dado ou resultado',type:'number',placeholder:'Ex.: 8'})}<span class="gt-round-note">${reached.size?`Alcança ${reached.size}`:'As pistas alcançadas acendem'}</span></div>
 <ul class="gt-clues">${p.clues.map(c=>`<li class="${reached.has(c.id)?'is-reached':''} ${c.found?'is-found':''}"><label><input type="checkbox" data-gm-tool="clues.${e(p.id)}.${e(c.id)}" ${c.found?'checked':''}><span class="gt-clue-key">${e(c.skill)} <b>DT ${c.dt}</b></span><span>${e(c.text)}</span></label></li>`).join('')}</ul>`:''}
 ${p.notes?`<p class="gt-notes">${e(p.notes)}</p>`:''}</div>`:''}</article>`;
}
function investigationMode(ctx){
 const {state}=ctx,inv=state.investigation,now=overloadDamage(inv.environment,inv.round),next=overloadDamage(inv.environment,inv.round+1),current=state.cases.find(c=>c.id===state.caseId);
 const importer=state.importing?`<section class="gm-panel"><h3>Trazer cena do Obsidian</h3><p class="hint">Cole o texto do .md ou escolha o arquivo. Títulos viram pontos de interesse e as tabelas Perícia | DT | Informação viram pistas.</p><label class="gt-field"><span class="gt-sr">Texto da cena</span><textarea data-gm-tool="importText" rows="8" placeholder="#### Balcão da Recepção&#10;Descrição: ...&#10;| Perícia | DT | Informação |">${e(state.importText)}</textarea></label><div class="gt-row">${btn('case-import','Importar texto',{kind:'primary'})}<label class="btn quiet gt-file">Escolher arquivo .md<input type="file" accept=".md,.txt,text/markdown,text/plain" data-gm-file></label>${btn('case-import-cancel','Cancelar')}</div></section>`:'';
 return {bar:`<div class="gt-round"><strong>Rodada ${inv.round}</strong><span class="gt-round-note">Sobrecarga: ${now?`${now} de dano emocional no fim desta rodada`:'nada nesta rodada'}${next&&next!==now?`, ${next} na próxima`:''}</span>${btn('investigation-end','Fechar rodada',{kind:'primary'})}</div>
 <div class="gt-settings">${select('investigation.environment',inv.environment,OVERLOAD.map(o=>({value:o.id,label:`${o.name} (${o.example})`})),'Ambiente')}${check('investigation.recap',inv.recap,'Recapitular já deu certo')}${check('investigation.shared',inv.shared,'Compartilhar já deu certo')}</div>`,
 main:`<div class="gt-row gt-inline">${state.cases.length?select('caseId',state.caseId,state.cases.map(c=>({value:c.id,label:c.name})),'Cena preparada'):''}${btn('case-import-open','Trazer cena do Obsidian',{kind:state.cases.length?'quiet':'primary'})}${current?btn('case-delete','Excluir esta cena',{id:current.id}):''}</div>${importer}${current?current.points.map(pointCard).join(''):state.importing?'':'<p class="gm-empty">Traga uma cena pronta para consultar as pistas por perícia e DT, marcar o que já saiu e não se perder no texto.</p>'}`,
 side:help('Ações de investigação',INVESTIGATION_ACTIONS)};
}
const sceneModes={combate:combatMode,furtividade:stealthMode,perseguicao:chaseMode,investigacao:investigationMode};
function sceneScreen(ctx){
 const {state}=ctx,view=sceneModes[state.mode](ctx);
 return `<div class="gt-toolbar"><div class="gt-modes" role="group" aria-label="Tipo de cena">${SCENE_MODES.map(m=>`<button type="button" data-action="gm-tool" data-verb="mode" data-value="${m.id}" aria-pressed="${m.id===state.mode}">${e(m.name)}</button>`).join('')}</div><div class="gt-row">${btn('random-actor','Sortear alguém',{disabled:!state.actors.length})}${btn('undo','Desfazer',{disabled:!ctx.canUndo})}${btn('scene-end','Encerrar cena')}${btn('scene-clear','Esvaziar',{disabled:!state.actors.length,title:'Tirar todos da cena'})}</div></div>
 <section class="gt-bar">${view.bar}</section><div class="gt-columns"><div class="gt-main">${view.main}</div><aside class="gt-side">${logPanel(state)}${rosterAdd(ctx)}${view.side}</aside></div>`;
}

// ---------- Rolagens ----------
const tables={lesao:{name:'Lesão',die:'d20',rows:LESIONS},trauma:{name:'Trauma',die:'d20',rows:TRAUMAS},critica:{name:'Falha crítica',die:'d8',rows:FUMBLES},confuso:{name:'Confuso',die:'d6',rows:CONFUSION}};
function tablePanel(state){
 const t=state.tables,shown=tables[t.last];
 return `<section class="gm-panel"><h3>Tabelas</h3><div class="gt-settings">${select('tables.patamar',t.patamar,[['Iniciante',0],['Veterano',1],['Elite',2],['Lenda',3]].map(([label,value])=>({value,label:`${label} (+${value})`})),'Patamar (lesão e trauma)')}${check('tables.nonLethal',t.nonLethal,'Lesão por dano não letal: 2d20, fica o melhor')}</div>
 <div class="gt-row">${Object.entries(tables).map(([id,x])=>btn('table-roll',`${x.name} (${x.die})`,{value:id})).join('')}</div>
 ${shown?`<table class="gt-table"><thead><tr><th>${shown.die}</th><th>${e(shown.name)}</th><th>Efeito</th></tr></thead><tbody>${shown.rows.map(r=>`<tr ${t.value>=r.from&&t.value<=r.to?'class="is-hit"':''}><td>${r.from===r.to?r.from:r.to===99?`${r.from}+`:`${r.from}\u2060–\u2060${r.to}`}</td><td>${e(r.name)}</td><td>${e(r.text)}</td></tr>`).join('')}</tbody></table>`:''}</section>`;
}
function rollerPanel(ctx){
 const r=ctx.state.roller,actors=ctx.state.actors.filter(a=>actorSource(a,ctx.sheets,ctx.remote)),actor=actors.find(a=>a.id===r.actor),source=actor&&actorSource(actor,ctx.sheets,ctx.remote);
 return `<section class="gm-panel"><h3>Rolar um teste</h3>${actors.length?`<div class="gt-settings">${select('roller.actor',actor?r.actor:'',[{value:'',label:'Dados avulsos'},...actors.map(a=>({value:a.id,label:a.name}))],'Quem rola')}${source?select('roller.skill',r.skill,source.skills.map(s=>({value:s.id,label:`${s.label} (${dn(s.die)})`})),'Perícia'):''}</div>`:''}
 <div class="gt-settings">${source?'':`${select('roller.attribute',r.attribute,dice().concat({value:20,label:'d20'}),'Atributo')}${select('roller.die',r.die,dice().concat({value:20,label:'d20'}),'Perícia')}`}${select('roller.steps',r.steps,stepOptions,'Passos')}${select('roller.bonus1',r.bonus1,dice(none),'Dado bônus')}${select('roller.bonus2',r.bonus2,dice(none),'2º dado bônus')}${source?'':`${input('roller.modifier',r.modifier||'',{label:'Bônus (até +2)',type:'number',placeholder:'0'})}${select('roller.fear',r.fear,dice(none),'Dado de pavor')}`}${select('roller.dt',r.dt,[{value:0,label:'Sem DT'},...TEST_DIFFICULTIES.map(d=>({value:d.dt,label:`DT ${d.dt} · ${d.name}`}))],'Dificuldade')}</div>
 <div class="gt-row">${btn('roll','Rolar',{kind:'primary'})}</div><p class="hint">O aumento de passo vai para o maior dado e a redução para o menor. Com quatro dados, o menor é descartado.${source?' Condições de atributo, pavor e bônus de item já entram; o resto vai em Passos.':''}</p></section>`;
}
function lockPanel(state){
 const l=state.lock,open=l.tries.at(-1)?.answer.every(a=>a==='exato'),broken=!open&&l.tries.length>=l.limit;
 return `<section class="gm-panel"><h3>Fechadura</h3><div class="gt-settings">${input('lock.count',l.count,{label:'Dados',type:'number'})}${select('lock.sides',l.sides,dice().concat({value:20,label:'d20'}),'Tipo')}${input('lock.limit',l.limit,{label:'Tentativas até emperrar',type:'number'})}${btn('lock-new','Gerar senha')}</div>
 ${l.secret.length?`<p class="gt-secret">Senha: <b>${l.secret.join(' - ')}</b> <small>só você vê</small></p><div class="gt-row gt-inline">${input('lock.guess',l.guess,{label:'Tentativa do jogador',hidden:true,placeholder:`Ex.: ${l.secret.map(()=>3).join(' ')}`,extra:'data-enter="lock-try"'})}${btn('lock-try','Conferir',{kind:'primary',disabled:Boolean(open||broken)})}<span class="gt-round-note">${open?'Aberta!':broken?'Emperrou: só arrombando ou com a chave.':`${l.limit-l.tries.length} tentativas restantes`}</span></div>
 ${l.tries.length?`<ol class="gt-tries">${l.tries.map(t=>`<li>${t.guess.map((g,i)=>`<span class="is-${t.answer[i]}"><b>${g}</b> ${t.answer[i]}</span>`).join('')}</li>`).join('')}</ol>`:''}<p class="hint">“Baixo” quer dizer que o número da senha é menor que o da tentativa. Tentativas por ação pelo Crime: d4 1, d6 2, d8 3, d10 4, D12 5.</p>`:''}</section>`;
}
function extendedPanel(state){
 const x=state.extended,status=extendedStatus(x);
 return `<section class="gm-panel"><h3>Teste estendido</h3><div class="gt-row">${EXTENDED_LENGTHS.map(l=>btn('extended-goal',`${l.name} (${l.goal})`,{value:l.goal}))
  .join('')}</div><div class="gt-settings">${input('extended.goal',x.goal,{label:'Meta (MP)',type:'number'})}${input('extended.dt',x.dt,{label:'DT',type:'number'})}${input('extended.limit',x.limit,{label:'Falhas para fracassar',type:'number'})}</div>
 <div class="gt-progress" role="img" aria-label="${x.points} de ${x.goal} pontos"><i style="width:${Math.min(100,x.points/x.goal*100)}%"></i></div><p class="gt-counter"><b>${x.points}/${x.goal}</b> pontos · <b>${x.failures}/${x.limit}</b> falhas${status==='success'?' · <b>Conseguiram!</b>':status==='failure'?' · <b>Fracassaram.</b>':''}</p>
 <div class="gt-row gt-inline">${input('extended.skill',x.skill,{label:'Perícia',hidden:true,placeholder:'Perícia usada'})}${input('extended.dice',x.dice,{label:'Dados rolados',hidden:true,placeholder:'Dados: 5 3 +1',extra:'data-enter="extended-add"'})}${btn('extended-add','Lançar',{kind:'primary',disabled:status!=='open'})}${btn('extended-reset','Zerar')}</div>
 ${x.used.length?`<p class="hint">Já usadas: ${e(x.used.join(', '))}. No teste aberto, cada perícia só vale uma vez.</p>`:''}</section>`;
}
function rollsScreen(ctx){return `<div class="gt-columns"><div class="gt-main">${rollerPanel(ctx)}${tablePanel(ctx.state)}</div><aside class="gt-side">${logPanel(ctx.state,8)}${extendedPanel(ctx.state)}${lockPanel(ctx.state)}</aside></div>`;}

// ---------- Regras ----------
function ruleCard(r){return `<article class="gt-rule"><header><h3>${e(r.title)}</h3><span>${e(r.group)} · ${page(r.page)}</span></header>${r.text?`<p>${e(r.text)}</p>`:''}${r.table?`<div class="gt-scroll"><table class="gt-table"><thead><tr>${r.table.head.map(h=>`<th>${e(h)}</th>`).join('')}</tr></thead><tbody>${r.table.rows.map(row=>`<tr>${row.map(c=>`<td>${e(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:''}</article>`;}
function rulesScreen({state}){
 const {query,group}=state.rules,found=searchRules(query,group);
 return `<div class="gt-search">${input('rules.query',query,{label:'Buscar regra',type:'search',placeholder:'Ex.: moribundo, cobertura, porta, algoz'})}<div class="gt-row" role="group" aria-label="Assunto">${['',...RULE_GROUPS].map(g=>`<button type="button" class="gt-filter" data-action="gm-tool" data-verb="rules-group" data-value="${e(g)}" aria-pressed="${g===group}">${e(g||'Tudo')}</button>`).join('')}</div></div>
 <div class="gt-rules">${found.map(ruleCard).join('')||'<p class="gm-empty">Nada encontrado. Tente uma palavra só ou volte para “Tudo”.</p>'}</div><p class="hint">Resumos do Playtest Gamma v1.0, com a página do livro para conferir o texto completo.</p>`;
}
const heads={cena:['Cena','Controle rodadas, fases, condições e contadores sem sair da mesa.'],rolagens:['Rolagens','Testes com críticos e pavor, tabelas do livro e desafios.'],regras:['Regras','Busque por qualquer palavra e veja a página do livro.']};
export function renderGmTools(mode,ctx){
 const screen={cena:sceneScreen,rolagens:rollsScreen,regras:rulesScreen}[mode];
 return `<div class="gt gt-${mode}"><div class="gm-heading"><div><h2>${heads[mode][0]}</h2><p>${heads[mode][1]}</p></div></div>${screen(ctx)}</div>`;
}
