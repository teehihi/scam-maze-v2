import { isLastSportBay } from './lastSportBays';
import { isQuietCorner } from './quietCorners';
import { isFineDetails } from './fineDetails';
import { isFourSide } from './fourSideConcessions';
import { isGroundWardrobe } from './groundAndWardrobe';
import { isLocalSpecialist, localSpecialistMark } from './localSpecialists';
import { kivaraName, kivaraUnit } from './maisonKivara';
import { nagoleafMark, nagoleafUnit } from './nagoleaf';
import { tachHourMark, tachHourUnit } from './tachHour';
import { fairwayMark, fairwayUnit } from './fairwayLine';
import { waveBrushMark, waveBrushUnit } from './waveBrush';
import { legumiMark, legumiUnit } from './legumiPantry';
import { threadwingIvory, threadwingMark, threadwingUnit } from './threadwing';
import { sunwinkUnit } from './sunwinkStudio';
import { pearlSteepBerry, pearlSteepName, pearlSteepUnit, pearlSteepWood } from './pearlSteep';
import { mavemontStreetPanels, mavemontUnit } from './mavemont';
import { nordveltLinen, nordveltMark, nordveltUnit } from './nordvelt';
import { saobiteInk, saobiteName, saobiteUnit, saobiteYellow } from './saobite';
import { capsuleFinishes, isCapsuleUnit, recherieCheck } from './modernista';
import { dsqubedTracks, dsqubedUnit } from './dsqubed';
import { b2FixtureBrand } from './tenantIdentity';
import { xyzUnit } from './xyzStage';
import { annomCafeUnit, annomHeader, annomMarketUnit } from './annom';
import {
  Atelier,
  black,
  brass,
  Finish,
  glass,
  light,
  locate,
  nickel,
  paint,
  steel,
  veneer,
  type Skin,
} from './atelier';
import { apparelFront } from './apparel';
import { entryReturn, leLoiWindow } from './arcade';
import { salonCeiling, salonThreshold } from './l1/shoeSalon';
import { clubCeiling } from './l1/clubFittings';
import { serviceLeaf, servicePanel } from './l1/servicePanels';
import { bodyCare, facesVoid, catering, rotated, valuables, type Room } from './fit';
import { borderDistance, point, type Bay } from './geometry';
import { teaFascia, teaFloor, teaReturn } from './gardenPlan';
import { horologyFront } from './horology';
import { waveUnit } from './sushiPlan';
import { waveFront } from './sushiFront';
import { familyCeiling } from './familyCeiling';
import { bookHead, bookCeiling } from './bookShop';
import { restaurantHead, restaurantWindow, restaurantSoffit } from './diningFront';
import { marketFront } from './diningMarket';
import { teaCeiling } from './teaShop';
import { esselyraUnit } from './esselyra';
import { veracielUnit } from './maisonVeraciel';
import { penwickRoweUnit } from './penwickRowe';
import { shiromeiUnit } from './shiromei';
import { crestvaneUnit } from './crestvane';
import { torenNoirUnit } from './torenNoir';
import { evorianUnit } from './evorian';
import { loomfiveUnit } from './loomfive';
import { armannoParfumUnit } from './armannoParfum';
import { paulierCeiling, paulierFace, paulierUnit } from './paulier';
import { teaBoutiqueUnit } from './teaWorthGoldBoutique';
import { alluverraUnit } from './alluverraCacao';
import { clefUnit } from './clefDeSoie';
import { moriyuzuCanopy, moriyuzuFascia, moriyuzuUnit } from './moriyuzu';
import { opticFront } from './optics';
import { GROUND, type Deck } from './plan';
import type { Space } from './programme';
import { interiorScheme, type Scheme } from './shopStyles';
import { norikasaUnit } from './norikasa';
import { balimiuUnit, blokoniqUnit } from './blokoniqBalimiu';
import { stanveilUnit } from './stanveil';
import { tamotrekUnit } from './tamotrek';
import { kivaferUnit } from './kivafer';
import { jenPelloUnit } from './jenPello';
import { kidfoliaUnit } from './kidfolia';
import { nacreLucentUnit } from './nacreLucent';
import { apertureBowUnit } from './apertureBow';
import { hasVanity, vanityFront } from './vanity';
import type { Mill } from './studio';
import { lowlandsFront, lowlandsUnit } from './lowlands';
import { starducksFront, starducksUnit } from './starducks';
import { stylo } from './stylo';
import { swarovitStand, swarovitUnit } from './swarovit';
import { cnjEntranceSign, cnjLockup, cnjUnit } from './cnj';

const warm = light(0xffe5ac, 1.88);
const sill = steel(0x736e66, 0.28);
const blackOut = paint(0x252126, Finish.enamel, 0.43);
const trim = steel(0x594d44, 0.33);
const plaster = paint(0xf4ede2, Finish.stone, 0.48);
const red = paint(0xa51f1b, Finish.enamel, 0.35);
const cold = light(0xe8efff, 1.9);
const bakeryHoney = paint(0xe7ad40, Finish.enamel, 0.43);
const bakeryBlue = 0x1849b9;
const bakeryBlueEdge = 0x102e6c;
const catinatTeal = paint(0x124143, Finish.enamel, 0.48);
const catinatOak = veneer(0x9b6241);
const lacrocsGreen = paint(0x274e39, Finish.enamel, 0.44);
const denimWalnut = veneer(0x513428);
const perfumeInk = steel(0x292624, 0.42);
const longjumpGreen = paint(0x315842, Finish.enamel, .39);
const fujiframeInk = steel(0x2d3437, .42);
const caratierRed = paint(0x722826, Finish.enamel, .42);
const hermooseCopper = paint(0x9f4c31, Finish.enamel, .43);
const bearberryIndigo = paint(0x192c53, Finish.enamel, .46);
const rabbitsPink = paint(0xbc416d, Finish.enamel, .40);
const coutureBronze = steel(0xa48047, .43);
const runningNavy = paint(0x172c54, Finish.enamel, .43);
const adistrideMetal = steel(0x87909b,.36);
const adistrideInk = paint(0x171f2a,Finish.enamel,.45);
const adistrideBlue = light(0x5597ed,.85);
const nykeOrange = paint(0xb75228,Finish.enamel,.47);
const glassEdge = glass(0x407578, 0.48);

