#ifdef SC_GALLERY
uniform sampler2D uInsert;
#endif
#ifdef SC_DINING
uniform sampler2D uGoGiArt;
uniform sampler2D uGoGiTill;
uniform sampler2D uGoGiProps;
uniform sampler2D uGoGiCutleryNormal;
uniform sampler2D uGoGiCutlerySurface;
uniform float uGoGiCutleryReady;
uniform sampler2D uGoGiFurnitureColour;
uniform sampler2D uGoGiFurnitureNormal;
uniform sampler2D uGoGiFurnitureSurface;
uniform float uGoGiFurnitureReady;
vec3 gogiMicroNormal(vec3 p,vec3 N,vec2 uv,vec3 m){
  vec3 dx=dFdx(p),dy=dFdy(p);
  vec2 ux=dFdx(uv),uy=dFdy(uv);
  vec3 Bdy=cross(dy,N),Bdx=cross(N,dx);
  vec3 T=Bdy*ux.x+Bdx*uy.x,B=Bdy*ux.y+Bdx*uy.y;
  float s=max(dot(T,T),dot(B,B));
  if(s<1e-14)return N;
  return normalize(N*max(.38,m.z)+(T*m.x+B*m.y)*inversesqrt(s));
}
#endif
#ifdef SC_CROWNS
uniform vec4 uCrowns[SC_CROWNS];
float gardenShade(vec2 p, vec4 grain){
  vec2 offset=uSun.xz/max(.37,uSun.y);
  float d2=2.,nearTree=4.;
  for(int i=0;i<SC_CROWNS;i++){
    vec4 tree=uCrowns[i];
    vec2 local=(p-tree.xy)/tree.w;
    vec2 q=local+offset*(tree.z/tree.w);
    d2=min(d2,dot(q,q));
    nearTree=min(nearTree,dot(local,local));
  }
  vec4 holes=texture2D(uNoise,p*.129+grain.gb*.026);
  float lobe=clamp(.58*(holes.r-.5)+.53*(grain.r-.5),-.31,.31);
  float contact=1.-smoothstep(.25,1.06,d2+lobe);
  float dapple=smoothstep(.22,.78,holes.r*.62+grain.r*.38);
  float ambient=.27*(1.-smoothstep(.31,2.78,nearTree+lobe));
  return ambient+contact*(.22+.29*dapple)*(1.-uNight)*(1.-.74*uCloud)*smoothstep(.03,.39,uSun.y);
}
#endif
void main(){
  int kind=int(vFx.x+.5);
  vec3 p=vPos,N=normalize(vNorm)*(gl_FrontFacing?1.:-1.);
  vec3 V=normalize(cameraPosition-uOrigin-p);
  vec2 uv=vSt;
  vec2 st=abs(N.y)>.65?p.xz:vec2(dot(p.xz,vec2(N.z,-N.x)),p.y);
  #if defined(SC_GROUND) || defined(SC_GALLERY)
  // Follow the cut of the cloth. Projecting the world coordinates onto a
  // rapidly turning sleeve normal created long stripes while walking past.
  if(kind==15)st=uv;
  #endif
  vec3 rgb=vColour;
  float rough=vFx.y,metal=vFx.z,glow=vFx.w;
  float ao=1.;
  vec4 grain=texture2D(uNoise,st*.27);
  vec2 micro=texture2D(uNoise,st*1.51).gb-.5;
  float bump=.017;
  #ifdef SC_DINING
  float steelGrain=.5;
  float glazeWet=0.;
  #endif
  #ifdef SC_CROWNS
  float shelter=0.,exposure=uWet;
  #endif
  if(kind==1||kind==3||kind==6||kind==14||kind==20){
    if(kind==1){
      #if (defined(SC_GROUND) && !defined(SC_CROWNS)) || defined(SC_WEST_HALL)
      // At the slab datum only. Tenant inlays and countertops use the
      // original marble finish above it.
      if(N.y>.975 && abs(p.y-uFloor.x)<.01){
        vec2 size=vec2(1.2,.75);
        dressedStone(p.xz,p.xz/size,size,true,grain,rgb,rough,micro);
      }else
      #endif
      {
        vec2 s=uv/vec2(1.2,.75);
        float choice=rand2(floor(s));
        vec2 q=uv*.24+vec2(choice*2.,choice);
        float f=texture2D(uNoise,q).r;
        float vein=abs(texture2D(uNoise,q*.48+f*.19).r-.525);
        float hair=.16*exp(-vein*116.)+.085*exp(-vein*17.);
        rgb*=.973+.079*(choice-.5)+.18*(f-.5)-hair;
        rgb*=1.-.33*seam(s,.0022);
        rough+=.14*(f-.5)+.027*micro.x;
        #if defined(SC_GROUND) || defined(SC_GALLERY)
          // Long veins run across the stone. Fine polish varies by cut slab.
          vec2 veinUv=mat2(.86,-.51,.51,.86)*st*vec2(.135,.31);
          float quartz=texture2D(uNoise,veinUv+vec2(f*.09,.16*grain.r)).r;
          float band=abs(quartz-.512);
          rgb*=vec3(1.01,.971,.927)*(.977+.17*(quartz-.5)-.147*exp(-band*91.));
          rough+=.027*(choice-.5);
        #endif
      }
      #ifdef SC_WEST_HALL
      if(N.y>.975&&abs(p.y-uFloor.x)<.01){
        // Keep the corridor highlights broad as the player turns between
        // the three storefronts. Blend into the existing polished hall.
        float end=1.-smoothstep(4.2,8.2,abs(p.z));
        float span=smoothstep(uBooks.x-1.,uBooks.x+2.,p.x)*(1.-smoothstep(-36.,-31.,p.x));
        rough+=.132*span*end;
      }
      #endif
      bump=.008;
    }else if(kind==6){
      vec2 s=uv/.69;
      // The family department changes to staggered rectangular stone.
      // Use a single grid across leases and the public aisle.
      bool familyCourse=uFloor.x>9.&&uFloor.x<13.&&N.y>.95&&abs(p.y-uFloor.x)<.035&&
         ((p.x<-23.&&p.z<5.)||p.z<-30.2);
      if(familyCourse){
        s=p.xz/vec2(.61,1.11);
        s.y+=.5*mod(floor(s.x),2.);
      }
      float shade=rand2(floor(s));
      rgb*=1.-.54*seam(s,.0045);
      rgb*=.95+.09*shade;
      if(familyCourse)rgb*=shade<.19?vec3(.17,.16,.16):shade<.41?vec3(.43,.398,.381):
        shade<.7?vec3(.712,.651,.594):vec3(.97,.974,.966);
      if(uFloor.x>5.&&uFloor.x<8.&&p.x<-23.&&p.z<5.&&mod(floor(s.x),4.)<1.&&mod(floor(s.y),3.)<1.)rgb*=.17;
      #ifdef SC_GALLERY
      if(uFloor.x>5.&&uFloor.x<8.&&p.x>=-23.&&p.x<9.&&p.z<9.&&p.z>-8.){
        // Dark rectangular inserts rhythmically cross the pale L2 arcade.
        vec2 q=mod(s+vec2(.3,.72),vec2(4.,3.));
        vec2 dist=abs(q-vec2(1.43,1.5))-vec2(.432,.17);
        float inset=1.-smoothstep(.0,max(.001,length(fwidth(s))),max(dist.x,dist.y));
        rgb*=1.-.844*inset;
        rough-=.035*inset;
      }
      // Narrow joints and faint clouding under the polish, with different
      // honing on neighbouring cuts. Do not make all paving a mirror.
      float blotch=texture2D(uNoise,st*.089+grain.r*.048).r;
      rgb*=.974+.116*(blotch-.42)-.053*exp(-abs(blotch-.51)*84.);
      rough=clamp(rough+.13*(blotch-.5)+.082*(shade-.5)-.038,.21,.42);
      #endif
      bump=.009;
    }else{
      vec2 s=uv/(kind==14?.19:.85);
      float aggregate=texture2D(uNoise,st*.53).a;
      bump=.027;
      #ifdef SC_CROWNS
      vec2 apron=streetFrame(p);
      if(kind==20 && p.y<.8 && abs(apron.x)<18.3 && apron.y<.1){
        // A04, 25:40–25:50. The long courses run into the entrance.
        // Use one joint grid in metres, independent of mesh triangulation.
        float depth=-apron.y;
        bool plaza=abs(p.y-.16)<.018 && N.y>.97;
        vec2 cut=plaza?vec2(apron.x/.61,(depth-3.1)/1.22)
          :vec2(apron.x/1.225,(N.y>.97?depth-1.96:p.y-.16)/.98);
        float tone=rand2(floor(cut));
        float joint=seam(cut,.0035);
        if(plaza){
          // Charcoal borders separate the pale inlay and grey field.
          float strip=abs(mod(floor(cut.x)+5.,10.)-4.5);
          vec3 stone=strip<2.?vec3(.32,.43,.61):
            strip<3.?vec3(.119,.163,.216):vec3(.76,.754,.824);
          rgb*=stone;
        }else rgb*=vec3(.52,.577,.66);
        rgb*=.985+.126*(tone-.5)+.15*(grain.r-.5)+.44*(aggregate-.5)-.45*joint;
        rough+=.067*(tone-.5)+.092*(grain.r-.5)+joint*.19;
        bump=plaza?.021:.014;
        // Wind drives some water under the outer edge. Apply this same
        // shelter to darkening, specular broadening and reflected radiance.
        shelter=(1.-smoothstep(4.58,5.29,abs(apron.x)))*(1.-smoothstep(2.36,3.38,depth));
        exposure*=1.-.86*shelter;
      }else
      #endif
      {
        #ifdef SC_DINING
        if(kind==3&&N.y>.975&&abs(p.y-uFloor.x)<.01){
          // Anchor the half bond to the lease. Keep the centre seam
          // continuous right up to the curved wood threshold.
          vec2 course=barPoint(p);
          vec2 size=vec2(.603,.302);
          s=course/size;
          s.x+=.5*mod(floor(s.y),2.);
          dressedStone(course,s,size,false,grain,rgb,rough,micro);
          bump=.011;
        }else
        #endif
        rgb*=.94+.09*grain.r+.12*(aggregate-.5)-.31*seam(s,.004);
        if(kind==20)rgb*=.91+.18*aggregate;
        #ifdef SC_CROWNS
        if(kind==20&&abs(p.y-.16)<.018&&N.y>.97){
          vec2 flag=vec2(p.x*.73,p.z*.97);
          float grainTone=.925+.13*rand2(floor(flag));
          float joint=seam(flag,.006);
          float strip=abs(fract(flag.y/6.+.0833)-.5);
          rgb*=grainTone*(1.-.49*joint)*mix(vec3(.32,.37,.46),vec3(.88,.9,.945),smoothstep(.08,.086,strip));
          float pane=abs(fract(flag.x/9.+.21)-.5);
          rgb*=.68+.32*smoothstep(.031,.035,pane);
        }
        #endif
        if(kind==14)rgb*=.86+.22*rand2(floor(s));
      }
    }
    if(uExterior>.5) {
      #ifdef SC_CROWNS
      float wet=exposure*(.54+.46*grain.r);
      #else
      float wet=uRain*(.6+.4*grain.r);
      #endif
      rough=mix(rough,.12,wet);rgb*=1.-.16*wet;
    }
  #ifdef SC_GROUND
  }else if(kind==25){
    // Timber boards, 145 mm wide, staggered butt joints. Use the same
    // rain and sky values as the adjacent outdoor pavement.
    vec2 deck=mat2(.975,-.222,.222,.975)*p.xz;
    vec2 plank=deck/vec2(2.23,.145);
    float strip=floor(plank.y);
    plank.x+=rand2(vec2(strip,2.));
    float tone=rand2(floor(plank));
    vec4 wood=texture2D(uNoise,vec2(deck.x*.093,deck.y*2.41+tone)+grain.r*.041);
    // Use equal physical gaps on the ends and along the grain. The
    // previous UV-width seam left isolated dark dashes across the deck.
    vec2 gap=abs(fract(plank+.5)-.5)*vec2(2.23,.145);
    vec2 aa=max(fwidth(deck)*.55,vec2(.0005));
    vec2 joins=1.-smoothstep(vec2(.002)-aa,vec2(.002)+aa,gap);
    float joint=max(joins.x*min(1.,.002/aa.x),joins.y*min(1.,.002/aa.y));
    float wet=uRain*(.57+.39*grain.r);
    float fibres=texture2D(uNoise,deck*vec2(.038,1.23)+vec2(tone,.07*wood.r)).r;
    rgb*=.72+.24*tone+.23*(wood.r-.5)+.19*(fibres-.5)-joint*.52;
    rgb*=1.-.24*wet;
    #ifdef SC_CROWNS
      float edge=min(p.z-9.7,19.7-p.z);
      float shade=1.-smoothstep(.63,3.7,edge);
      shade*=smoothstep(-68.,-57.,p.x);
      ao*=1.-max(.34*shade,gardenShade(p.xz,grain));
    #endif
    rough=mix(.68+.17*wood.r,.245,wet);
    bump=.034;
    micro=vec2(micro.x*.42,wood.a-.5);
  }else if(kind==26){
    // Thin waxy blades, lit on the back when the sun is behind them.
    float through=sat(dot(-N,normalize(uSun)))*(1.-uNight)*(1.-.83*uCloud);
    rgb*=.89+.23*grain.r+.55*through;
    rough-=.19*uRain;
    ao=.65+.35*smoothstep(17.31,18.15,p.y);
    glow+=.09*through;
  #endif
  }else if(kind==2||kind==22){
    #if defined(SC_DINING) || defined(SC_WEST_HALL)
    if(kind==2&&timberBay(p)){
      // Only the floor takes staggered joints. Shelves, tabletops and
      // upright panels use their local metre UVs as continuous veneer.
      bool boards=N.y>.97&&abs(p.y-uFloor.x)<.035;
      vec2 offset=vec2(.007*(p.x+p.z),.149*p.y);
      sawnTimber(boards?uv:uv+offset,boards,rgb,rough,micro);
      bump=boards?.013:.009;
    }else
    #endif
    {
      vec2 fibres=vec2(uv.x*.93,uv.y*.083);
      vec4 tree=texture2D(uNoise,fibres+grain.r*.074);
      float ring=sin(uv.x*72.+tree.r*38.+grain.r*11.)*.045;
      #ifdef SC_WEST_HALL
      if(kind==22&&timberBay(p)){
        // Keep the existing satin, grooved wall finish.
        ring*=.32;
        tree.r=mix(tree.r,.5,.353);
        rough=max(rough,.514);
        bump=.01;
      }
      #endif
      rgb*=.88+tree.r*.25+ring+tree.a*.04;
      if(kind==22)rgb*=1.-.64*seam(uv/vec2(.168,2.4),.067);
      else if(abs(N.y)>.68){
        vec2 plank=uv/vec2(.165,1.72);
        plank.y+=rand2(vec2(1.,floor(plank.x)));
        rgb*=.94+.1*rand2(floor(plank))-.21*seam(plank,.005);
      }
      rough+=ring;
    }
  #if defined(SC_DINING) || defined(SC_WEST_HALL)
  }else if(kind==33||kind==34){
    // Tubes and posts run along V. Horizontal extrusions run along U
    // on their cheeks, and along V on their top and bottom faces.
    bool band=kind==34&&abs(N.y)<.7;
    vec2 brush=band?uv.yx:uv;
    vec4 cut=texture2D(uNoise,brush*vec2(2.81,.087));
    float stroke=.68*(cut.a-.5)+.32*(cut.r-.5);
    rough=.318+.12*(rough-.18)+.157*stroke;
    rgb*=vec3(.958,.993,1.036)*(.962+.172*stroke);
    micro=vec2(.031*(cut.r-.5),stroke);
    if(!band)micro=micro.yx;
    bump=.023;
  #endif
  #ifdef SC_WEST_HALL
  }else if(kind==38){
    // One painted sprig per UV period. Follow the turn of the pot and
    // the radial sections of the dish, filtering out detail at a distance.
    vec2 px=fwidth(uv);
    vec2 q=vec2(fract(uv.x)-.5,uv.y-.5);
    float aa=clamp(.6*max(px.x,px.y),.009,.115);
    float stem=aaLine(q.y-.15*sin(6.283185*q.x),.037,aa);
    vec2 leaf=vec2(abs(q.x+.023)-.227,q.y+.64*q.x);
    float blade=length(leaf*vec2(5.7,10.));
    float bloom=1.-smoothstep(.87-aa*7.,1.1+aa*7.,blade);
    float border=smoothstep(.407-aa,.407+aa,abs(q.y));
    float cover=max(border,max(stem,bloom));
    cover=mix(cover,.364,smoothstep(.16,.56,max(px.x,px.y)));
    rgb=mix(vec3(.984,.961,.888),rgb*(.96+.14*grain.r),cover);
    bump=.004;
  }else if(kind==39){
    // Light falls off across the actual shelf opening. Leave a narrow
    // contact shadow at the sill and a pair of pools at the side spots.
    float side=abs(uv.x-.5);
    float edge=smoothstep(.34,.51,side);
    float spot=beam(side-.397,112.)*beam(uv.y-.52,18.);
    float pool=beam(uv.y-.73,6.);
    rgb*=.59+.29*smoothstep(.0,.21,uv.y)-.23*edge;
    glow+=.034+.31*pool+1.46*spot;
    bump=.003;
  }else if(kind==40){
    // Printed cartons echo the tuning dial and the two pilot lights.
    vec2 q=uv-.5;
    float aa=clamp(.55*length(fwidth(uv)),.005,.067);
    float stripe=aaLine(q.y+.61*q.x-.295,.126,aa);
    float dial=length(q*vec2(1.,1.25));
    float ring=aaLine(dial-.32,.024,aa);
    float screen=1.-smoothstep(.24-aa,.24+aa,length(q*vec2(.91,1.73)));
    float lamps=aaLine(length(vec2(abs(q.x)-.106,q.y*1.25)),.049,aa);
    rgb=mix(rgb,vec3(.991,.89,.612),.79*max(stripe,ring));
    rgb=mix(rgb,vec3(.024,.045,.091),screen);
    rgb=mix(rgb,vec3(.93,.984,1.),lamps);
    bump=.005;
  }else if(kind==41){
    // L4-13 porcelain tile, 600 mm modules with a 2 mm grout joint.
    vec2 size=vec2(.6),cell=uv/size,foot=fwidth(uv);
    float joint=jointCoverage(cell,size,foot,.002);
    float bevel=jointCoverage(cell,size,foot,.004)-joint;
    float batch=rand2(floor(cell)+4.31)-.5;
    rgb*=(.974+.058*batch+.129*(grain.r-.5))*(1.-.53*joint-.106*bevel);
    rough+=.04*batch+.31*joint;
    bump=.006;
  #endif
  }else if(kind==4||kind==21||kind==75){
    vec2 marks=texture2D(uNoise,uv*vec2(.052,2.87)).ag-.5;
    rough+=marks.x*.087;
    micro=vec2(marks.y*.18,marks.x);
    bump=kind==21?.004:(kind==75?.021:.039);
  }else if(kind==5||kind==15||kind==19){
    rgb*=.88+.2*grain.a+.06*grain.r;
    bump=.063;
    #if defined(SC_GROUND) || defined(SC_GALLERY)
      if(kind==15){
        vec2 weave=uv*vec2(108.,148.);
        float visible=1.-smoothstep(.23,.64,max(fwidth(weave.x),fwidth(weave.y)));
        rgb*=1.+visible*.064*sin(weave.x*6.283)*sin(weave.y*6.283);
        rough-=.09*(grain.r-.5);
        bump=.032;
      }
    #endif
    if(kind==19)rgb*=.94+.05*sin(uv.x*12.);
  #ifdef SC_GROUND
  }else if(kind==69){
    // Vegetable-tanned hide. Follow the cut rather than the world projection.
    vec2 scale=vec2(164.,81.);
    vec2 q=uv*scale;
    vec2 cell=floor(q),samplePoint=fract(q);
    float first=8.,second=8.,seed=.5;
    vec2 toPore=vec2(0.);
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec2 d=vec2(float(i),float(j)),corner=cell+d;
      vec2 rnd=vec2(rand2(corner),rand2(corner+34.712));
      vec2 delta=d+.12+.76*rnd-samplePoint;
      float metric=dot(delta,delta);
      if(metric<first){second=first;first=metric;seed=rnd.x;toPore=delta;}
      else second=min(metric,second);
    }
    float detail=1.-smoothstep(.32,1.12,max(fwidth(q.x),fwidth(q.y)));
    float groove=1.-smoothstep(.009,.096,second-first);
    vec4 pore=texture2D(uNoise,uv*vec2(1.634,.917));
    float wear=.142*(pore.r-.5)+.079*(grain.r-.5);
    float relief=detail*(.087*(seed-.54)-.181*groove);
    rgb*=1.+wear+relief;
    rgb+=vec3(.031,.017,.009)*pow(1.-sat(dot(N,V)),4.);
    rough+=.114*detail*(.33-seed+groove)+.052*(pore.a-.5);
    micro=(pore.gb-.5)*.68+detail*toPore;
    bump=.088;
  }else if(kind==74){
    vec2 pos=st/.072;
    vec2 cell=floor(pos);
    vec2 t=fract(pos)-.5;
    float depth=rand2(cell);
    float seamWeight=1.-smoothstep(.436,.482,max(abs(t.x),abs(t.y)));
    float diagonal=1.-smoothstep(.385,.44,abs(t.x)+abs(t.y));
    float diamond=mod(cell.x+cell.y,2.);
    float fade=1.-smoothstep(.28,.94,max(fwidth(pos.x),fwidth(pos.y)));
    float bake=.78+.24*depth+.258*(diagonal-.33)*mix(-1.,1.,diamond);
    rgb*=mix(.852,bake*mix(.571,1.,seamWeight),fade);
    rough+=fade*(.224*(1.-seamWeight)+.098*(depth-.5));
    micro+=.57*t*fade;
    bump=.158;
  }else if(kind==70){
    // Moiré silk lining behind the salon arches. Use the bay's plane across
    // both the rectangular reveal and the curved fan above the spring line.
    vec2 s=vec2(dot(p.xz,vec2(N.z,-N.x)),p.y);
    float wave=s.y*8.46+1.26*sin(s.x*4.83+.37*s.y)
      +.29*sin(s.x*9.7+s.y*4.63)+.49*grain.r;
    float band=.5+.5*sin(6.283185*wave);
    float glowEdge=pow(band,4.);
    rgb*=.913+.094*sin(6.283185*(wave+.2))+.077*(grain.r-.5);
    rgb+=vec3(.087,.09,.095)*glowEdge;
    rough=.46+.144*band;
    bump=.023;
  #endif
  #ifdef SC_L1
  }else if(kind==71){
    // Honed vein-cut limestone. Each face follows its own bedding plane
    // and is cut from the same sequence at the column reveals.
    float side=dot(p.xz,N.xz);
    vec2 pos=st+vec2(side*.824,side*.215);
    vec2 layers=mat2(.991,.133,-.133,.991)*pos*vec2(.217,.824);
    vec4 bed=texture2D(uNoise,layers);
    vec2 flow=layers+vec2(0.,.168*(grain.r-.5)+.047*(bed.r-.5));
    vec4 stria=texture2D(uNoise,flow*vec2(.74,2.83));
    vec4 fine=texture2D(uNoise,flow*vec2(2.86,6.39));
    float fossil=.7*stria.r+.3*fine.r;
    float hair=exp(-abs(fossil-.641)*74.);
    float cut=smoothstep(.36,.64,bed.r);
    float pit=smoothstep(.84,.98,fine.a);
    float grainLine=1.-smoothstep(.003,.014,max(fwidth(pos.x),fwidth(pos.y)));
    rgb*=.75+.157*cut+.38*fossil-(.108*hair+.27*pit)*grainLine;
    rgb*=mix(vec3(.938,.892,.849),vec3(1.032,1.045,1.063),smoothstep(.21,.68,fossil));
    rough+=.12*(stria.r-.5)+.17*pit+.041*hair;
    micro+=vec2(bed.g-.5,fine.b-.5)*.71;
    bump=.029;
  #endif
  }else if(kind==7){
    vec2 gl=uv/vec2(1.58,3.63);
    vec2 pos=fract(gl);
    float frame=max(seam(gl,.016),1.-smoothstep(.04,.09,pos.y));
    float rnd=rand2(floor(gl)),room=rand2(floor(gl*vec2(.293,1.)));
    rgb*=.35+.4*room+.17*rnd;
    float desk=step(.8,room)*step(.4,rnd);
    float curtain=step(.58,rnd)*.27;
    rgb+=vec3(.19,.14,.09)*curtain;
    rgb=mix(rgb,vec3(.087,.14,.185),frame);
    glow+=(1.-frame)*uNight*(1.+desk*3.);
    if(desk>.5)rgb=mix(rgb,champagne*.47,uNight*(1.-frame));
    rough=.123+frame*.22;metal=.63;
    bump=.003;
  }else if(kind==8){
    vec2 f=uv*vec2(1.91);
    vec2 q=fract(f)-.5;
    float ring=length(q);
    float a=atan(q.y,q.x);
    float petal=.353+.061*cos(a*8.);
    float aa=min(.18,max(.004,fwidth(f.x)+fwidth(f.y)));
    float lace=max(aaLine(ring-petal,.021,aa),aaLine(length(fract(f+.5)-.5)-.255,.022,aa));
    lace=max(lace,aaLine(ring-.141,.016,aa));
    // Below two pixels per petal, retain integrated coverage.
    lace=mix(lace,.28,smoothstep(.13,.47,max(fwidth(f.x),fwidth(f.y))));
    rgb*=1.-.8*lace;
    glow*=.63+.62*pow(abs(fract(uv.y*.397)-.5)*2.,2.)+uNight;
    bump=.002;
  }else if(kind==9||kind==12||kind==42){
    if(kind==12)uv.x=fract(uv.x+floor(uTime*.111)*.125);
    vec4 type=kind==42?texture2D(uTenantArtwork,uv):texture2D(uType,uv);
    if(type.a<.38)discard;
    rgb*=pow(type.rgb,vec3(2.2));
    if(kind==12)glow*=1.15+.13*sin(uTime*.7);
    bump=.0;
  #ifdef SC_GALLERY
  }else if(kind==24){
    rgb*=pow(texture2D(uInsert,uv).rgb,vec3(2.2));
    bump=.0;
  #endif
  #ifdef SC_DINING
  }else if(kind==43){
    vec4 ink=texture2D(uGoGiArt,uv);
    if(ink.a<.31)discard;
    rgb*=pow(ink.rgb,vec3(2.2));
    bump=.002;
  }else if(kind==44){
    // Honed quartz: aggregate lies in the slab, not in a glossy topcoat.
    vec4 fleck=texture2D(uNoise,st*2.71);
    vec4 mineral=texture2D(uNoise,mat2(.73,-.684,.684,.73)*st*1.04);
    rgb*=.968+.061*grain.r+.113*(mineral.r-.5)+.157*(fleck.a-.5)-.155*smoothstep(.78,.97,fleck.r);
    rough+=.091*(mineral.r-.5)+.079*(fleck.r-.5);
    micro=(fleck.gb-.5)*.56;
    bump=.037;
  }else if(kind==45){
    // Hammered galvanised riser. Cylinder UVs are in metres and keep the
    // dents stationary as the player moves through the aisle.
    vec4 peen=texture2D(uNoise,uv*1.09);
    vec4 foil=texture2D(uNoise,uv*3.58);
    rgb*=.981+.3*(peen.r-.5)+.18*(foil.r-.5)+.102*(foil.a-.5);
    micro=(peen.gb-.5)*.67+(foil.gb-.5)*.31;
    rough+=.26*(peen.a-.5)+.077*(foil.r-.5);
    bump=.155;
  }else if(kind==46){
    // Graphite-painted service deck, visible through the suspended rails.
    // A broad satin roll catches the bounce from the dining area.
    vec4 rolled=texture2D(uNoise,st*vec2(.18,.43));
    vec4 powder=texture2D(uNoise,st*2.45);
    rgb*=(.91+.21*rolled.a+.36*(grain.r-.5)+.143*(powder.r-.5));
    rough+=.13*(rolled.r-.5)+.08*(powder.a-.5);
    micro=(powder.gb-.5)*.52+(rolled.gb-.5)*.19;
    bump=.092;
  }else if(kind==47){
    // Frilled lettuce. Coordinate x crosses the midrib, y runs along it.
    vec4 tissue=texture2D(uNoise,uv*vec2(.47,.93));
    vec4 cells=texture2D(uNoise,uv*vec2(1.47,2.67));
    float s=abs(2.*uv.x-1.+.034*(tissue.r-.5)),t=uv.y;
    float rib=1.-smoothstep(.004,.099-.071*t,s);
    float fork=abs(fract(t*6.2-1.62*s-.54*s*s+.224*tissue.a)-.5);
    float fine=(1.-smoothstep(.0,.072,fork))*(1.-s);
    float edge=smoothstep(.55,1.,max(s,t));
    vec3 fibre=vec3(.481,.597,.237);
    rgb*=.45+.55*tissue.a+.383*cells.r+.334*edge;
    rgb=mix(rgb,fibre,.44*rib+.22*fine);
    ao=.271+.642*smoothstep(.16,.81,t)+.077*s;
    rough+=.15*(tissue.r-.5)-.08*rib;
    micro=(cells.gb-.5)*.66+(tissue.gb-.5)*.32;
    bump=.351;
  }else if(kind==48){
    // The wet cut picks up the lamp in small broken highlights.
    vec4 fibre=texture2D(uNoise,uv*vec2(8.9,1.1));
    vec4 ink=texture2D(uGoGiArt,uv+(fibre.gb-.5)*vec2(.0021,.0036));
    rgb*=pow(ink.rgb,vec3(2.2))*(.84+.21*fibre.r);
    ao=.86+.13*smoothstep(.005,.031,min(.995-uv.y,uv.y-.57));
    rough+=.122*(fibre.a-.5);
    micro=(fibre.gb-.5)*.87;
    bump=.185;
  }else if(kind==49||kind==50){
    // L5-11 reception only. Continuous honed slab over powder-coated doors.
    // Project in metres so the fine stipple does not repeat on every panel.
    bool slab=kind==50;
    vec4 binder=texture2D(uNoise,mat2(.78,-.63,.63,.78)*st*1.36);
    vec4 grit=texture2D(uNoise,st*(slab?2.18:1.47));
    float tone=.24*(grain.r-.44)+.28*(binder.r-.44)+.16*(grit.r-.44);
    rgb*=1.+(slab?1.1:.72)*tone+(slab?.47:.184)*(grit.a-.5);
    rough+=.16*(binder.r-.44)+.09*(grit.a-.5);
    micro=grit.gb-.5;
    bump=slab?.048:.027;
    // A narrow eased arris catches the overhead strip. Below the overhang
    // the light falls off over a few centimetres, independent of the plinth.
    if(abs(N.y)<.5){
      float lip=(slab?.038:.872)-uv.y;
      float roll=aaLine(lip,.0026,.5*fwidth(lip));
      N=normalize(N+vec3(0.,.88*roll,0.));
      if(!slab){
        float joint=aaLine(uv.x,.0025,.6*fwidth(uv.x));
        ao*=1.-.49*exp(-max(0.,lip)*34.)-.13*exp(-uv.y*26.)-.31*joint;
      }
    }
  }else if(kind==51){
    // Only the thermal slip can be seen from both sides. A trace of ink
    // shows through the unprinted side of the curl.
    vec3 ticket=pow(texture2D(uGoGiTill,uv).rgb,vec3(2.2));
    rgb*=gl_FrontFacing?ticket:mix(vec3(.946,.908,.812),ticket,.083);
    bump=.003;
  }else if(kind==52){
    // The pressed hood is a dark powder-coated shell. Its stipple and
    // broader highlight should never match the bare telescopic steel.
    vec4 coat=texture2D(uNoise,st*2.67);
    rgb*=.956+.086*grain.r+.15*(coat.a-.5);
    rough+=.144*(coat.r-.5);
    micro=(coat.gb-.5)*.49;
    bump=.054;
  }else if(kind==53){
    // Upholstery yarn softens at a grazing angle. Meter-based projections
    // keep the same weave scale on boxy bench pads and small chair seats.
    vec2 warpUV=st*vec2(2.01,.437);
    vec4 textileA=texture2D(uNoise,warpUV);
    vec4 textileB=texture2D(uNoise,warpUV.yx*vec2(2.061,.39)+.43);
    float thread=.327*(textileA.a-.5)+.34*(textileB.a-.5);
    float fuzz=pow(1.-sat(dot(N,V)),2.7);
    rgb=(rgb+sqrt(rgb)*(.018+.089*fuzz))*(1.+thread+.121*(grain.r-.5));
    rough+=.092*(textileA.r-.5);
    micro=vec2(textileA.g,textileB.b)-.5;
    bump=.066;
  }else if(kind==54||kind==55){
    // Two baked linear raster maps in the authored chart: direction stays
    // attached to the object through instancing and at every camera angle.
    if(uGoGiCutleryReady>.5){
      vec3 surface=texture2D(uGoGiCutlerySurface,uv).rgb;
      vec3 mapped=texture2D(uGoGiCutleryNormal,uv).rgb*2.-1.;
      bool rolled=rough<.215;
      // The shallow cup is polished after stamping. Keep small drawing
      // streaks there without giving it the coarse brushing of the handles.
      vec2 strength=kind==55 ? (rolled ? vec2(.071,.115) : vec2(.158,.243)) : vec2(.351,.493);
      N=gogiMicroNormal(p,N,uv,vec3(mapped.xy*strength,mapped.z));
      rough=clamp(mix(surface.r,.242,kind==55 ? .63:.23)+(rough-.30)*.54,.17,.52);
      rgb*=kind==55 ? .954+.092*surface.g : .905+.198*surface.g;
      steelGrain=mix(surface.b,.33,kind==55 ? .43:.08);
    }
    bump=0.;
  }else if(kind==60){
    // Architectural veneer is cut from the same physically baked material
    // library as the seating, but uses a larger, metre-scaled chart. Keep
    // grain variation separate from the narrow joinery geometry.
    vec2 wood=vec2(st.x/.82,st.y/1.36);
    vec2 at=vec2(.50684,.00684)+fract(wood)*.48632;
    if(uGoGiFurnitureReady>.5){
      vec2 dx=dFdx(wood)*.48632,dy=dFdy(wood)*.48632;
      vec3 oak=pow(textureGrad(uGoGiFurnitureColour,at,dx,dy).rgb,vec3(2.2));
      vec3 m=textureGrad(uGoGiFurnitureNormal,at,dx,dy).rgb*2.-1.;
      vec3 physical=textureGrad(uGoGiFurnitureSurface,at,dx,dy).rgb;
      N=gogiMicroNormal(p,N,wood,vec3(m.xy*.46,m.z));
      rgb=mix(rgb,oak,.84)*(1.+.15*(grain.r-.5));
      rough=clamp(physical.r+.13,.48,.82);
      ao*=mix(.87,1.,physical.g);
    }
    bump=.007;
  }else if(kind==61){
    // Honed porcelain, not polished mall marble. Maintain the original
    // square tiling with a single real-scale grid and an eased edge.
    vec2 grid=p.xz/.85;
    float chip=rand2(floor(grid))-.5;
    float joint=seam(grid,.0039);
    float shoulder=max(0.,seam(grid,.010)-joint);
    vec4 clay=texture2D(uNoise,st*.449+chip*.035);
    vec4 grit=texture2D(uNoise,st*2.42);
    float touch=.187*(clay.r-.48)+.094*(grit.a-.49);
    rgb*=1.+touch+.115*chip;
    rgb=mix(rgb,rgb*vec3(.60,.59,.55),joint*.75+shoulder*.19);
    rough=clamp(rough+.23*(clay.a-.48)+.088*chip+.16*joint,.48,.88);
    ao*=1.-.36*joint;
    micro=(grit.gb-.5)*.61;
    bump=.032;
  }else if(kind==63){
    // Filled glass/PET and satin printed cans have smooth moulded profiles.
    // Soft shifts in the wall thickness, without emissive fake liquid.
    float thickness=pow(1.-sat(dot(N,V)),2.15);
    rgb*=.94+.18*thickness+.13*(grain.r-.46);
    rough=clamp(rough+.04*(grain.r-.45),.37,.76);
    bump=.003;
  }else if(kind==64){
    vec4 ink=texture2D(uGoGiProps,uv);
    if(ink.a<.46)discard;
    rgb=pow(ink.rgb,vec3(2.2));
    rough=.79;
    bump=0.;
  }else if(kind==65){
    vec4 fibre=texture2D(uNoise,st*vec2(9.8,5.6));
    rgb*=.94+.11*fibre.a+.071*grain.r;
    rough=.91;
    micro=(fibre.gb-.5)*.33;
    bump=.025;
  }else if(kind==66){
    // Fired umber and honey-colored glazes on the sculpted lid. The lines
    // are an underglaze decoration, not simulated fat or fibers.
    vec4 kiln=texture2D(uNoise,uv*vec2(1.36,1.75)+vec2(.31,.12));
    vec4 speck=texture2D(uNoise,uv*vec2(19.,23.));
    float warm=smoothstep(.26,.76,kiln.r);
    float line=fract(uv.x*4.9+uv.y*1.02+.5)-.5;
    float painted=exp(-line*line*103.)*(.46+.54*smoothstep(.15,.45,uv.y))*
      (1.-.19*smoothstep(.80,.94,uv.y));
    vec3 honey=mix(vec3(.257,.081,.031),vec3(.533,.192,.061),warm);
    vec3 umber=vec3(.175,.046,.017);
    rgb=mix(honey,umber,painted*.60)*(1.+.065*(speck.r-.5));
    glazeWet=.58+.16*warm-.17*painted;
    rough=.247+.061*kiln.a+.038*painted;
    micro=(speck.gb-.5)*.12;
    bump=.013;
  }else if(kind==68){
    // The tray, handles and coloured inlays are glazed stoneware as well.
    rgb*=.96+.075*grain.r;
    rough=clamp(rough+.03*(grain.r-.5),.3,.48);
    micro=(micro-.02)*.19;
    bump=.012;
  }else if(kind==67){
    // Amber slip under a transparent glaze. Keep the warm yellow-brown
    // of the first prop; broad clay tones are separate from reflection
    // and we do not print the texture of flesh across the face.
    vec2 arc=vec2(cos(uv.x*6.2831853),sin(uv.x*6.2831853));
    vec4 kiln=texture2D(uNoise,arc*.91+vec2(.14,uv.y*.82));
    vec4 glazeLine=texture2D(uNoise,arc*2.52+vec2(.14,.59));
    vec4 pinhole=texture2D(uNoise,arc*7.71+vec2(uv.y*3.37,.72+uv.y*5.93));
    float wave=uv.y+.069*(glazeLine.r-.48)+.038*sin(uv.x*56.5487)
      +.022*sin(uv.x*113.097+.3)+.021*(kiln.r-.5);
    float tint=smoothstep(.724,.961,wave);
    float fired=smoothstep(.842,.997,wave);
    float fade=smoothstep(.03,.284,uv.y);
    float fleck=smoothstep(.77,.90,pinhole.a)*.013;
    vec3 amber=mix(vec3(.525,.263,.108),vec3(.745,.457,.220),fade*.67+kiln.r*.13);
    vec3 rim=mix(vec3(.637,.286,.105),vec3(.43,.129,.032),fired);
    rgb=mix(amber,rim,tint*.78)-fleck*vec3(.59,.49,.41);
    rough=clamp(.274+.059*kiln.a-.08*fired+.022*(pinhole.r-.5),.19,.36);
    micro=(pinhole.gb-.5)*mix(.105,.27,tint);
    bump=mix(.009,.035,tint);
  }else if(kind==62){
    // Honed stone at the GoGi service stations: a soft layered mineral
    // body and small tonal grains, without isolated shiny white flecks.
    vec2 cut=mat2(.91,-.414,.414,.91)*st;
    vec4 strata=texture2D(uNoise,cut*vec2(.61,2.55));
    vec4 grit=texture2D(uNoise,cut*vec2(2.96,4.7));
    float seams=smoothstep(.58,.72,strata.r)*(.45+.55*grain.r);
    float stone=1.+.23*(strata.a-.45)+.19*(grain.r-.45)+.14*(grit.a-.5)-.106*seams;
    rgb*=stone;
    rough=clamp(rough+.122*(grit.r-.5)+.084*(strata.r-.5),.69,.86);
    micro=(grit.gb-.5)*.24;
    bump=.017;
  }else if(kind>=56&&kind<=59){
    if(uGoGiFurnitureReady>.5){
      // Bottom row quartz/oak, top row wool/hide. Keep derivatives from the
      // unwrapped coordinates so a tile seam never blurs the weave away.
      vec2 src=kind==59?st/.119:uv;
      vec2 at=vec2(float((kind-56)%2),float((kind-56)/2))*.5+.00684+fract(src)*.48632;
      vec2 ddx=dFdx(src)*.48632,ddy=dFdy(src)*.48632;
      vec3 grainRgb=textureGrad(uGoGiFurnitureColour,at,ddx,ddy).rgb;
      vec3 finish=textureGrad(uGoGiFurnitureSurface,at,ddx,ddy).rgb;
      vec3 m=textureGrad(uGoGiFurnitureNormal,at,ddx,ddy).rgb*2.-1.;
      N=gogiMicroNormal(p,N,src,vec3(m.xy*(kind==56?.39:kind==57?.57:kind==58?.68:.48),m.z));
      rgb=pow(grainRgb,vec3(2.2));
      // Keep the small matching welt a shade deeper than actual cloth.
      if(kind==58)rgb*=smoothstep(.68,.89,vFx.y)*.19+.81;
      rough=finish.r;
      if(kind==59){
        // Preserve the dark upholstery and its pores; the rubbed matte
        // surface takes a soft edge light rather than a clear-coat streak.
        float edge=pow(1.-sat(dot(N,V)),2.7);
        rough=clamp(.48*rough+.49,.69,.91);
        rgb=rgb*(.91+.15*finish.g)+sqrt(rgb)*edge*.033;
      }
      ao*=mix(.75,1.,finish.g);
      if(kind==58)rgb+=sqrt(rgb)*.052*pow(1.-sat(dot(N,V)),2.8);
    }
    bump=0.;
  #endif
  }else if(kind==10){
    float roll=fract((uv.x-uTime*.61*sign(metal-.5))/1.9);
    rgb*=1.+.87*aaLine(roll-.03,.011,.009);
    metal=.08;rough=.39;
  #ifdef SC_L1
  }else if(kind==72){
    // Pressed chequers run in opposite directions on alternate pitches.
    vec2 t=uv*vec2(41.,48.);
    vec2 f=fract(t)-.5;
    f.x*=mix(1.,-1.,mod(floor(t.y)+floor(t.x),2.));
    float rib=length(vec2(f.x*.74+f.y*.68,f.y*.74-f.x*.68)*vec2(.41,1.9));
    float roll=1.-smoothstep(.13,.19,rib);
    float fade=1.-smoothstep(.24,.89,max(fwidth(uv.x)*41.,fwidth(uv.y)*48.));
    float crown=mix(.147,roll,fade);
    rgb*=.85+.48*crown+.09*(grain.r-.5);
    rough+=.118*(1.-crown);
    micro+=vec2(f.x,f.y)*crown;
    bump=.61;
  }else if(kind==73){
    // Narrow rubber ribs leave water channels between mat sections.
    float u=uv.y/.011;
    float fade=1.-smoothstep(.27,.85,fwidth(u));
    float lip=mix(.38,1.-smoothstep(.18,.24,abs(fract(u)-.5)),fade);
    float joint=aaLine(fract(uv.x/.146)-.5,.011,.014);
    rgb*=.68+.581*lip-.26*joint+.111*grain.r;
    micro=vec2(micro.x,micro.y+.67*fade*sin(6.2831853*u));
    bump=.233;
  #endif
  }else if(kind==11){
    float teeth=aaLine(fract(uv.x*154.)-.5,.14,min(.16,fwidth(uv.x)*154.));
    #ifdef SC_GALLERY
      // Preserve average coverage once a groove becomes sub-pixel.
      float fade=smoothstep(.32,1.03,fwidth(uv.x)*154.);
      teeth=mix(teeth,.28,fade);
    #endif
    rgb*=.68+.46*teeth;
  #ifdef SC_DINING
  }else if(kind==36||kind==37){
    // Indigo pile on the TSUKI chairs. The cushion top and swept back
    // use metre UVs. The cushion boxing maps its perimeter to 0..1.
    vec2 cloth=uv;
    if(kind==36&&abs(N.y)<.98)cloth.x*=1.55;
    // Take neighbouring cuts from the bolt across the fixed seating
    // run. Keep the welt in local UVs so it stays on the sewn edge.
    cloth+=mat2(.064,-.019,.042,.032)*p.xz;
    vec4 warp=texture2D(uNoise,cloth*vec2(.316,1./.31));
    vec4 weft=texture2D(uNoise,cloth*vec2(1.42,.536)+.611);
    // Mip-filter both yarn directions. A short fibre scatters more
    // towards a grazing viewer, especially on the crown of the arch.
    float nap=.432*(warp.a-.5)+.506*(weft.a-.5)+.245*(weft.r-.5);
    float grazing=1.-sat(dot(N,V));
    float sheen=(.054+.237*grazing*grazing)*(.72+.28*N.y);
    rgb=(rgb+sqrt(rgb)*sheen)*(1.+nap);
    rough+=.084*(warp.r-.5)-.154*nap;
    micro=vec2(weft.g,warp.b)-.5;
    bump=.055;
    if(kind==37){
      // The back wraps in ten 31 mm sections. A narrow cord follows
      // the two joins between the front and the rear cover.
      float d=abs(fract(uv.y/.155+.5)-.5)*.155;
      float px=max(.0002,.5*fwidth(uv.y));
      float welt=1.-smoothstep(max(.0,.0022-px),.0022+px,d);
      float seam=1.-smoothstep(max(.0,.0008-px),.0008+px,d);
      rgb*=1.+(.36*welt-.73*seam)*(1.-smoothstep(.001,.005,px));
    }
  }else if(kind==28){
    // Paint read through the clear ribbed facing. Stagger the dots,
    // vary their radii and filter to an average tint at grazing angles.
    vec2 s=uv*vec2(25.4,24.2);
    vec2 grad=fwidth(s);
    s.x+=.51*mod(floor(s.y),2.);
    vec2 cell=floor(s);
    vec2 paper=cell*.039;
    float cloud=texture2D(uNoise,paper*vec2(.188,.46)+vec2(.032*sin(paper.y*1.8),.067*sin(paper.x*1.52))).r;
    float v=cloud+.204*(rand2(cell)-.5)+.176*sin(paper.y*1.91+sin(paper.x*.62))-.022*paper.y;
    vec3 spot=mix(vec3(.005,.027,.111),vec3(.015,.305,.411),smoothstep(.14,.594,v));
    spot=mix(spot,vec3(.378,.724,.788),smoothstep(.523,.831,v));
    vec2 drift=vec2(rand2(cell+2.19),rand2(cell-7.2))-.5;
    float r=length(fract(s)-.5-drift*.276);
    float radius=.526+.172*(rand2(cell+18.44)-.5);
    float aa=min(.46,max(grad.x,grad.y)*.63);
    float coverage=1.-smoothstep(radius-.06-aa,radius+.06+aa,r);
    rgb*=mix(vec3(.669,.803,.876),spot,mix(coverage,.812,smoothstep(.61,1.79,length(grad))));
    rgb*=.74+.56*exp(-abs(uv.y-2.99)*3.61);
    bump=.001;
  }else if(kind==29||kind==30){
    // Oval links in the suspended metalwork. Project their two interlocked
    // rows onto the oak lining, widening the penumbra towards the base.
    vec2 bar=barPoint(p);
    float h=p.y-uFloor.x;
    float u=washAxis(bar.x);
    float throwY=3.36-h;
    vec2 s=kind==29?vec2(bar.x/.106,throwY/.062):
      vec2((bar.x-.024*sin(4.456*bar.x))/.267,throwY/(.127+.008*throwY));
    float footprint=max(fwidth(s.x),fwidth(s.y));
    vec2 x=fract(s.x+vec2(0.,.5))-.5;
    vec2 phase=s.y+vec2(0.,1.)-.62+2.41*x*x;
    vec2 arc=2.*abs(fract(phase*.5+.5)-.5);
    float dist=min(arc.x,arc.y);
    if(kind==29){
      // Stop resolving gaps as the wires approach a pixel. A solid panel
      // here would hide the rear wall from the atrium across the aisle.
      float wire=.146*(1.-smoothstep(.25,.69,footprint));
      if(dist>=wire) discard;
      float edge=smoothstep(.048,.146,dist);
      rgb*=(.77+.23*rand2(floor(s)))*(1.-.39*edge);
      rough=.38+.14*grain.r;
      bump=.005;
    }else{
      float cone=exp(-u*u*(2.97+.87*h)-1.36*(h-2.41)*(h-2.41));
      float blur=.136+.053*throwY+min(.25,.35*footprint);
      float shadow=1.-smoothstep(.044,.16+blur,dist);
      float filling=smoothstep(.18,1.,footprint);
      float umbra=mix(shadow,.36,filling);
      float tone=.012*sin(uv.x*82.+grain.r*6.3)+.078*(grain.r-.45);
      // A short screen cannot cast a crisp stencil down to the floor.
      // Keep the darkest linked shadows inside the overhead beam cones.
      float hem=2.557+.319*cos(bar.x*.86);
      float nearMesh=smoothstep(hem-1.99,hem-.045,h);
      rgb*=.812+tone+1.29*cone;
      rgb*=1.-(.163+.446*nearMesh)*(.68+.32*cone)*umbra;
      rgb*=1.-.34*smoothstep(2.74,3.36,h);
      rgb*=1.-.24*aaLine(fract((bar.x+.07)/.827),.002,.007);
      bump=.009;
    }
  }else if(kind==31){
    vec2 q=barPoint(p);
    vec3 flecks=terrazzoChip(q/.062)*terrazzoChip(mat2(.795,.607,-.607,.795)*q/.032);
    rgb*=flecks*(.923+.151*grain.r+.091*(grain.a-.5));
    rough+=.11*(grain.r-.5)+.062*(flecks.g-1.);
    bump=.008;
  }else if(kind==32){
    // Long stave grain follows the curved serving edge. Keep the top
    // continuous over the whole run instead of mapping it as floorboards.
    vec2 b=barPoint(p);
    float run=abs(N.y)>.71?b.y-lipAt(b.x):p.y-uFloor.x;
    sawnTimber(vec2(run,b.x),false,rgb,rough,micro);
    rgb*=.73+.27*abs(N.y);
    bump=.009;
  #endif
  }else if(kind==13){
    vec2 f=uv/vec2(.3,.095);f.x+=mod(floor(f.y),2.)*.5;
    rgb*=.86+.23*rand2(floor(f));
    rgb=mix(rgb,vec3(.29,.23,.18),seam(f,.033));
  }else if(kind==23){
    // Translucent laylight over the atrium. Match the splayed steel
    // carriers and dim the high diffuse source with the city sky.
    float t=sat((p.z-13.7)/16.6);
    float panel=(p.x+21.4-2.3*t)*17./(29.55-2.3*t);
    float rib=exp(-pow(abs(fract(panel+.5)-.5)*9.2,2.));
    float scatter=texture2D(uNoise,p.xz*.039+uSun.xz*.041).r;
    vec3 overcast=mix(vec3(.65,.8,1.),vec3(.69,.705,.754),uCloud);
    rgb*=mix(overcast,vec3(.126,.163,.225),uNight)*
      (1.-rib*.228)*(.836+.246*scatter+.067*grain.r);
    glow*=mix(1.-.26*uCloud,.55,uNight);
  }
  vec3 Tn=abs(N.y)>.89?vec3(1.,0.,0.):normalize(cross(N,vec3(0.,1.,0.)));
  N=normalize(N+bump*(micro.x*Tn+micro.y*cross(N,Tn)));
  vec3 ray=reflect(-V,N);
  rough=clamp(rough,.055,.99);
  vec3 env=uExterior>.5?sky(ray):ceiling(p,ray,rough);
  #ifdef SC_GALLERY
  // A matte soffit picks up diffuse bounce from below, not the glossy shop
  // window proxy used by vertical display glass at grazing angles.
  float soffit=smoothstep(.55,.99,-N.y)*smoothstep(.12,.44,rough)*smoothstep(-.92,-.26,p.y-uFloor.y);
  env=mix(env,vec3(.219,.18,.149),soffit);
  #elif defined(SC_L1)
  // Powder-coated baffles and the high plaster receive the broad room
  // return. The sharp virtual storefront belongs on vertical glazing.
  float ceilingMask=smoothstep(.72,.987,-N.y)*smoothstep(.15,.382,rough)
    *smoothstep(-1.25,-.405,p.y-uFloor.y)*(1.-smoothstep(.18,.63,metal));
  vec3 roomReturn=mix(vec3(.238,.191,.148),vec3(.297,.266,.223),.5+.5*ray.y);
  env=mix(env,roomReturn*(.946+.108*grain.r),ceilingMask);
  #endif
  #ifdef SC_CROWNS
    if(kind==20 && p.y<.8 && N.y>.91) {
      // Wet polished stone mirrors a broad entrance image. On dry granite
      // retain the hemispherical sky, with contact and explicit lamp spill.
      vec2 local=streetFrame(p);
      vec2 tangent=uStreetLine.zw,inward=vec2(-tangent.y,tangent.x);
      float incident=dot(ray.xz,inward),setback=-local.y;
      float travel=max(0.,setback)/max(.12,incident);
      float u=local.x+dot(ray.xz,tangent)*travel;
      float h=p.y+ray.y*travel;
      float nearApron=smoothstep(-.15,.29,setback)*(1.-smoothstep(9.,19.,setback));
      float reveal=smoothstep(.09,.46,incident)*(1.-smoothstep(10.,16.,abs(u)))*
        (1.-smoothstep(4.8,6.7,h))*nearApron;
      float broad=.12+.54*rough+.043*travel;
      float jamb=aaLine(abs(u)-2.21,.065,broad)+aaLine(abs(u)-4.72,.075,broad);
      float canopy=aaLine(h-4.456,.036,broad*1.63);
      float side=smoothstep(4.96,5.38,abs(u));
      vec3 lightbox=mix(vec3(.255,.191,.142),vec3(.71,.489,.257),side);
      vec3 door=mix(lightbox,vec3(.034,.041,.056),smoothstep(3.84,4.2,h));
      door+=champagne*(.48*jamb+.86*canopy+.18*aaLine(h-.69,.074,broad));
      vec3 horizon=mix(vec3(.325,.381,.43),vec3(.043,.058,.084),uNight);
      float wet=exposure*(.75+.25*grain.r);
      env=mix(horizon,door,reveal*(.054+.84*wet))*(.52+.71*wet);
      rough=mix(rough,max(.42,rough),shelter*(1.-.31*wet));
      float stepEdge=1.-smoothstep(0.,.27,abs(setback-3.1));
      float attachment=exp(-max(0.,setback)*2.63);
      float cover=1.-smoothstep(4.89,5.11,abs(local.x));
      float nearStep=exp(-max(0.,setback-3.1)*4.8)*step(3.09,setback);
      ao*=1.-nearApron*(.48*attachment+.21*shelter+.29*cover*nearStep);
      vec2 lamps=vec2(mod(local.x+.735,1.47)-.735,min(abs(setback-.62),abs(setback-2.3)));
      float pool=exp(-dot(lamps,lamps)*1.61);
      float spill=.053*shelter*(.33+pool)+.021*cover*stepEdge;
      rgb+=champagne*spill*(.44+uNight);
      glow+=nearApron*spill*(.21+.74*uNight);
    }
    if(kind==25){
      // Oiled, open-grained timber scatters the skyline into a broad
      // horizon. Wet boards pick up a stronger, cooler reflection.
      vec3 haze=mix(vec3(.31,.425,.515),vec3(.094,.19,.31),sat(ray.y));
      env=mix(haze,vec3(.036,.048,.079),uNight)*(.29+.69*uRain);
    }
  #endif
  if(kind==7)env=sky(ray)*(1.14-.25*uCloud);
  #ifdef SC_CROWNS
  float west=onFront(p);
  if(west>.001&&uStreetPlanes.z>0.&&kind==7){
    // Heat-strengthened panels have a slight elastic bow between mullions.
    // The reflection changes smoothly within each pane.
    vec2 cell=fract(uv/vec2(1.58,3.63))-.5;
    vec3 incline=vec3(uStreetLine.z*cell.x,cell.y*.52,uStreetLine.w*cell.x);
    vec3 bounce=reflect(-V,normalize(N+incline*.017));
    vec3 probe=acrossStreet(p,bounce,.148,env);
    float facing=sat(dot(N,V));
    vec3 filterColour=mix(vec3(.47,.739,.887),vec3(.821,.94,1.),1.-facing);
    env=mix(env,probe*filterColour*(1.63+.74*uNight),west*.93);
  }
  #endif
  #if defined(SC_DINING) || defined(SC_WEST_HALL)
  if(kind==33||kind==34){
    // A brushed rail reflects broad strips of floor, recess and skylight.
    // Integrate the narrow light band across the rapidly turning round cap.
    float spread=max(.10,.79*fwidth(ray.y));
    float line=(ray.y-.31)/spread;
    float strip=.094*exp(-line*line)/spread;
    vec3 lower=mix(vec3(.443,.39,.327),vec3(.074,.069,.063),smoothstep(-.75,-.07,ray.y));
    vec3 upper=daylight*(.46+.27*(1.-uNight)*(1.-.49*uCloud));
    vec3 field=mix(lower,upper,smoothstep(.04,.776,ray.y));
    env=mix(field,min(env,vec3(1.43)),.33)+champagne*strip;
  }
  #endif
  #ifdef SC_L1
  if(kind==75){
    // The broad horizon on satin steel follows the real banks and soffit,
    // softened by the roughness of the brushing. Keep brass highlights warm.
    float spread=max(.042,.262*rough+.76*fwidth(ray.y));
    float highlight=exp(-pow(abs(ray.y-.37)/spread,2.));
    float roll=smoothstep(-.72,-.063,ray.y);
    vec3 lower=mix(vec3(.536,.471,.39),vec3(.065,.061,.054),roll);
    vec3 upper=daylight*(.54+.17*(1.-uNight)*(1.-.63*uCloud));
    vec3 hall=mix(lower,upper,smoothstep(.041,.727,ray.y));
    env=mix(hall,min(env,vec3(2.31)),.522-.217*rough);
    env+=champagne*(.086+highlight*.089/spread);
  }
  #endif
  if(kind==4){
    #if defined(SC_GROUND) || defined(SC_GALLERY)
    float stripe=sin(ray.x*8.+ray.y*4.4+ray.z*5.);
    env*=.69+.54*pow(abs(stripe),3.);
    env+=champagne*.69*pow(abs(sin(ray.x*5.+ray.z*5.+.24)),32.);
    #else
    float stripe=sin(ray.x*17.+ray.y*6.4+ray.z*9.);
    env*=.52+1.1*pow(abs(stripe),3.);
    env+=vec3(.45)*pow(abs(sin(ray.x*6.+ray.z*8.)),21.);
    #endif
  }
  #if defined(SC_GROUND) || defined(SC_GALLERY)
  #ifdef SC_CROWNS
  if(kind==4&&west>.001&&uStreetPlanes.z>0.){
    // Filtered reflection across the rolling direction of the anodised trim.
    vec3 satin=acrossStreet(p,ray,rough+.21,mix(vec3(.24,.32,.36),vec3(.018,.023,.04),uNight));
    float high=pow(sat(dot(ray,normalize(vec3(-.47,.81,.36)))),8.);
    env=mix(env,satin*(.87+.21*micro.y)+champagne*(.044+.34*high),west*.83);
  }
  #endif
  if(kind==15)env=mix(vec3(.26,.214,.187),env,.31);
  #ifdef SC_DINING
  if(kind==36||kind==37)env=mix(vec3(.186,.203,.237),env,.165);
  if(kind>=56&&kind<=59){
    vec3 diffuse=mix(vec3(.159,.137,.117),vec3(.39,.399,.385),smoothstep(-.17,.81,ray.y));
    float tube=exp(-pow((ray.z+.19)/(.26+.56*rough),2.))*smoothstep(.25,.87,ray.y);
    float strength=kind==56?.44:kind==57?.24:kind==58?.07:.19;
    env=mix(diffuse+vec3(.91,.85,.71)*tube*(kind==59?.055:strength),
      min(env,vec3(kind==59?.62:1.57)),kind==59?.14:.39);
  }
  if(kind==63){
    float strip=exp(-pow((ray.z+.45)/(.16+rough*.43),2.));
    vec3 reflected=mix(vec3(.10,.105,.106),vec3(.36,.34,.32),smoothstep(-.29,.63,ray.y));
    env=mix(reflected+vec3(.58,.53,.47)*strip*.49,min(env,vec3(.92)),.23);
  }
  if(kind==67){
    // Reflection in the fired clear coat. Smooth highlights stay in the
    // glazing while the body and hand-painted details keep their colour.
    float soft=pow(sat(dot(ray,normalize(vec3(-.66,.43,.61)))),9.);
    float across=exp(-pow((ray.y-.145)/.087,2.))*pow(sat(-ray.x),2.5);
    float pin=pow(sat(dot(ray,normalize(vec3(-.81,.055,-.59)))),47.);
    vec3 bounce=mix(vec3(.145,.103,.071),vec3(.44,.371,.292),smoothstep(-.28,.67,ray.y));
    // Window-shaped reflection on the curved face. It travels with the
    // viewing direction, leaving the painted colour underneath intact.
    vec3 clearCoat=vec3(1.,.91,.80)*(.55*soft+1.64*across+3.1*pin);
    env=mix(bounce+clearCoat,min(env,vec3(1.23)),.22);
  }
  if(kind==66){
    // Same fired clear coat as the body: coherent, untinted windows
    // instead of little random sauce highlights.
    float key=pow(sat(dot(ray,normalize(vec3(.65,.42,-.63)))),31.);
    float fill=pow(sat(dot(ray,normalize(vec3(.33,.64,-.69)))),55.);
    vec3 lidRoom=mix(vec3(.18,.137,.108),vec3(.537,.478,.409),smoothstep(-.2,.73,ray.y));
    env=mix(lidRoom,min(env,vec3(1.34)),.31);
    env+=vec3(1.,.91,.80)*glazeWet*(3.64*key+1.54*fill);
  }
  if(kind==68){
    float strip=exp(-pow((ray.y-.38)/.14,2.))*(.27+.73*pow(abs(ray.x),3.));
    vec3 ceramic=mix(vec3(.11,.09,.076),vec3(.37,.31,.256),smoothstep(-.28,.75,ray.y));
    env=mix(ceramic+vec3(.88,.80,.71)*strip*.53,min(env,vec3(.97)),.28);
  }
  if(kind==62){
    float soft=pow(sat(dot(ray,normalize(vec3(-.32,.84,.43)))),3.);
    vec3 room=vec3(.119,.109,.103)+soft*vec3(.30,.266,.221);
    env=mix(room,min(env,vec3(.58)),.14);
  }
  if(kind==54||kind==55){
    // Reflected room: a cool dark ceiling, warm quartz bounce, and two
    // broad ceiling strips. The raster roughness changes their spread;
    // fine groove normals break the edges while the utensil stays steel.
    vec3 bounce=mix(vec3(.208,.159,.105),vec3(.234,.252,.274),smoothstep(-.42,.66,ray.y));
    if(kind==55)bounce*=.61+.39*smoothstep(.44,.92,ray.y);
    float cove=exp(-pow((ray.z+.62)/(kind==55?.073+rough*.329:.102+rough*.375),2.))*smoothstep(.13,.55,ray.y);
    float fill=exp(-pow((ray.x-.42)/(.094+rough*.493),2.))*smoothstep(.21,.8,ray.y);
    vec3 room=bounce+(vec3(1.44,1.35,1.19)*cove+vec3(.83,.94,1.15)*fill)*(.82+.57*steelGrain);
    env=mix(room,min(env,vec3(2.24)),.134);
  }
  if(kind==49||kind==50){
    // The rough finish diffuses the high-contrast display window reflection.
    vec3 soft=mix(vec3(.104,.098,.092),vec3(.434,.419,.401),smoothstep(-.36,.57,ray.y));
    env=mix(soft,min(env,vec3(1.32)),kind==49?.08:.41);
    if(kind==50)env+=vec3(.31,.293,.27)*max(0.,N.y);
  }
  #endif
  if(kind==21){
    // Small vanity mirrors use a parallax-corrected shop proxy. The
    // projecting shelf, case rails and bars move with the reflected view.
    vec3 spot=p+ray*(4.6/max(.39,abs(dot(ray,N))));
    float x=dot(spot.xz,vec2(N.z,-N.x));
    float h=spot.y-uFloor.x;
    float bay=abs(fract(x/1.17)-.5);
    float panel=smoothstep(.014,.36,bay);
    float glass=smoothstep(.954,1.01,h)*(1.-smoothstep(2.21,2.4,h));
    vec3 casework=mix(vec3(.097,.053,.041),vec3(.225,.143,.084),panel);
    casework+=glass*mix(vec3(.083,.104,.113),vec3(.42,.49,.5),smoothstep(.74,2.4,h));
    casework*=1.-.55*aaLine(bay-.46,.021,.026);
    casework+=champagne*glass*.81*aaLine(bay-.41,.017,.031);
    casework+=champagne*.61*aaLine(h-1.27,.022,.057);
    casework+=champagne*.93*aaLine(h-1.86,.026,.047);
    env=mix(env,casework,.74*(1.-smoothstep(2.38,2.94,h)));
  }
  if(uReflect>.01&&N.y>.975&&abs(p.y-uReflectY)<.054&&rough<.56&&uExterior<.5){
    vec4 clip=uMirrorMatrix*vec4(p+uOrigin,1.);
    vec2 q=clip.xy/max(.01,clip.w)*.5+.5+micro*.006;
    float edge=smoothstep(0.,.065,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));
    float lod=clamp(rough*5.1+.58*abs(ray.y),.6,3.2);
    vec4 refl=textureLod(uMirror,q,lod);
    env=mix(env,env*(1.-refl.a)+refl.rgb*1.42,edge*uReflect*.93);
  }
  #endif
  if(abs(N.y)<.6&&uExterior<.5)ao*=.67+.33*smoothstep(0.,.58,abs(p.y-uFloor.x));
  vec3 col=finishColour(rgb,N,V,rough,metal,glow,env,ao);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
