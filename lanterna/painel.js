import OBR from './obr-sdk.js';
import {CONFIG,NOITE,TEMPEST,desfazer,lerConfig} from './nucleo.js';
import {horaAgora} from './noite.js';

const auto=document.querySelector('#auto'),desenhar=document.querySelector('#desenhar'),noite=document.querySelector('#noite'),hora=document.querySelector('#hora'),mostra=document.querySelector('#mostra'),giro=document.querySelector('#giro'),aviso=document.querySelector('#aviso');
let mestre=false,cena=null;
const relogio=h=>`${String(Math.floor(h)%24).padStart(2,'0')}h${h%1?'30':''}`;
// A noite só é editável com uma cena aberta e com a Lanterna desenhando.
function liberar(){noite.disabled=hora.disabled=!mestre||!cena||!desenhar.checked;}
function mostrarCena(metadados){
 cena=metadados;
 const n=metadados?.[NOITE]??{};
 noite.checked=n.enabled===true;
 if(document.activeElement!==hora)hora.value=String(horaAgora(n,Date.now()));
 mostra.textContent=relogio(Number(hora.value));liberar();
}
const salvarNoite=()=>{
 const n=cena?.[NOITE]??{};
 return OBR.scene.setMetadata({[NOITE]:{...n,enabled:noite.checked,hour:Number(hora.value),since:n.pace?Date.now():0}}).catch(erro=>{console.error('[Lanterna única]',erro);aviso.textContent='Não consegui salvar. Tente de novo.';});
};
const mostrar=sala=>{const c=lerConfig(sala[CONFIG]);auto.checked=c.auto;desenhar.checked=c.desenhar;liberar();giro.value=String(c.giro);};
const salvar=()=>OBR.room.setMetadata({[CONFIG]:{auto:auto.checked,desenhar:desenhar.checked,giro:Number(giro.value)}}).catch(erro=>{console.error('[Lanterna única]',erro);aviso.textContent='Não consegui salvar. Tente de novo.';});

const botao=document.querySelector('#desfazer');
async function limpar(){
 botao.disabled=true;
 try{
  if(!await OBR.scene.isReady()){aviso.textContent='Abra uma cena primeiro.';return;}
  const [itens,cena]=await Promise.all([OBR.scene.items.getItems(),OBR.scene.getMetadata()]);
  const estado=cena[TEMPEST],luzes=Array.isArray(estado?.lamps)?estado.lamps:[];
  const plano=desfazer({itens,luzes});
  if(!plano.tokens.size){aviso.textContent='Nenhuma luz juntada nesta cena.';return;}
  // Primeiro os tokens: sem a ligação, a extensão não reage à luz que some.
  await OBR.scene.items.updateItems([...plano.tokens.keys()],lista=>{
   for(const item of lista)for(const [chave,valor] of Object.entries(plano.tokens.get(item.id)??{})){
    if(valor===undefined)delete item.metadata[chave];else item.metadata[chave]=valor;
   }
  });
  if(estado)await OBR.scene.setMetadata({[TEMPEST]:{...estado,lamps:plano.luzes,rev:crypto.randomUUID()}});
  aviso.textContent=`Pronto: ${plano.tokens.size} ${plano.tokens.size===1?'luz separada':'luzes separadas'}.`;
 }catch(erro){console.error('[Lanterna única]',erro);aviso.textContent='Não consegui desfazer. Tente de novo.';}
 finally{botao.disabled=false;}
}

OBR.onReady(async()=>{
 mostrar(await OBR.room.getMetadata());
 OBR.room.onMetadataChange(mostrar);
 mestre=await OBR.player.getRole()==='GM';
 auto.disabled=desenhar.disabled=giro.disabled=botao.disabled=!mestre;
 botao.addEventListener('click',limpar);
 aviso.textContent=mestre?'':'Só o mestre muda estas opções.';
 const abrir=async pronta=>mostrarCena(pronta?await OBR.scene.getMetadata():null);
 OBR.scene.onReadyChange(abrir);OBR.scene.onMetadataChange(mostrarCena);
 await abrir(await OBR.scene.isReady());
 noite.addEventListener('change',()=>{if(noite.checked&&cena?.[NOITE]?.hour===undefined){hora.value='23';mostra.textContent=relogio(23);}salvarNoite();});
 hora.addEventListener('input',()=>{mostra.textContent=relogio(Number(hora.value));});
 hora.addEventListener('change',salvarNoite);
 auto.addEventListener('change',salvar);desenhar.addEventListener('change',salvar);giro.addEventListener('change',salvar);
});
