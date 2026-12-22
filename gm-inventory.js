/** v0.1.16: inventário de NPC usa o mesmo catálogo e motor de regras dos agentes.
 * Não há criação de atributo, perfil ou saldo de PC fictício para NPCs.
 */
import {EQUIPMENT_CATALOG,EQUIPMENT_CATEGORIES,getVulcanItem,VULCAN_ITEM_EFFECTS,getEquipmentUseRule,ESOTERIC_ELEMENTS} from './vulcan.js';
import {PROTECTION_MODS,canAddProtectionMod,planProtectionPurchase,protectionCardDetails,addCatalogEquipment,
  isProtectionEquipped,changeEquipmentUses,changeAmmo,addAmmoPack,createAmmoEntry,applyProtectionMod,setProtectionEquipped,
  spendArmorPoint,correctArmorPoint,prepareArrow,addWeaponMod} from './equipment.js';
import {WEAPON_PROFICIENCIES,WEAPON_FAMILIES,WEAPON_DAMAGE_TYPES,WEAPON_MODS,
  weaponAmmoChoices,configureWeapon,weaponStats,ammoPack,WEAPON_AMMO_TYPES} from './weapons.js';
import {makeId} from './core.js';
import {isBackpack,backpackSpace,backpackCapacityBonus,setBackpackEquipped,upgradeBackpack,inventoryUsedSlots} from './equipment.js';
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cost=x=>x==null?'—':String(x).replace('.',',');
const load=x=>x==null?'—':String(x).replace('.',',');
const options=(data,selected)=>data.map(x=>{const v=typeof x==='string'?x:x.id,label=typeof x==='string'?x:(x.label||x.name);return `<option value="${e(v)}" ${String(v)===String(selected)?'selected':''}>${e(label)}</option>`;}).join('');
const sel=(label,name,arr,value)=>`<label class="gm-field"><span>${e(label)}</span><select data-gm-inventory-control="${e(name)}">${options(arr,value)}</select></label>`;
const f=(name,id,prop,value,type='text',attrs='')=>`<label class="gm-field"><span>${e(name)}</span><input data-gm-item-id="${e(id)}" data-gm-item-prop="${e(prop)}" type="${type}" value="${e(value)}" ${attrs}/></label>`;

