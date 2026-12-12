import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
const [file,label='run',...flags]=process.argv.slice(2)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu',...flags]})
try {
 const page=await browser.newPage({viewport:{width:1920,height:1080}})
 page.on('pageerror',console.error)
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,500))})
 await page.goto(pathToFileURL(file).href)
 await page.waitForSelector('#pause',{timeout:12000})
 const gpu=await page.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})
 console.log(gpu)
 const report={gpu}
 for(const quality of label==='before'?['before']:['medium','low','high']){
 if(quality!=='before')await page.selectOption('#quality',quality)
 await page.waitForTimeout(2300)
 const stats=await page.evaluate(async()=>{
 const c=document.querySelector('canvas')
 const gl=c.getContext('webgl2')
 let frames=0
 const orig=gl.clear,bind=gl.bindFramebuffer
 let target=null
 gl.bindFramebuffer=function(t,b){if(t!==gl.READ_FRAMEBUFFER)target=b;return bind.call(gl,t,b)}
 gl.clear=function(...args){if(!target)frames++; return orig.apply(gl,args)}
 const start=performance.now()
 await new Promise(resolve=>setTimeout(resolve,5100))
 gl.clear=orig
 gl.bindFramebuffer=bind
 return [c.width,c.height,frames,performance.now()-start,document.querySelector('#fps')?.textContent,c.clientWidth,c.clientHeight]
 })
 console.log(quality,stats)
 report[quality]=stats
 await page.screenshot({path:label+'-'+quality+'.png'})
 writeFileSync(label+'.json',JSON.stringify(report))
 }
 if(label!=='before'){
 await page.selectOption('#quality','medium')
 await page.click('#erupt')
 await page.waitForTimeout(600)
 await page.screenshot({path:label+'-flare.png'})
 await page.click('#plus')
 await page.click('#plus')
 await page.click('#plus')
 await page.waitForTimeout(4500)
 await page.screenshot({path:label+'-zoom.png'})
 await page.click('#erupt')
 await page.waitForTimeout(1700)
 console.log('zoom + flare',await page.locator('#fps').innerText())
 }
}finally{await browser.close()}
