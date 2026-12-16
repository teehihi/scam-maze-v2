import * as THREE from "three";
import { createSaigonHorizon, districtHorizonShader } from "./saigonHorizon";
import { weatherSample } from "../testbus/openworld/world/saigonClimate";
import type { AtmosphereState } from "../testbus/openworld/world/AtmosphereSystem";
import { createSaigonCloudField } from "./saigonSkyWeather";
import { createSaigonSkyColorLut, skyColorShader } from "./saigonSkyColor";

export const SAIGON_DAY_SKY_URL = "/assets/saigon/textures/hcm-day-sky-photographic.webp";
/** Layer altitudes and horizontal winds in scene meters, using real elapsed seconds. */
export const SAIGON_FAR_CLOUD_HEIGHT_M = 2150;
export const SAIGON_NEAR_CLOUD_HEIGHT_M = 740;
const AZIMUTH_OVERLAP = .105;

/** A soft local sky grade for the illuminated Sông Xanh district, never the whole city. */
export function songXanhNightSkyWeight(x:number,z:number) {
  const distance=Math.hypot((x-198.4)*.99,(z-87.1)*.83);
  return 1-THREE.MathUtils.smoothstep(distance,31,115);
}

const photoSkySampler = /* glsl */ `
  uniform float uTime;
  uniform sampler2D uSaigonDaySky;
  uniform float uSaigonDaySkyReady;
  uniform float uSaigonSkyHeight;
  uniform float uSongXanhNightSky;
  uniform sampler2D uCloudField;

  // Clear-sky colors sampled from open blue patches of the approved reference.
  // They vary by altitude only, so blowing clouds cannot drag the blue gradient.
  vec3 saigonClearBlue(float height) {
    vec3 humidHorizon = vec3(0.480, 0.602, 0.740);
    vec3 openBlue = vec3(0.289, 0.455, 0.655);
    vec3 overhead = vec3(0.206, 0.350, 0.536);
    if (height < 0.50) return mix(humidHorizon, openBlue, height * 2.0);
    return mix(openBlue, overhead, (height - 0.50) * 2.0);
  }

  // Separate the photo's luminance and color detail from the open blue. Matte feathering
  // keeps wispy edges and the gray undersides, without carrying rectangular blue patches.
  vec4 saigonCloudMatte(float x, float v, float nearLayer) {
    vec3 reference = texture2D(uSaigonDaySky, vec2(x, v)).rgb;
    vec3 clear = saigonClearBlue(v);
    float relativeBlue = clamp((reference.b - reference.r) / max(0.12, reference.b), 0.0, 1.0);
    float openBlue = (clear.b - clear.r) / clear.b;
    float opacity = 1.0 - smoothstep(openBlue * 0.37, openBlue * 0.86, relativeBlue);
    // The large upper-left mass and a few large puffs belong closer than the low wisps.
    float mainMass = (1.0 - smoothstep(0.12, 0.30, abs(x - 0.10))) * smoothstep(0.40, 0.71, v);
    float separatePuffs = (1.0 - smoothstep(0.04, 0.23, abs(x - 0.77)))
      * smoothstep(0.39, 0.61, v) * (1.0 - smoothstep(0.69, 0.94, v));
    float closer = max(mainMass, 0.53 * separatePuffs);
    float part = opacity * mix(1.0 - closer, closer, nearLayer);
    return vec4((reference - clear) * part, part);
  }

  vec4 sampleSaigonCloudLayer(float azimuth, float v, float nearLayer) {
    const float overlap = ${AZIMUTH_OVERLAP};
    const float period = 1.0 - overlap;
    float x = fract(azimuth) * period;
    vec4 incoming = saigonCloudMatte(x, v, nearLayer);
    if (x >= overlap) return incoming;
    vec4 outgoing = saigonCloudMatte(x + period, v, nearLayer);
    return mix(outgoing, incoming, smoothstep(0.0, overlap, x));
  }

  // Intersect the camera ray with a horizontal cloud layer, then trace the sampled
  // point back against that layer's wind. Clouds pass across the sky in world space;
  // the panorama is only a lookup for appearance, not a rotating coordinate system.
  vec2 saigonWindProjectedCloudUV(vec3 direction, float height, vec2 wind, float elapsed, float shearMeters, out vec4 deck) {
    vec2 point = direction.xz * (height / max(direction.y, 0.002));
    // Bound displacement on the finite photographic plate. The tiled
    // thickness field above keeps traveling indefinitely in world space.
    vec2 advected = point - wind * elapsed + cameraPosition.xz;
    advected = point + 530.0 * sin((advected - point) / 530.0);
    vec2 flowPhase = advected / 410.0;
    // Gentle horizontal shear in the field, not an oscillation of the whole cloud bank.
    advected += shearMeters * (
      sin(flowPhase.yx * vec2(1.29, 0.91) + uTime * vec2(0.017, -0.023))
      - sin(flowPhase.yx * vec2(1.29, 0.91)));
    // Small billows travel with their parent cloud at both altitudes.
    // Bend the boundary in the layer plane before converting to azimuth.
    // The repeating texture has mips for the long slant paths near the horizon.
    deck.xy = advected / (height * .42);
    float knuckle = texture2D(uCloudField, deck.xy).r - .5;
    float curl = texture2D(uCloudField, deck.yx * 3.81 + knuckle * .18).r - .5;
    deck.zw = vec2(knuckle, curl);
    float offing = smoothstep(.079, .35, direction.y) * (1. - smoothstep(.88, .997, direction.y));
    advected += height * offing * vec2(.084 * knuckle + .033 * curl, .073 * curl - .069 * knuckle);
    vec3 sampleDirection = normalize(vec3(advected.x, height, advected.y));
    float u = atan(sampleDirection.z, sampleDirection.x + 1e-6) / 6.2831853 + 0.43;
    float v = 0.035 + 0.93 * asin(clamp(sampleDirection.y, 0.0, 1.0)) / 1.5707963;
    return vec2(u, v);
  }

  // A local difference in optical thickness between the underside and
  // a short distance towards the sun. Use the actual matte for coverage so
  // blue sky stays untextured as the cloud passes over the observer.
  float saigonCloudRelief(vec4 deck, vec3 sun) {
    vec2 slope = sun.xz / max(.29, sun.y);
    float lit = texture2D(uCloudField, deck.xy + slope * .033).r - .5;
    return clamp((deck.z - lit) * .20 - deck.w * .041, -.086, .11);
  }
`;

