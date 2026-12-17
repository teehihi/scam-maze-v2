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
uniform sampler2D uTenantArtwork;
uniform float uNight;
uniform float uCloud;
uniform float uRain;
uniform float uTime;
uniform vec3 uSun;
uniform vec3 uOrigin;
uniform float uExterior;
uniform vec2 uFloor;
#ifdef SC_WEST_HALL
// Shopfront centres, widths and depths from the L4 plan. East-facing
// bookshop, west-facing lounge, north-facing brewing counter.
uniform vec4 uBooks;
uniform vec4 uLounge;
uniform vec4 uBrew;
vec2 bookPoint(vec3 p){return (p.zx-uBooks.yx)*vec2(1.,-1.);}
vec2 loungePoint(vec3 p){return (p.zx-uLounge.yx)*vec2(-1.,1.);}
bool inShop(vec2 q, vec4 lease){
  return abs(q.x)<.5*lease.z&&q.y>.0&&q.y<lease.w;
}
float beam(float x, float spread){return exp(-x*x*spread);}
#endif
#ifdef SC_DINING
uniform vec4 uGoGiLayout;
uniform sampler2D uGoGiField;
// World-space frame of L5-14, taken from the actual lease and milled counter.
uniform vec4 uBarFrame;
uniform vec4 uBarShape;
vec2 barPoint(vec3 p){
  vec2 d=p.xz-uBarFrame.xy;
  return vec2(dot(d,uBarFrame.zw),dot(d,vec2(-uBarFrame.w,uBarFrame.z)));
}
float lipAt(float x){
  return uBarShape.x*sin(x*uBarShape.y)+uBarShape.z*cos(x*uBarShape.w);
}
float washAxis(float u){
  // Eleven adjustable heads along the beam at 1.41 m centres.
  return u-clamp(floor(u/1.41+.5),-5.,5.)*1.41;
}
#endif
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
      #ifdef SC_DINING
      // West-facing L5-11. Keep the sign and the common floor outside the
      // local light field. Disable the concourse fixture stamps inside.
      vec2 grill=vec2(uGoGiLayout.y-p.z,p.x-uGoGiLayout.x);
      float sideGap=.5*uGoGiLayout.z-abs(grill.x);
      float backGap=uGoGiLayout.w-grill.y;
      bool inGrill=sideGap>.12 && grill.y>.02 && backGap>.15 && offset>.01 && offset<3.36;
      if(inGrill)field.rg=vec2(.41,.475);
      #endif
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
      #ifdef SC_DINING
      vec2 bar=barPoint(p);
      if(abs(bar.x)<8.5 && bar.y> -1.84 && bar.y<3.23){
        float height=offset;
        float u=washAxis(bar.x);
        float cone=exp(-u*u*4.7);
        float limit=(1.-smoothstep(7.77,8.5,abs(bar.x)))*
          smoothstep(-1.84,-.98,bar.y)*(1.-smoothstep(2.83,3.23,bar.y));
        // Warm light from the concealed linear fittings below both lips.
        // The stone strip receives bounce, the counter darkens the timber
        // reveal and the upper surface stays out of the underside beam.
        float depth=bar.y-lipAt(bar.x);
        float under=1.-smoothstep(.73,.776,height);
        float face=smoothstep(-.29,.11,depth)*(1.-smoothstep(.129,.203,depth));
        float seat=exp(-3.7*(depth+.282)*(depth+.282));
        float eave=exp(-abs(height-.707)*4.25);
        float plinth=exp(-abs(height-.075)*5.86);
        float strip=under*(face*(1.69*eave+.46*plinth+.182)+seat*(.62+.58*eave)*(.27+.73*top));
        float spill=under*top*exp(-2.27*abs(depth+.125))*(1.-smoothstep(.19,.36,depth));
        float board=smoothstep(.751,.819,height)*(1.-smoothstep(1.25,1.55,height))*
          (1.-smoothstep(.49,1.25,abs(depth)));
        float occlusion=face*(1.-smoothstep(.817,1.067,height))*smoothstep(.716,.811,height);
        float pool=cone*exp(-abs(bar.y-1.437)*1.91);
        float upLight=down*pool*smoothstep(2.96,3.29,height);
        vec3 room=indirect*(.695+.15*top-.36*occlusion);
        room+=vec3(1.,.748,.477)*(strip+spill*.52+board*top*(.175+.285*cone));
        room+=vec3(1.,.905,.773)*(.68*upLight+.11*pool);
        indirect=mix(indirect,room,limit);
        if(vFx.x>28.5 && vFx.x<29.5)indirect+=vec3(1.,.936,.86)*(.18+.92*cone);
        // The continuous floor-field stamp covers the whole curved counter.
        // Restore the lit apron only. Individual chair feet still carry AO.
        if(vFx.x>30.5 && vFx.x<31.5)ao=mix(ao,.96,seat*.84);
      }
      if(inGrill){
        vec4 map=texture2D(uGoGiField,grill/uGoGiLayout.zw+vec2(.5,0.));
        float wall=min(sideGap,backGap);
        float hostZone=smoothstep(.82,1.19,grill.x)*(1.-smoothstep(1.45,2.18,grill.y));
        // Blend to the existing light at the host station, including its
        // specular response, instead of dimming the approved checkout.
        vec3 hostLight=indirect, hostEnv=env;
        float hostAO=ao;
        if(hostZone>.001){
          float pooled=map.r*smoothstep(.24,.71,offset)*(1.-smoothstep(1.21,1.62,offset));
          float beam=map.g*(1.-smoothstep(2.4,3.03,offset));
          float vertical=1.-abs(N.y);
          float floorMask=1.-smoothstep(.035,.47,offset);
          float hostRim=exp(-1.64*wall)*smoothstep(1.12,2.31,offset)*(1.-smoothstep(2.32,2.61,offset));
          float hostBench=exp(-5.1*abs(offset-1.09))*exp(-2.3*wall);
          hostLight*=vec3(.66,.775,.99)*(.689+.219*top+.33*floorMask);
          hostLight*=1.-.183*vertical*exp(-2.2*wall);
          hostLight+=vec3(1.,.935,.774)*pooled*(.27+.846*top-.22*down);
          hostLight+=vec3(1.,.932,.837)*beam*(.205+.516*top+1.427*hostRim);
          hostLight+=vec3(.31,.291,.252)*smoothstep(2.76,3.35,offset)*(.39+down);
          hostLight+=vec3(.446,.77,1.)*map.b*(.32+.39*top);
          hostLight+=vertical*(vec3(.661,.78,.486)*.512*exp(-8.4*abs(offset-2.548))+vec3(1.,.768,.546)*1.982*hostBench);
          float hostIntake=pooled*exp(-9.*abs(offset-1.43));
          hostLight+=vec3(1.,.93,.82)*hostIntake*(.58+down);
          float hostShine=pow(max(0.,dot(N,normalize(normalize(vec3(-.42,.73,.29))+V))),mix(82.,21.,rough));
          float hostNickel=smoothstep(.18,.66,metal);
          vec3 hostRay=reflect(-V,N);
          hostEnv*=vec3(.939,.987,1.085)*(1.-.53*hostNickel);
          hostEnv+=vec3(.93,.958,1.)*(.43+hostNickel+hostIntake)*hostShine*4.38;
          hostEnv+=vec3(.86,.92,1.)*hostNickel*(.026+.04*hostIntake+1.863*pow(abs(dot(hostRay,vec3(.81,0.,.586))),12.)+.327*exp(-abs(hostRay.y-.27)*6.));
          hostEnv+=vec3(.96,.916,.824)*hostNickel*pow(abs(hostRay.z),38.)*.88;
          hostAO=mix(hostAO,.97,floorMask*.79)*(1.-map.a*floorMask*.729);
        }
        float table=map.r*smoothstep(.24,.71,offset)*(1.-smoothstep(1.21,1.62,offset));
        float track=map.g*(1.-smoothstep(2.4,3.03,offset));
        float upright=1.-abs(N.y);
        float coveLight=exp(-8.4*abs(offset-2.548));
        float benchLight=exp(-5.1*abs(offset-1.09))*exp(-2.3*wall);
        float rimWash=exp(-1.64*wall)*smoothstep(1.12,2.31,offset)*(1.-smoothstep(2.32,2.61,offset));
        float floorMask=1.-smoothstep(.035,.47,offset);
        // Lose the flat concourse fill further inside. The low return from
        // the oak and stone preserves detail below the warm local fixtures.
        float corridor=exp(-grill.y*.265);
        float underBench=exp(-4.15*wall)*exp(-3.4*offset);
        float floorLift=(.17+.13*map.g)*floorMask;
        float roomFill=.53+.23*corridor+.112*top;
        indirect*=vec3(.80,.842,.91)*(roomFill+floorLift);
        indirect*=1.-.208*upright*exp(-2.2*wall);
        indirect+=vec3(.86,.63,.432)*(.055+.116*down)*(.36+.64*map.r)*exp(-.39*offset);
        indirect+=vec3(1.,.907,.721)*table*(.247+.885*top-.21*down);
        indirect+=vec3(1.,.947,.852)*track*(.205+.605*top+1.58*rimWash);
        // Warm reflected pools on the exposed slab, cooler spill along
        // the duct edges. The fixtures remain dark in the gaps between.
        if(vFx.x>45.5 && vFx.x<46.5){
          float bounce=.36*map.r+.57*map.g+.19*coveLight;
          float rake=clamp(dot(N,normalize(vec3(.46,-.65,-.605))),0.,1.);
          indirect+=vec3(.868,.831,.794)*(.121+.263*rake+bounce)*(.58+.63*down);
          env=mix(env,vec3(.154,.149,.151)+vec3(.395,.376,.342)*bounce,.74);
        }else{
          indirect+=vec3(.31,.291,.252)*smoothstep(2.76,3.35,offset)*(.39+down);
        }
        indirect+=vec3(.446,.77,1.)*map.b*(.32+.39*top);
        indirect+=upright*(vec3(.667,.793,.512)*.398*coveLight+vec3(1.,.769,.557)*1.37*benchLight);
        // Every third head lands between booths rather than on a side wall.
        // Use the same measured field for the warm reflected wall wash.
        indirect+=vec3(1.,.785,.583)*upright*map.g*rimWash*.28;
        // A soft throw from the perimeter fixtures brings out the real
        // grain direction on the joinery without relighting the tabletop.
        if(vFx.x>59.5 && vFx.x<60.5){
          float facing=.47+.53*sat(dot(N,normalize(vec3(-.49,.42,.75))));
          float grazing=pow(1.-sat(dot(N,V)),2.);
          indirect+=vec3(.93,.746,.534)*facing*(.18+.24*map.g)*exp(-1.44*abs(offset-.84));
          env+=vec3(.65,.54,.38)*grazing*.18;
        }
        if(vFx.x>60.5 && vFx.x<61.5){
          // Soft, local lobe under track heads, never a mirrored room.
          float lobe=pow(max(0.,dot(reflect(-V,N),normalize(vec3(.29,.84,-.46)))),7.);
          env+=vec3(.81,.77,.69)*lobe*map.g*.33;
        }
        // Catch the underside of each intake and a soft highlight on the bell.
        float intake=map.r*exp(-9.*abs(offset-1.43));
        indirect+=vec3(1.,.93,.82)*intake*(.58+down);
        if(vFx.x>51.5 && vFx.x<52.5){
          // The dark bell still reads round: the concealed strip and pale
          // tabletop illuminate its silhouette in a broad diffuse shoulder.
          float shoulder=.32+.68*sat(dot(N,normalize(vec3(-.48,.57,.66))));
          indirect+=vec3(.72,.79,.86)*(.166+.215*map.g)*shoulder;
          indirect+=vec3(1.,.812,.606)*(.12+.37*map.r)*(.14+.86*down);
        }
        vec3 key=normalize(vec3(-.42,.73,.29));
        float shine=pow(max(0.,dot(N,normalize(key+V))),mix(80.,12.,rough));
        float nickel=smoothstep(.18,.67,metal);
        float gloss=1.-smoothstep(.35,.87,rough);
        vec3 diffuseReflect=mix(vec3(.13,.12,.101),vec3(.205,.211,.218),top);
        env=mix(env,diffuseReflect,smoothstep(.42,.88,rough)*.53);
        env*=vec3(.954,.989,1.05)*(1.-.49*nickel);
        env+=vec3(.967,.953,.947)*(.18+.48*nickel+.45*intake)*shine*1.75*gloss;
        // Bare telescopic steel keeps one diffuse strip reflection. The
        // powder coat and flexible trunk no longer share a chrome highlight.
        vec3 reflected=reflect(-V,N);
        float strip=pow(abs(dot(reflected,vec3(.81,0.,.586))),mix(21.,5.5,rough));
        float white=exp(-abs(reflected.y-.27)*mix(9.,4.9,rough));
        env+=vec3(.86,.91,.99)*nickel*(.047+.036*intake+.74*strip+.19*white)*(.46+.54*gloss);
        env+=vec3(.956,.907,.831)*nickel*pow(abs(reflected.z),20.)*.26*gloss;
        // Honed quartz softens the fixtures into a broad, quiet reflection.
        if(((vFx.x>43.5 && vFx.x<44.5)||(vFx.x>55.5&&vFx.x<56.5)) && top>.9){
          vec2 hit=grill+vec2(-reflected.z,reflected.x)*(2.96-offset)/max(.09,reflected.y);
          vec2 uv=hit/uGoGiLayout.zw+vec2(.5,0.);
          if(all(greaterThan(uv,vec2(0.))) && all(lessThan(uv,vec2(1.)))){
            float glint=texture2D(uGoGiField,uv).g;
            env+=vec3(1.,.963,.866)*pow(min(1.,glint*1.08),5.)*.72;
          }
        }
        ao=mix(ao,.934,floorMask*.62)*(1.-map.a*floorMask*.77);
        ao*=1.-.36*underBench;
        if(vFx.x>52.5 && vFx.x<53.5)
          ao*=.78+.22*smoothstep(.36,.58,offset);
        indirect=mix(indirect,hostLight,hostZone);
        env=mix(env,hostEnv,hostZone);
        ao=mix(ao,hostAO,hostZone);
      }
      #endif
      #ifdef SC_WEST_HALL
      vec2 book=bookPoint(p),lounge=loungePoint(p),brew=p.xz-uBrew.xy;
      if(inShop(book,uBooks)){
        // Two pairs of rails in bookCeiling. The outer pair rakes the
        // spines while the inner heads cross the central browsing tables.
        float pitch=uBooks.w/12.;
        float lamp=clamp(floor(book.y/pitch-.25),0.,10.)+.75;
        float throwZ=beam(book.y-lamp*pitch-.042,2.34);
        float wall=min(.5*uBooks.z-abs(book.x),uBooks.w-book.y);
        float rake=beam(wall-.811,3.91)*throwZ;
        float island=beam(abs(book.x)-(.241*uBooks.z-.325),1.26)*throwZ;
        float shelf=1.-smoothstep(.86,1.06,wall);
        float band=fract((offset-.343)/.318);
        float bay=smoothstep(.302,.346,offset)*(1.-smoothstep(2.157,2.223,offset));
        // Diffuse bounce under the lip. Darken the recess and the contact
        // line at the heel of the book, not the entire paper texture.
        float recess=shelf*bay*(1.-smoothstep(.47,.812,wall));
        float contact=1.-smoothstep(.01,.17,band);
        ao*=1.-.39*recess-.24*contact*shelf*bay;
        indirect*=1.-.186*shelf*bay;
        indirect+=vec3(1.,.847,.645)*(.309*rake+.19*island)*(.81+.19*top-.59*down);
        indirect+=vec3(1.,.797,.532)*.121*shelf*bay*beam(band-.782,8.);
      }else if(inShop(lounge,uLounge)||inShop(brew,uBrew)){
        bool openBay=inShop(lounge,uLounge);
        vec2 tea=openBay?lounge:brew;
        // Warm grazing light from the back rail and diffuse fill below
        // the two nested pendants. Respect the offset of the brewing bar.
        float pitch=(openBay?9.84:8.51)/7.;
        float x=tea.x+(openBay?0.:1.237);
        float head=x-clamp(floor(x/pitch+.5),-3.,3.)*pitch;
        float back=(openBay?uLounge.w:uBrew.w)-tea.y;
        float spot=beam(head,3.62)*beam(back-.374,1.84)*beam(offset-2.08,.564);
        float run=tea.y-(openBay?2.08:2.173);
        float pool=beam(run,.813)*(1.-smoothstep(openBay?3.36:2.94,4.49,abs(tea.x)));
        float art=abs(abs(tea.x)-2.816);
        float strip=openBay?beam(art-1.762,13.2)*beam(back-.32,7.13):
          beam(back-.61,9.)*(beam(offset-1.812,26.)+beam(offset-2.226,26.));
        float trim=smoothstep(.68,1.15,offset)*(1.-smoothstep(2.84,3.08,offset));
        indirect+=vec3(1.,.797,.56)*(.418*spot+.541*strip*trim)*(1.-.8*down);
        indirect+=vec3(1.,.904,.743)*pool*(.11+.192*top)*beam(offset-.95,.484);
      }
      #endif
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
