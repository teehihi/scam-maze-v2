import * as T from "three";

type Digit = "thumb" | "index" | "middle" | "ring" | "pinky";
const ORDER: readonly Digit[] = ["thumb", "index", "middle", "ring", "pinky"];

// Radians per phalanx, fitted against the tapered grip profile of the
// courtyard iced coffee. The thumb abducts before the hand comes in;
// an ordinary phone grip on this object pushes it right through the wall.
const cupOpen = [
  [1.08,.35,.15], [.055,.28,.18], [.070,.34,.22], [.085,.32,.23], [.06,.30,.22],
];
// Oppose the cup with the thumb base and distribute the closing bend over
// the two shorter joints. Concentrating it in the base kinks the thumb web.
// Bind-local right CMC opposition fitted to the far wall of the actual
// tapered cup. The thumb stays beside the drink, not folded down or over it.
const rightCupOpposition = new T.Quaternion(-.05794460,-.50654444,.38035289,.77161314).normalize();
// Starting from the drinking pose, open the thumb web in the palm
// plane by only 11 degrees. Keep both hinges flexed throughout so the
// thumb pad stays opposite the fingers instead of flipping over the lid.
const rightCupReady = new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),.19)
  .multiply(rightCupOpposition);
const cupClosed = [
  [.76,.49,.33], [.21218,.59792,.38905], [.29488,.70881,.37822],
  [.29625,.66941,.38496], [.17769,.58054,.34983],
];

/** Optional anatomically separate digits on the courtyard model. Other NPCs
 * and fallback reference rigs stay completely unchanged. */
