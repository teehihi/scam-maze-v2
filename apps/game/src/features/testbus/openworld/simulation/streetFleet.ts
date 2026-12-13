import type { Group } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { fleetTextureLOD } from "./streetFleetTexture";
import { copyModel } from "./boardingProps";

export type StreetFleet = ReturnType<typeof createStreetFleet>;

/**
 * Only for the rigid street vehicles in an embedded, compatibility-budget world.
 * The three traffic layers previously re-decoded the same large embedded images.
 * Each consumer gets independent transforms and lamp materials. The source is
 * scoped to a single outdoor world; do not cache skinned NPCs here.
 */
export function createStreetFleet(textureLOD = false) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  if (textureLOD) loader.register(fleetTextureLOD);
  const sources = new Map<string, Promise<Group>>();
  const jobs: { url: string; parked: boolean; resolve: (model: Group) => void; reject: (e: unknown) => void }[] = [];
  let active = false, visible = false, disposed = false;
  const cancelled = () => new DOMException("Street world disposed", "AbortError");

  // Hold nonessential moving rigs under the curtain. After entry the ambient
  // queue can start several async jobs; cap actual concurrent decodes, too.
  function pump() {
    if (disposed || active) return;
    const next = jobs.findIndex(job => visible || job.parked);
    if (next < 0) return;
    const [job] = jobs.splice(next, 1);
    active = true;
    loader.loadAsync(job.url).then(({scene}) => {
      if (disposed) job.reject(cancelled());
      else job.resolve(scene);
    }, error => {
      sources.delete(job.url);
      job.reject(error);
    }).finally(() => {
      active = false;
      pump();
    });
  }

  async function load(url: string, parked = false) {
    if (disposed) throw cancelled();
    let source = sources.get(url);
    if (!source) {
      source = new Promise<Group>((resolve, reject) => jobs.push({url, parked, resolve, reject}));
      sources.set(url, source);
    } else if (parked && !visible) {
      const queued = jobs.find(job => job.url === url);
      if (queued) queued.parked = true;
    }
    pump();
    const scene = await source;
    if (disposed) throw cancelled();
    return {scene: copyModel(scene)};
  }

  return {
    load,
    start() { visible = true; pump(); },
    dispose() {
      disposed = true;
      sources.clear();
      for (const job of jobs.splice(0)) job.reject(cancelled());
    },
  };
}
