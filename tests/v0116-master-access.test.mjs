import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {canAccessMasterPanel,canShowStandalonePreview,isLocalDevelopmentHost,isEmbeddedContext,createRoomBridge} from '../gm-bridge.js';

test('only localhost hosts are treated as development',()=>{
  assert.equal(isLocalDevelopmentHost('localhost'),true);
  assert.equal(isLocalDevelopmentHost('127.0.0.1'),true);
  assert.equal(isLocalDevelopmentHost('::1'),true);
  assert.equal(isLocalDevelopmentHost('[::1]'),true);
  assert.equal(isLocalDevelopmentHost('cerolazkto.github.io'),false);
  assert.equal(isLocalDevelopmentHost('example.com'),false);
  assert.equal(isLocalDevelopmentHost('localhost.example.com'),false);
});

test('the real Owlbear GM role can access the master panel',()=>{
  assert.equal(canAccessMasterPanel({role:'GM',hostname:'cerolazkto.github.io'}),true);
});

test('players cannot access the master panel, even with preview flags',()=>{
  assert.equal(canAccessMasterPanel({role:'PLAYER',preview:true,hostname:'localhost'}),false);
  assert.equal(canAccessMasterPanel({role:'PLAYER',preview:true,hostname:'cerolazkto.github.io'}),false);
});

test('standalone production pages cannot access the master panel',()=>{
  assert.equal(canAccessMasterPanel({role:'STANDALONE',preview:true,hostname:'cerolazkto.github.io'}),false);
  assert.equal(canAccessMasterPanel({role:'STANDALONE',preview:false,hostname:'cerolazkto.github.io'}),false);
  assert.equal(canAccessMasterPanel({role:'STANDALONE',preview:true,hostname:'example.com'}),false);
});

test('standalone preview is available only in a top-level local development page',()=>{
  assert.equal(canAccessMasterPanel({role:'STANDALONE',preview:true,hostname:'localhost'}),true);
  assert.equal(canAccessMasterPanel({role:'STANDALONE',preview:true,hostname:'127.0.0.1'}),true);
  assert.equal(canAccessMasterPanel({role:'STANDALONE',preview:true,hasToken:true,hostname:'localhost'}),false);
  assert.equal(canAccessMasterPanel({role:'STANDALONE',preview:false,hostname:'localhost'}),false);
  assert.equal(canShowStandalonePreview({role:'STANDALONE',hostname:'localhost'}),true);
  assert.equal(canShowStandalonePreview({role:'STANDALONE',hostname:'localhost',embedded:true}),false);
  assert.equal(canAccessMasterPanel({role:'STANDALONE',preview:true,hostname:'localhost',embedded:true}),false);
});

test('embedded context is detected and must fail closed when the Owlbear SDK is unavailable',()=>{
  const top={};top.self=top;top.top=top;top.parent=top;
  const frame={};frame.self=frame;frame.top=top;frame.parent=top;
  assert.equal(isEmbeddedContext(top),false);
  assert.equal(isEmbeddedContext(frame),true);
  assert.equal(canShowStandalonePreview({role:'STANDALONE',hostname:'localhost',embedded:true}),false);
  assert.equal(canAccessMasterPanel({role:'UNVERIFIED',preview:true,hostname:'localhost',embedded:true}),false);
});

test('production UI hides the master preview button and rejects preview actions',async()=>{
  const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
  assert.ok(app.includes("canShowStandalonePreview({role:gmBridge.state.role,hostname:location.hostname,embedded:gmBridge.state.embedded,hasToken:Boolean(gmTokenId)})"));
  assert.ok(app.includes("if(action==='gm-preview'){if(!canShowStandalonePreview("));
  assert.ok(app.includes("gmBridge.state.role==='UNVERIFIED'&&gmBridge.state.embedded"));
  assert.ok(app.includes("if(Array.isArray(content.gmSheets)){if(!canGM())throw new Error"));
});

test('an embedded page starts UNVERIFIED and never falls back to standalone preview if SDK fails',async()=>{
  const oldWindow=globalThis.window;
  const oldLocation=globalThis.location;
  const win={};win.parent={};win.self=win;win.top={};
  globalThis.window=win;
  globalThis.location={href:'http://localhost:5173/',search:'',hostname:'localhost'};
  try{
    const bridge=createRoomBridge();
    assert.equal(bridge.state.embedded,true);
    assert.equal(bridge.state.role,'UNVERIFIED');
    await bridge.init();
    assert.equal(bridge.state.role,'UNVERIFIED');
    assert.equal(canShowStandalonePreview({role:bridge.state.role,hostname:'localhost',embedded:bridge.state.embedded}),false);
    assert.equal(canAccessMasterPanel({role:bridge.state.role,preview:true,hostname:'localhost',embedded:bridge.state.embedded}),false);
  }finally{
    if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;
    if(oldLocation===undefined)delete globalThis.location;else globalThis.location=oldLocation;
  }
});
