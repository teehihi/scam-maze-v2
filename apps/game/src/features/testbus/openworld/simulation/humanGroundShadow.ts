import * as T from "three";

export interface HumanGroundLight {
  /** World-space unit vector towards the sun. */
  readonly sunDir: T.Vector3;
  readonly night: number;
  readonly timeOfDay?: number;
  readonly rain: number;
}

interface GroundContactOptions {
  width?: number;
  length?: number;
  height?: number;
  /** Market canopy/bench actors can use pure contact occlusion with no direct solar lobe. */
  sheltered?: boolean;
}

/**
 * The town's sun depth map is cached by player cell, not refreshed for an idle
 * gesture or every footstep. Keep animated bodies out of this static map and draw
 * a single local, soft shadow instead. Its daylight lobe follows the sun and
 * its contact stays with the actor even on low settings.
 */
export function attachHumanGroundShadow(
  actor: T.Object3D,
  options: GroundContactOptions = {},
) {
  const halfExtent = options.sheltered ? .62 : 1.35;
  const uniforms = {
    uExtent: { value: halfExtent },
    uContactSize: { value: new T.Vector2((options.width ?? .72) / 2, (options.length ?? .54) / 2) },
    uAway: { value: new T.Vector2(0, 1) },
    uReach: { value: .2 },
    uSunWeight: { value: 0 },
    uFade: { value: 1 },
  };
  const surface = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    vertexShader: `
      varying vec2 vGround;
      uniform float uExtent;
      void main() {
        vGround = (uv - 0.5) * (2.0 * uExtent);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vGround;
      uniform vec2 uContactSize;
      uniform vec2 uAway;
      uniform float uReach;
      uniform float uSunWeight;
      uniform float uFade;
      void main() {
        float contact = 1.0 - smoothstep(0.05, 1.0, length(vGround / uContactSize));
        float along = dot(vGround, uAway);
        float side = dot(vGround, vec2(-uAway.y, uAway.x));
        vec2 profile = vec2((along - uReach * 0.53) / (uReach * 0.64 + 0.10), side / 0.23);
        float penumbra = 1.0 - smoothstep(0.12, 1.0, length(profile));
        float alpha = uFade * (contact * 0.34 + penumbra * uSunWeight * (1.0 - contact * 0.45));
        gl_FragColor = vec4(0.026, 0.028, 0.038, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
  const geometry = new T.PlaneGeometry(halfExtent * 2, halfExtent * 2).rotateX(-Math.PI / 2);
  const patch = new T.Mesh(geometry, surface);
  patch.name = "saigon-human-ground-shadow";
  patch.position.y = options.height ?? .012;
  patch.renderOrder = 1;
  actor.add(patch);

  return {
    patch,
    dispose() {
      patch.removeFromParent();
      geometry.dispose();
      surface.dispose();
    },
    update(cameraDistance: number, light?: HumanGroundLight) {
      uniforms.uFade.value = 1 - T.MathUtils.smoothstep(cameraDistance, 20, 31);
      patch.visible = uniforms.uFade.value > 0;
      uniforms.uSunWeight.value = 0;
      if (!patch.visible || !light || options.sheltered) return;
      const horizontal = Math.hypot(light.sunDir.x, light.sunDir.z);
      if (horizontal < 1e-4 || light.sunDir.y <= 0) return;
      // All current actors turn around Y under unrotated district groups.
      const yaw = actor.rotation.y;
      const sin = Math.sin(yaw), cos = Math.cos(yaw);
      const vx = -light.sunDir.x / horizontal, vz = -light.sunDir.z / horizontal;
      // PlaneGeometry rotated -π/2 maps increasing UV Y to negative world Z.
      uniforms.uAway.value.set(vx * cos - vz * sin, -(vx * sin + vz * cos));
      uniforms.uReach.value = T.MathUtils.clamp(horizontal / Math.max(.22, light.sunDir.y) * .46, .13, .95);
      uniforms.uSunWeight.value = .28 * (1 - light.night) * (1 - light.rain * .78) *
        T.MathUtils.smoothstep(light.sunDir.y, .02, .12);
    },
  };
}
