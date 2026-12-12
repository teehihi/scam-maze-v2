import * as T from 'three';

// The local-props lunch set is a single welded GLB, not separate props. These
// are disjoint islands at the 0.92 scale used for *this* restaurant only.
// Leave the city asset and all other placements intact. Slide condiments along
// the steel tabletop to make two clean place settings and free the service end.
export function setLunchTable(root: T.Group, site: { x:number; y:number; z:number }) {
  const origin = new T.Vector3(site.x, site.y, site.z);
  const point = new T.Vector3();
  root.updateMatrixWorld(true);
  root.traverse(child => {
    if (!(child instanceof T.Mesh)) return;
    const geo = child.geometry;
    const source = geo.getAttribute('position');
    const positions = new T.Float32BufferAttribute(new Float32Array(source.count * 3), 3);
    const toLocal = child.matrixWorld.clone().invert();
    for (let i = 0; i < source.count; i++) {
      point.fromBufferAttribute(source, i).applyMatrix4(child.matrixWorld).sub(origin);
      if (point.y > .7344) {
        if (point.z > .21) { point.x += .17; point.z -= .66; } // chopstick caddy
        else if (point.z < -.14) point.z -= .126; // napkins
        else {
          // Three squeeze bottles, including their separately meshed nozzles.
          const [x, z] = point.z > .11 ? [-.215, -.438] : point.z > 0 ? [-.122, -.422] : [-.12, -.379];
          point.x += x;
          point.z += z;
        }
      } else if (point.y < .35 && point.z > .5 && Math.abs(point.x) < .24) {
        point.x -= .57;
        point.z -= 1.13;
      }
      point.add(origin).applyMatrix4(toLocal);
      positions.setXYZ(i, point.x, point.y, point.z);
    }
    geo.setAttribute('position', positions);
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
  });
}

export function riceSeat(surface: T.Object3D, seat: number) {
  const table = new T.Group(), handoff = new T.Group();
  const side = seat === 1 ? 1 : -1;
  // Actual steel top x range [-.353, .287], stools centred at ±.535 metres.
  table.position.set(side > 0 ? .110 : -.176, 0, 0);
  handoff.position.copy(table.position);
  table.rotation.y = handoff.rotation.y = side * Math.PI / 2;
  surface.add(table, handoff);
  const baseEye = new T.Vector3(0, .391, .343);
  const mouth = new T.Vector3(.008, .298, .368);
  const view = { eye: table.localToWorld(baseEye.clone()), yaw: table.rotation.y, pitch: -.826 };
  const focus = new T.Vector3();
  const up = new T.Vector3(0, 1, 0);
  let follow = 0;
  // Only track a present vendor. During set-down the action crosses from the
  // player's right/left into their field of view; attention settles on the tray.
  function track(dt: number, serving: boolean, elapsed: number, lean = 0) {
    // A reach to the cup advances the shoulder by 12.6 cm. Let the eyes
    // travel with the torso and settle before the rim approaches the lips.
    view.eye.copy(baseEye);
    view.eye.z -= lean * .109;
    view.eye.y -= lean * .012;
    table.localToWorld(view.eye);
    follow = T.MathUtils.damp(follow, serving ? 1 : 0, 4.7, dt);
    const approach = T.MathUtils.smoothstep(elapsed, 5.9, 8.42);
    focus.set(table.position.x * approach, .59 - .28 * approach, 2.05 - 1.48 * approach);
    surface.localToWorld(focus).sub(view.eye);
    view.yaw = T.MathUtils.lerp(table.rotation.y, Math.atan2(-focus.x, -focus.z), follow);
    view.pitch = T.MathUtils.lerp(-.826, Math.asin(focus.normalize().dot(up)), follow);
  }
  return { side, table, handoff, mouth, view, track };
}
