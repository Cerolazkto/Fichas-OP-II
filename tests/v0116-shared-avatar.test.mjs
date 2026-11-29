import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeCharacter} from '../core.js';
import {exportVisibleCharacter} from '../gm-data.js';
import {createSharedPortrait} from '../gm-bridge.js';
import {renderGmScreen} from '../gm-view.js';

const portrait='data:image/png;base64,UE9SVFJBSVQ=';
const avatar='data:image/webp;base64,Q1JPUEFETw==';

test('GM recebe prioritariamente a miniatura enquadrada pelo jogador', async()=>{
 const character=makeCharacter('Joana','vulcan');
 character.identity.portrait=portrait;
 character.identity.avatar=avatar;
 const thumbnail=await createSharedPortrait(character.identity);
 assert.equal(thumbnail,avatar);
 const copy=exportVisibleCharacter(character);
 assert.equal(copy.identity.portrait,'');
 copy.identity.portrait=thumbnail;
 const html=renderGmScreen({mode:'list',sheets:[],remote:[{ownerId:'j',ownerName:'Jogadora',character:copy}],sharedIndex:[],standalone:false,isMaster:true});
 assert.ok(html.includes(`src="${avatar}"`));
 assert.ok(!html.includes(`src="${portrait}"`));
 assert.equal(character.identity.portrait,portrait);
 assert.equal(character.identity.avatar,avatar);
});

test('Na ausência de avatar, a foto completa continua sendo usada como origem', async()=>{
 assert.equal(await createSharedPortrait({portrait}),portrait);
 assert.equal(await createSharedPortrait({portrait:'https://invalid.test/portrait',avatar}),avatar);
});

test('Miniaturas rejeitam fontes não permitidas e a interface mantém tamanho quadrado', async()=>{
 assert.equal(await createSharedPortrait({avatar:'data:image/svg+xml;base64,AAAA',portrait:'javascript:alert(1)'}),'');
 const style=readFileSync(new URL('../style.css',import.meta.url),'utf8');
 assert.match(style,/\.gm-player-picture\{width:86px;height:86px/);
 assert.match(style,/\.gm-player-picture-detail\{width:118px;height:118px/);
});

test('Alterar foto ou recorte agenda atualização do compartilhamento sem reativar o envio',()=>{
 const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 assert.match(source,/avatarCrop=null;save\(\);queueSave\(\);render\(\)/);
 assert.match(source,/identity\.avatar='';current\(\)\.updatedAt=new Date\(\)\.toISOString\(\);save\(\);queueSave\(\)/);
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.ok(html.includes('0.1.16-master-avatar-1'));
});
