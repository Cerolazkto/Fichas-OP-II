// Desenho da noite e das luzes, no lugar do Tempest!.
// O Tempest! confere cada parede em cada ponto da tela, dentro da placa de vídeo. Aqui as paredes são
// calculadas uma vez no processador: para cada luz, até onde ela chega em 160 direções. A placa só lê
// esses números, então mudar luzes, portas ou tokens nunca obriga a preparar o programa de novo.
// A noite é pintada por cima do mapa e por baixo da névoa, misturando cores. Ela não usa a camada
// POST_PROCESS: lá cada efeito recebe a cena sem os outros, e um efeito do Tempest! apagaria a noite.
// São duas camadas com o mesmo programa: uma tira a saturação, a outra escurece e tinge.
// Cores, curvas da hora e brilho seguem o Tempest! (MIT, Jonathan Jorand), para a cena ficar igual.
import {completar,acesa} from './nucleo.js';

const FOLHAS=32,POR_FOLHA=5;
export const DIRECOES=FOLHAS*POR_FOLHA;
export const MAXIMO=16;
const PASSOS=4095;

const misturar=(a,b,t)=>a+(b-a)*t;
const CORES={dawn:'#ffc89a',day:'#ffffff',dusk:'#ff9a52',night:'#3c4f8f'};
const FASES={
 dawn:{bright:.95,sat:.92,amount:.45},day:{bright:1,sat:1,amount:.2},
 dusk:{bright:.88,sat:1.05,amount:.5},night:{bright:.68,sat:.4,amount:.9}
};
const RELOGIO=[[0,'night'],[4.5,'night'],[6,'dawn'],[9,'day'],[16.5,'day'],[19,'dusk'],[21.5,'night'],[24,'night']];

const rgb=cor=>{const n=Number.parseInt(cor.slice(1),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];};
const ponto3=([x,y,z])=>({x,y,z});
function tinta(cor,forca){const c=rgb(cor),m=Math.max(...c,.001);return c.map(v=>misturar(1,v/m,forca));}

/** Hora de agora, contando o tempo que passa sozinho (pace = minutos reais por hora do jogo). */
export function horaAgora(noite,agora){
 const hora=noite.hour??12;
 if(!noite.pace||!noite.since)return hora;
 return (((hora+Math.max(0,agora-noite.since)/6e4/noite.pace)%24)+24)%24;
}
export function climaDaHora(hora,cores={}){
 const i=Math.max(0,RELOGIO.findIndex(([h],k)=>hora>=h&&hora<=(RELOGIO[k+1]?.[0]??-1)));
 const [h0,a]=RELOGIO[i],[h1,b]=RELOGIO[i+1];
 const t=(hora-h0)/(h1-h0),s=t*t*(3-2*t);
 const ca=tinta(cores[a]??CORES[a],FASES[a].amount),cb=tinta(cores[b]??CORES[b],FASES[b].amount);
 const entre=k=>misturar(FASES[a][k],FASES[b][k],s);
 return {tint:ponto3(ca.map((v,k)=>misturar(v,cb[k],s))),bright:entre('bright'),sat:entre('sat')};
}

const noMapa=(p,item)=>{
 const g=(item.rotation??0)*Math.PI/180,x=p.x*(item.scale?.x??1),y=p.y*(item.scale?.y??1);
 return {x:item.position.x+x*Math.cos(g)-y*Math.sin(g),y:item.position.y+x*Math.sin(g)+y*Math.cos(g)};
};
/** Trechos retos das paredes criadas pelo Dynamic Fog. */
export function trechos(itens){
 const saida=[];
 for(const item of itens){
  if(item.type!=='WALL'||!item.visible)continue;
  const pontos=item.points.map(p=>noMapa(p,item));
  for(let i=1;i<pontos.length;i++){
   const a=pontos[i-1],b=pontos[i];
   if(Math.hypot(b.x-a.x,b.y-a.y)>.5)saida.push({ax:a.x,ay:a.y,bx:b.x,by:b.y,umLado:!item.doubleSided});
  }
 }
 return saida;
}

