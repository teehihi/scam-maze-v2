import { CENTRE_LOT } from './site';
import { clamp, includes, panel, point, project, rect, sides, type Bay, type Point, type Ring } from './geometry';

export const ORIGIN_X = 509.5;
export const ORIGIN_Z = -33;
export const toWorld = ([x,z]: Point): Point => [x + ORIGIN_X, z + ORIGIN_Z];
export const localLot = rect(CENTRE_LOT.x0 - ORIGIN_X,CENTRE_LOT.z0 - ORIGIN_Z,
  CENTRE_LOT.x1 - ORIGIN_X,CENTRE_LOT.z1 - ORIGIN_Z);
export const PAVING_Y = .16;
export const STREET = 2;
export const SLAB = .34;
export const ROOF = 28.32;

// Approximate fits to the seven visitor maps. Register on the moving stairs,
// never on individual tenant boundaries, which move between plan revisions.
const lower: Ring = [
  [-89,13],[-55,-42],[-49,-44.5],[35,-44.5],[35,20],[36,20],
  [36,46.8],[-32,46.8],[-32,18],[-74,18],
];
const podium: Ring = [
  [-53.3,-37.4],[-40,-44.5],[21.6,-44.5],[21.6,41.6],[14.4,41.6],
  [14.4,47.5],[-81.1,47.5],[-81.1,42.6],[-88.6,35.3],[-91.3,32.2],
];
const arcade: Ring = [
  [-53.3,-37.4],[-40,-44.5],[-28,-44.5],[-25,-41.6],[4,-41.6],[4,-24.2],
  [11.5,-24.2],[11.5,-41.6],[21.6,-41.6],[21.6,41.6],[17.8,41.6],
  [17.8,29],[16.6,25.4],[11,20.6],[5,19.6],[5,28.8],[6.2,31.7],[6.2,41.1],
  [-28.8,40.5],[-31,42.4],[-31,47.5],[-81.1,47.5],[-81.1,42.6],
  [-85.9,42.6],[-90.7,37.1],[-88.6,33.4],[-91.3,32.2],
];
const garden: Ring = [
  [-53.3,-37.4],[-40,-44.5],[21.6,-44.5],[21.6,41.6],[14.4,41.6],
  [14.4,47.5],[-33,47.5],[-33,9.7],[-44.8,9.7],[-44.8,17.7],
  [-56,17.7],[-56,19.7],[-61.5,19.7],[-69.8,36.9],[-91.3,32.2],
];
const dining: Ring = [
  [-53.3,-37.4],[-40,-44.5],[21.6,-44.5],[21.6,41.6],[14.4,41.6],
  [14.4,47.5],[-33,47.5],[-33,9.7],[-67.6,9.7],[-77,6],
];
export const PODIUM = podium;
export const ATRIUM: Ring = [[-21.4,13.7],[8.15,13.7],[8.15,26.2],[-19.1,30.3]];
export const TERRACE: Ring = [[-78,7.85],[-64,10.8],[-44.8,10.8],...garden.slice(9)];
export const TOWERS = [
  // The oblique office wall is also the garden's southeast limit. The
  // old rectangular proxy crossed the lower garden by more than 70 m².
  { id:'pasteur', base:[[-61.5,19.7],[-41,19.7],[-41,42.5],[-65.3,42.5],
    [-67.1,42.13],[-68.6,41.14],[-69.53,39.62],[-69.8,38.34],[-69.8,36.9]] as Ring,
    top:106, bottom:16.92 },
  { id:'office', base:rect(-36,-39,-6,-11.5), top:111.8, bottom:ROOF },
  { id:'suites', base:rect(-6,-39,12.5,-11.5), top:164, bottom:ROOF },
  { id:'crown', base:rect(-20,-39.2,-5.7,-11.3), top:168, bottom:111.8 },
];

const datums = [
  { id:-2, label:'B2', y:-9.08, outline:lower, en:'Food hall & market', vi:'Ẩm thực và siêu thị' },
  { id:-1, label:'B1', y:-4.28, outline:lower, en:'Accessories & beauty', vi:'Phụ kiện và làm đẹp' },
  { id: 1, label:'L1', y:  .72, outline:arcade, en:'Luxury & cosmetics', vi:'Thời trang cao cấp và mỹ phẩm' },
  { id: 2, label:'L2', y: 6.52, outline:podium, en:'Fashion & timepieces', vi:'Thời trang và đồng hồ' },
  { id: 3, label:'L3', y:11.72, outline:podium, en:'Sport, home & family', vi:'Thể thao, gia dụng và gia đình' },
  { id: 4, label:'L4', y:16.92, outline:garden, en:'Books, technology & garden', vi:'Sách, công nghệ và sân vườn' },
  { id: 5, label:'L5', y:22.12, outline:dining, en:'Restaurants', vi:'Nhà hàng' },
] as const;
export type LevelCode = typeof datums[number]['label'];
export const LEVELS = datums.map((level, index) => {
  const nextY = datums[index+1]?.y ?? ROOF;
  const soffit = nextY - (index === 2 || index === 6 ? 1.12 : .94);
  return { ...level, index, nextY, soffit, walls:sides(level.outline) };
});
export type Deck = typeof LEVELS[number];
export const GROUND = LEVELS[STREET];

