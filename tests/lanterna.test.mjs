import test from 'node:test';
import assert from 'node:assert/strict';
import {CAMADAS,alcances,climaDaHora,DIRECOES,empacotar,horaAgora,luzesNoMapa,programa,trechos,vagas,valores} from '../lanterna/noite.js';
import {trocarNoite,planejar,ehNova,criarDisjuntor,desfazer,lerConfig,resumo,NEVOA,TEMPEST_TOKEN,TEMPEST_ICONE,ELO,SEPARADA,ALTERNAR,JUNTAR} from '../lanterna/nucleo.js';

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
 assert.equal(s.luzes[0].intensity,0);assert.notEqual(s.luzes[0].enabled,false);assert.equal(s.itens[0].metadata[NEVOA],undefined);assert.equal(s.itens[0].metadata[ALTERNAR],undefined);
 s.itens[0].metadata[ALTERNAR]=true;s.rodar();
 assert.notEqual(s.luzes[0].intensity,0);
 assert.deepEqual([s.itens[0].metadata[NEVOA].falloff,s.itens[0].metadata[NEVOA].lightType],[1.5,'SECONDARY']);
});
test('pôr a luz da névoa de volta reacende a do Tempest!',()=>{
 const s=sala([token({[NEVOA]:nevoa()})]);
 s.itens[0].metadata[ALTERNAR]=true;s.rodar();
 s.itens[0].metadata[NEVOA]=nevoa(9);s.rodar();
 assert.notEqual(s.luzes[0].intensity,0);assert.equal(s.luzes[0].radius,9);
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
test('desenhando pela Lanterna, o Tempest! não calcula paredes; desligado, nada muda',()=>{
 const soltas=()=>[{id:'x',item:'outro'},{id:'y',item:'outro2',walls:false}];
 assert.deepEqual(sala([],soltas()).luzes.map(l=>l.walls),[false,false]);
 assert.equal(sala([token({[NEVOA]:nevoa()})]).luzes[0].walls,false);
 const config=lerConfig({desenhar:false});
 assert.deepEqual(sala([],soltas(),{config}).luzes,soltas());
 assert.equal(sala([token({[NEVOA]:nevoa()})],[],{config}).luzes[0].walls,undefined);
});
test('reacender devolve o brilho escolhido, inclusive depois do olho do Tempest!',()=>{
 const s=sala([token({[TEMPEST_TOKEN]:'a'})],[{id:'a',item:'t1',intensity:.4}]);
 const alternar=()=>{s.itens[0].metadata[ALTERNAR]=true;s.rodar();};
 alternar();assert.equal(s.luzes[0].intensity,0);
 alternar();assert.equal(s.luzes[0].intensity,.4);
 s.luzes[0]={...s.luzes[0],enabled:false};s.rodar();assert.equal(s.itens[0].metadata[NEVOA],undefined);
 alternar();assert.notEqual(s.luzes[0].enabled,false);assert.equal(s.luzes[0].intensity,.4);assert.ok(s.itens[0].metadata[NEVOA]);
});
test('a hora do dia passa para a Lanterna e volta ao desligar',()=>{
 const estado={v:1,looks:[{time:{enabled:true,hour:23},filters:[]},{zone:'z1'}]};
 const ida=trocarNoite({estado,noite:undefined,desenhar:true});
 assert.equal(ida.noite.hour,23);assert.equal(ida.visuais[0].time.enabled,false);assert.equal(ida.visuais[1].zone,'z1');
 const depois={...estado,looks:ida.visuais};
 assert.equal(trocarNoite({estado:depois,noite:ida.noite,desenhar:true}),null);
 const volta=trocarNoite({estado:depois,noite:{...ida.noite,hour:5},desenhar:false});
 assert.deepEqual([volta.visuais[0].time.enabled,volta.visuais[0].time.hour,volta.noite],[true,5,undefined]);
 assert.equal(trocarNoite({estado,noite:undefined,desenhar:false}),null);
});
const parede=(pontos,extra={})=>({type:'WALL',visible:true,doubleSided:true,position:{x:0,y:0},rotation:0,scale:{x:1,y:1},points:pontos,...extra});
test('a luz para na parede e segue nas outras direções',()=>{
 const luz={x:0,y:0,alcance:1000};
 const p=trechos([parede([{x:300,y:-200},{x:300,y:200}])]);
 const a=alcances(luz,p,150);
 assert.ok(Math.abs(a[0]-300)<1e-6);assert.equal(a[DIRECOES/2],1000);assert.equal(a[DIRECOES/4],1000);
 assert.equal(alcances(luz,trechos([parede([{x:300,y:-200},{x:300,y:200}],{visible:false})]),150)[0],1000);
 const atras=alcances({...luz,x:20,y:0},trechos([parede([{x:0,y:-200},{x:0,y:200}])]),150);
 assert.equal(atras[DIRECOES/2],1000,'em cima da parede ilumina os dois lados');
});
test('parede de um lado só barra apenas de um lado',()=>{
 const p=trechos([parede([{x:0,y:-500},{x:0,y:500}],{doubleSided:false})]);
 const direita=alcances({x:300,y:0,alcance:1000},p,150)[DIRECOES/2],esquerda=alcances({x:-300,y:0,alcance:1000},p,150)[0];
 assert.deepEqual([direita,esquerda].map(Math.round).sort((a,b)=>a-b),[300,1000]);
});
test('empacotar guarda duas distâncias por número sem perder precisão',()=>{
 const longe=Float64Array.from({length:DIRECOES},(_,i)=>i*7),f=empacotar(longe,1200);
 const abrir=v=>[Math.floor(v/4096),v%4096].map(q=>q*1200/4095);
 assert.equal(f.length,32);
 [...abrir(f[3].x),...abrir(f[3].y),...abrir(f[3].z)].forEach((d,k)=>assert.ok(Math.abs(d-longe[15+k])<.2));
});
test('o programa não muda ao ligar, desligar, mover ou pôr luz dentro das vagas',()=>{
 assert.deepEqual([vagas(0),vagas(4),vagas(5),vagas(2,8),vagas(40)],[4,4,8,8,16]);
 assert.equal(programa(4),programa(4));
 const itens=[token({},{rotation:0})];
 const acesas=luzesNoMapa([{id:'a',item:'t1'},{id:'b',item:'t1',intensity:0},{id:'c',item:'t1',enabled:false},{id:'d',item:'sumiu'}],itens,150);
 assert.deepEqual(acesas.map(l=>[l.id,l.alcance]),[['a',1200]]);
 const nomes=l=>valores({n:4,luzes:l,unidade:150,clima:climaDaHora(23),sombraDe:x=>empacotar(alcances(x,[],150),x.alcance)}).map(u=>u.name).join();
 assert.equal(nomes(acesas),nomes([]));
 const usados=new Set(nomes([]).split(','));
 for(const [,nome] of programa(4).matchAll(/uniform (?:float|vec\d) (\w+);/g))if(!['time','camada'].includes(nome))assert.ok(usados.has(nome),nome);
});
test('hora que passa sozinha dá a volta na meia-noite',()=>{
 assert.equal(horaAgora({hour:23,pace:1,since:1000},1000+3*60000),2);
 assert.ok(climaDaHora(23).bright<climaDaHora(12).bright);assert.ok(Number.isFinite(climaDaHora(24).bright));
});
test('a noite não disputa a camada POST_PROCESS com o Tempest!',async()=>{
 const {readFile}=await import('node:fs/promises');
 const desenho=await readFile('lanterna/desenho.js','utf8');
 assert.doesNotMatch(desenho,/POST_PROCESS/);assert.match(desenho,/layer\('RULER'\)/);
 assert.doesNotMatch(programa(4),/scene/);
 assert.deepEqual(CAMADAS.map(c=>c.mistura),['COLOR','MODULATE']);
});
test('luz "dia e noite" do Tempest! passa a respeitar as paredes',()=>{
 const s=sala([],[{id:'x',item:'outro',day:true}]);
 assert.equal(s.luzes[0].day??false,false);assert.equal(s.luzes[0].walls,false);
});