function service(a: Atelier, b: Bay, y: number, h: number, depth: number, detail: boolean) {
  a.block(b, 0, y + h * 0.5, 0, b.width, h, depth, plaster);
  // Indented metal service doors and illuminated reveals around the core.
  const faces = [
    rotated(b, 0, -depth / 2, b.width),
    rotated(b, 0, depth / 2, b.width, Math.PI),
    rotated(b, -b.width / 2, 0, depth, -Math.PI / 2),
    rotated(b, b.width / 2, 0, depth, Math.PI / 2),
  ];
  for (const f of faces) {
    const span = f.width;
    a.block(f, 0, y + 0.085, -0.028, span, 0.17, 0.052, sill);
    a.block(f, 0, y + h - 0.18, -0.036, span, 0.07, 0.079, warm);
    const n = Math.ceil(span / 2.08);
    for (let i = 1; i < n; i++) {
      const u = span * (i / n - 0.5);
      a.block(f, u, y + h * 0.5, -0.022, 0.037, h - 0.12, 0.046, i % 3 ? trim : warm);
    }
    if (detail) servicePanel(a,f,y,h);
    if (span < 5.4) continue;
    const pivot = -span * 0.5 + 1.72;
    a.block(f, pivot, y + 1.27, -0.042, 2.19, 2.54, 0.081, trim);
    for (const k of [-1, 1]) {
      a.block(f, pivot + k * 0.51, y + 1.245, -0.091, 1.005, 2.48, 0.022, steel(0x938879, 0.49));
      if (detail) serviceLeaf(a,f,y,pivot,k);
      else a.block(f, pivot + k * 0.1, y + 1.09, -0.14, 0.037, 0.56, 0.078, nickel);
    }
  }
}

function glazing(
  a: Atelier,
  b: Bay,
  y: number,
  h: number,
  st: Scheme,
  fine: boolean,
  restaurant: boolean,
  collection = false,
) {
  const w = b.width;
  const parts = collection ? 4 : Math.max(1, Math.round(w / (restaurant ? 1.04 : 1.81)));
  const rail = restaurant ? st.cabinetry : st.trim;
  const raised = restaurant ? 0.56 : 0.077;
  a.block(b, 0, y + raised / 2, 0, w, raised, 0.175, rail);
  a.face(b, 0, y + (h + raised) * 0.5, 0, w, h - raised, st.glazing);
  for (let i = 0; i <= parts; i++) {
    // A clear pane per pair of looks. Avoid a seam through each face.
    const u = collection && i > 0 && i < parts ? ((i - 2) * (w - 2.135)) / 3 + 0.085 : w * (i / parts - 0.5);
    if (restaurant || i === 0 || i === parts)
      a.block(b, u, y + h * 0.5, 0, restaurant ? 0.071 : 0.037, h, 0.12, rail);
    else if (fine) a.block(b, u, y + h * 0.5, 0, 0.016, h - 0.08, 0.021, glassEdge);
  }
  if (!fine) return;
  if (restaurant) {
    for (const y0 of [1.09, 2.54]) a.block(b, 0, y + y0, 0, w, 0.034, 0.12, rail);
  } else {
    for (const v of [-1, 1]) a.block(b, 0, y + 0.128, v * 0.016, w, 0.015, 0.015, nickel);
    for (const u of [-w * 0.5 + 0.125, w * 0.5 - 0.125])
      a.block(b, u, y + h - 0.072, 0, 0.162, 0.144, 0.067, steel(0x6b6661));
  }
}

function teaLintel(a: Atelier, s: Space, st: Scheme, y: number, h: number, mill: Mill, fine: boolean) {
  const height = 2.87,
    cap = h - height;
  for (const f of [teaFascia, teaReturn]) {
    const w = f.width,
      margin = f === teaReturn ? 0.029 : 0.103;
    a.block(f, 0, y + height + cap * 0.5, margin, w + 0.055, cap, 0.275, st.fascia);
    a.block(f, 0, y + height + 0.037, margin - 0.068, w + 0.05, 0.076, 0.371, st.trim);
    a.block(f, 0, y + height - 0.016, margin - 0.073, w - 0.02, 0.025, 0.288, st.lamp);
    a.block(f, 0, y + h - 0.11, margin - 0.144, w - 0.048, 0.026, 0.078, brass);
    mill.print.phucLuoi(a, f, 0, y + height + cap * 0.52, margin - 0.144, Math.min(w * 0.43, cap - 0.22, 0.77));
    if (fine) {
      const n = Math.floor(w / 0.169);
      for (let j = 0; j < n; j++)
        a.block(
          f,
          ((j + 0.5) / n - 0.5) * w,
          y + height + 0.133,
          margin - 0.128,
          0.058,
          0.117,
          0.111,
          st.cabinetry,
        );
    }
  }
  for (const k of [-1, 1])
    a.block(s.front, k * (s.entry / 2 + 0.062), y + height * 0.5, 0.12, 0.121, height, 0.263, st.trim);
  a.rug(s.front, 0, y + 0.016, 0.116, s.entry, 0.369, st.trim);
  return height;
}

