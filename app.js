import {STORAGE_KEY,DICE,ATTR_DICE,OCCUPATIONS,PROFILES,LEVEL_ABILITIES,LEVEL_MILESTONES,
  makeCharacter,normalizeCharacter,derive,makeExport,parseCollection,makeId,starsText,clampInt,skillLabel,rollSkillTest} from './core.js';
import {WEAPON_PROFICIENCIES,WEAPON_AMMO_TYPES,WEAPON_AMMO_CALIBRES,weaponAmmoChoices,ROCKET_RULES,WEAPON_FAMILIES,WEAPON_DAMAGE_TYPES,WEAPON_MODS,canAddWeaponMod,configureWeapon,weaponStats,ammoPack} from './weapons.js';
import {VULCAN_VOCATIONS,VULCAN_ITEMS,VULCAN_ITEM_CATEGORIES,EQUIPMENT_CATALOG,EQUIPMENT_CATEGORIES,VULCAN_PROFILE_ABILITIES,VULCAN_TALENTS,VULCAN_LEVEL_MILESTONES,getVulcanItem,getEquipmentUseRule,getVulcanVocation,vocationPrerequisite,VULCAN_ITEM_EFFECTS,impetoCapacity} from './vulcan.js';
import {PROTECTION_MODS,protectionCardDetails,canAddProtectionMod,applyProtectionMod,planProtectionPurchase,spendArmorPoint,correctArmorPoint,setProtectionEquipped,isProtectionEquipped,activeProtectionSummary,addWeaponMod,weaponModDescription,createAmmoEntry,changeAmmo,changeCharges,addAmmoPack,addConsumablePot,prepareArrow,addCatalogEquipment,changeEquipmentUses} from './equipment.js';
import {FOLDER_LIMIT,FOLDER_COLORS,normalizeFolderCollection,createFolder,canUseFolderName,moveFolder,canMoveFolder,deleteFolderKeepingContents,folderPath,folderChoices,importFolderCollection} from './folders.js';

const root=document.getElementById('app');
const importFile=document.getElementById('import-file');
let characters=[];
let folders=[]; // Pastas hierárquicas com id, parentId, cor e estado recolhido; salvas no JSON.
let currentId='';
let activeTab='resumo';
let editingSheet=false; // Abas de edição ficam recolhidas no modo de consulta.
let sheetSide='front'; // Frente da ficha ou verso (Relações), alternados manualmente.
let saveTimer=null;
let lastRoll='';
let toastTimer=null;
let catalogCategory='Todos';
let catalogSelected='';
let catalogProtectionMods=[];
let catalogIsolationType='Fogo';
// Estado visual por sessão; nunca interfere no JSON do personagem.
const expandedConsumables=new Set();
const expandedWeaponCards=new Set();
const editingWeaponCards=new Set();
const expandedProtectionCards=new Set();
const editingProtectionCards=new Set();
const expandedGeneralCards=new Set();
const editingGeneralCards=new Set();
// Controles temporários do criador de armas: persistimos apenas os itens adicionados ao inventário.
let weaponProficiency='Simples';
let weaponHands='1';
let weaponAttackKind='melee';
let weaponModSelection={};
let weaponFamily='branca';
let weaponDamageType='corte';
let weaponAmmoType='';
let weaponCustomName='';
let ammoType='Flechas';
let ammoCalibre='Curto';
let ammoModification='comum';
let prepModification='venenosa';
let ammoPreparationOpen=false;
let avatarCrop=null; // Estado temporário do enquadramento quadrado da miniatura.
let folderDialog=null; // Diálogo interno de criar, renomear, mover ou excluir pastas.
let dragging=null; // Estado do arrastar e soltar, sem modificar dados antes de soltar.

function esc(v){return String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function current(){return characters.find(c=>c.id===currentId)||characters[0];}
function tryLoad(){
  try{
    const data=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');
    if(data&&Array.isArray(data.characters))characters=data.characters.slice(0,150).map(normalizeCharacter);
    folders=normalizeFolderCollection(data?.folders,characters);
    currentId=localStorage.getItem(`${STORAGE_KEY}/active`)||'';
  }catch(err){console.warn('Não foi possível abrir fichas locais',err);}
  if(!characters.length)characters=[makeCharacter('Novo agente')];
  if(!characters.some(c=>c.id===currentId))currentId=characters[0].id;
}
function save(){
  try{
    const payload=makeExport(characters,folders);
    localStorage.setItem(STORAGE_KEY,JSON.stringify(payload));
    localStorage.setItem(`${STORAGE_KEY}/active`,currentId);
    const status=document.getElementById('save-status');
    if(status)status.textContent='Salvo neste navegador';
  }catch(err){console.error(err);toast('Não foi possível salvar. Exporte um backup e verifique o espaço do navegador.',true);}
}
function queueSave(){
  const status=document.getElementById('save-status');if(status)status.textContent='Salvando…';
  clearTimeout(saveTimer);saveTimer=setTimeout(save,200);
}
function toast(message,bad=false){
  const el=document.getElementById('notice');if(!el)return;
  el.textContent=message;el.className=bad?'notice visible danger':'notice visible';
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.className='notice';},4400);
}
function tag(text,type=''){return `<span class="tag ${type}">${esc(text)}</span>`;}
function options(rows,value,placeholder){return (placeholder?`<option value="">${esc(placeholder)}</option>`:'')+rows.map(row=>{
  const v=typeof row==='object'?row.value:row;
  const label=typeof row==='object'?row.name:row;
  return `<option value="${esc(v)}" ${String(v)===String(value)?'selected':''}>${esc(label)}</option>`;
}).join('');}
function fld(label,path,value,attrs=''){
  return `<label class="input-group"><span>${esc(label)}</span><input data-bind="${esc(path)}" value="${esc(value)}" ${attrs}/></label>`;
}
function textarea(label,path,value,rows=4){return `<label class="input-group"><span>${esc(label)}</span><textarea data-bind="${esc(path)}" rows="${rows}">${esc(value)}</textarea></label>`;}
function numfld(label,path,value,min=0,max=9999){return fld(label,path,value,`type="number" min="${min}" max="${max}" step="1" inputmode="numeric"`);}
function selectFld(label,path,arr,value,placeholder=''){
  return `<label class="input-group"><span>${esc(label)}</span><select data-bind="${esc(path)}">${options(arr,value,placeholder)}</select></label>`;
}
const backpackIcon='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 8V6a5 5 0 0 1 10 0v2"/><rect x="5" y="7" width="14" height="15" rx="3"/><path d="M5 12H3v6h2M19 12h2v6h-2M9 7V5a3 3 0 0 1 6 0v2"/><rect x="8.5" y="13" width="7" height="5" rx="1"/></svg>';
function tabButton(id,text,icon){return `<button class="tab ${activeTab===id?'active':''}" data-tab="${id}"><span class="tab-icon">${icon}</span>${esc(text)}</button>`;}
function portraitSource(s){
 if(typeof s!=='string')return null;
 // Imagens comuns em formato data URL, nunca SVG, para evitar conteúdo executável.
 if(/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(s)&&s.length<320000)return s;
 try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)?u.href:null;}catch{return null;}
}
function vocationUpgradeLabel(v){return v?.id==='fotografo'?'Evolução':'Aprimoramento';}
function vocationName(v,c){return v?.id==='adestrador'?(String(c.vocationAnimalName||'').trim()||'Nome do parceiro animal'):v?.ability||'';}
function vocationAnimalField(v,c){return v?.id==='adestrador'?fld('Nome do parceiro animal','vocationAnimalName',c.vocationAnimalName,'maxlength="80" placeholder="Ex.: Trovão"'):'';}
function makeAvatar(c){const src=portraitSource(c.identity.avatar||c.identity.portrait);return src?`<img class="character-avatar" alt="Miniatura de ${esc(c.identity.name)}" src="${esc(src)}" referrerpolicy="no-referrer"/>`:`<span class="character-monogram">${esc(c.identity.name.trim().charAt(0)||'?')}</span>`;}
const folderSvg='<svg class="folder-graphic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.5A2 2 0 0 1 5 4.5h5l2.4 2.6H19a2 2 0 0 1 2 2v9A2 2 0 0 1 19 20H5a2 2 0 0 1-2-2Z"/></svg>';
function renderCharacterList(selected){
 const renderChar=char=>`<button class="character-item ${char.id===selected.id?'selected':''}" type="button" draggable="true" data-drag-character="${esc(char.id)}" data-character="${esc(char.id)}" title="Arraste esta ficha para outra pasta">${makeAvatar(char)}<span class="char-text"><strong>${esc(char.identity.name||'Sem nome')}</strong><small>${esc(PROFILES.find(p=>p.id===char.profile)?.name||'Sem perfil')} · Nível ${clampInt(char.level,1,10,1)}</small></span></button>`;
 const renderTree=(parentId='',depth=0)=>folders.filter(f=>f.parentId===parentId).map(f=>{
  const kids=folders.filter(x=>x.parentId===f.id);
  const entries=characters.filter(c=>c.folder===f.id);
  const content=f.collapsed?'':`<div class="folder-content">${kids.length?renderTree(f.id,depth+1):''}${entries.map(renderChar).join('')}${!kids.length&&!entries.length?'<p class="folder-empty">Pasta vazia</p>':''}</div>`;
  return `<section class="folder-group folder-node" data-folder-node="${esc(f.id)}" style="--folder-color:${esc(f.color)}">
   <div class="folder-group-title folder-drop-target" data-drop-folder="${esc(f.id)}">
    <button type="button" class="folder-toggle" data-action="folder-toggle" data-folder="${esc(f.id)}" draggable="true" data-drag-folder="${esc(f.id)}" aria-expanded="${!f.collapsed}" aria-label="${f.collapsed?'Abrir':'Fechar'} pasta ${esc(f.name)}" title="${esc(folderPath(folders,f.id))} · arraste para reorganizar"><span class="folder-icon">${folderSvg}</span><span class="folder-name">${esc(f.name)}</span></button>
    <span class="folder-controls"><button title="Nova subpasta" aria-label="Criar subpasta em ${esc(f.name)}" data-action="sub-folder" data-folder="${esc(f.id)}">+</button><button title="Editar pasta" aria-label="Editar pasta ${esc(f.name)}" data-action="rename-folder" data-folder="${esc(f.id)}">✎</button><button title="Mover pasta" aria-label="Mover pasta ${esc(f.name)}" data-action="move-folder" data-folder="${esc(f.id)}">↪</button><button title="Excluir pasta" aria-label="Excluir pasta ${esc(f.name)}" data-action="delete-folder" data-folder="${esc(f.id)}">×</button></span>
   </div>${content}</section>`;
 }).join('');
 const loose=characters.filter(c=>!c.folder||!folders.some(f=>f.id===c.folder));
 return `<section class="folder-group root-folder"><div class="folder-group-title root-folder-title folder-drop-target" data-drop-folder=""><span>◇ Sem pasta <small>(${loose.length})</small></span><span class="folder-root-hint">Solte aqui para retirar da pasta</span></div>${loose.map(renderChar).join('')}</section>${renderTree()}`;
}
function renderSelectedAbilities(c){
 const selected=c.ruleset==='vulcan'?VULCAN_TALENTS.filter(t=>c.vulcanTalents.includes(t.id)&&t.profile===c.profile):LEVEL_ABILITIES.filter(t=>c.chosenAbilities.includes(t.id)&&t.profile===c.profile);
 const v=c.ruleset==='vulcan'?getVulcanVocation(c.occupation):null;
 const enhancements=[];
 if(c.vulcanUpgrades.includes('vocacao')&&v?.upgrade&&!v.upgrade.includes('não informado'))enhancements.push({name:`${vocationUpgradeLabel(v)} · ${v.ability}`,description:v.upgrade});
 if(c.vulcanUpgrades.includes('perfil')&&c.profile!=='executor')enhancements.push({name:'Aprimoramento do perfil',description:VULCAN_PROFILE_ABILITIES.find(p=>p.id===c.profile)?.upgrade||''});
 for(const talent of selected)if(c.vulcanUpgrades.includes(talent.id))enhancements.push({name:`Aprimoramento · ${talent.name}`,description:talent.upgrade});
 const all=[...selected,...enhancements,...c.customAbilities.filter(a=>a.name?.trim())];
 return all.length?`<div class="op-quick-block"><h3>HABILIDADES ESCOLHIDAS</h3><div class="op-quick-list">${all.map(a=>`<article class="op-quick-item"><strong>${esc(a.name||'Habilidade')}</strong><p>${esc(a.description||'')}</p></article>`).join('')}</div></div>`:'';
}
function renderSheetGear(c){
 const grouped=new Map();
 for(const g of c.gear){
  const name=String(g.name||'').trim();const n=Number(g.quantity)||0;
  if(!name||n<=0)continue;
  const key=name.toLocaleLowerCase('pt-BR');
  if(!grouped.has(key))grouped.set(key,{name,quantity:0});
  grouped.get(key).quantity+=n;
 }
 const items=[...grouped.values()];
 return `<div class="op-quick-block op-quick-gear"><h3>EQUIPAMENTOS <small>${items.length}</small></h3>${items.length?`<div class="op-quick-list">${items.map(g=>`<article class="op-quick-item op-quick-item-compact"><strong>${esc(g.name)}</strong><span>×${g.quantity}</span></article>`).join('')}</div>`:'<p class="op-quick-empty">Nenhum item adicionado.</p>'}${editingSheet?'<button class="op-link-button" data-tab="equipamento">Gerenciar equipamentos ↗</button>':''}</div>`;
}
function drawAvatarCrop(){
 if(!avatarCrop)return;
 const canvas=document.getElementById('avatar-crop-canvas');if(!canvas)return;
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const img=avatarCrop.image;
 const side=Math.min(img.naturalWidth||img.width,img.naturalHeight||img.height)/avatarCrop.zoom;
 const roomX=(img.naturalWidth||img.width)-side,roomY=(img.naturalHeight||img.height)-side;
 ctx.clearRect(0,0,256,256);
 ctx.drawImage(img,roomX*avatarCrop.x/100,roomY*avatarCrop.y/100,side,side,0,0,256,256);
}
function renderCropModal(){return avatarCrop?`<div class="crop-shade" role="dialog" aria-modal="true" aria-label="Enquadrar miniatura do personagem"><div class="crop-dialog"><h2>Enquadrar miniatura</h2><p>Escolha o recorte quadrado que aparecerá na lista de personagens.</p><canvas id="avatar-crop-canvas" width="256" height="256" aria-label="Prévia do recorte quadrado"></canvas><label>Zoom <input type="range" min="1" max="3" step="0.05" value="${avatarCrop.zoom}" data-crop="zoom"/></label><label>Posição horizontal <input type="range" min="0" max="100" value="${avatarCrop.x}" data-crop="x"/></label><label>Posição vertical <input type="range" min="0" max="100" value="${avatarCrop.y}" data-crop="y"/></label><div class="crop-actions"><button class="btn quiet" data-action="crop-cancel">Cancelar</button><button class="btn primary" data-action="crop-save">Salvar miniatura</button></div></div></div>`:'';}
function openAvatarCrop(){
 const c=current(),src=portraitSource(c.identity.portrait);if(!src)return toast('Envie um retrato primeiro.',true);
 const img=new Image();img.crossOrigin='anonymous';img.onload=()=>{avatarCrop={image:img,id:c.id,zoom:1,x:50,y:50};render();};
 img.onerror=()=>toast('Não consegui carregar o retrato para recortar.',true);
 img.src=src;
}

