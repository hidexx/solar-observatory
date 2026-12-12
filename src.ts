import * as T from 'three'
import {makeBloom} from './bloom'
import {granules} from './granules'
import surface from './sun.glsl?raw'
import corona from './halo.glsl?raw'
const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'low-power'})
document.body.append(renderer.domElement)
const scene=new T.Scene(), cam=new T.PerspectiveCamera(38,innerWidth/innerHeight,.01,100)
cam.position.z=4.4
let seed=7934
const rand=()=> (seed=seed*16807%2147483647)/2147483647
const noise=new T.Data3DTexture(Uint8Array.from({length:4*64**3},()=>rand()*256),64,64,64)
noise.minFilter=noise.magFilter=T.LinearFilter
noise.wrapS=noise.wrapT=noise.wrapR=T.RepeatWrapping
noise.needsUpdate=true
const flare={value:10},source={value:new T.Vector3()}
const U={tex:{value:noise},gran:{value:granules()},t:{value:0},a:{value:1},rot:{value:0},mode:{value:0},flare,source}
const sun=new T.Mesh(new T.SphereGeometry(1,144,96),new T.ShaderMaterial({uniforms:U,
vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:surface}))
scene.add(sun)
const halo=new T.Mesh(new T.PlaneGeometry(4,4),new T.ShaderMaterial({uniforms:{...U,a:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
vertexShader:'varying vec2 xy;void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:corona}))
scene.add(halo)
const bloom=makeBloom(renderer)
const profiles={
 low:{pixels:860000,particles:8000,burst:2000,div:6},
 medium:{pixels:1850000,particles:17500,burst:4500,div:5},
 high:{pixels:2850000,particles:29000,burst:7500,div:4}
}
type Quality=keyof typeof profiles
let quality:Quality='medium',scale=1
function resize(){
 const w=innerWidth,h=innerHeight
 cam.aspect=w/h
 cam.updateProjectionMatrix()
 const profile=profiles[quality]
 const ratio=Math.min(Math.sqrt(profile.pixels/(w*h)),Math.min(devicePixelRatio,1.5))*scale
 const width=Math.max(1,Math.round(w*ratio)),height=Math.max(1,Math.round(h*ratio))
 renderer.setSize(width,height,false)
 bloom.setSize(width,height,profile.div)
}
resize()
window.onresize=resize
// Interactive scene
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import './style.css'
const controls=new OrbitControls(cam,renderer.domElement)
controls.enablePan=false
controls.enableDamping=true
controls.minDistance=1.38
controls.maxDistance=18
controls.rotateSpeed=.54
function home(){
 const dist=Math.sqrt(1+(2.96/Math.min(.68,cam.aspect*(innerWidth<920?.85:.56)))**2)
 cam.position.set(U.mode.value===4?.54:0,0,1).setLength(dist)
 controls.update()
}
home()
window.onresize=()=>{resize();home()}
const stars=new T.BufferGeometry()
const dots=[],colors=[]
for(let i=0;i<13500;i++){
 const v=new T.Vector3(rand()-.5,rand()-.5,rand()-.5).normalize().multiplyScalar(50)
 dots.push(...v.toArray())
 const b=.018+rand()**6*.53
 colors.push(b*.88,b*.91,b)
}
stars.setAttribute('position',new T.Float32BufferAttribute(dots,3))
stars.setAttribute('color',new T.Float32BufferAttribute(colors,3))
const sky=new T.Points(stars,new T.PointsMaterial({size:1.25,sizeAttenuation:false,vertexColors:true}))
scene.add(sky)
const cut=new T.Group()
const selected={value:0}
const section=new T.ShaderMaterial({uniforms:{...U,selected},side:T.DoubleSide,
 vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 q;
 uniform highp sampler3D tex;
 uniform float t,selected;
 void main(){
 float r=length(q);
 float g=texture(tex,vec3(q*1.3,t*.01)).r;
 float c=texture(tex,vec3(q*.48+g*.009,t*.003)).r;
 vec3 color=r<.25?vec3(2.,1.65,.5)*(1.5-r*2.):r<.70?vec3(1.6,.62,.08)*(.89+g*.23+.18*sin(r*152.+c*4.-t)):r<.955?vec3(1.13,.19,.017)*(.47+1.3*c*c+g*.25):r<.98?vec3(2.,.92,.14):vec3(1.,.07,.01);
 float zone=r<.25?0.:r<.70?1.:r<.955?2.:r<.98?3.:4.;
 if(zone!=selected)color*=.58;
 else color+=vec3(.2,.16,.09);
 gl_FragColor=vec4(color*(gl_FrontFacing?1.:.68),1.);
 }`})
for(let i=0;i<2;i++){
 const face=new T.Mesh(new T.CircleGeometry(1,128,-Math.PI/2,Math.PI),section)
 face.rotation.y=-i*Math.PI/2
 cut.add(face)
}
scene.add(cut)
const plasma=new T.Group(),field=new T.Group()
scene.add(plasma,field)
const loops=[[.58,.14,.21],[2.78,.097,.12],[3.76,.17,.11],[5.98,.13,.085],[1.76,.09,.064],[4.93,.12,.047]]
for(let i=0;i<20;i++)loops.push([rand()*6.28,.03+rand()*.06,.02+rand()*.05])
const attrs:number[]=[],bases:number[]=[],dirs:number[]=[]
for(const [angle,width,height] of loops){
 const base=new T.Vector3(Math.cos(angle),Math.sin(angle),.22).normalize()
 const dir=new T.Vector3(-Math.sin(angle),Math.cos(angle),.2)
 for(let i=0;i<Math.floor(22000*height);i++){
  attrs.push(rand(),rand(),rand(),height)
  bases.push(...base.toArray())
  dirs.push(...dir.clone().multiplyScalar(width).toArray())
 }
}
function geometry(data:number[],centers:number[],directions:number[]){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(centers,3))
 geo.setAttribute('params',new T.Float32BufferAttribute(data,4))
 geo.setAttribute('dir',new T.Float32BufferAttribute(directions,3))
 return geo
}
const shader=(burst:boolean)=>new T.ShaderMaterial({
 uniforms:{...U,flare},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`attribute vec4 params;
 attribute vec3 dir;
 uniform float t,a,flare,rot;
 varying float lum;
 void main(){
 float k=mix(params.y,(floor(params.y*13.)+.5)/13.,.93);
 float h=params.w;
 #ifdef STRAND
 float x=params.x;
 #else
 float x=fract(params.x+t*(.038+.11*k));
 #endif
 float b=x*3.14159;
 float j=sin(6.*b+k*7.+t)*.035+sin(27.*b+k*4.-t)*.014;
 float y=(.49+.65*k+j+.05*params.z+.055*sin(b*10.+19.*k+t))*sin(b);
 vec3 q=position*(.987+h*y*(.55+.45*a))+dir*(cos(b)*(.71+.36*k)+.39*sin(b*2.+k)+j+.05*params.z);
 q.z+=h*(params.z-.5);
 float u=rot*(1.-.306*position.y*position.y);
 q.xz=mat2(cos(u),sin(u),-sin(u),cos(u))*q.xz;
 lum=(.067+.41*pow(params.z,4.))*a*(.85+.55*sin(14.*k+10.*b-t));
 float size=3.45;
 ${burst?`
 float u0=params.x;
 float age=flare*(.75+.38*params.z);
 vec3 tangent=normalize(cross(position,abs(position.y)>.92?vec3(1,0,0):vec3(0,1,0)));
 vec3 side=cross(tangent,position);
 float strand=floor(k*10.)/10.;
 float spread=.035+.20*age;
 float angle=3.14159*u0;
 float height=sin(angle)*(.075+.34*age)*(.53+.5*strand);
 float curl=cos(angle)*spread*(.44+.5*strand)+height*.16*sin(strand*15.+angle*3.+age);
 q=position*(1.+height)+tangent*curl+side*(strand-.5)*spread+dir*(.004+height*.057);
 if(params.w>.76) q=position*(1.+age*.44)+dir*(.012+age*.18);
 lum=(1.-smoothstep(.1,2.75,flare))*(.045+.3*k)*(.4+a);
 size=3.4+3.*exp(-flare*4.);
 `:''}
 gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
 gl_PointSize=clamp(size*4./gl_Position.w,1.,14.);
 }`,
 fragmentShader:`uniform float mode; varying float lum;
 void main(){
 vec3 color=mode==1.?vec3(.62,.17,1.):mode==2.?vec3(.07,.85,1.):mode==3.?vec3(.5):vec3(1.,.19,.018);
 #ifdef STRAND
 gl_FragColor=vec4(color,lum*2.7);
 #else
 gl_FragColor=vec4(color,lum*max(0.,1.-length(gl_PointCoord-.5)*2.));
 #endif
 }`})
// Shuffle once so any draw range retains arches all around the limb.
for(let i=attrs.length/4-1;i>0;i--){
 const j=Math.floor(rand()*(i+1))
 for(const data of [attrs,bases,dirs]){
  const stride=data===attrs?4:3
  for(let k=0;k<stride;k++){
   const x=i*stride+k,y=j*stride+k
   ;[data[x],data[y]]=[data[y],data[x]]
  }
 }
}
const particles=new T.Points(geometry(attrs,bases,dirs),shader(false))
plasma.add(particles)
// Thin luminous strands connect the moving particles along local field arches.
const strands:number[]=[],roots:number[]=[],axes:number[]=[]
for(const [angle,width,height] of loops){
 const axis=new T.Vector3(-Math.sin(angle),Math.cos(angle),.2).multiplyScalar(width)
 const origin=new T.Vector3(Math.cos(angle),Math.sin(angle),.22).normalize()
 for(let k=0;k<13;k++){
  for(let i=0;i<88;i++)for(let j=0;j<2;j++){
   roots.push(...origin.toArray())
   axes.push(...axis.toArray())
   strands.push((i+j)/88,(k+.5)/13,.65,height)
  }
 }
}
const threads=shader(false)
threads.defines={STRAND:1}
plasma.add(new T.LineSegments(geometry(strands,roots,axes),threads))
const cloud=new T.Points(geometry(Array.from({length:48000},rand),Array(36000).fill(0),Array.from({length:36000},()=>rand()+rand()-1)),shader(true))
cloud.frustumCulled=false
scene.add(cloud)
function erupt(){
 const v=new T.Vector3(.81,.49,Math.max(.34,1.28/cam.position.length())).normalize().applyQuaternion(cam.quaternion)
 source.value.copy(v)
 const pos=cloud.geometry.getAttribute('position')
 for(let i=0;i<pos.count;i++)pos.setXYZ(i,v.x,v.y,v.z)
 pos.needsUpdate=true
 flare.value=0
 paused=false
 sync()
}
for(let i=0;i<64;i++){
 const path=[]
 for(let j=0;j<=128;j++){
  const theta=j*Math.PI/128
  const r=(1.14+(i%5)*.12)*Math.sin(theta)**2
  path.push(new T.Vector3(Math.sin(theta)*r,Math.cos(theta)*r,0))
 }
 const line=new T.Line(new T.BufferGeometry().setFromPoints(path),new T.LineBasicMaterial({color:i%2?0x83d9ff:0xffb758,transparent:true,opacity:.44}))
 line.rotation.y=i*2.4
 field.add(line)
}
field.rotation.z=-.28
function setScene(m:number){
 U.mode.value=m
 cut.visible=m===4
 halo.visible=m!==3
 plasma.visible=m!==3&&m!==4&&prom
 field.visible=mag&&m!==4
}
let prom=true,mag=false,paused=false,speed=1,spin=1
const thumbs:string[]=[]
renderer.setSize(96,96,false)
for(let i=0;i<5;i++){
 setScene(i)
 cam.aspect=1
 cam.updateProjectionMatrix()
 home()
 cam.position.setLength(3.18)
 halo.quaternion.copy(cam.quaternion)
 renderer.render(scene,cam)
 thumbs.push(renderer.domElement.toDataURL())
}
setScene(0)
resize()
home()
const icons:Record<string,string>={
 full:'M3 9V3H9 M15 3H21V9 M21 15V21H15 M9 21H3V15',
 globe:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12 M2 12H22 M12 2Q3 12 12 22Q21 12 12 2',
 eye:'M2 12Q12 -3 22 12Q12 27 2 12 M15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',
 sliders:'M3 6H8 M12 6H21 M3 17H14 M18 17H21 M12 6A2 2 0 1 1 8 6A2 2 0 1 1 12 6 M18 17A2 2 0 1 1 14 17A2 2 0 1 1 18 17',
 reset:'M4 5V11H10 M4 11A8 8 0 1 1 6 18',
 bolt:'M14 2L4 14H11L10 22L20 9H13Z',plus:'M4 12H20M12 4V20',minus:'M4 12H20',
 pause:'M8 5V19 M16 5V19',play:'M6 4L19 12L6 20Z',
 info:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 11V17M12 7V7.5',
 close:'M5 5L19 19M19 5L5 19',back:'M15 5L8 12L15 19',next:'M9 5L16 12L9 19'}
function icon(key:string){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[key]+'"/></svg>'}
const app=document.createElement('main')
document.body.append(app)
let en=false,layer=0
const tr=(jp:string,eng:string)=>en?eng:jp
const $=(id:string)=>document.getElementById(id)!
function button(id:string,key:string,label:string){
 return `<button id="${id}" title="${label}" aria-label="${label}">${icon(key)}</button>`
}
const layers=[
 ['核','Core','中心 約1,500万°C。水素の核融合でエネルギーが生まれる。','About 15 million °C at the center. Hydrogen fusion releases energy.','0 – 25% R☉'],
 ['放射層','Radiative zone','光子が物質と何度も相互作用し、エネルギーを外へ運ぶ。','Photons carry energy outward through repeated interactions with matter.','25 – 70% R☉'],
 ['対流層','Convection zone','熱いプラズマが上昇し、冷えると沈む。表面の粒状斑はその痕跡。','Hot plasma rises and cool plasma sinks, forming granules at the surface.','70 – 100% R☉'],
 ['光球','Photosphere','可視光の多くが届く層。黒点は周囲より低温で暗く見える。','Most visible light comes from here. Cooler sunspots appear dark.','≈ 5,500 °C'],
 ['彩層','Chromosphere','光球の上に広がる薄い大気。皆既日食では赤い縁として現れる。','A thin atmosphere above the photosphere, visible as a reddish rim during totality.',''],
 ['コロナ','Corona','外側に広がる高温の大気。磁場に沿ったループが見える。','The hot outer atmosphere features loops tracing magnetic fields.','']]
function showLayer(){
 selected.value=layer
 const l=layers[layer]
 $('layer').innerHTML=`<div class="row"><strong>0${layer+1}　${l[+en]}</strong><small>${l[4]}</small></div><p>${l[2+Number(en)]}</p><div class="row">${button('prev','back',tr('前の層','Previous'))}<span>${layers.map((_,i)=>i===layer?'●':'○').join(' ')}</span>${button('next','next',tr('次の層','Next'))}</div>`
 $('prev').onclick=()=>{layer=(layer+5)%6;showLayer()}
 $('next').onclick=()=>{layer=(layer+1)%6;showLayer()}
}
function renderUI(){
 document.documentElement.lang=en?'en':'ja'
 const labels=en?['Visible light','Ultraviolet','Extreme UV','Magnetogram','Interior']:['可視光','紫外線','極端紫外線','磁場表示','内部断面']
 const sub=['HMI · 6173 Å','AIA · 1700 Å','AIA · 171 Å','HMI · LOS','CROSS SECTION']
 app.innerHTML=`
 <header><div class="brand"><i></i>SOLAR <b>OBSERVATORY</b></div>
 <div class="status">SIMULATION</div>
 <div class="quality"><span id="fps"></span><select id="quality" aria-label="${tr('画質','Quality')}">${['low','medium','high'].map((s,i)=>`<option value="${s}">${en?['Low','Medium','High'][i]:['低画質','中画質','高画質'][i]}</option>`).join('')}</select></div>
 <button id="lang">${icon('globe')}${en?'EN':'JA'}</button>${button('full','full',tr('全画面','Fullscreen'))}</header>
 <nav><h3>${icon('eye')}${tr('観測モード','Observation mode')}</h3>
 ${labels.map((name,i)=>`<button class="mode" id="m${i}"><img src="${thumbs[i]}" alt=""><span>${name}<small>${sub[i]}</small></span></button>`).join('')}</nav>
 <aside class="glass"><h3>${icon('sliders')}${tr('シミュレーション','Simulation')}${button('reset','reset',tr('初期設定に戻す','Reset'))}</h3>
 <section id="layer"></section>
 <section id="options">
 ${[tr('自転速度','Rotation speed'),tr('太陽活動','Solar activity')].map((name,i)=>`<label for="r${i}" class="row">${name}<output id="o${i}"></output></label><input type="range" min="0" max="${i?200:4}" step="${i?1:.1}" value="${i?U.a.value*100:spin}" id="r${i}">`).join('')}
 <div class="toggles"><button id="prom">${tr('プロミネンス','Prominences')}<i></i></button><button id="mag">${tr('磁力線','Field lines')}<i></i></button></div>
 <button id="erupt">${icon('bolt')}${tr('フレア発生','Trigger flare')}</button></section></aside>
 <footer><button id="info">${icon('info')}<span>${tr('観測ガイド','Guide')}</span></button>
 <div class="glass playback">${button('pause','pause',tr('再生 / 一時停止','Play / Pause'))}<time></time><div class="speeds">${[.5,1,2,5,10].map((s,i)=>`<button id="s${i}">${s}×</button>`).join('')}</div></div>
 <div class="glass zoom">${button('minus','minus',tr('縮小','Zoom out'))}${button('home','reset',tr('視点を戻す','Reset view'))}${button('plus','plus',tr('拡大','Zoom in'))}</div>
 ${button('settings','sliders',tr('設定','Settings'))}</footer>
 <dialog><h3>${tr('観測ガイド','Observation guide')}${button('close','close',tr('閉じる','Close'))}</h3>
 <p>${tr('ドラッグで回転、ホイールまたはピンチで拡大・縮小。内部断面では左右の矢印で各層を解説します。','Drag to orbit. Scroll or pinch to zoom. In Interior, use the arrows to explore each layer.')}</p>
 <p>${tr('教育用の簡易シミュレーションです。実測映像や磁気流体力学計算による予測ではありません。色、明るさ、外層の厚み、磁力線、フレアと同時に起こすコロナ質量放出は演出です。','Educational simulation. No live imagery or magnetohydrodynamic calculations. Colors, brightness, outer layer thickness, field lines and the mass ejection paired with each flare are illustrative.')}</p>
 <p>${tr('可視光は光球の粒状斑と黒点、紫外線は網目状の明部、極端紫外線はコロナのループを強調。磁場表示の白黒は視線方向の極性を示します。','Visible light emphasizes granules and spots, UV the bright network, and EUV coronal loops. Black and white indicate opposite line-of-sight magnetic polarities.')}</p>
 <p>${tr('太陽半径は約70万 km。自転周期は赤道で約25日、極で約36日。自転1×では赤道の1周を約3分に短縮。時計は演出上の経過時間です。','Solar radius ≈ 700,000 km. Rotation takes about 25 days at the equator and 36 at the poles. At 1× the equator turns in about 3 minutes. The timer tracks animation time.')}</p>
 NASA　<a href="https://science.nasa.gov/sun/facts/" target="_blank">Sun Facts</a> · <a href="https://solarscience.msfc.nasa.gov/interior.shtml" target="_blank">Interior</a> · <a href="https://sdo.gsfc.nasa.gov/data/channels.php" target="_blank">SDO</a></dialog>`
 const menu=$('quality') as HTMLSelectElement
 menu.value=quality
 menu.onchange=()=>{quality=menu.value as Quality;scale=1;applyQuality()}
 $('lang').onclick=()=>{en=!en;renderUI()}
 $('info').onclick=()=>($('info').closest('main')!.querySelector('dialog')!).showModal()
 $('close').onclick=()=>document.querySelector('dialog')!.close()
 $('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()??document.body.classList.toggle('focus')
 $('settings').onclick=()=>app.classList.toggle('open')
 renderer.domElement.ondblclick=home
 $('pause').onclick=()=>{paused=!paused;sync()}
 $('home').onclick=home
 $('plus').onclick=()=>cam.position.multiplyScalar(.8)
 $('minus').onclick=()=>cam.position.multiplyScalar(1.25)
 $('prom').onclick=()=>{prom=!prom;sync()}
 $('mag').onclick=()=>{mag=!mag;sync()}
 $('erupt').onclick=erupt
 $('reset').onclick=()=>{
  U.t.value=U.rot.value=0;flare.value=10;U.a.value=speed=spin=1;prom=true;mag=paused=false;layer=0
  setScene(0);home();renderUI()
 }
 labels.forEach((_,i)=>$('m'+i).onclick=()=>{
  const reset=i===4||U.mode.value===4
  setScene(i);if(reset)home()
  layer=0;app.classList.toggle('open',i===4);sync()
 })
 ;[.5,1,2,5,10].forEach((s,i)=>$('s'+i).onclick=()=>{speed=s;sync()})
 for(const i of [0,1]){
  const range=$('r'+i) as HTMLInputElement
  const update=()=>{
   const value=Number(range.value)
   if(i)U.a.value=value/100;else spin=value
   $('o'+i).textContent=i?value+'%':value.toFixed(1)+'×'
   range.style.setProperty('--fill',value/Number(range.max)*100+'%')
  }
  range.oninput=update;update()
 }
 sync()
}
function sync(){
 const m=U.mode.value
 setScene(m)
 for(let i=0;i<5;i++){
  $('m'+i).setAttribute('aria-pressed',String(i===m))
  $('s'+i).setAttribute('aria-pressed',String(speed===[.5,1,2,5,10][i]))
 }
 $('prom').setAttribute('aria-pressed',String(prom))
 $('prom').toggleAttribute('disabled',m===3)
 $('mag').setAttribute('aria-pressed',String(mag))
 $('pause').innerHTML=icon(paused?'play':'pause')
 $('layer').hidden=m!==4
 $('options').hidden=m===4
 showLayer()
}
renderUI()
let last=performance.now(),nextFrame=last,sampleStart=last,count=0,slow=0,fast=0
function applyQuality(){
 const profile=profiles[quality]
 particles.geometry.setDrawRange(0,Math.min(attrs.length/4,Math.floor(profile.particles*scale)))
 cloud.geometry.setDrawRange(0,Math.floor(profile.burst*scale))
 stars.setDrawRange(0,Math.floor(13500*scale))
 resize()
 sampleStart=performance.now()
 count=slow=fast=0
}
applyQuality()
// Frame delivery is the load signal. Wait longer before restoring detail.
function measure(ms:number){
 count++
 if(ms-sampleStart<1200)return
 const fps=1000*count/(ms-sampleStart)
 $('fps').textContent=Math.round(fps)+' FPS'
 slow=fps<27?slow+1:0
 fast=fps>29?fast+1:0
 if(slow>=2&&scale>.55){
  scale=Math.max(.55,scale*.86)
  applyQuality()
 }else if(fast>=6&&scale<1){
  scale=Math.min(1,scale+.055)
  applyQuality()
 }
 count=0
 sampleStart=ms
}
document.addEventListener('visibilitychange',()=>{
 sampleStart=nextFrame=last=performance.now()
 count=slow=fast=0
})
function frame(ms:number){
 requestAnimationFrame(frame)
 if(document.hidden||ms<nextFrame-1)return
 nextFrame=Math.max(nextFrame+1000/30,ms+12)
 const dt=Math.max(0,Math.min(.25,(ms-last)*.001))*speed*(paused?0:1)
 last=ms
 U.t.value+=dt
 U.rot.value+=dt*spin*Math.PI/90
 flare.value+=dt
 cloud.visible=flare.value<3.5&&U.mode.value!==4
 halo.material.uniforms.a.value=U.mode.value===4&&layer===5?2:U.a.value
 field.rotation.y=U.rot.value
 const sec=Math.floor(U.t.value)
 const stamp=[Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(n=>String(n).padStart(2,'0')).join(':')
 const time=document.querySelector('time')!
 if(time.textContent!==stamp)time.textContent=stamp
 controls.update()
 sky.position.copy(cam.position)
 halo.quaternion.copy(cam.quaternion)
 halo.scale.setScalar(1/Math.sqrt(1-1/cam.position.lengthSq()))
 bloom.render(scene,cam,U.mode.value===3?0:.48)
 measure(ms)
}
requestAnimationFrame(frame)