function frontSign(a: Atelier, s: Space, st: Scheme, y: number, h: number, mill: Mill, fine: boolean) {
  const b = s.front,
    w = s.width,
    food = catering(s.use),
    lh = Math.min(h - 0.71, s.form === 'food' ? 2.56 : food ? 2.87 : 3.24);
  const cap = h - lh;
  const bright = s.use === 'cosmetics' || s.use === 'tech' || s.use === 'sport';
  const unicoolEntrance = s.id === 'L4-10' && s.form === 'portal';
  const beard = s.id === 'B2-06';
  const bossy = s.id === 'L1-15';
  const lacrocs = s.id === 'L2-17';
  const leafys = s.id === 'L3-44', joMelon = s.id === 'L1-14';
  const longjump = s.id === 'L1-11', caratier = s.id === 'L1-10', chanelle = s.id === 'L1-20';
  const versnake = s.id === 'L2-18', rabbits = s.id === 'B2-05';
  const basics = s.id === 'L3-38', adistride = s.id === 'L3-39', nyke = s.id === 'L3-40';
  const upperPerformance = s.id === 'L4-23';
  const rail = upperPerformance ? adistrideMetal : s.id===pearlSteepUnit ? pearlSteepBerry : adistride ? adistrideMetal : basics ? runningNavy : rabbits ? rabbitsPink : versnake ? coutureBronze : bossy || chanelle ? blackOut : lacrocs ? lacrocsGreen : joMelon ? perfumeInk : longjump ? longjumpGreen : st.trim;
  const head = upperPerformance ? adistrideInk : s.id===pearlSteepUnit ? pearlSteepWood : s.id === cnjUnit ? st.lining : adistride ? adistrideMetal : bossy || chanelle || versnake ? blackOut : leafys ? denimWalnut : (beard || unicoolEntrance || lacrocs || joMelon || longjump || caratier || rabbits || basics) ? plaster : st.fascia;
  a.block(b, 0, y + lh + cap * 0.5, 0.099, w, cap, 0.268, head);
  a.block(b, 0, y + lh + 0.015, 0.057, w, 0.062, 0.461, rail);
  if (s.use === 'wc') {
    mill.print.sign(a, b, 0, y + lh + 0.37, -0.055, 1.57, 0.52, 'WC', 0xfffded, 3);
    for (const k of [-1, 1]) a.block(b, (k * s.entry) / 2, y + lh / 2, 0.142, 0.09, lh, 0.39, st.trim);
    return lh;
  }
  const height = Math.min(0.665, cap * 0.57);
  if (s.id === 'L2-07' && mill.print.hasSuppliedSign(s.id)) {
    const artH = .44, back = s.depth - .15, signY = y + Math.min(3.24, h - .44);
    a.block(b,0,signY,back,.035+artH*3,artH+.026,.024,paint(0x786559,Finish.enamel,.64));
    mill.print.suppliedSign(s.id,a,b,0,signY,back-.016,artH);
  } else if (['L1-09','L2-06','L2-25'].includes(s.id) && mill.print.hasSuppliedSign(s.id)) {
    const artH = Math.min(s.id==='L2-25' ? .58 : .53,cap*.74,w*.20);
    const centre = y+lh+cap*.51, u = s.id==='L2-25' ? w*.09 : 0;
    const surface = s.id==='L1-09' ? 0x656361 : s.id==='L2-06' ? 0x696b66 : 0x222524;
    a.block(b,u,centre,-.042,artH*3+.052,artH+.032,.024,paint(surface,Finish.enamel,.54));
    mill.print.suppliedSign(s.id,a,b,u,centre,-.058,artH);
  } else if (s.id === moriyuzuUnit) {
    moriyuzuFascia(a,s,mill,y,lh,cap);
  } else if (s.id === nordveltUnit) {
    const artH=Math.min(.72,cap*.82,w*.22), centre=y+lh+cap*.51;
    a.block(b,0,centre,-.039,artH*3+.091,artH+.047,.052,nordveltLinen);
    nordveltMark(mill.print,a,b,0,centre,-.069,artH*3,artH);
  } else if (s.id === paulierUnit) {
    paulierFace(a,s,mill,y,lh,cap);
  } else if (mill.print.hasSuppliedSign(s.id)) {
    const centre = y+lh+cap*.51, artH = Math.min(.72,cap*.82,w*.22);
    a.block(b,0,centre,-.039,artH*3+.091,artH+.047,.052,head);
    mill.print.suppliedSign(s.id,a,b,0,centre,-.069,artH);
  } else if (s.form === 'portal') {
    if (unicoolEntrance) {
      // Suspend both tiles just inside and below the lintel, above head height.
      const signY = y + lh - 0.30;
      const v = 0.11;
      for (const u of [-0.27, 0.27]) {
        a.block(b,u,signY,v,0.49,0.49,0.09,red);
        a.block(b,u,signY+0.31,v,0.025,0.14,0.026,trim);
        a.block(b,u,y+lh+0.052,v,0.10,0.024,0.105,trim);
      }
      mill.print.unicoolGarment(a,b,0.27,signY,v-0.05,0.468);
      mill.print.unicool(a,b,-0.27,signY,v-0.05,0.468);
      a.block(b, 0, y + h - 0.15, -0.043, w - 0.07, 0.026, 0.042, warm);
    } else {
      a.block(b, 0, y + lh + cap * 0.5, -0.083, 1.53, 1.42, 0.2, red);
      mill.print.sign(a, b, 0, y + lh + cap * 0.5, -0.192, 1.39, 0.531, s.name, 0xfffef2, 3, 1.9);
    }
  } else if (s.id === 'L1-08') {
    // Raised ivory artwork on the existing charcoal retail header.
    mill.print.couch(a,b,0,y+lh+cap*0.5,-0.041,Math.min(0.61,cap*0.68));
  } else if (s.id === 'L1-03') {
    const signY = y + lh + cap * .5;
    mill.print.vuituoiMark(a,b,-1.83,signY,-.041,Math.min(.53,cap*.55));
    mill.print.vuituoiWord(a,b,.30,signY,-.041,Math.min(.34,cap*.50));
  } else if (bossy) {
    mill.print.bossy(a,b,0,y+lh+cap*.5,-0.041,Math.min(.60,cap*.62));
  } else if (lacrocs) {
    const signY = y + lh + cap * .5;
    mill.print.lacrocsMark(a,b,-1.48,signY,-.041,Math.min(.43,cap*.53));
    mill.print.lacrocsWord(a,b,.27,signY,-.041,Math.min(.37,cap*.48));
  } else if (leafys) {
    mill.print.leafys(a,b,0,y+lh+cap*.51,-.041,Math.min(.72,cap*.73));
  } else if (joMelon) {
    mill.print.joMelon(a,b,0,y+lh+cap*.5,-.041,Math.min(.77,cap*.71));
  } else if (longjump) {
    mill.print.longjump(a,b,0,y+lh+cap*.5,-.041,Math.min(.76,cap*.70));
  } else if (caratier) {
    const cy = y + lh + cap * .5;
    const height = Math.min(.51,cap*.51);
    a.block(b,0,cy,-.046,Math.min(3.5,w*.73),height+.23,.073,caratierRed);
    mill.print.caratier(a,b,0,cy,-.087,height);
  } else if (chanelle) {
    const cy=y+lh+cap*.5;
    mill.print.chanelleMark(a,b,-1.57,cy,-.041,Math.min(.57,cap*.63));
    mill.print.chanelleWord(a,b,.43,cy,-.041,Math.min(.39,cap*.51));
  } else if (versnake) {
    const cy=y+lh+cap*.5;
    const crest=Math.min(.74,cap*.63);
    a.block(b,-1.27,cy,-.047,crest+.06,crest+.06,.054,plaster);
    mill.print.versnake(a,b,-1.27,cy,-.079,crest);
    mill.print.versnakeWord(a,b,.53,cy,-.041,Math.min(.39,cap*.46));
    for (const k of [-1,1]) {
      a.block(b,k*w*.326,cy,-.044,w*.195,.017,.018,coutureBronze);
      a.block(b,k*w*.398,cy,-.046,.068,.068,.023,coutureBronze);
    }
  } else if (s.id === cnjUnit) {
    cnjEntranceSign(a,b,y+lh+cap*.51,cap,mill);
  } else if (nyke) {
    // The photographed flagship is glazed and dark-framed; keep this bay's opening.
    const cy = y+lh+cap*.54, logoHeight = Math.min(.64,cap*.70);
    a.block(b,0,cy,-.056,logoHeight*438/85+.32,logoHeight+.142,.054,blackOut);
    mill.print.nyke(a,b,0,cy,-.087,logoHeight);
    for (const k of [-1,1]) {
      a.block(b,k*(w*.38),cy,-.044,w*.145,.023,.018,nykeOrange);
    }
  } else if (adistride) {
    const cy = y+lh+cap*.54;
    const logoHeight = Math.min(.55,cap*.65);
    const panelWidth = logoHeight*480/68+.38;
    a.block(b,0,cy,-.055,panelWidth,logoHeight+.18,.073,adistrideInk);
    mill.print.adistride(a,b,0,cy,-.095,logoHeight);
    const ribbon=(w-panelWidth)*.42;
    for (const k of [-1,1]) {
      a.block(b,k*(panelWidth+ribbon)*.5,y+lh+.12,-.043,ribbon-.16,.023,.022,adistrideBlue);
    }
  } else if (basics) {
    const cy = y + lh + cap * .53;
    const height = Math.min(.74,cap*.69);
    const plate = height * 192 / 47 + .36;
    a.block(b,0,cy,-.057,plate,height+.20,.061,plaster);
    mill.print.basics(a,b,0,cy,-.094,height);
    // Recessed-looking enamel rails carry the running-store accent, not LED strips.
    for (const k of [-1,1]) {
      a.block(b,k*(plate*.5+.73),cy,-.044,1.02,.025,.021,runningNavy);
    }
  } else if (s.id===xyzUnit) {
    const cy=y+lh+cap*.5,h=Math.min(.83,cap*.81);
    a.block(b,0,cy,-.038,h*3+.15,h+.08,.071,head);
    mill.print.xyzGrandstep(a,b,0,cy,-.081,h);
  } else if (s.id===annomMarketUnit || s.id===annomCafeUnit) {
    annomHeader(a,b,y+lh+cap*.5,cap,mill,s.id===annomCafeUnit);
  } else if (rabbits) {
    mill.print.baskinRabbits(a,b,0,y+lh+cap*.50,-.041,Math.min(.97,cap*.78));
  } else if (beard) {
    // Warm yellow pelmet and blue lettering, matched to the B2 bakery reference.
    const centre = y + lh + cap * 0.52;
    a.block(b,0,y+lh+0.064,-0.074,w-0.035,0.118,0.085,bakeryHoney);
    a.block(b,0,y+h-0.092,-0.048,w-0.035,0.105,0.063,bakeryHoney);
    mill.print.beardMamas(a,b,1.82,centre,-0.051,Math.min(0.66,cap*0.58));
    mill.print.sign(a,b,-0.25,centre+0.056,-0.050,3.54,0.377,'Beard Mama’s',bakeryBlueEdge,4,0.16);
    mill.print.sign(a,b,-0.25,centre+0.075,-0.065,3.54,0.362,'Beard Mama’s',bakeryBlue,4,0.72);
    mill.print.sign(a,b,-0.25,centre-0.209,-0.051,2.16,0.124,'BÁNH SU KEM',0x203d68,3,0.26);
  } else {
    mill.print.sign(
      a,
      b,
      0,
      y + lh + cap * 0.5,
      -0.041,
      Math.min(w * 0.83, 6.78),
      height,
      upperPerformance ? s.displayName ?? s.name : s.id===pearlSteepUnit ? pearlSteepName : s.id === sunwinkUnit ? s.displayName ?? s.name : s.name,
      st.logo,
      st.style,
      st.logo < 0x777777 ? 0.07 : 1.29,
    );
  }
  if (!fine) return lh;
  const entrance = s.entry * 0.5;
  const quietFrame = upperPerformance || bossy || lacrocs || leafys || joMelon || longjump || chanelle || versnake || basics || adistride || nyke || s.id === 'L3-28';
  if (bossy) {
    // Keep the screen behind the glazing and clear of the door and mannequins.
    const screenU = -(w * .5 - .62);
    a.block(b,screenU,y+1.61,.30,.93,2.40,.075,blackOut);
    mill.print.bossyScreen(a,b,screenU,y+1.61,.254,.86,2.24);
  }
  if (quietFrame) {
    // Keep the public opening dark at the perimeter; the actual
    // shop track lights read through the glass instead of an LED outline.
    a.block(b, 0, y + lh - 0.046, 0.075, w - 0.055, 0.035, 0.145, rail);
  } else {
    a.block(b, 0, y + lh - 0.046, 0.024, w - 0.055, 0.026, 0.197, bright ? cold : st.lamp);
  }
  a.block(b, 0, y + h - 0.116, -0.046, w - 0.051, 0.033, 0.027, rail);
  for (const k of [-1, 1]) {
    a.block(b, k * (w * 0.5 - 0.083), y + lh * 0.5, 0.121, 0.158, lh, 0.342, adistride ? adistrideMetal : bossy || chanelle || versnake ? blackOut : longjump ? longjumpGreen : lacrocs || joMelon || basics ? plaster : leafys ? denimWalnut : st.fascia);
    a.block(b, k * (entrance + 0.042), y + lh * 0.5, 0.117, 0.088, lh, 0.304, rail);
    if (!food && !quietFrame) {
      a.block(b, k * (w * 0.5 - 0.193), y + lh * 0.5, 0.033, 0.027, lh, 0.04, st.lamp);
      a.block(b, k * (entrance + 0.053), y + lh * 0.5, -0.041, 0.024, lh, 0.025, st.lamp);
    }
  }
  a.rug(b, 0, y + 0.018, 0.121, s.entry, 0.36, st.trim);
  if (food) {
    // Timber lintel, canopy rafters and soft split curtains at Japanese stalls.
    const beams = Math.min(42, Math.floor(w / 0.38));
    for (let j = 0; j < beams; j++)
      a.block(b, ((j - (beams - 1) / 2) * w) / beams, y + lh + 0.042, 0.34, 0.063, 0.126, 1.28, st.cabinetry);
    if (s.use === 'noodles' || s.use === 'sushi' || s.use === 'grill') {
      const slits = Math.ceil(s.entry / 0.667);
      for (let i = 0; i < slits; i++) {
        const x = s.entry * ((i + 0.5) / slits - 0.5);
        const len = lh - 2.19 + 0.043 * Math.sin(i);
        a.block(b, x, y + lh - len * 0.5, 0.321, s.entry / slits - 0.024, len, 0.033, st.fabric);
        a.face(b, x, y + lh - len + 0.048, 0.302, s.entry / slits - 0.024, 0.019, 0xe3b869);
      }
      const curtainY=y+lh-(lh-2.19)*.5;
      if(!(s.id==='B2-38'&&mill.print.suppliedSign(s.id,a,b,0,curtainY,.29,Math.min(.236,s.entry*.72/3))))
      mill.print.sign(
        a,
        b,
        0,
        curtainY,
        0.29,
        s.entry * 0.72,
        0.251,
        b2FixtureBrand(s.id, s.name, 'curtain'),
        0xf5e6b7,
        st.style,
        0.34,
      );
    }
  }
  return lh;
}

