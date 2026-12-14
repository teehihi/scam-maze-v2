void main(){
  vec3 N=normalize(vNorm)*(gl_FrontFacing?1.:-1.);
  vec3 V=normalize(cameraPosition-uOrigin-vPos);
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
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
