import { noRoofline, reflectedSkyGLSL, rooflineGLSL, shadeFacade, type Roofline } from "./cityRoofline";
import * as T from "three";

/**
 * Keep the wall maps, emissive mask and normal field in phase on each scaled instance.
 * Panels already address one band of the Q10 photo atlas. They keep their original UVs.
 */
export function addFacadeSurface(
  material: T.MeshStandardMaterial | T.MeshLambertMaterial,
  wetness: T.IUniform<number>,
  night: T.IUniform<number>,
  kind: "shop" | "wall",
  roofline?: Roofline,
) {
  const previous = material.onBeforeCompile.bind(material);
  material.customProgramCacheKey = () => `saigon-surface-${kind}-2`;
  material.onBeforeCompile = (shader, renderer) => {
    previous(shader, renderer);
    Object.assign(shader.uniforms,roofline ?? noRoofline);
    shader.uniforms.uWallWetness = wetness;
    shader.uniforms.uWallNight = night;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>
      varying vec4 vFacadePosition;
      varying vec3 vFacadeEdge;
      float facadePitch(float size, float tile) { return max(1.0, floor(size / tile + 0.5)); }
    `).replace("#include <uv_vertex>", `#include <uv_vertex>
      vec4 wallPoint = vec4(position,1.);
      vFacadeEdge = vec3(0.,10.,10.);
      float lotKey = 0.;
      #ifdef USE_INSTANCING
        wallPoint = instanceMatrix * wallPoint;
        vec3 corner = instanceMatrix[3].xyz;
        lotKey = fract(dot(corner.xz, vec2(.13813,.39227)));
        float widthM = abs(normal.x) > .5 ? length(instanceMatrix[2].xyz) : length(instanceMatrix[0].xyz);
        float heightM = length(instanceMatrix[1].xyz);
        float runM = (abs(normal.x) > .5 ? position.z : position.x) * widthM;
        vFacadeEdge = vec3(runM, (1.-position.y)*heightM, widthM*.5);
        ${kind === "wall" ? `
        // Offset scans between adjacent lots while preserving the orientation of all channels.
        vec2 wallUV = uv * vec2(facadePitch(widthM,4.2),facadePitch(heightM,3.6))
                    + vec2(lotKey,fract(lotKey*5.71));
        #ifdef USE_MAP
          vMapUv = wallUV;
        #endif
        #ifdef USE_NORMALMAP
          vNormalMapUv = wallUV;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv = wallUV;
        #endif
        #ifdef USE_EMISSIVEMAP
          vEmissiveMapUv = wallUV;
        #endif` : ""}
      #endif
      vFacadePosition = vec4((modelMatrix*wallPoint).xyz,lotKey);
    `);

    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
      #define SAIGON_FACADE_SURFACE
      uniform float uWallWetness, uWallNight;
      ${rooflineGLSL}
      varying vec4 vFacadePosition;
      varying vec3 vFacadeEdge;
      float lotNoise(vec2 p) {
        vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
        q += dot(q,q.yzx + 33.33);
        return fract((q.x+q.y)*q.z);
      }
      // Bounds measured in the six 1:1 photographs. Keep grilles, louvres, shutters,
      // the balcony rail and the concrete spandrels outside luminous areas.
      float shopPane(vec2 at, vec2 blur) {
        vec2 cell = at*vec2(3.,2.);
        vec2 p = fract(cell);
        float tile = floor(cell.x) + 3.*(1.-floor(cell.y));
        vec4 rect = tile < .5 ? vec4(.096,.665,.492,.922) :
                    tile < 1.5 ? vec4(.102,.67,.535,.87) :
                    tile < 2.5 ? vec4(.108,.658,.507,.892) :
                    tile < 3.5 ? vec4(.62,.675,.868,.852) :
                    tile < 4.5 ? vec4(.665,.649,.874,.835) : vec4(.10,.68,.56,.84);
        vec2 edge = min(p-rect.xy,rect.zw-p);
        vec2 pane = smoothstep(-blur,blur,edge);
        return pane.x*pane.y;
      }
    `).replace("#include <map_fragment>", `
      float paneMask = 0.;
      vec2 paneUv = vec2(.5);
      vec2 suiteId = vec2(vFacadePosition.w * 37.,floor(vFacadePosition.y + vFacadeEdge.y + .5));
      #include <map_fragment>
      ${kind === "shop" ? `
        paneUv = fract(vMapUv*vec2(3.,2.));
        paneMask = shopPane(vMapUv,max(vec2(.003),fwidth(vMapUv)*vec2(3.,2.)));
        // Dark areas behind the metal bars receive the interior light.
        paneMask *= 1.-smoothstep(.12,.44,sampledDiffuseColor.g);
      ` : ""}
    `).replace("#include <color_fragment>", `
      #include <color_fragment>
      float wallRun = vFacadeEdge.x + 17.31*vFacadePosition.w;
      float h = max(0.,vFacadePosition.y);
      float exposureAge = .20+.80*vFacadePosition.w;
      float detailFade = 1.-smoothstep(.04,.29,fwidth(wallRun));
      float edgeRun = 1.-smoothstep(.01,.28,vFacadeEdge.z-abs(vFacadeEdge.x));
      float damp = 0.;
      if (detailFade > .001) {
        // Narrow vertical runs originate at the parapet. Rising damp only touches
        // the actual foot of the building, never every repeat of the wall scan.
        float strip = wallRun*8.3;
        vec2 cell = floor(strip)+vec2(0.,1.);
        float vein = mix(lotNoise(cell.xx),lotNoise(cell.yy),smoothstep(.0,1.,fract(strip)));
        float wick = 1.-smoothstep(.065,.24+.53*vein+.27*uWallWetness,h);
        float trail = smoothstep(.6,.94,vein)*(1.-smoothstep(.08,1.8,vFacadeEdge.y));
        damp = detailFade*exposureAge*(1.-paneMask)*min(1.,wick+trail*.64+edgeRun*.23);
      }
      float wallMoisture = uWallWetness*(.24+.52*damp+.18*exposureAge)*(1.-paneMask);
      diffuseColor.rgb *= (1.-.30*wallMoisture) * mix(vec3(1.),vec3(.65,.70,.59),damp);
      // Contact darkening and warm diffuse return from paving drop off independently.
      float footing = 1.-smoothstep(.0,.38,h);
      diffuseColor.rgb *= 1.-.31*footing;
    `).replace("#include <roughnessmap_fragment>", `
      #include <roughnessmap_fragment>
      roughnessFactor = mix(max(.48,roughnessFactor-.21*wallMoisture),.22,paneMask);
    `).replace("#include <normal_fragment_maps>", `
      vec3 glazingNormal = normal;
      #include <normal_fragment_maps>
      normal = normalize(mix(normal,glazingNormal,paneMask));
    `).replace("#include <aomap_fragment>",shadeFacade("uWallNight")).replace("#include <opaque_fragment>", `
      float groundReturn = (1.-smoothstep(.1,4.2,h))*(1.-footing);
      outgoingLight += diffuseColor.rgb*vec3(.098,.077,.060)*groundReturn*(1.-uWallNight);
      if (paneMask > .001) {
        vec3 viewToEye = normalize(vViewPosition);
        float fresnel = .055+.80*pow(1.-clamp(dot(viewToEye,glazingNormal),0.,1.),5.);
        vec3 direction = inverseTransformDirection(reflect(-viewToEye,glazingNormal),viewMatrix);
        vec3 horizon = mix(vec3(.09,.085,.073),vec3(.52,.64,.72),smoothstep(-.12,.28,direction.y));
        horizon *= 1.-.93*uWallNight;
        ${reflectedSkyGLSL}
        float occupant = lotNoise(suiteId);
        vec3 lamp = mix(vec3(.79,.89,1.),vec3(1.,.64,.33),step(.54,occupant));
        // A shallow interior plane behind the mullions slides with view angle.
        // The room's overall occupation remains stable across camera and shadow changes.
        vec3 eye = normalize(cameraPosition-vFacadePosition.xyz);
        vec3 expectedNormal = inverseTransformDirection(glazingNormal,viewMatrix);
        vec2 look = vec2(dot(eye.xz,vec2(expectedNormal.z,-expectedNormal.x)),eye.y);
        vec2 back = paneUv - look*.24;
        float ceiling = smoothstep(.78,.86,back.y);
        float divider = smoothstep(.015,.054,abs(back.x-.22-.36*occupant));
        float fill = (.29+.71*smoothstep(.10,.74,back.y))*(1.-.55*ceiling)*(.55+.45*divider);
        float blind = smoothstep(.62,.68,paneUv.y)*smoothstep(.65,.74,occupant);
        float occupied = smoothstep(.47,.66,occupant);
        vec3 room = outgoingLight*(.41-.16*blind) + lamp*uWallNight*occupied*fill*(.47-.35*blind);
        vec3 glass = mix(room,horizon,fresnel);
        outgoingLight = mix(outgoingLight,glass,paneMask);
      }
      #include <opaque_fragment>
    `);
  };
  return material;
}

