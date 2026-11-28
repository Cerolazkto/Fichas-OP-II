// Ficha OP II v0.1.16: modelos próprios do mestre, separados de agentes.
import {makeCharacter,normalizeCharacter,makeId,clampInt} from './core.js';
export const GM_STORAGE_KEY='ficha-op2-comunidade/v1/mestre';
export const FEAR_ELEMENTS=['Sangue','Morte','Conhecimento','Energia','Medo'];
// Retratos do mestre são arquivos locais compactados, nunca HTML/SVG nem URLs arbitrárias.
export function safeGmPortrait(value){return typeof value==='string'&&value.length<180000&&/^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(value)?value:'';}
export function gmElementList(sheet){
 const primary=FEAR_ELEMENTS.includes(sheet?.element)?sheet.element:'Sangue';
 const choices=Array.isArray(sheet?.elements)?sheet.elements:[];
 return [primary,...new Set(choices.filter(value=>FEAR_ELEMENTS.includes(value)&&value!==primary))];
}
const txt=(value,max=2000)=>String(value??'').slice(0,max);
const points=(x,max=9999)=>clampInt(x,0,max,0);
const gmAttributeDice=[4,6,8,10,12,20];
export function normalizeGmAttributes(attributes){return Object.fromEntries(['fisico','mente','emocao'].map(id=>[id,gmAttributeDice.includes(Number(attributes?.[id]))?Number(attributes[id]):6]));}
export const baseSkills=()=>makeCharacter('Base').skills.map(s=>({id:s.id,name:s.name,attribute:s.attribute,die:4,specialty:s.specialty||''}));
export function createGmSheet(kind='npc'){
 const monster=kind==='monster';
 return {id:makeId(),kind:monster?'monster':'npc',name:monster?'Nova criatura':'Novo NPC',pvMax:10,pvCurrent:10,
  skills:baseSkills(),items:[],notes:'',portrait:'',attributes:{fisico:6,mente:6,emocao:6},
  ...(monster?{element:'Sangue',elements:['Sangue'],actions:[],powers:[],fearEnigma:''}:{vocation:''})};
}
function normalizeSkills(skills){const provided=new Map((Array.isArray(skills)?skills:[]).filter(s=>s&&typeof s.id==='string').map(s=>[s.id,s]));return baseSkills().map(s=>{const p=provided.get(s.id)||{};return {...s,die:[4,6,8,10,12,20].includes(Number(p.die))?Number(p.die):4,specialty:txt(p.specialty||'',70)};});}
// Reaproveita exatamente a mesma normalização de equipamentos dos personagens.
// Isso preserva armaduras, munições, usos, armas, modificações e backups antigos.
export function normalizeNpcItems(items){
 const agent=makeCharacter('Normalização de inventário');
 agent.gear=(Array.isArray(items)?items:[]).slice(0,150);
 return normalizeCharacter(agent).gear;
}
function normalizeItems(items){return normalizeNpcItems(items);}
function normalizePowers(items){return (Array.isArray(items)?items:[]).slice(0,100).map(x=>({id:txt(x?.id||makeId(),90),name:txt(x?.name,130),description:txt(x?.description,4000)}));}
export function normalizeGmSheet(sheet){if(!sheet||!['npc','monster'].includes(sheet.kind))return null;const base=createGmSheet(sheet.kind);const normalized={...base,id:txt(sheet.id||makeId(),90),name:txt(sheet.name,110),pvMax:clampInt(sheet.pvMax,1,99999,10),pvCurrent:points(sheet.pvCurrent,99999),notes:txt(sheet.notes,5000),portrait:safeGmPortrait(sheet.portrait),skills:normalizeSkills(sheet.skills),attributes:normalizeGmAttributes(sheet.attributes)};normalized.pvCurrent=Math.min(normalized.pvCurrent,normalized.pvMax);
 if(sheet.kind==='npc')return {...normalized,vocation:txt(sheet.vocation,90),items:normalizeItems(sheet.items)};
 return {...normalized,element:FEAR_ELEMENTS.includes(sheet.element)?sheet.element:'Sangue',elements:gmElementList(sheet),actions:normalizePowers(sheet.actions),powers:normalizePowers(sheet.powers),fearEnigma:txt(sheet.fearEnigma,8000)};}
export function normalizeGmCollection(data){return (Array.isArray(data)?data:[]).slice(0,150).map(normalizeGmSheet).filter(Boolean);}
export function exportVisibleCharacter(c){if(!c||!c.id||!c.identity)return null;
 // Retratos podem exceder o tamanho da transmissão e não são necessários para a consulta.
 const copy=JSON.parse(JSON.stringify(c));copy.identity.portrait='';copy.identity.avatar='';return copy;
}
export function tokenLink(kind,id,ownerId=''){
 if(!['player','npc','monster'].includes(kind)||!id)return null;
 return {v:1,kind,id:txt(id,120),ownerId:txt(ownerId,120)};
}
export function isOwnedTokenLink(link,localId,role){return !!link&&(role==='GM'||(link.kind==='player'&&link.ownerId===localId));}
