// Scene 06. Two small, order-scoped Blender models: shared tableware, rice and
// sides, then only the selected main. The grip socket is the base of the tray
// directly under the plate; +Z faces Alex. Dimensions are in metres.
import { Box3, Group, Mesh, MeshStandardMaterial, Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mouthfuls, type RiceDish } from '../../../../game/narrative/chapter1/riceMeal';
import { disposeScene } from './scene-kit';
import { smallTableReflection } from './riceTableware';

export const RICE_MODELS = '/assets/chapter1/rice/';
const tableware = ['porcelain', 'tray', 'soup', 'nuocMam', 'traDa', 'chopsticks'] as const;
const names = mouthfuls.flat();

// This atlas is baked from the four actual protein silhouettes in export order.
// Each cell stores local diffuse contact only; the world still supplies lighting.
// No extra translucent meshes, shadow render passes or footprints moving with the spoon.
const contactRow: Record<RiceDish, number> = { pork: 0, egg: 1, chicken: 2, braised: 3 };
function plateContact(node: Object3D, dish: RiceDish, portions: Map<string, Object3D>) {
  const map = node instanceof Mesh && node.material.map;
  if (!map) return;
  const rice = mouthfuls.map(([name]) => portions.get(name)!);
  const last = portions.get('main4')!;
  const plated = last.position.clone();
  map.repeat.set(1/8, 1/4);
  map.offset.y = contactRow[dish] / 4;
  node.onBeforeRender = () => {
    let removed = 0;
    // A cooking tray is filled in a different order from Alex's bites. Do
    // not stamp a full cutlet under the tongs while it is still in the air.
    if (!last.visible || last.position.distanceToSquared(plated) > .000004) {
      map.offset.x = rice.length / 8;
      return;
    }
    while (removed < rice.length && !rice[removed].visible) removed++;
    map.offset.x = removed / 8;
  };
}

// The glass, rim, drink and ice have almost the same bounding sphere and all
// may sort at the same depth. Paint from the inside out even at grazing
// angles; otherwise depth values from the glass can wipe out the drink.
const transparentLayers: Record<string, number> = { Tea: 1, Ice: 2, Glass: 3, Meniscus: 4 };

async function load(name: 'setting' | RiceDish) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  return (await loader.loadAsync(RICE_MODELS + name + '.glb')).scene;
}

/**
 * Establish the gameplay sockets synchronously: a Continue can hide eaten
 * portions before the decoder finishes. Attach both models atomically so
 * partial loads never produce a floating main or an empty plate.
 */
