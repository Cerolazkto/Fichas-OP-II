import test from 'node:test';
import assert from 'node:assert/strict';
import {planejar,ehNova,criarDisjuntor,desfazer,lerConfig,resumo,NEVOA,TEMPEST_TOKEN,TEMPEST_ICONE,ELO,SEPARADA,ALTERNAR,JUNTAR} from '../lanterna/nucleo.js';

const token=(metadata={},extra={})=>({id:'t1',type:'IMAGE',layer:'CHARACTER',position:{x:10,y:20},scale:{x:1,y:1},metadata,...extra});
const nevoa=(raio=6,extra={})=>({attenuationRadius:raio*150,sourceRadius:25,falloff:.2,...extra});
/** Sala de mentira: aplica o plano até nada mais mudar. */
function sala(itens,luzes=[],opcoes={}){
 const s={itens,luzes,cheia:false,config:lerConfig(),limite:16,n:0,nova:()=>true,...opcoes};
 s.rodar=()=>{
  for(let volta=0;volta<5;volta++){
   const p=planejar({itens:s.itens,luzes:s.luzes,dpi:150,config:s.config,limite:s.limite,nova:s.nova,novoId:()=>`luz${++s.n}`});
   s.cheia=p.cheia;
   if(!p.luzes&&!p.tokens.size)return s;
   if(p.luzes)s.luzes=p.luzes;
   for(const [id,muda] of p.tokens){const m=s.itens.find(i=>i.id===id).metadata;for(const [k,v] of Object.entries(muda)){if(v===undefined)delete m[k];else m[k]=v;}}
  }
  assert.fail('as duas luzes ficaram se corrigindo sem parar');
 };
 return s.rodar();
}

