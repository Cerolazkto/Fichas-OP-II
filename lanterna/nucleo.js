// Regras que mantêm a luz do Dynamic Fog e a do Tempest! iguais.
// Este arquivo não conhece o Owlbear: recebe itens e luzes, devolve o que mudar.

export const ID='io.github.cerolazkto.lanterna';
export const NEVOA='rodeo.owlbear.dynamic-fog/light';
export const TEMPEST='com.tempest/state';
export const TEMPEST_AJUSTES='com.tempest/settings';
export const TEMPEST_TOKEN='com.tempest/lumiere';
export const TEMPEST_ICONE='com.tempest/icone-lumiere';
// Marcas desta extensão no token.
export const ELO=`${ID}/elo`;
export const SEPARADA=`${ID}/separada`;
export const ALTERNAR=`${ID}/alternar`;
export const JUNTAR=`${ID}/juntar`;
// Hora do dia da cena, quando quem desenha é a Lanterna única.
export const NOITE=`${ID}/noite`;
export const CONFIG=`${ID}/config`;

export const LIMITE_PADRAO=16;
const MARCAS=[NEVOA,TEMPEST_TOKEN,TEMPEST_ICONE,ELO,SEPARADA,ALTERNAR,JUNTAR];

const objeto=v=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const numero=(v,padrao)=>typeof v==='number'&&Number.isFinite(v)?v:padrao;
const limitar=(v,min,max)=>Math.min(max,Math.max(min,v));
const meio=v=>Math.round(v*2)/2;
const centesimo=v=>Math.round(v*100)/100;
// Sempre entre -180 e 180, como o Tempest! espera.
export const girar=g=>{const r=((g%360)+360)%360;return r>180?r-360:r;};

export function lerConfig(valor){
 const c=objeto(valor)?valor:{};
 return {auto:c.auto!==false,desenhar:c.desenhar!==false,giro:[0,90,180,270].includes(c.giro)?c.giro:0};
}

// O Tempest! não grava o que está no valor padrão, então é preciso completar ao ler.
const PADRAO={x:0,y:0,radius:8,color:'#ffb15c',intensity:.9,animation:'flicker',flicker:.5,speed:1,day:false,shape:'circle',spread:60,aim:0,zone:'scene',walls:true,enabled:true};
export const completar=l=>{const c={...PADRAO,...l};return {...c,bright:numero(l.bright,c.radius/2)};};
const enxugar=l=>Object.fromEntries(Object.entries(l).filter(([k,v])=>k==='bright'?v!==l.radius/2:v!==PADRAO[k]));

/** Só imagens e círculos: nas outras formas o Dynamic Fog acende a luz no canto, não no centro. */
export const aceita=item=>item.type==='IMAGE'||(item.type==='SHAPE'&&item.shapeType==='CIRCLE');

// No círculo desenhado, o Tempest! mede a luz a partir da borda; a névoa, a partir do centro.
const borda=item=>item.type==='SHAPE'?Math.abs(numero(item.width,0)*numero(item.scale?.x,1))/2:0;

// Apagada pela Lanterna única = brilho 0. O Tempest! refaz todo o desenho quando uma luz some da
// lista; mudar só o brilho não custa nada.
export const acesa=l=>l.enabled!==false&&l.intensity>0;
const acender=(l,brilho)=>({...l,enabled:true,intensity:l.intensity>0?l.intensity:brilho||PADRAO.intensity});

const assinarNevoa=n=>JSON.stringify([n.attenuationRadius,n.outerAngle??360,(n.outerAngle??360)<360?girar(numero(n.rotation,0)):0]);
const assinarLuz=(l,giro)=>JSON.stringify([acesa(l),l.radius,l.shape==='cone'?[l.spread,l.aim,giro]:0]);

// Os valores padrão são os da "tocha" do Tempest!.
const luzNova=(item,id,desenhar)=>completar({walls:!desenhar,id,item:item.id,x:Math.round(item.position?.x??0),y:Math.round(item.position?.y??0)});
function nevoaNova(item){
 // Personagem enxerga com a própria luz; objeto só aparece quando alguém o vê.
 const personagem=item.layer==='CHARACTER'||item.layer==='MOUNT';
 return {sourceRadius:25,falloff:.2,lightType:personagem?'PRIMARY':'SECONDARY'};
}
function nevoaDaLuz(base,luz,item,{dpi,giro}){
 const n={...base,attenuationRadius:centesimo(luz.radius*dpi+borda(item))};
 if(luz.shape==='cone'){
  n.outerAngle=luz.spread;n.innerAngle=Math.round(luz.spread*.75);n.rotation=girar(luz.aim+giro);
 }else{n.outerAngle=360;n.innerAngle=360;}
 return n;
}
function luzDaNevoa(luz,n,item,{dpi,giro}){
 const raio=limitar(centesimo((numero(n.attenuationRadius,6*dpi)-borda(item))/dpi),.5,40);
 const nova={...luz,radius:raio,bright:limitar(meio(raio*(luz.radius>0?luz.bright/luz.radius:.5)),0,raio)};
 const angulo=numero(n.outerAngle,360);
 if(angulo<360){nova.shape='cone';nova.spread=limitar(angulo,10,180);nova.aim=girar(numero(n.rotation,0)-giro);}
 else nova.shape='circle';
 return nova;
}

