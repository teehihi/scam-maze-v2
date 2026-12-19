#ifdef SC_CROWNS
bool streetGlass(vec3 N,vec3 V){
  vec2 panel=streetFrame(vPos);
  bool cover=abs(N.y)>.99 && abs(vPos.y-4.706)<.02 && abs(panel.x)<5.28 &&
    panel.y> -2.95 && panel.y<.14;
  if(cover) {
    // Looking up through the green laminate reflects the forecourt paving,
    // not the gridded office skyline. Rain beads break up the sky from above.
    vec2 beads=texture2D(uNoise,panel*1.3).gb-.5;
    vec3 ray=reflect(-V,normalize(N+uRain*vec3(beads.x,0.,beads.y)*.12));
    // The laminate sees the actual lobby frontage on the inward part of
    // its reflected hemisphere. Apply weak absorption along the path
    // through the sheet and leave the clerestory and braces visible.
    float mu=sat(dot(N,V));
    float interfaceF=.0426+.9574*pow(1.-mu,5.);
    float reflectance=2.*interfaceF/(1.+interfaceF);
    float light=(1.-uNight)*(1.-.47*uCloud);
    vec3 env;
    if(N.y<0.) {
      float inward=dot(ray.xz,vec2(-uStreetLine.w,uStreetLine.z));
      float t=-panel.y/max(inward,.02);
      vec2 hit=vec2(panel.x+t*dot(ray.xz,uStreetLine.zw),vPos.y+t*ray.y);
      float inside=smoothstep(.04,.12,inward)*smoothstep(.68,1.06,hit.y);
      vec3 paving=mix(vec3(.074,.059,.037),vec3(.61,.625,.648),light);
      float jamb=min(abs(abs(hit.x)-2.2),abs(abs(hit.x)-4.72));
      float frame=1.-smoothstep(.025,.111,jamb);
      float led=exp(-5.9*abs(hit.y-4.24));
      vec3 lobby=mix(vec3(.418,.385,.333),vec3(.074,.083,.09),frame);
      env=mix(paving,lobby+champagne*(.024+led*1.36),inside);
    }else env=sky(ray);
    float absorption=.049+.043*(1.-mu)+.041*uRain;
    vec3 tint=vColour*mix(.11,.64,light);
    float alpha=reflectance+(1.-reflectance)*absorption;
    gl_FragColor=vec4(mix(tint,env,reflectance/alpha),alpha);
    return true;
  }
  if(onFront(vPos)<=.001 || uStreetPlanes.z<=0.) return false;
  // Separate the street and interior faces of the same clear door leaf.
  // The two interfaces of uncoated glass (IOR 1.52) return 2F/(1+F).
  float west=onFront(vPos);
  float outside=sat(dot(N.xz,vec2(uStreetLine.w,-uStreetLine.z)));
  vec2 surface=panel;
  float shelter=(1.-smoothstep(4.77,5.37,abs(surface.x)))*(1.-smoothstep(4.38,4.84,vPos.y));
  float wet=uRain*(1.-shelter)*west*outside;
  vec2 paneUV=vec2(surface.x,vPos.y);
  vec2 film=texture2D(uNoise,paneUV*vec2(.87,.121)-vec2(0.,uTime*.047)).gb-.5;
  vec2 bend=texture2D(uNoise,paneUV*.064).gb-.5;
  vec3 T=vec3(uStreetLine.z,0.,uStreetLine.w);
  vec2 slope=(film*wet*.052+bend*.006)*west;
  N=normalize(N+T*slope.x+vec3(0.,slope.y,0.));
  float cosine=sat(dot(N,V));
  float outer=.0426+.9574*pow(1.-cosine,5.);
  float fresnel=2.*outer/(1.+outer);
  vec3 ray=reflect(-V,N);
  vec3 env=sky(ray);
  vec3 street=acrossStreet(vPos,ray,.125+wet*.26,env);
  vec3 lobby=ceiling(vPos,ray,.18);
  env=mix(env,mix(lobby,street,smoothstep(.01,.63,outside)),west);
  // The underside of the canopy and two lamp rows meet the reflected
  // ray before it reaches the road. Use the same spacing as the fittings.
  float d=(4.47-vPos.y)/max(.04,ray.y);
  vec2 hit=streetFrame(vPos+d*ray);
  float canopy=step(0.,d)*smoothstep(.05,.13,ray.y)*outside*
    (1.-smoothstep(5.14,5.28,abs(hit.x)))*smoothstep(-2.98,-2.7,hit.y);
  float row=min(abs(hit.y+.62),abs(hit.y+2.3));
  vec2 centre=vec2(mod(hit.x+.735,1.47)-.735,row);
  float lamp=exp(-dot(centre,centre)*42.);
  vec3 bracing=vec3(.074,.088,.087)+champagne*lamp*1.63;
  env=mix(env,bracing,canopy*(.34+.6*(1.-smoothstep(.04,.21,row))));
  float filmWeight=.56*vFx.w+.075*wet+.055*west*outside*(1.-uNight);
  // Straight alpha transmits the rendered interior. Avoid two stacked
  // transparent faces for each pane or a scene-wide transmission pass.
  float amt=clamp(fresnel+(1.-fresnel)*filmWeight,.04,.96);
  vec3 c=env*(.81+.13*outside)+vColour*(.076+.19*vFx.w);
  gl_FragColor=vec4(c,amt);
  return true;
}
#endif
#if defined(SC_DINING) || defined(SC_WEST_HALL) || defined(SC_L1)
// Reflection from two air/glass interfaces and absorption along the
// refracted path in a sheet of index 1.52. Return F and straight alpha.
vec2 laminateOptics(float cosine,float depth){
  float outer=.0426+.9574*pow(1.-cosine,5.);
  float F=2.*outer/(1.+outer);
  float path=inversesqrt(1.-(1.-cosine*cosine)/(1.52*1.52));
  return vec2(F,1.-(1.-F)*exp(-depth*path));
}

