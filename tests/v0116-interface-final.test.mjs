import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {STORAGE_KEY,makeCharacter,normalizeCharacter} from '../core.js';
const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
const css=await readFile(new URL('../style.css',import.meta.url),'utf8');
const manifest=JSON.parse(await readFile(new URL('../manifest.json',import.meta.url),'utf8'));

test('v0.1.16: perícias não repetem ponto de interrogação; regra aparece ao focar dado',()=>{
 assert.match(app,/data-roll-skill="\$\{esc\(sk\.id\)\}" data-note=/);
 assert.doesNotMatch(app,/rulesNote\(`\$\{sk\.name\}/);
 assert.match(app,/op-ribbon-line/);
 assert.match(css,/\.app-shell \.op-ribbon-line > \.op-inline-rule/);
});
test('v0.1.16: diário e marcos visíveis na frente mesmo fora do modo de edição',()=>{
 assert.match(app,/\$\{sheetSide==='front'\?`<section id="sheet-edit-panels"/);
 assert.doesNotMatch(app,/\$\{editingSheet&&sheetSide==='front'\?`<section id="sheet-edit-panels"/);
 assert.match(app,/\$\{renderNotes\(c\)\}\$\{renderMilestoneJournal\(c\)\}/);
});
test('v0.1.16: cards de inventário ficam em colunas independentes e preservam conteúdo',()=>{
 assert.match(css,/\.app-shell \.vulcan-gear-list\{\s*display:block;columns:270px auto;/);
 assert.match(css,/\.app-shell \.vulcan-gear-list > \*\{/);
 assert.match(css,/break-inside:avoid/);
 assert.match(app,/renderConsumableCard\(item\).*renderWeaponCard\(item\).*renderProtectionCard\(item\).*renderGeneralItemCard\(item\)/);
});
test('v0.1.16: seleção guiada oferece perfil, vocação ou ocupação, habilidade e escolher',()=>{
 assert.match(app,/function renderChoiceDialog\(c\)/);
 assert.match(app,/data-action="choice-open" data-choice-kind="profile"/);
 assert.match(app,/data-action="choice-open" data-choice-kind="occupation"/);
 assert.match(app,/data-action="choice-select" data-choice-kind=/);
 assert.match(app,/\$\{esc\(option\.description\|\|'Descrição ainda não definida\.'\)\}/);
 assert.match(app,/option\.upgrade/);
 assert.match(app,/data-bind="profile"/);
 assert.match(app,/data-bind="occupation"/);
});
test('v0.1.16: escolha de vocação mantém tratamento de requisitos da versão anterior',()=>{
 assert.match(app,/if\(el\.dataset\.bind==='occupation'\)/);
 assert.match(app,/if\(skill&&skill\.die<6&&derive\(c\)\.skillLeft<1\)/);
 assert.match(app,/select\.dispatchEvent\(new Event\('change',\{bubbles:true\}\)\)/);
});
test('v0.1.16: dados persistentes e descrição do manifesto continuam iguais',()=>{
 assert.equal(STORAGE_KEY,'ficha-op2-comunidade/v1');
 assert.equal(manifest.description,'Fichas editáveis para Ordem II. Projeto não oficial.');
 const c=makeCharacter('Agente de teste','vulcan'); c.notes='Texto importante';c.history='Minha história';
 const recovered=normalizeCharacter(c);assert.equal(recovered.notes,c.notes);assert.equal(recovered.history,c.history);
});