// Only these seven existing gallery-side lease plates carry renamed public tenants.
const publicGalleryPlates = new Set(['L1-03', 'L1-04', 'L1-08', 'L1-09', 'L3-36', 'L3-37', 'L5-23']);

function galleryWindow(
  a: Atelier,
  wall: Bay,
  s: Space,
  y: number,
  h: number,
  st: Scheme,
  mill: Mill,
  fine: boolean,
) {
  const span = wall.width,
    b = rotated(wall, 0, 0, span, Math.PI);
  const food = catering(s.use);
  const height = food ? 2.66 : 3.04;
  glazing(a, b, y, height, st, fine, food, s.id === 'L1-21');
  const cap = h - height;
  a.block(b, 0, y + height + cap * 0.5, 0, span, cap, 0.216, st.fascia);
  a.block(b, 0, y + height, -0.057, span - 0.056, 0.055, 0.262, st.trim);
  a.block(b, 0, y + height - 0.048, 0.181, span - 0.081, 0.023, 0.064, st.lamp);
  const panels = Math.max(1, Math.round(span / 9.4));
  for (let j = 0; j < panels; j++) {
    const u = ((j - (panels - 1) / 2) * span) / panels;
    if(s.id==='L1-21' && mill.print.suppliedSign(s.id,a,b,u,y+height+cap*.5,-.116,Math.min(.47,cap*.54))) continue;
    if (s.id === 'L2-25' && j !== 1) {
      // A single wordmark and a pair of narrow brass sunbursts.
      for (let i = -10; i <= 10; i++) {
        const h = 0.112 + Math.pow(Math.cos(i * 0.226), 2) * 0.394;
        a.block(b, u + i * 0.093, y + height + cap * 0.5, -0.115, 0.054, h, 0.023, brass);
      }
      continue;
    }
    if (s.id === 'L2-25' && mill.print.suppliedSign(s.id, a, b, u, y + height + cap * 0.5, -0.116, Math.min(cap * 0.58, 0.646))) continue;
    mill.print.sign(
      a,
      b,
      u,
      y + height + cap * 0.5,
      -0.116,
      Math.min(4.91, (span * 0.76) / panels),
      Math.min(cap * 0.58, 0.646),
      publicGalleryPlates.has(s.id) ? s.displayName ?? s.name : s.name,
      st.logo,
      st.style,
      st.logo < 0x777777 ? 0.084 : 1.31,
    );
  }
  for (let j = 0; j <= panels; j++) {
    const u = (span - 0.18) * (j / panels - 0.5);
    a.block(b, u, y + h * 0.5, -0.012, 0.18, h, 0.27, st.trim);
    a.block(b, u, y + h * 0.5, -0.159, 0.031, h - 0.23, 0.027, st.lamp);
  }
}
function islands(a: Atelier, d: Deck, s: Space, mill: Mill, st: Scheme, close: boolean) {
  const w = s.width,
    depth = s.depth,
    y = d.y;
  if (s.use === 'reception') return;
  if (s.id === swarovitUnit) return swarovitStand(a, rotated(s.front,0,depth*.5,w),y,mill);
  const long = Math.max(depth, w),
    span = Math.min(long - 0.2, 5.3);
  const b = rotated(s.front, 0, depth * 0.5, span, depth > w ? Math.PI / 2 : 0);
  const hermoose = s.id === 'L1-32';
  const bearberry = s.id === 'L1-35';
  const upper = y + (hermoose || bearberry ? 2.62 : s.use === 'perfume' || s.use === 'cosmetics' ? 2.45 : 2.75);
  if (s.id !== stylo.unit && s.variant % 4 === 1 && s.depth > 3.5 && !bodyCare(s.use)) return;
  const catinat = s.id === 'B2-23';
  const fujiframe = s.id === 'L3-50';
  const halfHeight = catinat || hermoose || bearberry ? .302 : fujiframe ? .267 : .214;
  a.block(b, 0, upper, 0, span, halfHeight * 2, 0.26, s.id===threadwingUnit ? threadwingIvory : s.id === saobiteUnit ? saobiteYellow : s.id === 'L1-38' ? paint(0xa69b8d, Finish.enamel, .42) : catinat ? catinatTeal : fujiframe ? plaster : hermoose ? hermooseCopper : st.fascia);
  for (const sign of [-1, 1]) {
    if (s.id===threadwingUnit) {
      threadwingMark(mill.print,a,b,0,upper,sign*.137,span-.16,.382,sign>0);
      continue;
    }
    if((s.id==='B1-18'||s.id==='B1-19') && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.38,sign>0)) continue;
    if(isLocalSpecialist(s.id)){
      localSpecialistMark(mill.print,a,s.id,b,0,upper,sign*.137,span-.14,.378,sign>0);
      continue;
    }
    if(isGroundWardrobe(s.id)&&mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.38,sign>0)) continue;
    if(isFourSide(s.id) && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.38,sign>0)) continue;
    if(isFineDetails(s.id)&&mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.38,sign>0)) continue;
    if(isQuietCorner(s.id)&&mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.38,sign>0)) continue;
    if(isLastSportBay(s.id)&&mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.38,sign>0)) continue;
    if(s.id===legumiUnit){
      legumiMark(mill.print,a,b,0,upper,sign*.137,span-.14,.378,sign>0);
      continue;
    }
    if (s.id === nagoleafUnit) {
      nagoleafMark(mill.print,a,b,0,upper,sign*.137,span-.16,.38,sign>0);
      continue;
    }
    if (s.id === tachHourUnit) {
      tachHourMark(mill.print,a,b,0,upper,sign*.137,span-.16,.382,sign>0);
      continue;
    }
    if (s.id === waveBrushUnit) {
      waveBrushMark(mill.print,a,b,0,upper,sign*.137,span-.17,.382,sign>0);
      continue;
    }
    if (s.id === saobiteUnit) {
      if (!mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,Math.min(.385,(span-.16)/3),sign>0))
        mill.print.sign(a,b,0,upper,sign*.137,span-.16,.322,saobiteName,saobiteInk,3,.35,sign>0);
      continue;
    }
    if (bearberry) {
      mill.print.bearberryMark(a,b,-sign*.94,upper,sign*.137,.486,sign>0);
      mill.print.bearberryWord(a,b,sign*.30,upper,sign*.137,.227,sign>0);
      a.block(b,0,upper-halfHeight+.044,sign*.134,span-.08,.042,.024,bearberryIndigo);
      continue;
    }
    if (hermoose) {
      mill.print.hermoose(a,b,0,upper,sign*.137,.548,sign>0);
      continue;
    }
    if (fujiframe) {
      const scale = Math.min(.375,span*.81*68/448);
      mill.print.fujiframe(a,b,0,upper,sign*.137,scale,sign>0);
      a.block(b,0,upper+halfHeight-.032,sign*.128,span-.065,.048,.031,fujiframeInk);
      a.block(b,0,upper-halfHeight+.034,sign*.131,span-.065,.043,.031,fujiframeInk);
      continue;
    }
    if (s.id===stanveilUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.39,sign>0)) continue;
    if (catinat) {
      mill.print.catinat(a,b,0,upper,sign*.137,.56,sign>0);
      // Ribbed wood arches sit within the existing suspended fascia footprint.
      for (const k of [-1, 1]) {
        const offset = k * (span * .32);
        for (let j = -9; j <= 9; j++) {
          const u = j * .059;
          const rise = .29 * Math.sqrt(Math.max(0,1-(u/.55)**2));
          a.block(b,offset+u,upper-.165+rise*.5,sign*.134,.056,rise+.055,.022,catinatOak);
        }
      }
      continue;
    }
    if (s.id===nacreLucentUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.399,sign>0)) continue;
    if (s.id===apertureBowUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.398,sign>0)) {
      for (const k of [-1,1]) a.block(b,0,upper+k*.199,sign*.12,span-.124,.012,.021,st.trim);
      continue;
    }
    if (s.id===kidfoliaUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.395,sign>0)) continue;
    if (s.id===jenPelloUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.396,sign>0)) continue;
    if (s.id===kivaferUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.398,sign>0)) {
      const thermalRed=paint(0xac473e,Finish.enamel,.42,.10);
      for (const k of [-1,1]) a.block(b,k*span*.348,upper-.170,sign*.126,span*.187,.027,.021,thermalRed);
      continue;
    }
    if(s.id===fairwayUnit){
      fairwayMark(mill.print,a,b,0,upper,sign*.137,span-.16,.388,sign>0);
      continue;
    }
    if (s.id === kivaraUnit) {
      if (!mill.print.suppliedSign(s.id, a, b, 0, upper, sign * .137, .396, sign > 0))
        mill.print.sign(a, b, 0, upper, sign * .137, span - .16, .322, kivaraName, st.logo, 3, .17, sign > 0);
      continue;
    }
    if (s.id===tamotrekUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.39,sign>0)) continue;
    if ((s.id===blokoniqUnit || s.id===balimiuUnit) &&
        mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.39,sign>0)) continue;
    if (s.id===norikasaUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.398,sign>0)) {
      for (const k of [-1,1]) a.block(b,0,upper+k*.199,sign*.12,span-.101,.012,.023,st.trim);
      continue;
    }
    if (s.id===teaBoutiqueUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.396,sign>0)) continue;
    if (s.id===alluverraUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.389,sign>0)) {
      // Parallel warm foil rails remain in the original suspended sign envelope.
      for (const k of [-1,1]) a.block(b,0,upper+k*.196,sign*.117,span-.08,.017,.027,st.trim);
      continue;
    }
    if (s.id===clefUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.395,sign>0)) continue;
    if (s.id===armannoParfumUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.402,sign>0)) continue;
    if (s.id===esselyraUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.394,sign>0)) continue;
    if (s.id===veracielUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.405,sign>0)) {
      for (const k of [-1,1]) a.block(b,k*span*.323,upper-.163,sign*.126,span*.151,.018,.023,st.trim);
      continue;
    }
    if (s.id===penwickRoweUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.398,sign>0)) continue;
    if (s.id===shiromeiUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.395,sign>0)) continue;
    if (s.id===crestvaneUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.399,sign>0)) {
      for (const k of [-1,1]) a.block(b,k*span*.295,upper-.142,sign*.123,span*.172,.015,.022,st.trim);
      continue;
    }
    if (s.id===torenNoirUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.399,sign>0)) continue;
    if (s.id===loomfiveUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.396,sign>0)) continue;
    if (s.id===evorianUnit && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,.396,sign>0)) continue;
    if (['B1-12','B1-13','B2-26','B2-43','L1-38'].includes(s.id) && mill.print.suppliedSign(s.id,a,b,0,upper,sign*.137,s.id==='L1-38'?.388:.365,sign>0)) continue;
    mill.print.sign(
      a,
      b,
      0,
      upper,
      sign * 0.134,
      span - 0.16,
      0.322,
      s.name,
      st.logo,
      st.style,
      st.logo < 0x777777 ? 0.07 : 1.32,
      sign > 0,
    );
  }
  const rodLength = d.soffit - upper - halfHeight;
  for (const k of [-1, 1])
    a.block(b, k * span * 0.39, upper + halfHeight + rodLength * 0.5, 0, 0.018, rodLength, 0.018, st.trim);
  a.block(b, 0, upper - halfHeight - .014, 0, span - 0.032, 0.028, 0.216, catinat ? warm : st.lamp);
  if (close && Math.min(w, depth) > 3.2) {
    const t = Math.min(1.39, Math.min(w, depth) * 0.4);
    for (const k of [-1, 1]) {
      a.block(b, 0, upper + 0.15, t * k, span, 0.076, 0.071, st.trim);
      a.block(b, 0, upper + 0.102, t * k, span, 0.025, 0.054, st.lamp);
      a.block(b, span * 0.5 * k, upper + 0.15, 0, 0.056, 0.073, t * 2, st.trim);
    }
  }
}

