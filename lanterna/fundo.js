import OBR from './obr-sdk.js';
import {iniciarDesenho} from './desenho.js';
import {ID,NEVOA,TEMPEST,TEMPEST_AJUSTES,TEMPEST_TOKEN,TEMPEST_ICONE,ELO,SEPARADA,ALTERNAR,JUNTAR,CONFIG,NOITE,LIMITE_PADRAO,aceita,criarDisjuntor,ehNova,lerConfig,planejar,resumo,temLuz,trocarNoite} from './nucleo.js';

const icone=new URL('./icone.svg',import.meta.url).href;
const avisar=erro=>console.error('[Lanterna única]',erro);
const novoId=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>'0123456789abcdefghijklmnopqrstuvwxyz'[n%36]).join('');

let avisouParada=false,ultimo='',avisouCheia=false,rodando=false,denovo=false,timer,vistos=null;
const disjuntor=criarDisjuntor();

/** Com mais de um mestre na sala, só um cuida das luzes. */
async function souResponsavel(){
 if(await OBR.player.getRole()!=='GM')return false;
 const [eu,outros]=await Promise.all([OBR.player.getConnectionId(),OBR.party.getPlayers()]);
 return outros.every(p=>p.role!=='GM'||p.connectionId>=eu);
}

async function sincronizar(){
 if(disjuntor.aberto||!await OBR.scene.isReady()||!await souResponsavel())return;
 const [itens,cena,sala,dpi]=await Promise.all([OBR.scene.items.getItems(),OBR.scene.getMetadata(),OBR.room.getMetadata(),OBR.scene.grid.getDpi()]);
 const estado=cena[TEMPEST];
 // Versão do Tempest! que não conhecemos: melhor não mexer.
 if(estado&&estado.v!==1)return;
 const pedido=sala[TEMPEST_AJUSTES]?.limits?.lamps;
 const limite=Number.isInteger(pedido)&&pedido>=1&&pedido<=64?pedido:LIMITE_PADRAO;
 const luzes=Array.isArray(estado?.lamps)?estado.lamps:[];
 const config=lerConfig(sala[CONFIG]);
 const troca=trocarNoite({estado,noite:cena[NOITE],desenhar:config.desenhar});
 const plano=planejar({itens,luzes,dpi,limite,config,novoId,nova:item=>ehNova(item,vistos)});
 if(plano.cheia&&!avisouCheia)OBR.notification.show(`O Tempest! chegou ao limite de ${limite} luzes nesta cena. Aumente em Configurações do Tempest!.`,'WARNING').catch(avisar);
 avisouCheia=plano.cheia;
 const lidos=new Map(itens.map(i=>[i.id,temLuz(i)]));
 if(!plano.luzes&&!plano.tokens.size&&!troca){vistos=lidos;return;}
 // Mesma ordem do Tempest!: primeiro a luz, depois a etiqueta no token.
 const mudaCena={};
 if(troca)mudaCena[NOITE]=troca.noite;
 if(plano.luzes||troca?.visuais){
  let lamps=plano.luzes??luzes;
  // Ao devolver o desenho, as luzes voltam a parar nas paredes pelo Tempest!.
  if(troca?.devolver)lamps=lamps.map(({walls,...luz})=>luz);
  mudaCena[TEMPEST]={...(estado??{v:1}),lamps,...(troca?.visuais?{looks:troca.visuais}:{}),rev:novoId()};
 }
 if(Object.keys(mudaCena).length)await OBR.scene.setMetadata(mudaCena);
 if(plano.tokens.size)await OBR.scene.items.updateItems([...plano.tokens.keys()],lista=>{
  for(const item of lista)for(const [chave,valor] of Object.entries(plano.tokens.get(item.id)??{})){
   if(valor===undefined)delete item.metadata[chave];else item.metadata[chave]=valor;
  }
 });
 vistos=lidos;disjuntor.gravou(Date.now());
}

async function rodar(){
 if(rodando){denovo=true;return;}
 rodando=true;
 try{do{denovo=false;await sincronizar();}while(denovo);}
 catch(erro){avisar(erro);disjuntor.falhou();}
 finally{rodando=false;}
 if(disjuntor.aberto&&!avisouParada){avisouParada=true;OBR.notification.show('A Lanterna única parou de copiar luzes para não travar a sala. Recarregue a página para tentar de novo.','WARNING').catch(avisar);}
}
// Espera os controles deslizantes pararem antes de copiar.
function agendar(){clearTimeout(timer);timer=setTimeout(rodar,200);}

function menus(){
 const tem=chave=>({key:['metadata',chave],value:undefined,operator:'!='});
 const falta=chave=>({key:['metadata',chave],value:undefined});
 const imagem={key:'type',value:'IMAGE'},circulo=[{key:'type',value:'SHAPE'},{key:'shapeType',value:'CIRCLE'}];
 const criar=(nome,label,filtros,mudar)=>OBR.contextMenu.create({
  id:`${ID}/${nome}`,
  icons:filtros.map(filter=>({icon:icone,label,filter})),
  onClick:contexto=>OBR.scene.items.updateItems(contexto.items.filter(aceita).map(i=>i.id),lista=>lista.forEach(i=>mudar(i.metadata))).catch(avisar)
 });
 const mestre={roles:['GM']},semNada=[{key:'layer',value:'MAP',operator:'!='},falta(NEVOA),falta(TEMPEST_TOKEN),falta(TEMPEST_ICONE),falta(SEPARADA)];
 return Promise.all([
  criar('por','Pôr lanterna',[{...mestre,every:[imagem,...semNada]},{...mestre,every:[...circulo,...semNada]}],m=>{m[JUNTAR]=true;}),
  criar('alternar','Acender/apagar lanterna',[{permissions:['UPDATE'],every:[tem(ELO)]}],m=>{m[ALTERNAR]=true;}),
  criar('separar','Separar as luzes',[{...mestre,every:[tem(ELO)]}],m=>{m[SEPARADA]=true;}),
  criar('juntar','Juntar as luzes',[SEPARADA,NEVOA,TEMPEST_TOKEN,TEMPEST_ICONE].map(k=>({...mestre,every:[tem(k),falta(ELO)]})),m=>{delete m[SEPARADA];m[JUNTAR]=true;})
 ]);
}

OBR.onReady(async()=>{
 iniciarDesenho();
 await menus().catch(avisar);
 OBR.scene.onReadyChange(pronta=>{ultimo='';vistos=null;if(pronta)agendar();});
 OBR.scene.onMetadataChange(agendar);
 OBR.room.onMetadataChange(agendar);
 OBR.party.onChange(agendar);
 OBR.scene.items.onChange(itens=>{const r=resumo(itens);if(r!==ultimo){ultimo=r;agendar();}});
 agendar();
});
