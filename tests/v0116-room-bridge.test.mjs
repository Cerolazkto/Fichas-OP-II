import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Simula dois navegadores da mesma sala sem precisar de uma sala real Owlbear.
test('v0.1.16: compartilhar ficha criptografa os dados, GM consulta, vincula token e jogador revoga', async()=>{
 const file=new URL('../gm-bridge.js',import.meta.url),dataFile=new URL('../gm-data.js',import.meta.url);
 const source=await readFile(file,'utf8');
 const oldWindow=globalThis.window,oldLocation=globalThis.location;
 globalThis.window={parent:{}};globalThis.location={href:'https://example.org/Fichas-OP-II/index.html',search:''};
 const roster=new Map(),listeners=new Map(),messages=[],tokens=[{id:'token-1',layer:'CHARACTER',metadata:{}}];
 function mock(role,id,conn){
  const self={id,connectionId:conn,name:role==='GM'?'Mestre':'Jogador',role,metadata:{}};roster.set(role,self);
  return {isAvailable:true,onReady:cb=>cb(),player:{getRole:async()=>role,getId:async()=>id,setMetadata:async data=>Object.assign(self.metadata,data)},party:{getPlayers:async()=>[...roster.values()].filter(p=>p.id!==id),onChange:()=>()=>{}},broadcast:{onMessage:(channel,cb)=>{listeners.set(role,cb);return()=>{};},sendMessage:async(channel,data)=>{messages.push({role,data});for(const [peer,cb] of listeners)if(peer!==role)queueMicrotask(()=>cb({data,connectionId:conn}));}},contextMenu:{create:async()=>{}},scene:{items:{getItems:async ids=>tokens.filter(t=>ids.includes(t.id)),updateItems:async(its,cb)=>cb(its)}}};
 }
 globalThis.__mock_v0116gm=mock('GM','gm-id','gm-connection');globalThis.__mock_v0116player=mock('PLAYER','player-id','player-connection');
 const load=async(role)=>{
  let code=source.replace("from './gm-data.js'",`from '${dataFile.href}'`)
   .replace('https://cdn.jsdelivr.net/npm/@owlbear-rodeo/sdk@3.1.0/+esm',`data:text/javascript,export default globalThis.__mock_v0116${role}`);
  return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
 };
 try{
  const gm=(await load('gm')).createRoomBridge();const player=(await load('player')).createRoomBridge();
  assert.equal(gm.state.embedded,true);
  assert.equal(gm.state.role,'UNVERIFIED');
  assert.equal(player.state.embedded,true);
  assert.equal(player.state.role,'UNVERIFIED');
  await gm.init({getCharacter:()=>null});
  const c={id:'jogador-1',identity:{name:'Gabriel',portrait:'data:image/png;base64,AAAA',avatar:'data:image/webp;base64,Q1JPUEFETw=='},attributes:{fisico:6,mente:6,emocao:6},resources:{pvCurrent:12},skills:[],gear:[],notes:'Segredo do personagem'};
  await player.init({getCharacter:id=>id===c.id?c:null});await player.setSharing(c.id);
  // Transmissões do SDK são assíncronas entre conexões.
  for(let n=0;n<30&&gm.state.snapshots.size<1;n++)await new Promise(ok=>setTimeout(ok,25));
  assert.equal(gm.state.snapshots.size,1);
  assert.equal([...gm.state.snapshots.values()][0].character.notes,'Segredo do personagem');
  assert.equal([...gm.state.snapshots.values()][0].character.identity.portrait,'data:image/webp;base64,Q1JPUEFETw==');
  // Trocar o recorte enquanto a ficha está compartilhada atualiza o ícone recebido.
  c.identity.avatar='data:image/webp;base64,Tk9WTw==';
  await player.publish();
  for(let n=0;n<30&&[...gm.state.snapshots.values()][0]?.character.identity.portrait!==c.identity.avatar;n++)await new Promise(ok=>setTimeout(ok,25));
  assert.equal([...gm.state.snapshots.values()][0].character.identity.portrait,c.identity.avatar);
  assert.ok(messages.some(m=>m.data.t==='part'));
  assert.ok(!messages.some(m=>JSON.stringify(m.data).includes('Segredo do personagem')));
  assert.deepEqual(gm.findSharedIndex().map(x=>x.name),['Gabriel']);
  assert.equal(await gm.linkToken('token-1','player',c.id,'player-id'),true);
  assert.equal(await player.linkToken('token-1','monster','secreto'),false);
  assert.deepEqual(await player.getTokenLink('token-1'),{v:1,kind:'player',id:c.id,ownerId:'player-id'});
  await player.setSharing('');
  for(let n=0;n<30&&gm.state.snapshots.size>0;n++)await new Promise(ok=>setTimeout(ok,20));
  assert.equal(gm.state.snapshots.size,0);
 }finally{if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;if(oldLocation===undefined)delete globalThis.location;else globalThis.location=oldLocation;delete globalThis.__mock_v0116gm;delete globalThis.__mock_v0116player;}
});
