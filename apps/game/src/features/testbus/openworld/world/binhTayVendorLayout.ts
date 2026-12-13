import { BINH_TAY_ANNEX_DATUM, BINH_TAY_SOUTH_BAYS, BINH_TAY_SOUTH_TRADE_ROWS } from "./binhTayExpansionPlan";

// Shared in-game seafood shift. Dry goods and the quest counter keep their own hours.
export const fishShiftOpen = (hour: number) => hour >= 7 && hour < 16.5;

export const VENDOR_MODELS = ["market-crate", "insulated-box", "dial-scale", "taped-carton"] as const;
type VendorModel = (typeof VENDOR_MODELS)[number];
export type VendorSlot = { kind: VendorModel; x: number; y: number; z: number; yaw: number; size: number };
const p=(kind: VendorModel, x:number,y:number,z:number,yaw=0,size=1):VendorSlot=>({kind,x,y,z,yaw,size});
export const BINH_TAY_FRESH_BENCH_X=-32.06;
export const BINH_TAY_FRESH_BAYS = [
  {z:-87.7,d:2.58,kind:0,top:.76},{z:-80.1,d:3.16,kind:0,top:.63},{z:-72.3,d:2.77,kind:1,top:.89},
  {z:-64.2,d:2.36,kind:1,top:.89},{z:-56.6,d:2.23,kind:2,top:.81},{z:-51.5,d:2.37,kind:0,top:.76},
] as const;
// Breaks in the row are retained on both ends and at its side-street opening.
export const BINH_TAY_SUPPORT_BAYS = [
  {z:-83.8,d:1.88,kind:"sort"},
  {z:-76.0,d:1.65,kind:"fish"},
  {z:-67.9,d:1.75,kind:"prep"},
  {z:-60.3,d:1.72,kind:"eggs"},
] as const;

export function binhTayVendorSlots(southShift = 0, useMeatModels = false): VendorSlot[] {
  const g=BINH_TAY_ANNEX_DATUM,x=BINH_TAY_FRESH_BENCH_X;
  return [
    ...BINH_TAY_FRESH_BAYS.flatMap(({z,kind,top,d},i)=>{
      const cz=z+.53, back=x+.89;
      const s=i%2?.93:1;
      return [
        // Scales sit on the near edge of otherwise usable counters, dial toward the shopper.
        ...(useMeatModels && kind===1 ? [] : [p("dial-scale",x-.27,top,cz+(kind===1?.03:kind===2?1.01:-d*.45),-Math.PI/2,s)]),
        p("insulated-box",back,g,cz-d*.36,.19*(i%3-1),1.17),
        p("insulated-box",back-.03,g+.315,cz-d*.36+.04,-.13,1.08),
        p("market-crate",back,g,cz+d*.34,.32*(i%2?1:-1),1.15),
        ...(kind===2 || (useMeatModels && kind===1) ? [] : [p("market-crate",x+.02,g+.235,cz+.25,.26,1.06)]),
      ];
    }),
    ...BINH_TAY_SUPPORT_BAYS.flatMap(({z},i)=>[
      p(i===1?"insulated-box":"market-crate",x+.02,g,z-.34,Math.PI/2+.09,1.22),
      p("market-crate",x+.89,g,z+.35,.14-i*.13,1.22),
      ...(i===2?[p("insulated-box",x+.89,g+.292,z+.36,.08,1.08)]:
        [p("market-crate",x+.89,g+.301,z+.35,-.16,1.16)]),
    ]),
    // The open end alternates with the return worktop and reserve sacks.
    // Move the whole stack with its bay, keeping the fresh strip fixed.
    ...BINH_TAY_SOUTH_BAYS.flatMap((base,i)=>{
      const z=base+southShift, end=i%2 ? .82 : -.82;
      const {dry,housewares}=BINH_TAY_SOUTH_TRADE_ROWS;
      return [
        p("taped-carton",dry+.43,g,z+end,Math.PI/2+i*.11,1.16),
        p("taped-carton",dry+.40,g+.298*1.16,z+end+.01,Math.PI*.48),
        p("taped-carton",housewares-.45,g,z-end,Math.PI*1.46,1.13),
      ];
    }),
  ];
}
