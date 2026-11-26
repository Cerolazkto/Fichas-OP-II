/** Organização das fichas em pastas com IDs estáveis e hierarquia.
 * Backups de versões anteriores usavam apenas um array de nomes.
 * Esta camada migra ambos os formatos sem perder a pasta de cada ficha.
 */
export const FOLDER_LIMIT=200;
export const FOLDER_COLORS=['#D8AE6C','#5C9FCD','#7DC7A8','#B68CD9','#D7887B','#8993D0','#D4D4D4','#E9A66F'];
const nameOf=value=>String(value??'').trim().slice(0,60);
const idOf=value=>typeof value==='string'?value.slice(0,100):'';
const colorOf=value=>/^#[0-9a-fA-F]{6}$/.test(value||'')?value.toUpperCase():FOLDER_COLORS[0];
const genId=()=>typeof crypto!=='undefined'&&typeof crypto.randomUUID==='function'?crypto.randomUUID():`folder_${Math.random().toString(36).slice(2)}_${Date.now()}`;

export function normalizeFolderCollection(raw, characters=[]) {
 const folders=[];
 const byOldId=new Map();
 const byLegacyName=new Map();
 const used=new Set();
 const pending=[];
 for(const item of Array.isArray(raw)?raw.slice(0,FOLDER_LIMIT):[]){
  const legacy=typeof item==='string';
  const name=nameOf(legacy?item:item?.name);
  if(!name)continue;
  const sourceId=idOf(legacy?'':item?.id);
  let id=sourceId||genId();
  if(used.has(id))id=genId();
  used.add(id);
  const entry={id,name,parentId:'',color:colorOf(legacy?'':item?.color),collapsed:!legacy&&item?.collapsed===true};
  folders.push(entry);
  if(sourceId&&!byOldId.has(sourceId))byOldId.set(sourceId,id);
  if(!byLegacyName.has(name))byLegacyName.set(name,id);
  pending.push({entry,oldParent:idOf(legacy?'':item?.parentId)});
 }
 for(const {entry,oldParent} of pending){
  entry.parentId=byOldId.get(oldParent)||'';
  if(entry.parentId===entry.id)entry.parentId='';
 }
 // Importações defeituosas nunca geram um laço infinito na árvore.
 for(const folder of folders){
  const seen=new Set([folder.id]);
  let ancestor=folder.parentId;
  while(ancestor){
   if(seen.has(ancestor)){folder.parentId='';break;}
   seen.add(ancestor);
   ancestor=folders.find(f=>f.id===ancestor)?.parentId||'';
  }
 }
 for(const char of characters){
  const ref=idOf(char.folder);
  if(!ref){char.folder='';continue;}
  const resolved=used.has(ref)?ref:(byOldId.get(ref)||byLegacyName.get(ref)||'');
  if(resolved){char.folder=resolved;continue;}
  const orphanName=nameOf(ref);
  if(!orphanName||folders.length>=FOLDER_LIMIT){char.folder='';continue;}
  const newFolder={id:genId(),name:orphanName,parentId:'',color:FOLDER_COLORS[0],collapsed:false};
  folders.push(newFolder);used.add(newFolder.id);byLegacyName.set(orphanName,newFolder.id);
  char.folder=newFolder.id;
 }
 return folders;
}

export function canUseFolderName(folders,name,parentId='',exceptId='') {
 const trimmed=nameOf(name);
 if(!trimmed)return false;
 return !folders.some(f=>f.id!==exceptId&&f.parentId===parentId&&f.name.toLocaleLowerCase('pt-BR')===trimmed.toLocaleLowerCase('pt-BR'));
}
export function createFolder(folders,{name,parentId='',color=FOLDER_COLORS[0]}) {
 if(folders.length>=FOLDER_LIMIT)throw new Error(`Limite de ${FOLDER_LIMIT} pastas atingido.`);
 if(parentId&&!folders.some(f=>f.id===parentId))throw new Error('Pasta de destino não encontrada.');
 if(!nameOf(name))throw new Error('Informe um nome para a pasta.');
 if(!canUseFolderName(folders,name,parentId))throw new Error('Já existe uma pasta com este nome neste nível.');
 const folder={id:genId(),name:nameOf(name),parentId,color:colorOf(color),collapsed:false};
 folders.push(folder);
 return folder;
}
export function canMoveFolder(folders,id,targetId='') {
 if(!folders.some(f=>f.id===id))return false;
 if(targetId&&!folders.some(f=>f.id===targetId))return false;
 let next=targetId;
 const seen=new Set();
 while(next){
  if(next===id||seen.has(next))return false;
  seen.add(next);next=folders.find(f=>f.id===next)?.parentId||'';
 }
 return true;
}
export function moveFolder(folders,id,targetId='') {
 const folder=folders.find(f=>f.id===id);
 if(!folder||!canMoveFolder(folders,id,targetId))return false;
 if(!canUseFolderName(folders,folder.name,targetId,id))return false;
 folder.parentId=targetId;
 if(targetId){const parent=folders.find(f=>f.id===targetId);parent.collapsed=false;}
 return true;
}
export function deleteFolderKeepingContents(folders,characters,id) {
 const folder=folders.find(f=>f.id===id);
 if(!folder)return false;
 for(const child of folders)if(child.parentId===id)child.parentId=folder.parentId;
 for(const char of characters)if(char.folder===id)char.folder=folder.parentId;
 folders.splice(folders.findIndex(f=>f.id===id),1);
 return true;
}
export function folderPath(folders,id){
 const names=[],seen=new Set();let current=id;
 while(current&&!seen.has(current)){
  const item=folders.find(f=>f.id===current);if(!item)break;
  names.unshift(item.name);seen.add(current);current=item.parentId;
 }
 return names.join(' / ');
}
export function folderChoices(folders){
 const result=[],visited=new Set();
 function walk(parentId,depth){
  for(const f of folders.filter(x=>x.parentId===parentId)){
   if(visited.has(f.id))continue;visited.add(f.id);
   result.push({id:f.id,label:`${'— '.repeat(Math.min(depth,12))}${f.name}`,depth});walk(f.id,depth+1);
  }
 }
 walk('',0);
 for(const f of folders)if(!visited.has(f.id))result.push({id:f.id,label:f.name,depth:0});
 return result;
}
export function importFolderCollection(existing,rawFolders,importedCharacters){
 const migrated=normalizeFolderCollection(rawFolders,importedCharacters);
 if(existing.length+migrated.length>FOLDER_LIMIT)throw new Error('O backup ultrapassa o limite de pastas disponíveis.');
 const idMap=new Map(migrated.map(f=>[f.id,genId()]));
 const normalized=migrated.map(f=>({...f,id:idMap.get(f.id),parentId:idMap.get(f.parentId)||''}));
 for(const char of importedCharacters)char.folder=idMap.get(char.folder)||'';
 existing.push(...normalized);
 return normalized;
}
