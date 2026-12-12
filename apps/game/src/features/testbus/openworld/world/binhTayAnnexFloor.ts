import { BINH_TAY_EXPANSION_WINGS, BINH_TAY_TON_THAT_TUNG_ENTRY } from "./binhTayExpansionPlan";

const { south, west } = BINH_TAY_EXPANSION_WINGS;
const WEST_WALK_SPINE = -69.1;
const gl = (v:number) => Number.isInteger(v) ? `${v}.0` : String(v);
type Wing = { x0:number; x1:number; z0:number; z1:number };
const corners = (b: Wing) => `vec4(${[b.x0,b.x1,b.z0,b.z1].map(gl).join(",")})`;

// The full city pass covers the review annex while the standalone market
// also runs without that pass. Keep the same world-space shade in both.
export const binhTayDryFloorGLSL = (hall: Wing = south) => `
bool marketInsideDryRect(vec2 p, vec4 b) {
  return p.x>=b.x && p.x<=b.y && p.y>=b.z && p.y<=b.w;
}
vec3 marketDryFloorTint(vec2 p) {
  float travel=.56;
  float spine=0.;
  bool mainLane=true;
  if(marketInsideDryRect(p,${corners(hall)})) spine=${gl(BINH_TAY_TON_THAT_TUNG_ENTRY.x)};
  else if(marketInsideDryRect(p,${corners(west)})) spine=${gl(WEST_WALK_SPINE)};
  else mainLane=false;
  if(mainLane) travel=1.-smoothstep(.81,3.34,abs(p.x-spine-.31*sin(p.y*.25)));
  float stain=.035*sin(p.x*.61+p.y*.35)+.022*cos(p.x*.8-p.y*.29)+.019*sin(p.y*.11-p.x*.48);
  return (.43+.23*travel+stain)*vec3(1.,.93,.80);
}
`;
// Concrete repairs and irregular tracked-in grime, in metres. Split from the
// broad tint so both scene paths can use the same surface at different LODs.
export const BINH_TAY_FLOOR_AGE_GLSL = `
float marketAgeHash(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float marketAgeNoise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(marketAgeHash(i),marketAgeHash(i+vec2(1,0)),f.x),
             mix(marketAgeHash(i+vec2(0,1)),marketAgeHash(i+vec2(1,1)),f.x),f.y);
}
vec3 marketOldTerrazzo(vec2 p,vec3 original) {
  vec2 grid=p/.62;
  vec2 tile=floor(grid), uv=fract(grid);
  vec2 aa=clamp(fwidth(grid),vec2(.001),vec2(.4));
  float actualDistanceAA=max(aa.x,aa.y);
  float f=marketAgeNoise(p*vec2(2.4,.87)+7.);
  float scuff=marketAgeNoise(p*vec2(8.2,3.7)+13.);
  float deposit=smoothstep(.47,.89,f*.75+scuff*.25);
  float key=marketAgeHash(tile);
  float repair=step(.967,key)*mix(.80,1.,marketAgeHash(tile+17.));
  vec2 edgeD=min(uv,1.-uv);
  vec2 edge=1.-smoothstep(vec2(.008)-aa*.38,vec2(.017)+aa*.43,edgeD);
  float grout=max(edge.x,edge.y)*(.29+.23*deposit);
  float chips=smoothstep(.63,.96,marketAgeHash(floor(p/.014)))
    *(1.-smoothstep(.035,.22,actualDistanceAA));
  // Fine drag marks read near the floor; filtering removes distant shimmer.
  float streakMask=smoothstep(.55,.89,marketAgeNoise(p*vec2(14.,1.9)));
  float rub=(1.-smoothstep(.04,.25,actualDistanceAA))*scuff*streakMask;
  vec3 c=original*(.99+.07*(key-.5)-.32*deposit-.089*rub-.19*chips);
  c=mix(c,original*vec3(.77,.82,.82),repair*.84);
  return mix(c,c*vec3(.55,.51,.47),grout);
}
`;

const inside = (x:number,z:number,r: {x0:number;x1:number;z0:number;z1:number}) =>
  x>=r.x0 && x<=r.x1 && z>=r.z0 && z<=r.z1;

const smooth = (from:number,to:number,v:number) => {
  const t=Math.max(0,Math.min(1,(v-from)/(to-from)));
  return t*t*(3-2*t);
};

/** World-metre shade for the annex only. Track wear along the public routes
 * and tuck the deeper shadow into the stall edge, not in equal-width stripes.
 * The main/interview hall keeps its own material and the datum stays fixed. */
export function binhTayDryFloorTint(x:number,z:number,hall:Wing=south) {
  const spine=inside(x,z,hall) ? BINH_TAY_TON_THAT_TUNG_ENTRY.x
    : inside(x,z,west) ? WEST_WALK_SPINE : undefined;
  const travel=spine===undefined ? .56 : 1-smooth(.81,3.34,Math.abs(x-spine-.31*Math.sin(z*.25)));
  const stain=.035*Math.sin(x*.61+z*.35)+.022*Math.cos(x*.8-z*.29)+.019*Math.sin(z*.11-x*.48);
  const t=.43+.23*travel+stain;
  return [t,t*.93,t*.80] as const;
}
