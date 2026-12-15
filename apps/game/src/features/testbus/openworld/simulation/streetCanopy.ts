import * as T from "three";
import type { StreetSource } from "../../../citymap/saigonStreetLights";

/**
 * The street is already batched by material. Sample the real fixtures once on
 * the branches, leaves and trunk, before first upload. R and G carry warm and
 * cool irradiance. B is the fraction of skylight reaching the lower crown.
 */
export function bakeStreetCanopy(
  root: T.Object3D,
  leaves: T.MeshStandardMaterial,
  bark: T.MeshStandardMaterial,
  sources: readonly StreetSource[],
) {
  const night = { value: 0 };
  const point = new T.Vector3(), normal = new T.Vector3(), nm = new T.Matrix3();
  const installed = new Set<T.MeshStandardMaterial>();
  root.traverse(node => {
    if (!(node instanceof T.Mesh) || (node.material !== leaves && node.material !== bark)) return;
    const foliage = node.material === leaves;
    const geometry = node.geometry;
    const positions = geometry.getAttribute("position"), normals = geometry.getAttribute("normal");
    if (!positions || !normals) return;
    node.updateWorldMatrix(true, false);
    nm.getNormalMatrix(node.matrixWorld);
    const light = new Uint8Array(positions.count * 3);
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(node.matrixWorld);
      normal.fromBufferAttribute(normals, i).applyNormalMatrix(nm);
      let warm = 0, cool = 0;
      for (const lamp of sources) {
        const dz = lamp.z - point.z;
        if (Math.abs(dz) >= 13) continue;
        const dx = lamp.x - point.x, dy = lamp.height - point.y;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= 169) continue;
        const b = lamp.bounds;
        if (b && (point.x < b.x0 || point.x > b.x1 || point.z < b.z0 || point.z > b.z1)) continue;
        // Downward street optics. Storefronts also scatter above their opening.
        const beam = lamp.height > 5 ? T.MathUtils.smoothstep(dy, -.45, 2.5) : .42;
        const cosine = (normal.x * dx + normal.y * dy + normal.z * dz) / Math.sqrt(d2 + .01);
        const incidence = foliage ? .52 + .48 * Math.abs(cosine) : .12 + .88 * Math.max(0, cosine);
        const power = Math.abs(lamp.output) * beam * incidence * 19 / (5 + d2) * (1 - d2 / 169) ** 2;
        if (lamp.output < 0) cool += power;
        else warm += power;
      }
      light[i * 3] = Math.round(255 * Math.min(1, warm));
      light[i * 3 + 1] = Math.round(255 * Math.min(1, cool));
      light[i * 3 + 2] = Math.round(255 * T.MathUtils.smoothstep(point.y, foliage ? 2.5 : .1, foliage ? 6.8 : 2.2));
    }
    geometry.setAttribute("streetCanopy", new T.BufferAttribute(light, 3, true));
    installed.add(node.material);
  });

  for (const material of installed) {
    const previous = material.onBeforeCompile.bind(material);
    const key = material.customProgramCacheKey();
    const foliage = material === leaves;
    material.customProgramCacheKey = () => key + (foliage ? "-canopy-v2" : "-trunk-v2");
    material.onBeforeCompile = (shader, renderer) => {
      previous(shader, renderer);
      shader.uniforms.uCanopyNight = night;
      shader.vertexShader = "attribute vec3 streetCanopy; varying vec3 vCanopy;\n" +
        shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
          vCanopy = streetCanopy;`);
      shader.fragmentShader = "uniform float uCanopyNight; varying vec3 vCanopy;\n" +
        shader.fragmentShader.replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
          reflectedLight.indirectDiffuse *= mix(.61, 1., vCanopy.b);
          ${foliage ? `
          #if NUM_DIR_LIGHTS > 0
            // At shallow angles the edge of a leaf card otherwise turns
            // into a thin specular line across several individual blades.
            float rim = 1.-smoothstep(.035,.29,abs(dot(normal,normalize(vViewPosition))));
            reflectedLight.indirectSpecular *= 1.-.82*rim;
            reflectedLight.directSpecular *= 1.-.66*rim;
            float thin = max(0., dot(-normal, directionalLights[0].direction));
            // Light transmits through the blade even on the shaded side.
            // Keep the forward lobe on the leaf silhouette, away from bark.
            float facingSun = dot(-normalize(vViewPosition), directionalLights[0].direction);
            float forward = smoothstep(.5,.993,facingSun);
            vec3 scatter = mix(vec3(.114,.142,.039),vec3(.35,.322,.086),forward);
            reflectedLight.indirectDiffuse += diffuseColor.rgb * directionalLights[0].color *
              scatter * (.085 + .915 * thin) * mix(.35,1.,vCanopy.b);
            reflectedLight.directDiffuse *= mix(.68,1.,vCanopy.b);
          #endif` : ""}
          vec3 lamp = vec3(1.,.58,.31) * vCanopy.r + vec3(.68,.83,1.) * vCanopy.g;
          reflectedLight.indirectDiffuse += diffuseColor.rgb * lamp * uCanopyNight;
        `);
      if (foliage) {
        // Opaque cutouts need the original colour after the alpha test.
        // The street image was uploaded premultiplied to avoid a white fringe.
        shader.fragmentShader = shader.fragmentShader.replace("#include <alphatest_fragment>",
          `#include <alphatest_fragment>
           #ifdef USE_MAP
             diffuseColor.rgb /= max(.5, diffuseColor.a);
           #endif`);
      } else {
        // The bottom 20 cm of bark darkens gradually at the soil line.
        shader.fragmentShader = shader.fragmentShader.replace("#include <color_fragment>",
          `#include <color_fragment>
           diffuseColor.rgb *= mix(vec3(.49,.53,.43),vec3(1.),smoothstep(.004,.075,vCanopy.b));`);
      }
    };
  }
  return night;
}
