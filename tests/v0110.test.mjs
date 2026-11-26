import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {makeCharacter,derive,makeExport,parseCollection,STORAGE_KEY} from '../core.js';
const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
const css=await readFile(new URL('../style.css',import.meta.url),'utf8');
test('v0.1.10: três pontos por nível, incluindo primeiro, até nível dez',()=>{
 const c=makeCharacter();assert.equal(derive(c).pool,3);
 for(const [level,pool] of [[2,6],[5,15],[10,30]]){c.level=level;assert.equal(derive(c).pool,pool);}
});
test('v0.1.10: preservar fichas antigas acima do orçamento e exibir saldo negativo',()=>{
 const c=makeCharacter();c.level=3;c.resources.pvExtra=10;c.resources.pdExtra=8;
 const imported=parseCollection(makeExport([c]))[0];
 assert.equal(imported.resources.pvExtra,10);assert.equal(imported.resources.pdExtra,8);
 assert.equal(derive(imported).unassigned,-9);
 assert.equal(STORAGE_KEY,'ficha-op2-comunidade/v1');
});
test('v0.1.14: quadradinhos não limitados a vinte e quebra de quinze',()=>{
 assert.doesNotMatch(app,/Math\.min\(20\s*,\s*max\)/);
 assert.match(app,/Array\.from\(\{length:max\}/);
 assert.match(css,/grid-template-columns:repeat\(15,minmax\(0,1fr\)\)/);
 assert.match(css,/max-width:192px/);
 assert.doesNotMatch(css,/grid-template-columns:repeat\(10,10px\)/);
 assert.match(app,/const n=i\+1/);
});
test('v0.1.10: textarea em relações, altura automática e sem seletor de cor',()=>{
 assert.match(app,/<textarea data-kind="relation"/);
 assert.match(app,/resizeRelationDescription\(e\.target\)/);
 assert.match(app,/querySelectorAll\('\.op-relation-description textarea'\)/);
 assert.match(css,/overflow-wrap:anywhere/);
 assert.doesNotMatch(app,/RELATION_COLORS|op-relation-color-label|data-prop="color"/);
});
test('v0.1.10: pastas usam diálogo interno e não prompt nativo',()=>{
 for(const name of ['renderFolderDialog','openFolderDialog','submitFolderDialog','folder-modal-shade','folder-submit','folder-close'])assert.ok(app.includes(name),name);
 assert.doesNotMatch(app,/\bprompt\(/);
 assert.match(css,/\.folder-modal-shade/);
 assert.match(app,/aria-modal="true"/);
 assert.match(app,/deleteFolderKeepingContents\(folders,characters,folderId\)/);
});
