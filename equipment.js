/** Inventário: carga, mochilas e uso dos itens antigos que continuam em fichas salvas. */
import {weaponStats,WEAPON_MODS} from './weapons.js';
import {getArsenalItem} from './arsenal.js';
import {getEquipmentUseRule,getVulcanItem,PROTECTION_ITEMS} from './vulcan.js';
/** Item das regras anteriores ao Arsenal da Van: sai do catálogo, mas segue na ficha de quem já o tinha. */
export function isLegacyItem(item){
 return Boolean(item&&!getArsenalItem(item)&&(item.sourceId||item.weapon||item.ammo||item.consumable||item.protectionSlot));
}
/** Equipamentos utilitários com efeitos mensuráveis no inventário (Vulcan v6, pág. 52). */
export function isBackpack(item){
 if(!item)return false;
 if(getArsenalItem(item))return Boolean(getArsenalItem(item).capacity);
 const reference=item.sourceId?getVulcanItem(item.sourceId):null;
 return reference?reference.name==='Mochila':String(item.name||'').trim()==='Mochila';
}
export function backpackSpace(item){
 return isBackpack(item)&&item.equipped===true&&Number(item.quantity)>0
  ?getArsenalItem(item)?.capacity||(item.modifications?.mochila_ampliada?8:4):0;
}
/** Mochilas não acumulam capacidade; só uma pode estar vestida. */
export function backpackCapacityBonus(gearList){
 return Math.max(0,...(gearList||[]).map(backpackSpace));
}
export function setBackpackEquipped(gearList,id,worn){
 const item=(gearList||[]).find(x=>x.id===id);
 if(!isBackpack(item)||Number(item.quantity)<=0)return false;
 if(worn)for(const other of gearList)if(other!==item&&isBackpack(other))other.equipped=false;
 item.equipped=Boolean(worn);
 return true;
}
/** Cálculo único para agentes e NPCs; kits perdem carga conforme são usados. */
export function inventoryUsedSlots(items){
 return Math.round((items||[]).reduce((sum,item)=>{
  const value=Number.isFinite(item?.load)?Math.max(0,item.load):0;
  const quantity=Math.max(0,Math.trunc(Number(item?.quantity)||0));
  const use=getEquipmentUseRule(item);
  if(use?.decreasingLoad&&item?.consumable){
   const used=Math.max(0,Number(item.consumable.total)-Number(item.consumable.remaining));
   return sum+Math.max(0,value*quantity-used);
  }
  return sum+value*quantity;
 },0)*100)/100;
}
export function reconcileBackpacks(items){
 let found=false;
 for(const item of items||[])if(isBackpack(item)){
  if(!Number(item.quantity)||found)item.equipped=false;
  else if(item.equipped===true)found=true;
 }
 return items;
}
export const PROTECTION_MODS=Object.freeze([
 {id:'reforcada',name:'Reforçada',cost:2,loadDelta:.5,effect:'+1 Armadura; +0,5 carga.'},
 {id:'leve',name:'Leve',cost:1,loadDelta:-.5,effect:'−0,5 carga, mínimo de 0,5; incompatível com Reforçada.'},
 {id:'isolante',name:'Isolante',cost:2,loadDelta:.5,effect:'RD 3 contra Fogo, Frio ou Elétrico (escolhido na compra); +0,5 carga.'},
 {id:'empunhadura_estabilizada',name:'Empunhadura Estabilizada',cost:2,loadDelta:0,effect:'Escudo ativa ao perder teste oposto com resultado >6 em vez de >7.'},
 {id:'amortecedora',name:'Amortecedora',cost:2,loadDelta:.5,effect:'RD 2 contra Impacto; +0,5 carga.'}
]);
/** Estado de uso: somente proteções vestidas/empunhadas concedem efeitos.
 * Um Hazmat ocupa corpo inteiro, mas não impede empunhar escudo.
 */
