import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {makeCharacter,derive,normalizeCharacter,parseCollection,makeExport,OCCUPATIONS,STORAGE_KEY} from '../core.js';
import {VULCAN_VOCATIONS} from '../vulcan.js';
import {weaponStats,WEAPON_PROFICIENCIES} from '../weapons.js';
const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
const css=await readFile(new URL('../style.css',import.meta.url),'utf8');
test('v0.1.9: PV e PD usam dados das perícias e mantém três pontos por nível desde nível 1',()=>{
 const c=makeCharacter();assert.equal(derive(c).pvMax,10);assert.equal(derive(c).pdMax,10);assert.equal(derive(c).pool,3);
 c.skills.find(s=>s.id==='atletismo').die=8;
 c.skills.find(s=>s.id==='disciplina').die=12;
 c.attributes.fisico=10;c.attributes.emocao=8;c.level=3;
 c.resources.pvExtra=6;c.resources.pdExtra=3;
 const d=derive(c);assert.equal(d.pvMax,24);assert.equal(d.pdMax,23);assert.equal(d.pool,9);assert.equal(d.unassigned,0);
});
test('v0.1.9: cinco vocações inéditas, descrições e aprimoramentos corretos, sem duplicatas',()=>{
 for(const [id,ability] of [['assombrado','Chamado'],['diligente','Dedicado'],['explorador','Vivido'],['herborista','Arsenal de Herborista'],['vigia','Inquebrável']]){
  assert.equal(VULCAN_VOCATIONS.filter(v=>v.id===id).length,1);
  assert.equal(VULCAN_VOCATIONS.find(v=>v.id===id).ability,ability);
 }
 assert.equal(new Set(VULCAN_VOCATIONS.map(v=>v.id)).size,VULCAN_VOCATIONS.length);
 assert.match(VULCAN_VOCATIONS.find(v=>v.id==='assombrado').upgrade,/6 PD/);
 assert.match(VULCAN_VOCATIONS.find(v=>v.id==='herborista').description,/Tônico Fortificante/);
 assert.match(VULCAN_VOCATIONS.find(v=>v.id==='herborista').description,/Bálsamo de Confrei/);
 assert.match(VULCAN_VOCATIONS.find(v=>v.id==='herborista').description,/Ervas Calmantes/);
 assert.match(VULCAN_VOCATIONS.find(v=>v.id==='herborista').description,/Pote de Vespa/);
 assert.match(VULCAN_VOCATIONS.find(v=>v.id==='vigia').upgrade,/3 PD/);
 assert.equal(OCCUPATIONS.find(v=>v.id==='terapeuta').ability,'Técnica Terapêutica');
});
test('v0.1.9: relações ficam isoladas por ficha e retornam do backup',()=>{
 const c=makeCharacter('Pessoa');c.relations='Texto anterior não pode ser perdido';
 c.relationEntries=[{id:'r-1',name:'Rhiona',rating:3,color:'red',description:'Dever. A ferreira é importante.'}];
 const ret=parseCollection(JSON.parse(JSON.stringify(makeExport([c]))))[0];
 assert.equal(ret.relationEntries.length,2);assert.equal(ret.relationEntries[1].name,'Relações anteriores');assert.equal(ret.relations,'');
 const old=normalizeCharacter({identity:{name:'Antiga'},relations:'Relações de texto da 0.1.8',skills:'incorreta'});
 assert.equal(old.relationEntries.length,1);assert.equal(old.relationEntries[0].description,'Relações de texto da 0.1.8');assert.equal(old.relations,'');
 assert.equal(derive(old).pvMax,10);
 assert.equal(STORAGE_KEY,'ficha-op2-comunidade/v1');
});
test('v0.1.9: entradas de relações importadas são saneadas',()=>{
 const c=normalizeCharacter({relationEntries:[{name:'A',rating:150,color:'<script>',description:'Teste'}]});
 assert.equal(c.relationEntries[0].rating,5);assert.equal(c.relationEntries[0].color,'profile');
});
test('v0.1.9: a interface fornece verso, adição, remoção, reordenação e círculos',()=>{
 for(const marker of ['renderRelationsBack','relationEntries','relation-add','relation-remove','relation-rating','relation-up','relation-down','flip-sheet'])assert.ok(app.includes(marker),marker);
 assert.match(app,/Array\.from\(\{length:5\}/);assert.match(app,/relation-dot/);assert.match(css,/\.op-relations-back/);
 assert.match(app,/sheetSide==='front'\?renderDossier/);
});
test('v0.1.9: novas regras de armas prevalecem em exemplos e compra',()=>{
 assert.deepEqual(WEAPON_PROFICIENCIES,['Improvisada','Simples','Tática']);
 assert.equal(weaponStats({proficiency:'Tática',hands:2}).damage,'RA+d12');
 assert.match(app,/weaponModDescription\(weapon\)/);assert.match(app,/stats\.attackBonus/);
});