function dieMark(sides, extra = '') {
 if(Number(sides)===8)return `<span class="op-die op-die-octa" role="img" aria-label="Dado de 8 faces" title="Dado de 8 faces"><svg viewBox="0 0 44 48" aria-hidden="true"><path d="M22 2 L42 24 L22 46 L2 24 Z" fill="var(--profile)" stroke="#15191c" stroke-width="1.6" stroke-linejoin="round"/></svg><span class="op-die-octa-value">${esc(sides)}${extra}</span></span>`;
 const shape = {4:'3',6:'4',10:'5',12:'6',20:'8'}[Number(sides)] || '4';
 return `<span class="op-die op-die-${shape}" title="Dado de ${Number(sides)} faces">${esc(sides)}${extra}</span>`;
}
function resourcePips(currentValue, maximum, resource) {
 const max=Math.max(1,Math.floor(Number(maximum)||1)),value=Math.max(0,Number(currentValue)||0);
 // Um quadradinho por ponto, sem limite de 20: CSS cria uma nova linha a cada 15.
 return `<div class="op-resource-pips" role="group" aria-label="Marcar ${resource.toUpperCase()} atual, ${max} pontos">${Array.from({length:max},(_,i)=>{
  const n=i+1;
  return `<button type="button" class="op-pip ${n<=value?'is-filled':''}" data-pip="${resource}" data-value="${n}" title="Definir ${resource.toUpperCase()} em ${n}/${max}" aria-label="${resource.toUpperCase()} ${n} de ${max}"></button>`;
 }).join('')}</div>`;
}
function renderDossier(c,d,occ,profile){
 const dice=ATTR_DICE.map(n=>({value:n,name:`d${n}`}));
 const portrait=portraitSource(c.identity.portrait);
 const art=portrait?`<img src="${esc(portrait)}" alt="Retrato do personagem" class="dossier-portrait-image" referrerpolicy="no-referrer"/>`:`<div class="dossier-portrait-fallback"><span class="op-silhouette">✧</span><strong>${esc(c.identity.name.slice(0,1)||'?')}</strong><small>ADICIONE UM RETRATO</small></div>`;
 const profileOptions=PROFILES.map(p=>({value:p.id,name:p.name}));
  const occOptions=(c.ruleset==='vulcan'?VULCAN_VOCATIONS:OCCUPATIONS).map(o=>({value:o.id,name:o.name+(o.wip?' (em desenvolvimento)':(o.stars?' *':''))}));
 const sampleSkills=c.skills;
 const basics=[['fisico','FÍSICO'],['mente','MENTE'],['emocao','EMOÇÃO']];
 return `<section class="dossier op-sheet" aria-label="Ficha do personagem">
  <div class="op-edge op-edge-top" aria-hidden="true"></div>
  <header class="op-heading">
   <div class="op-heading-name"><span class="dossier-title-kicker">ARQUIVO DE AGENTES · EDIÇÃO DE FÃ</span><textarea class="case-sheet-name" aria-label="Nome do personagem" data-bind="identity.name" placeholder="NOME DO AGENTE" rows="2" maxlength="100">${esc(c.identity.name)}</textarea></div>
   <div class="op-heading-meta"><div class="op-heading-select"><span>PERFIL</span><select aria-label="Perfil" data-bind="profile">${options(profileOptions,c.profile,'Escolher perfil')}</select></div><span class="op-heading-dot">•</span><div class="op-heading-select"><span>${c.ruleset==='vulcan'?'VOCAÇÃO':'OCUPAÇÃO'}</span><select aria-label="${c.ruleset==='vulcan'?'Vocação':'Ocupação'}" data-bind="occupation">${options(occOptions,c.occupation,c.ruleset==='vulcan'?'Escolher vocação':'Escolher ocupação')}</select></div><span class="op-heading-dot">•</span><label class="op-level">NÍVEL <input aria-label="Nível" type="number" data-bind="level" min="1" max="10" value="${c.level}"/></label></div>
  </header>
  <div class="op-character-grid">
   <div class="op-column-left">
    <div class="op-ribbon">ATRIBUTOS</div>
    <div class="op-attributes">${basics.map(([id,label])=>`<div class="op-attr-row"><span>${label}</span><select aria-label="Dado de ${label}" data-bind="attributes.${id}">${options(dice,c.attributes[id])}</select><button type="button" class="op-attr-die" data-roll-attr="${id}" title="Rolar d${c.attributes[id]}">${dieMark(c.attributes[id])}</button></div>`).join('')}</div>
    <div class="op-ribbon op-ribbon-skills">PERÍCIAS <span class="op-ribbon-extra">${sampleSkills.length}</span></div>
    <div class="op-mini-skills">
    ${sampleSkills.map(sk=>`<div class="op-mini-skill"><span title="${esc(skillLabel(sk))}">${sk.id==='aptidao'?`<label class="op-aptidao-mini">APTIDÃO <input aria-label="Área de aptidão" placeholder="área" maxlength="60" data-kind="skill" data-item-id="${sk.id}" data-prop="specialty" value="${esc(sk.specialty||'')}"/></label>`:esc(sk.name)}</span><button data-roll-skill="${esc(sk.id)}" title="Rolar ${esc(skillLabel(sk))}: d${sk.die} + d${c.attributes[sk.attribute]}">${dieMark(sk.die)} <small>+ d${c.attributes[sk.attribute]}</small></button></div>`).join('')}
    </div>
    ${editingSheet?'<div class="op-skill-actions"><button data-tab="pericias" class="op-link-button">Treinamento ↗</button></div>':''}
    <output id="op-last-roll" class="op-last-roll" aria-live="polite">${esc(lastRoll||'Role uma perícia para ver o total aqui.')}</output>
   </div>
   <div class="op-portrait-col"><div class="op-portrait-halo"></div><div class="op-portrait-stage">${art}</div><div class="op-portrait-toolbar"><button data-action="portrait-upload">${portrait?'TROCAR RETRATO':'ADICIONAR RETRATO'} ＋</button>${portrait?'<button data-action="avatar-edit">ENQUADRAR MINIATURA ◱</button>':''}</div><div class="op-profile-word">${esc(profile?.name||'SEM PERFIL')}</div></div>
   <div class="op-column-right">
    <div class="op-resources">
     <div class="op-resource"><div class="op-resource-top"><span class="op-small-ribbon">PV</span><input type="number" aria-label="PV atual" data-bind="resources.pvCurrent" min="0" max="9999" value="${c.resources.pvCurrent}"/><strong>/ ${d.pvMax}</strong></div>${resourcePips(c.resources.pvCurrent,d.pvMax,'pv')}</div>
     <div class="op-resource"><div class="op-resource-top"><span class="op-small-ribbon">PD</span><input type="number" aria-label="PD atual" data-bind="resources.pdCurrent" min="0" max="9999" value="${c.resources.pdCurrent}"/><strong>/ ${d.pdMax}</strong></div>${resourcePips(c.resources.pdCurrent,d.pdMax,'pd')}</div>
    </div>
    <div class="op-ability-box"><div class="op-ribbon op-ribbon-small">${esc(vocationName(occ,c)||(c.ruleset==='vulcan'?'VOCAÇÃO':'OCUPAÇÃO'))}</div><p>${esc(occ?.description||(c.ruleset==='vulcan'?'Escolha uma vocação para ver a habilidade correspondente.':'Escolha uma ocupação para ver a habilidade correspondente.'))}</p>${c.vulcanUpgrades.includes('vocacao')&&occ?.upgrade&&!occ.upgrade.includes('não informado')?`<p class="op-inline-upgrade">${vocationUpgradeLabel(occ).toUpperCase()} ATIVA: ${esc(occ.upgrade)}</p>`:''}</div>
    <div class="op-ability-box"><div class="op-ribbon op-ribbon-small">${esc(profile?.ability||'HABILIDADE DE PERFIL')}</div><p>${esc(profile?.description||'Escolha um perfil para ver sua habilidade inicial.')}</p>${profile?.id==='executor'?`<div class="op-impeto-control" aria-label="Espaços preenchidos de Ímpeto">${Array.from({length:impetoCapacity(c)},(_,i)=>`<button type="button" class="${i<c.resources.impeto?'active':''}" data-pip="impeto" data-value="${i+1}" title="Ímpeto preenchido ${i+1}"></button>`).join('')}</div>`:''}</div>
    ${c.ruleset==='vulcan'&&profile?.id==='analista'?`<div class="op-impeto"><div class="op-ribbon op-ribbon-small">ANÁLISE</div><div class="op-impeto-control">${Array.from({length:c.vulcanUpgrades.includes('perfil')?6:4},(_,i)=>`<button type="button" class="${i<c.resources.analise?'active':''}" data-pip="analise" data-value="${i+1}" title="Análise ${i+1}"></button>`).join('')}</div></div>`:''}
 ${renderSelectedAbilities(c)}
 ${renderSheetGear(c)}
 <div class="op-right-actions">${editingSheet?'<button data-tab="habilidades" class="op-link-button">Habilidades ↗</button>':''}<button data-action="reset-current" class="op-link-button">Restaurar PV/PD</button></div>
   </div>
  </div>
  <div class="op-sheet-footer"><span>PERSONAGEM NÃO OFICIAL</span><span>VALORES EDITÁVEIS · REGRAS E HOMEBREWS</span><span>${esc(c.id.slice(0,6).toUpperCase())}</span></div>
 </section>`;
}
function renderRelationsBack(c){
 const rows=Array.isArray(c.relationEntries)?c.relationEntries:[];
 return `<section class="dossier op-sheet op-relations-back" aria-label="Verso da ficha: relações">
  <div class="op-edge op-edge-top" aria-hidden="true"></div>
  <header class="op-relations-header"><div><span class="dossier-title-kicker">ARQUIVO DE AGENTES · VERSO DA FICHA</span><h2>RELAÇÕES</h2><p>As pessoas que fazem parte da história de ${esc(c.identity.name||'seu personagem')}.</p></div><span class="relation-counter">${rows.length} ${rows.length===1?'relação':'relações'}</span></header>
  <div class="op-relations-list">${rows.length?rows.map((r,i)=>`<article class="op-relation-row" data-relation-id="${esc(r.id)}">
    <div class="op-relation-main"><label class="op-relation-ribbon"><span class="sr-only">Nome da pessoa</span><input aria-label="Nome da pessoa da relação ${i+1}" data-kind="relation" data-item-id="${esc(r.id)}" data-prop="name" maxlength="100" placeholder="NOME" value="${esc(r.name)}"/></label>
     <div class="op-relation-dots" aria-label="Intensidade da relação com ${esc(r.name||'pessoa')} — ${r.rating} de 5">${Array.from({length:5},(_,j)=>`<button class="relation-dot ${j<r.rating?'active':''}" type="button" data-action="relation-rating" data-id="${esc(r.id)}" data-value="${j+1}" aria-pressed="${j<r.rating}" aria-label="Marcar ${j+1} de 5 círculos para ${esc(r.name||'esta pessoa')}"></button>`).join('')}</div>
     <label class="op-relation-description"><span class="sr-only">Descrição da relação com ${esc(r.name||'pessoa')}</span><textarea data-kind="relation" data-item-id="${esc(r.id)}" data-prop="description" rows="1" maxlength="1000" placeholder="Tipo da relação e observações...">${esc(r.description)}</textarea></label></div>
    <div class="op-relation-tools"><button type="button" class="relation-tool" data-action="relation-up" data-id="${esc(r.id)}" ${i===0?'disabled':''} title="Subir relação" aria-label="Subir relação">↑</button><button type="button" class="relation-tool" data-action="relation-down" data-id="${esc(r.id)}" ${i===rows.length-1?'disabled':''} title="Descer relação" aria-label="Descer relação">↓</button><button type="button" class="relation-tool remove" data-action="relation-remove" data-id="${esc(r.id)}" title="Excluir relação" aria-label="Excluir relação">×</button></div>
   </article>`).join(''):'<p class="op-relations-empty">Nenhuma relação cadastrada. Adicione a primeira pessoa abaixo.</p>'}</div>
  <div class="op-relations-actions"><button type="button" class="btn primary" data-action="relation-add">+ Adicionar relação</button><span>Selecione as bolinhas para marcar de 0 a 5. Toque na última bolinha marcada para zerar.</span></div>

  <div class="op-sheet-footer"><span>ARQUIVO DE RELAÇÕES</span><span>VERSO DA FICHA · REGISTRO LOCAL</span><span>${esc(c.id.slice(0,6).toUpperCase())}</span></div>
 </section>`;
}
function render(){
 const c=current();const d=derive(c);const occ=(c.ruleset==='vulcan'?VULCAN_VOCATIONS:OCCUPATIONS).find(o=>o.id===c.occupation);const profile=(c.ruleset==='vulcan'?VULCAN_PROFILE_ABILITIES:PROFILES).find(p=>p.id===c.profile);
 root.innerHTML=`<div class="app-shell theme-${esc(c.profile||'neutral')}">
 <header class="topbar"><div class="brand"><div><strong>ARQUIVO DE AGENTES</strong><small>Ficha OP II · não oficial</small></div></div>
 <div class="top-actions"><span id="save-status" class="save-status">Salvo neste navegador</span><button class="btn quiet" data-action="export-all" title="Baixar backup de todas as fichas">Exportar JSON</button><button class="btn quiet" data-action="import">Importar JSON</button></div></header>
 <div class="workspace"><aside class="sidebar"><div class="sidebar-title"><span>PERSONAGENS <span class="counter">${characters.length}</span></span><div class="side-create-controls"><button class="btn tiny" data-action="add-folder" title="Criar pasta">+ Pasta</button><button class="btn square" data-action="new" title="Criar ficha">+</button></div></div>
 <div class="character-list">${renderCharacterList(c)}</div>
 <div class="side-bottom"><span class="offline-dot"></span><strong>Modo local</strong><p>As fichas ficam neste navegador. Use o backup JSON para levá-las a outro dispositivo.</p><button class="btn side-backup" data-action="export-current">Exportar esta ficha</button></div></aside>
 <main class="main"><div class="dossier-actions"><span class="kicker">FICHA PERSONALIZÁVEL</span><div class="head-actions"><button type="button" class="btn quiet sheet-flip-button" data-action="flip-sheet" aria-label="${sheetSide==='front'?'Virar ficha para Relações':'Voltar para frente da ficha'}">${sheetSide==='front'?'↻ Relações (verso)':'↶ Voltar à ficha'}</button><label class="move-folder-field">Pasta <select aria-label="Mover personagem para pasta" data-move-folder><option value="">Sem pasta</option>${folderChoices(folders).map(f=>`<option value="${esc(f.id)}" ${c.folder===f.id?'selected':''}>${esc(f.label)}</option>`).join('')}</select></label>${sheetSide==='front'?`<button class="btn primary sheet-edit-toggle" type="button" data-action="toggle-edit" aria-expanded="${editingSheet?'true':'false'}" aria-controls="sheet-edit-panels">${editingSheet?'✓ Concluir edição':'✎ Editar ficha'}</button>`:''}<button class="btn quiet" data-action="duplicate">Duplicar</button><button class="btn quiet danger-text" data-action="delete">Excluir</button></div></div>
 ${sheetSide==='front'?renderDossier(c,d,occ,profile):renderRelationsBack(c)}
 ${editingSheet&&sheetSide==='front'?`<section id="sheet-edit-panels" class="sheet-edit-panels" aria-label="Edição da ficha">
 <nav class="tabs" aria-label="Seções de edição">${tabButton('resumo','Detalhes','◉')}${tabButton('pericias','Perícias','✦')}${tabButton('habilidades','Habilidades','◇')}${tabButton('equipamento','Equipamento',backpackIcon)}${tabButton('anotacoes','Anotações','≡')}</nav>
 <div class="tab-body">${activeTab==='resumo'?renderOverview(c,d,occ,profile):activeTab==='pericias'?renderSkills(c,d):activeTab==='habilidades'?renderAbilities(c,d,occ,profile):activeTab==='equipamento'?renderGear(c):renderNotes(c)}</div>
 </section>`:''}
 <footer class="legal">Este é um conteúdo não oficial, publicado sob a Licença da Comunidade de Ordem Paranormal. Contém material gerado por inteligência artificial. <a href="https://ordemparanormal.com.br/licenca" target="_blank" rel="noopener noreferrer">Licença da Comunidade</a>. ${c.ruleset==='vulcan'?'Criação e equipamentos: Homebrews de Ordem II — Vulcan v6 (09/11/2026).':'Regras: Teorias e Homebrews — Static, Ojimo, Portill e Vescose.'}</footer>
 </main></div><div id="notice" class="notice" role="status"></div>${renderCropModal()}${renderFolderDialog()}</div>`;
 if(avatarCrop)drawAvatarCrop();
 root.querySelectorAll('.op-relation-description textarea').forEach(resizeRelationDescription);
}
function resizeRelationDescription(el){
 if(!el)return;
 el.style.height='auto';
 el.style.height=`${Math.max(29,el.scrollHeight+2)}px`;
}
function renderFolderDialog(){
 if(!folderDialog)return '';
 const {mode,folder:folderId,parentId=''}=folderDialog;
 const target=folders.find(f=>f.id===folderId);
 const isDelete=mode==='delete',isMove=mode==='move';
 const title=mode==='create'?'Nova pasta':mode==='rename'?'Editar pasta':isMove?'Mover pasta':'Excluir pasta';
 const description=isDelete?`Ao excluir <strong>${esc(target?.name||'')}</strong>, suas subpastas e fichas serão movidas para o nível superior. Nenhum personagem será apagado.`:isMove?`Mova <strong>${esc(target?.name||'')}</strong> para outra pasta, sem perder suas fichas.`:mode==='rename'?`Personalize o nome e a cor de <strong>${esc(target?.name||'')}</strong>.`:'Crie uma pasta colorida. Você também pode criar subpastas dentro dela.';
 const optionsHTML=(selected,exclude='')=>`<option value="" ${!selected?'selected':''}>Raiz (sem pasta)</option>${folderChoices(folders).filter(f=>f.id!==exclude&&(!exclude||canMoveFolder(folders,exclude,f.id))).map(f=>`<option value="${esc(f.id)}" ${f.id===selected?'selected':''}>${esc(f.label)}</option>`).join('')}`;
 const color=target?.color||FOLDER_COLORS[0];
 return `<div class="folder-modal-shade"><section class="folder-modal" role="dialog" aria-modal="true" aria-labelledby="folder-modal-title" aria-describedby="folder-modal-description">
  <header class="folder-modal-header"><div><span class="kicker">ORGANIZAÇÃO DE PERSONAGENS</span><h2 id="folder-modal-title">${title}</h2></div><button type="button" class="folder-modal-close" data-action="folder-close" aria-label="Fechar janela">×</button></header>
  <p id="folder-modal-description">${description}</p>
  ${isDelete?'':isMove?`<label class="folder-modal-field"><span>Mover para</span><select data-folder-parent>${optionsHTML(target?.parentId||'',folderId)}</select></label>`:`
  <label class="folder-modal-field"><span>Nome da pasta</span><input data-folder-name maxlength="60" autocomplete="off" placeholder="Ex.: Campanha principal" value="${esc(target?.name||'')}"/></label>
  <label class="folder-modal-field"><span>${mode==='create'?'Criar dentro de':'Pasta superior'}</span><select data-folder-parent>${optionsHTML(mode==='create'?parentId:target?.parentId||'',mode==='rename'?folderId:'')}</select></label>
  <div class="folder-modal-field"><span>Cor da pasta</span><div class="folder-palette" role="group" aria-label="Escolha a cor da pasta">${FOLDER_COLORS.map(value=>`<label class="folder-color-choice"><input type="radio" name="folder-color" data-folder-color value="${value}" ${color===value?'checked':''}/><span style="background:${value}" title="Cor ${value}"></span></label>`).join('')}</div></div>`}
  <p id="folder-modal-error" class="folder-modal-error" role="alert" hidden></p>
  <footer class="folder-modal-actions"><button type="button" class="btn quiet" data-action="folder-close">Cancelar</button><button type="button" class="btn ${isDelete?'danger-folder':'primary'}" data-action="folder-submit">${isDelete?'Excluir pasta':isMove?'Mover pasta':mode==='rename'?'Salvar alterações':'Criar pasta'}</button></footer>
 </section></div>`;
}
function openFolderDialog(mode,folder='',parentId=''){
 folderDialog={mode,folder,parentId};render();
 const input=root.querySelector('[data-folder-name]');if(input)input.focus();else (root.querySelector('[data-folder-parent]')||root.querySelector('[data-action="folder-submit"]'))?.focus();
}
function submitFolderDialog(){
 if(!folderDialog)return;
 const {mode,folder:folderId}=folderDialog;
 const item=folders.find(f=>f.id===folderId);
 const message=root.querySelector('#folder-modal-error');
 function fail(text){if(message){message.textContent=text;message.hidden=false;}root.querySelector('[data-folder-name]')?.focus();}
 if(mode==='delete'){
  if(item)deleteFolderKeepingContents(folders,characters,folderId);
  folderDialog=null;save();render();toast('Pasta excluída; subpastas e fichas preservadas.');return;
 }
 const parentId=root.querySelector('[data-folder-parent]')?.value||'';
 if(mode==='move'){
  if(!moveFolder(folders,folderId,parentId)){fail('Destino inválido, geraria um ciclo ou já existe outra pasta com esse nome.');return;}
  folderDialog=null;save();render();toast('Pasta movida.');return;
 }
 const name=(root.querySelector('[data-folder-name]')?.value||'').trim().slice(0,60);
 const color=root.querySelector('[data-folder-color]:checked')?.value||FOLDER_COLORS[0];
 if(!name){fail('Informe um nome para a pasta.');return;}
 if(parentId&&!folders.some(f=>f.id===parentId)){fail('Pasta superior inválida.');return;}
 if(mode==='rename'&&!canMoveFolder(folders,folderId,parentId)){fail('Uma pasta não pode ficar dentro de si mesma.');return;}
 if(!canUseFolderName(folders,name,parentId,mode==='rename'?folderId:'')){fail('Já existe uma pasta com esse nome neste nível.');return;}
 if(mode==='create'){
  try{createFolder(folders,{name,parentId,color});}catch(error){fail(error.message);return;}
  if(parentId)folders.find(f=>f.id===parentId).collapsed=false;
 }else if(mode==='rename'&&item){
  item.name=name;item.color=color;
  if(item.parentId!==parentId&&!moveFolder(folders,folderId,parentId)){fail('Não foi possível mover esta pasta.');return;}
 }
 folderDialog=null;save();render();toast(mode==='create'?`Pasta criada: ${name}`:'Pasta atualizada.');
}
function applyDrop(destinationId){
 if(!dragging)return;
 const payload=dragging;dragging=null;
 if(payload.type==='folder'){
  if(!moveFolder(folders,payload.id,destinationId))return toast('Não é possível mover a pasta para esse destino.',true);
  save();render();toast('Pasta movida.');return;
 }
 const char=characters.find(c=>c.id===payload.id);
 if(!char)return;
 if(destinationId&&!folders.some(f=>f.id===destinationId))return;
 char.folder=destinationId;
 const target=folders.find(f=>f.id===destinationId);if(target)target.collapsed=false;
 save();render();toast('Personagem movido.');
}
function progressLine(title,remaining,total){return `<div class="counter-line"><span>${title}</span>${tag(`${remaining} restante(s) de ${total}`,remaining<0?'red':remaining===0?'green':'')}</div>`;}
function renderOverview(c,d,occ,profile){
 const dice=ATTR_DICE.map(n=>({value:n,name:`d${n}`}));
 return `<div class="columns"><div class="stack"><section class="panel"><div class="panel-header"><div><span class="kicker">DETALHES</span><h2>Informações complementares</h2></div></div>
 <div class="form-grid">${fld('Jogador','identity.player',c.identity.player)}${fld('Idade (opcional)','identity.age',c.identity.age)}${fld('Aparência','identity.appearance',c.identity.appearance)}${fld('URL alternativa do retrato','identity.portrait',c.identity.portrait.startsWith('data:')?'':c.identity.portrait,'placeholder="https://... (opcional)"')}</div>
 <p class="hint">A imagem central pode ser enviada diretamente do computador. Campos desta área servem para detalhar o personagem.</p>
 <div class="rule-selection"><label class="input-group"><span>Regras de criação desta ficha</span><select data-bind="ruleset"><option value="vulcan" ${c.ruleset==='vulcan'?'selected':''}>Vulcan v6 · 09/11/2026</option><option value="static" ${c.ruleset==='static'?'selected':''}>Static et al. · ficha antiga</option></select></label><p class="hint">Novos personagens usam Vulcan. Fichas antigas mantêm as regras anteriores; trocar o conjunto de regras altera os cálculos sugeridos, mas não apaga os campos.</p></div></section>
 <section class="panel"><div class="panel-header"><div><span class="kicker">ATRIBUTOS</span><h2>Dados do personagem</h2></div>${tag('d4 → d12','soft')}</div>
 <div class="attributes">${[['fisico','Físico'],['emocao','Emoção'],['mente','Mente']].map(([id,label])=>`<div class="attribute"><span>${label}</span><div class="attribute-control"><select data-bind="attributes.${id}">${options(dice,c.attributes[id])}</select><button class="roll-btn" data-roll-attr="${id}" title="Rolar d${c.attributes[id]}">Rolar</button></div></div>`).join('')}</div>
 ${progressLine(c.ruleset==='vulcan'?'Pontos de atributo — Vulcan':'Pontos de atributo (cálculo teórico)',d.attrLeft,d.attrBudget)}
 ${d.attrLeft<0?'<p class="warning">Atenção: alocação de atributos acima da sugestão para este nível.</p>':''}
 <p class="hint">${c.ruleset==='vulcan'?'Vulcan: d6 inicial em cada atributo, 2 pontos para distribuir; pode reduzir um d6 a d4 para ganhar 1 ponto; aumentos nos níveis 4, 7 e 10.':'Static: d6 inicial, 1 ponto para distribuir; pode reduzir um atributo a d4; aumentos nos níveis 2, 5 e 8.'}</p>
 </section></div>
 <div class="stack"><section class="panel resource"><div class="panel-header"><div><span class="kicker">SOBREVIVÊNCIA</span><h2>Vida & Determinação</h2></div><button class="btn tiny" data-action="reset-current">Preencher atuais</button></div>
 <div class="resource-row"><div class="resource-label"><strong>Pontos de Vida</strong><span>Físico d${c.attributes.fisico} + Atletismo d${c.skills.find(s=>s.id==='atletismo')?.die||4}${d.pvOccupation?` · Ocupação +${d.pvOccupation}`:''}</span></div><div class="resource-max"><strong>${d.pvMax}</strong><span>máx.</span></div></div>
 <div class="form-grid tight">${numfld('PV atuais','resources.pvCurrent',c.resources.pvCurrent)}${numfld('PV extras distribuídos','resources.pvExtra',c.resources.pvExtra)}</div>
 <div class="resource-row second"><div class="resource-label"><strong>Pontos de Determinação</strong><span>Emoção d${c.attributes.emocao} + Disciplina d${c.skills.find(s=>s.id==='disciplina')?.die||4}${d.pdOccupation?` · Ocupação +${d.pdOccupation}`:''}</span></div><div class="resource-max"><strong>${d.pdMax}</strong><span>máx.</span></div></div>
 <div class="form-grid tight">${numfld('PD atuais','resources.pdCurrent',c.resources.pdCurrent)}${numfld('PD extras distribuídos','resources.pdExtra',c.resources.pdExtra)}</div>
 ${progressLine('Pontos de recursos para distribuir*',d.unassigned,d.pool)}
 ${d.unassigned<0?'<p class="warning">Você distribuiu mais pontos de recurso do que o sugerido pelo documento.</p>':''}
 <p class="hint">PV = Físico + Atletismo + pontos distribuídos; PD = Emoção + Disciplina + pontos distribuídos. São 3 pontos para distribuir entre PV e PD por nível, incluindo o primeiro. Os recursos atuais e os pontos distribuídos permanecem editáveis; fichas antigas acima do novo limite serão sinalizadas, sem perder seus valores.</p></section>
 <section class="panel"><div class="panel-header"><div><span class="kicker">IDENTIDADE</span><h2>${c.ruleset==='vulcan'?'Vocação e perfil':'Ocupação e perfil'}</h2></div></div>
 ${occ?`<div class="ability-summary"><span class="kicker">${c.ruleset==='vulcan'?'VOCAÇÃO':'OCUPAÇÃO'} · ${esc(occ.name.toUpperCase())}</span><h3>${esc(vocationName(occ,c))} ${occ.stars?tag(starsText(occ.stars),'orange'):''}${occ.wip?tag('WIP','soft'):''}</h3><p>${esc(occ.description||'Habilidade ainda em desenvolvimento na fonte.')}</p>${c.ruleset==='vulcan'?`${occ.skill?`<p class="hint">Requisito: ${esc(occ.skill==='aptidao'?`Aptidão (${occ.specialty})`:occ.skill==='escolha'?'uma perícia à sua escolha':occ.skill)} d6. ${esc(vocationPrerequisite(c,occ).reason)}</p><button class="btn tiny" data-action="train-vocation">Preparar requisito</button>`:'<p class="hint">Sem pré-requisito de perícia definido.</p>'}${occ?.id==='diligente'?`<label class="input-group"><span>Perícia escolhida (requisito d6)</span><select data-diligente-skill><option value="">Escolha uma perícia</option>${c.skills.map(sk=>`<option value="${esc(sk.id)}" ${c.vocationSkillChoice===sk.id?'selected':''}>${esc(sk.name)}</option>`).join('')}</select></label>`:''}${vocationAnimalField(occ,c)}`:''}</div>`:'<div class="empty-hint">Escolha uma vocação/ocupação para consultar a habilidade associada.</div>'}${c.ruleset==='vulcan'&&c.retiredVocation?`<p class="warning">A vocação antiga “${esc(c.retiredVocation)}” saiu do catálogo por estar em desenvolvimento. Selecione outra vocação; o restante da ficha foi preservado.</p>`:''}
 ${profile?`<div class="ability-summary"><span class="kicker">PERFIL · ${esc(profile.name.toUpperCase())}</span><h3>${esc(profile.ability)} ${profile.stars?tag(starsText(profile.stars),'orange'):''}</h3><p>${esc(profile.description)}</p></div>`:'<div class="empty-hint">Escolha um perfil para consultar sua habilidade inicial.</div>'}
 </section>
 ${c.ruleset==='vulcan'?`<section class="panel"><div class="panel-header"><div><span class="kicker">VULCAN · CRIAÇÃO</span><h2>Patamar e recursos</h2></div>${tag(d.patamar)}</div><div class="vulcan-stats"><div><span>Riqueza sugerida no patamar</span><strong>NR ${d.wealthSuggested}</strong></div><div><span>Inventário máximo</span><strong>${d.inventoryCapacity} espaços</strong></div><div><span>Pontos de Compra atuais</span><strong>${d.pcCurrent} PC</strong></div></div><p class="hint">Vulcan sugere 5 PC por NR na criação de personagens. Subir de nível durante a campanha não concede PC automaticamente. Ajuste esses valores na aba Equipamento.</p></section>`:''}
 <section class="panel smaller"><div class="panel-header"><div><span class="kicker">TESTE RÁPIDO</span><h2>Rolagens locais</h2></div></div><p class="hint">Role atributos isolados ou testes de perícia (dado da perícia + dado do atributo). O resultado aparece aqui, mas não é enviado ao chat do Owlbear.</p><div id="roll-display" class="roll-result">${esc(lastRoll||'Nenhum dado rolado ainda')}</div></section></div></div>`;
}
function renderSkills(c,d){
 const att={fisico:'Físico',emocao:'Emoção',mente:'Mente'};
 return `<section class="panel"><div class="panel-header"><div><span class="kicker">TREINAMENTO</span><h2>Perícias</h2></div><span class="tag soft">20 perícias fixas</span></div>
 <div class="skill-stats">${progressLine('Pontos sugeridos no nível',d.skillLeft,d.skillBudget)}<p class="hint">${c.ruleset==='vulcan'?`Regras da mesa: no nível 1, você recebe 4 + o valor máximo do dado de Mente (4 + ${c.attributes.mente} = ${4+c.attributes.mente}) pontos de treinamento; nos níveis 3, 6 e 9, recebe +6 pontos de treinamento/habilidade. Perícias começam em d4 e o limite inicial é d8.`:'Static: distribuição sugerida baseada em Mente, e +7 pontos nos níveis 3, 6 e 9.'} Ao testar uma perícia, a extensão soma o resultado de <strong>dois dados: perícia + atributo</strong>.</p>
 ${c.ruleset==='vulcan'&&c.level===1&&c.skills.some(s=>s.die>8)?'<p class="warning">Vulcan: no nível 1, o limite de treinamento recomendado é d8.</p>':''}<div class="form-grid single-small">${numfld('Pontos gastos em melhorias de habilidades*','spentSkillAbility',c.spentSkillAbility)}</div></div>
 <div class="skill-table skill-table-fixed"><div class="table-head"><span>PERÍCIA</span><span>ATRIBUTO FIXO</span><span>TREINAMENTO</span><span>TESTE</span></div>
 ${c.skills.map(s=>`<div class="skill-entry skill-entry-fixed"><div class="fixed-skill-name">${esc(s.name)}${s.id==='aptidao'?`<input aria-label="Especificar Aptidão" class="aptidao-specialty" maxlength="60" placeholder="Ex.: Humanas" data-kind="skill" data-item-id="${s.id}" data-prop="specialty" value="${esc(s.specialty||'')}"/>`:''}</div><span class="fixed-skill-attr">${esc(att[s.attribute])} · d${c.attributes[s.attribute]}</span><select aria-label="Treinamento em ${esc(s.name)}" data-kind="skill" data-item-id="${s.id}" data-prop="die">${options(DICE.map(n=>({value:n,name:`d${n}`})),s.die)}</select><button class="btn roll-combined" data-roll-skill="${s.id}" title="Rolar ${esc(skillLabel(s))}">🎲 d${s.die} + d${c.attributes[s.attribute]}</button><input class="skill-notes" aria-label="Notas de ${esc(s.name)}" placeholder="Observações, bônus, especialização..." data-kind="skill" data-item-id="${s.id}" data-prop="notes" value="${esc(s.notes)}"/></div>`).join('')}</div>
 ${c.archivedSkills?.length?`<p class="hint">${c.archivedSkills.length} perícia(s) personalizada(s) de versões anteriores foram preservadas nos backups JSON, mas não são exibidas na lista fixa.</p>`:''}
 </section>`;
}
function renderAbilities(c,d,occ,profile){
 if(c.ruleset==='vulcan')return renderVulcanAbilities(c,d,occ,profile);
 const abilities=LEVEL_ABILITIES.filter(a=>a.profile===c.profile);
 return `<div class="stack"><section class="panel"><div class="panel-header"><div><span class="kicker">TALENTOS</span><h2>Habilidades da ficha</h2></div>${tag(`Nível ${d.level}`)}</div>
 <p class="hint">As habilidades abaixo foram resumidas do PDF enviado. Asteriscos indicam especulação/homebrew dos autores. Ajustes e melhorias não são aplicados automaticamente aos dados.</p>
 ${occ?`<article class="ability-card highlight"><div class="card-label">OCUPAÇÃO: ${esc(occ.name)}</div><h3>${esc(occ.ability)} ${tag(starsText(occ.stars),occ.stars?'orange':'soft')}</h3><p>${esc(occ.description)}</p></article>`:'<div class="empty-hint">Selecione uma ocupação na aba Personagem.</div>'}
 ${profile?`<article class="ability-card highlight"><div class="card-label">PERFIL: ${esc(profile.name)}</div><h3>${esc(profile.ability)} ${tag(starsText(profile.stars),profile.stars?'orange':'soft')}</h3><p>${esc(profile.description)}</p>${profile.id==='executor'?`<div class="form-grid single-small">${numfld('Espaços de Ímpeto preenchidos','resources.impeto',c.resources.impeto,0,20)}</div>`:''}</article>`:'<div class="empty-hint">Selecione um perfil na aba Personagem.</div>'}
 <div class="section-subhead"><strong>Habilidades de progressão</strong>${tag(`${c.chosenAbilities.length}/${d.levelSlots} escolhida(s)`,c.chosenAbilities.length>d.levelSlots?'red':'')}</div>
 ${abilities.length?abilities.map(a=>`<article class="ability-card"><label class="ability-title"><input type="checkbox" data-ability="${esc(a.id)}" ${c.chosenAbilities.includes(a.id)?'checked':''}/><span><strong>${esc(a.name)}</strong> ${a.stars?tag(starsText(a.stars),'orange'):''}</span></label><p>${esc(a.description)}</p></article>`).join(''):'<div class="empty-hint">Selecione um perfil para visualizar as habilidades sugeridas.</div>'}
 <p class="hint">A progressão do PDF sugere habilidades nos níveis 4, 7 e 10. Você pode selecionar qualquer quantidade; valores acima dos espaços disponíveis serão apenas sinalizados.</p></section>
 <section class="panel"><div class="panel-header"><div><span class="kicker">REGRAS DA SUA MESA</span><h2>Habilidades personalizadas</h2></div><button class="btn primary" data-action="add-custom-ability">+ Adicionar</button></div>
 ${c.customAbilities.length?c.customAbilities.map(a=>`<div class="custom-ability"><div class="custom-title"><input placeholder="Nome da habilidade" data-kind="customAbility" data-item-id="${esc(a.id)}" data-prop="name" value="${esc(a.name)}"/><button class="btn icon-btn" data-action="remove-custom-ability" data-id="${esc(a.id)}">×</button></div><textarea rows="2" placeholder="Descrição, efeito, custos, melhorias..." data-kind="customAbility" data-item-id="${esc(a.id)}" data-prop="description">${esc(a.description)}</textarea></div>`).join(''):'<div class="empty-hint">Inclua poderes, melhorias e regras caseiras que não aparecem no documento.</div>'}
 </section><section class="panel"><div class="panel-header"><div><span class="kicker">REFERÊNCIA</span><h2>Progressão sugerida</h2></div></div><div class="milestones">${Array.from({length:10},(_,i)=>i+1).map(lvl=>`<div class="milestone ${lvl<=c.level?'reached':''}"><strong>${lvl}</strong><span>${esc(lvl===1?'Habilidade de perfil':LEVEL_MILESTONES[lvl])}</span></div>`).join('')}</div></section></div>`;
}
function renderLegacyGear(c){return `<section class="panel"><div class="panel-header"><div><span class="kicker">POSSES</span><h2>Equipamento e recursos narrativos</h2></div><button class="btn primary" data-action="add-gear">+ Adicionar item</button></div><p class="hint">O PDF não estabelece regras de carga nem uma lista de itens. Este espaço é livre para a sua campanha.</p>
 ${c.gear.length?`<div class="gear-list">${c.gear.map(item=>`<div class="gear-entry"><input placeholder="Nome do item" data-kind="gear" data-item-id="${esc(item.id)}" data-prop="name" value="${esc(item.name)}"/><input type="number" min="0" max="9999" aria-label="Quantidade" data-kind="gear" data-item-id="${esc(item.id)}" data-prop="quantity" value="${esc(item.quantity)}"/><button class="btn icon-btn" data-action="remove-gear" data-id="${esc(item.id)}">×</button><input class="gear-notes" placeholder="Observações (dano, munição, estado, descrição…)" data-kind="gear" data-item-id="${esc(item.id)}" data-prop="notes" value="${esc(item.notes)}"/></div>`).join('')}</div>`:'<div class="empty-state"><strong>Inventário vazio</strong><p>Adicione suas armas, objetos e pistas pessoais.</p></div>'}</section>`;}