const saigonSkyShader = /* glsl */ `
  uniform vec3 uSunDir, uSaigonHorizon;
  uniform float uNight, uRain, uCloudCover, uLightning;
  uniform vec2 uCloudTravel, uCloudOffset, uWind;
  uniform float uHumidity;
  varying vec3 vDir;
  ${districtHorizonShader}

  // Project the same advecting thickness field to the low base and upper
  // flanks of the bank. The offset between them grows along a slant ray.
  vec3 saigonBank(vec3 d, vec3 sun) {
    vec2 ray = d.xz * inversesqrt(d.y * d.y + .007);
    vec2 p = (cameraPosition.xz - uCloudTravel) / 6700.0 + uCloudOffset;
    vec2 baseUV = p + ray * max(520.0, 780.0 - cameraPosition.y) / 6700.0;
    vec2 topUV = baseUV + ray * .049 - uCloudTravel * .000031;
    float base = texture2D(uCloudField, baseUV).r;
    float tower = texture2D(uCloudField, topUV).r;
    float detail = texture2D(uCloudField, baseUV * 3.77 + tower * .04).r;
    float source = mix(base, tower, .28) + .25 * (detail - .5);
    // A squall can occupy just the upwind part of the horizon. Under the
    // storm core even the downwind breaks are filled by a veil of rain.
    float front = dot(-uWind, d.xz);
    float cover = uCloudCover + .145 * front * (1.0 - uRain);
    float water = smoothstep(.91, 1.25, source + cover * .81);
    float opticalDepth = 3.6 * water + uRain * (1.18 + .9 * source);
    float towardSun = texture2D(uCloudField, baseUV + sun.xz * .044).r;
    float shade = smoothstep(.73, 1.45, towardSun + cover * .72);
    return vec3(1.0 - exp(-opticalDepth), shade, source);
  }

  void main() {
    vec3 d = normalize(vDir);
    float h = max(d.y, 0.0);
    vec3 sun = normalize(uSunDir);
    float cosine = clamp(dot(d, sun), -1.0, 1.0);
    float daylight = 1.0 - uNight;
    float heat = smoothstep(.15, .7, sun.y);
    float warm = 1.0 - smoothstep(.01, .31, abs(sun.y));
    float twilight = warm * smoothstep(-.19, -.025, sun.y);
    float sunset = twilight * (1.0 - .85 * uRain);
    float sunsetSide = pow(max(cosine, 0.0), 3.0);
    float humidity = smoothstep(.48, .94, uHumidity);
    float heightView = smoothstep(20.0, 80.0, uSaigonSkyHeight);
    float hazeStart = mix(-.02, -.22, heightView);
    float airPath = inversesqrt(h * h + .0036);
    // Short wavelengths scatter away from the horizon. Humid haze softens
    // the horizon and increases the forward lobe near the sun.
    float aerial = 1.0 - exp(-(.032 + .031 * humidity + .064 * uRain) * airPath);
    vec3 zenith = mix(vec3(.18,.36,.59), vec3(.155,.365,.68), heat);
    vec3 open = mix(zenith, vec3(.69,.78,.86), pow(1.0-h, 2.25));
    open += vec3(.096,.074,.04) * cosine * cosine * (1.0 - h);
    vec3 dusk = mix(vec3(.60,.49,.49), vec3(1.0,.65,.35), sunsetSide);
    open = mix(open, dusk, sunset * exp(-h * 3.7));
    float glow = exp(-h * 4.7) * (.65 + .35 * humidity);
    vec3 nightSky = vec3(.018,.035,.072) + vec3(.116,.092,.083) * glow;
    nightSky += vec3(.097,.144,.22) * twilight;
    vec3 col = mix(open, nightSky, uNight);

    // Recover the real cloud edges and fine detail from the supplied plate,
    // keeping the same base color through the direct, AgX and ACES paths.
    float photoDay = (1.0 - smoothstep(0.09, 0.4, uNight))
      * smoothstep(0.12, 0.42, uSunDir.y)
      * (1.0 - smoothstep(0.0, 0.17, uRain))
      * (1.0 - smoothstep(0.44, 0.68, uCloudCover));
    float photoOpacity = 0.0;
    if (uSaigonDaySkyReady > .5 && d.y > hazeStart && uRain < .95) {
      float panoV = .035 + .93 * asin(h) / 1.5707963;
      vec4 farDeck, nearDeck;
      vec2 farUV = saigonWindProjectedCloudUV(d, ${SAIGON_FAR_CLOUD_HEIGHT_M.toFixed(1)}, uCloudTravel, .62, 10.0, farDeck);
      vec2 nearUV = saigonWindProjectedCloudUV(d, ${SAIGON_NEAR_CLOUD_HEIGHT_M.toFixed(1)}, uCloudTravel, .46, 16.0, nearDeck);
      vec4 farCloud = sampleSaigonCloudLayer(farUV.x, farUV.y, 0.0);
      vec4 nearCloud = sampleSaigonCloudLayer(nearUV.x, nearUV.y, 1.0);
      float overhead = 1.0 - smoothstep(.982, .9999, d.y);
      float fade = smoothstep(-0.009, 0.028, d.y) * overhead * (1.0 - smoothstep(.42,.95,uRain));
      float overlapCloud = max(0.0, farCloud.a + nearCloud.a - 1.0);
      vec3 blue = saigonClearBlue(panoV);
      vec3 detail = farCloud.rgb * (1.0 - overlapCloud) + nearCloud.rgb;
      photoOpacity = min(1.0, farCloud.a + nearCloud.a) * fade;
      float clearPatch = 1.0 - smoothstep(.10, .70, photoOpacity);
      float midday = smoothstep(.58, .86, sun.y);
      vec3 grade = vec3(-.083, -.045, .012) * smoothstep(.043, .3, h) * clearPatch * midday;
      float surface = farCloud.a * (1. - overlapCloud) * saigonCloudRelief(farDeck, sun)
        + nearCloud.a * saigonCloudRelief(nearDeck, sun);
      float edge = 4. * photoOpacity * (1. - photoOpacity);
      float silverEdge = (.022 + .076 * sunsetSide) * edge;
      float shade = surface * smoothstep(.07,.31,h) * fade;
      vec3 photo = blue + grade + detail * fade + vec3(1.,.941,.814) * (silverEdge + shade);
      // Relight the cloud plate at twilight and after dark.
      vec3 accent = mix(vec3(.62,.68,.72), vec3(1.,.68,.41), sunset);
      col += accent * dot(detail, saigonSkyLuma) * fade * (.14 + .63 * daylight);
      col = mix(col, photo, photoDay * .8);
    }

    // Convective towers on the horizon. Trace the upper contour from a
    // distant cylinder, then tuck the low shelf in front of it. A circular
    // address avoids an azimuth seam or a discontinuity at 360 degrees.
    float front = dot(-uWind, d.xz);
    float lift = smoothstep(.28, .82, uCloudCover + .2 * front);
    if (lift > 0.0 && h < .76) {
      vec2 around = d.xz * inversesqrt(max(.1, dot(d.xz, d.xz)));
      vec2 rim = around * .57 + uCloudOffset + (cameraPosition.xz - uCloudTravel) * .00008;
      float convection = texture2D(uCloudField, rim).r;
      vec2 face = rim * 2.32 + around * h * 1.24;
      float billow = texture2D(uCloudField, face).r;
      float edge = .12 + .48 * smoothstep(.35, .92, convection) * lift + .23 * (billow - .5);
      float body = smoothstep(-.036, .045, edge - h) * smoothstep(.008, .115, h);
      float top = smoothstep(.13, .61, h) * .47 + .42 * billow + .25 * sunsetSide;
      vec3 tower = mix(vec3(.44,.53,.64), vec3(1.05,1.04,1.), top);
      tower = mix(tower, dusk, sunset * .82);
      tower = mix(tower, vec3(.106,.118,.153), uNight);
      col = mix(col, tower, body * lift);
      photoOpacity = max(photoOpacity, body * lift);
    }

    vec3 bank = saigonBank(d, sun);
    float wetSky = smoothstep(.4, .91, uCloudCover);
    float cloudAlpha = bank.x * smoothstep(.004, .126, h);
    float opticalShade = clamp(bank.y * .47 + bank.z * .48 + uRain * .15, 0.0, 1.0);
    vec3 cloud = mix(vec3(.988,.987,.965), vec3(.354,.414,.495), opticalShade);
    cloud *= 1.0 - .18 * uRain;
    cloud = mix(cloud, dusk, sunset * (.38 + .44 * sunsetSide));
    vec3 nightCloud = vec3(.078,.088,.124) + glow * vec3(.143,.093,.06);
    nightCloud *= 1.25 - .36 * bank.z;
    cloud = mix(cloud, nightCloud, uNight);
    float silver = (1.0 - bank.y) * (1.0 - bank.x * .76) * daylight;
    cloud += vec3(.57,.48,.35) * silver * (.28 + sunsetSide);
    cloud += vec3(.45,.54,.65) * uLightning * (.44 + .6 * bank.z);
    col = mix(col, cloud, cloudAlpha);
    col = mix(col, uSaigonHorizon, aerial * .65);
    col += vec3(.14,.19,.23) * uLightning * (.36 + .64 * cloudAlpha);

    // Angular diameters of the solar and lunar discs are about half a
    // degree. Filter over the pixel footprint, including reflected cameras.
    float footprint = max(.00015, length(fwidth(d)) * .4);
    float sunDistance = length(d - sun);
    float disc = 1.0 - smoothstep(.00465 - footprint, .00465 + footprint, sunDistance);
    float visible = (1.0 - photoOpacity * .94) * (1.0 - cloudAlpha) * (1.0 - wetSky * .82);
    float direct = visible * smoothstep(-.01, .035, sun.y);
    vec3 beam = mix(vec3(1.0,.56,.24), vec3(1.0,.964,.875), smoothstep(.02,.29,sun.y));
    float mie = .013 / (.022 + max(0.0, 1.0 - cosine) * 6.7);

    // Broad forward scattering around the physical sun direction. No
    // screen anchor. Opaque surfaces cut this lobe out just like the disc.
    float amber = 1. - smoothstep(.44, .95, sun.y);
    float lowBeam = direct * smoothstep(.04, .27, sun.y) * (1. - smoothstep(.36, .91, uCloudCover));
    float aura = pow(max(0., cosine), 6.) * (.154 + .384 * amber + .18 * humidity);
    aura += 1.03 * exp(-15. * (1. - cosine)) * (1. - uRain);
    // Reserve the top of the display range for the resolved solar disc.
    // Use the remaining headroom in each channel for the forward lobe.
    // This retains the shape of passing clouds even beside the sun.
    float opticalPath = lowBeam * aura + mie * direct * (1.2 + .97 * humidity);
    vec3 daylightBeam = mix(vec3(1., .987, .962), vec3(1., .943, .816), amber);
    vec3 tint = mix(beam, daylightBeam, smoothstep(.1, .31, sun.y));
    col += max(vec3(0.), tint - col) * (1. - exp(-opticalPath * vec3(1.33, 1.12, .91)));
    // A small circumsolar halo falls off over a few degrees. Keep the
    // hot core distinct from broad warm scattering along a humid path.
    float halo = lowBeam * (.66 + .28 * humidity) * exp(-24. * sunDistance);
    col += max(vec3(0.), vec3(1., .998, .975) - col) * halo;
    col += beam * disc * direct * 1.6;
    float moon = 1.0 - smoothstep(.0045 - footprint, .0045 + footprint, length(d + sun));
    col += vec3(.78,.865,1.0) * (moon + .14 * exp(-230.0 * (1.0 + cosine))) * uNight * visible;
    float district = uSongXanhNightSky * uNight * (1.0 - .78 * uRain);
    col += vec3(.006,.034,.067) * district * exp(-h * 2.2);
    // Match the far-field fog color at zero elevation, including in the
    // view down from an upper floor. The ground hemisphere is never blue.
    // Edge-on paths across the urban boundary layer remain bright above
    // the roofline. The visible sky carries both airlight and the vault
    // beyond it, while distant geometry tends towards airlight alone.
    float activeAir = daylight * smoothstep(.025, .32, sun.y) * (1. - .88 * uRain);
    vec3 airLight = uSaigonHorizon + activeAir * vec3(.105, .088, .066);
    float airTop = .08 + activeAir * (.19 + .08 * humidity);
    col = mix(airLight, col, smoothstep(hazeStart, airTop, d.y));
    col = mix(col, mix(vec3(.38,.368,.34),vec3(.072,.068,.081),uNight),
      1.0 - smoothstep(hazeStart - .32, hazeStart, d.y));
    col = districtHorizon(col, d, footprint, humidity, sunset * sunsetSide);
    col = clamp(col, 0.0, 1.0);
    if (uSaigonSkyPresentation > 1.5) col = saigonChapterSkyInput(col);
    else if (uSaigonSkyPresentation > .5) col = saigonPreviewSkyInput(col);
    gl_FragColor = vec4(col, 1.0);
  }
`;

