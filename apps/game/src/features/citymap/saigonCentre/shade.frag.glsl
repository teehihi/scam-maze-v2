void main(){
  vec2 q=abs(vSt*2.-1.);
  float f=dot(q,q);
  #ifdef SC_DINING
  if(vFx.x>63.5&&vFx.x<64.5){
    vec2 st=vSt*2.-1.;
    float a=atan(st.y,st.x+1e-6);
    float span=.81+.11*sin(a*3.+1.05)+.055*sin(a*7.+.45)+.026*sin(a*13.);
    float r=length(st)/span;
    vec2 mote=vSt*43.;
    float stipple=fract(sin(dot(floor(mote),vec2(73.19,17.31)))*47955.68);
    float weight=(1.-smoothstep(.47,1.,r))*(.67+.24*sin(17.*vSt.y+3.*sin(vSt.x*5.))+.09*stipple);
    vec3 colour=vColour*(.44+.27*r+.19*stipple);
    gl_FragColor=vec4(colour,weight*vFx.w);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
    return;
  }
  #endif
  bool halo=vFx.x>17.5;
  float a=halo?exp(-f*4.):(1.-smoothstep(.17,1.,dot(q*q,q*q)));
  gl_FragColor=vec4(vColour*(halo?1.9:.55),a*vFx.w);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
