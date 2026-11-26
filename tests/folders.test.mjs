import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeFolderCollection,createFolder,moveFolder,deleteFolderKeepingContents,folderPath,folderChoices,importFolderCollection,canMoveFolder,FOLDER_COLORS} from '../folders.js';
import {makeCharacter,makeExport,parseCollection} from '../core.js';
import {readFileSync} from 'node:fs';

const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../style.css',import.meta.url),'utf8');

test('v0.1.11: migração de pastas antigas preserva o agrupamento e cria ID estável',()=>{
 const a=makeCharacter('Rhiona'),b=makeCharacter('Cavan');a.folder='Aldeia';b.folder='Aldeia';
 const folders=normalizeFolderCollection(['Aldeia'],[a,b]);
 assert.equal(folders.length,1);assert.equal(a.folder,folders[0].id);assert.equal(b.folder,folders[0].id);
 assert.equal(folders[0].parentId,'');assert.equal(folders[0].color,FOLDER_COLORS[0]);
 const again=normalizeFolderCollection(folders,[a,b]);assert.deepEqual(again,folders);
});
test('v0.1.11: pastas aninhadas, cor independente, recolhimento e exportação funcionam',()=>{
 const folders=[];
 const campaign=createFolder(folders,{name:'Campanha',color:'#5c9fcd'});
 const npcs=createFolder(folders,{name:'NPCs',parentId:campaign.id,color:'#7dc7a8'});
 const village=createFolder(folders,{name:'Aldeia',parentId:npcs.id,color:'#D7887B'});
 const char=makeCharacter('Rhiona');char.folder=village.id;
 npcs.collapsed=true;
 const backup=JSON.parse(JSON.stringify(makeExport([char],folders)));
 assert.equal(backup.version,3);assert.equal(backup.folders.length,3);
 const [restored]=parseCollection(backup);
 const restoredFolders=normalizeFolderCollection(backup.folders,[restored]);
 assert.equal(restored.folder,village.id);assert.equal(restoredFolders[1].collapsed,true);
 assert.equal(restoredFolders[0].color,'#5C9FCD');
 assert.equal(folderPath(restoredFolders,village.id),'Campanha / NPCs / Aldeia');
 assert.equal(folderChoices(restoredFolders)[2].depth,2);
});
test('v0.1.11: não permite mover pasta para dentro de si ou de descendentes',()=>{
 const folders=[];
 const a=createFolder(folders,{name:'A'}),b=createFolder(folders,{name:'B',parentId:a.id});
 assert.equal(canMoveFolder(folders,a.id,b.id),false);
 assert.equal(moveFolder(folders,a.id,b.id),false);
 assert.equal(moveFolder(folders,b.id,''),true);
 assert.equal(b.parentId,'');
 assert.equal(moveFolder(folders,a.id,b.id),true);
 assert.equal(a.parentId,b.id);
});
test('v0.1.11: remoção de pasta promove subpastas e fichas, sem apagar',()=>{
 const folders=[];
 const a=createFolder(folders,{name:'A'}),b=createFolder(folders,{name:'B',parentId:a.id});
 const char=makeCharacter('NPC');char.folder=a.id;
 assert.equal(deleteFolderKeepingContents(folders,[char],a.id),true);
 assert.equal(char.folder,'');assert.equal(b.parentId,'');assert.equal(folders.length,1);
});
test('v0.1.11: importação duplica IDs sem misturar árvore com outras pastas',()=>{
 const old=[];const a=createFolder(old,{name:'Campanha'});
 const newcomers=[makeCharacter('NPC')];
 const source=[{id:'f1',name:'Novos',parentId:'',color:'#B68CD9',collapsed:false},{id:'f2',name:'Amigos',parentId:'f1',color:'#D7887B',collapsed:true}];
 newcomers[0].folder='f2';
 const added=importFolderCollection(old,source,newcomers);
 assert.equal(old.length,3);assert.equal(added[1].parentId,added[0].id);assert.equal(newcomers[0].folder,added[1].id);
 assert.notEqual(added[0].id,a.id);assert.equal(added[1].collapsed,true);
});
test('v0.1.11: recorta ciclos recebidos no backup e aceita fichas órfãs antigas',()=>{
 const char=makeCharacter('Órfã');char.folder='Avulsos';
 const fs=normalizeFolderCollection([{id:'a',name:'A',parentId:'b'},{id:'b',name:'B',parentId:'a'}],[char]);
 assert.equal(fs.length,3);assert.equal(char.folder,fs[2].id);
 let cur=fs[0].id,seen=new Set();while(cur){assert.ok(!seen.has(cur));seen.add(cur);cur=fs.find(x=>x.id===cur)?.parentId||'';}
});
test('v0.1.11: marcação visual do d8 e controles de pastas estão na interface',()=>{
 assert.match(app,/op-die-octa/);assert.match(app,/Number\(sides\)===8/);
 assert.match(css,/\.op-die\.op-die-octa/);
 assert.match(app,/data-drag-folder/);assert.match(app,/data-drag-character/);
 assert.match(app,/data-action="folder-toggle"/);
 assert.match(app,/data-folder-color/);
 assert.match(app,/data-action="sub-folder"/);
 assert.match(app,/root\.addEventListener\('drop'/);
});