/** Only dress the visible Saigon dome. The original atmosphere, PMREM and night uniforms
 * remain owned by the shared engine, and /testbus never installs this texture. */
export function installSaigonDaySky(
  skyMesh: THREE.Mesh,
  loader = new THREE.TextureLoader(),
  presentation: "preview" | "chapter" = "preview",
  state?: AtmosphereState,
  chapterExposure?: () => number,
): () => void {
  const original = skyMesh.material;
  if (!(original instanceof THREE.ShaderMaterial)) return () => {};
  const output = "gl_FragColor = vec4(col, 1.0);";
  if (!original.fragmentShader.includes(output)) return () => {};

  const sky = original.clone();
  // Let opaque street depth reject hidden cloud fragments. The last
  // opaque draw still precedes rain, windows, shafts and other transparency.
  // Always place the dome at the far plane, including for distant roofs
  // beyond the nominal sphere radius and for reflected views.
  const previousOrder = skyMesh.renderOrder;
  skyMesh.renderOrder = 10000;
  sky.depthTest = true;
  sky.depthWrite = false;
  sky.vertexShader = /* glsl */ `
    varying vec3 vDir;
    void main(){
      vDir = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      #ifdef USE_REVERSEDEPTHBUF
        gl_Position.z = 0.;
      #else
        gl_Position.z = gl_Position.w;
      #endif
    }
  `;
  const ready = { value: 0 };
  const colorLut = createSaigonSkyColorLut();
  const field = createSaigonCloudField();
  const wind = new THREE.Vector2();
  const travel = new THREE.Vector2();
  const offset = new THREE.Vector2();
  const horizon = new THREE.Color(0xcbe0eb);
  const humidity = { value: .72 };
  let lastTime = 0;
  const mode = { value: 0 };
  const height = { value: 0 };
  const exposure = { value: 1 };
  const nightGrade = { value: 0 };
  let disposed = false;
  const image = loader.load(SAIGON_DAY_SKY_URL, () => {
    if (!disposed) ready.value = 1;
  }, undefined, () => { ready.value = 0; });
  // The original dome writes display colour directly; keep the baked photographic values.
  image.colorSpace = THREE.NoColorSpace;
  image.wrapS = THREE.ClampToEdgeWrapping;
  // Avoid inaccurate mip derivatives where yaw wraps across 0/360°.
  image.generateMipmaps = false;
  image.minFilter = THREE.LinearFilter;
  const districts = createSaigonHorizon();
  sky.uniforms = {
    ...districts,
    ...original.uniforms, // retain references to live sun, weather and night states
    uCloudField: { value: field }, uCloudTravel: { value: travel }, uCloudOffset: { value: offset },
    uWind: { value: wind }, uHumidity: humidity, uSaigonHorizon: { value: horizon },
    uSaigonDaySky: { value: image }, uSaigonDaySkyReady: ready, uSaigonSkyHeight: height, uSongXanhNightSky:nightGrade,
    uSaigonSkyColorLut: { value: colorLut }, uSaigonSkyPresentation: mode, uSaigonSkyExposure: exposure,
  };
  sky.fragmentShader = photoSkySampler + skyColorShader + saigonSkyShader;
  const previousRender = skyMesh.onBeforeRender;
  skyMesh.onBeforeRender = function (renderer, scene, camera, ...args) {
    previousRender.call(this, renderer, scene, camera, ...args);
    // Integrate velocity, not elapsed time times the current gust. A second
    // draw for water reflections in this frame must not advance the field.
    const now = original.uniforms.uTime?.value ?? 0;
    const seed = state?.weatherSeed ?? 0;
    offset.set(weatherSample(seed, 0, 31), weatherSample(seed, 0, 32));
    humidity.value = state?.humidity ?? .72;
    wind.set(state?.windX ?? .91, state?.windZ ?? .41);
    if (now < lastTime) {
      lastTime = 0;
      travel.set(0, 0);
    }
    travel.addScaledVector(wind, (now - lastTime) * (2.1 + 6 * (state?.windStrength ?? .24)));
    lastTime = now;
    if (scene.fog) horizon.copy(scene.fog.color).convertLinearToSRGB();
    height.value = camera.matrixWorld.elements[13];
    nightGrade.value=songXanhNightSkyWeight(camera.matrixWorld.elements[12],camera.matrixWorld.elements[14]);
    const target = renderer.getRenderTarget();
    // Offscreen reflections / direct software rendering don't run the full-screen color grade.
    const gameplayPass = target?.texture.type === THREE.HalfFloatType && target.depthTexture !== null;
    mode.value = gameplayPass ? presentation === "chapter" ? 2 : 1 : 0;
    // Chapter 1 already normalizes the backdrop exposure against the room's camera.
    exposure.value = Math.max(.05, presentation === "chapter" ? (chapterExposure?.() ?? 1.26) : renderer.toneMappingExposure);
  };
  skyMesh.material = sky;

  return () => {
    disposed = true;
    if (skyMesh.material === sky) {
      skyMesh.material = original;
      skyMesh.renderOrder = previousOrder;
      skyMesh.onBeforeRender = previousRender;
    }
    districts.uSkyDistricts.value.dispose();
    field.dispose();
    colorLut.dispose();
    sky.dispose();
    image.dispose();
  };
}
