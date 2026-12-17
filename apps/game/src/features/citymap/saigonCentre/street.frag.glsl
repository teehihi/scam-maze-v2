// Retain two depths in the Lê Lợi reflection as the viewer moves.
// No scene capture, visibility change or dependency on the car simulation.
#ifdef SC_CROWNS
uniform vec4 uStreetLine;    // entrance centre and unit tangent
uniform vec4 uStreetPlanes;  // opposite buildings / trees, inverse span and height
uniform sampler2D uStreet;
uniform float uWet;
vec2 streetFrame(vec3 p) {
  vec2 t=uStreetLine.zw;
  vec2 d=p.xz-uStreetLine.xy;
  return vec2(dot(d,t),dot(d,vec2(-t.y,t.x)));
}
float onFront(vec3 p){
  vec2 s=streetFrame(p);
  return (1.-smoothstep(.41,.85,abs(s.y)))*(1.-smoothstep(34.,39.,abs(s.x)))*
    (1.-smoothstep(23.,28.,p.y));
}
vec3 acrossStreet(vec3 p,vec3 ray,float rough,vec3 fallback) {
  // Back faces see the lobby. Reflections to the sides of the surveyed
  // elevation fall back to the existing city environment.
  float direction=smoothstep(.08,.35,-ray.x);
  vec2 t=(vec2(p.x)-uStreetPlanes.xy)/max(.075,-ray.x);
  vec2 scale=uStreetPlanes.zw;
  vec2 farUV=vec2(.5,0.)+(p.zy+t.x*ray.zy)*scale;
  vec2 nearUV=vec2(.5,0.)+(p.zy+t.y*ray.zy)*scale;
  float softness=clamp(rough*5.8-.26,0.,3.8);
  vec3 opposed=texture2D(uStreet,farUV,softness).rgb;
  float nearTree=texture2D(uStreet,nearUV,softness).a;
  float coverage=direction*(1.-smoothstep(.43,.5,abs(farUV.x-.5)));
  coverage*=1.-smoothstep(.84,1.,farUV.y);
  float sunny=(1.-uNight)*(1.-.61*uCloud);
  vec3 horizon=mix(vec3(.84,1.24,1.69),vec3(.075,.34,.86),smoothstep(-.12,.84,ray.y));
  horizon=mix(horizon,vec3(.49,.615,.732),.87*uCloud);
  horizon=mix(horizon,vec3(.012,.021,.048),uNight);
  float sun=pow(sat(dot(ray,uSun)),42.);
  horizon+=champagne*sun*sunny*2.6;
  float occupied=smoothstep(.005,.09,opposed.r);
  vec3 wall=vec3(.99,.91,.83)*opposed.r*(.07+.54*sunny);
  wall+=champagne*opposed.g*(.11+.78*uNight);
  vec3 result=mix(horizon,wall,occupied);
  float trees=max(opposed.b,nearTree);
  vec3 green=mix(vec3(.014,.029,.023),vec3(.056,.165,.072),sunny);
  result=mix(result,green,trees);
  // Only rays hitting the ground before reaching the buildings see asphalt.
  float ground=1.-smoothstep(-.012,.008,farUV.y);
  result=mix(result,vec3(.174,.181,.193)*(.13+.82*sunny),ground);
  return mix(fallback,result,coverage);
}
#endif
