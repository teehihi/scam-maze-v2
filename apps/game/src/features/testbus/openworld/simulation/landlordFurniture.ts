import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { batch, box, material, mesh, random, rod, rounded, tube } from "./scene-kit";

type Vec = [number, number, number];

/** Desk-local metres, bottom centre origin. Tuấn looks along +Z, so the
 * working side is -Z and his right-hand pedestal is at negative X. */
export const LANDLORD_DESK = {
  width: 1.24, depth: .60, height: .73,
  drawerTravel: .31, doorAngle: Math.PI / 2, doorWidth: .40,
  hingeX: -.584, frontZ: -.292,
} as const;

export const LANDLORD_CHAIR_PATROL_TRAVEL = .37;
const D = LANDLORD_DESK;
const seatHeight = .43;

function finish(group: T.Group) {
  batch(group);
  // Tuấn's seat can move; do not leave its shadow in the static city bake.
  group.traverse(node => { if (node instanceof T.Mesh) node.castShadow = false; });
  return group;
}

function veneer() {
  const wood = material(0x965c36, .50);
  wood.vertexColors = true;
  if (typeof document !== "undefined") {
    // Poly Haven CC0 walnut, already shipped with Sông Xanh. Keep a warm
    // fallback until decoded instead of drawing black panels on slower loads.
    const url = import.meta.env.BASE_URL + "assets/saigon/residences/lobby/walnut-veneer.webp";
    const map = new T.TextureLoader().load(url, () => {
      wood.map = wood.bumpMap = map;
      wood.bumpScale = .00052;
      wood.color.setRGB(1.85, 1.26, .90);
      wood.needsUpdate = true;
    });
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
    map.colorSpace = T.SRGBColorSpace;
  }
  return wood;
}

// Vertical scan grain. Orient each cut to its longest axis and retain the
// same veneer sheet through the drawer/door reveal. Edges get binding strips.
function grain(geometry: T.BufferGeometry, axis: "x" | "y" | "z", u: number, v: number, shade: number) {
  const { position: p, normal: n, uv } = geometry.attributes;
  const tint = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const side = Math.abs(n.getX(i)) > .7, horizontal = Math.abs(n.getY(i)) > .7;
    let across = side ? z : x;
    let along = horizontal ? z : y;
    if (axis === "x" && !side) { across = horizontal ? z : y; along = x; }
    if (axis === "z" && side) { across = y; along = z; }
    uv.setXY(i, u + across / .75, v + along / 1.25);
    const a = shade * (n.getY(i) < -.7 ? .67 : 1);
    tint.setXYZ(i, a, a, a);
  }
  geometry.setAttribute("color", tint);
  return geometry;
}

