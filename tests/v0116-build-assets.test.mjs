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

// Regressão do incidente de 28/11/2026: Unexpected identifier 'O' no HTML do aviso UNVERIFIED.
test('todo módulo JavaScript do pacote é sintaticamente válido',async()=>{
 const {execFileSync}=await import('node:child_process');
 const modules=['app.js','core.js','folders.js','vulcan.js','weapons.js','equipment.js','gm-data.js','gm-bridge.js','gm-view.js','gm-inventory.js'];
 for(const module of modules){
  assert.doesNotThrow(()=>execFileSync(process.execPath,['--check',module],{stdio:'pipe'}),`Erro de sintaxe no módulo ${module}`);
 }
});
test('a mensagem UNVERIFIED é gerada com template seguro e contém erro escapado',async()=>{
 const app=await readFile('app.js','utf8');
 assert.match(app,/const unverifiedWarning=/);
 assert.match(app,/esc\(gmBridge\.state\.error/);
 assert.match(app,/\$\{unverifiedWarning\}/);
});
test('build verifica sintaxe antes de criar dist',async()=>{
 const build=await readFile('scripts/build.mjs','utf8');
 assert.match(build,/execFileSync\(process\.execPath,\['--check'/);
 assert.ok(build.indexOf("['--check'")<build.indexOf("await rm('dist'"));
});

test('o HTML usa uma versão de app.js para evitar cache desatualizado',async()=>{
 const html=await readFile('index.html','utf8');
 assert.match(html,/app\.js\?v=0\.1\.16-master-role-fix-2/);
});
