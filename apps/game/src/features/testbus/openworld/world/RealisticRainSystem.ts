import { IMPACT_SPAN, RainImpacts } from "./rainImpacts";
import { releaseGroundShelter, setGroundCanopy, setGroundShelter } from "./groundShelter";
import { RainRunoff, eaveOutlets, streetRainRoofs } from "./rainRunoff";
import { localWind } from "./windShelter";
import { windField } from "./windField";
import * as T from "three";
import { ROOM_ANCHOR } from "./boardingHouse";
import { ROOM } from "../room/apartment";
import { KhuphoRain } from "./KhuphoRain";
import { MARKET_RAIN_ROOF_LIMIT, marketRoofPitch, underVendorCanopy, withMarketRainMask, type MarketRainRoof, type VendorCanopyRainCover } from "./binhTayRainShelter";
import { SAIGON_COFFEE_SHELTER } from "./saigonCoffeeSite";

import { CityRainShelterField, type FlatRainCover } from "./cityRainShelterField";

export class RealisticRainSystem {
  private cityCover?: CityRainShelterField;
  private vendorCover?: VendorCanopyRainCover;
  private readonly runoff: RainRunoff;
  private readonly drift = new T.Vector2();
  private lastTime = -1;
  private readonly expansion: boolean;
  private canopies: readonly FlatRainCover[] = [];
  private markets: FlatRainCover[] = [];
  localWindRatio = 1;
  shelter = 0;
  roofSurface: NonNullable<FlatRainCover["surface"]> | "open" = "open";
  private root = new T.Group();
  private streaks: KhuphoRain;
  private readonly windVec = new T.Vector2();
  readonly impacts: RainImpacts;
  private splashMesh: T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial>;
  private splashMat: T.ShaderMaterial;
  private mistMesh: T.Mesh;
  private mistMat: T.ShaderMaterial;
  private readonly marketRoofUniforms = {
    uRiceCanopy: { value: new T.Vector4() },
    uRiceCanopyRise: { value: 0 },
    uMarketRoofBounds: { value: new T.Vector4() },
    uMarketRoofRects: { value: Array.from({ length: MARKET_RAIN_ROOF_LIMIT }, () => new T.Vector4()) },
    uMarketRoofEaves: { value: new Float32Array(MARKET_RAIN_ROOF_LIMIT) },
    uMarketRoofCount: { value: 0 },
    uMarketRoofPitch: { value: Array.from({ length: MARKET_RAIN_ROOF_LIMIT }, () => new T.Vector3()) },
    uCityRainCover: { value: null as T.DataTexture | null },
    uCityRainCoverBounds: { value: new T.Vector4() },
    uCityRainCoverLive: { value: false },
  };

