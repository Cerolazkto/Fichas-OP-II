import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {makeCharacter,rollSkillTest} from '../core.js';
import {createGmSheet,normalizeGmSheet} from '../gm-data.js';
import {renderGmEditor,renderGmReadOnlySheet,renderGmScreen,renderReadOnlyCharacter} from '../gm-view.js';
import {createSharedPortrait} from '../gm-bridge.js';

const css=fs.readFileSync(new URL('../style.css',import.meta.url),'utf8');
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL/nwAAAABJRU5ErkJggg==';

test('v0.1.16: mestre visualiza retrato, PV e PD em destaque sem abrir a ficha',()=>{
 const c=makeCharacter('Estela','vulcan');c.identity.portrait=png;c.resources.pvCurrent=7;c.resources.pdCurrent=4;
 const html=renderGmScreen({mode:'list',sheets:[],remote:[{ownerId:'alice',ownerName:'Alice',character:c}],sharedIndex:[],isMaster:true,standalone:false});
 assert.ok(html.includes('gm-player-card'));
 assert.ok(html.includes('gm-player-picture'));
 assert.ok(html.includes('src="data:image/png;base64'));
 assert.ok(html.includes('gm-player-resource-pv'));
 assert.ok(html.includes('gm-player-resource-pd'));
 assert.ok(html.includes('>7 <small>/ '));
 assert.ok(html.includes('>4 <small>/ '));
 assert.ok(html.includes('data-action="gm-view-player"'));
 assert.ok(!html.includes('data-bind='));
 const detail=renderReadOnlyCharacter(c,'Alice');
 assert.ok(detail.includes('gm-player-detail-summary'));
 assert.ok(detail.includes('src="data:image/png;base64'));
 assert.ok(detail.includes('gm-player-resources'));
});

test('v0.1.16: compartilhamento mantém somente uma miniatura, não a imagem completa',async()=>{
 assert.equal(await createSharedPortrait({portrait:png}),png);
 assert.equal(await createSharedPortrait({portrait:'javascript:alert(1)'}),'');
 assert.equal(await createSharedPortrait({portrait:'data:image/svg+xml;base64,AAAA'}),'');
 assert.equal(await createSharedPortrait({portrait:'data:image/png;base64,'+'A'.repeat(190000)}),'');
 assert.equal(await createSharedPortrait({portrait:'javascript:alert(1)',avatar:png}),png);
});

test('v0.1.16: NPCs antigos recebem atributos sem perder recursos nem objetos',()=>{
 const npc=createGmSheet('npc');npc.name='Policial';npc.vocation='policial';npc.pvCurrent=5;npc.items=[{id:'item-1',name:'Lanterna',quantity:1,notes:'Nas mãos'}];
 delete npc.attributes;
 const next=normalizeGmSheet(npc);
 assert.deepEqual(next.attributes,{fisico:6,mente:6,emocao:6});
 assert.equal(next.pvCurrent,5);
 assert.equal(next.items[0].notes,'Nas mãos');
 assert.equal(next.vocation,'policial');
 next.attributes.fisico=10;next.attributes.mente=8;
 const restored=normalizeGmSheet(next);
 assert.deepEqual(restored.attributes,{fisico:10,mente:8,emocao:6});
 const skill=restored.skills.find(s=>s.attribute==='fisico');
 const roll=rollSkillTest(skill,restored.attributes,()=>.5);
 assert.equal(roll.attributeDie,10);
 const editor=renderGmEditor(restored);
 assert.ok(editor.includes('data-gm-field="attribute-fisico"'));
 assert.ok(editor.includes('data-gm-field="attribute-mente"'));
 assert.ok(editor.includes('🎲 d4 + d10'));
 const read=renderGmReadOnlySheet(restored);
 assert.ok(read.includes('Físico d10'));
 assert.ok(read.includes('Físico · d10'));
 assert.ok(app.includes("if(!s||!skill||!['npc','monster'].includes(s.kind))return"));
});

test('v0.1.16: elemento Medo mantém tema escuro e detalhes azul-claro',()=>{
 const monster=createGmSheet('monster');monster.element='Medo';monster.elements=['Medo'];
 assert.ok(renderGmEditor(monster).includes('gm-element-medo'));
 assert.ok(css.includes('--gm-accent:#e6f6ff'));
 assert.ok(!css.includes('background:linear-gradient(145deg,#edf9ff,#d3e7f0)'));
 assert.ok(css.includes('linear-gradient(145deg,rgba(178,221,247,.12),#171b22'));
});
