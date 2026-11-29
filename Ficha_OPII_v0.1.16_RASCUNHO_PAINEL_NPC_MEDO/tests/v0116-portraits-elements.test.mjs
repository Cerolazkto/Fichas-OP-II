import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createGmSheet,normalizeGmSheet,normalizeGmCollection,gmElementList,safeGmPortrait,tokenLink} from '../gm-data.js';
import {renderGmEditor,renderGmReadOnlySheet,renderGmScreen} from '../gm-view.js';
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../style.css',import.meta.url),'utf8');
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL/nwAAAABJRU5ErkJggg==';
test('v0.1.16: NPC e monstro recebem um campo de retrato opcional sem perder itens ou poderes',()=>{
 const npc=createGmSheet('npc'),monster=createGmSheet('monster');
 assert.equal(npc.portrait,'');assert.equal(monster.portrait,'');
 for(const s of [npc,monster]){
  s.portrait=png;s.name='Criatura & <teste>';
  const normalized=normalizeGmSheet(s);assert.equal(normalized.portrait,png);
  const html=renderGmEditor(normalized);
  assert.ok(html.includes('data-action="gm-portrait-upload"'));
  assert.ok(html.includes('data-action="gm-portrait-remove"'));
  assert.ok(html.includes('class="gm-portrait-stage"'));
  assert.ok(html.includes('src="data:image/png;base64,'));
  assert.ok(!html.includes('Criatura & <teste>'));
  assert.ok(renderGmReadOnlySheet(normalized).includes('src="data:image/png;base64,'));
 }
});
test('v0.1.16: retratos externos, SVG e campos maliciosos não entram na ficha do mestre',()=>{
 assert.equal(safeGmPortrait(png),png);
 for(const value of ['<svg onload=alert(1)>','data:image/svg+xml;base64,AAAA','javascript:alert(1)','https://site.example/image.png',png+'Z'.repeat(200000)])assert.equal(safeGmPortrait(value),'');
 assert.equal(normalizeGmSheet({...createGmSheet('npc'),portrait:'javascript:alert(1)'}).portrait,'');
 assert.ok(html.includes('gm-portrait-file'));
 assert.ok(app.includes("gmPortraitFile?.addEventListener('change'"));
});
test('v0.1.16: vários elementos, um principal, sem duplicação ou dados inválidos',()=>{
 const m=createGmSheet('monster');assert.deepEqual(m.elements,['Sangue']);
 m.element='Morte';m.elements=['Sangue','Morte','Medo','Medo','Elemento Falso'];
 assert.deepEqual(gmElementList(m),['Morte','Sangue','Medo']);
 const normalized=normalizeGmSheet(m);assert.deepEqual(normalized.elements,['Morte','Sangue','Medo']);
 assert.equal(normalized.element,'Morte');
 assert.deepEqual(normalizeGmCollection([normalized])[0].elements,normalized.elements);
});
test('v0.1.16: migração das fichas de monstro existentes conserva elemento e Enigma do Medo',()=>{
 const legacy=createGmSheet('monster');delete legacy.elements;legacy.element='Medo';legacy.fearEnigma='Uma pista antiga';
 const next=normalizeGmSheet(legacy);assert.deepEqual(next.elements,['Medo']);assert.equal(next.fearEnigma,legacy.fearEnigma);
 assert.ok(renderGmEditor(next).includes('Enigma do Medo'));
});
test('v0.1.16: Medo secundário habilita o Enigma e não muda a cor principal',()=>{
 const monster=createGmSheet('monster');monster.element='Morte';monster.elements=['Morte','Sangue','Medo'];monster.fearEnigma='A criança precisa vencer o medo';
 const rendered=renderGmEditor(normalizeGmSheet(monster));
 assert.ok(rendered.includes('gm-element-morte'));assert.ok(!rendered.includes('gm-element-medo'));assert.ok(rendered.includes('Enigma do Medo'));
 assert.ok(rendered.includes('A criança precisa vencer o medo'));
 for(const val of ['Sangue','Morte','Medo'])assert.ok(rendered.includes(`data-gm-element="${val}"`));
 assert.ok(rendered.includes('data-gm-element="Morte" checked disabled'));
});
test('v0.1.16: monstro mostra perícia + atributo e dado combinado, como na ficha dos agentes',()=>{
 const m=createGmSheet('monster');m.attributes.fisico=8;m.attributes.mente=10;
 let rendered=renderGmEditor(m);
 assert.ok(rendered.includes('Físico · d8'));
 assert.ok(rendered.includes('Mente · d10'));
 assert.ok(rendered.includes('data-action="gm-roll-skill"'));
 assert.ok(rendered.includes('🎲 d4 + d8'));
 assert.ok(renderGmReadOnlySheet(m).includes('Físico · d8'));
 const npc=renderGmEditor(createGmSheet('npc'));
 assert.ok(npc.includes('Físico'));assert.ok(npc.includes('Físico · d6'));
 assert.ok(npc.includes('data-action="gm-roll-skill"'));
});
test('v0.1.16: cores dependem do principal; NPC é neutro; os cards usam retrato e elemento',()=>{
 for(const name of ['Sangue','Morte','Energia','Medo','Conhecimento']){
  const monster=createGmSheet('monster');monster.element=name;
  const cls=`gm-element-${name.toLowerCase()}`;
  assert.ok(renderGmEditor(monster).includes(cls));
  assert.ok(css.includes(`.gm-element-${name.toLowerCase()}`) || css.includes('.gm-editor.gm-monster'));
 }
 assert.ok(css.includes('.gm-editor.gm-npc .gm-panel'));
 const npc=createGmSheet('npc');npc.portrait=png;
 const master=renderGmScreen({mode:'list',sheets:[npc],remote:[],sharedIndex:[],isMaster:true,standalone:true});
 assert.ok(master.includes('gm-card-portrait'));assert.ok(master.includes('NPC'));
 assert.ok(!renderGmEditor(npc).includes('gm-element-sangue'));
});
test('v0.1.16: retrato e texto secreto ficam apenas na ficha, não no vínculo do token',()=>{
 const m=createGmSheet('monster');m.portrait=png;m.element='Medo';m.fearEnigma='Segredo do mestre';
 const link=tokenLink('monster',m.id);
 assert.ok(!JSON.stringify(link).includes('Segredo do mestre'));
 assert.ok(!JSON.stringify(link).includes(png));
 assert.ok(app.includes('const old=sheet.portrait;sheet.portrait=portrait'));
});
