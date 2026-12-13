// Repair Tuấn's right thumb web in the approved mesh without changing its
// shape or hierarchy: stray distal forearm roll belongs to the palm here.
// Usage: node scripts/asset-build/tuan-thumb-web.mjs input.glb output.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const [input, output] = process.argv.slice(2);
if (!input || !output || input === output) throw Error('Give separate input and output GLB paths.');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder,
});
const doc = await io.read(input);
const actor = doc.getRoot().listNodes().find(n => n.getMesh() && n.getSkin());
if (!actor) throw Error('Expected the approved skinned Tuấn GLB.');
const jointNames = actor.getSkin().listJoints().map(j => j.getName());
const thumb = jointNames.indexOf('tuan_thumb_01_r');
const wristRoll = jointNames.indexOf('tuan_fore_twist_3_r');
const palm = jointNames.indexOf('hand_r');
if ([thumb, wristRoll, palm].includes(-1)) throw Error('Approved thumb and wrist joints are missing.');

let changed = 0, maxMoved = 0;
for (const p of actor.getMesh().listPrimitives()) {
  const ja = p.getAttribute('JOINTS_0'), wa = p.getAttribute('WEIGHTS_0');
  const j = ja.getArray().slice(), w = wa.getArray().slice();
  const unit = w instanceof Uint8Array ? 255 : w instanceof Uint16Array ? 65535 : 1;
  for (let start = 0; start < w.length; start += 4) {
    const slots = [start, start + 1, start + 2, start + 3];
    const t = slots.find(i => j[i] === thumb && w[i] > 0);
    const r = slots.find(i => j[i] === wristRoll && w[i] > 0);
    if (t === undefined || r === undefined) continue;
    const blend = Math.max(0, Math.min(1, (w[t] / unit - .12) / .44));
    const proposed = w[r] * blend * blend * (3 - 2 * blend);
    const move = unit === 1 ? proposed : Math.round(proposed);
    if (move <= 0) continue;
    const handSlot = slots.find(i => j[i] === palm && w[i] > 0);
    const freeSlot = slots.find(i => w[i] === 0);
    const replaceTiny = slots.filter(i => i !== r && i !== t).sort((a, b) => w[a] - w[b])[0];
    const next = handSlot ?? freeSlot ?? (move >= w[r] ? r : w[replaceTiny] / unit <= .02 ? replaceTiny : undefined);
    if (next === undefined) continue;
    w[r] -= move;
    w[next] += move;
    j[next] = palm;
    changed++;
    maxMoved = Math.max(maxMoved, move / unit);
  }
  ja.setArray(j);
  wa.setArray(w);
}
if (changed < 10 || changed > 1500) throw Error('Unexpected right thumb patch size: ' + changed);
// Preserve geometry, textures and topology: no dequantization/reduction pass.
await io.write(output, doc);
console.log({ changed, maxMoved });
