import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const sdkSource = new URL('../gm-bridge.js', import.meta.url);
const dataFile = new URL('../gm-data.js', import.meta.url);
const original = await readFile(sdkSource, 'utf8');
const oldWin = globalThis.window;
const oldLocation = globalThis.location;
const oldWarn = console.warn;
const oldMock = globalThis.__mock_role_resilience;
let counter = 0;
async function inEmbeddedMock(role, {denyRole=false}={}) {
 let onPlayerChange;
 let currentRole=role, roleUnavailable=denyRole;
 const bridgeMock = {
  isAvailable:true,
  onReady:cb=>cb(),
  player: {
   getRole:async()=>{if(roleUnavailable)throw Error('papel indisponível');return currentRole;},
   getId:async()=>{throw Error('id indisponível');},
   onChange:cb=>{onPlayerChange=cb;},
   setMetadata:async()=>{throw Error('metadados bloqueados');},
  },
  party:{getPlayers:async()=>{throw Error('lista indisponível');},onChange:()=>{throw Error('listener indisponível');}},
  broadcast:{onMessage:()=>{throw Error('listener indisponível');}},
  contextMenu:{create:async()=>{throw Error('sem permissão de menu');}},
 };
 const fakeFrame={};fakeFrame.self=fakeFrame;fakeFrame.top={};fakeFrame.parent=fakeFrame.top;
 globalThis.window=fakeFrame;
 globalThis.location={href:'https://example.org/index.html',search:'',hostname:'example.org'};
 const mockKey='__mock_role_resilience_'+(++counter);
 globalThis[mockKey]=bridgeMock;
 const source=original.replace("from './gm-data.js'",`from '${dataFile.href}'`)
  .replace('https://cdn.jsdelivr.net/npm/@owlbear-rodeo/sdk@3.1.0/+esm', `data:text/javascript,export default globalThis.${mockKey}`);
 const mod=await import('data:text/javascript;base64,'+Buffer.from(source+`\n//${mockKey}`).toString('base64'));
 const bridge=mod.createRoomBridge();
 await bridge.init({getCharacter:()=>null,onChange:()=>{}});
 return {bridge,notifyRole:next=>onPlayerChange?.({role:next}),notifyPartial:()=>onPlayerChange?.({name:'Mestre'}),setCurrentRole:next=>{currentRole=next;},setRoleFailure:value=>{roleUnavailable=value;}};
}
async function withIsolatedTest(cb){
 console.warn=()=>{};
 try{return await cb();}
 finally{
  console.warn=oldWarn;
  if(oldWin===undefined)delete globalThis.window;else globalThis.window=oldWin;
  if(oldLocation===undefined)delete globalThis.location;else globalThis.location=oldLocation;
  if(oldMock===undefined)delete globalThis.__mock_role_resilience;else globalThis.__mock_role_resilience=oldMock;
 }
}
test('PLAYER reconhecido mantém o papel mesmo quando menu, roster, metadados e outros extras falham',()=>withIsolatedTest(async()=>{
 const {bridge}=await inEmbeddedMock('PLAYER');
 assert.equal(bridge.state.role,'PLAYER');
 assert.equal(bridge.state.ready,true);
 assert.equal(bridge.state.error,'');
 assert.equal(bridge.isGM(),false);
}));
test('GM reconhecido mantém o papel caso recursos opcionais falhem',()=>withIsolatedTest(async()=>{
 const {bridge}=await inEmbeddedMock('GM');
 assert.equal(bridge.state.role,'GM');
 assert.equal(bridge.state.ready,true);
 assert.equal(bridge.state.error,'');
}));
test('papel realmente não confirmado bloqueia acesso administrativo',()=>withIsolatedTest(async()=>{
 const {bridge}=await inEmbeddedMock('PLAYER',{denyRole:true});
 assert.equal(bridge.state.role,'UNVERIFIED');
 assert.equal(bridge.state.ready,false);
 assert.match(bridge.state.error,/papel indisponível/);
}));
test('mudança de papel vinda do SDK revoga a permissão de GM',()=>withIsolatedTest(async()=>{
 const {bridge,notifyRole}=await inEmbeddedMock('GM');
 assert.equal(bridge.isGM(),true);
 notifyRole('PLAYER');
 assert.equal(bridge.state.role,'PLAYER');
 assert.equal(bridge.isGM(),false);
 notifyRole('NOT_VALID');
 assert.equal(bridge.state.role,'UNVERIFIED');
 assert.equal(bridge.isGM(),false);
}));

test('evento parcial revalida GM com consulta ao SDK, sem liberar PLAYER',()=>withIsolatedTest(async()=>{
 const {bridge,notifyPartial,setCurrentRole}=await inEmbeddedMock('GM');
 assert.equal(bridge.isGM(),true);
 notifyPartial();
 assert.equal(bridge.isGM(),false,'O papel é bloqueado enquanto a revalidação acontece');
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(bridge.state.role,'GM','Consulta direta do SDK restaura o GM');
 setCurrentRole('PLAYER');notifyPartial();
 assert.equal(bridge.isGM(),false);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(bridge.state.role,'PLAYER');
 assert.equal(bridge.isGM(),false);
}));
test('sem confirmação do SDK o GM permanece bloqueado',()=>withIsolatedTest(async()=>{
 const {bridge,notifyPartial,setRoleFailure}=await inEmbeddedMock('GM');
 setRoleFailure(true);notifyPartial();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(bridge.state.role,'UNVERIFIED');
 assert.equal(bridge.state.ready,false);
 assert.equal(bridge.isGM(),false);
 setRoleFailure(false);
 await bridge.retryValidation();
 assert.equal(bridge.state.role,'GM');
}));
test('se a primeira identificação falhar, Reconectar inicia de novo sem conceder acesso por URL',()=>withIsolatedTest(async()=>{
 const {bridge,setRoleFailure}=await inEmbeddedMock('GM',{denyRole:true});
 assert.equal(bridge.isGM(),false);
 setRoleFailure(false);
 await bridge.retryValidation();
 assert.equal(bridge.state.role,'GM');
}));

test('a publicação exige o módulo do Owlbear atualizado sem reaproveitar o cache antigo',async()=>{
 const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const build=await readFile(new URL('../scripts/build.mjs',import.meta.url),'utf8');
 assert.ok(app.includes("./gm-bridge.js?v=0.1.16-master-role-fix-2"));
 assert.ok(html.includes('app.js?v=0.1.16-master-role-fix-2'));
 assert.ok(build.includes('(?:\\?'));
});