export function nearestDeck(y: number): Deck {
  for (let i=0;i<LEVELS.length-1;i++) if (y < (LEVELS[i].y+LEVELS[i+1].y)/2) return LEVELS[i];
  return LEVELS[LEVELS.length-1];
}

/** Door centres and approach aprons are offsets along the actual wall. */
function entrance(id: string, wall: number, offset: number, span: number, opening: number, steps: number, apron: number) {
  const side = GROUND.walls[wall];
  return { id, wall, offset, line:panel(side,offset,0,span), opening, steps, apron };
}
export const ENTRANCES = [
  entrance('department',0,0,12.8,5.2,4,3.05),
  entrance('pasteur',17,7.4,14.8,5.4,4,3.4),
  entrance('cube',23,0,7.2,3.4,4,2.85),
  entrance('le-loi',26,-2.25,9.8,4.4,4,3.1),
  entrance('drop-off',8,4,9.8,4.2,4,3.1),
];
export type Entrance = typeof ENTRANCES[number];

export function approachY(x: number, z: number) {
  if (includes(GROUND.outline,x,z)) return GROUND.y;
  for (const {line,apron} of ENTRANCES) {
    const [u,v] = project(line,x,z);
    if (v <= 0 && v >= -apron && Math.abs(u) < line.width/2) {
      // Flat landing plus a continuous support profile under the four nosings.
      return PAVING_Y + (GROUND.y-PAVING_Y)*clamp((v+apron)/1.52);
    }
  }
  return PAVING_Y;
}

// In both public lift banks the door is at v=0 and v increases into the cab.
export const LIFTS: Bay[] = [
  sideForLift(-28.4,11.85,1),
  sideForLift(-26.9,-21.8,1),
];
function sideForLift(x: number, z: number, dz: number): Bay { return {x,z,dx:0,dz,width:4.2}; }
export const CAB_DEPTH = 3.55;
export const shafts = LIFTS.map(b => rect(-b.width/2,0,b.width/2,CAB_DEPTH).map(([u,v])=>point(b,u,v)));

// Stacked flights incline in the same direction so that riders always have
// headroom. Each bank has independent treads and handrails in each direction.
export type Bank = Bay & { name:string; links:number[] };
export const BANKS: Bank[] = [
  { name:'atrium', x:-10.35,z:11.58,dx:1,dz:0,width:13.6,links:[1,2,3,4,5] },
  { name:'department', x:-41.2,z:-23.05,dx:0,dz:1,width:12.75,links:[0,1,2,3,4,5] },
  { name:'west', x:-72.25,z:27.45,dx:0,dz:-1,width:12.7,links:[2,3] },
  { name:'market', x:-4.45,z:23.5,dx:1,dz:0,width:12.8,links:[0] },
];
export const BANK_HALF = 1.74;
export const LANE = .85;
export const LINE_SPEED = .61;
export const COMB = 1.08;

export function flightCut(bank: Bank) {
  const half = bank.width/2 - .09;
  return rect(-half,-BANK_HALF,half,BANK_HALF).map(([u,v])=>point(bank,u,v));
}
export function cuts(deck: Deck) {
  return [...shafts, ...(deck.index>STREET ? [ATRIUM] : []),
    ...BANKS.filter(b=>b.links.includes(deck.index-1)).map(flightCut)];
}

// The treads level off ahead of both combs. Arc length, not horizontal speed,
// sets the drive rate, so the inclined handrails and treads stay in phase.
export function flight(bank: Bank, index: number) {
  const deck = LEVELS[index], rise = deck.nextY-deck.y;
  const run = bank.width - COMB*2, slope = Math.hypot(run,rise);
  const cos = run/slope, half = bank.width/2, length = slope+COMB*2;
  function at(s: number): Point {
    const t = clamp((s-COMB)/slope);
    const u = s < COMB ? s-half : s>length-COMB ? half+s-length : run*(t-.5);
    return [u,deck.y+rise*t];
  }
  const distance = (u:number) => u < -run/2 ? u+half : u > run/2 ? u-half+length : COMB+(u+run/2)/cos;
  return { deck,bank,rise,run,slope,half,length,at,distance };
}
export const FLIGHTS = BANKS.flatMap(b=>b.links.map(i=>flight(b,i)));
export type Flight = typeof FLIGHTS[number];