function renderVulcanAbilities(c,d,occ,profile){
 const talents=VULCAN_TALENTS.filter(a=>a.profile===c.profile);
 const taken=c.vulcanTalents.filter(id=>talents.some(t=>t.id===id)).length+c.vulcanUpgrades.filter(id=>!(c.profile==='executor'&&id==='perfil')&&!((occ&&!occ.upgrade||occ?.upgrade?.includes('não informado'))&&id==='vocacao')).length;
 return `<div class="stack"><section class="panel"><div class="panel-header"><div><span class="kicker">VULCAN V6 · PERSONAGENS</span><h2>Habilidades do personagem</h2></div>${tag(`${taken}/${d.levelSlots} avanços`,taken>d.levelSlots?'red':'soft')}</div>
 <p class="hint">No nível 1, uma habilidade inicial de Perfil e uma de Vocação. Nos níveis 3, 6 e 9, escolha uma habilidade nova ou melhore uma existente. Habilidades ainda em desenvolvimento estão sinalizadas. Descrições resumidas; consulte as páginas indicadas do PDF para o texto completo.</p>
 ${profile?`<article class="ability-card highlight"><div class="card-label">PERFIL · ${esc(profile.name)}${profile.sourcePage?` · p. ${profile.sourcePage}`:' · regra da mesa'}</div><h3>${esc(profile.ability)}</h3><p class="ability-description">${esc(profile.description)}</p><p class="hint">${profile.id==='executor'?esc(profile.upgrade)+(c.vulcanUpgrades.includes('perfil')?' O antigo aprimoramento foi substituído por essa progressão automática.':''):'Aprimoramento: '+esc(profile.upgrade)}</p>${profile.id!=='executor'?`<label class="vulcan-check"><input type="checkbox" data-upgrade="perfil" ${c.vulcanUpgrades.includes('perfil')?'checked':''}/> Aprimoramento do perfil</label>`:''}</article>`:''}
 ${occ?`<article class="ability-card highlight"><div class="card-label">VOCAÇÃO · ${esc(occ.name)}${occ.sourcePage?` · p. ${occ.sourcePage}`:['assombrado','diligente','explorador','herborista','vigia'].includes(occ.id)?' · Teorias e Homebrews':' · regra da mesa'}</div><h3>${esc(vocationName(occ,c))}</h3><p class="ability-description">${esc(occ.description)}</p>${occ?.id==='diligente'?`<label class="input-group"><span>Perícia escolhida (requisito d6)</span><select data-diligente-skill><option value="">Escolha uma perícia</option>${c.skills.map(sk=>`<option value="${esc(sk.id)}" ${c.vocationSkillChoice===sk.id?'selected':''}>${esc(sk.name)}</option>`).join('')}</select></label>`:''}${vocationAnimalField(occ,c)}<p class="hint">${occ.upgrade&&!occ.upgrade.includes('não informado')?vocationUpgradeLabel(occ)+': '+esc(occ.upgrade):'Sem aprimoramento especificado.'}</p>${occ.upgrade&&!occ.upgrade.includes('não informado')?`<label class="vulcan-check"><input type="checkbox" data-upgrade="vocacao" ${c.vulcanUpgrades.includes('vocacao')?'checked':''}/> ${vocationUpgradeLabel(occ)} da vocação</label>`:''}</article>`:''}
 <div class="section-subhead"><strong>Habilidades disponíveis para ${esc(profile?.name||'seu perfil')}</strong><span class="tag soft">Escolha manual</span></div>
 ${talents.length?talents.map(a=>`<article class="ability-card"><label class="ability-title"><input type="checkbox" data-vulcan-talent="${esc(a.id)}" ${c.vulcanTalents.includes(a.id)?'checked':''}/><span><strong>${esc(a.name)}</strong> <small>p. ${a.sourcePage}</small></span></label><p>${esc(a.description)}</p><p class="hint">Aprimoramento: ${esc(a.upgrade)}</p>${c.vulcanTalents.includes(a.id)?`<label class="vulcan-check"><input type="checkbox" data-upgrade="${esc(a.id)}" ${c.vulcanUpgrades.includes(a.id)?'checked':''}/> Marcar aprimoramento</label>`:''}</article>`).join(''):'<p class="hint">Escolha um perfil.</p>'}
 ${taken>d.levelSlots?`<p class="warning">Você marcou ${taken} melhorias/habilidades, mas há apenas ${d.levelSlots} avanços pelos níveis informados. Isso é um aviso, não um bloqueio.</p>`:''}</section>
 <section class="panel"><div class="panel-header"><div><span class="kicker">REGRAS DA MESA</span><h2>Habilidades personalizadas</h2></div><button class="btn primary" data-action="add-custom-ability">+ Adicionar</button></div>
 ${c.customAbilities.map(a=>`<div class="custom-ability"><div class="custom-title"><input placeholder="Habilidade" data-kind="customAbility" data-item-id="${esc(a.id)}" data-prop="name" value="${esc(a.name)}"/><button class="btn icon-btn" data-action="remove-custom-ability" data-id="${esc(a.id)}">×</button></div><textarea rows="2" placeholder="Descrição" data-kind="customAbility" data-item-id="${esc(a.id)}" data-prop="description">${esc(a.description)}</textarea></div>`).join('')||'<p class="hint">Inclua habilidades próprias da sua mesa.</p>'}</section>
 <section class="panel"><div class="panel-header"><div><span class="kicker">CRIAÇÃO · VULCAN</span><h2>Marcos por nível</h2></div></div><div class="milestones">${Array.from({length:10},(_,i)=>i+1).map(lvl=>`<div class="milestone ${lvl<=c.level?'reached':''}"><strong>${lvl}</strong><span>${esc(VULCAN_LEVEL_MILESTONES[lvl])}</span></div>`).join('')}</div></section></div>`;
}
function fmtLoad(n){return n==null?'— / especial':String(n).replace('.',',');}
function fmtCost(n){return n==null?'Variável':String(n);}