/** A second pedestrian-facing shop window is needed where the store backs
 * onto the street. Put the display between the lease line and public glass. */
function streetWindow(a: Atelier, s: Space, st: Scheme, d: Deck, mill: Mill, fine: boolean) {
  if (d !== GROUND) return;
  const { front: b, width: w, depth } = s;
  const [x, z] = point(b, 0, depth);
  const street = d.walls.find(
    (wall) => borderDistance(wall, x, z) < 0.96 && Math.abs(b.dx * wall.dx + b.dz * wall.dz) > 0.93,
  );
  if (!street) return;
  const outside = rotated(b, 0, depth - 0.026, w, Math.PI);
  if (street === d.walls[26]) return leLoiWindow(a, s, outside, mill, fine);
  const y = d.y,
    span = Math.min(w - 0.16, 11.4);
  a.block(outside, 0, y + 2.31, 0, w - 0.03, 4.62, 0.06, st.fascia);
  for (const k of [-1, 1]) {
    a.block(outside, k * (span * 0.5 - 0.08), y + 2.07, -0.057, 0.133, 4.12, 0.075, st.trim);
    a.block(outside, k * (span * 0.5 - 0.18), y + 1.96, -0.065, 0.031, 3.69, 0.046, st.lamp);
  }
  if (!fine) return;
  if (s.id === mavemontUnit) return mavemontStreetPanels(a,outside,y,span,mill);
  if(s.id==='L1-29'){
    // Use the salon's existing display facing; no public artwork or salon geometry changes.
    for(const k of [-1,1]){
      const u=k*span*.262;
      a.block(outside,u,y+1.98,-.059,span*.35,3.08,.045,st.lining);
      a.block(outside,u,y+1.134,-.088,span*.318,.034,.044,st.trim);
      mill.print.suppliedSign(s.id,a,outside,u,y+2.08,-.087,Math.min(.30,span*.10));
    }
    mill.print.suppliedSign(s.id,a,outside,0,y+3.904,-.098,Math.min(.52,(span-.23)/3));
    return;
  }
  if(s.id==='L1-21'){
    a.block(outside,0,y+2.313,-.054,span-.087,4.42,.060,st.backing);
    mill.print.suppliedSign(s.id,a,outside,0,y+3.904,-.098,Math.min(.537,(span-.25)/3));
    return;
  }
  const n = span > 7 ? 3 : 1;
  for (let i = 0; i < n; i++) {
    const u = ((i - (n - 1) / 2) * span) / 3.2;
    a.block(outside, u, y + 1.95, -0.063, 1.61, 3.17, 0.09, blackOut);
    mill.print.poster(a, outside, u, y + 1.95, -0.11, 1.51, 3.06, (st.print + i) % 8);
  }
  mill.print.sign(a, outside, 0, y + 3.904, -0.098, w - 0.7, 0.537, s.name, st.logo, st.style, 1.5);
}

