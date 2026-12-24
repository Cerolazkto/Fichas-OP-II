import {VULCAN_VOCATIONS,VULCAN_TALENTS,VULCAN_PROFILE_ABILITIES,VULCAN_LEVEL_MILESTONES,getVulcanItem,getEquipmentUseRule,PERMANENT_TRAUMAS,vocationPdModifier,dominioCapacity} from './vulcan.js';
import {OFFICIAL_VOCATIONS,isOfficial,officialNature,officialSkillBudget,officialVocationBonus,officialPowerSlots,patamarIndex,PATAMARES,NATURES,getOfficialOccupation,skillDie as testDie,normalizePurchase} from './oficial.js';
import {reconcileEquippedProtections,activeProtectionSummary,backpackCapacityBonus,inventoryUsedSlots,reconcileBackpacks} from './equipment.js';
import {getArsenalItem} from './arsenal.js';
/** Ficha OP II — modelo de dados local; não oficial.
 * Referência: "ORDEM PARANORMAL II — TEORIAS E HOMEBREW'S", Static, Ojimo, Portill & Vescose.
 * O conjunto “oficial” (oficial.js) segue o Playtest Gamma v1.0 e é o padrão das fichas novas.
 * Valores com asteriscos são teorias/homebrew do documento, NÃO regras oficiais.
 */