/**
 * Luz posta agora, com a extensão aberta. As que já estavam na cena ficam como estão:
 * juntar todas de uma vez pesa demais no Tempest!.
 * vistos: Map(id do token -> tinha luz) da leitura anterior; null na primeira leitura da cena.
 */
export function ehNova(item,vistos){
 if(!vistos)return false;
 const m=item.metadata||{};
 const copia=objeto(m[ELO])&&m[ELO].id!==item.id;
 return copia||vistos.get(item.id)===false||(!vistos.has(item.id)&&m[TEMPEST_ICONE]!==undefined);
}
export const temLuz=item=>[NEVOA,TEMPEST_TOKEN,TEMPEST_ICONE].some(k=>item.metadata?.[k]!==undefined);

/** Disjuntor: recusa gravar quando há gravações demais em pouco tempo ou falhas seguidas. */
export function criarDisjuntor({maximo=20,janela=10000,falhas=3}={}){
 let horas=[],seguidas=0,aberto=false;
 return {
  get aberto(){return aberto;},
  gravou(agora){horas=horas.filter(h=>agora-h<janela);horas.push(agora);seguidas=0;if(horas.length>=maximo)aberto=true;},
  falhou(){if(++seguidas>=falhas)aberto=true;}
 
 };
}

/**
 * Passa a hora do dia do Tempest! para a Lanterna única, ou devolve.
 * Sem hora do dia, o Tempest! não desenha luz nenhuma, mas o painel dele continua editando todas.
 * Devolve null quando não há o que mudar.
 */
export function trocarNoite({estado,noite,desenhar}){
 const visuais=Array.isArray(estado?.looks)?estado.looks:[];
 const i=visuais.findIndex(v=>objeto(v)&&(v.zone??'scene')==='scene');
 const hora=objeto(visuais[i]?.time)?visuais[i].time:{};
 const comHora=time=>i<0?[{zone:'scene',time},...visuais]:visuais.map((v,k)=>k===i?{...v,time}:v);
 if(desenhar){
  if(hora.enabled===true)return {noite:hora,visuais:comHora({...hora,enabled:false})};
  return objeto(noite)?null:{noite:{...hora,enabled:false}};
 }
 if(!objeto(noite))return null;
 return {noite:undefined,visuais:noite.enabled?comHora(noite):visuais,devolver:true};
}

/** Tira do Tempest! as luzes juntadas e desfaz a ligação. A luz da névoa fica. */
export function desfazer({itens,luzes}){
 const tokens=new Map(),fora=new Set();
 for(const item of itens){
  const m=item.metadata||{};
  if(!objeto(m[ELO]))continue;
  const muda={[ELO]:undefined};
  if(objeto(m[ELO].guardada)&&!m[NEVOA])muda[NEVOA]=m[ELO].guardada;
  if(m[TEMPEST_ICONE]===undefined){fora.add(item.id);muda[TEMPEST_TOKEN]=undefined;}
  tokens.set(item.id,muda);
 }
 return {luzes:luzes.filter(l=>!fora.has(l.item)),tokens};
}

/** Texto que só muda quando algo importante para as luzes muda (mover o token não conta). */
export const resumo=itens=>JSON.stringify(itens.flatMap(i=>{
 const m=i.metadata||{};
 return MARCAS.some(k=>m[k]!==undefined)?[[i.id,i.layer,MARCAS.map(k=>m[k]??0)]]:[];
}));

/**
 * Compara cada token com a última vez em que as duas luzes estavam iguais.
 * Quem mudou desde então manda; a outra acompanha.
 * Devolve {luzes: lista nova ou null, tokens: Map(id -> {chave: valor|undefined}), cheia}.
 */
