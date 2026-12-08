import {mkdir,copyFile,readdir} from 'node:fs/promises';import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');await mkdir(root+'/dist',{recursive:true});
for(const file of await readdir(root+'/src'))if(!file.startsWith('.'))await copyFile(root+'/src/'+file,root+'/dist/'+file);
console.log('Built static site in dist/');
