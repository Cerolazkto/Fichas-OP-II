// Ponte experimental do Owlbear Rodeo. Fichas dos jogadores são transmitidas
// cifradas com AES-GCM; a chave AES é protegida pela chave pública efêmera do GM.
// Nenhuma ficha completa é escrita em metadados públicos ou nos tokens.
import {exportVisibleCharacter,tokenLink} from './gm-data.js';
export function isLocalDevelopmentHost(hostname){
 return ['localhost','127.0.0.1','::1','[::1]'].includes(String(hostname||'').toLowerCase());
}
// O popover e os modais de extensão do Owlbear são iframes. Se o SDK falhar
// dentro desse contexto, isso NUNCA deve virar uma prévia administrativa.
export function isEmbeddedContext(win=globalThis.window,doc=globalThis.document){
 if(!win)return false;
 try{
  if(win.self&&win.top)return win.self!==win.top;
  return win.parent!==win;
 }catch{return true;}
}
export function canShowStandalonePreview({role,hostname='',embedded=false,hasToken=false}={}){
 return !embedded&&role==='STANDALONE'&&isLocalDevelopmentHost(hostname)&&!hasToken;
}
export function canAccessMasterPanel({role,preview=false,hasToken=false,hostname='',embedded=false}={}){
 return role==='GM'||(preview&&canShowStandalonePreview({role,hostname,embedded,hasToken}));
}

// FICHA_OPII_SDK_BOOT_2026_11: pré-carrega o SDK quando o módulo é avaliado, não apenas em init().
// Não cria acesso de mestre: GM continua exigindo confirmação de getRole().
const SDK_URLS = [
  'https://cdn.jsdelivr.net/npm/@owlbear-rodeo/sdk@3.1.0/+esm',
  'https://esm.sh/@owlbear-rodeo/sdk@3.1.0',
];

async function importarSdk(){
  const erros=[];
  for(const url of SDK_URLS){
    try{
      const modulo=await import(url);
      if(!modulo?.default)throw Error('Módulo sem exportação padrão.');
      return modulo.default;
    }catch(erro){
      erros.push(String(erro?.message||erro));
    }
  }
  throw Error('Falha ao carregar SDK do Owlbear nos dois servidores: '+erros.join(' / '));
}

// Captura sucesso/erro como objeto para não gerar unhandledrejection antes de init().
const iniciarImportacao=()=>importarSdk().then(valor=>({valor}),erro=>({erro}));
let sdkImportacao=isEmbeddedContext()?iniciarImportacao():null;
async function obterSdk(){
  if(!sdkImportacao)sdkImportacao=iniciarImportacao();
  const resultado=await sdkImportacao;
  if(resultado.erro){sdkImportacao=null;throw resultado.erro;}
  return resultado.valor;
}

// O callback é a fonte principal; a checagem de isReady cobre corridas entre
// a consulta inicial e o registro do listener. Timeout não dá permissão.
export function aguardarSdkPronto(obr,limiteMs=25000){
  if(obr.isReady)return Promise.resolve();
  return new Promise((resolve,reject)=>{
    let finalizado=false,desinscrever=null;
    const terminar=(erro)=>{
      if(finalizado)return;
      finalizado=true;
      clearTimeout(timer);clearInterval(sondagem);
      if(typeof desinscrever==='function')try{desinscrever();}catch{}
      if(erro)reject(erro);else resolve();
    };
    const timer=setTimeout(()=>terminar(Error(
      'O Owlbear não confirmou a inicialização do SDK após '+limiteMs/1000+' s. '+
      'SDK isAvailable='+String(obr.isAvailable)+', isReady='+String(obr.isReady)+
      ', document.readyState='+String(globalThis.document?.readyState||'indisponível')+'.'
    )),limiteMs);
    const sondagem=setInterval(()=>{
      try{if(obr.isReady)terminar();}
      catch(erro){terminar(erro);}
    },250);
    try{
      desinscrever=obr.onReady(()=>terminar());
      // Se onReady executar sincronamente, faça a limpeza após sua devolução.
      if(finalizado&&typeof desinscrever==='function')desinscrever();
      if(obr.isReady)terminar();
    }catch(erro){terminar(erro);}
  });
}