/** Até onde a luz chega em cada direção, parando na primeira parede. */
export function alcances(luz,paredes,unidade){
 const longe=new Float64Array(DIRECOES).fill(luz.alcance);
 const passo=2*Math.PI/DIRECOES;
 for(const p of paredes){
  const ax=p.ax-luz.x,ay=p.ay-luz.y,dx=p.bx-p.ax,dy=p.by-p.ay,comprimento=Math.hypot(dx,dy);
  const t=Math.min(1,Math.max(0,-(ax*dx+ay*dy)/(comprimento*comprimento)));
  if(Math.hypot(ax+dx*t,ay+dy*t)>luz.alcance)continue;
  // De que lado da parede a luz está, e se está em cima dela (ilumina os dois lados, como no Tempest!).
  const lado=(ax*dy-ay*dx)/comprimento,aoLongo=-(ax*dx+ay*dy)/comprimento,folga=unidade*.25;
  if(p.umLado&&lado<0)continue;
  if(Math.abs(lado)<folga&&aoLongo>-folga&&aoLongo<comprimento+folga)continue;
  const inicio=Math.atan2(ay,ax);
  let giro=Math.atan2(ay+dy,ax+dx)-inicio;
  if(giro>Math.PI)giro-=2*Math.PI;else if(giro<-Math.PI)giro+=2*Math.PI;
  const de=Math.min(inicio,inicio+giro),ate=Math.max(inicio,inicio+giro);
  for(let k=Math.ceil(de/passo);k*passo<=ate;k++){
   const c=Math.cos(k*passo),s=Math.sin(k*passo),divisor=c*dy-s*dx;
   if(Math.abs(divisor)<1e-9)continue;
   const r=(ax*dy-ay*dx)/divisor,i=((k%DIRECOES)+DIRECOES)%DIRECOES;
   if(r>0&&r<longe[i])longe[i]=r;
  }
 }
 return longe;
}
/** Seis distâncias por vec3 (duas em cada número); a última repete a primeira da folha seguinte. */
export function empacotar(longe,alcance){
 const q=i=>Math.round(Math.min(1,longe[i%DIRECOES]/alcance)*PASSOS);
 return Array.from({length:FOLHAS},(_,f)=>{const i=f*POR_FOLHA;return {x:q(i)*4096+q(i+1),y:q(i+2)*4096+q(i+3),z:q(i+4)*4096+q(i+5)};});
}

/** Luzes acesas, com posição e alcance no mapa. */
export function luzesNoMapa(luzes,itens,unidade){
 const porId=new Map(itens.map(i=>[i.id,i]));
 return luzes.map(completar).flatMap(l=>{
  if(!acesa(l))return [];
  const item=porId.get(l.item);
  if(l.item&&!item)return [];
  let centro=item?item.position:{x:l.x,y:l.y},borda=0;
  if(item?.type==='SHAPE'){
   if(item.shapeType==='RECTANGLE')centro=noMapa({x:item.width/2,y:item.height/2},item);
   borda=(Math.abs(item.width*(item.scale?.x??1))+Math.abs(item.height*(item.scale?.y??1)))/4;
  }
  return [{...l,x:centro.x,y:centro.y,alcance:l.radius*unidade+borda,claro:Math.min(l.bright,l.radius)*unidade+borda,rumo:(item?.rotation??0)+l.aim}];
 }).slice(0,MAXIMO);
}

/** Vagas de luz no programa. Só cresce: assim pôr uma luz raramente obriga a preparar outro. */
export const vagas=(quantas,antes=0)=>Math.max(antes,[4,8,16].find(v=>v>=quantas)??MAXIMO);

