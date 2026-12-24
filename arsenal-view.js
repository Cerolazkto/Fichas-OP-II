/** Catálogo e cartões dos itens oficiais, iguais na ficha do jogador e no inventário de NPC. */
import {ARSENAL_ITEMS,ARSENAL_CATEGORIES,DAMAGE_REDUCTION_PER_POINT,getArsenalItem,weaponDamage,weaponAbilities,ammoAvailable} from './arsenal.js';
import {PRICE_NAMES} from './oficial.js';
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const formatSpaces=n=>n===0?'não ocupa espaço':n===.5?'½ espaço':`${String(n??0).replace('.',',')} espaço${n>1?'s':''}`;
export const priceName=ref=>`preço ${PRICE_NAMES[ref.price-1]}`;
const hands=ref=>ref.weapon.hands===2?'duas mãos':'uma mão';

/** Itens da categoria e o item em destaque: o escolhido, ou o primeiro da lista. */
export function arsenalSelection(category,selected){
 const list=ARSENAL_ITEMS.filter(i=>category==='Todos'||i.category===category);
 return {list,chosen:list.find(i=>i.id===selected)||list[0]};
}
/** `attrs` são os atributos que ligam cada seletor à tela que o usa. */
export function renderArsenalPicker(category,selected,attrs){
 const {list,chosen}=arsenalSelection(category,selected);
 const option=i=>`<option value="${e(i.id)}" ${i.id===chosen?.id?'selected':''}>${e(i.name)} · ${priceName(i)}</option>`;
 const items=category==='Todos'?ARSENAL_CATEGORIES.map(c=>`<optgroup label="${e(c)}">${list.filter(i=>i.category===c).map(option).join('')}</optgroup>`).join(''):list.map(option).join('');
 return `<div class="vulcan-catalog-controls"><label class="input-group"><span>Categoria</span><select ${attrs.category}><option value="Todos">Todas</option>${ARSENAL_CATEGORIES.map(c=>`<option ${c===category?'selected':''}>${e(c)}</option>`).join('')}</select></label>
 <label class="input-group"><span>Item</span><select ${attrs.item}>${items}</select></label></div>${chosen?`<div class="vulcan-catalog-detail arsenal-detail"><strong>${e(chosen.name)}</strong>${renderFacts(chosen)}${renderRules(chosen)}</div>`:''}`;
}
function renderFacts(ref){
 const facts=[ref.category,priceName(ref),formatSpaces(ref.load)];
 if(ref.weapon)facts.push(ref.weapon.ranged?'à distância (Pontaria)':'corpo a corpo (Luta)',hands(ref));
 if(ref.wear)facts.push('vestido');
 if(ref.unique)facts.push('só 1 na van');
 return `<div class="arsenal-facts">${facts.map(f=>`<span>${e(f)}</span>`).join('')}</div>`;
}
function renderRules(ref){
 const abilities=weaponAbilities(ref);
 return `${ref.weapon?`<p class="arsenal-damage">Dano <b>${e(weaponDamage(ref))}</b>${ref.weapon.ammo?` · usa ${e(ref.weapon.ammo.toLowerCase())}`:''}</p>`:''}<p>${e(ref.effect)}</p>
 ${ref.armor?`<p>Ao sofrer esse dano, você pode gastar 1 ponto (apenas 1) como ação livre para reduzi-lo em ${DAMAGE_REDUCTION_PER_POINT}. Pontos gastos não voltam neste playtest.</p>`:''}
 ${abilities.length?`<dl class="arsenal-abilities">${abilities.map(a=>`<div><dt>${e(a.name)}</dt><dd>${e(a.effect)}</dd></div>`).join('')}</dl>`:''}
 ${ref.unavailable?'<p class="warning">O Arsenal da Van avisa que este item não está disponível para este playtest. Combine com o mestre.</p>':''}`;
}
/** Cartão de um item oficial no inventário.
 * `prefix` separa as ações do jogador das do mestre; `noteAttrs` liga o campo de observações.
 */
