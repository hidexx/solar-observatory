import * as T from 'three'
// Periodic cellular texture. Bake once, then sample at two drifting coordinates.
export function granules(){
 const size=512, cells=48
 let seed=183
 const next=()=> (seed=seed*16807%2147483647)/2147483647
 const centers=Float32Array.from({length:cells*cells*2},()=>.09+.82*next())
 const pixels=new Uint8Array(size*size)
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=i*cells/size,y=j*cells/size
  let first=4,second=4
  for(let b=Math.floor(y)-1;b<=Math.floor(y)+1;b++)
   for(let a=Math.floor(x)-1;a<=Math.floor(x)+1;a++){
    const k=2*((b+cells)%cells*cells+(a+cells)%cells)
    const d=(x-a-centers[k])**2+(y-b-centers[k+1])**2
    if(d<first){second=first;first=d}
    else if(d<second)second=d
   }
  const edge=Math.sqrt(second)-Math.sqrt(first)
  pixels[j*size+i]=255*Math.min(1,edge*4.7)*(1-.42*first)
 }
 const map=new T.DataTexture(pixels,size,size,T.RedFormat)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter
 map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}
