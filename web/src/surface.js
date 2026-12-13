export const vert = `
attribute vec4 paint;
varying vec4 vpaint;
varying vec3 wp;
varying vec2 tc;

void main(){
 vec4 p=vec4(position,1.);
 vpaint=paint;
 tc=uv;

 #ifdef USE_INSTANCING
 p=instanceMatrix*p;
 float h=fract(dot(instanceMatrix[3].xy,vec2(.4131,.6447)));
 vpaint.rgb*=vec3(.875+h*.19,.92+h*.13,.99-h*.05);
 #endif
 wp=p.xyz; gl_Position=projectionMatrix*viewMatrix*p;
}`;
export const frag = `
varying vec4 vpaint;
varying vec3 wp;
varying vec2 tc;

uniform sampler2D leaves,sky,shmap,grain,ao,probe;
uniform float bearing;
uniform bool writing;
uniform float dd;
uniform mat4 lightmat;
uniform vec3 sun;
float noise2(vec2 p){return texture2D(grain,p/256.).r;}
float stone(vec2 p){return noise2(p)*.55+noise2(p*3.87)*.32+noise2(p*13.)*.13;}
float seam(vec2 uv,float w){
 vec2 delta=abs(fract(uv+.5)-.5);vec2 aa=fwidth(uv)+vec2(.0005);
 vec2 k=(1.-smoothstep(vec2(w)-aa*.4,vec2(w)+aa*.6,delta))*clamp(vec2(.17)/aa,0.,1.);
 return max(k.x,k.y);
}
float shadow(vec3 p,float n){
 vec4 s=lightmat*vec4(p,1.);
 vec3 v=s.xyz*.5+.5;
 float edge=smoothstep(.396,.496,max(abs(v.x-.5),abs(v.y-.5)));
 if(edge>.9999)return .82;
 float b=.000046+min(.00105,dd*.765*sqrt(max(1.-n*n,0.))/max(n,.16));float z=v.z-b;
 vec2 uv=v.xy/dd-.5;
 vec2 r=fract(uv);vec2 q=(floor(uv)+.5)*dd;
 float a=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
 vec2 d=vec2(float(i),float(j));
 vec2 w=vec2(1.5)-abs(d-r+.5);
 a+=step(z,texture2D(shmap,q+dd*d).x)*w.x*w.y;}
 vec2 sum=vec2(2.5)-abs(r-.5);
 return mix(a/(sum.x*sum.y),.82,edge);
}
vec3 around(vec3 r){return texture2D(probe,vec2(.5+(atan(r.x,r.y)-bearing)/6.2831853,.5+asin(clamp(r.z,-1.,1.))/3.14159265)).rgb;}
vec3 env(vec3 r){return texture2D(sky,vec2(.104+atan(r.x,r.y)/6.2831853,.505+asin(clamp(r.z,-1.,1.))/3.14159265)).rgb;}
void main(){
 int k=int(vpaint.w*255.+.5);
 vec4 leaf=vec4(1.);
 if(k==12){leaf=texture2D(leaves,tc);if(leaf.a<.38)discard;}
 if(writing){gl_FragColor=vec4(1.);return;}
 vec3 c=vpaint.rgb;vec3 p=wp;
 vec3 e=cameraPosition-p;
 float dist=length(e);e/=max(dist,.0001);
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 float direct=dot(n,sun);
 float facing=max(direct,0.);
 bool green=k==12||k==11;
 if(green)facing=.63+.32*abs(direct);
 vec3 an=abs(n);
 vec2 xy=an.z>.64?p.xy:vec2(an.x>an.y?p.y:p.x,p.z);
 float vis=shadow(p,facing);
 float diffuse=facing*vis;
 vec3 fill=vec3(.607,.627,.675)*(.96+.105*n.z);
 vec3 spec=vec3(0.);
 float fres=pow(clamp(1.-dot(e,n),0.,1.),4.);
 vec3 refl=reflect(-e,n);
 if(k==12){
  float value=.671+.55*leaf.r;
  c*=vec3(1.02,1.105,1.04)*value;
  fill*=.79+.18*min(p.z*.14,1.);
  diffuse*=.82;
 }else if(k>=13){
  vec2 uv=(p.xy+vec2(.218,-.511)*p.z)*4.28;
  float patternBark=stone(uv)*.69+stone(p.xy*24.+p.z*3.)*.31;
  float scale=noise2(uv*17.)-.5;
  if(k==14){
    c=mix(vec3(.30,.29,.235),vec3(.65,.605,.49),smoothstep(.33,.427,patternBark));
    c=mix(c,vec3(.88,.854,.76),smoothstep(.577,.67,patternBark));
    c=mix(vec3(.814,.82,.78),c,smoothstep(1.015,1.07,p.z+.055*scale));
  }else{
    float bark=stone(p.xy*55.+p.z*2.);
    c*=.57+.47*patternBark+.48*bark;
  }
  c*=.95+.45*scale;
 }else if(k==3){
  float h=smoothstep(-.22,.47,refl.z+.1*noise2(refl.xy*12.));
  vec3 glass=mix(vec3(.115,.17,.18),env(vec3(refl.xy,max(.06,refl.z)))*vec3(.64,.76,.855),h);
  c=mix(c*.71,glass,.42+.29*fres);
  spec=glass*(.046+.16*fres)+around(refl)*(.30+.21*fres)*vec3(.76,.895,.98);
  diffuse*=.24;
 }else if(k==4){
  float a=stone(p.xy*vec2(3.5,18.));
  vec3 r=reflect(-e,normalize(n+vec3(a-.48,noise2(p.xy*13.)-.52,0.)*.085));
  c=vec3(.139,.256,.222)*(.88+.45*a);
  spec=around(r)*(.21+.58*fres)*(.6+.47*a);
 }else if(k==1){
  float m=stone(xy*.54);
  float fleck=texture2D(grain,xy*.63).g-.5;
  c*=.89+.205*(m-.46)+.15*(noise2(xy*11.)-.45)+.47*fleck;
  c*=vec3(.99,.999,1.04);
  spec+=.046*fres;
 }else if(k==2 || k==6 || k==7){
  vec2 uv=mat2(.966,-.259,.259,.966)*xy;
  if(an.z<.64)uv=xy;
  float m=stone(xy*3.);float f=texture2D(grain,xy*.58).g;
  if(k==7){uv/=vec2(.255,.073);uv.x+=.5*floor(uv.y);c=mix(c,vec3(.7,.62,.51),seam(uv,.028)*.69);}
  if(k==2){uv/=vec2(.68,.435);c*=.958+.086*noise2(floor(uv)*3.45);c*=1.-seam(uv,.0075)*.29;}
  c*=.987+.106*(m-.48)+.21*(f-.46);
  spec+=.047*fres;
 }else if(k==5){
  float l=stone(p.xy*1.8);
  float b=noise2(xy*51.);float g=noise2(xy*5.);
  c*=vec3(.917,1.06,1.04)*(.995+.63*(l-.5)+.20*(g-.5)+.64*(b-.5));
 }else if(k==8||k==9){
  c*=.92;spec=c*(.28+.19*fres)*env(refl)+vec3(.39)*vis*pow(max(0.,dot(refl,sun)),18.);
 }else if(k!=11){
  c*=.98+.083*(stone(xy*1.54)-.45)+.055*(noise2(xy*62.)-.5);
 }
 vec3 light=fill+diffuse*vec3(.657,.583,.476);
 vec3 rgb=c*light+spec;
 if(p.z<5.&&k!=4&&k!=12){
  float oc=texture2D(ao,(p.xy+vec2(210.,96.))/vec2(660.,300.)).r;
  float contact=mix(.53,1.46,smoothstep(.45,.88,n.z));
  rgb*=1.-oc*(1.-smoothstep(.10,3.5,p.z))*contact;
 }
 
 if(an.z<.62)rgb*=.67+.33*smoothstep(-.02,.46,p.z);
 rgb=rgb-.32*max(vec3(0.),rgb-.88);
 float mist=1.-exp(-.00116*dist-.000016*dist*dist);
 gl_FragColor=vec4(mix(rgb,vec3(.811,.857,.889),mist),1.);
}`;
export const screen = `
varying vec2 u;
uniform sampler2D img,zbuf;
uniform vec2 px;
uniform float lens;
float Z(vec2 p){return .072/(1.-texture2D(zbuf,p).x*(1.-.072/380.));}
float test(float v,vec2 p,float ds){
 float h=v-Z(p);
 return smoothstep(.005,ds,h)*(1.-smoothstep(ds,5.*ds,h));}
void main(){
 vec3 col=texture2D(img,u).rgb;float z=Z(u);
 if(z<110.){
  float a=0.;float w=.125;
  float adj=fract(dot(gl_FragCoord.xy,vec2(.318,.703)))*1.989;
  vec2 s=vec2(cos(adj),sin(adj));
  for(int i=0;i<7;i++){
   float radius=1.55+float(i)*1.91;float h=z*radius*lens;
   vec2 q=px*s*radius;
   a+=max(0.,test(z,u+q,h)+test(z,u-q,h)-.42)*w;
   s=mat2(-.73737,.67549,-.67549,-.73737)*s;
  }
  col*=1.-min(.29,a*.39)*(1.-smoothstep(36.,95.,z));
 }
 col=col*1.036-.018;col*=1.024-.136*dot(u-.5,u-.5);
 gl_FragColor=vec4(col,1.);
}`;
