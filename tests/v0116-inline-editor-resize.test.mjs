import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {STORAGE_KEY, makeCharacter,normalizeCharacter} from '../core.js';
const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
const css=await readFile(new URL('../style.css',import.meta.url),'utf8');
const manifest=JSON.parse(await readFile(new URL('../manifest.json',import.meta.url),'utf8'));

test('v0.1.16: editor de perícias usa seletor na própria ficha, mantendo rolagem independente',()=>{
 assert.match(app,/class=\"op-mini-skill-select\"/);
 assert.match(app,/data-kind=\"skill\" data-item-id=/);
 assert.match(app,/data-prop=\"die\"/);
 assert.match(app,/data-roll-skill=/);
});

test('v0.1.16: PV, PD, habilidades e inventário abrem edição contextual, sem abas mecânicas na área inferior',()=>{
 for(const section of ['details','skills','resources','abilities','gear'])assert.match(app,new RegExp(`inlineEditor==='${section}'|${section}:\\(\\)=>`));
 assert.match(app,/renderInlineEditor\(c,d,occ,profile\)/);
 assert.match(app,/sectionEditButton\('gear','equipamentos'\)/);
 assert.match(app,/sectionEditButton\('resources','PV e PD'\)/);
 assert.match(app,/sectionEditButton\('abilities','poderes'\)/);
 assert.doesNotMatch(app,/<nav class="tabs" aria-label="Seções de edição">/);
});

test('v0.1.16: região abaixo da ficha guarda apenas história, anotações e marcos',()=>{
 assert.match(app,/class="sheet-edit-panels op-journal"/);
 assert.match(app,/\$\{renderNotes\(c\)\}\$\{renderMilestoneJournal\(c\)\}/);
 assert.match(app,/textarea\('Anotações livres','notes',c.notes/);
 assert.match(app,/textarea\('História, motivações e conexões','history',c.history/);
 assert.match(app,/VULCAN_LEVEL_MILESTONES:LEVEL_MILESTONES/);
});

test('v0.1.16: notas de regras funcionam com hover e foco, sem remover o botão de rolar',()=>{
 assert.match(app,/opNote\.className='op-hover-rule'/);
 assert.match(app,/root\.addEventListener\('pointerover'/);
 assert.match(app,/root\.addEventListener\('focusin'/);
 assert.match(app,/data-note="Dado de \$\{label\}/);
 assert.match(css,/\.op-hover-rule\{/);
 assert.match(app,/data-roll-attr="\$\{id\}"/);
});

test('v0.1.16: três escalas com resize do próprio Owlbear e escolha persistida',()=>{
 for(const k of ['compact','medium','large'])assert.match(app,new RegExp(k+':\\{label:'));
 assert.match(app,/obr\.action\.setWidth\(UI_SIZES\[next\]\.width\)/);
 assert.match(app,/obr\.action\.setHeight\(UI_SIZES\[next\]\.height\)/);
 assert.match(app,/localStorage\.setItem\(UI_SIZE_KEY,next\)/);
 assert.match(css,/#app\{zoom:var\(--op-ui-scale,1\);\}/);
});

test('v0.1.16: dados antigos, manifesto e backup continuam estáveis',()=>{
 assert.equal(STORAGE_KEY,'ficha-op2-comunidade/v1');
 assert.equal(manifest.description,'Fichas editáveis para Ordem II. Projeto não oficial.');
 const before=makeCharacter('Teste de regressão','vulcan');
 before.history='História persistente';before.notes='Notas preservadas';
 const after=normalizeCharacter(before);
 assert.equal(after.history,before.history);assert.equal(after.notes,before.notes);
});