export function protectionSlotOf(item){
 if(!item||item.category!=='Proteções')return '';
 return item.protectionSlot||getVulcanItem(item.sourceId)?.slot||PROTECTION_ITEMS.find(x=>x.name===item.name)?.slot||'';
}
export function protectionConflicts(a,b){
 const x=protectionSlotOf(a),y=protectionSlotOf(b);
 if(!x||!y||a===b)return false;
 if(x==='escudo'||y==='escudo')return x==='escudo'&&y==='escudo';
 if(x==='traje'||y==='traje')return true;
 // O equipamento do rosto impede capacete e vice-versa, conforme regra da mesa.
 if(['cabeca','rosto'].includes(x)&&['cabeca','rosto'].includes(y))return true;
 return x===y;
}
export function isProtectionEquipped(item){return Boolean(protectionSlotOf(item)&&item.equipped===true&&(!item.armorPoints||item.armorPoints.current>0));}
/** Ativa/desativa o equipamento solicitado e guarda automaticamente os incompatíveis. */
export function setProtectionEquipped(gearList,id,equipped=true){
 const item=gearList?.find(x=>x.id===id);
 if(!protectionSlotOf(item)||(equipped&&item.armorPoints?.current===0))return {ok:false,unequipped:[]};
 const unequipped=[];
 if(equipped){
  for(const other of gearList){
   if(other!==item&&isProtectionEquipped(other)&&protectionConflicts(item,other)){
    other.equipped=false;unequipped.push(other.name);
   }
  }
 }
 item.equipped=Boolean(equipped);
 return {ok:true,unequipped};
}
/** Normalização segura de backups que contenham equipamentos conflitantes. */
export function reconcileEquippedProtections(gearList){
 const equipped=[];
 for(const item of gearList||[]){
  if(item.equipped===true&&item.armorPoints?.current===0){item.equipped=false;continue;}
  if(!isProtectionEquipped(item))continue;
  if(equipped.some(other=>protectionConflicts(item,other)))item.equipped=false;
  else equipped.push(item);
 }
 return gearList;
}
export function activeProtectionSummary(gearList){
 const worn=(gearList||[]).filter(isProtectionEquipped);
 const armorPoints=worn.reduce((n,item)=>n+(ensureArmorPoints(item)?.current||0),0);
 const resistances=worn.flatMap(item=>protectionCardDetails(item).resistance.map(r=>({...r,item:item.name})));
 const immunities=worn.filter(item=>['rosto','traje'].includes(protectionSlotOf(item))).map(item=>item.name);
 const shields=worn.filter(item=>protectionSlotOf(item)==='escudo').map(item=>item.name);
 return {worn,armorPoints,resistances,immunities,shields};
}
/** Armadura é recurso consumível: 1 ponto absorve até 10 de dano; a zero, perde-se a proteção. */
export function armorMaxPoints(gear){
 if(!gear||gear.category!=='Proteções')return null;
 const ref=getVulcanItem(gear.sourceId)||PROTECTION_ITEMS.find(x=>x.name===gear.name);
 return typeof ref?.armor==='number'?Math.max(0,ref.armor+(gear.modifications?.reforcada?1:0)):null;
}
export function ensureArmorPoints(gear){
 const max=armorMaxPoints(gear);
 if(max===null)return null;
 const old=gear.armorPoints;
 const current=old&&Number.isFinite(old.current)?Math.max(0,Math.min(max,Math.floor(old.current))):max;
 gear.armorPoints={current,max};
 return gear.armorPoints;
}
export function spendArmorPoint(gear){
 const value=ensureArmorPoints(gear);
 if(!value||value.current<=0)return {ok:false,destroyed:false};
 value.current-=1;
 return {ok:true,destroyed:value.current===0};
}
export function correctArmorPoint(gear){
 const value=ensureArmorPoints(gear);
 if(!value||value.current>=value.max)return false;
 value.current+=1;
 return true;
}
export function weaponModDescription(weapon){
 if(!weapon)return '';
 const stat=weaponStats({...weapon,mods:weapon.mods});if(!stat)return '';
 const active=WEAPON_MODS.filter(m=>Number(weapon.mods?.[m.id])>0).map(m=>`${m.name}${Number(weapon.mods[m.id])>1?' II':''}: ${m.effect}`);
 return `Arma ${weapon.family==='branca'?'Branca':weapon.family==='fogo'?'de Fogo':'de Disparo'}${weapon.damageType?' · '+({corte:'Corte',impacto:'Impacto',perfuracao:'Perfuração'}[weapon.damageType]||weapon.damageType):''} · ${stat.proficiency} · ${stat.hands} mão(s) · Dano ${stat.normalDamage} · Crítico ${stat.criticalDamage} · Bônus no ataque ${stat.attackBonus>=0?'+':''}${stat.attackBonus} · ${stat.skill} · Alcance ${stat.range}${active.length?' · '+active.join(' · '):''}`;
}
export function changeAmmo(gear,delta){if(!gear?.ammo)return false;const a=gear.ammo;const n=Math.max(0,Math.min(a.total,a.remaining+delta));if(n===a.remaining)return false;a.remaining=n;return true;}
export function changeCharges(gear,delta){if(!gear?.consumable)return false;const c=gear.consumable;const n=Math.max(0,Math.min(c.total,c.remaining+delta));if(n===c.remaining)return false;c.remaining=n;return true;}
/** Ao gastar consumíveis de uso único, quantidade representa unidades não utilizadas. */
export function changeEquipmentUses(gear,delta){
 const changed=changeCharges(gear,delta);
 if(changed&&getEquipmentUseRule(gear)?.uses===1)gear.quantity=gear.consumable.remaining;
 return changed;
}

