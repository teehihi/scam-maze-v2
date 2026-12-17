/** Four depth neighbours in the existing HDR output pass. Keep the apartment's
 * short-range kernel and leave hosts which own their own composer alone. */
export const contactVisibilityGLSL = /* glsl */ `
  float contactVisibility(bool street) {
    float centre = texture(tDepth, vUv).r;
    // Projected depth, unlike eye distance, is affine across a planar wall
    // or road. Derivatives must be evaluated before the per-pixel early out.
    vec2 slope = vec2(dFdx(centre), dFdy(centre));
    float span = uClip.y - uClip.x;
    float product = uClip.x * uClip.y;
    float eye = product / (uClip.y - centre * span);
    if (eye >= 145.0 || uAoStrength <= 0.01) return 1.0;

    float fineRadius = clamp(98.0 / max(0.15, eye), 2.0, 10.0);
    float wideRadius = clamp(280.0 / max(0.35, eye), 6.0, 22.0);
    vec2 size = vec2(textureSize(tDepth, 0));
    vec2 pixel = floor(vUv * size);
    float pattern = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .005837))));
    // Opposite taps at each scale. Rotate the pair over a half circle so a
    // kerb is not shaded differently depending on which way it is approached.
    float angle = pattern * (street ? 3.14159265 : 1.5708);
    float occ = 0.0;
    for (int i = 0; i < 4; i++) {
      float a = angle + float(i) * 1.5708;
      bool fine = street ? (i == 0 || i == 2) : (i < 2 || uIndoors > 0.5);
      vec2 direction = vec2(cos(a), sin(a));
      float radius = fine ? fineRadius : wideRadius;
      vec2 stepPx = direction * radius;
      float depth;
      if (street) {
        // The tangent and lookup must use the same pixel centre even along
        // the screen boundary. The depth texture uses nearest filtering.
        vec2 tap = clamp(pixel + floor(stepPx + 0.5), vec2(0.0), size - 1.0);
        stepPx = tap - pixel;
        depth = texelFetch(tDepth, ivec2(tap), 0).r;
      } else {
        // Preserve the original multiplication order at half-texel ties.
        depth = texture(tDepth, clamp(vUv + uPixel * direction * radius, 0.0, 1.0)).r;
      }
      float other = product / (uClip.y - depth * span);
      float gap = eye - other;
      float relief = gap;
      if (street) {
        // Only subtract the portion explained by the receiving surface.
        // Allow one depth24 step per differenced pixel, then convert the
        // residual to metres. Keep the actual gap for rejecting distant taps.
        float bias = (1.0 + abs(stepPx.x) + abs(stepPx.y)) * 5.96046448e-8;
        float excess = centre - depth + min(dot(slope, stepPx), 0.0) - bias;
        relief = excess * (eye * other * span / product);
      }
      float reach = fine ? 0.85 : 3.8;
      occ += smoothstep(0.025, 0.18, relief) * (1.0 - smoothstep(reach * 0.35, reach, gap));
    }
    float fade = 1.0 - smoothstep(80.0, 145.0, eye);
    return 1.0 - uAoStrength * fade * clamp(occ * 0.28, 0.0, 0.85);
  }
`;