function shopLights(a: Atelier, d: Deck, b: Bay, depth: number, st: Scheme, food: boolean, metal: Skin) {
  const h = d.soffit - 0.13,
    w = b.width;
  const rows = Math.max(1, Math.round(w / 3.3)),
    lamps = Math.max(1, Math.round(depth / 2.44));
  for (let i = 0; i < rows; i++) {
    const x = w * ((i + 0.5) / rows - 0.5);
    a.block(b, x, h, depth * 0.5, 0.069, 0.081, depth - 0.95, metal);
    for (let j = 0; j < lamps; j++) {
      const v = (depth * (j + 0.5)) / lamps;
      const p = locate(b, x, h, v);
      if (food && i % 2 === 1) {
        a.tube(p, locate(b, x, h - 0.75, v), 0.013, black, 5);
        a.round(p[0], h - 0.845, p[2], 0.216, 0.251, metal, 9, 0.06);
        a.round(p[0], h - 0.982, p[2], 0.154, 0.031, st.lamp, 9);
      } else {
        a.round(p[0], h - 0.119, p[2], 0.081, 0.2, metal, 6);
        a.round(p[0], h - 0.23, p[2], 0.064, 0.035, st.lamp, 6);
      }
    }
  }
}

/** The cross-atrium pass preserves fronts, backs and the silhouette of
 * window fittings. It never needs the stock, counters or current-floor kit. */
