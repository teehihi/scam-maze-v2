import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { CALL_PHONE_GLB } from "../../../../config/assetPaths";
import { mountLandlordScreen, type PhoneGlass } from "./landlordPhoneScreen";
import { createLandlordEarbuds } from "./landlordEarbuds";
import { disposeScene, material, mesh, rod } from "./scene-kit";

/** The existing frost-white iPhone 17 Pro, with no change to Alex's screen asset. */
export function loadLandlordPhone(parent: T.Group) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let active = true;
  let display: ReturnType<typeof mountLandlordScreen>;
  void loader.loadAsync(CALL_PHONE_GLB).then(({ scene }) => {
    if (!active) return disposeScene(scene);
    const bounds = new T.Box3().setFromObject(scene, true);
    const h = bounds.max.y - bounds.min.y;
    if (!(h > 0)) return disposeScene(scene);
    const center = bounds.getCenter(new T.Vector3()), ratio = .150 / h;
    // GLB's screen is local -Z. Flip around vertical to face the owner
    // after the desk pose tips the handset back toward him.
    scene.scale.multiplyScalar(ratio);
    scene.position.addScaledVector(center, -ratio);
    const axis = new T.Group();
    axis.rotation.y = Math.PI;
    axis.add(scene);
    // Capture the actual normalized OLED plane before the assembly is posed
    // in the actor's wrist. X/Y bounds keep the tap away from the bezel.
    axis.updateWorldMatrix(true, true);
    const front = scene.getObjectByName("CallPhoneFront");
    if (front) {
      const screen = new T.Box3().setFromObject(front, true);
      if (!screen.isEmpty()) parent.userData.tapGlass = {
        front: screen.max.z,
        minX: screen.min.x,
        maxX: screen.max.x,
        minY: screen.min.y,
        maxY: screen.max.y,
      };
    }
    const glass = parent.userData.tapGlass as PhoneGlass | undefined;
    if (front && glass) {
      front.traverse(node => {
        if (!display && node instanceof T.Mesh && !Array.isArray(node.material) && node.material.name === "OLED")
          display = mountLandlordScreen(parent,glass,node);
      });
    }
    parent.add(axis);
    scene.traverse(node => {
      if (node instanceof T.Mesh) {
        node.castShadow = false; node.receiveShadow = true;
        // The Silver aluminum looked charcoal with no studio environment
        // in the courtyard. Keep the lenses dark, brighten the metal here only.
        for (const surface of (Array.isArray(node.material) ? node.material : [node.material])) {
          if (surface instanceof T.MeshStandardMaterial && surface.name === "Anodized aluminum") {
            surface.color.setRGB(.72,.73,.75);
            surface.metalness = .44;
            surface.roughness = .29;
          }
        }
      }
    });
  }).catch(error => console.warn("Landlord phone is unavailable", error));
  return {
    likeTargetY: (y:number, maxTravel:number) => display?.likeTargetY(y,maxTravel),
    update: (...args: Parameters<NonNullable<ReturnType<typeof mountLandlordScreen>>["update"]>) => display?.update(...args),
    cancel: () => { active = false; display = undefined; },
  };
}

export function makeLandlordCigarette() {
  const roll = new T.Group();
  roll.name = "Tuan_Cigarette";
  const paper = material(0xe0ddd1, .96);
  const filter = material(0xb48552, .96);
  const ash = material(0x56504c, .99);
  rod(roll, [0, 0, -.015], [0, 0, .008], .0034, filter);
  rod(roll, [0, 0, .008], [0, 0, .052], .00335, paper);
  rod(roll, [0, 0, .052], [0, 0, .056], .00305, ash);
  const ember = new T.MeshStandardMaterial({color: 0x5b3025, emissive: 0x8c3119, emissiveIntensity: .45, roughness: .9});
  mesh(roll, new T.SphereGeometry(.0016, 6, 4), ember, [0, 0, .056]);
  return roll;
}

/** The optional asset override is only for isolated art comparisons. */
export function loadLandlordEarbuds(head: T.Object3D, asset?: string) {
  if (!asset) {
    let actor = head;
    while (actor instanceof T.Bone && actor.parent) actor = actor.parent;
    const pair = createLandlordEarbuds(actor, head);
    if (!pair) return;
    const mount = new T.Group();
    mount.name = "Tuan_Earbuds";
    mount.add(pair);
    head.add(mount);
    return () => {
      mount.removeFromParent();
      disposeScene(mount);
    };
  }
  let active = true;
  let buds: T.Group | undefined;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  void loader.loadAsync(asset)
    .then(({ scene }) => {
      if (!active) return disposeScene(scene);
      scene.name = "Tuan_Earbuds";
      scene.traverse(node => {
        if (node instanceof T.Mesh) { node.castShadow = false; node.receiveShadow = true; }
      });
      buds = scene;
      head.add(scene);
    }).catch(error => console.warn("Landlord earbuds are unavailable", error));
  return () => {
    active = false;
    if (buds) {
      buds.removeFromParent();
      disposeScene(buds);
    }
  };
}

