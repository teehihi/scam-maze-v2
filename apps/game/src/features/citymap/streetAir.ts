import { DataTexture, LinearFilter, RGBAFormat, type Vector4 } from "three";
import type { CanopyProjection } from "./canopyProjection";

/** A lit ray can emerge from behind a roof before reaching a tree.
 * Record the last opaque crossing along the actual solar path. Two other
 * channels carry leaf transmittance and height over each 25 cm footprint.
 * Both shadow modes read the same data, independent of the colour buffer.
 */
export class StreetAir {
  readonly pixels: Uint8Array<ArrayBuffer>;
  readonly texture: DataTexture;
  readonly bounds: Vector4;
  readonly side: number;
  active = false;

  constructor(bounds: Vector4, side: number) {
    this.side = side;
    this.bounds = bounds;
    this.pixels = new Uint8Array(side*side*4);
    this.texture = new DataTexture(this.pixels,side,side,RGBAFormat);
    this.texture.name = "street-solar-path";
    this.texture.minFilter=this.texture.magFilter=LinearFilter;
  }

  begin(active: boolean) {
    this.active=active;
    if(active)this.pixels.fill(0);
  }

  /** Downfilter the native 3×3 footprint before the GPU upload. The green
   * channel contains blocked area and blue stores coverage times height,
   * keeping small openings from producing a false, low ceiling. */
  finish(atlas: CanopyProjection) {
    if (!this.active) return;
    // Furniture on a street without trees still needs the wall channel.
    if (!atlas.hasLeaves) {
      this.texture.needsUpdate=true;
      return;
    }
    const src=atlas.texture.image;
    if(src.width!==this.side*3 || src.height!==src.width)throw Error("Unexpected street projection size");
    const data=atlas.airCoverage, pitch=src.width*4, dst=this.pixels;
    for(let j=0,k=0;j<this.side;j++) {
      for(let i=0,at=j*pitch*3;i<this.side;i++,at+=12,k+=4) {
        const mid=at+pitch, end=mid+pitch;
        const area=data[at]+data[at+4]+data[at+8]+data[mid]+data[mid+4]+data[mid+8]
          +data[end]+data[end+4]+data[end+8];
        // Most of the tile is open sky. begin() has already zeroed it.
        if (!area) continue;
        let height=0;
        for(let a=at;a<=end;a+=pitch) {
          height+=data[a]*data[a+1]+data[a+4]*data[a+5]+data[a+8]*data[a+9];
        }
        dst[k+1]=Math.round(area/9);
        dst[k+2]=Math.round(height/(9*255));
      }
    }
    this.texture.needsUpdate=true;
  }
}

// The columns and the broader forward scattering share one transparent draw.
// A few quadrature points along the real light vector approximate the integral
// near the eye. World geometry clips each sample with the normal depth test.
export const AIR_SAMPLES = [
  [2.35,.33], [4.85,.46], [7.85,.55], [11.35,.58], [15.65,.56],
] as const;

export const AIR_VERTEX = /* glsl */ `
  // A negative emitter height selects a layer perpendicular to the sun.
  vec3 side = normalize(cross(vec3(0.,1.,0.),sun));
  vec3 up = cross(sun,side);
  vec2 spread = vec2(position.x, position.y*2.-1.);
  vec3 p = cameraPosition - opening.z * (sun + side*spread.x + up*spread.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(p,1.);
  airPoint = vec3((p.xz + p.y*uBeam.xy - uAirBounds.xy)*uAirBounds.z, p.y);
  profile = vec3(spread, -uBeam.z*transmitted.x);
`;

export const AIR_FRAGMENT = /* glsl */ `
  float r2=dot(profile.xy,profile.xy);
  vec2 uv=airPoint.xy;
  float margin=.5-max(abs(uv.x-.5),abs(uv.y-.5));
  vec3 crossing=texture2D(uAirGrid,uv).rgb;
  float clearRay=smoothstep(-.45,.58,airPoint.z - 32.*crossing.r);
  float leafY=24.*crossing.b/max(.01,crossing.g);
  float leafShade=crossing.g*smoothstep(-.31,.5,leafY-airPoint.z);
  float sunlight=clearRay*(1.-.89*leafShade);
  float path=exp2(-4.65*r2) + .39*exp2(-18.*r2);
  float disk=1.-smoothstep(.51,1.,r2);
  amount=-profile.z*path*disk*sunlight*smoothstep(.01,.13,margin);
`;
