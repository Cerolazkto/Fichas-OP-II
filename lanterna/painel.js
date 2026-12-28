import OBR from './obr-sdk.js';
import {CONFIG,lerConfig} from './nucleo.js';

const auto=document.querySelector('#auto'),giro=document.querySelector('#giro'),aviso=document.querySelector('#aviso');
const mostrar=sala=>{const c=lerConfig(sala[CONFIG]);auto.checked=c.auto;giro.value=String(c.giro);};
const salvar=()=>OBR.room.setMetadata({[CONFIG]:{auto:auto.checked,giro:Number(giro.value)}}).catch(erro=>{console.error('[Lanterna única]',erro);aviso.textContent='Não consegui salvar. Tente de novo.';});

OBR.onReady(async()=>{
 mostrar(await OBR.room.getMetadata());
 OBR.room.onMetadataChange(mostrar);
 const mestre=await OBR.player.getRole()==='GM';
 auto.disabled=giro.disabled=!mestre;
 aviso.textContent=mestre?'':'Só o mestre muda estas opções.';
 auto.addEventListener('change',salvar);giro.addEventListener('change',salvar);
});
