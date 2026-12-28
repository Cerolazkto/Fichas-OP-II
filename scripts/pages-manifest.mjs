import {readFile,writeFile} from 'node:fs/promises';
const repository=process.env.GITHUB_REPOSITORY;
if(!repository||!repository.includes('/'))throw new Error('GITHUB_REPOSITORY ausente. Este script deve rodar dentro do GitHub Actions.');
const [owner,repo]=repository.split('/');
const isUserSite=repo.toLowerCase()===`${owner.toLowerCase()}.github.io`;
const base=`https://${owner.toLowerCase()}.github.io/${isUserSite?'':`${repo}/`}`;
const path='dist/manifest.json';
const manifest=JSON.parse(await readFile(path,'utf8'));
// Owlbear Rodeo resolve icon e popover no domínio de origem;
// usar URL absoluta evita carregar fora da subpasta de um projeto Pages.
manifest.icon=`${base}icon.svg`;
manifest.action.icon=`${base}icon.svg`;
manifest.action.popover=base;
await writeFile(path,JSON.stringify(manifest,null,2)+'\n');
console.log(`Manifesto pronto para GitHub Pages: ${base}manifest.json`);

const pathLanterna='dist/lanterna/manifest.json';
const lanterna=JSON.parse(await readFile(pathLanterna,'utf8'));
const absoluta=caminho=>`${base}${caminho.replace(/^\//,'')}`;
lanterna.icon=absoluta(lanterna.icon);
lanterna.action.icon=absoluta(lanterna.action.icon);
lanterna.action.popover=absoluta(lanterna.action.popover);
lanterna.background_url=absoluta(lanterna.background_url);
await writeFile(pathLanterna,JSON.stringify(lanterna,null,2)+'\n');
console.log(`Manifesto da Lanterna única: ${base}lanterna/manifest.json`);