function formatWeaponDamage(v){return String(v||'—').replace(/\+/g,' + ').replace(/\s+/g,' ').trim();}
function currentWeaponConfig(){
 const proficiency=weaponProficiency;
 const improvised=proficiency==='Improvisada';
 const family=improvised?'branca':weaponFamily;
 const hands=family==='disparo'&&!improvised?'2':weaponHands;
 const damageType=improvised?'impacto':weaponDamageType;
 return configureWeapon({proficiency,hands,family,damageType,ammoType:improvised?'':weaponAmmoType,mods:improvised?{}:weaponModSelection,attackKind:improvised?weaponAttackKind:undefined});
}
function renderWeaponCreator(){
 const improvised=weaponProficiency==='Improvisada';
 if(weaponFamily==='disparo'&&!improvised)weaponHands='2';
 if(!improvised&&weaponAmmoType&&!weaponAmmoChoices(weaponFamily,weaponProficiency,weaponHands).includes(weaponAmmoType))weaponAmmoType='';
 const config=currentWeaponConfig();
 const stats=config?.stats;
 const family=improvised?'branca':weaponFamily;
 const kind=improvised?weaponAttackKind:(family==='branca'?'melee':'ranged');
 const eligible=!improvised?WEAPON_MODS.filter(m=>canAddWeaponMod({family,damageType:weaponDamageType,proficiency:weaponProficiency,ammoType:weaponAmmoType,mods:{}},m.id)):[];
 const pack=ammoPack({type:ammoType,calibre:ammoCalibre,modification:ammoModification});
 const stageOption=(m,stage)=>{
  const selected=(config?.weapon?.mods?.[m.id]||0)>=stage;
  const desc=m.id==='afiada'?(stage===1?'+1 de dano.':'Bônus acumulado: +2 de dano e +1 no teste de ataque.'):m.id==='precisao'?(stage===1?'+1 no teste de ataque.':'Bônus acumulado: +3 no teste de ataque.') :m.effect;
  const name=m.max>1?m.name+' '+(stage===1?'I':'II'):m.name;
  return `<label class="weapon-mod-option"><span class="weapon-mod-choice"><input type="checkbox" data-weapon-mod="${esc(m.id)}" data-mod-stage="${stage}" ${selected?'checked':''}/><strong>${esc(name)}</strong><span class="weapon-mod-price">+${m.cost} PC</span></span><small>${esc(desc)}${m.max>1&&stage===2?' Requer nível I.':''}</small></label>`;
 };
 return `<section class="panel weapon-creator"><div class="panel-header"><div><span class="kicker">ARMAS · CRIAÇÃO PERSONALIZADA</span><h2>Criar arma personalizada</h2></div>${tag('v0.1.15','soft')}</div>
 <p class="hint">Defina sua arma, escolha modificações e confira o custo final antes da compra. Não há modelos pré-prontos: todas as armas são personalizadas.</p>
 <div class="weapon-builder">
  <label class="input-group weapon-name-field"><span>Nome da arma</span><input data-weapon-name maxlength="120" value="${esc(weaponCustomName)}" placeholder="Ex.: Espada Longa, Rifle de Caça, Porrete..."/></label>
  <fieldset class="weapon-choice-field"><legend>Classificação</legend><div class="weapon-choice-row">${WEAPON_PROFICIENCIES.map(v=>`<label class="weapon-radio"><input type="radio" name="weapon-proficiency" data-weapon-proficiency value="${esc(v)}" ${weaponProficiency===v?'checked':''}/><span>${esc(v)}</span></label>`).join('')}</div></fieldset>
  ${improvised?`<p class="weapon-info-message">Armas improvisadas são encontradas ou usadas durante a cena: custo 0 PC, sem família e sem modificações.</p>
   <fieldset class="weapon-choice-field"><legend>Tipo de ataque</legend><div class="weapon-choice-row"><label class="weapon-radio"><input type="radio" name="weapon-attack-kind" data-weapon-attack-kind value="melee" ${kind==='melee'?'checked':''}/>Corpo a corpo (Luta)</label><label class="weapon-radio"><input type="radio" name="weapon-attack-kind" data-weapon-attack-kind value="ranged" ${kind==='ranged'?'checked':''}/>Arremesso (Pontaria)</label></div></fieldset>`:
  `<fieldset class="weapon-choice-field"><legend>Família</legend><div class="weapon-choice-column">${WEAPON_FAMILIES.map(f=>`<label class="weapon-radio"><input type="radio" name="weapon-family" data-weapon-family value="${esc(f.id)}" ${family===f.id?'checked':''}/><span>${esc(f.name)}</span></label>`).join('')}</div></fieldset>
   ${family==='branca'?`<fieldset class="weapon-choice-field"><legend>Tipo de dano</legend><div class="weapon-choice-row">${WEAPON_DAMAGE_TYPES.map(t=>`<label class="weapon-radio"><input type="radio" name="weapon-damage-type" data-weapon-damage-type value="${esc(t.id)}" ${weaponDamageType===t.id?'checked':''}/>${esc(t.name)}</label>`).join('')}</div></fieldset>`:''}`}
  <fieldset class="weapon-choice-field"><legend>Empunhadura</legend><div class="weapon-choice-row"><label class="weapon-radio"><input type="radio" name="weapon-hands" data-weapon-hands value="1" ${weaponHands==='1'?'checked':''} ${family==='disparo'&&!improvised?'disabled':''}/>Uma mão</label><label class="weapon-radio"><input type="radio" name="weapon-hands" data-weapon-hands value="2" ${weaponHands==='2'?'checked':''}/>Duas mãos</label></div>${family==='disparo'&&!improvised?'<small>Armas de Disparo usam obrigatoriamente duas mãos.</small>':''}</fieldset>
  ${!improvised&&kind==='ranged'?`<label class="input-group"><span>Munição compatível</span><select data-weapon-ammo-type><option value="">Não definir agora</option>${weaponAmmoChoices(family,weaponProficiency,weaponHands).map(t=>`<option value="${esc(t)}" ${weaponAmmoType===t?'selected':''}>${esc(t)}</option>`).join('')}</select><small>O calibre é da arma: Balas Curtas e Longas não são intercambiáveis. Foguetes exigem arma de Fogo Tática de duas mãos e definem um lança-foguetes.</small></label>`:''}
  ${!improvised?`<div class="weapon-builder-mods"><h3>Modificações compatíveis</h3><p class="hint">As melhorias são instaladas nesta arma antes de adicioná-la ao inventário.</p><div class="weapon-mod-options">${eligible.length?eligible.map(m=>m.max===2?stageOption(m,1)+stageOption(m,2):stageOption(m,1)).join(''):'<p class="hint">Sem modificações compatíveis.</p>'}</div></div>`:''}
  <div class="weapon-preview" aria-live="polite"><span class="weapon-preview-kicker">RESUMO DA ARMA</span><strong data-weapon-preview-name>${esc(weaponCustomName||'Arma personalizada')}</strong>
  <div class="weapon-preview-grid weapon-primary-stats"><span>DANO ${stats?`<b>${esc(formatWeaponDamage(stats.normalDamage))}</b>`:'<b>—</b>'}</span><span>ATAQUE · ${esc((stats?.skill||'Luta').toUpperCase())}<b>${stats?`${stats.attackBonus>=0?'+':''}${stats.attackBonus}`:'—'}</b></span></div>
  ${stats?`<p class="weapon-effect">Crítico: <b>${esc(formatWeaponDamage(stats.criticalDamage))}</b>${config.weapon.mods.mira_laser?' · Mira Laser: crítico também quando os dados diferem em 1 e ambos são pelo menos 6.':''}</p>${stats.rocket?`<p class="weapon-effect">Lança-foguetes: explosão em área de ${ROCKET_RULES.radius} m, Acrobacia DT ${ROCKET_RULES.acrobaticsDT} para demais seres (sucesso: metade do dano), recarregar após cada tiro (uma ação). Cada foguete é comprado separadamente.</p>`:weaponAmmoType==='Cartuchos'?'<p class="weapon-effect">Cartuchos: dano ×2 abaixo de 4,5 m; normal de 4,5 m até menos de 9 m; metade a partir de 9 m.</p>':weaponAmmoType==='Balas Longas'?'<p class="weapon-effect">Balas Longas: +2 fixos já incluídos no dano exibido.</p>':''}`:''}
  <div class="weapon-preview-cost"><div><span>Arma-base</span><strong>${stats?.cost??'—'} PC</strong></div><div><span>Modificações</span><strong>${config?.modCost??0} PC</strong></div><div><span>Custo total</span><strong>${config?.totalCost??'—'} PC</strong></div><div><span>Carga</span><strong>${fmtLoad(stats?.load)}</strong></div></div></div>
  <div class="vulcan-toolbar"><button class="btn quiet" data-action="weapon-add" ${!stats?'disabled':''}>+ Adicionar ao inventário</button><button class="btn primary" data-action="weapon-buy" ${!stats?'disabled':''}>Comprar por ${config?.totalCost??'—'} PC</button></div>
 </div>
 <details class="weapon-rules"><summary>Regras de dano e custo</summary><p>Improvisada: 0 PC, RA+1 (1 mão) ou RA+2 (2 mãos). Simples: 2/4 PC, RA+3 (1 mão) ou RA+4 e +1 (2 mãos). Tática: 5/7 PC, RA+5 e +3 (1 mão) ou RA+d12 e +5 (2 mãos).</p><p>Armas improvisadas não recebem modificações. Armas de Disparo usam duas mãos. Modificações selecionadas fazem parte do custo total antes da compra.</p></details>
 ${renderAmmoCreator(pack)}</section>`;
}
/** Mesmo padrão visual do criador de armas; cartões de reservas no inventário permanecem intactos. */
function renderAmmoCreator(pack){
 const c=current();
 const types=[{value:'Flechas',name:'Flechas'},{value:'Balas',name:'Balas'},{value:'Cartuchos',name:'Cartuchos'},{value:'Foguetes',name:'Foguetes'},{value:'Combustível',name:'Combustível'}];
 const arrows=c.gear.filter(g=>g.ammo?.type==='Flechas'&&g.ammo.modification==='comum').reduce((n,g)=>n+g.ammo.remaining,0);
 const potName=prepModification==='venenosa'?'Pote de Veneno':'Pote de Óleo';
 const pots=c.gear.filter(g=>g.name===potName).reduce((n,g)=>n+(g.consumable?.remaining||0),0);
 const isArrow=ammoType==='Flechas',isBullets=ammoType==='Balas';
 return `<div class="weapon-ammo-box ammo-builder">
   <div class="ammo-builder-heading"><span class="kicker">MUNIÇÕES · CONFIGURAÇÃO PERSONALIZADA</span><h3>Criar pacote de munições</h3><p class="hint">Escolha o tipo, veja os efeitos e confira o preço antes de adicionar. Os disparos são controlados manualmente no inventário.</p></div>
   <fieldset class="weapon-choice-field"><legend>Tipo de munição</legend><div class="weapon-choice-row">${types.map(t=>`<label class="weapon-radio"><input type="radio" name="ammo-type" data-ammo-type value="${esc(t.value)}" ${ammoType===t.value?'checked':''}/><span>${esc(t.name)}</span></label>`).join('')}</div></fieldset>
   ${isBullets?`<fieldset class="weapon-choice-field"><legend>Calibre</legend><div class="weapon-choice-row"><label class="weapon-radio"><input type="radio" name="ammo-calibre" data-ammo-calibre value="Curto" ${ammoCalibre==='Curto'?'checked':''}/>Curto</label><label class="weapon-radio"><input type="radio" name="ammo-calibre" data-ammo-calibre value="Longo" ${ammoCalibre==='Longo'?'checked':''}/>Longo (+2 de dano; +1 PC)</label></div></fieldset>`:''}
   ${(isArrow||isBullets)?`<fieldset class="weapon-choice-field"><legend>Variante da munição</legend><div class="weapon-choice-column"><label class="weapon-radio"><input type="radio" name="ammo-modification" data-ammo-modification value="comum" ${ammoModification==='comum'?'checked':''}/><span>Comum · sem custo adicional</span></label><label class="weapon-radio"><input type="radio" name="ammo-modification" data-ammo-modification value="explosiva" ${ammoModification==='explosiva'?'checked':''}/><span>Explosiva · +2 PC por pacote</span></label></div>${isArrow&&ammoModification==='explosiva'?'<p class="ammo-compat-note">Flechas Explosivas já são especiais e não aceitam veneno, fogo ou outras modificações adicionais.</p>':''}</fieldset>`:''}
   <div class="weapon-preview ammo-preview" aria-live="polite"><span class="weapon-preview-kicker">RESUMO DO PACOTE</span><strong>${esc(pack?.name||'Combinação inválida')}</strong>
     <div class="weapon-preview-grid ammo-preview-stats"><span>DISPAROS<b>${pack?.uses??'—'}</b></span><span>CARGA<b>${fmtLoad(pack?.load)}</b></span></div>
     <p class="weapon-effect">${esc(pack?.effect||'Escolha uma configuração válida.')}</p>
     ${ammoType==='Cartuchos'?'<p class="ammo-provisional">Pacote com 5 disparos por 1 PC: valor inicial sugerido, ainda não aprovado como regra definitiva.</p>':ammoType==='Foguetes'?'<p class="ammo-provisional">Dano RA+4d12, raio 3 m e Acrobacia DT 10 são parâmetros sugeridos para revisão da mesa. Preço de 3 PC por foguete está aprovado.</p>':''}
     <div class="weapon-preview-cost"><div><span>Custo-base</span><strong>${pack?pack.cost-(ammoModification==='explosiva'?2:0):'—'} PC</strong></div><div><span>Variante explosiva</span><strong>${ammoModification==='explosiva'?2:0} PC</strong></div><div><span>Custo total</span><strong>${pack?.cost??'—'} PC</strong></div><div><span>Carga por pacote</span><strong>${fmtLoad(pack?.load)}</strong></div></div>
   </div>
   <div class="vulcan-toolbar ammo-shop-actions"><button class="btn quiet" data-action="ammo-add" ${!pack?'disabled':''}>+ Adicionar pacote</button><button class="btn primary" data-action="ammo-buy" ${!pack?'disabled':''}>Comprar por ${pack?.cost??'—'} PC</button></div>
   <section class="ammo-prep-panel"><button type="button" class="ammo-prep-toggle" data-action="ammo-prep-toggle" aria-expanded="${ammoPreparationOpen?'true':'false'}"><span>Preparar flechas especiais</span><span aria-hidden="true">${ammoPreparationOpen?'⌃':'⌄'}</span></button>
     ${ammoPreparationOpen?`<div class="ammo-prep-content"><p class="hint">Converte uma Flecha Comum em Venenosa ou Flamejante, consumindo uma aplicação do pote correspondente. Flechas Explosivas não podem ser modificadas.</p>
     <fieldset class="weapon-choice-field"><legend>Preparação</legend><div class="weapon-choice-row"><label class="weapon-radio"><input type="radio" name="prep-modification" data-prep-modification value="venenosa" ${prepModification==='venenosa'?'checked':''}/>Venenosa</label><label class="weapon-radio"><input type="radio" name="prep-modification" data-prep-modification value="flamejante" ${prepModification==='flamejante'?'checked':''}/>Flamejante</label></div></fieldset>
     <div class="ammo-prep-resources"><span>Flechas Comuns disponíveis <b>${arrows}</b></span><span>Aplicações de ${esc(potName)} <b>${pots}</b></span></div>
     <div class="vulcan-toolbar"><button class="btn primary" data-action="arrow-prepare" ${arrows<1||pots<1?'disabled':''}>Preparar 1 flecha</button></div></div>`:''}</section>
 </div>`;
}
function renderConsumableCard(item){
 const rule=getEquipmentUseRule(item);
 const counter=item.consumable||{remaining:0,total:0};
 const left=Math.min(counter.total,Math.max(0,counter.remaining));
 const all=Math.max(0,counter.total);
 const percent=all?Math.min(100,Math.round(left/all*100)):0;
 const expanded=expandedConsumables.has(item.id);
 const isSingle=rule?.uses===1;
 const label=isSingle?'Unidades restantes':rule?.label==='cigarros'?'Cigarros restantes':rule?.label==='incensos'?'Incensos restantes':'Usos restantes';
 const source=getVulcanItem(item.sourceId);
 const effect=source?.origin==='mesa'?`${source.description} ${source.effect}`:VULCAN_ITEM_EFFECTS[source?.name]||item.notes||'Consumível de uso manual.';
 const perUnit=rule?.uses||1;
 const effectiveLoad=rule?.decreasingLoad?Math.max(0,(Number(item.load)||0)*item.quantity-(all-left)):(Number(item.load)||0)*item.quantity;
 return `<article class="op-consumable-card ${expanded?'expanded':''} ${left===0?'empty':''}">
 <button type="button" class="op-consumable-toggle" data-action="consumable-toggle" data-id="${esc(item.id)}" aria-expanded="${expanded?'true':'false'}" aria-label="${expanded?'Recolher':'Expandir'} ${esc(item.name)}">
  <span class="op-consumable-head"><span class="op-consumable-identity"><strong>${esc(item.name)}</strong><small>${isSingle?'Consumível · unidade':`Consumível · ${perUnit} ${esc(rule?.label||'usos')} por ${rule?.label==='incensos'?'pacote':'item'}`} · PC ${fmtCost(item.cost)} · ${fmtLoad(effectiveLoad)} carga</small></span></span>
  <span class="op-consumable-chevron" aria-hidden="true">${expanded?'⌃':'⌄'}</span>
 </button>
 <div class="op-consumable-summary"><span>${label}</span><strong>${isSingle?left:`${left} / ${all}`}</strong></div>
 ${isSingle?'':`<div class="op-consumable-track" role="progressbar" aria-valuemin="0" aria-valuemax="${all}" aria-valuenow="${left}" aria-label="Usos restantes"><span style="width:${percent}%"></span></div>`}
 ${left===0?'<span class="op-consumable-depleted">Esgotado</span>':''}
 ${expanded?`<div class="op-consumable-detail">
 <p>${esc(effect)}</p>
 ${item.quantity>1&&perUnit>1?'<p class="hint">Registro antigo agrupado: o total é preservado. Novas compras ficam separadas por unidade.</p>':''}
 <div class="op-consumable-controls"><button class="btn tiny" data-action="charges-change" data-id="${esc(item.id)}" data-delta="-1" ${left===0?'disabled':''}>− Usar</button><strong>${left}${isSingle?'':` / ${all}`}</strong><button class="btn tiny" data-action="charges-change" data-id="${esc(item.id)}" data-delta="1" ${left===all?'disabled':''}>+ Corrigir</button></div>
 <p class="op-consumable-hint">Controle manual. Corrigir desfaz uso, não concede recursos novos.</p>
 <div class="op-consumable-editor"><label><span>Nome</span><input data-kind="gear" data-item-id="${esc(item.id)}" data-prop="name" value="${esc(item.name)}"/></label><label><span>PC (un.)</span><input type="number" min="0" data-kind="gear" data-item-id="${esc(item.id)}" data-prop="cost" value="${item.cost==null?'':esc(item.cost)}"/></label><label><span>Carga inicial (un.)</span><input type="number" step="0.5" min="0" data-kind="gear" data-item-id="${esc(item.id)}" data-prop="load" value="${item.load==null?'':esc(item.load)}"/></label></div>
 <label class="op-consumable-notes"><span>Observações</span><textarea rows="4" data-kind="gear" data-item-id="${esc(item.id)}" data-prop="notes">${esc(item.notes)}</textarea></label>
 <button class="btn tiny quiet danger-text" data-action="remove-gear" data-id="${esc(item.id)}">Remover do inventário</button>
 </div>`:''}
 </article>`;
}
function renderWeaponCard(item){
 const expanded=expandedWeaponCards.has(item.id);
 const editing=expanded&&editingWeaponCards.has(item.id);
 const weapon=item.weapon||{};
 const stats=weaponStats(weapon);
 const fam=weapon.family==='fogo'?'Arma de Fogo':weapon.family==='disparo'?'Arma de Disparo':weapon.family==='branca'?'Arma Branca':stats?.family==='disparo'?'Arma de Disparo':stats?.family==='fogo'?'Arma de Fogo':'Arma Branca';
 const hands=Number(weapon.hands||stats?.hands)===2?'Duas mãos':'Uma mão';
 const prof=stats?.proficiency||weapon.proficiency||'Classificação não informada';
 const attackSkill=stats?.skill||((weapon.attackKind==='ranged'||weapon.kind==='ranged')?'Pontaria':'Luta');
 const attack=stats?(stats.attackBonus>=0?'+':'')+stats.attackBonus:'—';
 const normal=stats?formatWeaponDamage(stats.normalDamage):'Consultar descrição';
 const critical=stats?formatWeaponDamage(stats.criticalDamage):'Consultar descrição';
 const damageType=weapon.damageType?({corte:'Corte',impacto:'Impacto',perfuracao:'Perfuração'}[weapon.damageType]||weapon.damageType):'';
 const installed=WEAPON_MODS.filter(m=>Number(weapon.mods?.[m.id])>0);
 const canBuy=WEAPON_MODS.filter(m=>canAddWeaponMod(weapon,m.id));
 const detail=stats?`<div class="op-weapon-detail-row"><strong>Acerto crítico</strong><p>${esc(critical)}${Number(weapon.mods?.mira_laser)>0?' · Mira Laser: os dados podem diferir em exatamente 1, ambos com resultado 6 ou superior.':''}</p></div>`:'';
 const annotations=String(item.notes||'')===weaponModDescription(weapon)?'':String(item.notes||'');
 return `<article class="op-weapon-card ${expanded?'expanded':''}">
  <button type="button" class="op-weapon-toggle" data-action="weapon-card-toggle" data-id="${esc(item.id)}" aria-expanded="${expanded?'true':'false'}" aria-label="${expanded?'Recolher':'Expandir'} arma ${esc(item.name)}">
   <span class="op-weapon-heading"><strong>${esc(item.name||'Arma sem nome')}</strong><span aria-hidden="true" class="op-weapon-chevron">${expanded?'⌃':'⌄'}</span></span>
   <span class="op-weapon-subtitle">${esc(fam)} · ${esc(prof)} · ${hands}${damageType?' · '+esc(damageType):''}</span>
   <span class="op-weapon-stats"><span class="op-weapon-stat"><small>DANO</small><b>${esc(normal)}</b></span><span class="op-weapon-stat"><small>ATAQUE · ${esc(attackSkill.toUpperCase())}</small><b>${esc(attack)}</b></span></span>
   ${stats?.rocket?`<span class="op-weapon-mod-count">Foguete: ${weapon.rocketLoaded===true?'carregado':'precisa recarregar'}</span>`:''}
   ${installed.length?`<span class="op-weapon-mod-count">${installed.reduce((sum,m)=>sum+Number(weapon.mods[m.id]),0)} modificação(ões) aplicada(s)</span>`:''}
  </button>
  ${expanded?`<div class="op-weapon-detail">
   <div class="op-weapon-tags"><span>${fmtCost(item.cost)} PC</span><span>${fmtLoad(item.load)} carga</span><span>Qtd. ${esc(item.quantity)}</span>${stats?.range?`<span>Alcance: ${esc(stats.range)}</span>`:''}${weapon.ammoType?`<span>Munição: ${esc(weapon.ammoType)}</span>`:''}</div>
   ${stats?.rocket?`<div class="op-rocket-status"><strong>LANÇA-FOGUETES · ${weapon.rocketLoaded===true?'CARREGADO':'AGUARDANDO RECARGA'}</strong><p>Explosão: raio sugerido ${ROCKET_RULES.radius} m. Alvo principal sofre o dano do ataque; demais seres na área fazem Acrobacia DT ${ROCKET_RULES.acrobaticsDT}. Sucesso: metade do dano. Falha: dano completo. Recarregar exige uma ação.</p><div class="vulcan-toolbar">${weapon.rocketLoaded===true?`<button type="button" class="btn tiny" data-action="rocket-fire" data-id="${esc(item.id)}">Marcar disparo</button>`:`<button type="button" class="btn tiny" data-action="rocket-reload" data-id="${esc(item.id)}" ${current().gear.some(g=>g.ammo?.type==='Foguetes'&&g.ammo.remaining>0)?'':'disabled'}>Recarregar (gasta 1 foguete)</button>`}</div></div>`:''}
   ${weapon.ammoType==='Cartuchos'?'<div class="op-weapon-detail-row"><strong>Alcance e dano dos Cartuchos</strong><p>Menos de 4,5 m: dano ×2. De 4,5 m até menos de 9 m: dano normal. A partir de 9 m: metade do dano (arredondada para baixo, antes da RD).</p></div>':''}
   ${weapon.ammoType==='Balas Longas'?'<div class="op-weapon-detail-row"><strong>Balas Longas</strong><p>+2 de dano fixo já incluso no valor do card. Usar somente munição compatível.</p></div>':''}
   ${detail}
   <div class="op-weapon-detail-row"><strong>Modificações instaladas</strong>${installed.length?`<div class="op-weapon-mods">${installed.map(m=>`<div><b>${esc(m.name)}${Number(weapon.mods[m.id])>1?' II':''}</b><p>${esc(m.effect)}</p></div>`).join('')}</div>`:'<p>Nenhuma modificação instalada.</p>'}</div>
   ${annotations?`<div class="op-weapon-detail-row op-weapon-notes"><strong>Descrição e observações</strong><p>${esc(annotations)}</p></div>`:''}
   <div class="op-weapon-footer"><button type="button" class="btn tiny quiet" data-action="weapon-card-edit" data-id="${esc(item.id)}" aria-expanded="${editing?'true':'false'}">${editing?'Fechar edição':'Editar arma'}</button><button type="button" class="btn tiny quiet danger-text" data-action="remove-gear" data-id="${esc(item.id)}">Remover do inventário</button></div>
   ${editing?`<div class="op-weapon-editor"><label><span>Nome</span><input maxlength="120" data-kind="gear" data-item-id="${esc(item.id)}" data-prop="name" value="${esc(item.name)}"/></label><label><span>PC (un.)</span><input type="number" min="0" step="1" data-kind="gear" data-item-id="${esc(item.id)}" data-prop="cost" value="${item.cost==null?'':esc(item.cost)}"/></label><label><span>Carga (un.)</span><input type="number" min="0" step="0.5" data-kind="gear" data-item-id="${esc(item.id)}" data-prop="load" value="${item.load==null?'':esc(item.load)}"/></label><label class="op-weapon-editor-notes"><span>Observações completas</span><textarea rows="5" data-kind="gear" data-item-id="${esc(item.id)}" data-prop="notes">${esc(item.notes)}</textarea></label>
   ${canBuy.length?`<div class="op-weapon-mod-purchase"><strong>Adquirir outra modificação</strong><div class="vulcan-toolbar"><select data-mod-for="${esc(item.id)}">${canBuy.map(m=>`<option value="${esc(m.id)}">${esc(m.name)}${Number(weapon.mods?.[m.id])===1&&m.max>1?' II':''} · ${m.cost} PC</option>`).join('')}</select><button class="btn tiny" data-action="weapon-mod-buy" data-id="${esc(item.id)}">Comprar modificação</button></div><small>O custo é descontado dos PC disponíveis. Os valores de dano e ataque são recalculados automaticamente.</small></div>`:''}</div>`:''}
  </div>`:''}
 </article>`;
}
function renderProtectionCard(item){
 const expanded=expandedProtectionCards.has(item.id);
 const editing=expanded&&editingProtectionCards.has(item.id);
 const info=protectionCardDetails(item);
 const equipped=isProtectionEquipped(item);
 const compatible=PROTECTION_MODS.filter(m=>canAddProtectionMod(item,m.id));
 const armorControl=info.kind==='armor'&&info.armorPoints?`<div class="op-armor-durability"><span class="op-armor-durability-label">Pontos restantes · ${info.armorPoints.current}/${info.armorPoints.max}</span><div class="op-armor-pips" role="group" aria-label="Pontos de Armadura restantes">${Array.from({length:info.armorPoints.max},(_,i)=>`<span class="${i<info.armorPoints.current?'active':''}" title="Ponto ${i+1}"></span>`).join('')}</div><div class="op-armor-durability-controls"><button type="button" class="btn tiny" data-action="armor-point-spend" data-id="${esc(item.id)}" ${info.armorPoints.current===0?'disabled':''}>− Gastar 1 ponto</button><button type="button" class="btn tiny quiet" data-action="armor-point-correct" data-id="${esc(item.id)}" ${info.armorPoints.current>=info.armorPoints.max?'disabled':''}>+ Corrigir</button></div><small>Cada ponto absorve até 10 de dano. Ao gastar o último, a proteção é inutilizada e sai do inventário.</small></div>`:'';
 const details=info.kind==='shield'?`<div class="op-protection-shield-stats"><div><small>À DISTÂNCIA</small><b>${esc(info.shieldFar||'Consultar regra')}</b></div><div><small>CORPO A CORPO</small><b>${esc(info.shieldClose||'Consultar regra')}</b></div></div>`:
   `<div class="op-protection-stat ${info.kind==='immunity'?'special':''}"><small>${esc(info.primaryLabel)}</small><b>${esc(info.primaryValue)}</b><span>${esc(info.subtitle)}</span></div>`;
 return `<article class="op-protection-card ${expanded?'expanded':''} ${equipped?'equipped':'stored'}">
 <div class="op-protection-equip-row"><span class="op-protection-equipped-status ${equipped?'active':''}">${equipped?(info.slot==='escudo'?'EMPUNHADO':'VESTIDA'):'GUARDADA'}</span><button type="button" class="btn tiny ${equipped?'quiet':''}" data-action="protection-equip-toggle" data-id="${esc(item.id)}" aria-pressed="${equipped?'true':'false'}">${equipped?(info.slot==='escudo'?'Guardar escudo':'Guardar'):(info.slot==='escudo'?'Empunhar escudo':'Vestir')}</button></div>
 <button type="button" class="op-protection-toggle" data-action="protection-card-toggle" data-id="${esc(item.id)}" aria-expanded="${expanded?'true':'false'}" aria-label="${expanded?'Recolher':'Expandir'} proteção ${esc(item.name)}">
  <span class="op-weapon-heading"><strong>${esc(item.name||'Proteção sem nome')}</strong><span class="op-weapon-chevron" aria-hidden="true">${expanded?'⌃':'⌄'}</span></span>
  <span class="op-weapon-subtitle">Proteção · ${esc(info.slotLabel)}${equipped?' · Em uso':' · Sem efeito enquanto guardada'}</span>
  ${details}
  ${info.resistance.length?`<span class="op-protection-resistance">${info.resistance.map(r=>`<span>RD ${r.rd} · ${esc(r.type)}</span>`).join('')}</span>`:''}
  ${info.installed.length?`<span class="op-protection-mod-count">${info.installed.length} modificação(ões) instalada(s)</span>`:''}
 </button>
 ${expanded?`<div class="op-protection-detail">
  ${!equipped?'<p class="op-protection-stored-hint">Esta proteção está guardada: Armadura, RD, imunidade e defesa de escudo não estão ativas.</p>':''}
  ${armorControl}
  <div class="op-weapon-tags"><span>${fmtCost(item.cost)} PC</span><span>${fmtLoad(item.load)} carga</span><span>Qtd. ${esc(item.quantity)}</span></div>
  ${info.mechanics?`<div class="op-weapon-detail-row"><strong>${info.kind==='armor'?'Efeito-base (antes das modificações)':'Proteção e funcionamento'}</strong><p>${esc(info.mechanics)}</p></div>`:''}
  <div class="op-weapon-detail-row"><strong>Modificações instaladas</strong>
    ${info.installed.length?`<div class="op-weapon-mods">${info.installed.map(m=>`<div><b>${esc(m.name)}${m.id==='isolante'?' · '+esc(item.modifications.isolante||'Fogo'):''}</b><p>${esc(m.detail)}</p></div>`).join('')}</div>`:'<p>Nenhuma modificação instalada.</p>'}
  </div>
  ${item.notes?`<div class="op-weapon-detail-row"><strong>Observações</strong><p>${esc(item.notes)}</p></div>`:''}
  <div class="op-weapon-footer"><button type="button" class="btn tiny quiet" data-action="protection-card-edit" data-id="${esc(item.id)}" aria-expanded="${editing?'true':'false'}">${editing?'Fechar edição':'Editar proteção'}</button><button type="button" class="btn tiny quiet danger-text" data-action="remove-gear" data-id="${esc(item.id)}">Remover do inventário</button></div>
  ${editing?`<div class="op-protection-editor"><label><span>Nome</span><input maxlength="120" data-kind="gear" data-item-id="${esc(item.id)}" data-prop="name" value="${esc(item.name)}"/></label><label><span>PC (un.)</span><input type="number" min="0" step="1" data-kind="gear" data-item-id="${esc(item.id)}" data-prop="cost" value="${item.cost==null?'':esc(item.cost)}"/></label><label><span>Carga (un.)</span><input type="number" min="0" step="0.5" data-kind="gear" data-item-id="${esc(item.id)}" data-prop="load" value="${item.load==null?'':esc(item.load)}"/></label><label class="op-protection-notes"><span>Observações completas</span><textarea rows="5" data-kind="gear" data-item-id="${esc(item.id)}" data-prop="notes">${esc(item.notes)}</textarea></label>
   ${compatible.length?`<div class="op-protection-mod-purchase"><strong>Adquirir outra modificação</strong><div class="op-protection-mod-controls"><select aria-label="Modificação para a proteção" data-mod-for="${esc(item.id)}">${compatible.map(m=>`<option value="${esc(m.id)}">${esc(m.name)} · ${m.cost} PC</option>`).join('')}</select><label>Tipo de resistência (Isolante)<select data-isolation-for="${esc(item.id)}"><option>Fogo</option><option>Frio</option><option>Elétrico</option></select></label><button class="btn tiny" data-action="protection-mod-buy" data-id="${esc(item.id)}">Comprar modificação</button></div><small>PC descontados ao comprar. Leve e Reforçada são incompatíveis. O resumo é atualizado automaticamente.</small></div>`:''}
  </div>`:''}
 </div>`:''}
 </article>`;
}
function renderGeneralItemCard(item){
 const expanded=expandedGeneralCards.has(item.id);
 const editing=expanded&&editingGeneralCards.has(item.id);
 const source=getVulcanItem(item.sourceId);
 const description=source?.origin==='mesa'?`${source.description||''}${source.effect?' '+source.effect:''}`:(VULCAN_ITEM_EFFECTS[source?.name]||'');
 const isAmmo=Boolean(item.ammo);
 const available=item.ammo?.remaining??0,total=item.ammo?.total??0;
 const percent=total?Math.max(0,Math.min(100,Math.round(100*available/total))):0;
 return `<article class="op-general-card ${expanded?'expanded':''}">
  <button type="button" class="op-general-toggle" data-action="general-card-toggle" data-id="${esc(item.id)}" aria-expanded="${expanded?'true':'false'}" aria-label="${expanded?'Recolher':'Expandir'} ${esc(item.name)}">
    <span class="op-general-heading"><strong>${esc(item.name||'Item sem nome')}</strong><span class="op-weapon-chevron" aria-hidden="true">${expanded?'⌃':'⌄'}</span></span>
    <span class="op-general-subtitle">Quantidade: <b>×${esc(item.quantity)}</b></span>
    ${isAmmo?`<span class="op-general-stock">Disparos restantes <strong>${available} / ${total}</strong></span><span class="op-consumable-track"><span style="width:${percent}%"></span></span>`:''}
  </button>
  ${expanded?`<div class="op-general-detail">
   <div class="op-weapon-tags"><span>${esc(item.category||'Item comum')}</span><span>${fmtCost(item.cost)} PC por unidade</span><span>${fmtLoad(item.load)} carga por unidade</span><span>Qtd. ${esc(item.quantity)}</span></div>
   ${description?`<div class="op-weapon-detail-row"><strong>Descrição e efeito</strong><p>${esc(description)}</p></div>`:''}
   ${item.notes?`<div class="op-weapon-detail-row"><strong>Observações</strong><p>${esc(item.notes)}</p></div>`:''}
   ${isAmmo?`<div class="op-general-ammo"><strong>Controle manual de munição</strong><div class="op-consumable-controls"><button type="button" class="btn tiny" data-action="ammo-change" data-id="${esc(item.id)}" data-delta="-1" ${available===0?'disabled':''}>− Disparar</button><b>${available} / ${total}</b><button type="button" class="btn tiny quiet" data-action="ammo-change" data-id="${esc(item.id)}" data-delta="1" ${available>=total?'disabled':''}>+ Corrigir</button></div><small>O controle não consome disparos automaticamente.</small></div>`:''}
   <div class="op-weapon-footer"><button type="button" class="btn tiny quiet" data-action="general-card-edit" data-id="${esc(item.id)}" aria-expanded="${editing?'true':'false'}">${editing?'Fechar edição':'Editar item'}</button><button type="button" class="btn tiny quiet danger-text" data-action="remove-gear" data-id="${esc(item.id)}">Remover do inventário</button></div>
   ${editing?`<div class="op-general-editor"><label><span>Nome</span><input maxlength="120" data-kind="gear" data-item-id="${esc(item.id)}" data-prop="name" value="${esc(item.name)}"/></label><label><span>Quantidade</span><input type="number" min="0" max="9999" data-kind="gear" data-item-id="${esc(item.id)}" data-prop="quantity" value="${item.quantity}" ${isAmmo?'readonly title="Adicione pacotes pela loja de munição"':''}/></label><label><span>PC (un.)</span><input type="number" min="0" step="1" data-kind="gear" data-item-id="${esc(item.id)}" data-prop="cost" value="${item.cost==null?'':esc(item.cost)}"/></label><label><span>Carga (un.)</span><input type="number" min="0" step="0.5" data-kind="gear" data-item-id="${esc(item.id)}" data-prop="load" value="${item.load==null?'':esc(item.load)}"/></label><label class="op-general-notes"><span>Observações completas</span><textarea rows="5" data-kind="gear" data-item-id="${esc(item.id)}" data-prop="notes">${esc(item.notes)}</textarea></label></div>`:''}
  </div>`:''}
 </article>`;
}
function renderGearExtras(item){
 let html='';
 if(item.weapon){
  const compatible=WEAPON_MODS.filter(m=>canAddWeaponMod(item.weapon,m.id));
  html+=`<div class="gear-extra"><strong>Arma · modificações</strong><p class="hint">${esc(item.notes)}</p>${compatible.length?`<div class="vulcan-toolbar"><select class="equip-mod-select" data-mod-for="${esc(item.id)}">${compatible.map(m=>`<option value="${m.id}">${esc(m.name)}${Number(item.weapon.mods?.[m.id])===1?' II':''} — ${m.cost} PC</option>`).join('')}</select><button class="btn tiny" data-action="weapon-mod-buy" data-id="${esc(item.id)}">Comprar modificação</button></div>`:'<p class="hint">Sem mais modificações compatíveis.</p>'}</div>`;
 }
 if(item.category==='Proteções'&&item.protectionSlot){
  const compatible=PROTECTION_MODS.filter(m=>canAddProtectionMod(item,m.id));
  html+=`<div class="gear-extra"><strong>Proteção · modificações</strong>${Object.keys(item.modifications||{}).length?`<p class="hint">Instaladas: ${esc(Object.entries(item.modifications).map(([id,val])=>`${PROTECTION_MODS.find(m=>m.id===id)?.name||id}${typeof val==='string'?' ('+val+')':''}`).join(', '))}</p>`:''}${compatible.length?`<div class="vulcan-toolbar"><select class="equip-mod-select" data-mod-for="${esc(item.id)}">${compatible.map(m=>`<option value="${m.id}">${m.name} — ${m.cost} PC</option>`).join('')}</select><select data-isolation-for="${esc(item.id)}"><option>Fogo</option><option>Frio</option><option>Elétrico</option></select><button class="btn tiny" data-action="protection-mod-buy" data-id="${esc(item.id)}">Comprar modificação</button></div>`:'<p class="hint">Sem mais modificações compatíveis.</p>'}</div>`;
 }
 if(item.ammo){html+=`<div class="gear-extra"><strong>Reserva de ataques · ${item.ammo.remaining} / ${item.ammo.total}</strong> ${item.ammo.remaining===0?tag('Esgotado','soft'):''}<div class="vulcan-toolbar"><button class="btn tiny" data-action="ammo-change" data-id="${esc(item.id)}" data-delta="-1">− 1 ataque</button><button class="btn tiny" data-action="ammo-change" data-id="${esc(item.id)}" data-delta="1">+ 1 ataque</button></div><p class="hint">${esc(item.notes)}</p></div>`;}
 // Consumíveis agora usam card próprio, com contador e detalhes ao expandir.
 return html;
}
function renderProtectionPurchaseOptions(item){
 if(!item||item.category!=='Proteções')return '';
 const base=planProtectionPurchase(item,[],catalogIsolationType);
 if(!base)return '';
 const selected=catalogProtectionMods.filter(id=>PROTECTION_MODS.some(m=>m.id===id));
 const preview=planProtectionPurchase(item,selected,catalogIsolationType);
 const valid=preview||base;
 const detail=protectionCardDetails(valid);
 const total=Number(valid.cost)||0;
 return `<div class="op-catalog-protection"><div class="op-catalog-protection-head"><strong>Modificações na compra (opcional)</strong><small>Você também pode comprar outras modificações depois, no inventário.</small></div>
 ${PROTECTION_MODS.filter(m=>canAddProtectionMod(base,m.id)).map(m=>{
   const checked=selected.includes(m.id);
   const allowed=checked||Boolean(planProtectionPurchase(item,[...selected,m.id],catalogIsolationType));
   return `<label class="op-catalog-protection-option ${allowed?'':'unavailable'}"><input type="checkbox" data-catalog-protection-mod="${esc(m.id)}" ${checked?'checked':''} ${allowed?'':'disabled'}/><span><b>${esc(m.name)} <em>+${m.cost} PC</em></b><small>${esc(m.effect)}</small></span></label>`;
 }).join('')}
 ${selected.includes('isolante')?`<label class="op-catalog-isolation">Isolante — tipo de dano<select data-catalog-isolation><option ${catalogIsolationType==='Fogo'?'selected':''}>Fogo</option><option ${catalogIsolationType==='Frio'?'selected':''}>Frio</option><option ${catalogIsolationType==='Elétrico'?'selected':''}>Elétrico</option></select></label>`:''}
 <div class="op-catalog-protection-summary"><span>Proteção-base: ${fmtCost(item.cost)} PC</span><span>Modificações: ${fmtCost(total-(Number(item.cost)||0))} PC</span><strong>Total: ${fmtCost(total)} PC · ${fmtLoad(valid.load)} carga</strong>${detail.kind==='armor'?`<span>${esc(detail.primaryValue)} Pontos de Armadura · 10 dano por ponto</span>`:''}</div></div>`;
}
function renderGear(c){
 if(c.ruleset!=='vulcan')return renderLegacyGear(c);
 const d=derive(c);
 const catalog=EQUIPMENT_CATALOG.filter(i=>catalogCategory==='Todos'||i.category===catalogCategory);
 const catalogItem=catalog.find(i=>i.id===catalogSelected)||catalog[0];
 return `<div class="stack"><section class="panel"><div class="panel-header"><div><span class="kicker">EQUIPAMENTO · VULCAN V6</span><h2>Inventário e Pontos de Compra</h2></div>${tag(d.patamar)}</div>
 <div class="vulcan-economy-grid">${numfld('Nível de Riqueza (NR)','economy.wealthLevel',c.economy.wealthLevel,1,100)}${numfld('PC disponíveis','economy.pcCurrent',c.economy.pcCurrent,0,99999)}${numfld('Bônus de espaços','economy.slotsBonus',c.economy.slotsBonus,0,1000)}${fld('Proficiências','economy.proficiencies',c.economy.proficiencies)}</div>
 <div class="vulcan-stats"><div><span>Espaços usados</span><strong class="${d.overloaded?'overloaded':''}">${String(d.usedSlots).replace('.',',')} / ${d.inventoryCapacity}</strong></div><div><span>PC sugeridos na criação</span><strong>${c.economy.wealthLevel*5} PC</strong></div><div><span>Patamar</span><strong>${d.patamar} (NR sugerido: ${d.wealthSuggested})</strong></div></div>
 <div class="vulcan-toolbar"><button class="btn quiet" data-action="suggest-wealth">Aplicar NR sugerido</button><button class="btn quiet" data-action="suggest-pc">Definir PC inicial = NR × 5</button></div>
 ${d.overloaded?'<p class="warning">Carga acima da capacidade. O homebrew indica condição Fraco quando os espaços excedem o limite.</p>':''}
 <p class="hint">Pontos de Compra são editáveis. Comprar no catálogo desconta PC; adicionar sem comprar não desconta. Evoluir de nível durante a campanha não gera PC automaticamente. Itens com carga “—” ou “*” estão indeterminados no PDF e não entram na soma até serem definidos.</p></section>
 ${renderWeaponCreator()}
 <section class="panel"><div class="panel-header"><div><span class="kicker">CATÁLOGO E REGRAS DA MESA</span><h2>Equipamentos e proteções</h2></div><span class="tag soft">${EQUIPMENT_CATALOG.length} itens</span></div>
 <div class="vulcan-catalog-controls"><label class="input-group"><span>Categoria</span><select data-catalog-category><option value="Todos">Todas</option>${EQUIPMENT_CATEGORIES.map(cat=>`<option value="${esc(cat)}" ${cat===catalogCategory?'selected':''}>${esc(cat)}</option>`).join('')}</select></label>
 <label class="input-group"><span>Item</span><select data-catalog-item>${catalog.map(i=>`<option value="${esc(i.id)}" ${catalogItem?.id===i.id?'selected':''}>${esc(i.name)} · PC ${fmtCost(i.cost)} · ${fmtLoad(i.load)} esp.</option>`).join('')}</select></label></div>
 ${catalogItem?`<div class="vulcan-catalog-detail"><strong>${esc(catalogItem.name)}</strong> · PC ${fmtCost(catalogItem.cost)} · ${fmtLoad(catalogItem.load)} esp. · ${catalogItem.origin==='mesa'?'regra da mesa':`pág. ${catalogItem.sourcePage}`}${catalogItem.origin==='mesa'?`<p>${esc(catalogItem.description)}</p><p class="protection-mechanics"><strong>Regra:</strong> ${esc(catalogItem.effect)}</p>`:`<p>${esc(VULCAN_ITEM_EFFECTS[catalogItem.name]||'Descrição ainda não encontrada no PDF. Consulte a página indicada.')}</p>`}</div>`:''}
 ${renderProtectionPurchaseOptions(catalogItem)}
 <div class="vulcan-toolbar"><button class="btn primary" data-action="catalog-add">+ Adicionar ao inventário</button><button class="btn quiet" data-action="catalog-buy">Comprar usando PC</button><button class="btn quiet" data-action="add-gear">+ Item personalizado</button></div>
 <p class="hint">Itens gerais do PDF Vulcan e equipamentos aprovados pela mesa. Proteções para o tronco não devem ser sobrepostas. Escudos exigem empunhadura. Pontos de Armadura são gastos manualmente: cada ponto absorve até 10 de dano; ao gastar o último, a proteção se perde. Carga e PC são calculados no inventário. Potes têm quatro aplicações manuais.</p></section>
 <section class="panel"><div class="panel-header"><div><span class="kicker">MOCHILA</span><h2>Equipamentos de ${esc(c.identity.name||'personagem')}</h2></div>${tag(`${c.gear.length} registros`)}</div>
 ${c.gear.length?`<div class="vulcan-gear-list">${c.gear.map(item=>item.consumable?renderConsumableCard(item):item.weapon?renderWeaponCard(item):item.category==='Proteções'&&(item.protectionSlot||getVulcanItem(item.sourceId)?.slot)?renderProtectionCard(item):renderGeneralItemCard(item)).join('')}</div>`:'<div class="empty-state"><strong>Inventário vazio</strong><p>Escolha um item no catálogo ou cadastre um item próprio.</p></div>'}</section></div>`;
}
function renderNotes(c){return `<div class="stack"><section class="panel"><div class="panel-header"><div><span class="kicker">ANTECEDENTES</span><h2>História do personagem</h2></div></div>${textarea('História, motivações e conexões','history',c.history,8)}</section><section class="panel"><div class="panel-header"><div><span class="kicker">CAMPANHA</span><h2>Anotações e condições</h2></div></div>${textarea('Condições, ferimentos e efeitos ativos','conditions',c.conditions,4)}${textarea('Anotações livres','notes',c.notes,8)}</section></div>`;}
function updateByPath(obj,path,value){const parts=path.split('.');let next=obj;for(let i=0;i<parts.length-1;i++){if(!next[parts[i]])return;next=next[parts[i]];}const key=parts.at(-1);next[key]=value;}
function castInput(input){if(input.dataset.kind==='gear'&&['cost','load'].includes(input.dataset.prop)){const v=input.value.trim();return v===''?null:Math.min(999,Math.max(0,Math.round((Number(v)||0)*100)/100));}if(input.type==='number')return clampInt(input.value,Number(input.min||0),Number(input.max||9999),0);if(input.tagName==='SELECT'&&/^\d+$/.test(input.value))return Number(input.value);return input.value;}
function editInput(input){
 const c=current();const v=castInput(input);
 if(input.dataset.bind)updateByPath(c,input.dataset.bind,v);
 else if(input.dataset.kind){const prop=input.dataset.prop;const id=input.dataset.itemId;const list=input.dataset.kind==='skill'?c.skills:input.dataset.kind==='gear'?c.gear:input.dataset.kind==='relation'?c.relationEntries:c.customAbilities;
 const item=list.find(x=>x.id===id);if(item&&['name','attribute','die','notes','description','quantity','specialty','cost','load','color'].includes(prop))item[prop]=v;
 }else return;
 c.updatedAt=new Date().toISOString();
 if(input.dataset.bind==='identity.name'){const h=root.querySelector('.case-sheet-name');if(h){if(h.tagName==='INPUT'||h.tagName==='TEXTAREA')h.value=String(v);else h.textContent=String(v)||'Agente sem nome';}const label=root.querySelector('.character-item.selected .char-text strong');if(label)label.textContent=String(v)||'Sem nome';}
 queueSave();
}
function exportJson(all){
 save();const data=makeExport(all?characters:[current()],folders);const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
 const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=all?'fichas-op2-backup.json':`ficha-op2-${current().identity.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').slice(0,40)||'agente'}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);toast('Backup JSON exportado.');
}
function roll(die,label){
 const array=new Uint32Array(1);let n;if(crypto?.getRandomValues){crypto.getRandomValues(array);n=1+array[0]%die;}else n=1+Math.floor(Math.random()*die);
 lastRoll=`${label}: d${die} → ${n}`;for(const id of ['roll-display','op-last-roll']){const display=document.getElementById(id);if(display)display.textContent=lastRoll;}toast(`🎲 ${lastRoll} (rolagem local)`);
}
root.addEventListener('input',e=>{if(e.target.matches('.op-relation-description textarea'))resizeRelationDescription(e.target);if(e.target.matches('[data-weapon-name]')){weaponCustomName=e.target.value;const preview=root.querySelector('[data-weapon-preview-name]');if(preview)preview.textContent=weaponCustomName||'Arma personalizada';return;}if(e.target.matches('[data-crop]')&&avatarCrop){avatarCrop[e.target.dataset.crop]=Number(e.target.value);drawAvatarCrop();return;}const input=e.target.closest('input[data-bind],textarea[data-bind],select[data-bind],input[data-kind],textarea[data-kind],select[data-kind]');if(input&&input.tagName!=='SELECT')editInput(input);});
root.addEventListener('change',e=>{
 const el=e.target;
 if(el.matches('[data-move-folder]')){current().folder=el.value;queueSave();render();return;}
 if(el.matches('[data-weapon-family]')){weaponFamily=el.value;weaponModSelection={};if(weaponFamily==='disparo'){weaponHands='2';weaponAmmoType='Flechas';}else weaponAmmoType='';render();return;}
 if(el.matches('[data-weapon-damage-type]')){weaponDamageType=el.value;weaponModSelection={};render();return;}
 if(el.matches('[data-ammo-modification]')){ammoModification=el.value;render();return;}
 if(el.matches('[data-prep-modification]')){prepModification=el.value;render();return;}
 if(el.matches('[data-diligente-skill]')){
  const c=current();if(c.occupation!=='diligente')return;
  const skill=c.skills.find(x=>x.id===el.value);if(!skill)return;
  if(skill.die<6&&derive(c).skillLeft<1){toast('Pontos de treinamento insuficientes para Diligente.',true);render();return;}
  c.vocationSkillChoice=skill.id;if(skill.die<6)skill.die=6;queueSave();render();toast('Perícia escolhida e requisito de Diligente preparado.');return;
 }
 if(el.matches('[data-weapon-proficiency]')){weaponProficiency=el.value;weaponModSelection={};if(weaponProficiency!=='Improvisada'&&weaponFamily==='disparo')weaponHands='2';if(weaponAmmoType&&!weaponAmmoChoices(weaponFamily,weaponProficiency,weaponHands).includes(weaponAmmoType))weaponAmmoType='';render();return;}
 if(el.matches('[data-weapon-hands]')){weaponHands=el.value;if(weaponAmmoType&&!weaponAmmoChoices(weaponFamily,weaponProficiency,weaponHands).includes(weaponAmmoType))weaponAmmoType='';render();return;}
 if(el.matches('[data-weapon-attack-kind]')){weaponAttackKind=el.value;render();return;}
 if(el.matches('[data-weapon-mod]')){const id=el.dataset.weaponMod,stage=Number(el.dataset.modStage)||1;const previous=Number(weaponModSelection[id])||0;const next=el.checked?stage:(stage===1?0:Math.min(previous,1));if(next)weaponModSelection[id]=next;else delete weaponModSelection[id];render();return;}
 if(el.matches('[data-weapon-ammo-type]')){weaponAmmoType=el.value;if(weaponAmmoType==='Foguetes')delete weaponModSelection.calibre_grosso;render();return;}
 if(el.matches('[data-ammo-type]')){ammoType=el.value;if(!['Balas','Flechas'].includes(ammoType))ammoModification='comum';if(ammoType==='Balas'&&!WEAPON_AMMO_CALIBRES.includes(ammoCalibre))ammoCalibre='Curto';render();return;}
 if(el.matches('[data-ammo-calibre]')){ammoCalibre=el.value;render();return;}
 if(el.matches('[data-catalog-category]')){catalogCategory=el.value;catalogSelected='';catalogProtectionMods=[];catalogIsolationType='Fogo';render();return;}
 if(el.matches('[data-catalog-item]')){catalogSelected=el.value;catalogProtectionMods=[];catalogIsolationType='Fogo';render();return;}
 if(el.matches('[data-catalog-isolation]')){catalogIsolationType=el.value;render();return;}
 if(el.matches('[data-catalog-protection-mod]')){
   const id=el.dataset.catalogProtectionMod;
   const selected=root.querySelector('[data-catalog-item]')?.value;
   const reference=getVulcanItem(selected);
   const tentative=el.checked?[...catalogProtectionMods,id]:catalogProtectionMods.filter(x=>x!==id);
   if(!planProtectionPurchase(reference,tentative,catalogIsolationType))toast('Essa modificação é incompatível com a seleção atual.',true);
   else catalogProtectionMods=tentative;
   render();return;
 }
 if(el.matches('[data-vulcan-talent]')){const c=current();const id=el.dataset.vulcanTalent;
   if(el.checked&&!c.vulcanTalents.includes(id))c.vulcanTalents.push(id);
   if(!el.checked){c.vulcanTalents=c.vulcanTalents.filter(v=>v!==id);c.vulcanUpgrades=c.vulcanUpgrades.filter(v=>v!==id);}
   queueSave();render();return;}
 if(el.matches('[data-upgrade]')){const c=current();const id=el.dataset.upgrade;
   if(el.checked&&!c.vulcanUpgrades.includes(id))c.vulcanUpgrades.push(id);
   if(!el.checked)c.vulcanUpgrades=c.vulcanUpgrades.filter(v=>v!==id);
   queueSave();render();return;}
 if(el.matches('[data-ability]')){const c=current();const id=el.dataset.ability;if(el.checked&&!c.chosenAbilities.includes(id))c.chosenAbilities.push(id);if(!el.checked)c.chosenAbilities=c.chosenAbilities.filter(x=>x!==id);queueSave();render();return;}
 if(el.matches('[data-bind],[data-kind]')){
  if(el.dataset.bind==='ruleset'&&el.value!==current().ruleset){
    if(!confirm('Trocar a base de regras recalculará os valores sugeridos de atributos e perícias. Seus campos, itens e backups serão preservados. Continuar?')){render();return;}
    current().occupation='';
  }
  if(el.dataset.bind==='occupation'){
   const c=current(),v=getVulcanVocation(el.value);
   if(v&&v.skill&&v.skill!=='escolha'){
    const skill=c.skills.find(x=>x.id===v.skill);
    if(skill&&skill.die<6&&derive(c).skillLeft<1){toast('Sem ponto livre de treinamento para o requisito da vocação.',true);render();return;}
    if(skill&&skill.die<6)skill.die=6;
    if(skill&&v.specialty)skill.specialty=v.specialty;
   }
   if(v?.skill==='escolha')c.vocationSkillChoice='';
   c.retiredVocation='';
  }
  editInput(el);if(el.dataset.bind==='level'){queueMicrotask(render);return;}if(el.tagName==='SELECT'||el.dataset.bind==='vocationAnimalName'||el.dataset.kind==='gear'&&['quantity','cost','load'].includes(el.dataset.prop)||el.dataset.bind?.startsWith('economy.')||el.dataset.bind?.startsWith('resources.'))render();}

});
root.addEventListener('keydown',e=>{
 if(!folderDialog)return;
 if(e.key==='Escape'){e.preventDefault();folderDialog=null;render();return;}
 if(e.key==='Enter'&&e.target.matches('[data-folder-name]')){e.preventDefault();submitFolderDialog();return;}
 if(e.key==='Tab'){
  const dialog=root.querySelector('.folder-modal');if(!dialog)return;
  const items=[...dialog.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled])')];
  if(!items.length)return;
  if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1).focus();}
  else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus();}
 }
});
root.addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button)return;
 if(button.dataset.tab){if(!editingSheet)return;activeTab=button.dataset.tab;render();return;}
 if(button.dataset.character){currentId=button.dataset.character;activeTab='resumo';editingSheet=false;sheetSide='front';save();render();return;}
 if(button.dataset.rollAttr){const c=current();const die=c.attributes[button.dataset.rollAttr];roll(die,button.dataset.rollAttr);return;}
 if(button.dataset.rollSkill){
  const c=current(),s=c.skills.find(x=>x.id===button.dataset.rollSkill);
  if(s){
    // Cada componente da rolagem é um dado independente. Soma-se o resultado, não as faces.
    const random=()=>{if(crypto?.getRandomValues){const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]/4294967296;}return Math.random();};
    const r=rollSkillTest(s,c.attributes,random);
    lastRoll=`${skillLabel(s)} (${r.notation}): ${r.skillResult} + ${r.attributeResult} = ${r.total}`;
    for(const id of ['roll-display','op-last-roll']){const display=document.getElementById(id);if(display)display.textContent=lastRoll;}
    toast(`🎲 ${lastRoll} (rolagem local)`);
  }
  return;
 }
 if(button.dataset.pip){
  const c=current();const key=button.dataset.pip==='pv'?'pvCurrent':button.dataset.pip==='pd'?'pdCurrent':button.dataset.pip==='analise'?'analise':'impeto';
  const next=Number(button.dataset.value);
  c.resources[key]=Number(c.resources[key])===next?Math.max(0,next-1):next;
  queueSave();render();return;
 }
 const action=button.dataset.action;if(!action)return;
 const c=current();const id=button.dataset.id;
 if(action==='flip-sheet'){sheetSide=sheetSide==='front'?'back':'front';editingSheet=false;activeTab='resumo';render();return;}
 if(action==='relation-add'){if(c.relationEntries.length>=150)return toast('Limite de 150 relações por ficha.',true);c.relationEntries.push({id:makeId(),name:'',color:'profile',rating:0,description:''});queueSave();render();return;}
 if(action==='relation-rating'){const r=c.relationEntries.find(x=>x.id===id);if(!r)return;const n=clampInt(button.dataset.value,1,5,1);r.rating=r.rating===n?0:n;queueSave();render();return;}
 if(action==='relation-remove'){const r=c.relationEntries.find(x=>x.id===id);if(!r)return;if(!confirm(`Excluir a relação com "${r.name||'esta pessoa'}"?`))return;c.relationEntries=c.relationEntries.filter(x=>x.id!==id);queueSave();render();return;}
 if(action==='relation-up'||action==='relation-down'){const i=c.relationEntries.findIndex(x=>x.id===id),j=i+(action==='relation-up'?-1:1);if(i<0||j<0||j>=c.relationEntries.length)return;[c.relationEntries[i],c.relationEntries[j]]=[c.relationEntries[j],c.relationEntries[i]];queueSave();render();return;}
 if(action==='toggle-edit'){editingSheet=!editingSheet;activeTab='resumo';render();return;}
 if(action==='add-folder'){openFolderDialog('create');return;}
 if(action==='sub-folder'){openFolderDialog('create','',button.dataset.folder||'');return;}
 if(action==='folder-toggle'){const f=folders.find(x=>x.id===button.dataset.folder);if(f){f.collapsed=!f.collapsed;save();render();}return;}
 if(action==='rename-folder'){const f=button.dataset.folder||'';if(folders.some(x=>x.id===f))openFolderDialog('rename',f);return;}
 if(action==='move-folder'){const f=button.dataset.folder||'';if(folders.some(x=>x.id===f))openFolderDialog('move',f);return;}
 if(action==='delete-folder'){const f=button.dataset.folder||'';if(folders.some(x=>x.id===f))openFolderDialog('delete',f);return;}
 if(action==='folder-close'){folderDialog=null;render();return;}
 if(action==='folder-submit'){submitFolderDialog();return;}
 if(action==='avatar-edit'){openAvatarCrop();return;}
 if(action==='crop-cancel'){avatarCrop=null;render();return;}
 if(action==='crop-save'){
  if(!avatarCrop)return;
  try{drawAvatarCrop();const canvas=document.getElementById('avatar-crop-canvas');const png=canvas.toDataURL('image/webp',.83);
    const char=characters.find(x=>x.id===avatarCrop.id);if(char){char.identity.avatar=png;char.updatedAt=new Date().toISOString();}
    avatarCrop=null;save();render();toast('Miniatura quadrada salva!');}
  catch(err){console.error(err);toast('Não consegui salvar o recorte desta imagem.',true);}return;
 }
 if(action==='new'){const next=makeCharacter('Novo agente','vulcan');characters.unshift(next);currentId=next.id;activeTab='resumo';editingSheet=false;sheetSide='front';save();render();toast('Ficha criada!');}
 if(action==='duplicate'){const next=normalizeCharacter(c);next.id=makeId();next.identity.name=(next.identity.name||'Agente')+' (cópia)';characters.unshift(next);currentId=next.id;editingSheet=false;sheetSide='front';save();render();toast('Ficha duplicada.');}
 if(action==='delete'){if(!confirm(`Excluir a ficha "${c.identity.name}" deste navegador?\n\nFaça um backup JSON antes se quiser preservá-la.`))return;characters=characters.filter(x=>x.id!==c.id);if(!characters.length)characters.push(makeCharacter());currentId=characters[0].id;activeTab='resumo';editingSheet=false;sheetSide='front';save();render();toast('Ficha excluída deste navegador.');}
 if(action==='import')importFile.click();
 if(action==='portrait-upload'){document.getElementById('portrait-file')?.click();}
 if(action==='export-all')exportJson(true);
 if(action==='export-current')exportJson(false);
 if(action==='reset-current'){c.resources.pvCurrent=derive(c).pvMax;c.resources.pdCurrent=derive(c).pdMax;queueSave();render();}
 if(action==='add-gear'){c.gear.push({id:makeId(),name:'',quantity:1,notes:'',cost:0,load:0,category:'Livre',sourceId:''});queueSave();render();}
 if(action==='remove-gear'){c.gear=c.gear.filter(x=>x.id!==id);queueSave();render();}
 if(action==='train-vocation'){
  const v=getVulcanVocation(c.occupation);if(!v||!v.skill)return;
  if(v.skill==='escolha')return toast('Escolha a perícia de Diligente no seletor.',true);
  const skill=c.skills.find(s=>s.id===v.skill);if(!skill)return;
  if(skill.die<6&&derive(c).skillLeft<1)return toast('Pontos de treinamento insuficientes.',true);
  if(skill.die<6)skill.die=6;if(v.specialty)skill.specialty=v.specialty;
  queueSave();render();toast('Perícia requerida pela vocação preparada (contabilizada no treinamento).');
 }
 if(action==='suggest-wealth'){
  c.economy.wealthLevel=derive(c).wealthSuggested;queueSave();render();toast('NR ajustado. PC atuais preservados.');
 }
 if(action==='suggest-pc'){
  if(!confirm('Definir os PC atuais para NR × 5? Isso substitui o saldo atual.'))return;
  c.economy.pcCurrent=c.economy.wealthLevel*5;queueSave();render();toast('Pontos de Compra iniciais aplicados.');
 }
 if(action==='catalog-add'||action==='catalog-buy'){
  const selected=root.querySelector('[data-catalog-item]')?.value;
  const item=getVulcanItem(selected);if(!item)return toast('Selecione um item do catálogo.',true);
  const protection=item.category==='Proteções'?planProtectionPurchase(item,catalogProtectionMods,catalogIsolationType,makeId()):null;
  if(item.category==='Proteções'&&!protection)return toast('Verifique a compatibilidade das modificações.',true);
  const totalCost=protection?protection.cost:item.cost;
  if(action==='catalog-buy'){
    if(item.cost==null)return toast('Este item tem custo variável; ajuste os PC manualmente.',true);
    if(c.economy.pcCurrent<totalCost)return toast('PC insuficientes para comprar este item com suas modificações.',true);
    c.economy.pcCurrent-=totalCost;
  }
  if(protection)c.gear.push(protection);
  else addCatalogEquipment(c.gear,item,makeId());
  // A seleção é temporária; cada compra cria sua própria proteção individual.
  catalogProtectionMods=[];catalogIsolationType='Fogo';
  queueSave();render();toast(action==='catalog-buy'?`Comprado: ${item.name} (${totalCost} PC).`:`Adicionado: ${item.name}.`);
 }

 if(action==='ammo-prep-toggle'){ammoPreparationOpen=!ammoPreparationOpen;render();return;}
 if(action==='weapon-add'||action==='weapon-buy'){
  const configured=currentWeaponConfig();
  if(!configured)return toast('Escolha uma combinação válida de arma.',true);
  const {weapon,stats,totalCost}=configured;
  const name=String(weaponCustomName||'').trim();if(!name)return toast('Informe o nome da arma.',true);
  if(action==='weapon-buy'&&c.economy.pcCurrent<totalCost)return toast('PC insuficientes para comprar esta arma modificada.',true);
  if(action==='weapon-buy')c.economy.pcCurrent-=totalCost;
  weapon.ammoType=weapon.proficiency==='Improvisada'?'':weaponAmmoType||'';
  const note=weaponModDescription(weapon);
  c.gear.push({id:makeId(),name:name.slice(0,120),quantity:1,notes:note.slice(0,2000),sourceId:'',category:'Armas',cost:totalCost,load:stats.load,weapon});
  queueSave();render();toast(action==='weapon-buy'?`Arma comprada: ${name} (${totalCost} PC).`:`Arma adicionada: ${name}.`);
 }
 if(action==='ammo-add'||action==='ammo-buy'){
  const pack=ammoPack({type:ammoType,calibre:ammoCalibre,modification:ammoModification});if(!pack)return toast('Tipo de munição inválido.',true);
  if(action==='ammo-buy'&&c.economy.pcCurrent<pack.cost)return toast('PC insuficientes para a munição.',true);
  if(action==='ammo-buy')c.economy.pcCurrent-=pack.cost;
  const existing=c.gear.find(g=>g.ammo&&g.ammo.type===pack.type&&g.ammo.calibre===pack.calibre&&g.ammo.modification===pack.modification);
  if(existing)addAmmoPack(existing,pack);
  else c.gear.push(createAmmoEntry(pack,makeId()));
  queueSave();render();toast(action==='ammo-buy'?`Munição comprada: ${pack.name}.`:`Munição adicionada: ${pack.name}.`);
 }
 if(action==='rocket-reload'||action==='rocket-fire'){
  const gun=c.gear.find(g=>g.id===id);
  if(!gun?.weapon||gun.weapon.ammoType!=='Foguetes'||!weaponStats(gun.weapon)?.rocket)return;
  if(action==='rocket-fire'){
   if(gun.weapon.rocketLoaded!==true)return;
   gun.weapon.rocketLoaded=false;queueSave();render();toast('Foguete disparado. Recarregue (uma ação) antes do próximo ataque.');return;
  }
  if(gun.weapon.rocketLoaded===true)return;
  const reserve=c.gear.find(g=>g.ammo?.type==='Foguetes'&&g.ammo.remaining>0);
  if(!reserve)return toast('Sem foguetes disponíveis nas reservas.',true);
  changeAmmo(reserve,-1);gun.weapon.rocketLoaded=true;queueSave();render();toast('Foguete carregado: 1 munição consumida da reserva e uma ação de recarga necessária.');return;
 }
 if(action==='weapon-card-toggle'){if(expandedWeaponCards.has(id)){expandedWeaponCards.delete(id);editingWeaponCards.delete(id);}else expandedWeaponCards.add(id);render();return;}
 if(action==='weapon-card-edit'){expandedWeaponCards.add(id);if(editingWeaponCards.has(id))editingWeaponCards.delete(id);else editingWeaponCards.add(id);render();return;}
 if(action==='protection-card-toggle'){if(expandedProtectionCards.has(id)){expandedProtectionCards.delete(id);editingProtectionCards.delete(id);}else expandedProtectionCards.add(id);render();return;}
 if(action==='protection-card-edit'){expandedProtectionCards.add(id);if(editingProtectionCards.has(id))editingProtectionCards.delete(id);else editingProtectionCards.add(id);render();return;}
 if(action==='protection-equip-toggle'){
  const item=c.gear.find(x=>x.id===id);
  if(!item)return;
  const equip=!isProtectionEquipped(item);
  const result=setProtectionEquipped(c.gear,id,equip);
  if(!result.ok)return toast('Esta proteção não pode ser vestida (verifique os Pontos de Armadura).',true);
  queueSave();render();
  toast(equip?(result.unequipped.length?`${item.name} em uso. Guardados automaticamente: ${result.unequipped.join(', ')}.`:`${item.name} em uso.`):`${item.name} guardado.`);
  return;
 }
 if(action==='general-card-toggle'){if(expandedGeneralCards.has(id)){expandedGeneralCards.delete(id);editingGeneralCards.delete(id);}else expandedGeneralCards.add(id);render();return;}
 if(action==='general-card-edit'){expandedGeneralCards.add(id);if(editingGeneralCards.has(id))editingGeneralCards.delete(id);else editingGeneralCards.add(id);render();return;}

 if(action==='armor-point-spend'||action==='armor-point-correct'){
   const item=c.gear.find(x=>x.id===id);
   if(!item)return;
   if(action==='armor-point-correct'){
     if(correctArmorPoint(item)){queueSave();render();}return;
   }
   const state=protectionCardDetails(item).armorPoints;
   if(!state||state.current<1)return;
   if(state.current===1&&!confirm(`Gastar o último ponto de Armadura de "${item.name}"? A proteção será inutilizada e removida do inventário. Esta ação não devolve PC.`))return;
   const result=spendArmorPoint(item);
   if(result.destroyed){c.gear=c.gear.filter(x=>x.id!==id);expandedProtectionCards.delete(id);editingProtectionCards.delete(id);toast(`${item.name} inutilizado: último ponto de Armadura gasto.`);}
   if(result.ok){queueSave();render();}return;
 }
 if(action==='consumable-toggle'){if(expandedConsumables.has(id))expandedConsumables.delete(id);else expandedConsumables.add(id);render();return;}
 if(action==='ammo-change'||action==='charges-change'){
  const item=c.gear.find(g=>g.id===id),delta=Number(button.dataset.delta)||0;
  const changed=action==='ammo-change'?changeAmmo(item,delta):changeEquipmentUses(item,delta);
  if(changed){queueSave();render();}return;
 }
 if(action==='arrow-prepare'){
  const result=prepareArrow(c.gear,'Único',prepModification,makeId());
  if(!result.ok)return toast(result.reason,true);
  queueSave();render();toast(`Preparada: ${result.name}.`);return;
 }
 if(action==='weapon-mod-buy'||action==='protection-mod-buy'){
  const item=c.gear.find(g=>g.id===id);if(!item)return;
  const modSel=[...root.querySelectorAll('[data-mod-for]')].find(el=>el.dataset.modFor===id);
  const modId=modSel?.value;
  const mod=action==='weapon-mod-buy'?WEAPON_MODS.find(m=>m.id===modId):PROTECTION_MODS.find(m=>m.id===modId);
  if(!mod)return toast('Nenhuma modificação compatível.',true);
  if(c.economy.pcCurrent<mod.cost)return toast('PC insuficientes para a modificação.',true);
  const iso=[...root.querySelectorAll('[data-isolation-for]')].find(el=>el.dataset.isolationFor===id)?.value||'Fogo';
  const success=action==='weapon-mod-buy'?addWeaponMod(item,mod.id):applyProtectionMod(item,mod.id,iso);
  if(!success)return toast('Modificação incompatível com o equipamento.',true);
  if(action==='protection-mod-buy'){item.cost=(Number(item.cost)||0)+mod.cost;/* As descrições ficam no painel de modificações, sem duplicar as observações pessoais. */}
  c.economy.pcCurrent-=mod.cost;queueSave();render();toast(`Modificação ${mod.name} adquirida por ${mod.cost} PC.`);return;
 }
 if(action==='add-custom-ability'){c.customAbilities.push({id:makeId(),name:'',description:''});queueSave();render();}
 if(action==='remove-custom-ability'){c.customAbilities=c.customAbilities.filter(x=>x.id!==id);queueSave();render();}
});
document.getElementById('portrait-file').addEventListener('change',async e=>{
 const file=e.target.files?.[0];if(!file)return;
 try{
  if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw new Error('Selecione uma imagem JPG, PNG ou WebP.');
  if(file.size>8_000_000)throw new Error('Imagem muito grande (máximo 8 MB).');
  const img=await createImageBitmap(file);
  const max=640,scale=Math.min(1,max/Math.max(img.width,img.height));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
  const ctx=canvas.getContext('2d');
  // PNG/WebP mantêm o canal alpha: não preencha o canvas com uma cor sólida.
  // JPG não tem transparência e pode ser comprimido como JPEG.
  const keepAlpha=file.type==='image/png'||file.type==='image/webp';
  if(!keepAlpha){ctx.fillStyle='#090a0c';ctx.fillRect(0,0,canvas.width,canvas.height);}
  ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close?.();
  const format=keepAlpha?'image/webp':'image/jpeg';
  let url=canvas.toDataURL(format,.80);
  if(url.length>230000)url=canvas.toDataURL(format,.60);
  if(url.length>285000){
    const small=document.createElement('canvas');const factor=.7;
    small.width=Math.max(1,Math.round(canvas.width*factor));small.height=Math.max(1,Math.round(canvas.height*factor));
    small.getContext('2d').drawImage(canvas,0,0,small.width,small.height);
    url=small.toDataURL(format,.60);
  }
  if(url.length>290000)throw new Error('Não consegui compactar o retrato. Tente uma imagem menor.');
  current().identity.portrait=url;current().identity.avatar='';current().updatedAt=new Date().toISOString();save();render();openAvatarCrop();toast('Retrato salvo. Escolha o enquadramento quadrado da miniatura.');
 }catch(err){console.error(err);toast(err.message||'Falha ao adicionar retrato.',true);}finally{e.target.value='';}
});
importFile.addEventListener('change',async()=>{
 const file=importFile.files?.[0];if(!file)return;
 try{
  if(file.size>2_000_000)throw new Error('Arquivo muito grande para este protótipo (limite: 2 MB).');
  const content=JSON.parse(await file.text());
  if(content.format!=='ficha-op2-comunidade')throw new Error('Importe um JSON exportado por esta extensão. A importação de fichas de playtest de outros programas ainda não foi implementada.');
  const incoming=parseCollection(content);importFolderCollection(folders,content.folders,incoming);for(const char of incoming){char.id=makeId();characters.push(char);}currentId=incoming.length?characters.at(-incoming.length).id:currentId;activeTab='resumo';editingSheet=false;sheetSide='front';save();render();toast(`${incoming.length} ficha(s) importada(s).`);
 }catch(err){toast(err.message||'Falha ao importar JSON.',true);}finally{importFile.value='';}
});
root.addEventListener('dragstart',e=>{
 const folder=e.target.closest('[data-drag-folder]');
 const char=e.target.closest('[data-drag-character]');
 if(folder){dragging={type:'folder',id:folder.dataset.dragFolder};}
 else if(char){dragging={type:'character',id:char.dataset.dragCharacter};}
 else return;
 if(e.dataTransfer){e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',`${dragging.type}:${dragging.id}`);}
});
root.addEventListener('dragover',e=>{
 const node=e.target.closest('[data-drop-folder]');
 if(!node||!dragging)return;
 const destination=node.dataset.dropFolder;
 if(dragging.type==='folder'&&!canMoveFolder(folders,dragging.id,destination))return;
 e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='move';node.classList.add('folder-drag-over');
});
root.addEventListener('dragleave',e=>{
 const node=e.target.closest('[data-drop-folder]');
 if(node&&!node.contains(e.relatedTarget))node.classList.remove('folder-drag-over');
});
root.addEventListener('drop',e=>{
 const node=e.target.closest('[data-drop-folder]');
 root.querySelectorAll('.folder-drag-over').forEach(n=>n.classList.remove('folder-drag-over'));
 if(!node||!dragging)return;
 e.preventDefault();applyDrop(node.dataset.dropFolder||'');
});
root.addEventListener('dragend',()=>{dragging=null;root.querySelectorAll('.folder-drag-over').forEach(n=>n.classList.remove('folder-drag-over'));});
window.addEventListener('beforeunload' ,()=>{clearTimeout(saveTimer);save();});
tryLoad();render();save();
