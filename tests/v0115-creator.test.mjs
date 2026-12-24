import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
const css=await readFile(new URL('../style.css',import.meta.url),'utf8');

test('v0.1.15: consumíveis não exibem ícone, notas completas e resumo somente nome+quantidade',()=>{
 assert.doesNotMatch(app,/<span class="op-consumable-icon"/);
 assert.match(app,/<textarea rows="4" data-kind="gear"/);
 assert.match(css,/\.op-consumable-notes textarea/);
 const summary=app.slice(app.indexOf('function renderSheetGear(c)'),app.indexOf('function drawAvatarCrop'));
 assert.doesNotMatch(summary,/g\.notes/);
 assert.match(summary,/×\$\{g\.quantity\}/);
});
