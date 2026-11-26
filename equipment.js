/** Regras da mesa: extensões de inventário da v0.1.14. */
import {weaponStats,canAddWeaponMod,WEAPON_MODS,ammoPack,AMMO_MODS} from './weapons.js';
export const PROTECTION_MODS=Object.freeze([
 {id:'reforcada',name:'Reforçada',cost:2,loadDelta:.5,effect:'+1 Armadura; +0,5 carga.'},
 {id:'leve',name:'Leve',cost:1,loadDelta:-.5,effect:'−0,5 carga, mínimo de 0,5; incompatível com Reforçada.'},
 {id:'isolante',name:'Isolante',cost:2,loadDelta:.5,effect:'RD 3 contra Fogo, Frio ou Elétrico (escolhido na compra); +0,5 carga.'},
 {id:'empunhadura_estabilizada',name:'Empunhadura Estabilizada',cost:2,loadDelta:0,effect:'Escudo ativa ao perder teste oposto com resultado >6 em vez de >7.'},
 {id:'amortecedora',name:'Amortecedora',cost:2,loadDelta:.5,effect:'RD 2 contra Impacto; +0,5 carga.'}
]);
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
 gear.modifications={...(gear.modifications||{}),[id]:id==='isolante'?type||'Fogo':true};
 gear.load=Math.max(.5,Math.round((Number(gear.load)+mod.loadDelta)*100)/100);
 return true;
}
export function weaponModDescription(weapon){
 if(!weapon)return '';
 const stat=weaponStats({...weapon,mods:weapon.mods});if(!stat)return '';
 const active=WEAPON_MODS.filter(m=>Number(weapon.mods?.[m.id])>0).map(m=>`${m.name}${Number(weapon.mods[m.id])>1?' II':''}: ${m.effect}`);
 return `Arma ${weapon.family==='branca'?'Branca':weapon.family==='fogo'?'de Fogo':'de Disparo'}${weapon.damageType?' · '+({corte:'Corte',impacto:'Impacto',perfuracao:'Perfuração'}[weapon.damageType]||weapon.damageType):''} · ${stat.proficiency} · ${stat.hands} mão(s) · Dano ${stat.normalDamage} · Crítico ${stat.criticalDamage} · Bônus no ataque ${stat.attackBonus>=0?'+':''}${stat.attackBonus} · ${stat.skill} · Alcance ${stat.range}${active.length?' · '+active.join(' · '):''}`;
}
export function addWeaponMod(gear,id){
 if(!gear?.weapon||!canAddWeaponMod(gear.weapon,id))return false;
 const mod=WEAPON_MODS.find(m=>m.id===id);gear.weapon.mods={...(gear.weapon.mods||{}),[id]:(Number(gear.weapon.mods?.[id])||0)+1};
 gear.notes=weaponModDescription(gear.weapon);gear.cost=(Number(gear.cost)||0)+mod.cost;return true;
}
export function createAmmoEntry(pack,id){return {id,name:pack.name,quantity:1,notes:pack.effect||'Pacote de munição.',sourceId:'',category:'Munições',cost:pack.cost,load:pack.load,ammo:{type:pack.type,calibre:pack.calibre,modification:pack.modification,remaining:pack.uses,total:pack.uses,perPack:pack.uses}};}
export function changeAmmo(gear,delta){if(!gear?.ammo)return false;const a=gear.ammo;const n=Math.max(0,Math.min(a.total,a.remaining+delta));if(n===a.remaining)return false;a.remaining=n;return true;}
export function changeCharges(gear,delta){if(!gear?.consumable)return false;const c=gear.consumable;const n=Math.max(0,Math.min(c.total,c.remaining+delta));if(n===c.remaining)return false;c.remaining=n;return true;}
export function addAmmoPack(gear){if(!gear?.ammo)return false;gear.quantity+=1;gear.ammo.total+=gear.ammo.perPack;gear.ammo.remaining+=gear.ammo.perPack;return true;}
export function addConsumablePot(gear){if(!gear?.consumable)return false;gear.quantity+=1;gear.consumable.total+=4;gear.consumable.remaining+=4;return true;}
export function prepareArrow(gearList,calibre,modification,id){
 if(!['venenosa','flamejante'].includes(modification))return {ok:false,reason:'Modificação inválida.'};
 const raw=gearList.find(g=>g.ammo?.type==='Flechas'&&g.ammo.calibre===calibre&&g.ammo.modification==='comum'&&g.ammo.remaining>0);
 const potName=modification==='venenosa'?'Pote de Veneno':'Pote de Óleo';
 const pot=gearList.find(g=>g.name===potName&&g.consumable?.remaining>0);
 if(!raw)return {ok:false,reason:'Não há flechas comuns disponíveis deste calibre.'};
 if(!pot)return {ok:false,reason:`Não há aplicações de ${potName} disponíveis.`};
 raw.ammo.remaining-=1;pot.consumable.remaining-=1;
 const label=calibre==='Curto'?'Curtas':'Grossas';const suffix=modification==='venenosa'?'Venenosas':'Flamejantes';
 const name=`Flechas ${label} ${suffix}`;
 let target=gearList.find(g=>g.ammo?.type==='Flechas'&&g.ammo.calibre===calibre&&g.ammo.modification===modification);
 if(!target){const effect=AMMO_MODS.find(m=>m.id===modification).effect;target={id,name,quantity:0,notes:effect,category:'Munições',sourceId:'',cost:0,load:0,ammo:{type:'Flechas',calibre,modification,remaining:0,total:0,perPack:1}};gearList.push(target);}
 target.quantity++;target.ammo.remaining++;target.ammo.total++;
 return {ok:true,name};
}
