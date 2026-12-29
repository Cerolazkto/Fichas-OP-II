import OBR,{buildEffect} from './obr-sdk.js';
import {ID,NOITE,TEMPEST} from './nucleo.js';
import {alcances,climaDaHora,empacotar,horaAgora,luzesNoMapa,programa,trechos,vagas,valores} from './noite.js';

const EFEITO=`${ID}/desenho/`;
const avisar=erro=>console.error('[Lanterna única]',erro);

/** Desenha a noite e as luzes na tela de cada pessoa da sala. */
export function iniciarDesenho(){
 let cena={},itens=[],paredes=[],assinatura='',unidade=150,nevoa=null,preenchida=false,corNevoa='#000000',mestre=true;
 let pronta=false,n=0,posto=null,enviado='',sombras=new Map(),timer,relogio,esperaParedes,fila=Promise.resolve();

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
   if(posto){const id=posto;posto=null;enviado='';await OBR.scene.local.deleteItems([id]);}
   return;
  }
  const luzes=luzesNoMapa(cena[TEMPEST]?.lamps??[],itens,unidade);
  const cabem=vagas(luzes.length,n);
  nevoa=!mestre&&(preenchida||itens.some(i=>i.layer==='FOG'))?corNevoa:null;
  const uniforms=valores({n:cabem,luzes,unidade,clima:climaDaHora(horaAgora(noite,Date.now()),noite.colors),nevoa,sombraDe});
  if(!posto||cabem!==n){
   const velho=posto,id=EFEITO+crypto.randomUUID();
   const efeito=buildEffect().id(id).name('Noite').effectType('VIEWPORT').sksl(programa(cabem)).uniforms(uniforms).position({x:0,y:0}).layer('POST_PROCESS').zIndex(1000001).locked(true).disableHit(true).build();
   await OBR.scene.local.addItems([efeito]);
   posto=id;n=cabem;enviado=JSON.stringify(uniforms);
   if(velho)await OBR.scene.local.deleteItems([velho]);
  }else{
   const texto=JSON.stringify(uniforms);
   if(texto!==enviado){await OBR.scene.local.updateItems([posto],lista=>{for(const i of lista)i.uniforms=uniforms;});enviado=texto;}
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
  pronta=aberta;clearTimeout(esperaParedes);posto=null;enviado='';paredes=[];assinatura='';sombras.clear();
  if(!aberta)return;
  const [metadados,lista,locais,dpi,cor,cheia,papel]=await Promise.all([OBR.scene.getMetadata(),OBR.scene.items.getItems(),OBR.scene.local.getItems(),OBR.scene.grid.getDpi(),OBR.scene.fog.getColor(),OBR.scene.fog.getFilled(),OBR.player.getRole()]);
  cena=metadados;itens=lista;unidade=dpi;corNevoa=cor.slice(0,7);preenchida=cheia;mestre=papel==='GM';
  const sobras=locais.filter(i=>i.id.startsWith(EFEITO)).map(i=>i.id);
  if(sobras.length)await OBR.scene.local.deleteItems(sobras);
  lerParedes(locais);pedir();
 }
 OBR.scene.onReadyChange(p=>abrir(p).catch(avisar));
 OBR.scene.onMetadataChange(m=>{cena=m;pedir();});
 OBR.scene.items.onChange(l=>{itens=l;pedir();});
 OBR.scene.local.onChange(lerParedes);
 OBR.scene.fog.onChange(f=>{corNevoa=f.style.color.slice(0,7);preenchida=f.filled;pedir();});
 OBR.scene.grid.onChange(()=>OBR.scene.grid.getDpi().then(d=>{unidade=d;sombras.clear();pedir();}).catch(avisar));
 OBR.player.onChange(p=>{if((p.role==='GM')!==mestre){mestre=p.role==='GM';pedir();}});
 OBR.scene.isReady().then(abrir).catch(avisar);
}
