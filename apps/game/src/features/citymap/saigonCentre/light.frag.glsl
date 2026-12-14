varying vec3 vPos;
varying vec3 vNorm;
varying vec3 vColour;
varying vec2 vSt;
varying vec4 vFx;
uniform sampler2D uNoise;
#if defined(SC_GROUND) || defined(SC_GALLERY)
uniform sampler2D uHall;
#endif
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
  float tower=smoothstep(-.032,.061,.075+.34*t-ray.y);
  // A broad source for the opposite street. A binary cell mask in a
  // grazing reflection used to stamp square lights across the pavement.
  vec2 f=vec2(a*8.2,ray.y*58.);
  vec2 edge=abs(fract(f)-.5);
  float lit=smoothstep(.52,.91,rand2(floor(f)))*
    (1.-smoothstep(.14,.49,edge.x))*(1.-smoothstep(.04,.39,edge.y));
  vec3 windows=(vec3(.08,.135,.17)+vec3(.07,.07,.085)*t)*(1.-.68*uNight)+lit*champagne*uNight*.32;
  return mix(light,windows,tower*(1.-.19*seam(f,.04)));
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
  #if defined(SC_GROUND) || defined(SC_GALLERY)
    // Broad shop windows, a dark fascia and the edge of a light box. Project
    // onto a local room instead of flashing between random directions.
    vec2 axis=abs(ray.x)>abs(ray.z)?vec2(1.,0.):vec2(0.,1.);
    vec3 wall=p+ray*min(14.,5.2/max(.35,abs(dot(axis,ray.xz))));
    vec2 bay=vec2(dot(wall.xz,axis.yx)/2.38,wall.y/3.9);
    #ifdef SC_GALLERY
    bay.y=(wall.y-uFloor.x)/3.9;
    #endif
    float frame=abs(fract(bay.x)-.5);
    float lamp=aaLine(frame-.439,.015,.027+rough*.18);
    vec3 warm=mix(vec3(.025,.018,.015),vec3(.47,.31,.2),smoothstep(-.04,.57,.56-frame));
    vec3 shop=warm*(.53+.47*rand2(vec2(floor(bay.x),17.)));
    shop+=champagne*lamp*.8;
    shop*=1.-.78*smoothstep(.76,.82,bay.y);
    side=mix(vec3(.225,.17,.13),shop,smoothstep(.03,.31,bay.y));
    side+=champagne*aaLine(bay.y-.804,.01,.024+rough*.14)*1.41;
    side=mix(side,vec3(.48,.39,.27),smoothstep(1.22,1.52,bay.y));
  #endif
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
  #if defined(SC_GROUND) || defined(SC_GALLERY)
    if(uExterior<.5){
      #ifdef SC_GALLERY
      vec4 field=texture2D(uHall,(p.xz+vec2(96.,48.))/vec2(132.,96.));
      #else
      vec4 field=texture2D(uHall,(p.xz+vec2(96.,48.))/vec2(128.,96.));
      #endif
      float offset=p.y-uFloor.x;
      float foot=1.-smoothstep(.01,.72,offset);
      float shop=field.g*(1.-smoothstep(2.24,4.54,offset));
      float well=1.-smoothstep(-.42,3.7,max(court.x,court.y));
      #ifdef SC_GALLERY
      // The B1 staircase does not open onto the skylit court.
      well*=step(0.,uFloor.x);
      atrium*=step(0.,uFloor.x);
      skylight*=step(0.,uFloor.x);
      #endif
      vec3 wash=mix(vec3(1.,.728,.46),vec3(1.,.88,.806),field.b);
      vec3 bounce=mix(vec3(1.,.827,.69),vec3(1.,.949,.883),well*.71);
      // Recessed fixtures throw pools on the counter and paving. The soffit
      // receives indirect light and light from the recessed cove, never the beam.
      float cove=exp(-abs(mod(p.z+.82+4.2,8.4)-4.2)*3.36);
      float spot=exp(-dot(q,q)*10.6);
      float lambert=sat(.49+.42*top+.23*N.x-.18*N.z-.66*down);
      float lift=.64+.36*smoothstep(.12,1.1,offset);
      indirect=bounce*(.216+.056*top+.082*down)*(.86+.26*lambert);
      indirect+=champagne*(.035+.222*spot)*lambert;
      indirect+=wash*shop*(.12+.34*lambert)*lift;
      indirect+=vec3(1.,.774,.519)*(.38*cove+.102*field.a)*down;
      indirect+=daylight*skylight*(.34+.18*top-.205*down);
      indirect+=champagne*.20*exp(-1.85*abs(max(court.x,court.y)))*atrium;
      indirect+=daylight*well*(.086+.12*day)*(1.-.41*uCloud);
      #ifdef SC_GALLERY
      indirect+=mix(vec3(.031,.021,.014),vec3(.011,.023,.041),field.b)*shop;
      indirect+=vec3(.062,.053,.047)*lower*down;
      #endif
      ao*=1.-.47*field.r*foot-.22*field.a*(1.-foot)*down;
      ao*=.72+.28*smoothstep(.0,.32,abs(offset)+.41*abs(N.y));
      // A soft strip catches rolled edges and satin. Enough directionality
      // to see the folds even in the ivory outfits.
      float rimLight=sat(dot(N,vec3(-.69,.66,-.297)));
      indirect+=wash*.175*rimLight*(1.-down)*smoothstep(.21,.88,offset);
      if(vFx.x>14.5&&vFx.x<15.5){
        indirect*=.60+.53*lambert;
        indirect+=champagne*.39*rimLight*pow(1.-sat(dot(N,V)),2.);
      }
    } else {
      direct*=vec3(.78,.798,.819);
      float edge=p.x+.546*p.z+73.66;
      float shelter=1.-smoothstep(.36,4.,abs(edge));
      direct*=1.-shelter*top*.44;
    }
  #endif
  vec3 diffuse=mix(indirect,direct,uExterior);
  float specWeight=(1.-.73*rough);
  vec3 diffuseTerm=albedo*diffuse*(1.-metal*.9);
  vec3 glossy=F*env*specWeight*(1.+.42*top*(1.-metal));
  #if defined(SC_GROUND) || defined(SC_GALLERY)
    if(uExterior<.5){
      float floorGloss=step(abs(p.y-uFloor.x),.045)*step(.975,N.y)*(1.-smoothstep(.31,.55,rough));
      diffuseTerm*=1.-floorGloss*(.078+.24*rim);
      glossy*=1.+floorGloss*(.58+.28*rim);
      #ifdef SC_GALLERY
      glossy*=1.-.56*smoothstep(.45,.98,down)*smoothstep(.13,.51,rough);
      #endif
      if(vFx.x>20.5&&vFx.x<21.5)glossy+=champagne*.154*pow(abs(dot(V,vec3(.264,.86,.436))),9.);
      glow*=.79;
    }
  #endif
  vec3 lamps=glow*albedo*mix(1.,1.25-.32*day,uExterior);
  return (diffuseTerm+glossy)*ao+lamps;
}
