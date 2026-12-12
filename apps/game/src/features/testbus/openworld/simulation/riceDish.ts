// Interim authored geometry; not HY3D. All distances in metres. Each portion is independently
// addressable so a scanned replacement only needs to retain these twelve group names.
import * as T from 'three';
import type { RiceDish } from '../../../../game/narrative/chapter1/riceMeal';
import type { BiteFrame } from './riceRestaurant';

function porcelain(profile: number[][], color: number) {
  return new T.Mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 64),
    new T.MeshStandardMaterial({ color, roughness: .37, side: T.DoubleSide }));
}

// Surface fitted through horizontal rings. The edge varies gently around each slice;
// vertex coloration follows the actual grill direction, not the camera.
function morsel(rx: number, rz: number, height: number, color: number, seed: number, grilled = false, square = false) {
  const vertices: number[] = [], colors: number[] = [], indices: number[] = [];
  const rings = grilled ? 32 : 14, steps = grilled ? 80 : 32;
  for (let j = 0; j <= rings; j++) {
    const v = Math.PI * j / rings;
    for (let i = 0; i < steps; i++) {
      const a = i * Math.PI * 2 / steps;
      const r = Math.sin(v) ** .55 * (1 + .065 * Math.sin(5*a + seed) + .036 * Math.cos(9*a + seed));
      const contour = (v:number) => square ? Math.sign(v)*Math.pow(Math.abs(v),.45) : v;
      const x = rx * contour(Math.cos(a)) * r, z = rz * contour(Math.sin(a)) * r;
      const texture = Math.sin(x * 712 + seed) * Math.cos(z * 594);
      vertices.push(x, height * (.5 - .5 * Math.cos(v) + .055 * texture), z);
      const sear = grilled ? Math.max(0, Math.cos(560 * x + 230 * z + seed)) ** 2 : 0;
      const char = grilled && r > .8 ? Math.min(.37,(r-.8)*2) : 0;
      colors.push(...new T.Color(color).multiplyScalar(.94 + .18 * texture - .68 * sear - char).toArray());
      if (j === rings) continue;
      const k = j * steps + i, n = j * steps + (i + 1) % steps;
      indices.push(k, k + steps, n, n, k + steps, n + steps);
    }
  }
  const geom = new T.BufferGeometry();
  geom.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return new T.Mesh(geom, new T.MeshStandardMaterial({ vertexColors: true, roughness: .66 }));
}

function rice(seed: number) {
  const base = morsel(.023, .024, .031, 0xe8dfcd, seed, false, true);
  const grain = new T.LatheGeometry([
    new T.Vector2(0,-.003), new T.Vector2(.0011,-.0018), new T.Vector2(.00125,.001),
    new T.Vector2(.0008,.0026), new T.Vector2(0,.003),
  ], 5);
  const grains = new T.InstancedMesh(grain, new T.MeshStandardMaterial({ roughness: .77 }), 155);
  const dummy = new T.Object3D();
  for (let i = 0; i < grains.count; i++) {
    const a = i * 2.39996 + seed, t = Math.acos(1 - (i + .5) / grains.count);
    const contour = (v:number) => Math.sign(v)*Math.pow(Math.abs(v),.45);
    const r = .022 * Math.sin(t) ** .55 * (1 + .065 * Math.sin(5*a + seed) + .036 * Math.cos(9*a + seed));
    dummy.position.set(r * contour(Math.cos(a)), .0155*(1 + Math.cos(t)) + .001, 1.07*r * contour(Math.sin(a)));
    dummy.rotation.set(.22 * Math.sin(i), a + Math.sin(i*29.44)*3, 1.4 + .21 * Math.sin(3*i));
    dummy.updateMatrix();
    grains.setMatrixAt(i, dummy.matrix);
    grains.setColorAt(i, new T.Color(0xfff7e7).multiplyScalar(.81 + .16*Math.sin(5 * i + seed)));
  }
  base.add(grains);
  return base;
}

