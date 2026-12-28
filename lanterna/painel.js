import OBR from './obr-sdk.js';
import {CONFIG,TEMPEST,desfazer,lerConfig} from './nucleo.js';

const auto=document.querySelector('#auto'),giro=document.querySelector('#giro'),aviso=document.querySelector('#aviso');
const mostrar=sala=>{const c=lerConfig(sala[CONFIG]);auto.checked=c.auto;giro.value=String(c.giro);};
const salvar=()=>OBR.room.setMetadata({[CONFIG]:{auto:auto.checked,giro:Number(giro.value)}}).catch(erro=>{console.error('[Lanterna única]',erro);aviso.textContent='Não consegui salvar. Tente de novo.';});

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
 const mestre=await OBR.player.getRole()==='GM';
 auto.disabled=giro.disabled=botao.disabled=!mestre;
 botao.addEventListener('click',limpar);
 aviso.textContent=mestre?'':'Só o mestre muda estas opções.';
 auto.addEventListener('change',salvar);giro.addEventListener('change',salvar);
});