export const STORAGE_KEY = 'ficha-op2-comunidade/v1';
export const DICE = [4,6,8,10,12,20];
export const ATTR_DICE = [4,6,8,10,12];
// As 20 perícias do Playtest Gamma v1.0 (p. 101–105). Os ids antigos foram mantidos para não
// quebrar fichas salvas: persuasao = Carisma, pesquisar = Inspecionar, intimidacao = Intimidar.
export const FIXED_SKILLS = Object.freeze([
  {id:'acrobacia',name:'Acrobacia',attribute:'fisico'},
  {id:'aptidao',name:'Aptidão',attribute:'mente'},
  {id:'atletismo',name:'Atletismo',attribute:'fisico'},
  {id:'crime',name:'Crime',attribute:'fisico'},
  {id:'disciplina',name:'Disciplina',attribute:'emocao'},
  {id:'enganacao',name:'Enganação',attribute:'emocao'},
  {id:'furtividade',name:'Furtividade',attribute:'fisico'},
  {id:'intimidacao',name:'Intimidar',attribute:'emocao'},
  {id:'intuicao',name:'Intuição',attribute:'emocao'},
  {id:'luta',name:'Luta',attribute:'fisico'},
  {id:'maquinas',name:'Máquinas',attribute:'mente'},
  {id:'medicina',name:'Medicina',attribute:'mente'},
  {id:'ocultismo',name:'Ocultismo',attribute:'mente'},
  {id:'percepcao',name:'Percepção',attribute:'mente'},
  {id:'persuasao',name:'Carisma',attribute:'emocao'},
  {id:'pesquisar',name:'Inspecionar',attribute:'mente'},
  {id:'pontaria',name:'Pontaria',attribute:'fisico'},
  {id:'sobrevivencia',name:'Sobrevivência',attribute:'mente'},
  {id:'tecnologia',name:'Tecnologia',attribute:'mente'},
  {id:'vigor',name:'Vigor',attribute:'fisico'},
]);
export function defaultSkills(){return FIXED_SKILLS.map(s=>({...s,die:4,notes:'',specialty:''}));}
/** Cada campo de Aptidão é uma perícia própria: além da fixa, a ficha pode ter outras. */
export const MAX_EXTRA_APTITUDES=12;
export function makeAptitude(specialty='',id=`aptidao_${makeId().replace(/[^a-z0-9]/gi,'').slice(0,18)}`){return {id,name:'Aptidão',attribute:'mente',die:4,notes:'',specialty,isAptitude:true};}
const normKey=(text)=>String(text??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s*\(.*\)\s*$/,'').replace(/[^a-z]/g,'');
export function migrateSkills(oldSkills){
  const fixed=defaultSkills();const archived=[];const seen=new Set();const extras=[];
  for(const src of Array.isArray(oldSkills)?oldSkills.slice(0,120):[]){
    if(/^aptidao_[a-z0-9]{1,24}$/i.test(String(src?.id||''))){
      if(extras.length<MAX_EXTRA_APTITUDES&&!extras.some(s=>s.id===src.id))extras.push({...makeAptitude(String(src.specialty||'').slice(0,60),src.id),die:clampDie(src.die),notes:String(src.notes||'').slice(0,300)});
      continue;
    }
    const key=normKey(src?.name||src?.id),index=fixed.findIndex(s=>normKey(s.name)===key||s.id===src?.id);
    if(index<0||seen.has(index)){
      if(src&&typeof src==='object')archived.push({id:String(src.id||''),name:String(src.name||''),attribute:String(src.attribute||''),die:clampDie(src.die),notes:String(src.notes||'')});
      continue;
    }
    seen.add(index);const oldName=String(src?.name||'');
    fixed[index].die=clampDie(src.die);
    fixed[index].notes=String(src?.notes||'').slice(0,300);
    if(fixed[index].id==='aptidao'){
      const suffix=oldName.match(/\(([^)]*)\)/)?.[1]||'';
      fixed[index].specialty=String(src.specialty||suffix).slice(0,60);
    }
  }
  fixed.splice(fixed.findIndex(s=>s.id==='aptidao')+1,0,...extras);
  return {fixed,archived};
}
export function skillLabel(skill){return (skill.id==='aptidao'||skill.isAptitude)&&skill.specialty?.trim()?`Aptidão (${skill.specialty.trim()})`:skill.name;}
export function rollSkillTest(skill,attributes,random=Math.random){
  const skillDie=clampDie(skill?.die,DICE,4);
  const attributeDie=clampDie(attributes?.[skill?.attribute],ATTR_DICE,6);
  const randomDie=(sides)=>Math.min(sides,Math.max(1,Math.floor(Number(random())*sides)+1));
  const skillResult=randomDie(skillDie), attributeResult=randomDie(attributeDie);
  return {skillDie,attributeDie,skillResult,attributeResult,total:skillResult+attributeResult,
    notation:`d${skillDie} + d${attributeDie}`};
}
/** Dado efetivo de uma perícia (considera a vocação Perito) pronto para `rollSkillTest`. */
export function withTestDie(c,skill){return {...skill,die:testDie(c,skill)};}
export const LEVEL_MILESTONES = Object.freeze({2:'Aumento de atributo',3:'Grau de treinamento',4:'Habilidade de nível',5:'Aumento de atributo',6:'Grau de treinamento',7:'Habilidade de nível',8:'Aumento de atributo',9:'Grau de treinamento',10:'Habilidade de nível'});

