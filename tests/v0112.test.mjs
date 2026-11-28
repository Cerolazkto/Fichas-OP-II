import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {VULCAN_VOCATIONS,getVulcanVocation,vocationPrerequisite} from '../vulcan.js';
import {makeCharacter,makeExport,parseCollection,normalizeCharacter,STORAGE_KEY} from '../core.js';
const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
const css=await readFile(new URL('../style.css',import.meta.url),'utf8');
const manifest=JSON.parse(await readFile(new URL('../manifest.json',import.meta.url),'utf8'));
const pkg=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));

test('v0.1.12 adiciona Fotógrafo só uma vez e preserva a redação da habilidade e evolução',()=>{
 const v=getVulcanVocation('fotografo');
 assert.ok(v);
 assert.equal(v.name,'Fotógrafo');
 assert.equal(v.ability,'De Olho na Câmera');
 assert.match(v.description,/2 PD.*cena de investigação.*\+1d6.*câmera/);
 assert.match(v.upgrade,/5 PD.*flash.*cone de 5m.*Cegos.*Vigor DT 15 evita/);
 assert.equal(v.skill,'percepcao');
 assert.equal(VULCAN_VOCATIONS.filter(x=>x.id==='fotografo').length,1);
 assert.equal(vocationPrerequisite(makeCharacter(),v).valid,false);
});

test('Fotógrafo pode ser selecionado, salvo e recuperado de backup sem migração de dados',()=>{
 const c=makeCharacter('Foto');c.occupation='fotografo';c.vulcanUpgrades=['vocacao'];
 const [back]=parseCollection(JSON.parse(JSON.stringify(makeExport([c]))));
 assert.equal(back.occupation,'fotografo');
 assert.deepEqual(back.vulcanUpgrades,['vocacao']);
 assert.equal(normalizeCharacter({occupation:'fotografo',ruleset:'vulcan'}).occupation,'fotografo');
 assert.equal(STORAGE_KEY,'ficha-op2-comunidade/v1');
});

test('interface mostra Evolução para Fotógrafo mantendo aprimoramento das outras vocações',()=>{
 assert.match(app,/vocationUpgradeLabel/);
 assert.match(app,/v\?\.id===\'fotografo\'\?\'Evolução\'/);
 assert.match(app,/vocationUpgradeLabel\(occ\)/);
});

test('d8 sem linhas cruzadas com valor legível na ficha e nas mini-perícias',()=>{
 assert.match(app,/class="op-die op-die-octa"/);
 assert.match(app,/op-die-octa-value/);
 assert.doesNotMatch(app,/M20 1 L20 43 M1 22 L39 22/);
 assert.match(css,/\.op-die-octa-value\{[^}]*font-size:15px/);
 assert.match(css,/\.op-mini-skill \.op-die\.op-die-octa>\.op-die-octa-value\{font-size:12px/);
});

test('mantém referência ao ícone local, sem copiar marca oficial na licença pública',()=>{
 assert.equal(manifest.version,'0.1.16');
 assert.equal(pkg.version,'0.1.16');
 assert.equal(manifest.icon,'/icon.svg');
 assert.match(app,/Este é um conteúdo não oficial/);
});
