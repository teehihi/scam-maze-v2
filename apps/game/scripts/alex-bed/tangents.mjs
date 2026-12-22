// Bake the same tangent basis used by the Three.js glTF tooling.
// Read non-indexed little-endian float32 position, normal and UV blocks from stdin.
import { readFileSync } from "node:fs";
import { BufferAttribute, BufferGeometry } from "three";
import * as MikkTSpace from "three/addons/libs/mikktspace.module.js";
import { computeMikkTSpaceTangents } from "three/addons/utils/BufferGeometryUtils.js";

const data = readFileSync(0);
const count = data.byteLength / (8 * 4);
if (!Number.isInteger(count) || count % 3 || !count) throw new Error("Expected complete triangles");
const values = new Float32Array(data.buffer, data.byteOffset, count * 8);
const geometry = new BufferGeometry();
geometry.setAttribute("position", new BufferAttribute(values.subarray(0, 3 * count), 3));
geometry.setAttribute("normal", new BufferAttribute(values.subarray(3 * count, 6 * count), 3));
geometry.setAttribute("uv", new BufferAttribute(values.subarray(6 * count), 2));
await MikkTSpace.ready;
computeMikkTSpaceTangents(geometry, MikkTSpace);
const result = geometry.getAttribute("tangent").array;
process.stdout.write(Buffer.from(result.buffer, result.byteOffset, result.byteLength));
