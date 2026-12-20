import {build} from 'esbuild';
// Rebuild trail.js from trail-source.js: npm i --no-save esbuild three@0.165.0, then
// node mall-world/unreal/mushroom-trail/build-trail.mjs mall-world/unreal/mushroom-trail node_modules
const NM=(process.argv[3]||'node_modules').replace(/\/$/,'')+'/three/';
const cdn=/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.165\.0\/(.*)$/;
const plugin={name:'cdn-three',setup(b){
  b.onResolve({filter:/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@/},a=>({path:NM+a.path.match(cdn)[1]}));
  b.onResolve({filter:/^three$/},()=>({path:NM+'build/three.module.js'}));
}};
const dir=process.argv[2];
await build({entryPoints:[dir+'/trail-source.js'],bundle:true,minify:true,format:'esm',outfile:dir+'/trail.js',plugins:[plugin],legalComments:'inline',target:['es2020','safari15'],logLevel:'warning'});
console.log('built');
