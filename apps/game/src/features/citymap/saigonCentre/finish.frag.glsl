void main(){
  int kind=int(vFx.x+.5);
  vec3 p=vPos,N=normalize(vNorm)*(gl_FrontFacing?1.:-1.);
  vec3 V=normalize(cameraPosition-uOrigin-p);
  vec2 uv=vSt;
  vec2 st=abs(N.y)>.65?p.xz:vec2(dot(p.xz,vec2(N.z,-N.x)),p.y);
  vec3 rgb=vColour;
  float rough=vFx.y,metal=vFx.z,glow=vFx.w;
  float ao=1.;
  vec4 grain=texture2D(uNoise,st*.27);
  vec2 micro=texture2D(uNoise,st*1.51).gb-.5;
  float bump=.017;
  if(kind==1||kind==3||kind==6||kind==14||kind==20){
    if(kind==1){
      vec2 s=uv/vec2(1.2,.75);
      float choice=rand2(floor(s));
      vec2 q=uv*.24+vec2(choice*2.,choice);
      float f=texture2D(uNoise,q).r;
      float vein=abs(texture2D(uNoise,q*.48+f*.19).r-.525);
      float hair=.16*exp(-vein*116.)+.085*exp(-vein*17.);
      rgb*=.973+.079*(choice-.5)+.18*(f-.5)-hair;
      rgb*=1.-.33*seam(s,.0022);
      rough+=.14*(f-.5)+.027*micro.x;
      bump=.008;
    }else if(kind==6){
      vec2 s=uv/.69;
      float shade=rand2(floor(s));
      rgb*=1.-.54*seam(s,.0045);
      rgb*=.95+.09*shade;
      if(uFloor.x>9.&&uFloor.x<13.&&p.x<-23.&&p.z<5.)rgb*=shade<.19?.165:shade<.38?.52:1.;
      if(uFloor.x>5.&&uFloor.x<8.&&p.x<-23.&&p.z<5.&&mod(floor(s.x),4.)<1.&&mod(floor(s.y),3.)<1.)rgb*=.17;
      bump=.009;
    }else{
      vec2 s=uv/(kind==14?.19:.85);
      float aggregate=texture2D(uNoise,st*.53).a;
      rgb*=.94+.09*grain.r+.12*(aggregate-.5)-.31*seam(s,.004);
      if(kind==20)rgb*=.91+.18*aggregate;
      if(kind==14)rgb*=.86+.22*rand2(floor(s));
      bump=.027;
    }
    if(uExterior>.5) {
      float wet=uRain*(.6+.4*grain.r);
      rough=mix(rough,.12,wet);rgb*=1.-.16*wet;
    }
  }else if(kind==2||kind==22){
    vec2 fibres=vec2(uv.x*.93,uv.y*.083);
    vec4 tree=texture2D(uNoise,fibres+grain.r*.074);
    float ring=sin(uv.x*72.+tree.r*38.+grain.r*11.)*.045;
    rgb*=.88+tree.r*.25+ring+tree.a*.04;
    if(kind==22)rgb*=1.-.64*seam(uv/vec2(.168,2.4),.067);
    else if(abs(N.y)>.68){
      vec2 plank=uv/vec2(.165,1.72);
      plank.y+=rand2(vec2(1.,floor(plank.x)));
      rgb*=.94+.1*rand2(floor(plank))-.21*seam(plank,.005);
    }
    rough+=ring;
  }else if(kind==4||kind==21){
    vec2 marks=texture2D(uNoise,uv*vec2(.052,2.87)).ag-.5;
    rough+=marks.x*.087;
    micro=vec2(marks.y*.18,marks.x);
    bump=kind==4?.039:.004;
  }else if(kind==5||kind==15||kind==19){
    rgb*=.88+.2*grain.a+.06*grain.r;
    bump=.063;
    if(kind==19)rgb*=.94+.05*sin(uv.x*12.);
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
    rgb*=1.-.8*lace;
    glow*=.63+.62*pow(abs(fract(uv.y*.397)-.5)*2.,2.)+uNight;
    bump=.002;
  }else if(kind==9||kind==12){
    if(kind==12)uv.x=fract(uv.x+floor(uTime*.111)*.125);
    vec4 type=texture2D(uType,uv);
    if(type.a<.38)discard;
    rgb*=pow(type.rgb,vec3(2.2));
    if(kind==12)glow*=1.15+.13*sin(uTime*.7);
    bump=.0;
  }else if(kind==10){
    float roll=fract((uv.x-uTime*.61*sign(metal-.5))/1.9);
    rgb*=1.+.87*aaLine(roll-.03,.011,.009);
    metal=.08;rough=.39;
  }else if(kind==11){
    float teeth=aaLine(fract(uv.x*154.)-.5,.14,min(.16,fwidth(uv.x)*154.));
    rgb*=.68+.46*teeth;
  }else if(kind==13){
    vec2 f=uv/vec2(.3,.095);f.x+=mod(floor(f.y),2.)*.5;
    rgb*=.86+.23*rand2(floor(f));
    rgb=mix(rgb,vec3(.29,.23,.18),seam(f,.033));
  }else if(kind==23){
    rgb*=.72+.19*grain.r+.28*sat(dot(N,V));
    glow*=1.-.51*uNight;
  }
  vec3 Tn=abs(N.y)>.89?vec3(1.,0.,0.):normalize(cross(N,vec3(0.,1.,0.)));
  N=normalize(N+bump*(micro.x*Tn+micro.y*cross(N,Tn)));
  vec3 ray=reflect(-V,N);
  rough=clamp(rough,.055,.99);
  vec3 env=uExterior>.5?sky(ray):ceiling(p,ray,rough);
  if(kind==7)env=sky(ray)*(1.14-.25*uCloud);
  if(kind==4){
    float stripe=sin(ray.x*17.+ray.y*6.4+ray.z*9.);
    env*=.52+1.1*pow(abs(stripe),3.);
    env+=vec3(.45)*pow(abs(sin(ray.x*6.+ray.z*8.)),21.);
  }
  if(uReflect>.01&&N.y>.975&&abs(p.y-uReflectY)<.054&&rough<.56){
    vec4 clip=uMirrorMatrix*vec4(p+uOrigin,1.);
    vec2 q=clip.xy/clip.w*.5+.5+micro*.008;
    float edge=smoothstep(0.,.062,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));
    vec3 refl=texture2D(uMirror,q,rough*4.).rgb;
    env=mix(env,refl,edge*uReflect);
  }
  if(abs(N.y)<.6&&uExterior<.5)ao*=.67+.33*smoothstep(0.,.58,abs(p.y-uFloor.x));
  vec3 col=finishColour(rgb,N,V,rough,metal,glow,env,ao);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
