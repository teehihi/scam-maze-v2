void main(){
  vec2 q=abs(vSt*2.-1.);
  float f=dot(q,q);
  bool halo=vFx.x>17.5;
  float a=halo?exp(-f*4.):(1.-smoothstep(.17,1.,dot(q*q,q*q)));
  gl_FragColor=vec4(vColour*(halo?1.9:.55),a*vFx.w);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
