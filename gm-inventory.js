/** Inventário de NPC: o mesmo arsenal e as mesmas regras de uso dos agentes, sem espaços de compra. */
import {getVulcanItem,VULCAN_ITEM_EFFECTS,getEquipmentUseRule} from './vulcan.js';
import {protectionCardDetails,isProtectionEquipped,changeAmmo,isBackpack,backpackSpace,backpackCapacityBonus,inventoryUsedSlots,isLegacyItem} from './equipment.js';
import {weaponStats} from './weapons.js';
import {getArsenalItem,addArsenalItem} from './arsenal.js';
import {renderArsenalPicker,renderArsenalCard} from './arsenal-view.js';
import {makeId} from './core.js';
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load=x=>x==null?'—':String(x).replace('.',',');
const f=(name,id,prop,value,type='text',attrs='')=>`<label class="gm-field"><span>${e(name)}</span><input data-gm-item-id="${e(id)}" data-gm-item-prop="${e(prop)}" type="${type}" value="${e(value)}" ${attrs}/></label>`;

export function createNpcInventoryUI(){return {category:'Todos',selected:''};}
export function addNpcCatalogItem(items,itemId){
 if(!Array.isArray(items)||items.length>=150)return {ok:false,reason:'O inventário atingiu o limite de 150 registros.'};
 const ref=getArsenalItem(itemId);if(!ref)return {ok:false,reason:'Item não encontrado no arsenal.'};
 return {ok:true,item:addArsenalItem(items,ref,makeId())};
}
export function addNpcCustomItem(items){
 if(items.length>=150)return null;
 const item={id:makeId(),name:'Item personalizado',quantity:1,notes:'',category:'Livre',sourceId:'',cost:0,load:0};
 items.push(item);return item;
}
/** A recarga não cria munição: retira 1 foguete da reserva do NPC. */
export function npcRocketAction(items,id,action){
 const weapon=items.find(x=>x.id===id);
 if(!weapon?.weapon||!weaponStats(weapon.weapon)?.rocket)return {ok:false,reason:'Esta arma não usa foguetes.'};
 if(action==='fire'){
  if(weapon.weapon.rocketLoaded!==true)return {ok:false,reason:'O lançador precisa estar carregado.'};
  weapon.weapon.rocketLoaded=false;return {ok:true};
 }
 if(action!=='reload'||weapon.weapon.rocketLoaded===true)return {ok:false,reason:'O lançador já está carregado.'};
 const reserve=items.find(x=>x.ammo?.type==='Foguetes'&&x.ammo.remaining>0);
 if(!reserve)return {ok:false,reason:'Nenhum foguete disponível na reserva do NPC.'};
 changeAmmo(reserve,-1);weapon.weapon.rocketLoaded=true;
 return {ok:true};
}
function catalogCreator(ui){
 return `<section class="gm-inventory-subsection"><h4>Arsenal da Van</h4><p class="hint">O mesmo arsenal dos personagens. NPCs não gastam espaços de compra.</p>${renderArsenalPicker(ui.category,ui.selected,{category:'data-gm-inventory-control="category"',item:'data-gm-inventory-control="selected"'})}<div class="gm-inventory-buttons"><button class="btn primary" data-action="gm-inv-add-catalog">+ Adicionar ao NPC</button><button class="btn quiet" data-action="gm-inv-add-custom">+ Item próprio</button></div></section>`;
}
function itemCard(it,expanded,allItems){
 if(getArsenalItem(it))return renderArsenalCard(it,allItems,{expanded,prefix:'gm-inv',removeAction:'gm-inv-remove',noteAttrs:`data-gm-item-id="${e(it.id)}" data-gm-item-prop="notes"`});
 const ref=getVulcanItem(it.sourceId);const detail=it.protectionSlot?protectionCardDetails(it):null;
 const amount=it.ammo||it.consumable;
 const step=it.ammo?1:getEquipmentUseRule(it)?.perUse||1;
 const shown=it.ammo?'Disparos':it.consumable?'Usos':null;
 const sourceText=ref?.origin==='mesa'?`${ref.description||''} ${ref.effect||''}`:(VULCAN_ITEM_EFFECTS[ref?.name]||ref?.description||'');
 const wstats=it.weapon?weaponStats(it.weapon):null;
 const equip=detail&&isProtectionEquipped(it);
 const backpack=isBackpack(it),backpackWorn=backpack&&it.equipped===true;
 const extra=detail?`<div class="gm-inventory-important"><strong>${e(detail.primaryLabel)}: ${e(detail.primaryValue)}</strong><small>${e(detail.subtitle)}</small></div>`:wstats?`<div class="gm-inventory-important"><strong>Dano ${e(wstats.damage)}</strong> · Ataque ${e(wstats.attackBonus)} · ${e(wstats.skill)}</div>`:'';
 return `<article class="gm-inventory-card ${expanded?'expanded':''}" data-npc-item="${e(it.id)}"><button type="button" class="gm-inventory-item-toggle" data-action="gm-inv-toggle" data-id="${e(it.id)}" aria-expanded="${expanded}"><span><strong>${e(it.name||'Item sem nome')}</strong><small>${isLegacyItem(it)?'Regras antigas · ':''}${e(it.category||'Item comum')} · ×${e(it.quantity)}${detail?` · ${equip?'Vestida / empunhado':'Guardada'}`:''}</small></span><span>${expanded?'⌃':'⌄'}</span></button>${amount?`<div class="gm-inventory-count"><span>${shown} restantes</span><strong>${e(amount.remaining)} / ${e(amount.total)}</strong></div><div class="op-consumable-track"><span style="width:${amount.total?Math.round(100*amount.remaining/amount.total):0}%"></span></div>`:''}${extra}${expanded?`<div class="gm-inventory-detail"><div class="op-weapon-tags"><span>${e(it.category||'Livre')}</span><span>${load(it.load)} carga</span></div>${sourceText?`<p>${e(sourceText)}</p>`:''}${detail?.mechanics?`<p>${e(detail.mechanics)}</p>`:''}${backpack?`<div class="gm-inventory-mod-purchase"><strong>Mochila ${backpackWorn?'vestida':'guardada'} · +${backpackSpace(it)} espaços ativos</strong><p>${it.modifications?.mochila_ampliada?'Capacidade 8 espaços.':'Regra antiga: 4 espaços.'} Apenas uma mochila em uso contribui para a capacidade.</p><div class="gm-inventory-buttons"><button class="btn tiny ${backpackWorn?'quiet':'primary'}" data-action="gm-inv-backpack-toggle" data-id="${e(it.id)}">${backpackWorn?'Guardar':'Vestir'}</button></div></div>`:''}${it.weapon?`<p>Tipo ${e(it.weapon.proficiency)} · ${e(it.weapon.family)} · ${e(it.weapon.hands)} mão(s)${it.weapon.ammoType?' · '+e(it.weapon.ammoType):''}</p>`:''}${wstats?.rocket?`<div class="gm-inventory-mod-purchase"><strong>Lança-foguetes · ${it.weapon.rocketLoaded?'CARREGADO':'PRECISA RECARREGAR'}</strong><p>Recarregar exige uma ação e consome um foguete da reserva.</p><div class="gm-inventory-buttons">${it.weapon.rocketLoaded?`<button class="btn tiny" data-action="gm-inv-rocket-fire" data-id="${e(it.id)}">Marcar disparo</button>`:`<button class="btn tiny" data-action="gm-inv-rocket-reload" data-id="${e(it.id)}" ${allItems.some(g=>g.ammo?.type==='Foguetes'&&g.ammo.remaining>0)?'':'disabled'}>Recarregar (−1 foguete)</button>`}</div></div>`:''}${detail?`<div class="gm-inventory-buttons"><button class="btn tiny ${equip?'quiet':'primary'}" data-action="gm-inv-equip" data-id="${e(it.id)}">${equip?'Guardar':detail.slot==='escudo'?'Empunhar':'Vestir'}</button>${detail.armorPoints?`<button class="btn tiny" data-action="gm-inv-armor-spend" data-id="${e(it.id)}" ${!detail.armorPoints.current?'disabled':''}>− Armadura</button><button class="btn tiny quiet" data-action="gm-inv-armor-correct" data-id="${e(it.id)}" ${detail.armorPoints.current>=detail.armorPoints.max?'disabled':''}>+ Corrigir</button>`:''}</div>`:''}${amount?`<div class="gm-inventory-buttons"><button class="btn tiny" data-action="gm-inv-stock" data-id="${e(it.id)}" data-delta="-${step}" ${amount.remaining<step?'disabled':''}>− ${it.ammo?'Disparar':'Usar'}${step>1?` ${step}`:''}</button><button class="btn tiny quiet" data-action="gm-inv-stock" data-id="${e(it.id)}" data-delta="${step}" ${amount.remaining>=amount.total?'disabled':''}>+ Corrigir</button></div>`:''}<div class="gm-inventory-fields">${f('Nome',it.id,'name',it.name)}${f('Quantidade',it.id,'quantity',it.quantity,'number','min="0" max="999"')}${f('Carga por unidade',it.id,'load',it.load??'','number','min="0" step="0.5"')}<label class="gm-field gm-inventory-wide"><span>Observações</span><textarea rows="3" data-gm-item-id="${e(it.id)}" data-gm-item-prop="notes">${e(it.notes)}</textarea></label></div><button class="btn tiny quiet danger-text" data-action="gm-inv-remove" data-id="${e(it.id)}">Remover item</button></div>`:''}</article>`;
}
export function renderNpcInventory(items,ui=createNpcInventoryUI(),expandedIds=new Set(),fisico=6){
 const list=Array.isArray(items)?items:[];
 const bonus=backpackCapacityBonus(list),used=inventoryUsedSlots(list),capacity=(Number(fisico)||6)+bonus;
 return `<section class="gm-panel gm-inventory-panel"><div class="gm-panel-title"><h3>Inventário do NPC</h3><span class="gm-label">${list.length} registro(s)</span></div><div class="gm-inventory-capacity ${used>capacity?'overloaded':''}">Espaços usados <strong>${String(used).replace('.',',')} / ${capacity}</strong>${bonus?`<small>+${bonus} da mochila vestida</small>`:''}${used>capacity?'<small>Acima da capacidade: lento.</small>':''}</div>${catalogCreator(ui)}<div class="gm-inventory-list-heading"><strong>Equipamentos de ${list.length?'personagem':'NPC'}</strong><small>Os itens são recolhidos por padrão, como na ficha dos personagens.</small></div>${list.length?`<div class="gm-inventory-list">${list.map(it=>itemCard(it,expandedIds.has(it.id),list)).join('')}</div>`:'<p class="hint">Nenhum equipamento. Adicione pelo catálogo acima.</p>'}</section>`;
}