export function makeRiceDish(dish: RiceDish) {
  const plate = new T.Group(), portions = new Map<string, T.Object3D>();
  plate.name = 'rice-plate:' + dish;
  plate.add(porcelain([[0,.002],[.06,.002],[.065,0],[.07,0],[.07,.003],[.119,.016],[.12,.019],[.114,.019],[.085,.007],[0,.006]], 0xf2efdf),
    porcelain([[.108,.0166],[.11,.0174]],0x214c73));
  function add(name: string, part: T.Object3D, x: number, z: number) {
    part.name = name;
    part.position.set(x, .007, z);
    plate.add(part);
    portions.set(name, part);
  }
  for (let i = 0; i < 6; i++) add('rice'+(i+1), rice(i), -.065 + (i % 2)*.038, .048 - Math.floor(i/2)*.04);
  for (let i = 0; i < 4; i++) {
    const egg = dish === 'egg' || (dish === 'braised' && i === 1);
    const main = egg ? morsel(.024,.024,.007,0xf9e7c3,i)
      : dish === 'chicken' ? morsel(.023,.027,.029,0xd58b32,i,true)
      : dish === 'braised' ? morsel(.024,.023,.024,0x995022,i)
      : morsel(.039 + .005*Math.sin(i),.012,.014,0xba602d,i,true,true);
    if (egg && (dish === 'braised' || i === 1)) {
      const yolk = morsel(.016,.016,.013,0xffae18,i);
      yolk.position.y = .005;
      main.add(yolk);
    }
    if (dish === 'pork') {
      main.rotation.y = -.1 + .035*Math.sin(i);
      add('main'+(i+1), main, .039-.003*i, .053-i*.022);
    } else add('main'+(i+1), main, .015 + (i%2)*.042, .035 - Math.floor(i/2)*.046);
  }
  for (let i = 0; i < 2; i++) {
    const greens = new T.Group();
    for (let j = 0; j < 3; j++) {
      const slice = morsel(.016,.014,.004,0x508133,j);
      const centre = morsel(.014,.012,.001,0xcbe194,j);
      centre.position.y = .004;
      slice.add(centre);
      slice.position.set((j-1)*.012,.004*j,0);
      greens.add(slice);
    }
    add('greens'+(i+1), greens, -.032+i*.052, -.067);
  }
  plate.traverse(node => { node.receiveShadow = true; });
  return {plate, portions};
}

// A stamped stainless spoon with a concave bowl; the handle narrows behind the neck.
export function makeRiceSpoon() {
  const spoon = new T.Group();
  const steel = new T.MeshStandardMaterial({color: 0xbfc6cc, metalness:.65, roughness:.27, side:T.DoubleSide});
  const bowl = new T.LatheGeometry([new T.Vector2(0,0),new T.Vector2(.009,.001),new T.Vector2(.015,.004),
    new T.Vector2(.018,.008),new T.Vector2(.018,.009)],32);
  bowl.scale(1,1,1.52);
  const profile = new T.Shape();
  profile.moveTo(-.004,0); profile.quadraticCurveTo(-.004,.06,-.009,.123);
  profile.bezierCurveTo(-.01,.14,.01,.14,.009,.123); profile.quadraticCurveTo(.004,.06,.004,0);
  const handle = new T.ExtrudeGeometry(profile,{depth:.001,bevelThickness:.0005,bevelSize:.0006,bevelSegments:2});
  handle.rotateX(Math.PI/2-.15); handle.translate(0,.008,.024);
  spoon.add(new T.Mesh(bowl,steel), new T.Mesh(handle,steel));
  const serving = rice(0);
  serving.scale.setScalar(.58);
  serving.position.y = .004;
  spoon.add(serving);
  function animate(frame: BiteFrame | null, mouth: T.Vector3) {
    spoon.visible = !!frame;
    if (!frame) return;
    const { phase, progress, index } = frame;
    const t = progress**2 * (3 - 2*progress);
    const rest = new T.Vector3(.085,.02,.06);
    const pick = new T.Vector3(-.065 + index%2*.038,.025,.048 - Math.floor(index/2)*.04);
    const contact = pick.clone().setY(.01);
    const hover = mouth.clone().add(new T.Vector3(0,-.15,0));
    serving.visible = phase === 'lift' || (phase === 'eat' && t < .6);
    switch (phase) {
      case 'grasp': spoon.position.copy(rest); break;
      case 'lower': spoon.position.lerpVectors(rest,pick,t); break;
      case 'scoop': spoon.position.lerpVectors(pick,contact,t); break;
      case 'lift': spoon.position.lerpVectors(contact,mouth,t); break;
      case 'eat': spoon.position.copy(mouth); break;
      case 'chew': spoon.position.lerpVectors(mouth,hover,t); break;
      case 'swallow': spoon.position.copy(hover); break;
      case 'return': spoon.position.lerpVectors(hover,rest,t); break;
    }
  }
  return {spoon,animate};
}