export function landlordFingers(hand: T.Bone, side: "l" | "r", model?: T.Object3D) {
  const byName = (f: Digit, i: number) => hand.getObjectByName(`tuan_${f}_0${i}_${side}`) as T.Bone | undefined;
  const r = side === "l" ? 1 : -1;
  const chains = ORDER.map((f) => [1, 2, 3].map(i => byName(f,i)));
  if (chains.some(c=>c.some(b=>!b))) return null;
  const digits = chains.map((chain,i)=>chain.map((b,j)=>{
    const bone=b!;
    const next=chain[j+1];
    const ahead = (next?.position ?? bone.position).clone().normalize();
    const inward = i === 0 ? new T.Vector3(r*.21,-.73,-.64) : new T.Vector3(0,-1,0);
    const axis = new T.Vector3().crossVectors(ahead,inward).normalize();
    return {bone,axis,rest:bone.quaternion.clone()};
  }));
  const index = digits[1][2].bone;
  const tip = index.position.clone().normalize().multiplyScalar(.016);
  const twist = new T.Quaternion();
  const cupTwist = new T.Quaternion();
  const thumbFold = new T.Vector3(0,-1,0);
  // Pad probes use the actual skinned distal index, in bone-local bind
  // space. No mesh rebuild, runtime scaling, or proxy fingertip length.
  const pad: Array<Array<{ bone: T.Bone; local: T.Vector3; weight: number }>> = [];
  if (side === "r" && model) model.traverse(mesh => {
    if (!(mesh instanceof T.SkinnedMesh) || mesh.bindMode !== T.AttachedBindMode) return;
    const pos = mesh.geometry.attributes.position;
    const ids = mesh.geometry.attributes.skinIndex, weights = mesh.geometry.attributes.skinWeight;
    const indexBones = digits[1].map(({ bone }) => mesh.skeleton.bones.indexOf(bone));
    if (indexBones.some(id => id < 0)) return;
    for (let i = 0; i < pos.count; i++) {
      const ks = [0, 1, 2, 3];
      if (ks.reduce((sum, k) => sum + (indexBones.includes(ids.getComponent(i, k)) ? weights.getComponent(i, k) : 0), 0) <= .16) continue;
      const v = new T.Vector3().fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix);
      pad.push(ks.flatMap(k => {
        const id = ids.getComponent(i, k), weight = weights.getComponent(i, k);
        return weight > 0 ? [{ bone: mesh.skeleton.bones[id],
          local: v.clone().applyMatrix4(mesh.skeleton.boneInverses[id]), weight }] : [];
      }));
    }
  });
  const neutralIndex = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()];
  const invPhone = new T.Matrix4();
  const pt = new T.Vector3(), world = new T.Vector3();
  const nearestPad = new T.Vector3();
  let padOnGlass = false;
  const setIndex = (amount: number) => {
    digits[1].forEach(({ bone, axis }, j) => {
      bone.quaternion.copy(neutralIndex[j]).multiply(twist.setFromAxisAngle(axis, amount * ([1, .55, .22][j])));
    });
    digits[1][0].bone.updateWorldMatrix(false, true);
  };

  return {
    apply(grip: number, point: number, tap: number, deskRest = 0) {
      for (const [i,digit] of digits.entries()) {
        for (const [j,{bone,axis,rest}] of digit.entries()) {
          const gripAngle =
            i === 0 ? [.27,.36,.25][j] :
            i === 1 ? [.22,.41,.48][j] :
            [.20,.40,.58][j] + .055*(i-2);
          const settle = i === 0 ? [.062,.09,.08][j] : i === 1 ? [.18,.28,.23][j]
            : [[.31,.39,.23],[.35,.45,.28],[.38,.48,.31]][i - 2][j];
          const tapAngle = [.08 + .13*tap, .08 + .07*tap, .04 + .04*tap][j];
          const curl = i === 1 ? T.MathUtils.lerp(settle,tapAngle,point)
            : settle + (i === 0 ? .02 : [.05,.10,.11][j]) * point;
          bone.quaternion.copy(rest).multiply(twist.setFromAxisAngle(axis,T.MathUtils.lerp(curl * (1 - deskRest * (i === 0 ? .15 : .55)),gripAngle,grip)));
          // Lay the free thumb gently toward the index metacarpal instead of
          // pointing it down with the curled fingers; left grip is unchanged.
          if (side === "r" && i === 0 && j === 0) {
            bone.quaternion.multiply(twist.setFromAxisAngle(thumbFold, .13 * point));
          }
        }
      }
      hand.updateWorldMatrix(false,true);
    },
    wrapCup(open: number, grasp: number) {
      for (let i=0; i<digits.length; i++) {
        for (let j=0; j<3; j++) {
          const {bone,axis,rest}=digits[i][j];
          if (i===0 && side==="r") {
            if (j===0) twist.copy(rightCupReady).slerp(rightCupOpposition,grasp);
            else twist.setFromAxisAngle(axis, T.MathUtils.lerp(j===1 ? .16 : .15,j===1 ? .20 : .19,grasp));
          } else {
            twist.setFromAxisAngle(axis,T.MathUtils.lerp(cupOpen[i][j],cupClosed[i][j],grasp));
            if (i===0 && j===0) twist.premultiply(cupTwist.setFromAxisAngle(thumbFold,T.MathUtils.lerp(.62,.65,grasp)));
          }
          bone.quaternion.slerp(twist.premultiply(rest),open);
        }
      }
      hand.updateWorldMatrix(false,true);
    },
    settleOnGlass(phone: T.Object3D, glass: { front: number; minX: number; maxX: number; minY: number; maxY: number }, activation: number, deskTap = false) {
      if (pad.length === 0) return Infinity;
      digits[1].forEach(({ bone }, j) => neutralIndex[j].copy(bone.quaternion));
      phone.updateWorldMatrix(true, false);
      invPhone.copy(phone.matrixWorld).invert();
      const clearance = () => {
        let closest = Infinity;
        padOnGlass = false;
        for (const probe of pad) {
          world.set(0, 0, 0);
          for (const { bone, local, weight } of probe) world.addScaledVector(pt.copy(local).applyMatrix4(bone.matrixWorld), weight);
          world.applyMatrix4(invPhone);
          if (world.x > glass.minX + .0008 && world.x < glass.maxX - .0008 &&
              world.y > glass.minY + .001 && world.y < glass.maxY - .001 &&
              Math.hypot(Math.max(0, Math.abs(world.x) - .029), Math.max(0, Math.abs(world.y) - .068)) <= .005 &&
              world.z - glass.front < closest) {
            closest = world.z - glass.front;
            nearestPad.copy(world);
            padOnGlass = true;
          }
        }
        return closest;
      };
      const resting = clearance();
      if (!Number.isFinite(resting)) return resting;
      // Keep a readable hover outside tap frames, and meet the glass at the
      // tap/drag apex. Solve index hinges only, leaving palm and socket fixed.
      const goal = .00007 + (1 - activation) * .0022;
      if (resting >= goal && activation < .20) return resting;
      // The pad minimum is piecewise smooth as different vertices reach
      // the glass. Bracket on bounded rotations, then refine the crossing
      // instead of following an unbounded numerical derivative.
      let bestAmount = 0;
      let bestError = Infinity;
      let below = NaN, above = NaN, minBracket = Infinity;
      let lastAmount = deskTap ? -.24 : -.18, lastClear = NaN;
      const consider = (amount: number, measured: number) => {
        const error = Math.abs(measured - goal) + (measured < 0 ? .004 : 0);
        if (error < bestError) { bestError = error; bestAmount = amount; }
      };
      for (const amount of deskTap ? [-.24,-.18,-.12,-.06,0,.06,.12,.18,.24] : [-.18,-.12,-.06,0,.06,.12,.18]) {
        setIndex(amount);
        const measured = clearance();
        consider(amount, measured);
        if (Number.isFinite(lastClear) && Number.isFinite(measured)
            && (lastClear < goal) !== (measured < goal)) {
          const priority = Math.abs(lastAmount + amount);
          if (priority < minBracket) {
            minBracket = priority;
            below = measured < goal ? amount : lastAmount;
            above = measured < goal ? lastAmount : amount;
          }
        }
        lastAmount = amount;
        lastClear = measured;
      }
      for (let i = 0; i < 6 && Number.isFinite(below) && Number.isFinite(above); i++) {
        const amount = (below + above) * .5;
        setIndex(amount);
        const measured = clearance();
        if (!Number.isFinite(measured)) break;
        consider(amount, measured);
        if (measured < goal) below = amount; else above = amount;
      }
      setIndex(bestAmount);
      return clearance();
    },
    glassContact(out: T.Vector3) { return padOnGlass ? out.copy(nearestPad) : null; },
    tipOffset(out: T.Vector3) {
      index.localToWorld(out.copy(tip));
      return hand.worldToLocal(out);
    },
  };
}