export const OCCUPATIONS = [
  {id:'artista',name:'Artista',ability:'Foco Emocional',description:'Em um teste emocional, pode gastar 2 PD para receber +d4 no teste. Melhoria teórica: aumentar o dado em um passo elevando o custo em 2 PD.',stars:1},
  {id:'artista_marcial',name:'Artista Marcial',ability:'Mão Pesada',description:'Proficiência com armas brancas e +2 de dano com essas armas.',stars:1},
  {id:'assassino',name:'Assassino',ability:'Pronto pra Matar',description:'Proficiência com armas brancas; em ataque com elas, pode gastar 3 PD para receber +d8. Melhoria especulativa prevista no documento.',stars:1},
  {id:'atleta',name:'Atleta',ability:'Foco Físico',description:'Em um teste físico, pode gastar 2 PD para receber +d4 no teste. Melhoria teórica: aumentar o dado em um passo elevando o custo em 2 PD.',stars:1},
  {id:'cientista',name:'Cientista',ability:'Foco Mental',description:'Em um teste mental, pode gastar 2 PD para receber +d4 no teste. Melhoria teórica: aumentar o dado em um passo elevando o custo em 2 PD.',stars:1},
  {id:'desgarrado',name:'Desgarrado',ability:'Calejado',description:'+1 PV e mais 1 PV adicional a cada nível (bônus sugerido pelo homebrew).',stars:3},
  {id:'figura_religiosa',name:'Figura Religiosa',ability:'Poder da Fé',description:'Escolha uma perícia emocional e aumente seu dado para d6.',stars:1},
  {id:'medico',name:'Médico',ability:'Técnica Medicinal',description:'Quando usa um efeito que recupera PV, recupera +1 PV (ou +1 por dado).',stars:0},
  {id:'militar',name:'Militar',ability:'Para Bellum',description:'Proficiência com armas de fogo e +2 de dano com elas.',stars:0},
  {id:'operario',name:'Operário',ability:'Esforço & Suor',description:'Escolha uma perícia física e aumente seu dado para d6.',stars:0},
  {id:'policial',name:'Policial',ability:'Linha de Tiro',description:'Proficiência com armas de fogo; em ataque com elas, pode gastar 3 PD para receber +d8. Melhoria especulativa prevista no documento.',stars:1},
  {id:'professor',name:'Professor',ability:'Mentoria',description:'Ao ajudar alguém, pode testar a perícia usada contra DT 7; com sucesso, o aliado pode substituir um de seus dados pelo resultado alto do professor.',stars:0},
  {id:'escritorio',name:'Profissional de Escritório',ability:'Conhecimento Técnico',description:'Escolha uma perícia mental e aumente seu dado para d6.',stars:0},
  {id:'terapeuta',name:'Terapeuta',ability:'Técnica Terapêutica',description:'Quando usa um efeito que recupera PD, recupera +1 PD (ou +1 por dado).',stars:1},
  {id:'universitario',name:'Universitário',ability:'Dedicação',description:'+1 PD e mais 1 PD adicional a cada nível (bônus sugerido pelo homebrew).',stars:3},
];
export const PROFILES = [
  {id:'analista',name:'Analista',ability:'Avaliação',description:'Pode gastar uma ação e 2 PD para analisar um ser/ambiente e receber dois dados bônus d4, distribuíveis em testes relacionados. Melhorias de dado são especulativas.',stars:2},
  {id:'executor',name:'Executor',ability:'Ímpeto',description:'Barra de 3 espaços, preenchida a cada teste falho. Gaste 1 para +d4 em teste, ou 3 para aumentar um atributo em um passo até o fim da cena. Melhorias adicionais são especulativas.',stars:1},
  {id:'vigilante',name:'Vigilante',ability:'Prontidão',description:'No início de um conflito, pode gastar 3 PD para agir numa rodada antes dos demais; melhoria de custo é especulativa.',stars:2},
];
export const LEVEL_ABILITIES = [
  {id:'analista_1',profile:'analista',name:'Amor pela Descoberta',description:'Ao examinar um ponto de interesse e descobrir uma informação nova, recupera 1 PD.',stars:0},
  {id:'analista_2',profile:'analista',name:'Olhar Infalível',description:'Ao examinar, pode gastar 2 PD para repetir um dado do teste.',stars:0},
  {id:'analista_3',profile:'analista',name:'Tempo para Pensar',description:'Se for o último a agir, pode gastar 2 PD para aumentar uma perícia em um passo (regra especulativa).',stars:2},
  {id:'executor_1',profile:'executor',name:'Estoico',description:'+d4 em testes de trauma; na primeira vez que testa trauma por cena, recupera d6 PD.',stars:1},
  {id:'executor_2',profile:'executor',name:'Incansável',description:'Uma vez por cena de conflito, pode gastar 5 PV para realizar uma ação extra.',stars:0},
  {id:'executor_3',profile:'executor',name:'Vou na Frente',description:'+d4 em testes de arrombar e segurar (regra especulativa).',stars:2},
  {id:'vigilante_1',profile:'vigilante',name:'Acrobata',description:'Ao esquivar, pode gastar 2 PD para aumentar em um passo o dado bônus de esquiva.',stars:2},
  {id:'vigilante_2',profile:'vigilante',name:'Varredura Ampla',description:'Ao investigar um ponto de interesse, pode escolher duas perícias e receber informação das duas.',stars:0},
  {id:'vigilante_3',profile:'vigilante',name:'Adaptar aos Imprevistos',description:'Quando obtém falha crítica, pode rolar outra vez na tabela de efeitos, mantendo o segundo resultado.',stars:2},
];