/** Apresentação das proteções: não altera regras, custos nem itens salvos. */
export function protectionCardDetails(item){
 const reference=getVulcanItem(item?.sourceId)||PROTECTION_ITEMS.find(ref=>ref.name===item?.name&&ref.slot===(item?.protectionSlot||ref.slot));
 const slot=item?.protectionSlot||reference?.slot||'';
 const titles={tronco:'Tronco',cabeca:'Cabeça',escudo:'Escudo empunhado',rosto:'Rosto',traje:'Corpo inteiro'};
 const modifications=item?.modifications||{};
 const installed=PROTECTION_MODS.filter(m=>Boolean(modifications[m.id])).map(m=>({
   ...m,detail:m.id==='isolante'?`RD 3 contra ${['Fogo','Frio','Elétrico'].includes(modifications.isolante)?modifications.isolante:'Fogo'}; +0,5 carga.`:m.effect
 }));
 const resistance=[];
 if(modifications.isolante)resistance.push({type:['Fogo','Frio','Elétrico'].includes(modifications.isolante)?modifications.isolante:'Fogo',rd:3});
 if(modifications.amortecedora)resistance.push({type:'Impacto',rd:2});
 const threshold=modifications.empunhadura_estabilizada?6:7;
 let kind='armor',primaryLabel='PONTOS DE ARMADURA',primaryValue='—',subtitle='',mechanics=reference?.effect||'';
 let shieldClose='',shieldFar='';
 if(slot==='escudo'){
   kind='shield';primaryLabel='DEFESA DO ESCUDO';
   const ballistic=reference?.id==='mesa_escudo_balistico';
   const police=reference?.id==='mesa_escudo_policial';
   primaryValue=ballistic?'RB + 3':police?'RB':'Ver efeito';
   subtitle=ballistic?'Contra ataques à distância':police?'Redução da RB em teste oposto':'Consulte a descrição do escudo';
   shieldFar=ballistic?'Remove RB e reduz mais 3 de dano':police?'Remove a RB do dano':'';
   shieldClose=ballistic?'Reduz 2 de dano':police?'Remove a RB do dano':'';
   if(ballistic||police)mechanics=`Ativa ao perder um teste oposto de ataque com resultado superior a ${threshold}. À distância: ${shieldFar}. Corpo a corpo: ${shieldClose}. A redução não deixa o dano negativo.`;
 }else if(slot==='rosto'||slot==='traje'){
   kind='immunity';primaryLabel='PROTEÇÃO ESPECIAL';primaryValue='Imunidade';
   subtitle=slot==='rosto'?'Gases tóxicos inaláveis filtráveis':'Gases filtráveis e contato químico ambiental';
 }else{
   const armor=typeof reference?.armor==='number'?reference.armor:null;
   const points=armor!==null?ensureArmorPoints(item):null;
   if(points)primaryValue=`${points.current} / ${points.max}`;
   subtitle=points?'Cada ponto absorve até 10 de dano. Ao zerar, perde-se a proteção.':'Valor não definido no catálogo';
 }
 return {kind,slot,slotLabel:titles[slot]||'Proteção',primaryLabel,primaryValue,subtitle,mechanics,reference,installed,resistance,threshold,shieldFar,shieldClose,armorPoints:kind==='armor'?ensureArmorPoints(item):null};
}
