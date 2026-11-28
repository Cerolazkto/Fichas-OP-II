import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createGmSheet,normalizeGmSheet,normalizeGmCollection,exportVisibleCharacter,tokenLink,isOwnedTokenLink,GM_STORAGE_KEY} from '../gm-data.js';
import {makeCharacter} from '../core.js';
import {packetParts,GM_NAMESPACE,TOKEN_META,INDEX_META} from '../gm-bridge.js';
import {renderGmScreen,renderGmEditor,renderReadOnlyCharacter} from '../gm-view.js';
const source=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
test('v0.1.16: fichas de NPC são neutras e contêm apenas PV, perícias, vocação e itens',()=>{
 const npc=createGmSheet('npc');assert.equal(npc.kind,'npc');assert.ok(!('profile' in npc));assert.deepEqual(npc.attributes,{fisico:6,mente:6,emocao:6});assert.ok(npc.skills.length>=20);assert.deepEqual(npc.items,[]);
 const html=renderGmEditor(npc);for(const word of ['Perícias','Vocação','Inventário','PV máximo'])assert.ok(html.includes(word),word);assert.ok(!html.includes('Enigma do Medo'));
});
test('v0.1.16: monstro contém atributos, PV, perícias, elemento, ações e poderes',()=>{
 const m=createGmSheet('monster');assert.deepEqual(m.attributes,{fisico:6,mente:6,emocao:6});assert.equal(m.element,'Sangue');assert.deepEqual(m.actions,[]);assert.deepEqual(m.powers,[]);
 const html=renderGmEditor(m);for(const word of ['Atributos','Perícias','Ações','Poderes','Elemento'])assert.ok(html.includes(word),word);
});
test('v0.1.16: Enigma do Medo apenas quando o elemento é Medo, com texto preservado',()=>{
 const s=createGmSheet('monster');assert.ok(!renderGmEditor(s).includes('Enigma do Medo'));
 s.element='Medo';s.fearEnigma='É preciso enfrentar a verdade';const n=normalizeGmSheet(s);assert.equal(n.fearEnigma,s.fearEnigma);assert.ok(renderGmEditor(n).includes('Enigma do Medo'));assert.ok(renderGmEditor(n).includes('É preciso enfrentar a verdade'));
});
test('v0.1.16: normalização de dados impede campos estranhos e limita conteúdo',()=>{
 const n=normalizeGmSheet({...createGmSheet('npc'),id:'x',pvMax:-10,pvCurrent:999999,extraSecret:9,items:[{name:'Lanterna',quantity:2,notes:'Foco'}]});assert.equal(n.pvMax,1);assert.equal(n.pvCurrent,1);assert.ok(!('extraSecret' in n));assert.equal(n.items[0].name,'Lanterna');assert.equal(normalizeGmCollection([{kind:'potato'}]).length,0);
});
test('v0.1.16: snapshot publicado não inclui retrato, e nunca modifica a ficha de origem',()=>{
 const ch=makeCharacter('Mariana');ch.identity.portrait='data:image/png;base64,AAA';const copy=exportVisibleCharacter(ch);assert.equal(copy.identity.portrait,'');assert.ok(ch.identity.portrait.length>0);copy.identity.name='Outra';assert.equal(ch.identity.name,'Mariana');
});
test('v0.1.16: metadados do token contêm apenas referência, não dados de ficha',()=>{
 const link=tokenLink('monster','abc');assert.deepEqual(link,{v:1,kind:'monster',id:'abc',ownerId:''});assert.ok(!isOwnedTokenLink(link,'p','PLAYER'));assert.ok(isOwnedTokenLink(link,'p','GM'));const own=tokenLink('player','id1','p');assert.ok(isOwnedTokenLink(own,'p','PLAYER'));assert.ok(!isOwnedTokenLink(own,'outro','PLAYER'));
});
test('v0.1.16: transmissão com partes de tamanho reduzido cabe nos 16 KB por aviso',()=>{
 const parts=packetParts('A'.repeat(50000),'id','iv','key');assert.equal(parts.length,9);assert.ok(parts.every(x=>JSON.stringify(x).length<16000));assert.equal(parts.map(x=>x.data).join('').length,50000);
});
test('v0.1.16: jogador só recebe consulta, sem edição ou elementos secretos',()=>{
 const npc=createGmSheet('npc');const html=renderGmScreen({mode:'token',isMaster:false,sheets:[],remote:[],characters:[],tokenLink:tokenLink('npc',npc.id),playerId:'j',tokenId:'x',standalone:false});assert.ok(html.includes('reservada ao mestre'));assert.ok(!html.includes('Enigma do Medo'));
 const read=renderReadOnlyCharacter(makeCharacter('Luna'));assert.ok(read.includes('SOMENTE LEITURA'));assert.ok(!read.includes('data-bind='));
});
test('v0.1.16: código contém rotas de menu de tokens, controles de sessão e backup mestre',()=>{
 for(const path of ['gm-bridge.js','gm-data.js','gm-view.js'])assert.ok(fs.existsSync(new URL(`../${path}`,import.meta.url)));
 for(const word of ['gm-share','gm-create-npc','gm-create-monster','gm-link','gm-unlink','gmFileBackup','canGM()'])assert.ok(source.includes(word),word);
 assert.ok(GM_STORAGE_KEY.includes('/mestre'));assert.ok(TOKEN_META.includes(GM_NAMESPACE));assert.ok(INDEX_META.includes(GM_NAMESPACE));
});
