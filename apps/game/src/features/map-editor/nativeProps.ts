import type { Feature, Snapshot } from './types';

// The original private editor added these native handles outside the hashed road snapshot.
// Preserve their exact identities so imported replacements/deletions remain undoable.
const nativeProps: readonly Feature[] = [
  {"id":"base:prop:street-mesh:tree:51.19070:-0.57126","kind":"prop","propKind":"tree","geometry":"point","points":[[51.19070015497754,-0.5712639141992586]],"label":"Cây xanh","propAngle":0},
  {"id":"base:prop:street-mesh:tree:29.00000:29.00000","kind":"prop","propKind":"tree","geometry":"point","points":[[29,29]],"label":"Cây xanh","propAngle":0},
  {"id":"base:prop:street-mesh:tree:53.80000:-14.20000","kind":"prop","propKind":"tree","geometry":"point","points":[[53.8,-14.2]],"label":"Cây xanh","propAngle":0},
  {"id":"base:prop:street-mesh:tree:45.00000:-43.40000","kind":"prop","propKind":"tree","geometry":"point","points":[[45,-43.400000000000006]],"label":"Cây xanh","propAngle":0},
  // st-z-115, positive curb. The boulevard sampler starts at 15 m, then every 41 m.
  {"id":"base:prop:boulevard:bin:538.00000:118.97910","kind":"prop","propKind":"bin","geometry":"point","points":[[538,118.97910039163503]],"label":"Thùng rác","propAngle":0},
  {"id":"base:prop:ltt-native:sign:4.85000:12.50000","kind":"prop","propKind":"sign","geometry":"point","points":[[4.85,12.5]],"label":"Bảng hiệu vỉa hè","propAngle":304.3774677078494,"height":1},
  {"id":"base:prop:ltt-native:sign:4.85000:19.50000","kind":"prop","propKind":"sign","geometry":"point","points":[[4.85,19.5]],"label":"Bảng hiệu vỉa hè","propAngle":235.6225322921506,"height":1},
  {"id":"base:prop:alex-alley:alley-wall:8.85000:-12.47500","kind":"prop","propKind":"alley-wall","geometry":"point","points":[[8.85,-12.475]],"label":"Tường ngoài hẻm Alex · trái","propAngle":0,"height":5.64},
  {"id":"base:prop:alex-alley:alley-wall:8.85000:-10.02500","kind":"prop","propKind":"alley-wall","geometry":"point","points":[[8.85,-10.025]],"label":"Tường ngoài hẻm Alex · phải","propAngle":0,"height":5.64},
];

export function withNativePropHandles(snapshot: Snapshot): Snapshot {
  if (snapshot.base !== 'saigon-v2:b82b556e5ea25391') return snapshot;
  const ids=new Set(snapshot.features.map(f=>f.id));
  return {...snapshot,features:[...snapshot.features,...nativeProps.filter(f=>!ids.has(f.id))]};
}
