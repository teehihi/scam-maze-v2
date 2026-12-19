/**
 * Pack the original 70 mm retaining plate, with four 2.4 mm screw holes.
 * Run from an empty scratch directory. No vendor tools belong in the game.
 * Sculta bdf85539a2b458ba50e2acd92ec8a15d3bbc048b
 * Hullyeah da43dee73d5c20b9f2c15b2b71158d02223973be
 *
 * sculta eval --strict --out bezel.glb bezel.sculta
 * hullyeah eval --strict --load bezel.glb --out bezel-metric.glb bezel.hull
 * hullyeah inspect bezel-metric.glb
 * node pack-bezel.mjs bezel-metric.glb bezel.json
 *
 * Hullyeah converts Z-up millimetres to glTF Y-up metres. Its welded
 * topology is kept for auditing. At runtime the two planar faces use
 * separate normals so the retaining plate doesn't read as an inflated disc.
 */
import fs from 'node:fs';
import assert from 'node:assert/strict';

const [input, output] = process.argv.slice(2);
const buf = fs.readFileSync(input);
const size = offset => buf.readUInt32LE(offset);
assert.equal(buf.toString('ascii',0,4),'glTF');
assert.equal(size(4),2);
assert.equal(size(8),buf.length);
assert.equal(size(16),0x4e4f534a);
const end = 20+size(12);
const doc = JSON.parse(buf.toString('utf8',20,end));
assert.equal(size(end+4),0x004e4942);
assert.equal(end+8+size(end),buf.length);
assert.equal(doc.meshes.length,1);
assert.deepEqual(doc.nodes,[{mesh:0,name:'bezel'}]);
const part = doc.meshes[0].primitives[0];

function data(id,components,type) {
  const a = doc.accessors[id], v = doc.bufferViews[a.bufferView];
  assert.equal(a.componentType,type);
  assert.equal(a.type,components===3?'VEC3':'SCALAR');
  assert.equal(v.buffer,0);
  assert(!a.sparse && !v.byteStride);
  const start=end+8+(v.byteOffset||0)+(a.byteOffset||0);
  assert(a.count*components*4+(a.byteOffset||0)<=v.byteLength);
  return Array.from({length:a.count*components},(_,i)=>type===5126?
    buf.readFloatLE(start+4*i):buf.readUInt32LE(start+4*i));
}

// Five-micron units retain circular cuts and keep near-coplanar faces flat.
const xyz=data(part.attributes.POSITION,3,5126).map(v=>Math.round(v*200000));
const ix=data(part.indices,1,5125);
assert.equal(xyz.length,3*384);
assert.equal(ix.length,3*784);
assert(xyz.every(Number.isSafeInteger));
assert(ix.every(i=>i>=0 && i<xyz.length/3));
for (let k=0;k<3;k++) {
  const coord=xyz.filter((_,i)=>i%3===k);
  const extent=k===1?900:7000;
  assert.equal(Math.min(...coord),-extent);
  assert.equal(Math.max(...coord),extent);
}

const arcs=new Set();
let volume=0;
for(let k=0;k<ix.length;k+=3) {
  const face=ix.slice(k,k+3);
  for(let j=0;j<3;j++) {
    const x=face[j],y=face[(j+1)%3],edge=x+':'+y;
    assert(x!==y && !arcs.has(edge));
    arcs.add(edge);
  }
  const [[x,y,z],[u,v,w],[l,m,n]]=face.map(i=>xyz.slice(3*i,3*i+3));
  const signed=x*(v*n-w*m)+y*(w*l-u*n)+z*(u*m-v*l);
  volume+=signed/(6*200**3);
}
for(const edge of arcs)assert(arcs.has(edge.split(':').reverse().join(':')));
assert.equal(1-(xyz.length/3-arcs.size/2+ix.length/3)/2,5);
assert(Math.abs(volume-12227.2)<6);
fs.writeFileSync(output,JSON.stringify({xyz,ix})+'\n',{flag:'wx'});
console.log('Sculta bezel • holes and central opening verified •',volume.toFixed(2),'mm³');
