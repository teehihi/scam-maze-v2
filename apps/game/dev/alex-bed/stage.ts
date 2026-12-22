import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildApartment } from "../../src/features/roomv2/game/apartment";
import type { View } from "./labels";

const smooth = (t: number, a: number, b: number) => T.MathUtils.smoothstep(t, a, b);
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

export function makeStage(canvas: HTMLCanvasElement, actor: T.Object3D) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const camera = new T.PerspectiveCamera(40, 1, .035, 35);
  const room = new T.Scene();
  const study = new T.Scene();
  const sky = new RoomEnvironment();
  const pmrem = new T.PMREMGenerator(renderer);
  const skyMap = pmrem.fromScene(sky, .03);
  pmrem.dispose();
  sky.dispose();
  room.background = new T.Color(0x354665);
  room.environment = study.environment = skyMap.texture;
  room.environmentIntensity = .20;
  study.environmentIntensity = .31;
  const apartment = buildApartment(room, () => {}, { wideLaptopHit: true });
  const lights = apartment.lights;
  // Preserve the real apartment, its lamps and props. Room engine's full-on values.
  lights.ceilingSpot.intensity = 3.2;
  lights.ceilingSpot.shadow.normalBias = .008;
  lights.ceilingFill.intensity = 1.3;
  lights.bedLamp.intensity = .8;
  lights.deskSpot.intensity = 2.6;
  lights.deskFill.intensity = .4;
  apartment.emissives.bed.emissiveIntensity = .7;
  apartment.emissives.ceiling.emissiveIntensity = .9;
  apartment.emissives.desk.emissiveIntensity = 14;
  room.add(new T.HemisphereLight(0x39436a, 0x1c1612, .32));
  const windowFill = new T.DirectionalLight(0xbccaff, .42);
  windowFill.position.set(-.8, 1.7, -2.2);
  room.add(windowFill);
  // A soft overhead key makes contacts on the dark duvet and floor legible.
  const key = new T.DirectionalLight(0xffedd5, 1.28);
  key.position.set(.72, 2.53, .15);
  key.target.position.set(1.24, 0, -.2);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -2.25, right: 2.25, top: 2.35, bottom: -2.35, near: .02, far: 4.2 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.bias = -.00022;
  key.shadow.normalBias = .002;
  room.add(key, key.target);

  // A neutral backdrop isolates the materials. Use the dry night-time avenue
  // lamp in AtmosphereSystem, with the subject standing under it.
  study.background = new T.Color(0x263745);
  study.fog = new T.FogExp2(0x263745, .09);
  const floor = new T.Mesh(new T.PlaneGeometry(50, 50),
    new T.MeshStandardMaterial({ color: 0x3e4b53, roughness: .81 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const lamp = new T.PointLight(0xffc380, 42, 22, 1.9);
  lamp.position.set(.1, 6.48, -.3);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.normalBias = .008;
  lamp.shadow.bias = -.0005;
  const rim = new T.DirectionalLight(0x92b8fe, 1.22);
  rim.position.set(1.6, 1.3, 2.9);
  study.add(floor, lamp, rim, new T.HemisphereLight(0xa7c8ff, 0x3e3737, .6));
  // Keep the supporting geometry under the actor in the light study too.
  // Clone the transforms only. The apartment's materials stay untouched.
  const bed = apartment.hits.find(hit => hit.userData.id === "bed")?.clone();
  if (bed) {
    const grey = new T.MeshStandardMaterial({ color: 0x4a5c69, roughness: .95, side: T.DoubleSide });
    bed.traverse(node => { if (node instanceof T.Mesh) node.material = grey; });
    study.add(bed);
  }
  actor.traverse(node => {
    if (!(node instanceof T.Mesh)) return;
    node.castShadow = !["Brows", "Lashes", "Eyes"].includes(node.name);
    node.receiveShadow = true;
  });
  const bones = new T.SkeletonHelper(actor);
  bones.renderOrder = 50;
  // Omit the room origin-to-pelvis segment. Highlight joint endpoints.
  bones.geometry.setDrawRange(2, Infinity);
  bones.frustumCulled = false;
  const dots = new T.Points(bones.geometry, new T.PointsMaterial({
    size: .017, color: 0xffce93, transparent: true, opacity: .96,
    depthTest: false, depthWrite: false, toneMapped: false,
  }));
  dots.renderOrder = 51;
  dots.frustumCulled = false;
  bones.add(dots);
  const lines = bones.material as T.LineBasicMaterial;
  lines.vertexColors = false;
  lines.color.setHex(0x7ff3e0);
  lines.depthTest = false;
  lines.depthWrite = false;
  lines.transparent = true;
  lines.opacity = .95;
  lines.toneMapped = false;
  const aim = v(0, 0, 0);
  const hip = actor.getObjectByName("pelvis")!;
  const head = actor.getObjectByName("head")!;
  const target = v(0, 0, 0);
  const size = new T.Vector2();

  function render(t: number, view: View, showBones: boolean) {
    const scene = view === "street" ? study : room;
    if (actor.parent !== scene) scene.add(actor, bones);
    bones.visible = showBones;
    const width = Math.max(1, canvas.clientWidth), height = Math.max(1, canvas.clientHeight);
    renderer.getSize(size);
    if (width !== size.x || height !== size.y) renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const a = smooth(t, 0, 3.45), b = smooth(t, 3.56, 5.75), c = smooth(t, 5.9, 8.2), d = smooth(t, 8.34, 10.68);
    camera.up.set(0, 1, 0);
    if (view === "room") {
      camera.position.set(-1.57, 1.27, -.16)
        .lerp(v(-1.66, 1.39, 1.18), a).lerp(v(-.91, 1.55, 1.03), b)
        .lerp(v(-.54, 1.88, .96), c).lerp(v(.14, 2.06, .92), d);
      aim.set(1.06, .82, 1.36).lerp(v(.79, .81, -.704), a)
        .lerp(v(1.28, .644, -.8), b).lerp(v(1.672, .725, -.82), c).lerp(v(1.9, .69, -.965), d);
      camera.fov = 40 + 15 * smooth(t, .64, 1.98) - 15 * smooth(t, 2.15, 3.43) + 2.6*a - b * 2.4 - c * 7.2;
    } else if (view === "steps") {
      // Follow the approach from the window side so the two feet separate in
      // projection as the performer changes direction. Hold for the full stop.
      const walk = smooth(t, .44, 3.24), sit = smooth(t, 4.36, 5.82);
      camera.position.set(-1.68, 1.38, .38)
        .lerp(v(-1.26, 1.64, -1.865), walk).lerp(v(-.60, 1.57, -1.934), sit)
        .lerp(v(-.57, 1.71, -1.09), c).lerp(v(-.31, 1.72, -.605), d);
      aim.set(1.12, .838, 1.43).lerp(v(.586, .899, -.698), walk)
        .lerp(v(1.19, .672, -.77), sit).lerp(v(1.683, .792, -.775), c)
        .lerp(v(1.911, .687, -.956), d);
      const span = 1.16 + .181*smooth(t, .93, 1.84) - .207*smooth(t, 2.01, 3.17) - .048*sit - .117*c - .138*d;
      camera.fov = 2 * T.MathUtils.radToDeg(Math.atan(span / camera.position.distanceTo(aim)));
    } else if (view === "front" || view === "angle") {
      // Repeatable portraits for the same pose under the same Room 607 lights.
      const orientation = head.getWorldQuaternion(new T.Quaternion());
      const yaw = T.MathUtils.degToRad(view === "angle" ? 35 : 0);
      head.getWorldPosition(aim).add(v(0, .033, .063).applyQuaternion(orientation));
      const direction = v(Math.sin(yaw), .02, Math.cos(yaw)).normalize().applyQuaternion(orientation);
      camera.up.applyQuaternion(orientation);
      camera.position.copy(aim).addScaledVector(direction, .69);
      camera.fov = 26.4;
    } else if (view === "face") {
      const orientation = head.getWorldQuaternion(new T.Quaternion());
      const direction = v(.22, .03, 1).normalize().applyQuaternion(orientation);
      camera.up.applyQuaternion(orientation);
      head.getWorldPosition(aim).addScaledVector(direction, .047).addScaledVector(camera.up, .029);
      camera.position.copy(aim).addScaledVector(direction, .79);
      camera.fov = 28;
    } else if (view === "side") {
      camera.position.set(-1.55, 1.1, -.2);
      hip.getWorldPosition(aim);
      aim.y -= .09;
      aim.lerp(v(1.28, .67, -.81), b).lerp(v(1.74, .71, -1.02), c);
      camera.fov = 2 * T.MathUtils.radToDeg(Math.atan((1.12 + .19*a - .2*b - .25*c) / camera.position.distanceTo(aim)));
    } else {
      // Match the standing angle for the A/B study, then hold a three-quarter
      // view inside the apartment as the performer turns and lies down.
      hip.getWorldPosition(target);
      const direction = v(view === "street" ? -.48 : .31, 0, 1).applyQuaternion(hip.getWorldQuaternion(new T.Quaternion()));
      direction.y = 0;
      direction.normalize();
      aim.copy(target).y -= .042;
      camera.position.copy(aim).addScaledVector(direction, 2.9);
      camera.position.y += .18;
      camera.position.lerp(v(-1.56, 1.25, .28), smooth(t, .25, 1.98))
        .lerp(v(-1.12, 1.38, .74), b).lerp(v(-.48, 1.65, .92), c);
      aim.lerp(v(1.18, .65, -.78), b).lerp(v(1.67, .735, -.95), c);
      camera.fov = 2 * T.MathUtils.radToDeg(Math.atan((1.029 + .14*smooth(t, .15, .94) + .04*a - .12*b - .15*c) / camera.position.distanceTo(aim)));
    }
    // Keep both the actor and supporting surface in a portrait viewport.
    const minAspect = view === "side" || view === "steps" ? .69 + 1.04*c : ["face", "front", "angle"].includes(view) ? .7 : .72 + .65*c;
    if (camera.aspect < minAspect) {
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.tan(camera.fov*Math.PI/360) * minAspect / camera.aspect));
    }
    camera.lookAt(aim);
    camera.updateProjectionMatrix();
    renderer.toneMappingExposure = scene === room ? 1.16 : 1.10;
    renderer.render(scene, camera);
  }
  return { render, room, apartment, camera, actor, renderer };
}
