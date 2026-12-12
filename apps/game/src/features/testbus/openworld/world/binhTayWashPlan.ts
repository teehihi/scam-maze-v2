// Positions are authored at the working side of the fish/cleaning stalls.
// Metres in the same world space as vendor positions and existing drains.
const puddles = [
  {x:-33.13,z:-89.1,rx:.89,rz:1.50,lean:.19},
  {x:-33.37,z:-85.2,rx:.74,rz:1.71,lean:-.23},
  {x:-33.24,z:-80.48,rx:.89,rz:2.21,lean:-.23},
  {x:-33.96,z:-78.85,rx:.56,rz:1.34,lean:.36},
  {x:-33.11,z:-76.78,rx:.81,rz:1.59,lean:-.26},
  {x:-33.00,z:-71.92,rx:.67,rz:1.23,lean:.21},
  {x:-32.96,z:-66.91,rx:.69,rz:1.56,lean:-.15},
  {x:-33.12,z:-51.88,rx:1.02,rz:1.63,lean:.12},
] as const;

/** Unperturbed signed ellipse, used for spatial regression tests. */
export function binhTayWashDistance(x:number,z:number) {
  return Math.min(...puddles.map(p=>Math.hypot((x-p.x-(z-p.z)*p.lean)/p.rx,(z-p.z)/p.rz)));
}

export const BINH_TAY_WASH_GLSL = /* glsl */ `
float marketWashEllipse(vec2 p, vec2 origin, vec2 radius, float lean) {
  vec2 d=p-origin;
  return length(vec2(d.x-d.y*lean,d.y)/radius);
}
float marketWashBasins(vec2 p) {
  float d=8.;
  ${puddles.map(({x,z,rx,rz,lean})=>`d=min(d,marketWashEllipse(p,vec2(${x.toFixed(3)},${z.toFixed(3)}),vec2(${rx.toFixed(3)},${rz.toFixed(3)}),${lean.toFixed(3)}));`).join("\n  ")}
  return d;
}
vec3 marketWashSky(vec2 p, vec2 ripples, float reflectionDay, float floorY) {
  // Cheap directional reflection from the open side of the awning. The water
  // approximates adjacent light and roof tint without a second scene render.
  vec3 v=normalize(cameraPosition-vec3(p.x,floorY,p.y));
  vec3 r=reflect(-v,normalize(vec3(ripples.x*.021,1.,ripples.y*.017)));
  vec2 roof=p+r.xz*(2.42/max(.17,r.y));
  float exterior=smoothstep(-31.0,-29.45,roof.x)*.88
      +(1.-smoothstep(-36.95,-35.8,roof.x))*.43;
  float bays=.39+.61*smoothstep(-.32,.85,cos(roof.y*.89+.6));
  float stripe=smoothstep(-30.30,-29.53,roof.x)*(1.-smoothstep(-29.3,-28.65,roof.x));
  vec3 sky=vec3(.139,.175,.207)*exterior*(bays*.85+stripe*.81);
  vec3 tarp=vec3(.047,.038,.029)*(1.-clamp(exterior,0.,1.));
  float grazing=.14+.86*pow(1.-max(0.,v.y),2.0);
  float trough=.78+.22*marketCloud(p*vec2(7.4,4.5));
  vec3 daylight=(sky+tarp)*reflectionDay;
  vec3 night=vec3(.072,.060,.044)*bays*(1.-reflectionDay);
  return (daylight+night)*grazing*trough;
}
`;