export function makeId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `op2-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,10)}`;
}
export function clampInt(value,min,max,fallback=min) {
  const n=Number(value);
  return Number.isFinite(n)?Math.min(max,Math.max(min,Math.trunc(n))):fallback;
}
export function clampDie(value,choices=DICE,fallback=4) {
  const n=Number(value);
  return choices.includes(n)?n:fallback;
}
export function makeCharacter(name='Novo agente',ruleset='vulcan') {
  const now=new Date().toISOString();
  return {id:makeId(),schema:2,ruleset:['static','oficial'].includes(ruleset)?ruleset:'vulcan',createdAt:now,updatedAt:now,
    identity:{name,player:'',concept:'',age:'',appearance:'',portrait:'',avatar:''},
    level:1,nex:'0%',occupation:'',career:'',nature:'equilibrada',profile:'',vocationAnimalName:'',vocationSkillChoice:'',vocationOption:'',vocationTrauma:'',retiredVocation:'',folder:'',
    attributes:{fisico:6,emocao:6,mente:6},
    resources:{pvExtra:0,pdExtra:0,pvBonus:0,pdBonus:0,pvCurrent:10,pdCurrent:10,impeto:0,analise:0,dominio:0},
    skills:defaultSkills(),archivedSkills:[],spentSkillAbility:0,chosenAbilities:[],vulcanTalents:[],vulcanUpgrades:[],customAbilities:[],gear:[],
    economy:{wealthLevel:1,pcCurrent:5,slotsBonus:0,proficiencies:'Armas simples'},purchase:normalizePurchase(),relations:'',relationEntries:[],
    resourcesPreset:'',notes:'',history:'',conditions:''};
}
/** Cálculos do Playtest Gamma que substituem os dos homebrews. */
function deriveOfficial(c,{level,fisico,emocao,mente,spentOnSkills,attrSpent}){
  const nature=officialNature(c),bonus=officialVocationBonus(c),tier=patamarIndex(level),limits=PATAMARES[tier];
  // Homebrews da mesa sem equivalente oficial (Traumatizado) continuam alterando os PD.
  const pdOccupation=bonus.pd+vocationPdModifier(c),skillBudget=officialSkillBudget(mente,level);
  const pvBonus=clampInt(c?.resources?.pvBonus,-999,999,0),pdBonus=clampInt(c?.resources?.pdBonus,-999,999,0);
  return {isOfficial:true,isVulcan:false,nature,patamar:limits.name,limits,pvBonus,pdBonus,
    pvMax:Math.max(1,fisico+nature.pv*level+bonus.pv+pvBonus),pdMax:Math.max(0,emocao+nature.pd*level+pdOccupation+pdBonus),
    pvOccupation:bonus.pv,pdOccupation,attrBudget:2,attrLeft:2-attrSpent,
    skillBudget,spentAbility:0,skillLeft:skillBudget-spentOnSkills,levelSlots:officialPowerSlots(c),pool:0,unassigned:0};
}
export function derive(c) {
  const level=clampInt(c?.level,1,10,1);
  const a=c?.attributes||{};
  const fisico=clampDie(a.fisico,ATTR_DICE,6),emocao=clampDie(a.emocao,ATTR_DICE,6),mente=clampDie(a.mente,ATTR_DICE,6);
  const atletismo=clampDie(c?.skills?.find(s=>s.id==='atletismo')?.die,DICE,4);
  const disciplina=clampDie(c?.skills?.find(s=>s.id==='disciplina')?.die,DICE,4);
  const pvExtra=clampInt(c?.resources?.pvExtra,0,10000,0);
  const pdExtra=clampInt(c?.resources?.pdExtra,0,10000,0);
  const pool=level*3;
  const isVulcan=c?.ruleset==='vulcan';
  const occ=c?.occupation||'';
  const pvOccupation=!isVulcan&&occ==='desgarrado'?level:0;
  const pdOccupation=!isVulcan&&occ==='universitario'?level:vocationPdModifier(c);
  const attrBudget=isVulcan?(2+(level>=4?1:0)+(level>=7?1:0)+(level>=10?1:0)):
    (1+(level>=2?1:0)+(level>=5?1:0)+(level>=8?1:0));
  const attrSpent=[fisico,emocao,mente].reduce((sum,die)=>sum+(ATTR_DICE.indexOf(die)-ATTR_DICE.indexOf(6)),0);
  const skillBudget=isVulcan?4+mente+(level>=3?6:0)+(level>=6?6:0)+(level>=9?6:0):
    4+mente/2+(level>=3?7:0)+(level>=6?7:0)+(level>=9?7:0);
  const spentOnSkills=(c.skills||[]).reduce((sum,skill)=>sum+Math.max(0,DICE.indexOf(clampDie(skill.die,DICE,4))),0);
  const spentAbility=clampInt(c.spentSkillAbility,0,10000,0);
  const levelSlots=isVulcan?((level>=3?1:0)+(level>=6?1:0)+(level>=9?1:0)):
    ((level>=4?1:0)+(level>=7?1:0)+(level>=10?1:0));
  const patamar=level>=8?'Lenda':level>=5?'Elite':level>=2?'Veterano':'Iniciante';
  const wealthSuggested=level>=8?4:level>=5?3:level>=2?2:1;
  const wealthLevel=clampInt(c?.economy?.wealthLevel,1,100,1);
  const pcCurrent=clampInt(c?.economy?.pcCurrent,0,99999,5);
  const backpackBonus=backpackCapacityBonus(c?.gear||[]);
  const inventoryCapacity=fisico+clampInt(c?.economy?.slotsBonus,0,1000,0)+backpackBonus;
  // Carga desconhecida (— ou *) não entra na soma enquanto não for definida pela mesa.
  const usedSlots=inventoryUsedSlots(c?.gear||[]);
  const activeProtection=activeProtectionSummary(c?.gear||[]);
  const chosenTalents=(c?.vulcanTalents||[]).filter(id=>VULCAN_TALENTS.some(t=>t.id===id)).length;
  const upgrades=(c?.vulcanUpgrades||[]).length;
  const base={level,pool,pvExtra,pdExtra,unassigned:pool-pvExtra-pdExtra,pvMax:fisico+atletismo+pvExtra+pvOccupation,
    pdMax:Math.max(0,emocao+disciplina+pdExtra+pdOccupation),pvOccupation,pdOccupation,isVulcan,patamar,wealthSuggested,wealthLevel,pcCurrent,
    inventoryCapacity,usedSlots,backpackBonus,overloaded:usedSlots>inventoryCapacity,
    // Até o Físico em espaços sem penalidade; até o dobro ficando lento (p. 83).
    maxCarry:inventoryCapacity+fisico,cannotCarry:usedSlots>inventoryCapacity+fisico,activeProtection,
    attrBudget,attrSpent,attrLeft:attrBudget-attrSpent,skillBudget,spentOnSkills,spentAbility,
    skillLeft:skillBudget-spentOnSkills-spentAbility,levelSlots,chosenTalents,upgrades};
  if(!isOfficial(c))return base;
  const official=deriveOfficial(c,{level,fisico,emocao,mente,spentOnSkills,attrSpent});
  return {...base,...official};
}
const string=(v,max=4000)=>typeof v==='string'?v.slice(0,max):'';
const array=(v,max)=>Array.isArray(v)?v.slice(0,max):[];
export function normalizeCharacter(source) {
  if(!source||typeof source!=='object'||Array.isArray(source)) throw new Error('Ficha inválida.');
  // Ausência de ruleset identifica fichas criadas na v0.1.4 ou anterior.
  const c=makeCharacter('Novo agente',['vulcan','oficial'].includes(source.ruleset)?source.ruleset:'static');
  c.id=string(source.id,100)||c.id;
  c.createdAt=string(source.createdAt,40)||c.createdAt;
  c.updatedAt=string(source.updatedAt,40)||c.updatedAt;
  const id=source.identity||{};
  for(const key of Object.keys(c.identity)) c.identity[key]=string(id[key],['portrait','avatar'].includes(key)?320000:300);
  c.folder=string(source.folder,60);
  c.level=clampInt(source.level,1,10,1);
  c.nex=string(source.nex,40)||'0%';
  // Preserva a escolha antiga caso a vocação tenha sido removida do catálogo WIP.
  const isAvailable=(c.ruleset==='oficial'?[...OFFICIAL_VOCATIONS,...VULCAN_VOCATIONS]:c.ruleset==='vulcan'?VULCAN_VOCATIONS:OCCUPATIONS).some(v=>v.id===source.occupation);
  c.occupation=isAvailable?source.occupation:'';
  c.retiredVocation=string(source.retiredVocation,100)||(c.ruleset!=='static'&&!isAvailable?string(source.occupation,100):'');
  c.vocationAnimalName=string(source.vocationAnimalName,80);
  c.career=getOfficialOccupation(source.career)?source.career:'';
  c.nature=Object.hasOwn(NATURES,source.nature)?source.nature:'equilibrada';
  c.vocationOption=string(source.vocationOption,20);
  c.purchase=normalizePurchase(source.purchase);
  for(const k of ['pvBonus','pdBonus'])c.resources[k]=clampInt(source.resources?.[k],-999,999,0);
  c.profile=PROFILES.some(v=>v.id===source.profile)?source.profile:'';
  for(const k of ['fisico','emocao','mente'])c.attributes[k]=clampDie(source.attributes?.[k],ATTR_DICE,6);
  for(const k of ['pvExtra','pdExtra','pvCurrent','pdCurrent','impeto','analise'])c.resources[k]=clampInt(source.resources?.[k],0,10000,k==='pvCurrent'?c.attributes.fisico+clampDie((Array.isArray(source.skills)?source.skills:[]).find(s=>s.id==='atletismo')?.die,DICE,4):k==='pdCurrent'?c.attributes.emocao+clampDie((Array.isArray(source.skills)?source.skills:[]).find(s=>s.id==='disciplina')?.die,DICE,4):0);
  // Migra versões antigas preservando treinamento, notas e a especialização de Aptidão.
  // Perícias antigas fora da lista fixa ficam preservadas no backup como archivedSkills.
  const migrated=migrateSkills(source.skills);
  c.skills=migrated.fixed;
  c.archivedSkills=[...migrated.archived,...array(source.archivedSkills,120)].slice(0,120).map(s=>({
    id:string(s?.id,100),name:string(s?.name,100),attribute:string(s?.attribute,30),
    die:clampDie(s?.die),notes:string(s?.notes,300)
  }));
  c.spentSkillAbility=clampInt(source.spentSkillAbility,0,10000,0);
  c.chosenAbilities=array(source.chosenAbilities,10).filter(id=>LEVEL_ABILITIES.some(a=>a.id===id));
  c.vulcanTalents=array(source.vulcanTalents,30).filter(id=>VULCAN_TALENTS.some(a=>a.id===id));
  c.vulcanUpgrades=array(source.vulcanUpgrades,30).filter(id=>['perfil','vocacao',...VULCAN_TALENTS.map(t=>t.id)].includes(id));
  c.customAbilities=array(source.customAbilities,80).map(x=>({id:string(x?.id,100)||makeId(),name:string(x?.name,100),description:string(x?.description,2000)}));
  c.gear=array(source.gear,150).map(x=>{
    const official=getArsenalItem(x),ref=official||getVulcanItem(x?.sourceId);
    const useRule=official?null:getEquipmentUseRule(ref);
    const value=x?.load===null?null:typeof x?.load==='number'&&Number.isFinite(x.load)?Math.min(999,Math.max(0,Math.round(x.load*100)/100)):(ref?ref.load:0);
    const cost=x?.cost===null?null:typeof x?.cost==='number'&&Number.isFinite(x.cost)?Math.min(999,Math.max(0,x.cost)):(ref?.cost??0);
    // Migração não destrutiva: apenas a classificação dos registros de armas gerados pelo criador antigo.
    const oldNotes=string(x?.notes,2000);
    const notes=oldNotes.replace(/^(Arma (?:à distância|corpo a corpo) · )Marcial(?= · )/u,'$1Tática');
    const oldAmmoType=string(x?.ammo?.type,30);
    const ammoCalibre=oldAmmoType==='Flechas'||(oldAmmoType&&oldAmmoType!=='Balas')?'Único':x?.ammo?.calibre==='Grosso'?'Longo':string(x?.ammo?.calibre,30);
    const rawName=string(x?.name,120);
    // Flechas curtas/grossas antigas permanecem com a mesma reserva e usos, apenas com nome universal.
    const name=oldAmmoType==='Flechas'?rawName.replace(/^(Pacote de )?Flechas (?:Curtas|Grossas)(?= |$)/u,'$1Flechas'):rawName;
    const oldWeaponAmmo=string(x?.weapon?.ammoType,40);
    const migratedWeaponAmmo=oldWeaponAmmo==='Balas'?(x.weapon.proficiency==='Tática'&&Number(x.weapon.hands)===2?'Balas Longas':'Balas Curtas'):oldWeaponAmmo;
    return {id:string(x?.id,100)||makeId(),name,quantity:clampInt(x?.quantity,0,9999,1),notes,
      sourceId:ref?.id||'',category:string(x?.category,60)||ref?.category||'Livre',cost,load:value,
      loaded:clampInt(x?.loaded,0,official?.weapon?.capacity||0,0),
      weapon:x?.weapon&&typeof x.weapon==='object'?{...x.weapon,ammoType:migratedWeaponAmmo,rocketLoaded:x.weapon.rocketLoaded===true,mods:{...(x.weapon.mods||{})}}:null,
      ammo:x?.ammo&&typeof x.ammo==='object'?{type:oldAmmoType,calibre:ammoCalibre,modification:string(x.ammo.modification,30),remaining:clampInt(x.ammo.remaining,0,999999,0),total:clampInt(x.ammo.total,0,999999,0),perPack:clampInt(x.ammo.perPack,1,100,1)}:null,
      consumable:x?.consumable&&typeof x.consumable==='object'?{remaining:clampInt(x.consumable.remaining,0,999999,0),total:clampInt(x.consumable.total,0,999999,0)}:
        useRule?{remaining:useRule.uses*clampInt(x?.quantity,0,9999,1),total:useRule.uses*clampInt(x?.quantity,0,9999,1)}:null,
      protectionSlot:string(x?.protectionSlot,20)||ref?.slot||'',equipped:x?.equipped===true,modifications:x?.modifications&&typeof x.modifications==='object'?{...x.modifications}:{},
      // Fichas antigas começam com Armadura cheia; as novas preservam o desgaste atual.
      armorPoints:(typeof ref?.armor==='number'||x?.armorPoints)&&((typeof ref?.armor==='number')||Number.isFinite(x?.armorPoints?.max))?
        (()=>{const max=typeof ref?.armor==='number'?Math.max(0,ref.armor+(x?.modifications?.reforcada?1:0)):Math.max(0,Math.floor(x.armorPoints.max));return {max,current:clampInt(x?.armorPoints?.current,0,max,max)};})():null};
  });
  reconcileEquippedProtections(c.gear);
  reconcileBackpacks(c.gear);
  const economy=source.economy||{};
  c.economy={wealthLevel:clampInt(economy.wealthLevel,1,100,1),pcCurrent:clampInt(economy.pcCurrent,0,99999,5),
    slotsBonus:clampInt(economy.slotsBonus,0,1000,0),proficiencies:string(economy.proficiencies,250)||'Armas simples'};
  c.relations=string(source.relations,5000); // Migradas abaixo para o verso da ficha.
  c.relationEntries=array(source.relationEntries,150).filter(r=>r&&typeof r==='object').map(r=>({
    id:string(r.id,100)||makeId(),name:string(r.name,100),color:['profile','blue','red','green','gold','purple'].includes(r.color)?r.color:'profile',
    rating:clampInt(r.rating,0,5,0),used:r.used===true,description:string(r.description,1000)
  }));
  // Migração idempotente: preserva o texto de Relações nas entradas do verso, sem manter o campo obsoleto.
  if(c.relations.trim()){
    if(!c.relationEntries.some(r=>r.name==='Relações anteriores'&&r.description===c.relations.slice(0,1000))){
      c.relationEntries.push({id:makeId(),name:'Relações anteriores',color:'profile',rating:0,description:c.relations.slice(0,1000)});
      if(c.relations.length>1000)c.notes=[string(source.notes,14000),`[Relações anteriores — continuação]\n${c.relations.slice(1000)}`].filter(Boolean).join('\n\n').slice(0,15000);
    }
    c.relations='';
  }
  c.vocationSkillChoice=string(source.vocationSkillChoice,35);
  c.vocationTrauma=PERMANENT_TRAUMAS.some(t=>t.id===source.vocationTrauma)?source.vocationTrauma:'';
  c.resources.dominio=clampInt(source.resources?.dominio,0,dominioCapacity(c),0);
  c.resourcesPreset=string(source.resourcesPreset,30);

  for(const k of ['notes','history','conditions'])if(k!=='notes'||!c.notes)c[k]=string(source[k],15000);
  return c;
}
export function parseCollection(payload) {
  if(!payload||typeof payload!=='object')throw new Error('Arquivo JSON inválido.');
  const items=Array.isArray(payload.characters)?payload.characters:Array.isArray(payload)?payload:[payload];
  if(items.length===0||items.length>200)throw new Error('Quantidade de fichas inválida.');
  return items.map(normalizeCharacter);
}
export function makeExport(chars,folders=[]) {return {format:'ficha-op2-comunidade',version:3,exportedAt:new Date().toISOString(),source:'Teorias e Homebrew\'s — não oficial',folders:Array.isArray(folders)?folders.slice(0,200).map(f=>typeof f==='string'?f:({id:String(f?.id||'').slice(0,100),name:String(f?.name||'').slice(0,60),parentId:String(f?.parentId||'').slice(0,100),color:String(f?.color||'#D8AE6C').slice(0,7),collapsed:f?.collapsed===true})).filter(f=>typeof f==='string'?f.length>0:!!f.id&&!!f.name):[],characters:chars.map(normalizeCharacter)};}
export function starsText(n){return n?'*'.repeat(n):'base do documento';}
