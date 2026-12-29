import OBR,{buildEffect} from './obr-sdk.js';
import {ID,NOITE,TEMPEST} from './nucleo.js';
import {CAMADAS,alcances,climaDaHora,empacotar,horaAgora,luzesNoMapa,programa,trechos,vagas,valores} from './noite.js';

const EFEITO=`${ID}/desenho/`;
const avisar=erro=>console.error('[Lanterna única]',erro);

/** Desenha a noite e as luzes na tela de cada pessoa da sala. */
export function iniciarDesenho(){
 let cena={},itens=[],paredes=[],assinatura='',unidade=150;
 let pronta=false,n=0,postos=[],enviado='',sombras=new Map(),timer,relogio,esperaParedes,fila=Promise.resolve();

 const sombraDe=luz=>{
  const chave=[luz.x,luz.y,luz.alcance].join();
  let s=sombras.get(chave);
  if(!s){s=empacotar(alcances(luz,paredes,unidade),luz.alcance);if(sombras.size>200)sombras.clear();sombras.set(chave,s);}
  return s;
 };
 async function desenhar(){
  clearTimeout(relogio);
  const noite=cena[NOITE];
  if(!pronta||!noite?.enabled){
   if(postos.length){const ids=postos;postos=[];enviado='';await OBR.scene.local.deleteItems(ids);}
   return;
  }
  const luzes=luzesNoMapa(cena[TEMPEST]?.lamps??[],itens,unidade);
  const cabem=vagas(luzes.length,n);
  const uniforms=valores({n:cabem,luzes,unidade,clima:climaDaHora(horaAgora(noite,Date.now()),noite.colors),sombraDe});
  const texto=JSON.stringify(uniforms);
  const daCamada=k=>[{name:'camada',value:k},...uniforms];
  if(!postos.length||cabem!==n){
   const velhos=postos,sksl=programa(cabem);
   const efeitos=CAMADAS.map((c,k)=>buildEffect().id(EFEITO+crypto.randomUUID()).name(`Noite (${c.nome})`).effectType('VIEWPORT').sksl(sksl).uniforms(daCamada(k)).blendMode(c.mistura).position({x:0,y:0}).layer('RULER').zIndex(1000001+k).disableAutoZIndex(true).locked(true).disableHit(true).build());
   // Tira a antiga antes: as duas juntas escureceriam em dobro.
   postos=[];
   if(velhos.length)await OBR.scene.local.deleteItems(velhos);
   await OBR.scene.local.addItems(efeitos);
   postos=efeitos.map(e=>e.id);n=cabem;enviado=texto;
  }else if(texto!==enviado){
   await OBR.scene.local.updateItems(postos,lista=>{for(const i of lista)i.uniforms=daCamada(postos.indexOf(i.id));});
   enviado=texto;
  }
  if(noite.pace)relogio=setTimeout(pedir,5000);
 }
 // Junta mudanças próximas e nunca desenha duas vezes ao mesmo tempo.
 function pedir(){clearTimeout(timer);timer=setTimeout(()=>{fila=fila.then(desenhar).catch(avisar);},30);}
 function lerParedes(locais){
  const novas=trechos(locais),texto=JSON.stringify(novas);
  if(texto===assinatura)return;
  // Uma porta ou o próprio Dynamic Fog muda várias paredes em seguida.
  clearTimeout(esperaParedes);
  esperaParedes=setTimeout(()=>{paredes=novas;assinatura=texto;sombras.clear();pedir();},100);
 }
 async function abrir(aberta){
  pronta=aberta;clearTimeout(esperaParedes);postos=[];enviado='';paredes=[];assinatura='';sombras.clear();
  if(!aberta)return;
  const [metadados,lista,locais,dpi]=await Promise.all([OBR.scene.getMetadata(),OBR.scene.items.getItems(),OBR.scene.local.getItems(),OBR.scene.grid.getDpi()]);
  cena=metadados;itens=lista;unidade=dpi;
  const sobras=locais.filter(i=>i.id.startsWith(EFEITO)).map(i=>i.id);
  if(sobras.length)await OBR.scene.local.deleteItems(sobras);
  lerParedes(locais);pedir();
 }
 OBR.scene.onReadyChange(p=>abrir(p).catch(avisar));
 OBR.scene.onMetadataChange(m=>{cena=m;pedir();});
 OBR.scene.items.onChange(l=>{itens=l;pedir();});
 OBR.scene.local.onChange(lerParedes);
 OBR.scene.grid.onChange(()=>OBR.scene.grid.getDpi().then(d=>{unidade=d;sombras.clear();pedir();}).catch(avisar));
 OBR.scene.isReady().then(abrir).catch(avisar);
}