export function storeFront(a: Atelier, d: Deck, { s, walls }: Room, mill: Mill, fine: boolean) {
  const { front: b, form, use, width: w, depth } = s;
  const y = d.y,
    h = d.soffit - y,
    st = interiorScheme(s);
  if (use === 'core') {
    service(a, walls[0].b, y, h, depth,d===GROUND && fine);
    return;
  }
  if (form === 'island') {
    if (d.label === 'L5') return marketFront(a,d,s,mill,fine);
    if (s.id === 'L2-50') return horologyFront(a, d, s, mill.print, fine);
    if (s.id === 'L2-49' || s.id === 'L2-51') return apparelFront(a, d, s, mill.print, fine);
    if (hasVanity(s)) return vanityFront(a, d, s, mill.print, fine);
    islands(a, d, s, mill, st, fine);
    if (fine && depth > 1.7) a.rug(b, 0, y + 0.014, depth * 0.5, w, depth, st.floor);
    return;
  }
  if (s.id===waveUnit) {
    for(const part of walls)if(part.kind!=='window')a.block(part.b,0,y+h/2,0,part.b.width,h,part.depth,st.lining);
    return waveFront(a,d,s,mill.print,fine);
  }
  const food = catering(use),
    open = form === 'open';
  const restaurant = d.label === 'L5' && food;
  const lintel = restaurant ? restaurantHead(a,d,s,mill,st,fine) : open
    ? h
    : s.id === 'L4-14'
      ? bookHead(a, d, s, mill.print, fine)
      : s.id === 'L4-16'
        ? teaLintel(a, s, st, y, h, mill, fine)
        : s.id === 'B1-27'
          ? opticFront(a, s, y, d.soffit, mill.print, fine)
          : frontSign(a, s, st, y, h, mill, fine);
  // Open café: suspend the plaque inside the existing bay above the clear aisle.
  if(open && mill.print.hasSuppliedSign(s.id)){
    const artH=Math.min(.56,w*.15),signY=d.soffit-.435,v=.42;
    a.block(b,0,signY,v,artH*3+.097,artH+.065,.091,st.fascia);
    for(const k of [-1,1])a.block(b,k*.56,signY+artH*.61,v,.025,.379,.028,st.trim);
    mill.print.suppliedSign(s.id,a,b,0,signY,v-.052,artH);
  }
  if (s.id === lowlandsUnit) lowlandsFront(a,d,s,mill);
  if (s.id === starducksUnit) starducksFront(a,d,s,mill,fine);
  for (const { b: f, kind, depth: t } of walls) {
    if (kind === 'window') {
      if(restaurant) restaurantWindow(a, f, s, y, lintel, st, fine, mill);
      else glazing(a, f, y, lintel, st, fine, food);
      continue;
    }
    if ((kind === 'back' || kind === 'side') && (facesVoid(f) || entryReturn(s, f))) {
      galleryWindow(a, f, s, y, h, st, mill, fine);
      continue;
    }
    const finish = kind === 'back' ? st.end : kind === 'privacy' ? veneer(0x7c5741) : st.lining;
    a.block(f, 0, y + h * 0.5, 0, f.width, h, t, finish);
    if (!fine) continue;
    a.block(f, 0, y + 0.081, 0, f.width, 0.162, t + 0.022, sill);
    if (kind === 'back' || kind === 'side') {
      // Exposed side reveals use the same cladding as the gallery fascia.
      const parts = Math.max(1, Math.round(f.width / 1.44));
      for (let i = 1; i < parts; i++) {
        const u = (i / parts - 0.5) * f.width;
        a.block(
          f,
          u,
          y + h * 0.5,
          t * 0.5 + 0.009,
          i % 3 === 0 ? 0.048 : 0.012,
          h - 0.16,
          0.013,
          i % 3 === 0 ? warm : trim,
        );
      }
      a.block(f, 0, y + h - 0.24, t * 0.5 + 0.014, f.width, 0.042, 0.028, st.lamp);
    }
  }
  streetWindow(a, s, st, d, mill, fine);
  if (!fine) return;
  const rim = valuables(use) || bodyCare(use) ? brass : st.trim;
  const floor = form === 'portal' ? veneer(0xc58d5d) : st.floor;
  if (s.id === 'L4-16') a.plane(teaFloor, y + 0.012, floor);
  else a.rug(b, 0, y + 0.012, depth * 0.5, w - 0.085, depth - 0.082, floor);
  if (s.id === 'L1-02') salonThreshold(a,b,y,depth,w,lintel,h);
  if (s.id === 'B1-06') recherieCheck(a,s,y);
  if (restaurant) return restaurantSoffit(a,d,s,st);
  if (d.label === 'L3' && familyCeiling(a, d, s, st)) return;
  if (s.id === 'L4-14') return bookCeiling(a, d, s);
  if (s.id === 'L4-15' || s.id === 'L4-16') return teaCeiling(a, d, s, mill.print);
  if (!open) {
    a.block(b, 0, d.soffit - 0.049, depth * 0.5, w - 0.17, 0.092, depth - 0.27, st.ceiling);
    if (s.id === dsqubedUnit) return dsqubedTracks(a, d, b, depth);
    if (s.id === paulierUnit) paulierCeiling(a,s,y,d.soffit);
    if (s.id === moriyuzuUnit) moriyuzuCanopy(a,s,y,d.soffit);
    if (isCapsuleUnit(s.id)) capsuleFinishes(a,s,y,d.soffit);
    a.block(b, 0, d.soffit - 0.127, 0.728, w - 0.56, 0.029, 0.064, st.lamp);
    for (const k of [-1, 1])
      a.block(b, k * (w * 0.5 - 0.46), d.soffit - 0.126, depth / 2, 0.067, 0.03, depth - 0.57, st.lamp);
    if (s.variant % 3 === 0 && use !== 'wc' && form !== 'portal') {
      const u = w * 0.5 - 0.053;
      const beard = s.id === 'B2-06';
      a.block(b, u, y + 2.665, -0.37, 0.082, 0.819, 0.828, beard ? bakeryHoney : s.id === 'L3-40' ? blackOut : s.id === 'L3-39' ? adistrideInk : s.id === 'L1-10' ? caratierRed : s.id === 'L1-20' ? blackOut : s.id === 'L2-18' || s.id === 'B2-05' || s.id === 'L3-38' ? plaster : st.fascia);
      for (const k of [-1, 1]) {
        const sign = rotated(b, u, -0.37, 0.76, (k * Math.PI) / 2);
        if (beard) mill.print.beardMamas(a,sign,0,y+2.665,-0.048,0.55);
        else if (s.id === xyzUnit) mill.print.xyzGrandstep(a,sign,0,y+2.665,-.048,.218);
        else if (mill.print.hasSuppliedSign(s.id)) mill.print.suppliedSign(s.id,a,sign,0,y+2.665,-.048,.218);
        else if (s.id === cnjUnit) cnjLockup(a,sign,0,y+2.60,-.048,.224,mill);
        else if (s.id === 'L1-03') mill.print.vuituoiMark(a,sign,0,y+2.665,-0.048,.47);
        else if (s.id === 'L3-40') mill.print.nyke(a,sign,0,y+2.665,-0.048,.134);
        else if (s.id === 'L3-39') mill.print.adistride(a,sign,0,y+2.665,-0.048,.095);
        else if (s.id === 'L3-38') mill.print.basics(a,sign,0,y+2.665,-0.048,.151);
        else if (s.id === 'L2-18') mill.print.versnake(a,sign,0,y+2.665,-0.048,.54);
        else if (s.id === 'B2-05') mill.print.baskinRabbits(a,sign,0,y+2.665,-0.048,.46);
        else if (s.id === 'L1-20') mill.print.chanelleMark(a,sign,0,y+2.665,-0.048,.34);
        else if (s.id === 'L1-10') mill.print.caratier(a,sign,0,y+2.665,-0.048,.181);
        else if (s.id === 'L1-11') mill.print.longjump(a,sign,0,y+2.665,-0.048,.28);
        else if (s.id === 'L3-44') mill.print.leafys(a,sign,0,y+2.665,-0.048,.28);
        else if (s.id === 'L1-14') mill.print.joMelon(a,sign,0,y+2.665,-0.048,.28);
        else if (s.id === 'L2-17') mill.print.lacrocsMark(a,sign,0,y+2.665,-0.048,.29);
        else if (s.id === 'L1-15') mill.print.bossy(a,sign,0,y+2.665,-0.048,.19);
        else mill.print.sign(a, sign, 0, y + 2.665, -0.048, 0.692, 0.367, s.id === sunwinkUnit ? 'SW' : s.name.slice(0, 2), st.logo, st.style, 1.37);
      }
    }
  }
  if (s.id==='L1-21') clubCeiling(a,b,depth,d.soffit);
  if (s.id==='L1-02') salonCeiling(a,b,y,w,depth);
  else if (use !== 'wc') shopLights(a, d, b, depth, st, food, rim);
}