/** Local millimetres, from the big-toe side across to the little-toe side.
 * The scan's instep ridge sits well inside the centre line. A symmetric arch
 * buries its inside corner while leaving daylight over the other half. */
function moldedBand() {
  const sections = [
    // z, x/y points along the arch
    [39, [-50, 9], [-49, 34], [-39, 59], [-19, 72], [-4, 71], [15, 60], [39, 42], [51, 28], [52, 9]],
    [66, [-52, 9], [-50, 33], [-39, 54], [-21, 61], [-4, 59], [16, 51], [41, 38], [52, 28], [53, 9]],
    [96, [-52, 9], [-49, 28], [-38, 43], [-22, 50], [-5, 45], [18, 40], [41, 36], [51, 27], [52, 9]],
  ] as const;
  const curves = sections.map(([z, ...points]) =>
    new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, z))));
  // Fold the two edges of the strap underneath. Shallow moulded ridges break
  // up the broad rubber surface without a texture lookup or extra draw calls.
  const rows = [[0, -2], [0, 0], [.04, 1], [.08, 1], [.11, 0], [.25, 0],
    [.28, .8], [.31, 0], [.48, 0], [.51, .8], [.54, 0], [.70, 0], [.73, .8],
    [.76, 0], [.89, 0], [.92, 1], [.96, 1], [1, 0], [1, -2]];
  const points: number[] = [], indices: number[] = [];
  const spans = 24;
  for (let i = 0; i <= spans; i++) {
    const u = i / spans;
    const cross = curves.map(curve => curve.getPoint(u));
    const tangent = curves[1].getTangent(u);
    const normal = new T.Vector3(-tangent.y, tangent.x, 0);
    for (const [j, [v, bump]] of rows.entries()) {
      const start = v < .5 ? 0 : 1;
      const p = new T.Vector3().lerpVectors(cross[start], cross[start + 1], v * 2 - start);
      p.addScaledVector(normal, bump);
      points.push(p.x, p.y, p.z);
      if (i && j) {
        const d = i * rows.length + j, b = d - rows.length;
        indices.push(b - 1, b, d, b - 1, d, d - 1);
      }
    }
  }
  const band = new T.BufferGeometry();
  band.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  band.setIndex(indices);
  band.computeVertexNormals();
  return band;
}

/** Fit to the white-shirt Tuấn GLB in its actual seat pose. The ankle joints
 * are symmetric, but the feet aren't. The left centreline starts 28 mm outside
 * its joint and the right only 9 mm. Mirror the toe taper, NOT the offsets. */
export function makeLandlordSlides(feet: readonly T.Vector3[]) {
  const slides = new T.Group();
  slides.name = "Tuan_RubberSandals";
  const rubber = material(0x34342f, .88), strap = material(0x404339, .78);
  strap.side = T.DoubleSide;
  const sole = new T.Shape();
  sole.moveTo(0, 126);
  sole.bezierCurveTo(-41, 126, -46, 86, -44, 23);
  sole.bezierCurveTo(-42, -15, -53, -26, -53, -88);
  sole.bezierCurveTo(-53, -135, -49, -163, -23, -167);
  sole.bezierCurveTo(4, -171, 38, -156, 49, -128);
  sole.bezierCurveTo(63, -93, 49, -10, 44, 30);
  sole.bezierCurveTo(39, 83, 42, 125, 0, 126);
  const body = new T.ExtrudeGeometry(sole, {depth: 7, bevelEnabled: true,
    bevelSegments: 2, steps: 1, bevelSize: 2, bevelThickness: 2, curveSegments: 6});
  body.rotateX(-Math.PI / 2);
  const band = moldedBand();
  for (const [i, foot] of feet.entries()) {
    const side = i === 0 ? 1 : -1;
    const holder = new T.Group();
    holder.name = i === 0 ? "Tuan_SlideLeft" : "Tuan_SlideRight";
    holder.position.set(foot.x + (i === 0 ? .028 : -.009), 0, foot.z + (i === 0 ? 0 : .003));
    holder.rotation.y = side * .30;
    holder.scale.set(side * .001, .001, .001);
    mesh(holder, body, rubber, [0, 2, 0]);
    mesh(holder, band, strap, [0, 0, 0]);
    slides.add(holder);
  }
  return slides;
}