export const GM_NAMESPACE='br.com.fichaop2.comunidade/v0116';
export const TOKEN_META=`${GM_NAMESPACE}/token`;
export const INDEX_META=`${GM_NAMESPACE}/indice`;
const CHANNEL=`${GM_NAMESPACE}/transmissao`;
const MAX_PART=6000,MAX_PARTS=100;
const encoder=new TextEncoder(),decoder=new TextDecoder();
const b64=bytes=>{let text='';for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.slice(i,i+8192));return btoa(text);};
const from64=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0));
// O jogador autoriza o envio da miniatura quadrada que escolheu na ficha.
// Se não houver enquadramento próprio, usamos uma cópia reduzida do retrato.
// O arquivo original nunca é enviado; a imagem segue no snapshot cifrado.
const SHARE_IMAGE_LIMIT=90000;
const shareDataUrl=value=>typeof value==='string'&&value.length<320000&&/^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(value);
export async function createSharedPortrait(identity){
 const portrait=identity?.portrait||'',avatar=identity?.avatar||'';
 // A lista dos personagens usa avatar || portrait; o mestre deve ver o MESMO recorte.
 for(const source of [avatar,portrait]){
  if(!shareDataUrl(source)&&!(typeof source==='string'&&source.length<2048&&/^https:\/\//i.test(source)))continue;
  // Em navegadores reduzimos a foto a 176 x 216 no máximo, com qualidade limitada.
  if(typeof Image!=='undefined'&&typeof document!=='undefined'){
   try{
    const photo=await new Promise((resolve,reject)=>{
     const img=new Image();img.crossOrigin='anonymous';
     const timeout=setTimeout(()=>{img.src='';reject(Error('Retrato não carregado.'));},3500);
     img.onload=()=>{clearTimeout(timeout);resolve(img);};
     img.onerror=()=>{clearTimeout(timeout);reject(Error('Retrato indisponível.'));};
     img.src=source;
    });
    const w=photo.naturalWidth||photo.width,h=photo.naturalHeight||photo.height;
    if(!w||!h)continue;
    const scale=Math.min(176/w,216/h,1),canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
    canvas.getContext('2d').drawImage(photo,0,0,canvas.width,canvas.height);
    const thumb=canvas.toDataURL('image/webp',.72);
    if(shareDataUrl(thumb)&&thumb.length<=SHARE_IMAGE_LIMIT)return thumb;
   }catch{ /* O link externo pode bloquear CORS; tentamos a miniatura do jogador. */ }
  }else if(shareDataUrl(source)&&source.length<=SHARE_IMAGE_LIMIT){
   // Testes sem DOM / fallback para plataformas sem canvas.
   return source;
  }
 }
 return '';
}
export function packetParts(cipher,id,iv,wrapped){const count=Math.ceil(cipher.length/MAX_PART);if(count<1||count>MAX_PARTS)throw Error('Ficha excede o limite de transmissão (aprox. 450 KB).');return Array.from({length:count},(_,i)=>({t:'part',id,i,n:count,data:cipher.slice(i*MAX_PART,(i+1)*MAX_PART),iv:i===0?iv:'',key:i===0?wrapped:''}));}
export function createRoomBridge(){
 const embedded=isEmbeddedContext();
 const state={role:embedded?'UNVERIFIED':'STANDALONE',embedded,context:embedded?'EMBEDDED':'STANDALONE',ready:false,sdkAvailable:false,playerId:'',error:'',sharedCharacterId:'',snapshots:new Map(),people:[],obr:null,callback:()=>{},publisher:()=>null};
 let gmPrivate=null,gmKey=null,foreignGM=null,fragments=new Map();
 let retryInProgress=null;
 const validRole=role=>role==='GM'||role==='PLAYER';
 function applyVerifiedRole(role){
  if(!validRole(role))return false;
  if(role!=='GM'&&state.role==='GM'){gmPrivate=null;gmKey=null;state.snapshots.clear();}
  state.role=role;state.ready=true;state.sdkAvailable=true;state.error='';changed();return true;
 }
 function denyUnverified(error){
  state.role='UNVERIFIED';state.ready=false;state.error=String(error?.message||error||'O Owlbear não confirmou o papel.');changed();
 }
 async function verifyRoleFromSdk(obr){
  const role=await obr.player.getRole();
  if(!applyVerifiedRole(role))throw Error('O Owlbear não retornou um papel GM/PLAYER válido.');
  return role;
 }
 const changed=()=>state.callback();
 const participants=async()=>state.obr?.party.getPlayers()||[];
 async function validatedPlayer(connectionId,role){const all=await participants();return all.find(p=>p.connectionId===connectionId&&(!role||p.role===role));}
 async function hello(){if(state.role!=='GM'||!state.obr||!gmKey)return;const key=await crypto.subtle.exportKey('jwk',gmKey);await state.obr.broadcast.sendMessage(CHANNEL,{t:'hello',key});}
 async function publish(){
  if(!state.obr||state.role!=='PLAYER'||!state.sharedCharacterId||!foreignGM)return;
  const c=state.publisher(state.sharedCharacterId),copy=exportVisibleCharacter(c);if(!copy)return;
  copy.identity.portrait=await createSharedPortrait(c.identity); // Enquadramento do jogador primeiro; envio cifrado ao mestre.
  const aes=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt','decrypt']);
  const iv=crypto.getRandomValues(new Uint8Array(12));const encoded=encoder.encode(JSON.stringify(copy));
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},aes,encoded);
  const raw=await crypto.subtle.exportKey('raw',aes);
  const wrapped=await crypto.subtle.encrypt({name:'RSA-OAEP'},foreignGM,raw);
  const id=crypto.randomUUID();
  for(const p of packetParts(b64(new Uint8Array(encrypted)),id,b64(iv),b64(new Uint8Array(wrapped))))await state.obr.broadcast.sendMessage(CHANNEL,p);
 }
 async function consume(event,packet){
  const sender=await validatedPlayer(event.connectionId,'PLAYER');if(!sender)return;
  if(typeof packet.id!=='string'||packet.id.length>70||!Number.isInteger(packet.n)||packet.n<1||packet.n>MAX_PARTS||!Number.isInteger(packet.i)||packet.i<0||packet.i>=packet.n||typeof packet.data!=='string'||packet.data.length>MAX_PART)return;
  const key=`${event.connectionId}:${packet.id}`;let entry=fragments.get(key);
  if(!entry){entry={n:packet.n,parts:Array(packet.n),iv:'',wrapped:'',received:0};fragments.set(key,entry);if(fragments.size>60)fragments=new Map([[key,entry]]);}
  if(entry.n!==packet.n)return;
  if(!entry.parts[packet.i]){entry.received++;entry.parts[packet.i]=packet.data;}
  if(packet.i===0){entry.iv=packet.iv;entry.wrapped=packet.key;}
  if(entry.received!==entry.n||!entry.iv||!entry.wrapped)return;
  fragments.delete(key);
  try{
   const raw=await crypto.subtle.decrypt({name:'RSA-OAEP'},gmPrivate,from64(entry.wrapped));
   const aes=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
   const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(entry.iv)},aes,from64(entry.parts.join('')));
   const character=JSON.parse(decoder.decode(data));
   if(!character?.identity||typeof character.id!=='string'||character.id.length>120)return;
   // Nunca adiciona a coleção local: cópia de consulta, sem interface de edição.
   state.snapshots.set(`${sender.id}:${character.id}`,{ownerId:sender.id,ownerName:sender.name||'Jogador',character});changed();
  }catch(err){console.warn('Não foi possível decifrar a ficha compartilhada',err);}
 }
 async function onMessage(event){const p=event.data||{};
  if(p.t==='hello'&&state.role==='PLAYER'){
   const sender=await validatedPlayer(event.connectionId,'GM');if(!sender)return;
   try{foreignGM=await crypto.subtle.importKey('jwk',p.key,{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt']);await publish();}catch(err){console.warn('Chave de mestre inválida',err);}return;
  }
  if(p.t==='please-hello'&&state.role==='GM'&&await validatedPlayer(event.connectionId,'PLAYER')){await hello();return;}
  if(p.t==='part'&&state.role==='GM'&&gmPrivate)await consume(event,p);
  if(p.t==='withdraw'&&state.role==='GM'){
   const sender=await validatedPlayer(event.connectionId,'PLAYER');if(sender){for(const key of [...state.snapshots.keys()])if(key.startsWith(`${sender.id}:`))state.snapshots.delete(key);changed();}
  }
 }
 async function refreshRoster(){if(!state.obr)return;state.people=await participants();const live=new Set(state.people.map(p=>p.id));for(const key of [...state.snapshots.keys()])if(!live.has(key.split(':')[0]))state.snapshots.delete(key);changed();}
 async function setSharing(id){
  state.sharedCharacterId=id||'';
  if(state.role!=='PLAYER'||!state.obr){changed();return;}
  const c=state.publisher(id);const index=c?[{id:c.id,name:String(c.identity.name||'Agente').slice(0,90)}]:[];
  await state.obr.player.setMetadata({[INDEX_META]:index});
  await state.obr.broadcast.sendMessage(CHANNEL,{t:'withdraw'});
  if(id){if(foreignGM)await publish();else await state.obr.broadcast.sendMessage(CHANNEL,{t:'please-hello'});}
  changed();
 }
 function findSharedIndex(){const indexed=[];for(const p of state.people){const entries=p.metadata?.[INDEX_META];if(p.role==='PLAYER'&&Array.isArray(entries))for(const c of entries.slice(0,30))if(c&&typeof c.id==='string'&&typeof c.name==='string')indexed.push({ownerId:p.id,ownerName:p.name||'Jogador',id:c.id,name:c.name});}return indexed;}
 async function openTokenModal(tokenId,mode){
  if(!state.obr)return;const url=new URL('./index.html',window.location.href);url.searchParams.set(mode==='link'?'op2Link':'op2Token',tokenId);
  await state.obr.modal.open({id:`${GM_NAMESPACE}/${mode}`,url:url.href,width:850,height:710});
 }
 async function getTokenLink(tokenId){if(!state.obr)return null;const items=await state.obr.scene.items.getItems([tokenId]);return items[0]?.metadata?.[TOKEN_META]||null;}
 async function linkToken(tokenId,kind,id,ownerId=''){
  if(state.role!=='GM'||!state.obr)return false;const link=tokenLink(kind,id,ownerId);if(!link)return false;
  const items=await state.obr.scene.items.getItems([tokenId]);if(items.length!==1||items[0].layer!=='CHARACTER')return false;
  await state.obr.scene.items.updateItems(items,draw=>{for(const it of draw)it.metadata[TOKEN_META]=link;});return true;
 }
 async function clearToken(tokenId){if(state.role!=='GM'||!state.obr)return false;const items=await state.obr.scene.items.getItems([tokenId]);if(!items.length)return false;await state.obr.scene.items.updateItems(items,draw=>{for(const it of draw)delete it.metadata[TOKEN_META];});return true;}
 async function init({onChange,getCharacter}={}){
  state.callback=onChange||(()=>{});state.publisher=getCharacter||(()=>null);
  if(!state.embedded){changed();return state;}

  // A autenticação (GM/PLAYER) é a única etapa que decide as permissões.
  // Falha de sincronização, roster ou menu de tokens NÃO invalida um jogador
  // que já foi identificado com segurança pelo próprio Owlbear.
  let obr;
  try{
   // Reutiliza a importação iniciada ao carregar gm-bridge.js.
    obr=await obterSdk();
   if(!obr?.isAvailable)throw Error('O SDK não confirmou que esta página está incorporada ao Owlbear Rodeo.');
   await aguardarSdkPronto(obr);

    // Usa a consulta direta (não um papel inferido de URL/cookie/usuário).
   await verifyRoleFromSdk(obr);
   state.obr=obr;
  }catch(err){
   denyUnverified(err);
   console.warn('A identificação pelo Owlbear falhou; acesso de mestre bloqueado.',err);
   return state;
  }

  // Recursos acessórios são isolados: se o PLAYER não tiver permissão para
  // registrar um context menu, ele continua reconhecido como PLAYER.
  async function optionalFeature(label,task){
   try{await task();}
   catch(err){console.warn(`Owlbear: ${label} indisponível (papel ${state.role}).`,err);}
  }
  await optionalFeature('identificação da conexão',async()=>{state.playerId=await obr.player.getId();});
  await optionalFeature('mudanças de papel',async()=>{
   if(typeof obr.player.onChange!=='function')return;
   obr.player.onChange(player=>{
    // Um evento parcial pode ocorrer enquanto o SDK atualiza a sessão.
    // Nunca concluir que a conta perdeu a permissão por um campo ausente.
    if(validRole(player?.role)){applyVerifiedRole(player.role);return;}
    // Até a consulta real terminar, o painel é bloqueado (fail closed).
    denyUnverified('Revalidando o papel junto ao Owlbear…');
    verifyRoleFromSdk(obr).catch(err=>{
     denyUnverified(err);console.warn('Não foi possível revalidar o papel após atualização.',err);
    });
   });
  });
  await optionalFeature('transmissão de fichas',async()=>{
   obr.broadcast.onMessage(CHANNEL,event=>{onMessage(event).catch(console.warn);});
  });
  await optionalFeature('atualização da sala',async()=>{
   obr.party.onChange(()=>{refreshRoster().catch(console.warn);});
  });
  await optionalFeature('menu Acessar ficha',async()=>{
   await obr.contextMenu.create({id:`${GM_NAMESPACE}/abrir`,icons:[{icon:new URL('./icon.svg',location.href).href,label:'Acessar ficha',filter:{max:1,every:[{key:'layer',value:'CHARACTER'}]}}],onClick:context=>{openTokenModal(context.items[0].id,'view').catch(console.warn);}});
  });
  if(state.role==='GM'){
   await optionalFeature('menu Vincular ficha',async()=>{
    await obr.contextMenu.create({id:`${GM_NAMESPACE}/vincular`,icons:[{icon:new URL('./icon.svg',location.href).href,label:'Vincular ficha',filter:{max:1,roles:['GM'],every:[{key:'layer',value:'CHARACTER'}]}}],onClick:context=>{openTokenModal(context.items[0].id,'link').catch(console.warn);}});
   });
  }
  await optionalFeature('lista de participantes',refreshRoster);
  if(state.role==='GM'){
   await optionalFeature('chave de compartilhamento',async()=>{
    const keys=await crypto.subtle.generateKey({name:'RSA-OAEP',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['encrypt','decrypt']);
    gmPrivate=keys.privateKey;gmKey=keys.publicKey;
    await hello();
   });
  }else if(state.role==='PLAYER'&&!new URLSearchParams(location.search).has('op2Token')&&!new URLSearchParams(location.search).has('op2Link')){
   await optionalFeature('índice de ficha compartilhada',async()=>{await obr.player.setMetadata({[INDEX_META]:[]});});
  }
  changed();return state;
 }

 async function retryValidation(){
  if(!state.embedded)return state;
  if(retryInProgress)return retryInProgress;
  retryInProgress=(async()=>{
   if(state.obr){
    try{await verifyRoleFromSdk(state.obr);}
    catch(err){denyUnverified(err);}
   }else{
    // A primeira tentativa falhou antes de registrar listeners: refazer init.
    await init({onChange:state.callback,getCharacter:state.publisher});
   }
   return state;
  })();
  try{return await retryInProgress;}finally{retryInProgress=null;}
 }
 return {state,init,retryValidation,setSharing,publish,refreshRoster,findSharedIndex,linkToken,clearToken,getTokenLink,openTokenModal,requestShared:async()=>{if(state.role==='GM')await hello();},isGM:()=>state.role==='GM'};
}
