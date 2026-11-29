import test from 'node:test';
import assert from 'node:assert/strict';
import { aguardarSdkPronto } from '../gm-bridge.js';

test('SDK já pronto não espera evento',async()=>{
  await aguardarSdkPronto({isReady:true},30);
});

test('SDK pronto via callback onReady',async()=>{
  let confirmar;
  let removido=false;
  const sdk={isReady:false,onReady(cb){confirmar=cb;return ()=>{removido=true;};}};
  const espera=aguardarSdkPronto(sdk,200);
  sdk.isReady=true;
  confirmar();
  await espera;
  assert.equal(removido,true);
});

test('SDK sem confirmação mantém acesso bloqueado por rejeição',async()=>{
  const sdk={isAvailable:true,isReady:false,onReady(){return ()=>{};}};
  await assert.rejects(aguardarSdkPronto(sdk,25),/não confirmou a inicialização/);
});

test('Erro ao registrar onReady é devolvido',async()=>{
  const sdk={isReady:false,onReady(){throw Error('listener falhou');}};
  await assert.rejects(aguardarSdkPronto(sdk,100),/listener falhou/);
});