test('luz do Dynamic Fog cria a do Tempest! com o mesmo raio',()=>{
 const s=sala([token({[NEVOA]:nevoa(6)})]);
 assert.equal(s.luzes[0].item,'t1');assert.equal(s.luzes[0].radius,6);
 assert.equal(s.itens[0].metadata[TEMPEST_TOKEN],s.luzes[0].id);
});
test('luz do Tempest! cria a da névoa, mesmo quando ele omite os valores padrão',()=>{
 const s=sala([token({[TEMPEST_TOKEN]:'a'})],[{id:'a',item:'t1'}]);
 assert.equal(s.itens[0].metadata[NEVOA].attenuationRadius,1200);
 assert.equal(s.itens[0].metadata[NEVOA].lightType,'PRIMARY');
 const objeto=sala([token({[TEMPEST_TOKEN]:'a'},{layer:'PROP'})],[{id:'a',item:'t1'}]);
 assert.equal(objeto.itens[0].metadata[NEVOA].lightType,'SECONDARY');
});
test('mudar o raio ou o cone em um lado muda no outro e preserva o que é só de cada um',()=>{
 const s=sala([token({[NEVOA]:nevoa(6,{falloff:1.5})})]);
 s.luzes[0]={...s.luzes[0],radius:10,color:'#00ff00',shape:'cone',spread:80,aim:-90};s.rodar();
 const n=s.itens[0].metadata[NEVOA];
 assert.deepEqual([n.attenuationRadius,n.outerAngle,n.innerAngle,n.rotation,n.falloff],[1500,80,60,-90,1.5]);
 s.itens[0].metadata[NEVOA]={...n,attenuationRadius:450,innerAngle:360,outerAngle:360};s.rodar();
 assert.equal(s.luzes[0].radius,3);assert.equal(s.luzes[0].shape??'circle','circle');assert.equal(s.luzes[0].color,'#00ff00');
});
test('apagar e acender guarda os ajustes da névoa',()=>{
 const s=sala([token({[NEVOA]:nevoa(6,{falloff:1.5,lightType:'SECONDARY'})})]);
 s.itens[0].metadata[ALTERNAR]=true;s.rodar();
 assert.equal(s.luzes[0].enabled,false);assert.equal(s.itens[0].metadata[NEVOA],undefined);assert.equal(s.itens[0].metadata[ALTERNAR],undefined);
 s.itens[0].metadata[ALTERNAR]=true;s.rodar();
 assert.notEqual(s.luzes[0].enabled,false);
 assert.deepEqual([s.itens[0].metadata[NEVOA].falloff,s.itens[0].metadata[NEVOA].lightType],[1.5,'SECONDARY']);
});
test('pôr a luz da névoa de volta reacende a do Tempest!',()=>{
 const s=sala([token({[NEVOA]:nevoa()})]);
 s.itens[0].metadata[ALTERNAR]=true;s.rodar();
 s.itens[0].metadata[NEVOA]=nevoa(9);s.rodar();
 assert.notEqual(s.luzes[0].enabled,false);assert.equal(s.luzes[0].radius,9);
});
test('remover de um lado remove do outro',()=>{
 const a=sala([token({[NEVOA]:nevoa()})]);
 delete a.itens[0].metadata[NEVOA];a.rodar();
 assert.deepEqual([a.luzes,a.itens[0].metadata],[[],{}]);
 const b=sala([token({[NEVOA]:nevoa()})]);
 b.luzes=[];b.rodar();
 assert.ok(b.itens[0].metadata[NEVOA],'enquanto a etiqueta existe, o Tempest! ainda está trabalhando');
 delete b.itens[0].metadata[TEMPEST_TOKEN];b.rodar();
 assert.deepEqual(b.itens[0].metadata,{});
});
test('ícone de luz do Tempest! continua no mapa quando a névoa é removida',()=>{
 const s=sala([token({[TEMPEST_ICONE]:'a'},{layer:'PROP'})],[{id:'a',item:'t1',marker:true}]);
 delete s.itens[0].metadata[NEVOA];s.rodar();
 assert.equal(s.luzes.length,1);assert.equal(s.itens[0].metadata[SEPARADA],true);
});
test('copiar um token não apaga a luz da cópia',()=>{
 const s=sala([token({[NEVOA]:nevoa(7)})]);
 s.itens.push({...structuredClone(s.itens[0]),id:'t2'});s.rodar();
 assert.ok(s.itens[1].metadata[NEVOA]);
 s.luzes=[...s.luzes,{...s.luzes[0],id:'nova',item:'t2'}];s.itens[1].metadata[TEMPEST_TOKEN]='nova';s.rodar();
 assert.equal(s.itens[1].metadata[ELO].id,'t2');assert.equal(s.luzes.length,2);
});
test('separar para de copiar e juntar volta, com a névoa mandando',()=>{
 const s=sala([token({[NEVOA]:nevoa(6)})]);
 s.itens[0].metadata[SEPARADA]=true;s.rodar();
 s.itens[0].metadata[NEVOA]=nevoa(12);s.rodar();assert.equal(s.luzes[0].radius,6);
 delete s.itens[0].metadata[SEPARADA];s.itens[0].metadata[JUNTAR]=true;s.rodar();assert.equal(s.luzes[0].radius,12);
});
test('sem o modo automático só junta quando pedem',()=>{
 const config=lerConfig({auto:false});
 assert.equal(sala([token({[NEVOA]:nevoa()})],[],{config}).luzes.length,0);
 const s=sala([token({[JUNTAR]:true})],[],{config});
 assert.equal(s.luzes.length,1);assert.equal(s.itens[0].metadata[NEVOA].attenuationRadius,1200);
});
test('respeita o limite de luzes do Tempest!',()=>{
 const s=sala([token({[NEVOA]:nevoa()})],[{id:'x',item:'outro'}],{limite:1});
 assert.equal(s.cheia,true);assert.equal(s.luzes.length,1);
});
test('mudar o ajuste do cone gira a névoa',()=>{
 const s=sala([token({[TEMPEST_TOKEN]:'a'})],[{id:'a',item:'t1',shape:'cone',aim:30}]);
 s.config=lerConfig({giro:180});s.rodar();
 assert.equal(s.itens[0].metadata[NEVOA].rotation,-150);assert.equal(s.luzes[0].aim,30);
});
test('círculo desenhado conta o raio a partir da borda; outras formas ficam de fora',()=>{
 const forma={type:'SHAPE',shapeType:'CIRCLE',layer:'DRAWING',width:300,height:300};
 const s=sala([token({[TEMPEST_TOKEN]:'a'},forma)],[{id:'a',item:'t1',radius:2}]);
 assert.equal(s.itens[0].metadata[NEVOA].attenuationRadius,450);
 const r=sala([token({[TEMPEST_TOKEN]:'a'},{...forma,shapeType:'RECTANGLE'})],[{id:'a',item:'t1'}]);
 assert.equal(r.itens[0].metadata[NEVOA],undefined);
});
test('mover o token não dispara nova cópia',()=>{
 const a=token({[NEVOA]:nevoa()});
 assert.equal(resumo([a]),resumo([{...a,position:{x:999,y:0}}]));
});
test('luzes que já estavam na cena não são juntadas sozinhas',()=>{
 const antigas=Array.from({length:12},(_,i)=>token({[NEVOA]:nevoa()},{id:`v${i}`}));
 const s=sala(antigas,[],{nova:i=>ehNova(i,null)});
 assert.equal(s.luzes.length,0);
 s.itens[0].metadata[JUNTAR]=true;s.rodar();assert.equal(s.luzes.length,1);
});
test('só conta como nova a luz posta depois, o ícone do Tempest! e a cópia de token juntado',()=>{
 const vistos=new Map([['t1',false],['t2',true]]);
 assert.equal(ehNova(token({[NEVOA]:nevoa()}),vistos),true);
 assert.equal(ehNova(token({[NEVOA]:nevoa()},{id:'t2'}),vistos),false);
 assert.equal(ehNova(token({[NEVOA]:nevoa()},{id:'t3'}),vistos),false);
 assert.equal(ehNova(token({[TEMPEST_ICONE]:'a'},{id:'t3'}),vistos),true);
 assert.equal(ehNova(token({[ELO]:{id:'t1'}},{id:'t3'}),vistos),true);
});
test('disjuntor abre com gravações demais ou falhas seguidas',()=>{
 const a=criarDisjuntor({maximo:3,janela:1000});
 a.gravou(0);a.gravou(900);a.gravou(1500);assert.equal(a.aberto,false);a.gravou(1600);assert.equal(a.aberto,true);
 const b=criarDisjuntor();b.falhou();b.falhou();b.gravou(0);b.falhou();b.falhou();assert.equal(b.aberto,false);b.falhou();assert.equal(b.aberto,true);
});
test('desfazer tira as luzes juntadas do Tempest! e mantém a névoa',()=>{
 const s=sala([token({[NEVOA]:nevoa()})]);
 const p=desfazer({itens:s.itens,luzes:[...s.luzes,{id:'z',item:'outro'}]});
 assert.deepEqual(p.luzes.map(l=>l.id),['z']);
 assert.deepEqual(Object.keys(p.tokens.get('t1')).sort(),[ELO,TEMPEST_TOKEN].sort());
});
