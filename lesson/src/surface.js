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
 #ifdef USE_INSTANCING_COLOR
 if(paint.a*255.>16.5)vpaint.rgb=instanceColor;
 #else
 float wave=time*1.39+p.x*.639+p.y*.37;
 float bud=clamp((position.z-1.9)*.14,0.,1.);
 p.xy+=vec2(.062,.032)*bud*(sin(wave*.6)+.34*sin(time*1.95+p.z*.8));
 if(paint.a*255.<12.5){
   float stem=smoothstep(.035,1.15,position.z);
   p.xyz+=stem*vec3(.018,.014,.021)*sin(wave*1.7+position.z*3.1)*(.43+uv.x);
   float seed=sin(dot(instanceMatrix[3].xy,vec2(.84,1.77)));
   p.xy+=stem*position.xy*seed*.052*sin(position.z*1.18+position.x*.7+position.y*.5);
   p.z+=stem*.21*seed*sin(position.y*1.1+position.z*.78);
   float twist=sin(dot(instanceMatrix[3].xy,vec2(.542,.876))+position.y*.85);
   vpaint.rgb*=vec3(1.0+.071*twist,1.0+.05*twist,1.-.11*twist);
 }
 float h=fract(dot(instanceMatrix[3].xy,vec2(.4131,.6447)));
 vpaint.rgb*=vec3(.875+h*.19,.92+h*.13,.99-h*.05);
 #endif
 #endif
 wp=p.xyz; gl_Position=projectionMatrix*viewMatrix*p;
}`;
export const frag = `
varying vec4 vpaint;
varying vec3 wp;
varying vec2 tc;

