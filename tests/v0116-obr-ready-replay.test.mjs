import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {replayCapturedReady} from '../gm-bridge.js';

// O SDK chega depois do OBR_READY (enviado uma vez no load do iframe):
// o aviso "Acesso do Owlbear não validado" aparecia e "Reconectar" não resolvia.
test('o OBR_READY guardado é repassado ao SDK que chegou atrasado',()=>{
 const obr={isReady:false};const sent=[];
 const win={__op2ObrReady:{data:{id:'OBR_READY',data:{ref:'r'}},origin:'https://www.owlbear.rodeo'},dispatchEvent:event=>{sent.push(event);obr.isReady=true;}};
 assert.equal(replayCapturedReady(obr,win),true);
 assert.equal(sent.length,1);
 assert.equal(sent[0].origin,'https://www.owlbear.rodeo');
 assert.equal(sent[0].data.id,'OBR_READY');
});
test('sem OBR_READY guardado ou com SDK já pronto, nada é repassado',()=>{
 let calls=0;const win={dispatchEvent:()=>{calls++;}};
 assert.equal(replayCapturedReady({isReady:false},win),false);
 assert.equal(replayCapturedReady({isReady:true},{...win,__op2ObrReady:{data:{id:'OBR_READY'},origin:'x'}}),false);
 assert.equal(calls,0);
});
test('index.html guarda o OBR_READY da janela pai antes de app.js',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const capture=html.indexOf('__op2ObrReady'),app=html.indexOf('src="./app.js');
 assert.ok(capture>0&&capture<app);
 assert.match(html,/event\.source===window\.parent/);
});
