void main(){
  vec3 N=normalize(vNorm)*(gl_FrontFacing?1.:-1.);
  vec3 V=normalize(cameraPosition-uOrigin-vPos);
  float edge=pow(1.-sat(dot(V,N)),4.);
  vec3 ray=reflect(-V,N);
  vec3 env=uExterior>.5?sky(ray):ceiling(vPos,ray,.13);
  float lobe=pow(abs(sin(ray.x*7.+ray.y*12.+ray.z*4.)),44.);
  float hard=smoothstep(.25,.46,vFx.w);
  vec3 c=vColour*(.23-.115*hard)+env*(.43+.52*edge)+vec3(.11*lobe);
  gl_FragColor=vec4(c,min(.91,vFx.w+.62*edge+.065*lobe+.043*uExterior));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
