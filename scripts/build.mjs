import {mkdir,copyFile,readFile,rm,access} from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

// Resolva automaticamente os imports locais: novos módulos não ficam de fora
// quando a aplicação cresce (GM, inventário e futuras funcionalidades).
const root=process.cwd();
const required=new Set(['index.html','app.js','style.css','manifest.json','icon.svg']);
const scanned=new Set();
const references=/\b(?:from\s*|import\s*\(\s*|import\s*)["'](\.{1,2}\/[^"']+\.js)(?:\?[^"']*)?["']/g;

async function traverse(file){
 if(scanned.has(file))return;
 scanned.add(file);
 let code;
 try{code=await readFile(path.join(root,file),'utf8');}
 catch{throw new Error(`Módulo ausente: ${file}. O deploy foi interrompido para evitar a tela “Abrindo fichas...”`);}
 for(const match of code.matchAll(references)){
  const dep=path.posix.normalize(path.posix.join(path.posix.dirname(file),match[1]));
  if(dep.startsWith('../')||path.posix.isAbsolute(dep))throw Error(`Importação fora do projeto: ${dep}`);
  required.add(dep);
  await traverse(dep);
 }
}
await traverse('app.js');
// Extensão irmã "Lanterna única", publicada na subpasta lanterna/.
for(const file of ['manifest.json','icone.svg','fundo.html','painel.html','LICENCAS.txt'])required.add(`lanterna/${file}`);
for(const file of ['lanterna/fundo.js','lanterna/painel.js']){required.add(file);await traverse(file);}
// Um módulo com erro de sintaxe impede a extensão de abrir, mesmo se todos os arquivos existirem.
// Valide ANTES de copiar dist/: o build deve falhar e evitar uma publicação quebrada.
for(const file of [...required].filter(f=>f.endsWith('.js'))){
 try{execFileSync(process.execPath,['--check',path.join(root,file)],{stdio:'pipe'});}
 catch(err){throw new Error(`JavaScript inválido em ${file}:\n${String(err.stderr||err.message)}`);}
}
await rm('dist',{recursive:true,force:true});
await mkdir('dist',{recursive:true});
for(const file of required){
 try{await access(path.join(root,file));}
 catch{throw new Error(`Arquivo de publicação ausente: ${file}`);}
 const output=path.join(root,'dist',file);
 await mkdir(path.dirname(output),{recursive:true});
 await copyFile(path.join(root,file),output);
}
// Garantia adicional: os quatro módulos do Painel do Mestre devem existir.
for(const name of ['gm-data.js','gm-bridge.js','gm-view.js','gm-inventory.js']){
 if(!required.has(name))throw new Error(`Falha na resolução de ${name} — verifique app.js.`);
}
console.log('Build estático criado em dist/ com '+required.size+' arquivos: '+[...required].join(', '));
