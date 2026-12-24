import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeCharacter,normalizeCharacter,makeExport} from '../core.js';
import {protectionCardDetails} from '../equipment.js';
import {savedItem} from './legado.mjs';
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
const gear=(id,modifications={},extra={})=>savedItem(id,{modifications,...extra});
test('v0.1.15: coletes e capacetes priorizam armadura; RD é informação secundária',()=>{
 const plain=protectionCardDetails(gear('mesa_colete_tatico'));
 assert.equal(plain.primaryValue,'3 / 3');assert.deepEqual(plain.resistance,[]);
 const colete=gear('mesa_colete_tatico',{reforcada:true,isolante:'Elétrico'});
 const d=protectionCardDetails(colete);
 assert.equal(d.kind,'armor');assert.equal(d.primaryValue,'4 / 4');
 assert.deepEqual(d.resistance,[{type:'Elétrico',rd:3}]);
 assert.match(d.installed.find(x=>x.id==='isolante').detail,/Elétrico/);
 const helmet=gear('mesa_capacete');assert.equal(protectionCardDetails(helmet).primaryValue,'1 / 1');
 helmet.modifications.amortecedora=true;
 assert.deepEqual(protectionCardDetails(helmet).resistance,[{type:'Impacto',rd:2}]);
});
test('v0.1.15: escudos distinguem distância e corpo a corpo e têm limite de ativação',()=>{
 const policial=gear('mesa_escudo_policial');
 const balistico=gear('mesa_escudo_balistico');
 assert.equal(protectionCardDetails(policial).kind,'shield');
 assert.match(protectionCardDetails(policial).shieldFar,/RB/);
 assert.match(protectionCardDetails(balistico).shieldFar,/3/);
 assert.match(protectionCardDetails(balistico).shieldClose,/2/);
 assert.match(protectionCardDetails(balistico).mechanics,/superior a 7/);
 balistico.modifications.empunhadura_estabilizada=true;
 assert.match(protectionCardDetails(balistico).mechanics,/superior a 6/);
 assert.equal(protectionCardDetails(balistico).kind,'shield');
});
test('v0.1.15: máscaras e Hazmat destacam imunidade, não armadura zero',()=>{
 const mascara=protectionCardDetails(gear('mesa_mascara_gas'));
 const hazmat=protectionCardDetails(gear('mesa_traje_hazmat'));
 for(const i of [mascara,hazmat]){assert.equal(i.kind,'immunity');assert.equal(i.primaryValue,'Imunidade');assert.deepEqual(i.resistance,[]);}
 assert.match(mascara.subtitle,/inaláveis/);
 assert.match(hazmat.subtitle,/contato químico/);
});
test('v0.1.15: card próprio é recolhido, expansão e edição não alteram dados por si',()=>{
 assert.match(app,/const expandedProtectionCards=new Set\(\)/);
 assert.match(app,/const editingProtectionCards=new Set\(\)/);
 assert.match(app,/function renderProtectionCard\(item\)/);
 assert.match(app,/data-action="protection-card-toggle"/);
 assert.match(app,/data-action="protection-card-edit"/);
 assert.match(app,/item\.category===\'Proteções\'/);
 assert.match(app,/protectionCardDetails\(item\)/);
 assert.match(css,/\.op-protection-stat/);
 assert.match(css,/\.op-protection-shield-stats/);
});
test('v0.1.15: colete existente conserva notas, modificações, custo e carga no backup',()=>{
 const c=makeCharacter('Teste','vulcan');
 const colete=gear('mesa_colete_tatico',{reforcada:true,isolante:'Fogo'},{cost:8,load:3});
 colete.notes='Usado durante a expedição.\nNão perder esta informação.';
 c.gear.push(colete);
 const restored=normalizeCharacter(JSON.parse(JSON.stringify(c))).gear[0];
 assert.equal(restored.notes,colete.notes);assert.equal(restored.load,3);assert.equal(restored.cost,8);
 assert.equal(restored.modifications.reforcada,true);assert.equal(restored.modifications.isolante,'Fogo');
 assert.equal(protectionCardDetails(restored).primaryValue,'4 / 4');
});
