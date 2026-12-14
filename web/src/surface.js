export const vert = `
attribute vec4 paint;
uniform float time;
varying vec4 vpaint;
varying vec3 wp;
varying vec2 tc;

void main(){
 vec4 p=vec4(position,1.);
 vpaint=paint;
 tc=uv;

 #ifdef USE_INSTANCING
 p=instanceMatrix*p;
 float wave=time*1.39+p.x*.639+p.y*.37;
 float bud=clamp((position.z-1.9)*.14,0.,1.);
 p.xy+=vec2(.062,.032)*bud*(sin(wave*.6)+.34*sin(time*1.95+p.z*.8));
 if(paint.a*255.<12.5){
   p.xyz+=vec3(.018,.014,.021)*sin(wave*1.7+position.z*3.1)*(.43+uv.x);
   float seed=sin(dot(instanceMatrix[3].xy,vec2(.84,1.77)));
   p.xy+=position.xy*seed*.052*sin(position.z*1.18+position.x*.7+position.y*.5);
   p.z+=.21*seed*sin(position.y*1.1+position.z*.78);
   float twist=sin(dot(instanceMatrix[3].xy,vec2(.542,.876))+position.y*.85);
   vpaint.rgb*=vec3(1.0+.071*twist,1.0+.05*twist,1.-.11*twist);
 }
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
uniform float bearing,time;
uniform sampler2D mobileDepth;uniform mat4 mobileMatrix;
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
 vec3 ac=(mobileMatrix*vec4(p,1.)).xyz*.5+.5;
 if(ac.x>.005&&ac.y>.005&&ac.x<.995&&ac.y<.995&&p.z<5.){
  float light=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)
   light+=step(ac.z-.00012,texture2D(mobileDepth,ac.xy+vec2(float(i),float(j))*.000565).r)/9.;
  vis=min(vis,light);
  c*=.84+.16*light;
 }
 float diffuse=facing*vis;
 vec3 fill=vec3(.64,.668,.698)*(.96+.105*n.z);
 vec3 spec=vec3(0.);
 float fres=pow(clamp(1.-dot(e,n),0.,1.),4.);
 vec3 refl=reflect(-e,n);
 if(k==12){
  float value=.601+.51*leaf.r+.13*leaf.g;
  c*=vec3(1.02,1.105,1.04)*value;
  fill*=.85+.17*min(p.z*.14,1.);
  float sunward=pow(max(0.,dot(-e,sun)),3.);
  c*=vec3(.92,1.,.98)+vec3(.45,.32,.09)*sunward+.129*(noise2(p.xy*3.4)-.45);
  fill+=.135*vec3(.89,1.,.46)*smoothstep(.25,.81,leaf.r);
  diffuse*=.82;
 }else if(k>=13){
  vec2 uv=p.xy*4.72+vec2(.9,2.8)*p.z+noise2(p.xy*11.+p.z*3.7)*.67;
  float patternBark=stone(uv)*.69+stone(p.xy*24.+p.z*3.)*.31;
  float scale=noise2(uv*17.)-.5;
  if(k==14){
    c=mix(vec3(.32,.318,.26),vec3(.554,.557,.471),smoothstep(.33,.427,patternBark));
    c=mix(c,vec3(.745,.729,.642),smoothstep(.577,.67,patternBark));
    c=mix(vec3(.814,.82,.78),c,smoothstep(1.015,1.07,p.z+.055*scale));
  }else{
    float bark=stone(p.xy*55.+p.z*2.);
    c*=.57+.47*patternBark+.48*bark;
  }
  c*=.91+.32*scale+.21*stone(p.xy*48.+vec2(.34,3.2)*p.z);
  c*=.67+.33*smoothstep(.045,.32,p.z);
 }else if(k==3){
  float h=smoothstep(-.22,.47,refl.z+.1*noise2(refl.xy*12.));
  vec3 glass=mix(vec3(.115,.17,.18),env(vec3(refl.xy,max(.06,refl.z)))*vec3(.64,.76,.855),h);
  c=mix(c*.71,glass,.42+.29*fres);
  vec2 windowID=floor(vec2(xy.x*.44,(p.z+.12)*.286));
  float wb=noise2(windowID*27.44);
  vec3 warp=normalize(refl+vec3(.006*wb,.008*wb,.002));
  spec=glass*(.046+.16*fres)+around(warp)*(.26+.245*fres)*vec3(.76,.895,.98);
  c*=.72+.55*wb;
  if(an.z<.4&&wb>.71&&p.z>2.)c=mix(c,vec3(.54,.54,.50)+.088*sin(61.*xy.x),.265);
  diffuse*=.24;
 }else if(k==4){
  float a=stone(p.xy*vec2(3.5,18.)+vec2(.14,-.61)*time);
  vec3 r=reflect(-e,normalize(n+vec3(a-.48,noise2(p.xy*13.)-.52,0.)*.085));
  c=vec3(.139,.256,.222)*(.88+.45*a);
  spec=around(r)*(.21+.58*fres)*(.6+.47*a);
 }else if(k==1){
  float m=stone(xy*.54);
  float fleck=texture2D(grain,xy*.63).g-.5;
  c*=.89+.205*(m-.46)+.15*(noise2(xy*11.)-.45)+.47*fleck;
  c*=vec3(1.125,1.14,1.16);
  float u=dot(p.xy-vec2(398.47,90.55),vec2(-.28,.96));
  if(p.x<397.&&p.x>165.&&abs(u)<4.) {
    float lane=abs(abs(u)-1.94);
    c*=1.-.084*exp(-3.6*(lane-.64)*(lane-.64));
  }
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
 vec3 light=fill+diffuse*vec3(.674,.618,.528);
 vec3 rgb=c*light+spec;
 if(p.z<5.&&k!=4&&k!=12&&p.x>-209.&&p.x<449.&&p.y>-95.&&p.y<203.){
  float oc=texture2D(ao,(p.xy+vec2(210.,96.))/vec2(660.,300.)).r;
  float contact=mix(.53,1.46,smoothstep(.45,.88,n.z));
  rgb*=1.-oc*(1.-smoothstep(.10,3.5,p.z))*contact;
 }
 
 if(an.z<.62)rgb*=.67+.33*smoothstep(-.02,.46,p.z);
 rgb=rgb-.32*max(vec3(0.),rgb-.88);
 float hazeDistance = dist * mix(1.,.57,smoothstep(7.,50.,cameraPosition.z));
 float mist=1.-exp(-.00103*hazeDistance-.000012*hazeDistance*hazeDistance);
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