function buildDesk(wood: T.MeshStandardMaterial, lift = 0) {
  const desk = new T.Group(), drawer = new T.Group(), door = new T.Group();
  desk.name = "Tuan_CourtyardDesk";
  drawer.name = "Tuan_DeskDrawer";
  door.name = "Tuan_CupboardDoor";
  const rubber = material(0x272320, .85), chrome = material(0xc1c2be, .29, .54);
  const dark = material(0x38271c, .75);
  const panel = (parent: T.Group, p: Vec, size: Vec, axis: "x" | "y" | "z", u: number, shade = 1) => {
    const geometry = new RoundedBoxGeometry(...size, 1, .0022);
    mesh(parent, grain(geometry, axis, u, p[1] * .8, shade), wood, p);
  };
  // Laminate cap, rear modesty board and a recessed rail under the front lip.
  panel(desk, [0,D.height - .012,0], [D.width,.024,D.depth], "x", .46);
  panel(desk, [.211,.622,.267], [.742,.168,.018], "x", .35, .86);
  panel(desk, [.211,.687,-.267], [.742,.038,.018], "x", .71, .88);
  for (const [i,x] of [-.598,-.170,.592].entries()) {
    panel(desk, [x,.370,0], [.020,.672,.58], "y", .12 + .31*i);
    for (const z of [-.267,.267]) rounded(desk,[x,.017,z],[.026,.034,.043],.004,rubber);
  }
  // The inside is a real cupboard. The rear cover stops short of the desk
  // cap, not a duplicate front that would block the opening.
  panel(desk, [-.384,.370,.281], [.408,.672,.018], "y", .24, .69);
  for (const y of [.044,.489]) panel(desk, [-.384,y,0], [.408,.020,.543], "x", .39, .71);
  for (const z of [-.232,.226]) {
    for (const x of [-.585,-.183]) box(desk, [x,.544,z], [.006,.019,.085], chrome);
  }
  // Exposed corner brackets and screw heads on the rear panel.
  for (const x of [-.101,.523]) {
    box(desk,[x,.683,.256],[.028,.043,.005],chrome);
    for (const y of [.672,.693]) rod(desk, [x,y,.254], [x,y,.251], .003, dark);
  }
  // Hollow oak drawer with a shallow finger recess directly below its face.
  panel(drawer, [-.384,.607,.009], [D.doorWidth,.19,.018], "y", .71);
  panel(drawer, [-.384,.53,.232], [.38,.012,.428], "x", .21, .87);
  panel(drawer, [-.384,.603,.454], [.38,.158,.016], "x", .13, .78);
  for (const x of [-.567,-.201]) {
    panel(drawer,[x,.609,.232],[.014,.146,.428],"z",.64,.86);
    box(drawer,[x + (x < -.38 ? -.010 : .010),.549,.239],[.006,.016,.394],chrome);
  }
  drawer.position.z = D.frontZ;
  // Pivot on the outer edge. The face and key cylinder turn as one assembly.
  panel(door, [D.doorWidth / 2,.262,.009], [D.doorWidth,.430,.018], "y", .71);
  door.position.set(D.hingeX,0,D.frontZ);
  rod(door,[.362,.397,0],[.362,.397,-.006],.014,chrome,.012,20);
  rod(door,[.362,.397,-.006],[.362,.397,-.007],.008,dark,.008,18);
  rod(door,[.362,.397,-.007],[.362,.397,-.008],.0065,chrome,.0065,18);
  box(door,[.362,.397,-.0085],[.0017,.007,.0015],rubber);
  for (const y of [.113,.413]) rod(door,[0,y-.021,.002],[0,y+.021,.002],.003,chrome);
  if (lift > 0) {
    // The supports rise with the worktop; the feet, cupboard and hinged
    // door stay grounded. The desktop and drawer hardware retain thickness.
    const world = new T.Vector3(), normal = new T.Vector3(), inverse = new T.Matrix4();
    desk.updateMatrixWorld(true);
    desk.traverse(child => {
      if (!(child instanceof T.Mesh)) return;
      // Many handles and brackets share scene-kit geometry. Never deform
      // shared primitives in place, or each instance reapplies the lift.
      child.geometry=child.geometry.clone();
      inverse.copy(child.matrixWorld).invert();
      const p = child.geometry.getAttribute("position"), n = child.geometry.getAttribute("normal");
      for (let i=0; i<p.count; ++i) {
        world.fromBufferAttribute(p,i).applyMatrix4(child.matrixWorld);
        if(n && world.y>.395 && world.y<.537) {
          normal.fromBufferAttribute(n,i).transformDirection(child.matrixWorld);
          normal.y /= 1+lift/.142;
          normal.transformDirection(inverse);
          n.setXYZ(i,normal.x,normal.y,normal.z);
        }
        world.y += lift * T.MathUtils.clamp((world.y-.395)/.142,0,1);
        world.applyMatrix4(inverse);
        p.setXYZ(i,world.x,world.y,world.z);
      }
      child.geometry.computeBoundingBox();
      child.geometry.computeBoundingSphere();
    });
    drawer.position.y = lift;
  }
  // Never batch through either joint.
  finish(desk).add(finish(drawer),finish(door));
  const setOpen = (slide: number, swing: number) => {
    drawer.position.z = D.frontZ - D.drawerTravel * T.MathUtils.clamp(slide,0,1);
    door.rotation.y = D.doorAngle * T.MathUtils.clamp(swing,0,1);
  };
  return {desk, drawer, door, setOpen};
}

