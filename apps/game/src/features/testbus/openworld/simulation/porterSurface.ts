// The delivery scan is a single skinned draw. Its bake projects forehead onto
// the visor and neck onto the folded collar. Resolve boundaries in rest-space
// millimetres, not UV/world space, so they stay registered through the lift.
export const porterShade = /* glsl */`
  void applyMarketFace(inout vec3 albedo) {
    vec3 p = vMarketFace;
    vec3 mm = p + marketOrigin.xyz;
    float x = abs(mm.x);
    float luma = dot(albedo,vec3(.2126,.7152,.0722));
    if (mm.y > 723.) {
      float crown = 761. - .23*min(x,89.);
      float bill = 759. - min(34.,.007*x*x);
      float edge = mix(crown,bill,smoothstep(48.,86.,mm.z));
      float hat = smoothstep(edge-1.,edge+1.,mm.y);
      if (hat > .0) {
        // Keep cloth folds and the shadow under the bill; remove skin chroma.
        vec3 denim = vec3(.038,.051,.078)*(.5+clamp(luma*7.,.08,1.));
        float seam = abs(mm.y-786.+.004*x*x);
        denim *= 1.-.21*(1.-smoothstep(.3,1.5,min(seam,max(x,789.-mm.y))));
        albedo = mix(albedo,denim,hat);
        return;
      }
    }
    if (mm.y < 602.) {
      if (mm.y < 180. || x > 325.) return;
      float neckline = clamp(.81*(mm.y-492.),0.,82.);
      float inside = (1.-smoothstep(neckline-1.,neckline+1.,x))*smoothstep(492.,498.,mm.y);
      float cloth = (1.-inside)*(1.-smoothstep(551.,602.,mm.y))
                  *smoothstep(180.,254.,mm.y)*(1.-smoothstep(288.,325.,x));
      vec3 polo = vec3(.093,.116,.144)*(.42+clamp(5.2*luma,.1,1.05));
      if (mm.z>45. && x<14. && mm.y>396. && mm.y<498.) {
        float seam = 1.-smoothstep(.4,1.55,abs(x-11.));
        float button = length(vec2(mm.x-1.,abs(mm.y-446.)-22.));
        polo *= 1.-.37*seam*smoothstep(396.,405.,mm.y)*(1.-smoothstep(487.,498.,mm.y));
        polo = mix(polo,vec3(.032,.043,.053),1.-smoothstep(4.,5.,button));
        polo += .083*(1.-smoothstep(2.7,3.7,abs(button+.65)));
      }
      albedo = mix(albedo,polo,cloth*.84);
      return;
    }
    if (abs(p.x)>62. || p.z < -47. || p.y < -22. || p.y>99.) return;
    vec2 q = marketEyeDelta(p);
    if (abs(q.x)<23. && abs(q.y)<26.) {
      float outer = q.x*sign(p.x);
      float brow = q.y-15.+.012*outer*outer+.024*outer;
      float falloff = 1.-smoothstep(12.,22.,abs(outer));
      albedo *= 1.-.64*falloff*(1.-smoothstep(.7,4.,abs(brow)));
      float arch = 1.-q.x*q.x/201.;
      float lid = q.y-.064*outer+1.;
      float lower = -3.*arch;
      float upper = mix(4.6*arch,lower,marketLook.x);
      float extent = 1.-smoothstep(12.,15.,abs(q.x));
      vec2 v = vec2(q.x,lid)-marketLook.yz;
      float d = length(v);
      vec3 eye = mix(vec3(.019,.010,.006),vec3(.33,.28,.235),
                     smoothstep(4.45,5.4,d));
      eye *= .9-.44*smoothstep(.5,4.,lid);
      eye += .24*(1.-smoothstep(.12,1.15,length(v-vec2(-1.38,1.3))));
      float aperture = smoothstep(-.62,.65,min(upper-lid,lid-lower));
      albedo = mix(albedo,eye,extent*aperture*(1.-marketLook.x));
      albedo *= 1.-extent*(.53*(1.-smoothstep(.3,1.6,abs(lid-upper)))
                           +.19*(1.-smoothstep(.3,1.9,abs(lid-lower+3.))));
    }
    if (abs(p.y)>19. || p.z < -23.) return;
    float u = p.x/(marketMood.x*(1.+.13*marketSpeech.z-.27*marketSpeech.y));
    float centre = marketMood.y*u*u - 2.8*marketSpeech.x;
    float opening = max(0.,1.-u*u)*(7.*marketSpeech.x+1.4*marketSpeech.w);
    float dist = abs(p.y-centre)-opening;
    float ends = 1.-smoothstep(.78,1.08,abs(u));
    albedo *= mix(vec3(1.),vec3(.84,.63,.62),ends*(1.-smoothstep(.5,5.,dist)));
    vec3 inside = mix(vec3(.038,.011,.008),vec3(.28,.207,.158),
      smoothstep(1.4,2.6,p.y-centre)*smoothstep(.38,.7,marketSpeech.x));
    albedo = mix(albedo,inside,ends*(1.-smoothstep(-.55,1.1,dist)));
  }
`;