export function planejar({itens,luzes,dpi=150,config=lerConfig(),limite=LIMITE_PADRAO,novoId,nova=()=>false}){
 const medidas={dpi,giro:config.giro};
 const trocadas=new Map(),removidas=new Set(),criadas=[],tokens=new Map();
 let cheia=false;
 // Quem desenha as luzes paradas nas paredes é a Lanterna única: no Tempest! esse cálculo trava o navegador.
 const porItem=new Map(luzes.map(l=>{
  const c=completar(l);
  // "Dia e noite" também sai: ela brilharia através das paredes.
  if(config.desenhar&&(c.walls!==false||c.day)){c.walls=false;c.day=false;trocadas.set(c.id,c);}
  return [c.item,c];
 }));
 for(const item of itens){
  const m=item.metadata||{};
  if(!aceita(item)||!MARCAS.some(k=>m[k]!==undefined))continue;
  const marcador=m[TEMPEST_ICONE]!==undefined,etiqueta=marcador||m[TEMPEST_TOKEN]!==undefined;
  const muda={};
  let nevoa=objeto(m[NEVOA])?m[NEVOA]:undefined;
  let luz=porItem.get(item.id);
  // Uma cópia do token leva o elo do original: só vale se for deste token.
  let elo=objeto(m[ELO])&&m[ELO].id===item.id?m[ELO]:undefined;
  const alternar=m[ALTERNAR]!==undefined,juntar=m[JUNTAR]!==undefined;
  if(alternar)muda[ALTERNAR]=undefined;
  const fechar=()=>{if(Object.keys(muda).length)tokens.set(item.id,muda);};

  if(m[SEPARADA]!==undefined){if(m[ELO]!==undefined)muda[ELO]=undefined;fechar();continue;}
  // Etiqueta sem luz: o Tempest! ainda vai criar a dele (cópia de token, por exemplo).
  if(etiqueta&&!luz){fechar();continue;}
  if(elo&&elo.nevoa==='apagada'&&nevoa&&!luz){elo=undefined;muda[ELO]=undefined;}

  const guardarElo=(n,l,guardada)=>{
   const novo={id:item.id,nevoa:n?assinarNevoa(n):'apagada',luz:assinarLuz(l,config.giro),brilho:l.intensity>0?l.intensity:elo?.brilho??PADRAO.intensity,...(guardada?{guardada}:{})};
   if(JSON.stringify(novo)!==JSON.stringify(m[ELO]))muda[ELO]=novo;
  };
  const porNevoa=n=>{muda[NEVOA]=n;nevoa=n;};
  const porLuz=l=>{if(JSON.stringify(enxugar(l))!==JSON.stringify(enxugar(luz)))trocadas.set(l.id,l);luz=l;};

  if(!elo){
   if(!nevoa&&!luz&&!juntar){if(m[ELO]!==undefined)muda[ELO]=undefined;fechar();continue;}
   if(!juntar&&!(config.auto&&nova(item))){fechar();continue;}
   if(!luz){
    if(luzes.length-removidas.size+criadas.length>=limite){cheia=true;if(juntar)muda[JUNTAR]=undefined;fechar();continue;}
    luz=luzNova(item,novoId(),config.desenhar);
    if(nevoa)luz=luzDaNevoa(luz,nevoa,item,medidas);
    criadas.push(luz);muda[TEMPEST_TOKEN]=luz.id;
   }else if(nevoa&&acesa(luz))porLuz(luzDaNevoa(luz,nevoa,item,medidas));
   if(!nevoa&&acesa(luz))porNevoa(nevoaDaLuz(nevoaNova(item),luz,item,medidas));
   if(juntar)muda[JUNTAR]=undefined;
   guardarElo(nevoa,luz);fechar();continue;
  }
  if(juntar)muda[JUNTAR]=undefined;

  if(!luz){ // Apagaram a luz no Tempest!: a da névoa sai junto.
   if(nevoa)muda[NEVOA]=undefined;
   muda[ELO]=undefined;fechar();continue;
  }
  if(!nevoa&&elo.nevoa!=='apagada'){ // Apagaram a luz no Dynamic Fog.
   muda[ELO]=undefined;
   // Ícone solto no mapa é do Tempest!: fica lá, só deixa de ser espelhado.
   if(marcador)muda[SEPARADA]=true;
   else{removidas.add(luz.id);muda[TEMPEST_TOKEN]=undefined;}
   fechar();continue;
  }
  if(alternar)porLuz(acesa(luz)?{...luz,intensity:0}:acender(luz,elo.brilho));
  const luzMudou=assinarLuz(luz,config.giro)!==elo.luz;
  let guardada=elo.guardada;
  if(luzMudou){
   if(!acesa(luz)){
    if(nevoa){guardada=nevoa;muda[NEVOA]=undefined;nevoa=undefined;}
   }else{
    const nova=nevoaDaLuz(nevoa??guardada??nevoaNova(item),luz,item,medidas);
    if(!nevoa||assinarNevoa(nova)!==assinarNevoa(nevoa))porNevoa(nova);
    guardada=undefined;
   }
  }else if(nevoa&&assinarNevoa(nevoa)!==elo.nevoa){
   const nova=luzDaNevoa(luz,nevoa,item,medidas);
   porLuz(elo.nevoa==='apagada'?acender(nova,elo.brilho):nova);
   guardada=undefined;
  }
  guardarElo(nevoa,luz,guardada);fechar();
 }
 const mudou=trocadas.size||removidas.size||criadas.length;
 return {luzes:mudou?[...luzes.filter(l=>!removidas.has(l.id)).map(l=>trocadas.has(l.id)?enxugar(trocadas.get(l.id)):l),...criadas.map(enxugar)]:null,tokens,cheia};
}
