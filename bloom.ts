import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'

// Extract highlights at reduced resolution. Blur and composite in one final pass.
export function makeBloom(renderer:T.WebGLRenderer){
 const hdr=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType})
 const glow=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:T.HalfFloatType})
 const uniforms={image:{value:hdr.texture},highlights:{value:glow.texture},
  stepSize:{value:new T.Vector2()},amount:{value:.44}}
 const pass=(fragment:string)=>new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 v;
   uniform sampler2D image,highlights;
   uniform float amount;
   uniform vec2 stepSize;
   vec3 blur4(sampler2D source,float radius){
    vec2 d=stepSize*radius;
    vec2 e=vec2(d.x,-d.y);
    return .25*(texture2D(source,v+d).rgb+texture2D(source,v-d).rgb+
     texture2D(source,v+e).rgb+texture2D(source,v-e).rgb);
   }
   void main(){${fragment}}`
 })
 const extract=pass(`vec3 col=blur4(image,.31);
 gl_FragColor=vec4(col*smoothstep(.53,1.14,dot(col,vec3(.34,.58,.08))),1.);`)
 const composite=pass(`vec3 col=texture2D(image,v).rgb;
 if(amount>0.) col+=amount*(blur4(highlights,.68)*.62+blur4(highlights,1.68)*.38);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 `)
 const quad=new FullScreenQuad(extract)
 return {
  setSize(w:number,h:number,div:number){
   hdr.setSize(w,h)
   glow.setSize(Math.ceil(w/div),Math.ceil(h/div))
   uniforms.stepSize.value.set(1/glow.width,1/glow.height)
  },
  render(scene:T.Scene,cam:T.Camera,strength:number){
   uniforms.amount.value=strength
   renderer.setRenderTarget(hdr)
   renderer.render(scene,cam)
   if(strength>0){
    renderer.setRenderTarget(glow)
    quad.material=extract
    quad.render(renderer)
   }
   renderer.setRenderTarget(null)
   quad.material=composite
   quad.render(renderer)
  }
 }
}
