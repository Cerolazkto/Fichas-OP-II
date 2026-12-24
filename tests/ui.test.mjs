import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
const css=await readFile(new URL('../style.css',import.meta.url),'utf8');
const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
test('uma paleta para cada perfil',()=>{for(const id of ['analista','executor','vigilante','neutral'])assert.match(css,new RegExp('theme-'+id));});
test('ficha coloca retrato na coluna central',()=>{assert.match(app,/op-portrait-col/);assert.match(app,/op-portrait-stage/);assert.match(app,/dossier-portrait-image/);});
test('envio de retrato local com compressão e limite',()=>{assert.match(html,/id="portrait-file"/);assert.match(app,/createImageBitmap\(file\)/);assert.match(app,/const format=keepAlpha\?'image\/webp':'image\/jpeg'/);});
test('UI oferece atributos, recursos e perfil na ficha',()=>{assert.match(app,/op-attributes/);assert.match(app,/op-resources/);assert.match(app,/data-bind="resources.pvCurrent"/);assert.match(app,/data-bind=\"profile\"/);});
test('v0.1.2 usa três zonas visuais e campos selecionáveis',()=>{
 for(const x of ['op-column-left','op-portrait-col','op-column-right','op-mini-skills','op-resource-pips','op-heading-meta']) assert.ok(app.includes(x),x);
 for(const x of ['data-bind="profile"','data-bind="occupation"','data-bind="level"'])assert.ok(app.includes(x),x);
});
test('marcadores permanecem e perícias agora são fixas',()=>{
 assert.match(app,/function resourcePips/);
 assert.match(app,/if\(button\.dataset\.pip\)/);
 assert.match(app,/data-action="aptitude-add"/);
 assert.match(app,/data-prop=\"specialty\"/);
 assert.doesNotMatch(app,/action==='sample-skills'/);
 assert.doesNotMatch(app,/action==='add-skill'/);
 assert.doesNotMatch(app,/action==='remove-skill'/);
});
test('rolagem de perícia sempre usa atributo e treinamento',()=>{
 assert.match(app,/rollSkillTest\(s,c\.attributes,random\)/);
 assert.match(app,/r\.skillResult.*r\.attributeResult.*r\.total/);
 assert.match(app,/Rolar \$\{esc\(skillLabel\(sk\)\)\}/);
});
test('não depende de fontes ou retratos do repositório de referência',()=>{
 assert.doesNotMatch(css,/@import\s*url/);
 assert.doesNotMatch(css,/op2fichas\.git/);
});

test('v0.1.4 corrige nível e centraliza retrato',()=>{
 assert.match(css,/\.app-shell \.op-level input\{/);
 assert.match(css,/min-width:56px;width:56px;height:43px/);
 assert.match(css,/grid-template-columns:minmax\(195px,\.93fr\) minmax\(220px,1\.32fr\)/);
 assert.match(css,/object-fit:contain;object-position:center center/);
});
test('v0.1.4 remove logo, conceito e usa mochila',()=>{
 assert.doesNotMatch(app,/class="brand-mark"/);
 assert.doesNotMatch(app,/fld\('Conceito \/ descrição breve'/);
 assert.match(app,/const backpackIcon='<svg/);
 assert.match(app,/const backpackIcon='<svg/);assert.match(app,/sectionEditButton\('gear','equipamentos'\)/);
});
test('v0.1.4 mantém transparência de PNG e usa cores por perfil',()=>{
 assert.match(app,/const keepAlpha=file\.type==='image\/png'\|\|file\.type==='image\/webp'/);
 assert.match(css,/\.app-shell\{--amber:var\(--profile\)/);
 assert.match(css,/\.app-shell \.sidebar-title\{min-height:36px/);
});
test('v0.1.15 atualiza configurações de arma personalizadas via change antes de comprar',()=>{
 for(const name of ['data-weapon-family','data-weapon-proficiency','data-weapon-hands','data-weapon-ammo-type','data-weapon-mod'])assert.match(app,new RegExp(`if\\(el\\.matches\\('\\[${name}\\]'\\)\\)`));
 assert.match(app,/weaponProficiency=el\.value;weaponModSelection=\{\}/);
 assert.match(app,/weaponModDescription\(weapon\)/);
 assert.match(app,/stats\.normalDamage/);
});
test('v0.1.7 reúne miniaturas, pastas, habilidades e itens na ficha',()=>{
 for(const key of ['renderCharacterList','add-folder','rename-folder','delete-folder','data-move-folder','renderCropModal','avatar-crop-canvas','renderSelectedAbilities','renderSheetGear'])assert.ok(app.includes(key),key);
 assert.match(app,/class="op-impeto-control" aria-label="Espaços preenchidos de Ímpeto"/);
 assert.match(app,/data-bind="identity.name" placeholder="NOME DO AGENTE" rows="2"/);
 assert.doesNotMatch(app,/MUDANÇA DE COR POR PERFIL/);
 assert.doesNotMatch(app,/Somente PERSONAGENS e EQUIPAMENTO/);
});

test('diário inferior sempre visível e edição contextual ativada pelo botão Editar ficha',()=>{
 assert.match(app,/let editingSheet=false/);
 assert.match(app,/data-action="toggle-edit" aria-expanded/);
 assert.match(app,/Editar ficha/);
 assert.match(app,/Concluir edição/);
 assert.match(app,/\$\{sheetSide==='front'\?`<section id="sheet-edit-panels"/);
 assert.match(app,/if\(action==='toggle-edit'\)\{editingSheet=!editingSheet/);
 assert.match(app,/if\(button\.dataset\.character\).*editingSheet=false/);
 assert.match(css,/\.sheet-edit-panels\{/);
});
