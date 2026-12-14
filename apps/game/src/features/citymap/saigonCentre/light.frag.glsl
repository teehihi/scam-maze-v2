varying vec3 vPos;
varying vec3 vNorm;
varying vec3 vColour;
varying vec2 vSt;
varying vec4 vFx;
uniform sampler2D uNoise;
uniform sampler2D uType;
uniform float uNight;
uniform float uCloud;
uniform float uRain;
uniform float uTime;
uniform vec3 uSun;
uniform vec3 uOrigin;
uniform float uExterior;
uniform vec2 uFloor;
uniform sampler2D uMirror;
uniform mat4 uMirrorMatrix;
uniform float uReflect;
uniform float uReflectY;
#include <fog_pars_fragment>

const vec3 champagne=vec3(1.,.875,.699);
const vec3 daylight=vec3(.84,.92,1.);
float sat(float x){return clamp(x,0.,1.);}
float rand2(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float aaLine(float d,float width,float aa){
  return 1.-smoothstep(max(0.,width-aa),width+aa,abs(d));
}
float seam(vec2 s,float w) {
  vec2 a=max(vec2(.0001),fwidth(s));
  vec2 d=abs(fract(s+.5)-.5);
  vec2 g=vec2(1.)-smoothstep(max(vec2(0.),vec2(w)-a),vec2(w)+a,d);
  return max(g.x*min(1.,w/a.x),g.y*min(1.,w/a.y));
}
vec3 sky(vec3 ray){
  float altitude=sat(ray.y*.8+.3);
  vec3 horizon=mix(vec3(.61,.77,.91),vec3(.69,.70,.71),uCloud);
  vec3 sky=mix(horizon,vec3(.076,.25,.55),altitude);
  vec3 light=mix(sky,vec3(.018,.033,.062),uNight);
  float a=atan(ray.x,ray.z)*6.;
  float t=rand2(vec2(floor(a),38.));
  float tower=smoothstep(.02,.04,.06+.45*t-ray.y);
  vec2 f=vec2(a*6.,ray.y*62.);
  float lit=step(.77,rand2(floor(f)));
  vec3 windows=(vec3(.08,.135,.17)+vec3(.07,.07,.085)*t)*(1.-.78*uNight)+lit*champagne*uNight*.55;
  return mix(light,windows,tower*(1.-.35*seam(f,.04)));
}

// Local reflection proxy for small objects. Project the repeated luminaires
// onto the current ceiling plane, then broaden by the material lobe.
vec3 ceiling(vec3 p,vec3 ray,float rough){
  float H=uFloor.y-p.y;
  vec2 xy=p.xz+ray.xz*H/max(.16,ray.y);
  vec2 q=(fract(xy/2.8+.5)-.5)*2.8;
  float r=max(.038,rough*rough*1.45+.024);
  float hot=exp(-dot(q,q)/(r*r))*min(5.,.083/(r*r));
  vec2 trims=abs(abs(xy-vec2(-6.8,21.6))-vec2(15.4,8.7));
  float line=aaLine(min(trims.x,trims.y),.028,r);
  float rail=aaLine((fract((xy.y+.82)/8.4+.5)-.5)*8.4,.016,r);
  vec3 tint=mix(vec3(.29,.22,.17),vec3(.65,.62,.55),sat(ray.y+.21));
  vec2 fac=vec2(atan(ray.x,ray.z)*4.,ray.y*4.);
  float pane=rand2(floor(fac+vec2(.05*p.x,.11*p.y)));
  vec3 side=mix(vec3(.051,.037,.026),vec3(1.05,.93,.88),pane*pane);
  vec3 above=daylight*tint+champagne*(hot+(line*.18+rail*.1)/r);
  return mix(side,above,smoothstep(.04,.34,ray.y));
}
vec3 finishColour(vec3 albedo,vec3 N,vec3 V,float rough,float metal,float glow,vec3 env,float ao) {
  vec3 p=vPos;
  float day=1.-uNight;
  float top=max(N.y,0.);
  float down=max(-N.y,0.);
  float rim=pow(1.-sat(dot(N,V)),5.);
  vec3 F0=mix(vec3(.04),albedo,metal);
  vec3 F=F0+(max(vec3(1.-rough),F0)-F0)*rim;
  float sun=sat(dot(N,normalize(uSun)));
  vec3 direct=daylight*mix(.65,.14,uNight)+champagne*sun*day*(.94-.81*uCloud);
  direct*=.65+.35*top-.35*down;
  vec2 court=abs(p.xz-vec2(-6.8,21.6))-vec2(14.8,8.);
  float atrium=1.-smoothstep(-.5,12.,max(court.x,court.y));
  float west=1.-smoothstep(.0,14.,abs(p.x+.544*p.z+73.65));
  float perimeter=max(west,1.-smoothstep(.0,9.,min(47.-p.z,p.z+44.)));
  float skylight=(.27*atrium+.38*perimeter)*day*(1.-uCloud*.36)*step(.1,p.y);
  vec2 q=fract(p.xz/2.8+.5)-.5;
  float pool=exp(-dot(q,q)*7.1);
  float reveal=abs(uFloor.y-p.y-.31);
  float wallWash=.47+.69*exp(-reveal*1.8);
  float lower=1.-smoothstep(-4.5,.1,uFloor.x);
  float restaurant=step(21.,uFloor.x);
  float ambient=1.-.14*lower-.13*restaurant;
  vec3 tint=mix(daylight,champagne,.35+.39*restaurant+.19*lower);
  float direction=.85+.11*N.x-.075*N.z+.12*top-.08*down;
  vec3 indirect=ambient*tint*(.445+.085*top+.11*down)*direction;
  indirect+=daylight*skylight*(.72+.15*top-.31*down);
  indirect+=champagne*(.036+.28*pool)*mix(wallWash,1.,top);
  indirect+=champagne*.33*exp(-1.7*abs(max(court.x,court.y)))*atrium;
  indirect+=vec3(.16,.128,.092)*exp(-abs(mod(p.z+.82+4.2,8.4)-4.2)*.98)*down;
  indirect*=.69+.31*smoothstep(.0,.45,min(abs(p.y-uFloor.x),abs(p.y-uFloor.y))+.48*abs(N.y));
  vec3 diffuse=mix(indirect,direct,uExterior);
  float specWeight=(1.-.73*rough);
  vec3 diffuseTerm=albedo*diffuse*(1.-metal*.9);
  vec3 glossy=F*env*specWeight*(1.+.42*top*(1.-metal));
  vec3 lamps=glow*albedo*mix(1.,1.25-.32*day,uExterior);
  return (diffuseTerm+glossy)*ao+lamps;
}
