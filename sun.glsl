varying vec3 p;
uniform highp sampler3D tex;
uniform sampler2D gran;
uniform float t,rot,a,mode;
uniform float flare;
uniform vec3 source;
float n(vec3 q){return texture(tex,q/64.).r-.5;}
float f(vec3 q){
 return n(q)+.56*n(q*2.09)+.32*n(q*4.19)+.19*n(q*8.47)+.097*n(q*17.1);
}
vec3 warp(vec3 q){
 return texture(tex,q/64.).rgb+.55*texture(tex,q*.033).rgb+.29*texture(tex,q*.067).rgb-.92;
}
float granulation(vec3 p,vec3 normal){
 vec3 weights=pow(abs(normal),vec3(5.));
 vec3 cells=vec3(texture2D(gran,p.yz).r,texture2D(gran,p.zx).r,texture2D(gran,p.xy).r);
 return dot(cells,weights)/dot(weights,vec3(1.))-.64;
}
void main(){
 if(mode==4. && p.x>0. && p.z>0.) discard;
 vec3 v=normalize(p);
 float mu=max(0.,dot(v,normalize(cameraPosition-p)));
 // Bound the deformation of the granulation as active regions drift separately.
 float ang=rot-.306*sin(rot)*v.y*v.y;
 v.xz=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*v.xz;
 float time=t*.052;
 vec3 q=v+warp(v*4.+time*.26)*.043;
 vec3 w=warp(q*14.+time*.4);
 vec3 r=q+w*.018;
 float flow=f(r*36.+time);
 float grain=.72*f(r*151.-time*2.)+.55*granulation((v+.01*w+.002*flow)*2.87+time*.026,v);
 float cells=abs(f(r*76.+flow*.7+time));
 float net=f(r*9.+time*.23);
 float region=0.,spots=0.,pol=0.;
 for(int i=0;i<12;i++){
 float b=float(i);
 float lat=.39*sin(b*1.71+.68);
 float lon=b*2.4-.46-.306*(rot-sin(rot))*sin(lat)*sin(lat);
 vec3 center=vec3(sin(lon)*cos(lat),sin(lat),cos(lon)*cos(lat));
 vec3 d=(v-center)+w*.017;
 float h=length(d);
 region+=exp(-60.*h*h);
 float u=dot(d,vec3(cos(lon),.3,-sin(lon)));
 d-=vec3(cos(lon),.3,-sin(lon))*sign(u)*.044;
 float z=length(d)+grain*.009+flow*.009;
 z*=1.+.35*sin(4.1*b+sign(u));
 spots+=.61*(1.-smoothstep(.008,.02,z))+.39*(1.-smoothstep(.018,.038,z));
 pol+=sign(u)*exp(-190.*z*z);
 }
 float hot=max(0.,net+.36*flow+.22*grain+.22);
 float light=.525+flow*.29+grain*.47+cells*.29+net*.17;
 light+=a*(.64*pow(hot,3.)+.35*region+region*max(0.,flow+grain+.1)*1.5);
 light*=1.-min(.99,spots*1.12*a);
 light*=.36+.64*pow(mu,.62);
 float fresnel=pow(1.-clamp(mu,0.,1.),5.);
 light+=fresnel*(.72+grain*.7);
 light=max(.023,light);
 vec3 col=vec3(1.63*light,.46*pow(light,1.86),.072*pow(light,2.6));
 if(mode==1.){
 float uv=light*.64+a*pow(max(0.,net+flow*.4+grain*.2+.47),4.)*.9;
 col=vec3(.72*uv,.29*uv*uv,1.5*uv);
 }
 if(mode==2.){
 float arc=pow(1.-min(1.,cells),8.)*(.28+region*2.);
 float euv=.08+pow(max(.0,net+.56),3.)*.55+a*(arc+region*.48+flow*.24+grain*.12);
 euv+=.45*pow(1.-mu,3.);
 col=vec3(euv*.09*euv,euv*.85,euv*1.07);
 }
 if(mode==3.) col=vec3(clamp(.36+grain*.13+flow*.035+pol*1.18*a,0.,1.))*(.75+.25*mu);
 if(flare<2.75&&mode<3.){
  float d=length(p-source);
  float flash=exp(-flare*2.1)*(exp(-120.*d*d)*3.+exp(-1300.*d*d)*8.);
  col+=vec3(1.,.75,.43)*flash*(1.+flow*.8+grain*.5);
 }
 gl_FragColor=vec4(max(vec3(0.),col),1.);
}
