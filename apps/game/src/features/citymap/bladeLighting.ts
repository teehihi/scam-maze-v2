/** Shared thin-leaf response. Openness is the local fraction of available skylight. */
export function bladeLighting(openness: string, light = "1.") {
  return /* glsl */ `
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
        scatter * ${light} * (.085 + .915 * thin) * mix(.35,1.,${openness});
      reflectedLight.directDiffuse *= mix(.68,1.,${openness});
    #endif
  `;
}
