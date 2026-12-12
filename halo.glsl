varying vec2 xy;
uniform highp sampler3D tex;
uniform float t,a,mode;
float n(vec3 p){return texture(tex,p/64.).r-.5;}
float f(vec3 p){return n(p)+.55*n(p*2.1)+.27*n(p*4.3)+.17*n(p*8.7);}
void main(){
 float d=length(xy)-1.;
 if(d<-.006) discard;
 vec3 q=vec3(normalize(xy),d);
 q.z-=t*.014;
 float m=f(q*vec3(7.,7.,3.));
 q.xy+=.032*vec2(m,f(q*13.));
 float l=f(q*vec3(52.,52.,7.));
 float s=f(q*vec3(246.,246.,30.));
 float ray=pow(max(.01,.64+m*.7+l*.55+s*.32),3.);
 d=max(d,0.);
 float b=.115*exp(-d*5.)+a*(.23*ray*exp(-d*9.)+.78*exp(-d*47.)*(.75+l+s*.75)+1.45*exp(-d*180.));
 vec3 tint=mode==1.?vec3(.54,.18,1.):mode==2.?vec3(.06,.82,1.):vec3(1.,.18+.22*exp(-d*48.),.033);
 gl_FragColor=vec4(tint*max(b,0.)*(1.-smoothstep(.65,1.,d)),1.);
}
