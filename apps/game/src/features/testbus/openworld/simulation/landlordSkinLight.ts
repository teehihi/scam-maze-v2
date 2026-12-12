import * as T from "three";

/** Bounded approximation of courtyard bounce, before BRDF and tone mapping.
 * The face atlas is masked in bind space to protect clothing. The separate
 * skin-only palm and arm primitives get the same fill term, not a texture tint.
 * No shadow light, additional draw call, or skin emission. */
export function isLandlordLimbMaterial(material: T.MeshStandardMaterial) {
  return material.name === "Tuan skin at hands" || material.name === "Tuấn MakeHuman anatomy transfer";
}

export function attachLandlordSkinLight(model: T.Object3D) {
  const bounce = {value: .48};
  const materials = new Set<T.MeshStandardMaterial>();
  model.traverse(node => {
    if (!(node instanceof T.SkinnedMesh)) return;
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
      if (!(material instanceof T.MeshStandardMaterial) || materials.has(material)) continue;
      const limb = isLandlordLimbMaterial(material);
      // In the hero rig only, leave accessories and the chair unmodified.
      if (!limb && (material.name !== "Material.001" || !material.map)) continue;
      materials.add(material);
      const compile = material.onBeforeCompile.bind(material);
      const cacheKey = material.customProgramCacheKey.bind(material);
      const baseKey = cacheKey();
      material.customProgramCacheKey = () => baseKey + (limb ? ":tuan-courtyard-limb-2" : ":tuan-courtyard-face-2");
      material.onBeforeCompile = (shader, renderer) => {
        compile(shader,renderer);
        shader.uniforms.tuanCourtyardBounce = bounce;
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", "#include <common>\nvarying float vTuanHead;")
          .replace("#include <begin_vertex>", `#include <begin_vertex>
            // Tuấn GLB uses a normalized, uniformly quantized bind-space body.
            vTuanHead = ${limb ? ".84" : "smoothstep(.68,.79,position.y)"};`);
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying float vTuanHead;\nuniform float tuanCourtyardBounce;")
          .replace("#include <lights_fragment_end>", `
            vec3 tuanSkin = diffuseColor.rgb;
            float tuanHue = smoothstep(.016,.070,tuanSkin.r-tuanSkin.b);
            float tuanShadow = 1.0-smoothstep(.16,.40,dot(tuanSkin,vec3(.2126,.7152,.0722)));
            // Preserve black features and vary the bounced tint gently across the lower face.
            vec3 tuanNormalWorld = inverseTransformDirection(normal,viewMatrix);
            float tuanUpBounce = .72 + .28 * clamp(.5-.5*tuanNormalWorld.y,0.0,1.0);
            irradiance += vec3(1.0,.95,.88) * tuanCourtyardBounce * tuanUpBounce *
              vTuanHead * tuanHue * (.39 + .61*tuanShadow);
            #include <lights_fragment_end>`);
      };
      material.needsUpdate = true;
    }
  });
  return (night: number, rain: number) => {
    bounce.value = T.MathUtils.lerp(.86, .063, T.MathUtils.clamp(night,0,1))
      * T.MathUtils.lerp(1, .77, T.MathUtils.clamp(rain,0,1));
  };
}
