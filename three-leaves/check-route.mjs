import fs from 'node:fs';
import ts from 'typescript';
fs.mkdirSync('validation',{recursive:true});
fs.writeFileSync('validation/journey.mjs',ts.transpileModule(fs.readFileSync('src/journey.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText);
const {route}=await import('./validation/journey.mjs');
const colliders=JSON.parse(fs.readFileSync('references/camera-colliders.json','utf8'));
const hits=[];
for(let i=0;i<=4000;i++){
 const t=i/4000,p=route.getPoint(t),r=.10;
 for(const c of colliders){
  const q=[p.x,p.y,p.z];let d=0;
  for(let axis=0;axis<3;axis++){const v=Math.max(c.min[axis]-q[axis],0,q[axis]-c.max[axis]);d+=v*v;}
  if(d<r*r){hits.push({t,name:c.name,position:q});break;}
 }
}
const result={sampleCount:4001,clearanceRadius:.1,collisions:hits.length,examples:hits.filter((v,i)=>i===0||v.name!==hits[i-1].name)};
fs.writeFileSync('validation/camera-clearance.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
if(hits.length)process.exit(1);
