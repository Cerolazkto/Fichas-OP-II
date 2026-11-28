import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeCharacter,normalizeCharacter,makeExport} from '../core.js';
import {getVulcanItem} from '../vulcan.js';
import {addCatalogEquipment,applyProtectionMod,protectionCardDetails,canAddProtectionMod} from '../equipment.js';
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
function gear(id){const list=[];addCatalogEquipment(list,getVulcanItem(id),'test_'+id);return list[0];}
test('v0.1.15: coletes e capacetes priorizam armadura; RD é informação secundária',()=>{
 const colete=gear('mesa_colete_tatico');
 assert.equal(protectionCardDetails(colete).primaryValue,'3 / 3');
 assert.deepEqual(protectionCardDetails(colete).resistance,[]);
 assert.equal(applyProtectionMod(colete,'reforcada'),true);
 assert.equal(applyProtectionMod(colete,'isolante','Elétrico'),true);
 const d=protectionCardDetails(colete);
 assert.equal(d.kind,'armor');assert.equal(d.primaryValue,'4 / 4');
 assert.deepEqual(d.resistance,[{type:'Elétrico',rd:3}]);
 assert.match(d.installed.find(x=>x.id==='isolante').detail,/Elétrico/);
 assert.equal(colete.load,3);
 const helmet=gear('mesa_capacete');assert.equal(protectionCardDetails(helmet).primaryValue,'1 / 1');
 assert.equal(applyProtectionMod(helmet,'amortecedora'),true);
 assert.deepEqual(protectionCardDetails(helmet).resistance,[{type:'Impacto',rd:2}]);
});
test('v0.1.15: Reforçada e Leve continuam incompatíveis',()=>{
 const colete=gear('mesa_colete_a_prova_de_balas');
 assert.equal(applyProtectionMod(colete,'leve'),true);
 assert.equal(canAddProtectionMod(colete,'reforcada'),false);
 assert.equal(protectionCardDetails(colete).primaryValue,'2 / 2');
});
test('v0.1.15: escudos distinguem distância e corpo a corpo e têm limite de ativação',()=>{
 const policial=gear('mesa_escudo_policial');
 const balistico=gear('mesa_escudo_balistico');
 assert.equal(protectionCardDetails(policial).kind,'shield');
 assert.match(protectionCardDetails(policial).shieldFar,/RB/);
 assert.match(protectionCardDetails(balistico).shieldFar,/3/);
 assert.match(protectionCardDetails(balistico).shieldClose,/2/);
 assert.match(protectionCardDetails(balistico).mechanics,/superior a 7/);
 assert.equal(applyProtectionMod(balistico,'empunhadura_estabilizada'),true);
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
 const colete=gear('mesa_colete_tatico');
 colete.notes='Usado durante a expedição.\nNão perder esta informação.';
 applyProtectionMod(colete,'reforcada');applyProtectionMod(colete,'isolante','Fogo');
 colete.cost+=4;c.gear.push(colete);
 const restored=normalizeCharacter(JSON.parse(JSON.stringify(c))).gear[0];
 assert.equal(restored.notes,colete.notes);assert.equal(restored.load,3);assert.equal(restored.cost,8);
 assert.equal(restored.modifications.reforcada,true);assert.equal(restored.modifications.isolante,'Fogo');
 assert.equal(protectionCardDetails(restored).primaryValue,'4 / 4');
});