vec4 galleryLaminate(vec3 N,vec3 V){
  float mu=sat(dot(N,V));
  float cut=smoothstep(.22,.43,vFx.w);
  float depth=mix(.043,.446,cut);
  float rough=.237;
  vec3 tint=vColour*mix(.28,.56,cut);
  float crest=0.;
  #ifdef SC_DINING
  if(abs(vFx.x-27.)<.5){
    // Follow the actual arc length of the bent TSUKI panels. Resolve
    // 46 mm ribs only while the period spans at least two screen pixels.
    float u=vSt.x/.046;
    float fade=1.-smoothstep(.103,.48,fwidth(u));
    float phase=6.2831853*u;
    float lobe=.5+.5*cos(phase);
    crest=mix(.3125,lobe*lobe*lobe,fade);
    vec3 tangent=cross(vec3(0.,1.,0.),N);
    N=normalize(N+tangent*(.206*fade*sin(phase)));
    mu=mix(mu,sat(dot(N,V)),.41);
    float band=smoothstep(.36,1.06,vSt.y)*(1.-smoothstep(1.91,2.76,vSt.y));
    depth=.076+.115*band+.182*crest;
    rough=.32+.072*(1.-fade);
    tint=vColour*(.217+.29*crest);
  }
  #endif
  vec2 optics=laminateOptics(mu,depth);
  vec3 ray=reflect(-V,N);
  vec3 room=ceiling(vPos,ray,rough);
  vec3 reflection=mix(min(room,vec3(1.47)),vec3(.174,.238,.29),.23);
  reflection+=daylight*(.243*crest);
  return vec4(mix(tint,reflection,optics.x/optics.y),optics.y);
}
#endif
void main(){
  vec3 N=normalize(vNorm)*(gl_FrontFacing?1.:-1.);
  vec3 V=normalize(cameraPosition-uOrigin-vPos);
  #if defined(SC_L1)
  if(abs(vFx.x-35.)<.5){
    gl_FragColor=galleryLaminate(N,V);
  }else
  #elif defined(SC_DINING) || defined(SC_WEST_HALL)
  if(abs(vFx.x-35.)<.5||abs(vFx.x-27.)<.5){
    gl_FragColor=galleryLaminate(N,V);
  }else
  #endif
  #ifdef SC_CROWNS
  if(!streetGlass(N,V))
  #endif
  {
    float edge=pow(1.-sat(dot(V,N)),4.);
    vec3 ray=reflect(-V,N);
    vec3 env=uExterior>.5?sky(ray):ceiling(vPos,ray,.13);
    float lobe=pow(abs(sin(ray.x*7.+ray.y*12.+ray.z*4.)),44.);
    float hard=smoothstep(.25,.46,vFx.w);
    vec3 c=vColour*(.23-.115*hard)+env*(.43+.52*edge)+vec3(.11*lobe);
    #if defined(SC_GROUND) || defined(SC_GALLERY)
      float opacity=vFx.w;
      float up=smoothstep(.01,.57,ray.y);
      float lightLine=aaLine(ray.y-.198,.003,.019);
      float band=exp(-pow(abs(ray.y+.026)*4.4,2.));
      float pane=smoothstep(.42,.5,abs(fract((ray.x+ray.z)*2.7+.11*vPos.y)-.5));
      vec3 wash=vec3(.51,.609,.665)*(.08+.38*uExterior*up);
      c=vColour*(.105-.063*hard)+env*(.72+.54*edge)+wash;
      c+=champagne*(.31*lightLine+.092*lobe+.08*band*pane);
      float grazing=(.045+.73*edge)*(.73+up*.27);
      float facing=opacity*mix(.56,.94,hard);
      gl_FragColor=vec4(c,min(.95,facing+grazing+.046*lobe+.068*uExterior+.09*lightLine));
    #else
      gl_FragColor=vec4(c,min(.91,vFx.w+.62*edge+.065*lobe+.043*uExterior));
    #endif
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