export function makeRiceDish(dish: RiceDish, fetchModel = load) {
  const plate = new Group();
  plate.name = 'rice-plate:' + dish;
  const portions = new Map<string, Object3D>();
  for (const name of names) {
    const socket = new Group();
    socket.name = name;
    portions.set(name, socket);
    plate.add(socket);
  }

  let disposed = false;
  const ready = Promise.allSettled([fetchModel('setting'), fetchModel(dish)]).then(results => {
    const sources = new Group();
    for (const result of results) {
      if (result.status === 'fulfilled') sources.add(result.value);
    }
    try {
      if (disposed) return false;
      for (const result of results) if (result.status === 'rejected') throw result.reason;
      const parts = [...tableware, ...names].map(name => {
        const node = sources.getObjectByName(name);
        if (!node || !node.parent || node.parent.parent !== sources)
          throw new Error('Missing or nested part: ' + name);
        const bounds = new Box3().setFromObject(node);
        if (bounds.isEmpty()) throw new Error('Empty mesh: ' + name);
        return { name, node, bounds };
      });
      sources.traverse(node => {
        if (node instanceof Mesh) {
          node.receiveShadow = true;
          const material = node.material;
          node.castShadow = !material.transparent;
          if (material.transparent) {
            material.depthWrite = false;
            node.renderOrder = transparentLayers[material.name] ?? 0;
          }
          if (material instanceof MeshStandardMaterial && ['Glass','Tea','Ice','Meniscus'].includes(material.name)) {
            // Keep authored thick glass, ice islands and fluid geometry on
            // the existing movable socket. A small reflection probe and
            // angular optical shading avoid a second scene render for tea.
            const glass = material.name === 'Glass';
            const ice = material.name === 'Ice';
            const tea = material.name === 'Tea';
            material.envMap = smallTableReflection();
            material.envMapIntensity = glass ? .44 : ice ? .34 : tea ? .10 : .29;
            material.onBeforeCompile=shader=>{
              shader.vertexShader='varying vec3 vDrinkLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>',
                '#include <begin_vertex>\nvDrinkLocal=(modelMatrix*vec4(position,1.)).xyz-modelMatrix[3].xyz;');
              shader.fragmentShader='varying vec3 vDrinkLocal;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',
                '#include <normal_fragment_maps>\n'+(glass ? `
                  vec2 beadGrid=vec2(atan(vDrinkLocal.x,vDrinkLocal.z)*.030,vDrinkLocal.y)*476.;
                  vec2 tile=floor(beadGrid);
                  float seed=fract(sin(dot(tile,vec2(17.812,41.733)))*27183.);
                  vec2 d=(fract(beadGrid)-vec2(.26+.44*seed,.23+.46*fract(seed*29.)))*vec2(1.,.82);
                  float beadMask=step(.76,seed)*(1.-smoothstep(.027,.167,length(d)));
                  float microMist=(.5+.5*sin(5.*beadGrid.x+4.*sin(beadGrid.y*3.)))*.016;
                  float glancing=1.-abs(dot(normal,normalize(vViewPosition)));
                  float edge=.014+.24*pow(glancing,3.);
                  float bottom=1.-smoothstep(-.049,-.031,vDrinkLocal.y);
                  // Curved meniscus and a distinct weighted heel. Droplets
                  // contribute highlights; no opaque cloudy layer over tea.
                  vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);
                  normal=normalize(normal+.038*(d.x*normalize(dx)+d.y*normalize(dy))*beadMask);
                  diffuseColor.a=clamp(.015+edge+bottom*.047+microMist*.45+beadMask*.26,0.,.67);
                  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.86,.89),beadMask*.38+edge*.17);
                ` : ice ? `
                  float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
                  float core=.5+.5*sin(960.*vDrinkLocal.x+713.*vDrinkLocal.z+9.*sin(390.*vDrinkLocal.y));
                  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.87,.90),.13+edge*.24+core*.07);
                  diffuseColor.a=clamp(.27+edge*.22+core*.06,0.,.78);
                ` : tea ? `
                  float depth=1.-smoothstep(-.035,.026,vDrinkLocal.y);
                  float side=1.-abs(dot(normal,normalize(vViewPosition)));
                  vec3 absorption=exp(-vec3(.36,1.25,2.22)*(.25+depth*.97+side*.34));
                  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.57,.29,.095)*absorption,.42);
                  diffuseColor.a=clamp(.82+depth*.10+side*.04,.74,.96);
                ` : ''));
            };
            material.customProgramCacheKey=()=> 'rice-tea-optics-v2-'+material.name;
          }
          // The shallow cut edge is viewed almost lengthwise from the seat.
          if (material.name === 'Fibres') {
            if (material.map) material.map.anisotropy = 4;
            if (material.normalMap) material.normalMap.anisotropy = 4;
          }
        }
      });
      for (const {name, node, bounds} of parts) {
        const socket = portions.get(name);
        if (socket) {
          // The GLB is quantized and stores a dequantization scale on each
          // authored mesh. Leave that intact; spoon animations clone the socket.
          bounds.getCenter(socket.position);
          socket.position.y = bounds.min.y;
          node.position.sub(socket.position);
          node.name += '-food';
          socket.add(node);
        } else {
          plate.add(node);
        }
      }
      plateContact(plate.getObjectByName('porcelain')!, dish, portions);
      return true;
    } catch (error) {
      console.warn('Rice service could not load:', error);
      return false;
    } finally {
      // Includes either half of a failed load or a late response after teardown.
      disposeScene(sources);
    }
  });
  // After a successful attachment the restaurant owns the meshes and disposes
  // them with its table/handoff. A pending decoder must never repopulate them.
  return { plate, portions, ready, dispose() { disposed = true; } };
}
