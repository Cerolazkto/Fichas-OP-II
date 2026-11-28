import test from 'node:test';
import assert from 'node:assert/strict';
import {VULCAN_ITEMS,VULCAN_ITEM_EFFECTS} from '../vulcan.js';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
test('descrição detalhada disponível para todos os itens gerais',()=>{
 assert.equal(VULCAN_ITEMS.length,73); // 73 itens únicos; Granada de PEM aparece duas vezes na tabela do PDF
 assert.equal(new Set(VULCAN_ITEMS.map(i=>i.name)).size,73);
 for(const item of VULCAN_ITEMS){
  assert.equal(typeof VULCAN_ITEM_EFFECTS[item.name],'string',item.name);
  assert.ok(VULCAN_ITEM_EFFECTS[item.name].length>=50,item.name);
 }
});
test('descrições refletem efeitos específicos do PDF, não placeholders genéricos',()=>{
 assert.match(VULCAN_ITEM_EFFECTS['Bloqueador de Sinal'],/36m/);
 assert.match(VULCAN_ITEM_EFFECTS['Celular'],/Atualidades/);
 assert.match(VULCAN_ITEM_EFFECTS['Drone'],/12m/);
 assert.match(VULCAN_ITEM_EFFECTS['Equipamento de Escuta'],/90m/);
 assert.match(VULCAN_ITEM_EFFECTS['Estimulante'],/Mente/);
 assert.match(VULCAN_ITEM_EFFECTS['Mochila'],/4 espaços/);
 assert.match(VULCAN_ITEM_EFFECTS['Granada de Fragmentação'],/Pontaria/);
 assert.doesNotMatch(VULCAN_ITEM_EFFECTS['Cicatrizante'],/Estimulante/);
});
test('painéis ocultos até clicar para editar, e grids com largura limitada',()=>{
 assert.match(app,/let editingSheet=false/);
 assert.match(app,/toggle-edit/);
 assert.match(app,/\$\{editingSheet&&sheetSide==='front'\?`<section id="sheet-edit-panels"/);
 assert.match(css,/\.tab-body \.columns\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});
