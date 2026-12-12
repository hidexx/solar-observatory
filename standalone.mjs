import {readFileSync,writeFileSync} from 'node:fs'
import {protect} from './policy.mjs'
const read=path=>readFileSync('dist/'+path,'utf8')
const html=read('index.html')
 .replace(/<script[^>]+src="([^"]+)"[^>]*><\/script>/,(_,path)=>'<script type="module">'+read(path).replaceAll('</script','<\\/script')+'</script>')
 .replace(/<link rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/,(_,path)=>'<style>'+read(path)+'</style>')
writeFileSync(process.argv[2]||'solar.html',protect(html,true)+'\n<!--\n'+read('THIRD_PARTY_NOTICES.txt')+'\n-->')