function busca(i,de,ate){
 if(ate-de===1)return `return s${i}_${de};`;
 const m=(de+ate)/2;
 return `if(k<${m}.0){${busca(i,de,m)}}else{${busca(i,m,ate)}}`;
}
export function programa(n){
 const luz=i=>`
uniform vec3 l${i}_pos;
uniform vec3 l${i}_cor;
uniform vec3 l${i}_anim;
uniform vec3 l${i}_cone;
uniform vec3 l${i}_modo;
${Array.from({length:FOLHAS},(_,f)=>`uniform vec3 s${i}_${f};`).join('\n')}
vec3 folha${i}(float k){${busca(i,0,FOLHAS)}}`;
 const somar=i=>`
  d=p-l${i}_pos.xy;
  dist=length(d);
  if(dist<l${i}_pos.z){
   float a=forca(dist,l${i}_pos.z,l${i}_anim,l${i}_modo,${i}.0*2.3);
   if(l${i}_cone.z>-1.5){
    float ao=dot(d,vec2(l${i}_cone.x,l${i}_cone.y));
    a*=max(smoothstep(l${i}_modo.z*dist,l${i}_cone.z*dist,ao),1.0-smoothstep(0.0,unit*0.5,dist));
   }
   if(a>0.001){
    float g=atan(d.y,d.x)*${(DIRECOES/(2*Math.PI)).toFixed(6)};
    if(g<0.0)g+=${DIRECOES}.0;
    float k=min(floor(g/${POR_FOLHA}.0),${FOLHAS-1}.0);
    a*=livre(folha${i}(k),g-k*${POR_FOLHA}.0,dist,l${i}_pos.z);
   }
   cor+=l${i}_cor*a;
   total=1.0-(1.0-total)*(1.0-a);
  }`;
 return `
uniform float time;
uniform float camada;
uniform float unit;
uniform vec3 tinta;
uniform vec3 tom;
float ruido(float x){
 float i=floor(x);float f=fract(x);f=f*f*(3.0-2.0*f);
 return mix(fract(sin(mod(i,512.0)*12.9898)*4375.85),fract(sin(mod(i+1.0,512.0)*12.9898)*4375.85),f);
}
float forca(float dist,float alcance,vec3 anim,vec3 modo,float semente){
 float c=mod(time,1000.0)*anim.z;
 float claro=modo.x;
 float brilho=1.0;
 if(modo.y<0.5)brilho=1.0-anim.y*(0.18+0.12*sin(c*11.0+semente))*(0.6+0.4*ruido(c*7.0+semente*31.0));
 else if(modo.y<1.5)brilho=1.0-anim.y*0.55*(0.5+0.5*sin(c*2.4+semente));
 else{
  float onda=0.5+0.5*sin(c*1.1+semente);
  brilho=1.0-anim.y*0.2*onda;
  float vai=1.0-anim.y*0.18*onda;
  claro*=vai;alcance*=vai;
 }
 float forte=1.0-smoothstep(claro*0.84,claro*1.12+0.5,dist);
 float fraca=0.5*(1.0-smoothstep(min(claro,alcance-1.0),alcance,dist));
 return clamp(max(forte,fraca)*anim.x*brilho,0.0,1.0);
}
float parou(float dist,float limite){return 1.0-smoothstep(0.0,unit*0.06,dist-limite);}
float livre(vec3 f,float g,float dist,float alcance){
 vec3 a=floor(f/4096.0);
 vec3 b=f-a*4096.0;
 vec2 par;
 if(g<1.0)par=vec2(a.x,b.x);
 else if(g<2.0)par=vec2(b.x,a.y);
 else if(g<3.0)par=vec2(a.y,b.y);
 else if(g<4.0)par=vec2(b.y,a.z);
 else par=vec2(a.z,b.z);
 par=max(par*alcance/${PASSOS}.0,vec2(1.0));
 float t=clamp(g-floor(min(g,4.0)),0.0,1.0);
 // Mesma parede: a distância exata entre as duas direções. Quina: passagem suave de uma para a outra.
 if(abs(par.x-par.y)<0.35*min(par.x,par.y))return parou(dist,par.x*par.y/mix(par.y,par.x,t));
 return mix(parou(dist,par.x),parou(dist,par.y),t);
}
${Array.from({length:n},(_,i)=>luz(i)).join('\n')}
vec4 luzes(vec2 p){
 vec3 cor=vec3(0.0);
 float total=0.0;
 vec2 d;
 float dist;
${Array.from({length:n},(_,i)=>somar(i)).join('\n')}
 return vec4(cor/max(total,0.0001)*min(total*3.0,1.0),total);
}
half4 main(float2 coord){
 vec4 luz=luzes(coord);
 // Preto no modo COLOR deixa o que está embaixo em tons de cinza, na medida da opacidade.
 if(camada<0.5)return half4(0.0,0.0,0.0,half((1.0-min(tom.y,1.0))*(1.0-luz.a)));
 vec3 fator=mix(tinta*tom.x,mix(vec3(1.0),luz.rgb*1.25,0.45),luz.a);
 // Luzes somadas passam de 1: divide pelo maior canal para não perder a cor.
 fator/=max(1.0,max(fator.r,max(fator.g,fator.b)));
 return half4(half3(clamp(fator,0.0,1.0)),1.0);
}`;
}

const VAZIA=Array.from({length:FOLHAS},()=>({x:0,y:0,z:0}));
/** As duas camadas, de baixo para cima. */
export const CAMADAS=[{nome:'cinza',mistura:'COLOR'},{nome:'cor',mistura:'MODULATE'}];
/** Valores do programa. sombraDe(luz) devolve as distâncias já empacotadas. */
export function valores({n,luzes,unidade,clima,sombraDe}){
 const u=(name,value)=>({name,value});
 const saida=[u('unit',unidade),u('tinta',clima.tint),u('tom',{x:clima.bright,y:clima.sat,z:0})];
 for(let i=0;i<n;i++){
  const l=luzes[i];
  const cone=l?.shape==='cone',rumo=(l?.rumo??0)*Math.PI/180,meio=(l?.spread??60)*Math.PI/360,borda=Math.min(Math.PI/22,meio*.5);
  const modo=l?['flicker','pulse','breathe'].indexOf(l.animation):0;
  saida.push(
   u(`l${i}_pos`,l?{x:l.x,y:l.y,z:l.alcance}:{x:0,y:0,z:0}),
   u(`l${i}_cor`,ponto3(l?rgb(l.color):[0,0,0])),
   u(`l${i}_anim`,l?{x:l.intensity,y:l.flicker,z:l.speed}:{x:0,y:0,z:0}),
   u(`l${i}_cone`,cone?{x:Math.sin(rumo),y:-Math.cos(rumo),z:Math.cos(Math.max(meio-borda,0))}:{x:0,y:0,z:-2}),
   u(`l${i}_modo`,{x:l?.claro??0,y:Math.max(0,modo),z:cone?Math.cos(Math.min(meio+borda,Math.PI)):0}));
  (l?sombraDe(l):VAZIA).forEach((v,f)=>saida.push(u(`s${i}_${f}`,v)));
 }
 return saida;
}
