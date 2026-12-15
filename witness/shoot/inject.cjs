// SPDX-License-Identifier: MIT
// Bundle the same local geometry, dancers and reading boat as the public projects.
const path=require('node:path'),fs=require('node:fs')
module.exports=(source)=>{
 const base=path.dirname(path.resolve(source)),src=path.resolve(base,'src')
 const river=process.env.RIVER || path.resolve(base,'../river')
 const read=(p)=>fs.readFileSync(p,'utf8')
 const esbuild=require(require.resolve('esbuild',{paths:[base,__dirname]}))
 const moduleCode=read(path.join(river,'boat.js'))+'\n'+
    'import {height} from "./heights.js";import {position,sites} from "./river/path.js";'+
    'import {createDance} from "./river/dance.js";import {shade,sets} from "./river/set.js";import {makeGuide} from "./river/guide.js";'+
    'import {bindMotion} from "./sets/lifeMotion.js";'+
    'import {makePerson} from "./people.js";import {reels} from "./sets/reels.js";'+
    'window.extras={T,reels,sets,makePerson,makeGuide,createDance,position,sites,height,figure,bindMotion,shade};'
 return esbuild.buildSync({stdin:{contents:moduleCode,resolveDir:src},target:'chrome120',format:'iife',bundle:true,write:false,minify:true}).outputFiles[0].text
}