// Bent plywood with an edge radius. Sweep in short strips so neither face
// takes a single diagonal shortcut across the hollow of the bow.
function backrest() {
  const points: number[] = [], indices: number[] = [];
  const chord: [number, number][] = [];
  for (let i = -8; i <= 8; i++) chord.push([.022*i,.046]);
  for (let step = 1; step <= 8; ++step) {
    const a = step * Math.PI / 16;
    const x = .176 + .046*Math.sin(a), y = Math.max(.0001,.046*Math.cos(a));
    chord.unshift([-x,y]);
    chord.push([x,y]);
  }
  for (const [j,[x,y]] of chord.entries()) {
    const h = Math.min(y,.004);
    const profile = [
      [y-h,-.013],[y-h*.3,-.012],[y,-.009],[y,.009],[y-h*.3,.012],[y-h,.013],
      [-y+h,.013],[-y+h*.3,.012],[-y,.009],[-y,-.009],[-y+h*.3,-.012],[-y+h,-.013],
    ];
    const n = profile.length;
    for (const [k,[dy,dz]] of profile.entries()) {
      points.push(x,dy,.64*x*x + dz);
      const a = j*n + k, b = j*n + (k+1)%n;
      if (j) indices.push(a-n,b-n,a,b-n,b,a);
      if (k > 0 && k < n-1) {
        if (j === 0) indices.push(0,b,a);
        if (j === chord.length - 1) indices.push(j*n,a,b);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  g.setAttribute("uv", new T.BufferAttribute(new Float32Array(points.length / 3 * 2), 2));
  return grain(g,"x",.68,.71,.82);
}

// Fine pebbled vinyl rather than glossy moulded plastic.
function upholstery() {
  const bytes = new Uint8Array(128*128*4), rng = random(919);
  for (let i = 0; i < bytes.length; i += 4) {
    const x = (i/4)%128, y = Math.floor(i/512);
    const v = 232 + 38*(rng()-.5) + 6*Math.sin(x*.49+y*.29) * Math.cos(x*.196);
    bytes[i] = bytes[i+1] = bytes[i+2] = v;
    bytes[i+3] = 255;
  }
  const map = new T.DataTexture(bytes,128,128);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return new T.MeshStandardMaterial({color:0x965c49,roughness:.49,map,bumpMap:map,bumpScale:.00038});
}

function buildChair(wood: T.MeshStandardMaterial, cushionHeight = seatHeight) {
  const chair = new T.Group();
  chair.name = "Tuan_CourtyardChair";
  const steel = material(0x373639,.41,.27), pad = upholstery();
  const trim = material(0x502a20,.56);
  // Bent tubular frame, flat crossed rear stays and a shallow bowed stretcher.
  for (const side of [-1,1]) {
    const x = .175 * side;
    for (const end of [-1,1]) {
      const z = .163 * end;
      tube(chair, [[.197*side,.010,.195*end],[x,.139,z],[x,.28,z],[x,.379,z]], .012, steel);
      rod(chair,[.197*side,0,.195*end],[.197*side,.016,.195*end],.013,steel);
    }
    tube(chair, [[x,.24,.163],[x,.315,.133],[x,.359,0],[x,.315,-.133],[x,.24,-.163]],.009,steel);
    rod(chair,[x,.371,-.163],[.195*side,.81,-.224],.0115,steel);
    const p = new T.Vector3(x,.407,-.168), q = new T.Vector3(-.194*side,.773,-.219);
    const middle = p.clone().lerp(q,.5);
    middle.z += side*.0025;
    const brace = box(chair,middle.toArray(),[.021,p.distanceTo(q),.005],steel);
    brace.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.sub(p).normalize());
    tube(chair, [[-.175,.24,.163*side],[-.148,.302,.163*side],[0,.348,.163*side],
      [.148,.302,.163*side],[.175,.24,.163*side]],.009,steel,14);
  }

  // Shaped cushion and its black base follow a softly squared footprint.
  const cushion = (levels: number[][], surface: T.Material) => {
    const points: number[] = [], indices: number[] = [], uv: number[] = [];
    const count = 40;
    const squircle = (v: number) => Math.sign(v) * Math.sqrt(Math.abs(v));
    for (const [j,[r,h]] of levels.entries()) {
      for (let k = 0; k < count; ++k) {
        const a = k * 2 * Math.PI / count;
        const x = .224*r*squircle(Math.cos(a)), z = .20*r*squircle(Math.sin(a));
        points.push(x,h,z);
        uv.push(x*6,z*6);
        if (!j) continue;
        const i = j * count + k, next = j * count + (k+1)%count;
        indices.push(i-count, i, next, i-count, next, next-count);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points,3));
    g.setIndex(indices);
    g.setAttribute("uv", new T.Float32BufferAttribute(uv,2));
    g.computeVertexNormals();
    mesh(chair,g,surface,[0,0,0]);
  };
  cushion([[0,.355],[.96,.355],[.993,.361],[.993,.373],[.96,.379],[0,.379]], material(0x373639,.41,.27));
  cushion([[.96,.374],[1,.382],[1,.394],[.96,.409],[.82,.422],[.45,.428],[0,seatHeight]]
    .map(([radius,height])=>[radius,.374+(height-.374)*(cushionHeight-.374)/(seatHeight-.374)]),pad);
  cushion([[.99,.381],[1.003,.383],[1.003,.386],[.99,.388]],trim);

  mesh(chair,backrest(),wood,[0,.807,-.236]);
  return finish(chair);
}

export function createLandlordFurniture(cushionHeight = seatHeight, desktopLift = 0) {
  const wood = veneer();
  return {chair:buildChair(wood,cushionHeight), ...buildDesk(wood, desktopLift)};
}