uniform sampler2D leaves,sky,shmap,grain,ao,probe;
uniform float bearing,time,year;
uniform sampler2D mobileDepth;uniform mat4 mobileMatrix;
uniform bool writing;
uniform float dd;
uniform mat4 lightmat,door;uniform vec4 cut;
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
 vec3 ng=cross(dFdx(v),dFdy(v));
 vec2 slope=clamp(-ng.xy*sign(ng.z)/max(abs(ng.z),1.e-15),vec2(-2.2),vec2(2.2));
 float edge=smoothstep(.376,.496,max(abs(v.x-.5),abs(v.y-.5)));
 if(edge>.9999)return .82;
 vec2 centre=floor(v.xy/dd)+.5;
 float a=0.,ws=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   vec2 tap=(centre+vec2(float(i),float(j)))*dd;
   vec2 d=tap-v.xy;
   vec2 w=max(vec2(0.),1.5-abs(d/dd));
   float weight=w.x*w.y;
   float z=v.z+dot(slope,d);
   a+=smoothstep(-.00022,-.000035,texture2D(shmap,tap).r-z)*weight;
   ws+=weight;
 }
 return mix(a/max(.001,ws),.82,edge);
}
vec3 around(vec3 r){return texture2D(probe,vec2(.5+(atan(r.x,r.y)-bearing)/6.2831853,.5+asin(clamp(r.z,-1.,1.))/3.14159265)).rgb;}
vec3 env(vec3 r){return texture2D(sky,vec2(.104+atan(r.x,r.y)/6.2831853,.505+asin(clamp(r.z,-1.,1.))/3.14159265)).rgb;}
void main(){
 int k=int(vpaint.w*255.+.5);
 if(cut.x>0.){
   vec3 l=(door*vec4(wp,1.)).xyz;
   if(abs(l.x)<cut.x&&l.y>cut.y-1.64&&l.y<4.6&&l.z>cut.z-.02&&l.z<cut.w-.07)discard;
   if((k==11||k==12||k==13||k==14)&&abs(l.x)<4.2&&l.y>cut.y-25.&&l.y<cut.y+1.)discard;
   if(abs(l.x)<2.2&&l.y>cut.y-6.&&l.y<cut.y&&l.z>cut.z&&l.z<cut.z+3.6)discard;
 }
 // In the modern lane two legacy transverse kerbs project through the asphalt.
 // Only clip those stone faces inside the lane and only for the modern road.
 if(k==6 && year>=2021. && wp.z<.159 && wp.x>429. && wp.y>90. && wp.y<108.
   && abs(vpaint.r-.7843)<.001 && abs(vpaint.g-.7686)<.001 && abs(vpaint.b-.7255)<.001){
   float start=436.847-(wp.y-98.29)*(wp.y>98.29?.24541:.28113);
   if(wp.x>start-5.65 && wp.x<start+5.65)discard;
 }
 vec4 leaf=vec4(1.);
 if(k==12){leaf=texture2D(leaves,tc);if(leaf.a<.38)discard;}
 if(writing){gl_FragColor=vec4(1.);return;}
 vec3 c=vpaint.rgb;vec3 p=wp;
 if(k==15){
   bool early=year<1984.;
   if(early||p.z<-.04&&year<1995.){
    vec2 field=mat2(.966,-.259,.259,.966)*p.xy;
    float t=stone(field*.83);float furrow=.03*sin(field.x*5.+.1*field.y)*smoothstep(75.,180.,length(p.xy-vec2(209.,90.)));
    c=mix(vec3(.298,.407,.166),vec3(.514,.572,.291),smoothstep(.13,.91,t+furrow));
    k=5;
   }else{k=1;}
 }
 if(k==16){if(year<2007.){c=vec3(.832,.757,.594);k=0;}else k=7;}
 if(year<1984.&&k==1)c=mix(c,vec3(.73,.652,.53),.45);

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
   light+=step(ac.z-.00012,texture2D(mobileDepth,ac.xy+vec2(float(i),float(j))/vec2(textureSize(mobileDepth,0))).r)/9.;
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
 }else if(k==17){
  vec3 r=around(refl);
  c*=.9;spec+=mix(vec3(.047,.053,.061),r*.51,.17+.71*fres);
  spec+=.32*pow(max(dot(refl,sun),0.),26.)*vis;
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
  spec=glass*(.046+.16*fres)+around(warp)*step(1995.,year)*(.26+.245*fres)*vec3(.76,.895,.98);
  c*=.72+.55*wb;
  if(an.z<.4&&wb>.71&&p.z>2.)c=mix(c,vec3(.54,.54,.50)+.088*sin(61.*xy.x),.265);
  diffuse*=.24;
 }else if(k==4){
  vec2 flow=p.xy*vec2(1.9,14.)+vec2(.11,-.49)*time;
  float a=stone(flow);
  vec2 waves=vec2(a-.5,stone(flow.yx*vec2(1.7,2.5)+time*.27)-.5);
  vec3 r=reflect(-e,normalize(n+vec3(waves*.147,0.)));
  c=vec3(.127,.239,.207)*(.90+.37*a);
  spec=around(r)*(.205+.71*fres)*(.68+.39*a);
  spec+=vec3(1.,.93,.74)*vis*.39*pow(max(0.,dot(r,sun)),340.);
 }else if(k==1||k==10){
  vec2 local=p.xy-vec2(398.47,90.55);
  float ax=dot(local,vec2(-.96011134,-.27961798));
  float u=dot(local,vec2(-.27961798,.96011134))+.007+.00025*ax;
  float m=stone(xy*.65);
  float grainy=noise2(xy*63.)-.5;
  float speckle=texture2D(grain,xy*.57).g-.5;
  float binder=noise2(xy*9.)-.5;
  float chips=stone(xy*17.3)+.34*speckle;
  if(k==10){
    // Worn thermoplastic markings. Keep the pavement in the same space
    // so a close moving camera never sees grain sliding under the paint.
    float loss=smoothstep(.656,.872,chips+.14*m+.06*binder);
    c=mix(c*vec3(.917,.919,.915),vec3(.31,.299,.294),.36*loss);
    c*=.995+.116*grainy+.123*binder+.15*(m-.5)+.125*speckle;
    spec+=.026*fres;
  }else{
    c*=vec3(1.005,1.022,1.045)*(1.+.168*(m-.5)+.129*binder+.223*grainy+.334*speckle);
    c+=.043*smoothstep(.715,.861,chips);
    c*=1.-.20*(1.-smoothstep(.131,.278,chips));
    if(year>=1984.&&ax>10.&&ax<240.&&abs(u)<4.){
      float offset=abs(u);
      float lane=abs(offset-1.94);
      float wear=lane-.68-.039*sin(ax*.26);
      float travel=exp(-12.*wear*wear);
      c*=1.-.124*travel*(.79+.41*stone(vec2(ax*.27,u*4.1)));
      c+=vec3(.038,.029,.013)*smoothstep(3.31,3.88,offset)*(.41+m);
      c*=1.-.27*smoothstep(3.58,3.863,offset);
      spec+=.037*fres*travel;
    }
    spec+=vec3(.058,.064,.072)*fres*(.61+.54*m);
  }
 }else if(k==2 || k==6 || k==7){
  vec2 uv=mat2(.966,-.259,.259,.966)*xy;
  if(an.z<.64)uv=xy;
  float m=stone(xy*3.);float f=texture2D(grain,xy*.58).g;
  if(k==7){uv/=vec2(.255,.073);uv.x+=.5*floor(uv.y);c=mix(c,vec3(.7,.62,.51),seam(uv,.028)*.69);}
  if(k==2){uv/=vec2(.68,.435);
    float slab=noise2(floor(uv)*3.45)-.5;
    float cut=seam(uv,.009);
    float edge=seam(uv-vec2(.013),.014);
    c*=vec3(1.+.20*slab,1.+.179*slab,1.+.135*slab)*(1.-cut*.364+.11*edge);
    c*=1.+.095*(stone(xy*.43)-.5);}
  c*=.987+.106*(m-.48)+.21*(f-.46);
  spec+=.047*fres;
 }else if(k==5){
  float l=stone(p.xy*1.8);
  float b=noise2(xy*51.);float g=noise2(xy*5.);
  c*=vec3(.932,1.02,1.005)*(.982+.43*(l-.5)+.16*(g-.5)+.55*(b-.5));
 }else if(k==8||k==9){
  c*=.92;spec=c*(.28+.19*fres)*env(refl)+vec3(.39)*vis*pow(max(0.,dot(refl,sun)),18.);
 }else if(k!=11){
  c*=.98+.083*(stone(xy*1.54)-.45)+.055*(noise2(xy*62.)-.5);
 }
 vec3 light=fill+diffuse*vec3(.674,.618,.528);
 vec3 rgb=c*light+spec;
 if(year>=2021.&&p.z<5.&&k!=4&&k!=12&&p.x>-209.&&p.x<449.&&p.y>-95.&&p.y<203.){
  float oc=texture2D(ao,(p.xy+vec2(210.,96.))/vec2(660.,300.)).r;
  float contact=mix(.53,1.46,smoothstep(.45,.88,n.z));
  rgb*=1.-oc*(1.-smoothstep(.10,3.5,p.z))*contact;
 }

 if(an.z<.62)rgb*=.67+.33*smoothstep(-.02,.46,p.z);
 // Smooth shoulder for sunlit pale stone and reflective paint.
 vec3 excess=max(vec3(0.),rgb-.788);
 rgb=min(rgb,vec3(.788))+.222*excess/(excess+.222);
 float hazeDistance = dist * mix(1.,.57,smoothstep(7.,50.,cameraPosition.z));
 float mist=1.-exp(-.00103*hazeDistance-.000012*hazeDistance*hazeDistance);if(year<1975.)mist=1.-exp(-.00143*hazeDistance-.0000015*hazeDistance*hazeDistance);
 if(cameraPosition.z>22.){
  float dx=length(cameraPosition.xy-p.xy);
  float high=1.-exp(-.00019*dist-.00000018*dx*dx);
  high=mix(high,1.,smoothstep(1090.,1710.,dist));
  mist=mix(mist,high,smoothstep(22.,130.,cameraPosition.z));
 }
 // Match distant objects to the actual horizon rather than a solid white strip.
 vec3 air=vec3(.811,.857,.889);
 if(mist>.12){
  vec3 ray=-e;
  vec3 horizon=texture2D(sky,vec2(.104+atan(ray.x,ray.y)/6.283185307,.5+asin(clamp(ray.z,-1.,1.))/3.14159265)).rgb;
  air=mix(air,horizon,smoothstep(-.14,.03,ray.z)*smoothstep(.12,.94,mist));
 }
 gl_FragColor=vec4(mix(rgb,air,mist),1.);
}`;
export const screen = `
varying vec2 u;
uniform sampler2D img,zbuf,past;uniform float dissolve;
uniform vec2 px;
uniform vec4 printFilm;uniform float lens;uniform vec4 cinema;
uniform float near;float Z(vec2 p){return near/(1.-texture2D(zbuf,p).x*(1.-near/1780.));}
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
 if(cinema.x>.001){
   float depth=cinema.x,stage=cinema.y,dist=length(u-.5);
   float diff=abs(1./max(.32,z)-1./max(depth,.32));
   float coc=min(14.,diff*(printFilm.x>.5?12.5:7.5))*stage;
   // Occlusion-aware aperture. The focus distance follows the authored lens track.
   if(coc>.62&&cinema.w<.5){
    vec2 r=vec2(.75,.66);float total=1.;vec3 sum=col;
    for(int i=0;i<16;i++){
     r=mat2(-.73737,.67549,-.67549,-.73737)*r;
     vec2 uv=u+px*r*(coc*sqrt((float(i)+.5)/16.));
     float d=Z(uv);float wt=z<depth?1.:smoothstep(-.12,.02,d-depth);
     sum+=wt*texture2D(img,uv).rgb;total+=wt;
    }
    col=mix(col,sum/total,smoothstep(.62,2.,coc));
   }
   if(printFilm.x>.5){
    // Selective dye retention gives the cord continuity through changing stocks.
    float phase=printFilm.z, memory=printFilm.y;
    vec3 soft=vec3(0.);
    for(int j=0;j<8;j++){
     float a=float(j)*2.39996;
     vec2 offset=vec2(cos(a),sin(a))*px*(2.+float(j)*2.35);
     vec3 tap=texture2D(img,u+offset).rgb;
     soft+=max(tap-.68,0.);
    }
    vec3 grainSalt=vec3(.06711056,.00583715,52.982);
    float grain=fract(grainSalt.z*fract(dot(floor(gl_FragCoord.xy)+printFilm.w*vec2(2.3,13.7),grainSalt.xy)))-.5;
    col+=soft*vec3(.044,.037,.028);
    float y=dot(col,vec3(.2126,.7152,.0722));
    float red=smoothstep(.06,.25,col.r-max(col.g,col.b));
    float sunGold=phase==3.||phase==7.?1.:.38;
    vec3 stock=mix(vec3(.024,.011,-.021),vec3(.065,.012,-.042),memory);
    vec3 shadow=vec3(-.018,.008,.029)*(1.-memory*.65);
    col=mix(vec3(y),col,1.04-.77*memory+.31*memory*red);
    col=(col-.43)*(1.097-.092*memory)+.431;
    col+=mix(shadow,stock,smoothstep(.08,.82,y));
    col+=vec3(.059,.018,-.016)*sunGold*smoothstep(.24,.69,y);
    col+=vec3(.012,.017,.024);
    float vignette=dot((u-.5)*vec2(1.04,.95),(u-.5)*vec2(1.04,.95));
    col*=1.035-.48*vignette;
    col+=grain*(.023+.045*memory);
    col=max(vec3(.018,.024,.028),col);
    vec3 v=max(vec3(0.),col-.82);col=min(col,vec3(.82))+.19*(1.-exp(-v/.19));
   }else{
   vec3 lum=vec3(.213,.715,.072);float y=dot(lum,col);
   vec3 glow=vec3(0.);
   for(int i=0;i<4;i++){
     vec2 a=vec2(float(i+1)*6.,.7)*px;
     glow+=max(texture2D(img,u+a).rgb-.785,0.)+max(texture2D(img,u-a).rgb-.785,0.);
   }
   col+=glow*vec3(.072,.055,.041);
   vec3 split=mix(vec3(-.012,.011,.023),vec3(.055,.016,-.038),smoothstep(.12,.84,y));
   col=mix(vec3(y),col,mix(.84,.976,stage));
   col=(col-.44)*mix(1.105,1.044,stage)+.443+split;
   col*=1.04-.41*pow(dist,2.11);
   col+=vec3(.011,.012,.016);
   float dither=fract(52.982*fract(dot(gl_FragCoord.xy+floor(cinema.z*16.),vec2(.06711056,.00583715))))-.5;
   col+=dither*.013;
   float dawn=smoothstep(16.,20.,cinema.z)*(1.-smoothstep(48.,78.,cinema.z));
   col=mix(col,vec3(dot(col,lum))*vec3(1.075,.979,.85)+vec3(.021,.008,.004),dawn*.58);
   col=col*(1.-.071*stage);
   if(cinema.z>170.&&cinema.z<196.){
     col*=mix(vec3(1.),vec3(.85,.848,.839),stage);
     col+=vec3(-.036,.013,.028)*stage*(1.-smoothstep(.16,.53,y));
   }
  float snap=cinema.z-136.705;
  if(snap>=0.&&snap<.46)col=mix(col,vec3(1.,.963,.885),.64*exp(-snap*13.7));
 }
 }
 if(dissolve<1.)col=mix(texture2D(past,u).rgb,col,dissolve);
 gl_FragColor=vec4(col,1.);
}`;