  constructor(scene: T.Scene, software: boolean, cityExpansion = false) {
    this.root.name = "AAARealisticRainSystem";
    scene.add(this.root);
    this.expansion = cityExpansion;
    this.runoff = new RainRunoff(software);
    this.root.add(this.runoff.object);

    const roomMin = new T.Vector3(ROOM_ANCHOR.x + ROOM.x0 - 0.35, ROOM_ANCHOR.y - 0.2, ROOM_ANCHOR.z + ROOM.z0 - 0.35);
    const roomMax = new T.Vector3(ROOM_ANCHOR.x + ROOM.x1 + 0.35, ROOM_ANCHOR.y + 3.4, ROOM_ANCHOR.z + ROOM.z1 + 0.35);

    const roof = SAIGON_COFFEE_SHELTER;
    const coffeeRoof = cityExpansion ? {
      min: new T.Vector3(roof.x0, 0, roof.z0), max: new T.Vector3(roof.x1, roof.y, roof.z1),
    } : undefined;

    // 1. KHUPHO RAIN STREAKS (1 DRAW CALL, see KhuphoRain.ts)
    this.streaks = new KhuphoRain(software ? 3600 : 7200, roomMin, roomMax, coffeeRoof);
    this.root.add(this.streaks.object);
    const baseQuad = new T.PlaneGeometry(1, 1);
    let rng = 20260711;
    const rand = () => {
      rng = (rng * 1664525 + 1013904223) >>> 0;
      return rng / 4294967296;
    };

    // =========================================================================
    // 2. DELICATE REALISTIC MICRO-SPLASH MIST & HAIRLINE RIPPLES (1 DRAW CALL!)
    // =========================================================================
    const splashCount = software ? 320 : 750;
    const splashGeo = new T.InstancedBufferGeometry();
    // Each impact shares its lifetime, floor and shelter query between a
    // camera-facing spray and a horizontal wave. One instanced draw.
    const positions = baseQuad.getAttribute("position").array;
    const uv = baseQuad.getAttribute("uv").array;
    splashGeo.setIndex([0,2,1, 2,3,1, 4,6,5, 6,7,5]);
    splashGeo.setAttribute("position",new T.Float32BufferAttribute([...positions,...positions],3));
    splashGeo.setAttribute("uv",new T.Float32BufferAttribute([...uv,...uv],2));
    splashGeo.instanceCount = splashCount;

    this.impacts = new RainImpacts(splashCount, rand);
    splashGeo.setAttribute("aSpOff", this.impacts.point);
    splashGeo.setAttribute("aSpSeed", this.impacts.seed);
    splashGeo.boundingSphere = new T.Sphere(new T.Vector3(), 10000);

    this.splashMat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.NormalBlending,
      side: T.DoubleSide,
      forceSinglePass: true,
      uniforms: {
        uTime: { value: 0 },
        uCamPos: { value: new T.Vector3() },
        uRain: { value: 0.4 },
        uNight: { value: 0.9 },
        uArea: { value: IMPACT_SPAN },
        uFilm: { value: 0 },
      },
      vertexShader: /* glsl */ `
        attribute vec4 aSpOff;
        attribute vec2 aSpSeed;

        uniform float uTime, uRain, uArea;
        uniform vec3 uCamPos;

        varying vec2 vUv;
        varying float vLife;
        varying float vAlpha;
        varying float vSheet;
        uniform float uFilm;

        void main() {
          vSheet = step(4., float(gl_VertexID));
          vUv = uv;
          if (aSpOff.w < -900. || aSpSeed.y > uRain * 1.05) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            vAlpha = 0.0;
            vLife = 1.0;
            return;
          }

          float cycle = uTime * aSpOff.z + aSpSeed.x * 19.3;
          float life = fract(cycle);
          vLife = life;
          vec2 xz = aSpOff.xy;
          vec3 center = vec3(xz.x, aSpOff.w + .025 + life * .032, xz.y);
          vec3 toCam = normalize(cameraPosition - center);
          vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toCam));
          float w = 0.045 + life * 0.055;
          float h = (0.04 + sin(life * 3.14159) * 0.055);

          vec3 worldPos = center + right * (position.x * w) + vec3(0.0, position.y * h, 0.0);

          float dist = length(cameraPosition.xz - xz);
          float nearF = smoothstep(0.25, 1.1, dist);
          float farF = 1.0 - smoothstep(5.5, uArea * 0.46, dist);
          vAlpha = nearF * farF * sin(life * 3.14159) * (0.11 + uRain * 0.20);
          if (vSheet > .5) {
            float diameter = .075 + life * (.20 + .12*aSpSeed.x);
            worldPos = vec3(xz.x,aSpOff.w+.012,xz.y) + vec3(position.x,0.,-position.y)*diameter;
            vAlpha *= uFilm*(1.-life)*(1.-smoothstep(3.,8.,dist));
          }

          gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uNight;
        varying vec2 vUv;
        varying float vLife;
        varying float vAlpha;
        varying float vSheet;

        void main() {
          if (vAlpha <= 0.002) discard;
          // Soft microscopic water spray puff (4-5 scattered sub-droplet glints fading smoothly!)
          vec2 p = vUv * 2.0 - 1.0;
          float puff = exp(-dot(p, p) * 3.2);
          float d1 = exp(-dot(p - vec2(-0.32 * vLife, 0.15 * vLife), p - vec2(-0.32 * vLife, 0.15 * vLife)) * 28.0);
          float d2 = exp(-dot(p - vec2( 0.28 * vLife, 0.22 * vLife), p - vec2( 0.28 * vLife, 0.22 * vLife)) * 28.0);
          float d3 = exp(-dot(p - vec2( 0.02, 0.35 * (1.0 - vLife)), p - vec2( 0.02, 0.35 * (1.0 - vLife))) * 32.0);
          float mask = puff * 0.42 + (d1 + d2 + d3) * 0.55;

          if (vSheet > .5) {
            // Opposing glints on the wave front with a softer trailing crest.
            float radial = length(p);
            float aa = max(.044,fwidth(radial));
            vec2 delta = abs(radial-vec2(.77,.54));
            vec2 ridges = 1.-smoothstep(vec2(0.),vec2(aa+.035),delta);
            mask = (ridges.x+.43*ridges.y)*(.23+.77*abs(p.y))*min(1.,.23/aa);
          }
          vec3 col = mix(vec3(0.78, 0.82, 0.86), vec3(0.38, 0.44, 0.54), uNight);
          gl_FragColor = vec4(col, mask * vAlpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    this.splashMesh = new T.Mesh(splashGeo, this.splashMat);
    this.splashMesh.frustumCulled = false;
    this.splashMesh.renderOrder = 9;
    this.root.add(this.splashMesh);

    // =========================================================================
    // 3. VOLUMETRIC DRIFTING MONSOON RAIN-CURTAIN HAZE (1 DRAW CALL!)
    // =========================================================================
    const mistCount = software ? 10 : 28;
    const mistGeo = new T.InstancedBufferGeometry();
    mistGeo.index = baseQuad.index;
    mistGeo.attributes.position = baseQuad.attributes.position;
    mistGeo.attributes.uv = baseQuad.attributes.uv;
    mistGeo.instanceCount = mistCount;

    const mOff = new Float32Array(mistCount * 4);
    for (let i = 0; i < mistCount; i++) {
      mOff[i * 4] = (rand() - 0.5) * 46;
      mOff[i * 4 + 1] = 2.6 + rand() * 6.0;
      mOff[i * 4 + 2] = (rand() - 0.5) * 46;
      mOff[i * 4 + 3] = rand();
    }
    mistGeo.setAttribute("aMist", new T.InstancedBufferAttribute(mOff, 4));
    mistGeo.boundingSphere = new T.Sphere(new T.Vector3(), 10000);

    this.mistMat = new T.ShaderMaterial({
      transparent: true,
      forceSinglePass: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uCamPos: { value: new T.Vector3() },
        uRain: { value: 0.4 },
        uNight: { value: 0.9 },
        uDrift: { value: this.drift },
      },
      vertexShader: /* glsl */ `
        attribute vec4 aMist;
        uniform vec2 uDrift;
        uniform float uTime, uRain;
        uniform vec3 uCamPos;
        varying vec2 vUv;
        varying float vAlpha;

        void main() {
          vUv = uv;
          float area = 46.0;
          vec2 drift = uDrift * (.72 + .20 * aMist.w) + .4 * vec2(sin(uTime*.64), cos(uTime*.71));
          vec2 origin = uCamPos.xz - vec2(area * 0.5);
          vec2 xz = origin + mod(aMist.xz + drift - origin, area);

          if (xz.x >= 16.0 && xz.x <= 28.0 && xz.y >= -20.0 && xz.y <= -12.0) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            vAlpha = 0.0;
            return;
          }

          vec3 center = vec3(xz.x, aMist.y, xz.y);
          vec3 toCam = normalize(cameraPosition - center);
          vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toCam));
          vec3 up = vec3(0.0, 1.0, 0.0);

          float sz = 8.5 + aMist.w * 6.5;
          vec3 worldPos = center + right * position.x * sz + up * position.y * (sz * 0.65);

          float dist = length(cameraPosition - center);
          float nearF = smoothstep(6.5, 13.0, dist);
          float farF = 1.0 - smoothstep(15.0, 23.0, dist);
          vAlpha = nearF * farF * smoothstep(0.25, 1.0, uRain) * 0.098;

          gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uNight;
        varying vec2 vUv;
        varying float vAlpha;
        void main() {
          if (vAlpha <= 0.001) discard;
          vec2 p = vUv * 2.0 - 1.0;
          float soft = exp(-dot(p, p) * 2.6);
          vec3 col = mix(vec3(0.72, 0.76, 0.80), vec3(0.18, 0.22, 0.30), uNight);
          gl_FragColor = vec4(col, soft * vAlpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    this.mistMesh = new T.Mesh(mistGeo, this.mistMat);
    this.mistMesh.frustumCulled = false;
    this.mistMesh.renderOrder = 8;
    this.root.add(this.mistMesh);

    this.maskMarketPass(this.streaks.object.material as T.ShaderMaterial, "q");
    this.maskMarketPass(this.splashMat, "worldPos");
    this.maskMarketPass(this.mistMat, "worldPos");
    this.setCityRainCovers([]);
    baseQuad.dispose();
  }

  private maskMarketPass(material: T.ShaderMaterial, position: "q" | "worldPos") {
    Object.assign(material.uniforms, this.marketRoofUniforms);
    Object.assign(material, withMarketRainMask(material.vertexShader, material.fragmentShader, position));
  }

  setRiceRainCover(cover?: VendorCanopyRainCover) {
    this.vendorCover = cover;
    const { uRiceCanopy, uRiceCanopyRise } = this.marketRoofUniforms;
    uRiceCanopy.value.set(cover?.x ?? 0, cover?.z ?? 0, cover?.y ?? 0, cover?.radius ?? 0);
    uRiceCanopyRise.value = cover?.rise ?? 0;
    setGroundCanopy(this.cityCover, uRiceCanopy.value, uRiceCanopyRise.value);
  }
  setMarketRainRoofs(roofs: readonly MarketRainRoof[]) {
    if (roofs.length > MARKET_RAIN_ROOF_LIMIT) throw new Error("Too many Bình Tây rain roofs");
    const { uMarketRoofBounds, uMarketRoofRects, uMarketRoofEaves, uMarketRoofCount, uMarketRoofPitch } = this.marketRoofUniforms;
    this.markets = roofs.map(({x0, x1, z0, z1, eave}) => ({x0, x1, z0, z1, roofY: eave, surface: "market"}));
    this.setCityRainCovers(this.canopies);
    uMarketRoofCount.value = roofs.length;
    if (!roofs.length) return;
    uMarketRoofBounds.value.set(Infinity, Infinity, -Infinity, -Infinity);
    roofs.forEach((roof, index) => {
      uMarketRoofRects.value[index].set(roof.x0, roof.z0, roof.x1, roof.z1);
      uMarketRoofEaves.value[index] = roof.eave;
      uMarketRoofPitch.value[index].set(...marketRoofPitch(roof));
      const bounds = uMarketRoofBounds.value;
      bounds.set(Math.min(bounds.x, roof.x0), Math.min(bounds.y, roof.z0),
        Math.max(bounds.z, roof.x1), Math.max(bounds.w, roof.z1));
    });
  }

  setStreetLighting(field?: { texture: T.DataTexture; bounds: T.Vector4 }) {
    this.streaks.setLighting(field);
  }

  /** Keep all district roofs when a late fixture becomes visible. */
  addCityRainCovers(covers: readonly FlatRainCover[]) {
    if (covers.length) this.setCityRainCovers([...this.canopies, ...covers]);
  }

  setCityRainCovers(covers: readonly FlatRainCover[]) {
    this.cityCover?.dispose();
    this.canopies = covers;
    const roofs = [...streetRainRoofs, ...this.markets, ...covers];
    const outlets = eaveOutlets(roofs);
    if (this.expansion) roofs.push({...SAIGON_COFFEE_SHELTER, roofY: SAIGON_COFFEE_SHELTER.y});
    const field = this.cityCover = new CityRainShelterField(roofs);
    setGroundShelter(field);
    this.setRiceRainCover(this.vendorCover);
    this.runoff.setOutlets(outlets.filter(p => !field.sheltered(p.x, .1, p.z)));
    this.marketRoofUniforms.uCityRainCover.value = field.texture;
    this.marketRoofUniforms.uCityRainCoverLive.value = true;
  }

  update(
    elapsed: number,
    camPos: T.Vector3,
    rainIntensity: number,
    windStrength: number,
    nightFactor: number,
    lightningFlash: number,
    windX = .8,
    windZ = .6,
    waterFilm = rainIntensity,
    sun?: T.Vector3,
  ) {
    windField.value.set(windX, windZ, windStrength);
    const dt = this.lastTime < 0 ? 0 : T.MathUtils.clamp(elapsed - this.lastTime, 0, .25);
    this.lastTime = elapsed;
    const {x, y, z} = camPos;
    const overhead = this.cityCover?.roofAbove(x, y, z);
    const vendor = this.vendorCover && underVendorCanopy(this.vendorCover, x, y, z);
    this.shelter = overhead || vendor ? 1 : 0;
    this.roofSurface = vendor ? "awning" : overhead ? overhead.surface ?? "awning" : "open";
    if (this.cityCover?.move(x, z)) {
      this.marketRoofUniforms.uCityRainCoverBounds.value.copy(this.cityCover.bounds);
      this.runoff.move(camPos);
    }
    // Keep the rain volume anchored in the world. Integrating velocity avoids the
    // streaks teleporting every time wind direction changes or the camera turns.
    const gust = Math.sin((x * windX + z * windZ) * .24 - elapsed * 1.26);
    localWind(this.windVec, x, y, z, windX, windZ);
    this.localWindRatio = this.windVec.length();
    this.windVec.multiplyScalar((.35 + windStrength * 2.65) * (1 + .21 * gust));
    this.drift.addScaledVector(this.windVec, dt);
    this.runoff.update(elapsed, rainIntensity, waterFilm, this.windVec, nightFactor);
    const active = rainIntensity > .015;
    this.root.visible = active || this.runoff.object.visible;
    this.streaks.object.visible = this.splashMesh.visible = active;
    this.mistMesh.visible = rainIntensity > .25;
    if (!active) return;
    this.streaks.update(elapsed, camPos, rainIntensity, this.windVec, nightFactor, lightningFlash, this.drift, sun);

    this.splashMesh.geometry.instanceCount = this.impacts.move(elapsed, x, z, rainIntensity);
    this.splashMat.uniforms.uTime.value = elapsed;
    this.splashMat.uniforms.uCamPos.value.copy(camPos);
    this.splashMat.uniforms.uRain.value = rainIntensity;
    this.splashMat.uniforms.uFilm.value = waterFilm;
    this.splashMat.uniforms.uNight.value = nightFactor;

    if (this.mistMesh.visible) {
      this.mistMat.uniforms.uTime.value = elapsed;
      this.mistMat.uniforms.uCamPos.value.copy(camPos);
      this.mistMat.uniforms.uRain.value = rainIntensity;
      this.mistMat.uniforms.uNight.value = nightFactor;
    }
  }

  covered(x: number, y: number, z: number) {
    return Boolean(this.vendorCover && underVendorCanopy(this.vendorCover, x, y, z)) ||
      (this.cityCover?.sheltered(x, y, z) ?? false);
  }

  diagnostics() {
    const active = this.root.visible;
    return {
      localWindRatio: this.localWindRatio, driftVelocity: this.windVec.toArray(),
      shelter: this.shelter, roofSurface: this.roofSurface, canopies: this.canopies.length, marketRoofs: this.markets.length,
      field: this.cityCover?.bounds.toArray(),
      streaks: active && this.streaks.object.visible ? this.streaks.object.geometry.drawRange.count / 2 : 0,
      outlets: active && this.runoff.object.visible ? this.runoff.object.geometry.drawRange.count / 12 : 0,
      mist: active && this.mistMesh.visible, splashes: active && this.splashMesh.visible ? this.splashMesh.geometry.instanceCount : 0,
    };
  }

  setVisible(visible: boolean) {
    this.root.visible = visible;
  }

  dispose() {
    this.root.removeFromParent();
    releaseGroundShelter(this.cityCover);
    this.cityCover?.dispose();
    this.runoff.dispose();
    this.streaks.dispose();
    this.splashMesh.geometry.dispose();
    this.splashMat.dispose();
    this.mistMesh.geometry.dispose();
    this.mistMat.dispose();
  }
}
