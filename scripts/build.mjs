import {mkdir,copyFile} from 'node:fs/promises';
const files=['index.html','app.js','core.js','folders.js','vulcan.js','weapons.js','equipment.js','gm-data.js','gm-bridge.js','gm-view.js','gm-inventory.js','style.css','manifest.json','icon.svg'];
await mkdir('dist',{recursive:true});
for(const file of files)await copyFile(file,`dist/${file}`);
console.log('Build estático criado em dist/');
