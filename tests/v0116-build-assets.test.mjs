import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('o build resolve automaticamente imports e exige módulos do mestre',async()=>{
 const build=await readFile('scripts/build.mjs','utf8');
 for(const file of ['gm-data.js','gm-bridge.js','gm-view.js','gm-inventory.js'])assert.ok(build.includes(file));
 assert.match(build,/traverse\('app.js'\)/);
});
test('a tela inicial exibe erro em vez de ficar presa indefinidamente',async()=>{
 const html=await readFile('index.html','utf8');
 assert.match(html,/Não foi possível abrir as fichas/);
 assert.match(html,/NÃO foram apagadas/);
});