export function renderArsenalCard(item,gear,{expanded=false,prefix='arsenal',noteAttrs='',removeAction='remove-gear'}={}){
 const ref=getArsenalItem(item),w=ref.weapon,id=e(item.id);
 const act=(verb,label,{disabled=false,quiet=false}={})=>`<button type="button" class="btn tiny ${quiet?'quiet':''}" data-action="${prefix}-do" data-verb="${verb}" data-id="${id}" ${disabled?'disabled':''}>${label}</button>`;
 const counter=(label,left,total,controls,note='')=>`<div class="arsenal-counter"><span>${label}</span><strong>${left} / ${total}</strong><div class="arsenal-buttons">${controls}</div>${note?`<small>${note}</small>`:''}</div>`;
 const parts=[];
 if(w?.capacity){
  const stock=ammoAvailable(gear,item),free=w.abilities.includes('recarga_livre');
  parts.push(counter('Munição na arma',item.loaded,w.capacity,
   act('fire','− Disparar',{disabled:item.loaded<1})+(w.abilities.includes('rajada')?act('burst','Rajada (−10)',{disabled:item.loaded<10}):'')+act('reload','Recarregar',{disabled:!stock||item.loaded>=w.capacity})+act('fire_undo','+ Corrigir',{disabled:item.loaded>=w.capacity,quiet:true}),
   `${stock} ${e(w.ammo.toLowerCase())} no inventário. Recarregar ${free?'é uma ação livre':'gasta uma ação'}.`));
 }
 if(item.ammo)parts.push(counter('Munições',item.ammo.remaining,item.ammo.total,
  act('ammo','− 1',{disabled:!item.ammo.remaining})+act('ammo_undo','+ Corrigir',{disabled:item.ammo.remaining>=item.ammo.total,quiet:true})+(ref.ammo.type==='Flechas'?act('recover','Fim da cena: recuperar metade',{quiet:true}):'')));
 if(item.armorPoints)parts.push(counter('Pontos de armadura',item.armorPoints.current,item.armorPoints.max,
  act('armor','− Gastar 1',{disabled:!item.equipped||!item.armorPoints.current})+act('armor_undo','+ Corrigir',{disabled:item.armorPoints.current>=item.armorPoints.max,quiet:true}),item.equipped?'':'Vista a proteção para usar os pontos.'));
 if(item.consumable){
  const single=ref.uses===1;
  parts.push(counter(single?'Unidades':'Usos',item.consumable.remaining,item.consumable.total,
   act('use','− Usar',{disabled:!item.consumable.remaining})+act('use_undo','+ Corrigir',{disabled:item.consumable.remaining>=item.consumable.total,quiet:true})));
 }
 const state=ref.wear?(item.equipped?'Vestido':'Guardado, sem efeito'):`×${item.quantity}`;
 return `<article class="op-general-card arsenal-card ${expanded?'expanded':''} ${item.equipped?'is-worn':''}">
  <button type="button" class="op-general-toggle" data-action="${prefix}-toggle" data-id="${id}" aria-expanded="${expanded}" aria-label="${expanded?'Recolher':'Expandir'} ${e(item.name)}">
   <span class="op-general-heading"><strong>${e(item.name)}</strong><span class="op-weapon-chevron" aria-hidden="true">${expanded?'⌃':'⌄'}</span></span>
   <span class="op-general-subtitle">${w?`<b>${e(weaponDamage(ref))}</b> · ${hands(ref)}`:e(ref.category)} · ${state} · ${formatSpaces(ref.load)}</span>
  </button>
  ${ref.wear?`<div class="arsenal-buttons">${act('wear',item.equipped?'Guardar':'Vestir',{disabled:!item.equipped&&!item.quantity})}</div>`:''}
  ${parts.join('')}
  ${expanded?`<div class="op-general-detail arsenal-detail">${renderFacts(ref)}${renderRules(ref)}
   <label class="input-group"><span>Observações</span><textarea rows="3" ${noteAttrs}>${e(item.notes)}</textarea></label>
   <div class="arsenal-buttons">${item.quantity>1&&!item.ammo&&!item.consumable||ref.id==='gamma_kit_de_primeiros_socorros'?act('discard','Descartar 1',{disabled:!item.quantity,quiet:true}):''}<button type="button" class="btn tiny quiet danger-text" data-action="${removeAction}" data-id="${id}">Devolver à van ou remover</button></div></div>`:''}
 </article>`;
}