export function createNpcInventoryUI(){return {
 category:'Todos',selected:'',protectionMods:[],isolation:'Fogo',backpackUpgrade:false,element:ESOTERIC_ELEMENTS[0],
 weaponOpen:false,weaponName:'',weaponFamily:'branca',weaponProficiency:'Simples',weaponHands:'1',weaponDamageType:'corte',weaponAmmoType:'',weaponMods:{},
 ammoOpen:false,ammoType:'Flechas',ammoCalibre:'Curto',ammoModification:'comum',arrowPrep:'venenosa'
};}
export function npcCatalogChoices(category='Todos'){
 return EQUIPMENT_CATALOG.filter(x=>category==='Todos'||x.category===category);
}
export function addNpcCatalogItem(items,sourceId,selectedMods=[],isolation='Fogo',backpackUpgraded=false,element=''){
 if(!Array.isArray(items)||items.length>=150)return {ok:false,reason:'O inventário atingiu o limite de 150 registros.'};
 const ref=getVulcanItem(sourceId);if(!ref)return {ok:false,reason:'Item não encontrado no catálogo.'};
 if(ref.category==='Proteções'){
  const gear=planProtectionPurchase(ref,selectedMods,isolation,makeId());
  if(!gear)return {ok:false,reason:'Modificações incompatíveis.'};
  items.push(gear);return {ok:true,item:gear};
 }
 const added=addCatalogEquipment(items,ref,makeId(),{backpackUpgraded,element});return {ok:true,item:added};
}
export function addNpcCustomItem(items){
 if(items.length>=150)return null;
 const item={id:makeId(),name:'Item personalizado',quantity:1,notes:'',category:'Livre',sourceId:'',cost:0,load:0};
 items.push(item);return item;
}
export function addNpcWeapon(items,configuration){
 if(items.length>=150)return {ok:false,reason:'O inventário está cheio.'};
 const resolved=configureWeapon(configuration),name=String(configuration.name||'').trim();
 if(!resolved||!name)return {ok:false,reason:'Preencha o nome e configure uma arma válida.'};
 const {weapon,stats,totalCost}=resolved;
 const item={id:makeId(),name:name.slice(0,120),quantity:1,notes:'',sourceId:'',category:'Armas',cost:totalCost,load:stats.load,weapon};
 items.push(item);return {ok:true,item};
}
export function addNpcAmmo(items,configuration){
 const pack=ammoPack(configuration);if(!pack)return {ok:false,reason:'Munição incompatível.'};
 const old=items.find(x=>x.ammo?.type===pack.type&&x.ammo.calibre===pack.calibre&&x.ammo.modification===pack.modification);
 if(old){addAmmoPack(old,pack);return {ok:true,item:old};}
 if(items.length>=150)return {ok:false,reason:'O inventário está cheio.'};
 const item=createAmmoEntry(pack,makeId());items.push(item);return {ok:true,item};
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
function weaponCreator(ui){
 const validAmmo=weaponAmmoChoices(ui.weaponFamily,ui.weaponProficiency,ui.weaponHands);
 const ammo=validAmmo.includes(ui.weaponAmmoType)?ui.weaponAmmoType:(validAmmo[0]||'');
 const config=configureWeapon({proficiency:ui.weaponProficiency,hands:ui.weaponHands,family:ui.weaponFamily,damageType:ui.weaponDamageType,ammoType:ammo,mods:ui.weaponMods});
 return `<section class="gm-inventory-subsection"><button type="button" class="gm-inventory-subheading" data-action="gm-inv-toggle-weapons"><strong>Criador de armas</strong><span>${ui.weaponOpen?'⌃':'⌄'}</span></button>${ui.weaponOpen?`<div class="gm-inventory-controls">${sel('Categoria','weaponFamily',WEAPON_FAMILIES,ui.weaponFamily)}${sel('Proficiência','weaponProficiency',WEAPON_PROFICIENCIES,ui.weaponProficiency)}${ui.weaponFamily==='disparo'?'':sel('Empunhadura','weaponHands',[{id:'1',name:'Uma mão'},{id:'2',name:'Duas mãos'}],ui.weaponHands)}${ui.weaponFamily==='branca'?sel('Dano','weaponDamageType',WEAPON_DAMAGE_TYPES,ui.weaponDamageType):''}${validAmmo.length?sel('Munição compatível','weaponAmmoType',validAmmo,ammo):''}<label class="gm-field gm-inventory-wide"><span>Nome da arma</span><input data-gm-inventory-control="weaponName" maxlength="120" value="${e(ui.weaponName)}" placeholder="Ex.: Revólver do delegado"></label></div><fieldset class="gm-inventory-mods"><legend>Modificações opcionais</legend>${ui.weaponProficiency==='Improvisada'?'<p class="hint">Armas improvisadas não recebem modificações.</p>':WEAPON_MODS.map(m=>{const allowed=config?config.weapon.mods[m.id]!=null:[];const test=configureWeapon({proficiency:ui.weaponProficiency,hands:ui.weaponHands,family:ui.weaponFamily,damageType:ui.weaponDamageType,ammoType:ammo,mods:{[m.id]:1}});if(!test?.weapon.mods[m.id])return '';return `<label>${e(m.name)} <select data-gm-weapon-mod="${e(m.id)}">${[0,1,...(m.max>1?[2]:[])].map(n=>`<option value="${n}" ${(ui.weaponMods[m.id]||0)===n?'selected':''}>${n?'Nível '+n:'Nenhuma'}</option>`).join('')}</select></label>`;}).join('')}</fieldset>${config?`<p class="gm-inventory-preview"><strong>${e(config.stats.damage)} dano</strong> · ${e(config.stats.attackBonus)} ataque · ${cost(config.totalCost)} PC · ${load(config.stats.load)} carga</p>`:'<p class="hint">Configuração inválida.</p>'}<button class="btn primary" data-action="gm-inv-add-weapon" ${!config?'disabled':''}>+ Adicionar arma ao NPC</button>`:''}</section>`;
}
function ammoCreator(ui){
 const pack=ammoPack({type:ui.ammoType,calibre:ui.ammoCalibre,modification:ui.ammoModification});
 return `<section class="gm-inventory-subsection"><button type="button" class="gm-inventory-subheading" data-action="gm-inv-toggle-ammo"><strong>Criador de munições e reservas</strong><span>${ui.ammoOpen?'⌃':'⌄'}</span></button>${ui.ammoOpen?`<div class="gm-inventory-controls">${sel('Tipo','ammoType',WEAPON_AMMO_TYPES,ui.ammoType)}${ui.ammoType==='Balas'?sel('Calibre','ammoCalibre',['Curto','Longo'],ui.ammoCalibre):''}${['Flechas','Balas'].includes(ui.ammoType)?sel('Variante','ammoModification',[{id:'comum',name:'Comum'},{id:'explosiva',name:'Explosiva'}],ui.ammoModification):''}</div>${pack?`<p class="gm-inventory-preview"><strong>${e(pack.name)}</strong> · ${pack.uses} ataque(s) · ${cost(pack.cost)} PC · ${load(pack.load)} carga</p><p class="hint">${e(pack.effect)}</p>`:''}<button class="btn primary" data-action="gm-inv-add-ammo" ${!pack?'disabled':''}>+ Adicionar pacote</button><div class="gm-inventory-arrow"><strong>Preparar flechas especiais</strong><p class="hint">Consome uma flecha comum e uma aplicação de Óleo/Veneno do inventário do NPC.</p>${sel('Preparação','arrowPrep',[{id:'venenosa',name:'Venenosa'},{id:'flamejante',name:'Flamejante'}],ui.arrowPrep)}<button class="btn quiet" data-action="gm-inv-prepare-arrow">Preparar 1 flecha</button></div>`:''}</section>`;
}
function catalogCreator(items,ui){
 const optionsList=npcCatalogChoices(ui.category);
 const chosen=optionsList.find(x=>x.id===ui.selected)||optionsList[0];
 const available=chosen?.category==='Proteções'?PROTECTION_MODS.filter(m=>canAddProtectionMod({category:'Proteções',protectionSlot:chosen?.slot,load:chosen?.load,modifications:{}},m.id)):[];
 const mods=ui.protectionMods.filter(x=>available.some(m=>m.id===x));
 const preview=chosen?.category==='Proteções'?planProtectionPurchase(chosen,mods,ui.isolation):chosen;
 const described=chosen?.origin==='mesa'?`${chosen.description||''} ${chosen.effect||''}`:(VULCAN_ITEM_EFFECTS[chosen?.name]||chosen?.description||'');
 return `<section class="gm-inventory-subsection"><h4>Catálogo de equipamentos</h4><p class="hint">O mesmo catálogo dos personagens. NPCs não possuem saldo de PC; os preços são referência para o mestre.</p><div class="gm-inventory-controls">${sel('Categoria','category',[{id:'Todos',name:'Todas'},...EQUIPMENT_CATEGORIES.map(c=>({id:c,name:c}))],ui.category)}${sel('Item','selected',optionsList.map(x=>({id:x.id,name:x.name})),chosen?.id)}${chosen?.elemental?sel('Elemento','element',ESOTERIC_ELEMENTS,ui.element):''}</div>${chosen?`<div class="gm-inventory-preview"><strong>${e(chosen.name)}</strong><span>PC ${cost(chosen?.name==='Mochila'?(Number(chosen.cost)||0)+Number(ui.backpackUpgrade):(preview?.cost??chosen.cost))} · ${load(chosen?.name==='Mochila'?0:(preview?.load??chosen.load))} carga</span><p>${e(described)}</p></div>`:''}${chosen?.name==='Mochila'?`<label class="gm-field gm-inventory-wide"><span><input type="checkbox" data-gm-backpack-upgrade ${ui.backpackUpgrade?'checked':''}/> Aprimorar mochila para 8 espaços (+1 PC no custo de referência)</span></label>`:''}${available.length?`<fieldset class="gm-inventory-mods"><legend>Modificações antes de adicionar</legend>${available.map(m=>`<label><input type="checkbox" data-gm-inventory-mod="${e(m.id)}" ${mods.includes(m.id)?'checked':''} ${!mods.includes(m.id)&&!planProtectionPurchase(chosen,[...mods,m.id],ui.isolation)?'disabled':''}>${e(m.name)} (+${m.cost} PC)</label>`).join('')}${mods.includes('isolante')?sel('Isolante','isolation',['Fogo','Frio','Elétrico'],ui.isolation):''}</fieldset>`:''}<div class="gm-inventory-buttons"><button class="btn primary" data-action="gm-inv-add-catalog" ${!chosen||!preview?'disabled':''}>+ Adicionar ao NPC</button><button class="btn quiet" data-action="gm-inv-add-custom">+ Item personalizado</button></div></section>`;
}
function itemCard(it,expanded,allItems){
 const ref=getVulcanItem(it.sourceId);const detail=it.protectionSlot?protectionCardDetails(it):null;
 const amount=it.ammo||it.consumable;
 const step=it.ammo?1:getEquipmentUseRule(it)?.perUse||1;
 const shown=it.ammo?'Disparos':it.consumable?'Usos':null;
 const sourceText=ref?.origin==='mesa'?`${ref.description||''} ${ref.effect||''}`:(VULCAN_ITEM_EFFECTS[ref?.name]||ref?.description||'');
 const compatible=detail?PROTECTION_MODS.filter(m=>canAddProtectionMod(it,m.id)):[];
 const weaponMods=it.weapon?WEAPON_MODS.filter(m=>m&&(!it.weapon.mods?.[m.id]||it.weapon.mods[m.id]<m.max)&&configureWeapon({...it.weapon,mods:{...it.weapon.mods,[m.id]:(it.weapon.mods?.[m.id]||0)+1}})?.weapon.mods[m.id]):[];
 const wstats=it.weapon?weaponStats(it.weapon):null;
 const equip=detail&&isProtectionEquipped(it);
 const backpack=isBackpack(it),backpackWorn=backpack&&it.equipped===true;
 const extra=detail?`<div class="gm-inventory-important"><strong>${e(detail.primaryLabel)}: ${e(detail.primaryValue)}</strong><small>${e(detail.subtitle)}</small></div>`:wstats?`<div class="gm-inventory-important"><strong>Dano ${e(wstats.damage)}</strong> · Ataque ${e(wstats.attackBonus)} · ${e(wstats.skill)}</div>`:'';
 return `<article class="gm-inventory-card ${expanded?'expanded':''}" data-npc-item="${e(it.id)}"><button type="button" class="gm-inventory-item-toggle" data-action="gm-inv-toggle" data-id="${e(it.id)}" aria-expanded="${expanded}"><span><strong>${e(it.name||'Item sem nome')}</strong><small>${e(it.category||'Item comum')} · ×${e(it.quantity)}${detail?` · ${equip?'Vestida / empunhado':'Guardada'}`:''}</small></span><span>${expanded?'⌃':'⌄'}</span></button>${amount?`<div class="gm-inventory-count"><span>${shown} restantes</span><strong>${e(amount.remaining)} / ${e(amount.total)}</strong></div><div class="op-consumable-track"><span style="width:${amount.total?Math.round(100*amount.remaining/amount.total):0}%"></span></div>`:''}${extra}${expanded?`<div class="gm-inventory-detail"><div class="op-weapon-tags"><span>${e(it.category||'Livre')}</span><span>${cost(it.cost)} PC</span><span>${load(it.load)} carga</span></div>${sourceText?`<p>${e(sourceText)}</p>`:''}${detail?.mechanics?`<p>${e(detail.mechanics)}</p>`:''}${backpack?`<div class="gm-inventory-mod-purchase"><strong>Mochila ${backpackWorn?'vestida':'guardada'} · +${backpackSpace(it)} espaços ativos</strong><p>${it.modifications?.mochila_ampliada?'Capacidade 8 espaços.':'Capacidade 4 espaços. Aprimoramento por +1 PC.'} Apenas uma mochila em uso contribui para a capacidade.</p><div class="gm-inventory-buttons"><button class="btn tiny ${backpackWorn?'quiet':'primary'}" data-action="gm-inv-backpack-toggle" data-id="${e(it.id)}">${backpackWorn?'Guardar':'Vestir'}</button>${!it.modifications?.mochila_ampliada?`<button class="btn tiny quiet" data-action="gm-inv-backpack-upgrade" data-id="${e(it.id)}">Aprimorar para 8 (+1 PC)</button>`:''}</div></div>`:''}${it.weapon?`<p>Tipo ${e(it.weapon.proficiency)} · ${e(it.weapon.family)} · ${e(it.weapon.hands)} mão(s)${it.weapon.ammoType?' · '+e(it.weapon.ammoType):''}</p>`:''}${wstats?.rocket?`<div class="gm-inventory-mod-purchase"><strong>Lança-foguetes · ${it.weapon.rocketLoaded?'CARREGADO':'PRECISA RECARREGAR'}</strong><p>Recarregar exige uma ação e consome um foguete da reserva.</p><div class="gm-inventory-buttons">${it.weapon.rocketLoaded?`<button class="btn tiny" data-action="gm-inv-rocket-fire" data-id="${e(it.id)}">Marcar disparo</button>`:`<button class="btn tiny" data-action="gm-inv-rocket-reload" data-id="${e(it.id)}" ${allItems.some(g=>g.ammo?.type==='Foguetes'&&g.ammo.remaining>0)?'':'disabled'}>Recarregar (−1 foguete)</button>`}</div></div>`:''}${detail?`<div class="gm-inventory-buttons"><button class="btn tiny ${equip?'quiet':'primary'}" data-action="gm-inv-equip" data-id="${e(it.id)}">${equip?'Guardar':detail.slot==='escudo'?'Empunhar':'Vestir'}</button>${detail.armorPoints?`<button class="btn tiny" data-action="gm-inv-armor-spend" data-id="${e(it.id)}" ${!detail.armorPoints.current?'disabled':''}>− Armadura</button><button class="btn tiny quiet" data-action="gm-inv-armor-correct" data-id="${e(it.id)}" ${detail.armorPoints.current>=detail.armorPoints.max?'disabled':''}>+ Corrigir</button>`:''}</div>`:''}${amount?`<div class="gm-inventory-buttons"><button class="btn tiny" data-action="gm-inv-stock" data-id="${e(it.id)}" data-delta="-${step}" ${amount.remaining<step?'disabled':''}>− ${it.ammo?'Disparar':'Usar'}${step>1?` ${step}`:''}</button><button class="btn tiny quiet" data-action="gm-inv-stock" data-id="${e(it.id)}" data-delta="${step}" ${amount.remaining>=amount.total?'disabled':''}>+ Corrigir</button></div>`:''}${compatible.length?`<div class="gm-inventory-mod-purchase"><strong>Adicionar modificação</strong><div class="gm-inventory-buttons"><select data-gm-item-mod="${e(it.id)}">${options(compatible.map(m=>({id:m.id,name:`${m.name} · ${m.cost} PC`})),compatible[0].id)}</select><select aria-label="Tipo de Isolante" data-gm-item-isolation="${e(it.id)}">${options(['Fogo','Frio','Elétrico'],'Fogo')}</select><button class="btn tiny" data-action="gm-inv-apply-protection" data-id="${e(it.id)}">Aplicar</button></div></div>`:''}${weaponMods.length?`<div class="gm-inventory-mod-purchase"><strong>Adicionar modificação de arma</strong><div class="gm-inventory-buttons"><select data-gm-item-weapon-mod="${e(it.id)}">${options(weaponMods.map(m=>({id:m.id,name:`${m.name} · ${m.cost} PC`})),weaponMods[0].id)}</select><button class="btn tiny" data-action="gm-inv-apply-weapon" data-id="${e(it.id)}">Aplicar</button></div></div>`:''}<div class="gm-inventory-fields">${f('Nome',it.id,'name',it.name)}${f('Quantidade',it.id,'quantity',it.quantity,'number','min="0" max="999"')}${f('PC por unidade',it.id,'cost',it.cost??'','number','min="0" step="1"')}${f('Carga por unidade',it.id,'load',it.load??'','number','min="0" step="0.5"')}<label class="gm-field gm-inventory-wide"><span>Observações</span><textarea rows="3" data-gm-item-id="${e(it.id)}" data-gm-item-prop="notes">${e(it.notes)}</textarea></label></div><button class="btn tiny quiet danger-text" data-action="gm-inv-remove" data-id="${e(it.id)}">Remover item</button></div>`:''}</article>`;
}
export function renderNpcInventory(items,ui=createNpcInventoryUI(),expandedIds=new Set(),fisico=6){
 const list=Array.isArray(items)?items:[];
 const bonus=backpackCapacityBonus(list),used=inventoryUsedSlots(list),capacity=(Number(fisico)||6)+bonus;
 return `<section class="gm-panel gm-inventory-panel"><div class="gm-panel-title"><h3>Inventário do NPC</h3><span class="gm-label">${list.length} registro(s)</span></div><div class="gm-inventory-capacity ${used>capacity?'overloaded':''}">Espaços usados <strong>${String(used).replace('.',',')} / ${capacity}</strong>${bonus?`<small>+${bonus} da mochila vestida</small>`:''}${used>capacity?'<small>Acima da capacidade: condição Fraco.</small>':''}</div>${catalogCreator(list,ui)}${weaponCreator(ui)}${ammoCreator(ui)}<div class="gm-inventory-list-heading"><strong>Equipamentos de ${list.length?'personagem':'NPC'}</strong><small>Os itens são recolhidos por padrão, como na ficha dos personagens.</small></div>${list.length?`<div class="gm-inventory-list">${list.map(it=>itemCard(it,expandedIds.has(it.id),list)).join('')}</div>`:'<p class="hint">Nenhum equipamento. Adicione pelo catálogo acima.</p>'}</section>`;
}
