import {readFileSync} from 'node:fs'
export default {base:'./',build:{chunkSizeWarningLimit:800,rollupOptions:{output:{
  banner:'/*!\n'+readFileSync('node_modules/three/LICENSE','utf8')+'\n*/'
}}}}
