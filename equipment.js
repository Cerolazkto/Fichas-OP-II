/** Regras da mesa: extensões de inventário consolidadas até a v0.1.15. */
import {weaponStats,canAddWeaponMod,WEAPON_MODS,ammoPack,AMMO_MODS} from './weapons.js';
import {getEquipmentUseRule,getVulcanItem,PROTECTION_ITEMS,esotericElement} from './vulcan.js';
/** Equipamentos utilitários com efeitos mensuráveis no inventário (Vulcan v6, pág. 52). */
export function isBackpack(item){
 if(!item)return false;
 const reference=item.sourceId?getVulcanItem(item.sourceId):null;
 return reference?reference.name==='Mochila':String(item.name||'').trim()==='Mochila';
}
export function backpackSpace(item){
 return isBackpack(item)&&item.equipped===true&&Number(item.quantity)>0
  ?(item.modifications?.mochila_ampliada?8:4):0;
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
export function upgradeBackpack(item){
 if(!isBackpack(item)||item.modifications?.mochila_ampliada)return false;
 item.modifications={...(item.modifications||{}),mochila_ampliada:true};
 item.cost=(Number(item.cost)||0)+1;return true;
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
export function canAddProtectionMod(gear,id){
 if(!gear||gear.category!=='Proteções'||gear.modifications?.[id])return false;
 const mod=PROTECTION_MODS.find(m=>m.id===id);if(!mod)return false;
 const slot=gear.protectionSlot||'';
 if(id==='reforcada')return ['tronco','cabeca'].includes(slot)&&!gear.modifications?.leve;
 if(id==='leve')return ['tronco','cabeca','escudo','traje'].includes(slot)&&!gear.modifications?.reforcada && Number(gear.load)>.5;
 if(id==='isolante')return ['tronco','traje'].includes(slot);
 if(id==='empunhadura_estabilizada')return slot==='escudo';
 if(id==='amortecedora')return ['tronco','cabeca'].includes(slot);
 return false;
}
export function applyProtectionMod(gear,id,type){
 if(!canAddProtectionMod(gear,id))return false;
 const mod=PROTECTION_MODS.find(m=>m.id===id);
 const previous=id==='reforcada'?{...(ensureArmorPoints(gear)||{})}:null;
 gear.modifications={...(gear.modifications||{}),[id]:id==='isolante'?type||'Fogo':true};
 gear.load=Math.max(.5,Math.round((Number(gear.load)+mod.loadDelta)*100)/100);
 if(id==='reforcada'&&previous?.max!=null){
   const max=armorMaxPoints(gear);
   gear.armorPoints={max,current:Math.min(max,previous.current+1)};
 }
 return true;
}
/** Planeja a compra com modificações, sem modificar a ficha ou cobrar PC. */
export function planProtectionPurchase(reference,modIds=[],isolation='Fogo',id='preview'){
 if(reference?.category!=='Proteções')return null;
 const gearList=[];const gear=addCatalogEquipment(gearList,reference,id);
 for(const modId of modIds){
   const mod=PROTECTION_MODS.find(x=>x.id===modId);
   if(!mod||!applyProtectionMod(gear,mod.id,isolation))return null;
   gear.cost=(Number(gear.cost)||0)+mod.cost;
 }
 return gear;
}
export function weaponModDescription(weapon){
 if(!weapon)return '';
 const stat=weaponStats({...weapon,mods:weapon.mods});if(!stat)return '';
 const active=WEAPON_MODS.filter(m=>Number(weapon.mods?.[m.id])>0).map(m=>`${m.name}${Number(weapon.mods[m.id])>1?' II':''}: ${m.effect}`);
 return `Arma ${weapon.family==='branca'?'Branca':weapon.family==='fogo'?'de Fogo':'de Disparo'}${weapon.damageType?' · '+({corte:'Corte',impacto:'Impacto',perfuracao:'Perfuração'}[weapon.damageType]||weapon.damageType):''} · ${stat.proficiency} · ${stat.hands} mão(s) · Dano ${stat.normalDamage} · Crítico ${stat.criticalDamage} · Bônus no ataque ${stat.attackBonus>=0?'+':''}${stat.attackBonus} · ${stat.skill} · Alcance ${stat.range}${active.length?' · '+active.join(' · '):''}`;
}
export function addWeaponMod(gear,id){
 if(!gear?.weapon||!canAddWeaponMod(gear.weapon,id))return false;
 const previousGenerated=weaponModDescription(gear.weapon);
 const previousNotes=String(gear.notes||'');
 const mod=WEAPON_MODS.find(m=>m.id===id);gear.weapon.mods={...(gear.weapon.mods||{}),[id]:(Number(gear.weapon.mods?.[id])||0)+1};
 // Não apaga observações personalizadas quando a arma ganha uma modificação.
 if(!previousNotes.trim()||previousNotes===previousGenerated)gear.notes=weaponModDescription(gear.weapon);
 gear.cost=(Number(gear.cost)||0)+mod.cost;return true;
}
export function createAmmoEntry(pack,id){return {id,name:pack.name,quantity:1,notes:pack.effect||'Pacote de munição.',sourceId:'',category:'Munições',cost:pack.cost,load:pack.load,ammo:{type:pack.type,calibre:pack.calibre,modification:pack.modification,remaining:pack.uses,total:pack.uses,perPack:pack.uses}};}
export function changeAmmo(gear,delta){if(!gear?.ammo)return false;const a=gear.ammo;const n=Math.max(0,Math.min(a.total,a.remaining+delta));if(n===a.remaining)return false;a.remaining=n;return true;}
export function changeCharges(gear,delta){if(!gear?.consumable)return false;const c=gear.consumable;const n=Math.max(0,Math.min(c.total,c.remaining+delta));if(n===c.remaining)return false;c.remaining=n;return true;}
export function addAmmoPack(gear,pack){if(!gear?.ammo)return false;const uses=Math.max(1,Number(pack?.uses)||gear.ammo.perPack);gear.quantity+=1;gear.ammo.total+=uses;gear.ammo.remaining+=uses;gear.ammo.perPack=uses;return true;}
export function addConsumablePot(gear){if(!gear?.consumable)return false;gear.quantity+=1;gear.consumable.total+=4;gear.consumable.remaining+=4;return true;}
export function prepareArrow(gearList,calibre,modification,id){
 // A preparação só parte de Flechas Comuns: explosivas nunca podem ser modificadas.
 if(!['venenosa','flamejante'].includes(modification))return {ok:false,reason:'Apenas flechas comuns podem receber preparação Venenosa ou Flamejante.'};
 const raw=gearList.find(g=>g.ammo?.type==='Flechas'&&g.ammo.modification==='comum'&&g.ammo.remaining>0);
 const potName=modification==='venenosa'?'Pote de Veneno':'Pote de Óleo';
 const pot=gearList.find(g=>g.name===potName&&g.consumable?.remaining>0);
 if(!raw)return {ok:false,reason:'Não há flechas comuns disponíveis.'};
 if(!pot)return {ok:false,reason:`Não há aplicações de ${potName} disponíveis.`};
 raw.ammo.remaining-=1;pot.consumable.remaining-=1;
 const suffix=modification==='venenosa'?'Venenosas':'Flamejantes';
 const name=`Flechas ${suffix}`;
 let target=gearList.find(g=>g.ammo?.type==='Flechas'&&g.ammo.modification===modification);
 if(!target){const effect=AMMO_MODS.find(m=>m.id===modification).effect;target={id,name,quantity:0,notes:effect,category:'Munições',sourceId:'',cost:0,load:0,ammo:{type:'Flechas',calibre:'Único',modification,remaining:0,total:0,perPack:1}};gearList.push(target);}
 target.quantity++;target.ammo.remaining++;target.ammo.total++;
 return {ok:true,name};
}

/** Adição ao catálogo v0.1.15: preserva unidades individuais de itens multiuso. */
export function addCatalogEquipment(gearList,item,newId,options={}){
 if(item?.name==='Mochila'){
  const upgraded=options.backpackUpgraded===true;
  const gear={id:newId,name:'Mochila',quantity:1,notes:'',sourceId:item.id,
   category:item.category,cost:(Number(item.cost)||0)+(upgraded?1:0),load:0,equipped:false,
   modifications:upgraded?{mochila_ampliada:true}:{}};
  gearList.push(gear);return gear;
 }
 const usage=getEquipmentUseRule(item);
 // Elementos diferentes nunca se agrupam no mesmo registro.
 const element=item.elemental?esotericElement(options.element):'';
 const existing=gearList.find(g=>g.sourceId===item.id&&(!element||g.modifications?.elemento===element)&&!g.protectionSlot&&(!usage||usage.uses===1));
 if(existing&&usage?.uses===1){
   existing.quantity+=1;
   existing.consumable=existing.consumable||{remaining:0,total:0};
   existing.consumable.remaining+=1;existing.consumable.total+=1;
   return existing;
 }
 if(existing){existing.quantity+=1;return existing;}
 const gear={id:newId,name:element?`${item.name} (${element})`:item.name,quantity:1,
   notes:item.origin==='mesa'?`${item.description} Regra: ${item.effect}`:'',
   sourceId:item.id,category:item.category,cost:item.cost,load:item.load,
   protectionSlot:item.slot||'',equipped:false,modifications:element?{elemento:element}:{},consumable:usage?{remaining:usage.uses,total:usage.uses}:null};
 gear.armorPoints=ensureArmorPoints(gear);
 gearList.push(gear);
 return gear;
}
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