/** The details batch contains signs and lamp heads as well as roller shutters.
 * Paint corrugation only on the shutter fronts, with horizontal ribs at a fixed pitch.
 */
export function makeShutterMaterial(tin: T.Texture, wetness: T.IUniform<number>) {
  const material = new T.MeshStandardMaterial({map: tin, roughness: .74, metalness: .04});
  material.customProgramCacheKey = () => "city-roller-shutter-1";
  material.onBeforeCompile = shader => {
    shader.uniforms.uShutterWet = wetness;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>
      varying vec2 vShutter;
      #ifdef USE_INSTANCING
        attribute float aRollerShutter;
      #endif
    `).replace("#include <uv_vertex>", `#include <uv_vertex>
      vShutter = vec2(0.);
      #ifdef USE_INSTANCING
        float shutterHeight = length(instanceMatrix[1].xyz);
        float faceSpan = abs(normal.x) > .5 ? length(instanceMatrix[2].xyz) : length(instanceMatrix[0].xyz);
        vShutter = vec2(aRollerShutter*step(.5,faceSpan)*(1.-abs(normal.y)), position.y*shutterHeight);
        vMapUv = vec2(uv.y * shutterHeight, uv.x * faceSpan) / 1.12;
      #endif
    `);
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
      varying vec2 vShutter;
      uniform float uShutterWet;
    `).replace("#include <map_fragment>", `
      vec3 tinPigment = texture2D(map,vMapUv).rgb;
      float rust = vShutter.x * (1.-smoothstep(.0,.16,vShutter.y)) * (1.-smoothstep(.18,.44,tinPigment.r));
      diffuseColor.rgb *= mix(vec3(1.), tinPigment*2.1, vShutter.x) * (1.-.16*uShutterWet*vShutter.x);
    `).replace("#include <color_fragment>", `#include <color_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.144,.062,.026),.44*rust);
    `).replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
      roughnessFactor = mix(roughnessFactor,.48-.21*uShutterWet+.18*rust,vShutter.x);
      metalnessFactor = mix(metalnessFactor,.25-.18*rust,vShutter.x);
    `).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      float ribs = sin(vShutter.y*89.76)*(1.-smoothstep(.012,.035,fwidth(vShutter.y)));
      normal = normalize(normal + viewMatrix[1].xyz*(ribs*vShutter.x*.29));
    `);
  };
  return material;
}
