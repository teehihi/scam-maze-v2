import { surfaceBrand, tenantCampaign } from './campaignArtwork';
import { isLastSportBay, lastSportMark, lastSportStock } from './lastSportBays';
import { isQuietCorner, quietMark, quietStock } from './quietCorners';
import { isFineDetails, fineMark, fineStock } from './fineDetails';
import { isFourSide, fourSideMark, fourSideStock } from './fourSideConcessions';
import { isGroundWardrobe, groundMark, groundWardrobeRail, groundWardrobeStock } from './groundAndWardrobe';
import { isLevelThreeEdit, l3EditMark, l3EditRail, l3EditStock } from './levelThreeEdit';
import { isIntlQuad, quadMark, quadRail, quadStock } from './internationalQuad';
import { isLocalSpecialist, localSpecialistMark, localSpecialistStock } from './localSpecialists';
import { marlowScreenMarks, marlowShelf, marlowUnit } from './marlowJunction';
import { dynaireItem, dynaireMark, dynaireUnit } from './dynaire';
import { tachHourFace, tachHourScreen, tachHourStock, tachHourUnit } from './tachHour';
import { arcadeSpecialistMark, arcadeSpecialistStock, isArcadeSpecialist } from './arcadeSpecialists';
import { b1AtelierScreen, b1AtelierSign, b1AtelierStock, isB1Atelier } from './b1FashionAteliers';
import { fairwayBackdrop, fairwayFoldStock, fairwayMark, fairwayRailStock, fairwayUnit } from './fairwayLine';
import { waveBrushCounter, waveBrushUnit } from './waveBrush';
import { pepperBoxMark, pepperBoxUnit } from './pepperBox';
import { kivaraFoldStock, kivaraName, kivaraRailStock, kivaraUnit } from './maisonKivara';
import { leLoiPerfumePanel } from './leLoiPerfumePanels';
import { kenzooCampaign, kenzooUnit } from './kenzooPrint';
import { nordveltLinen, nordveltMark, nordveltUnit } from './nordvelt';
import { threadwingIvory, threadwingScreen, threadwingShelf, threadwingUnit, threadwingWood } from './threadwing';
import { sunwinkCampaign, sunwinkStock, sunwinkUnit } from './sunwinkStudio';
import { isModernistaUnit, modernistaCheckout, modernistaFeature, modernistaRail, modernistaStock, recherieModel } from './modernista';
import { mirrorCrateCheckout, mirrorCrateIsland, mirrorCrateUnit, mirrorCrateWall } from './mirrorCrate';
import { mavemontCheckout, mavemontItem, mavemontUnit } from './mavemont';
import { veracielCounter, veracielUnit } from './maisonVeraciel';
import { penwickCounter, penwickPanel, penwickRoweUnit } from './penwickRowe';
import { shiromeiCounter, shiromeiUnit } from './shiromei';
import { crestvaneCounter, crestvaneUnit } from './crestvane';
import { torenCounter, torenPanel, torenNoirUnit } from './torenNoir';
import { evorianCabinet, evorianScreen, evorianUnit } from './evorian';
import { loomfiveCabinet, loomfiveUnit } from './loomfive';
import { kisaragiScreen, kisaragiUnit } from './kisaragi';
import { nagoleafScreen, nagoleafUnit } from './nagoleaf';
import { legumiMark, legumiScreen, legumiShelf, legumiUnit } from './legumiPantry';
import { hopMilk, jellyHopMark, jellyHopUnit } from './jellyHop';
import { esselyraCounter, esselyraPanel, esselyraUnit } from './esselyra';
import { casiqoCounter, casiqoScreen, casiqoUnit } from './casiqo';
import { armannoParfumSales, armannoParfumUnit } from './armannoParfum';
import { coSaiThanhSales, coSaiThanhScreen, coSaiThanhUnit } from './coSaiThanh';
import { clefCounter, clefUnit } from './clefDeSoie';
import { golfEditorial, golfPalette, golfStock, isGolfUnit } from './golfRetail';
import { isTravelBathUnit, lusshDisplay, lusshStock, lusshUnit, rimoraStock, rimoraUnit, travelBathCheckout, travelBathFeature } from './travelBath';
import { isWestFashionUnit, westFashionCheckout, westFashionClothing, westFashionFeature, westFashionPlinth, westFashionRailMetal, westFashionRunway } from './westFashion';
import { clovettaItem } from './clovetta';
import { dsqubedDenimWall, dsqubedPlinth, dsqubedRunway, dsqubedUnit } from './dsqubed';
import { leLoiBeautySign } from './tenantIdentity';
import { boutiqueCafe } from './l1/cafe';
import { chronometers, vitrine } from './l1/bijoux';
import { fragranceSet, houseFragrance } from './l1/parfums';
import { displayLining, displayWall, shelfFittings } from './l1/cabinets';
import { rivageCabinetStock, rivagePilot, rivageUnit, rivageWall } from './rivageTravel';
import { hurovaTill, hurovaUnit } from './hurova';
import { homeEditorialTill, isHomeEditorial } from './homeEditorial';
import { kittyCheckout, kittyPlinth, kittyUnit, kittyWall } from './kittyKensington';
import { xyzFeature, xyzShoeWall, xyzUnit } from './xyzStage';
import { annomMarketUnit, annomSectionStock, annomShelf } from './annom';
import { finchProxy, finchSales, finchTill, finchUnit, finchWall, finchWindow } from './atelierFinch';
import { g2foldPlinth, g2foldRail, g2foldTill, g2foldUnit, g2foldWall, g2foldWindow } from './g2fold';
import { skiffHost, skiffUnit } from './skiffSiam';
import { katsuIoriHost, katsuIoriUnit } from './katsuIori';
import { trufavoHost, trufavoUnit } from './trufavo';
import { chilvanaItem, chilvanaTill, chilvanaUnit } from './chilvana';
import { mianvellItem, mianvellTill, mianvellUnit } from './mianvell';
import { pleatKoviaItem, pleatKoviaTill, pleatKoviaUnit } from './pleatKovia';
import { briscoviItem, briscoviUnit } from './briscovi';
import { jacqoraItem, jacqoraUnit } from './jacqora';
import { softstrideItem, softstrideUnit } from './softstride';
import { samsonivaItem, samsonivaTill, samsonivaUnit } from './samsoniva';
import { bosoundItem, bosoundTill, bosoundUnit } from './bosound';
import { apertureBowCounter, apertureBowUnit } from './apertureBow';
import { denyrkPlinth, denyrkRail, denyrkTill, denyrkUnit, denyrkWall, denyrkWindow } from './denyrk';
import { alluverraScreen, alluverraShelf, alluverraUnit } from './alluverraCacao';
import { lowlandsFence, lowlandsUnit } from './lowlands';
import {
  crystalEdge, crystalGlass, crystalInk, crystalLamp, crystalPad, crystalSilver,
  swarovitCaseFace, swarovitStock, swarovitUnit,
} from './swarovit';
import { nacreLucentStock, nacreLucentCasePlaque, nacreLucentScreen, nacreLucentUnit } from './nacreLucent';
import { cnjCaseFace, cnjLockup, cnjStock, cnjUnit, cnjWallSign } from './cnj';
import { stylo, styloCasePlaque, styloStock } from './stylo';
import { Atelier, black, Finish, glass, light, locate, paint, porcelain, steel } from './atelier';
import { arcadeShelf, entryReturn } from './arcade';
import { atelierBags } from './l1/bags';
import { tillDetails } from './l1/checkout';
import { luggageDetails, travelMill } from './l1/baggage';
import { salonDesk, salonMill, salonTable, salonWall } from './l1/shoeSalon';
import { bagBay, bagPlinth, bagShelf, leatherHouse, returnPanelling } from './l1/leatherHouse';
import { type AddKit } from './assemblies';
import { beautyCounter, beautyIsland, beautyScreen, beautySilhouette } from './cosmetics';
import { informationDesk } from './concourse';
import { folded, garmentsOnRail, mannequin } from './clothing';
import { windowModel } from './collection';
import { collectibleBay, collectibleFeature } from './collectibles';
import { porcelainBay, porcelainFeature, porcelainWindow } from './porcelain';
import { bodyCare, facesVoid, garments, rotated, valuables, type Item, type Room } from './fit';
import type { Bay } from './geometry';
import { shoeArcade } from './footwear';
import { cameraKioskStock, retailStock } from './products';
import type { Space, Use } from './programme';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';
import { washroom } from './washroom';
import { collectionWindow } from './windowDisplay';

const lamp = light(0xffecd3, 2.32),
  metal = steel(0x545258, 0.29);
const displayGlass = glass(0xcadbd8, 0.15),
  edge = glass(0x6eaaa5, 0.73);
const white = paint(0xf7f1e5, Finish.enamel, 0.33);
const neutral = paint(0xd9d3c3, Finish.stone, 0.42);
const velvet = paint(0x3a2e31, Finish.fabric, 0.79);
const sportTillMarks = {
  'L3-38': { mark: 'basics', aspect: 192 / 47, board: paint(0xd8c9b7, Finish.stone, 0.47) },
  'L3-39': { mark: 'adistride', aspect: 480 / 68, board: black },
  'L3-40': { mark: 'nyke', aspect: 438 / 85, board: black },
} as const;

export type Joinery = {
  a: Atelier;
  st: Scheme;
  y: number;
  soffit: number;
  s: Space;
  mill: Mill;
  put: AddKit;
};
export function terminal(a: Atelier, b: Bay, u: number, h: number, v: number) {
  const p = rotated(b, u, v, 0.4);
  a.block(p, 0, h + 0.012, 0, 0.243, 0.024, 0.156, black);
  a.block(p, 0, h + 0.115, 0, 0.049, 0.21, 0.044, metal);
  a.block(p, 0, h + 0.267, 0, 0.393, 0.253, 0.04, black);
  a.face(p, 0, h + 0.267, 0.023, 0.357, 0.225, light(0x639699, 0.8), undefined, true);
  a.block(p, -0.13, h + 0.267, -0.024, 0.061, 0.112, 0.018, metal);
  a.block(p, 0.219, h + 0.037, 0.177, 0.141, 0.069, 0.177, 0x28262a);
  for (const k of [-1, 0, 1]) a.block(p, 0.219, h + 0.074, 0.177 + k * 0.04, 0.114, 0.012, 0.016, 0xbebcb7);
  a.block(p, -0.36, h + 0.081, -0.038, 0.231, 0.158, 0.224, 0x303137);
  a.block(p, -0.36, h + 0.154, -0.085, 0.144, 0.064, 0.042, porcelain);
}

const charlesNeatUnit = 'L2-39';
const charlesNeatPanels: ReadonlySet<number> = new Set([1, 2, 3, 6, 7]);
const charlesNeatIvory = paint(0xf0e2ca, Finish.enamel, .61);

/** Keep the old portrait substrate, then fit—not stretch—the existing
 * three-to-one mark inside it. The tiny POS uses the same exact mark. */
function charlesNeatCampaign(c: Joinery, b: Bay, u: number, y: number, v: number, w: number, h: number) {
  const { a, mill: { print } } = c;
  const logoH = Math.min(w * .88 / 3, h * .58);
  a.face(b, u, y, v, w, h, charlesNeatIvory);
  if (!print.suppliedSign(charlesNeatUnit, a, b, u, y, v - .002, logoH))
    print.sign(a, b, u, y, v - .002, logoH * 3, logoH * .56, 'CHARLES & NEAT', 0x292426, 3, .12);
}

export function cashDesk(c: Joinery, i: Item) {
  const { a, y, st } = c,
    { b, depth: d } = i,
    w = b.width;
  a.block(b, 0, y + 0.472, 0, w - 0.056, 0.89, d - 0.025, st.cabinetry);
  a.block(b, 0, y + 0.074, 0, w - 0.016, 0.106, d, metal);
  a.block(b, 0, y + 0.957, 0, w, 0.103, d, st.top);
  a.block(b, 0, y + 0.89, -d / 2 + 0.006, w - 0.031, 0.028, 0.042, st.lamp);
  a.block(b, 0, y + 0.181, -d / 2 + 0.004, w - 0.041, 0.012, 0.024, st.trim);
  terminal(a, b, w * 0.13, y + 1.009, 0);
  if(c.s.id.startsWith('L1-'))tillDetails(c,i);
  if(c.s.id==='L1-02')salonDesk(c,i);
  if (isIntlQuad(c.s.id)) {
    const height=Math.min(.224,w*.25);
    quadMark(c,c.s.id,b,0,y+.56,-d*.5-.014,Math.min(w-.10,1.21),height);
    return;
  }
  if (isLevelThreeEdit(c.s.id)) {
    const height=Math.min(.224,w*.25);
    l3EditMark(c,c.s.id,b,0,y+.56,-d*.5-.014,Math.min(w-.10,1.21),height);
    return;
  }
  if (isGroundWardrobe(c.s.id)) {
    const height=Math.min(.224,w*.25);
    groundMark(c,c.s.id,b,0,y+.56,-d*.5-.014,Math.min(w-.10,1.21),height);
    return;
  }
  if (isFourSide(c.s.id)) {
    const height=Math.min(.224,w*.25);
    fourSideMark(c,c.s.id,b,0,y+.56,-d*.5-.014,Math.min(w-.10,1.21),height);
    return;
  }
  if (isFineDetails(c.s.id)) {
    const height=Math.min(.224,w*.25);
    fineMark(c,c.s.id,b,0,y+.56,-d*.5-.014,Math.min(w-.10,1.21),height);
    return;
  }
  if (isQuietCorner(c.s.id)) {
    const height=Math.min(.224,w*.25);
    quietMark(c,c.s.id,b,0,y+.56,-d*.5-.014,Math.min(w-.10,1.21),height);
    return;
  }
  if (isLastSportBay(c.s.id)) {
    const height=Math.min(.224,w*.25);
    lastSportMark(c,c.s.id,b,0,y+.56,-d*.5-.014,Math.min(w-.10,1.21),height);
    return;
  }
  if (c.s.id===mavemontUnit) return mavemontCheckout(c,i);
  if (isLocalSpecialist(c.s.id)) {
    localSpecialistMark(c.mill.print,a,c.s.id,b,0,y+.56,-d*.5-.014,Math.min(w-.1,1.20),.23);
    return;
  }
  if(c.s.id===pepperBoxUnit){
    const h=Math.min(.21,w*.22);
    a.block(b,0,y+.56,-d*.5+.001,3*h+.045,h+.032,.023,st.fascia);
    pepperBoxMark(c.mill.print,a,b,0,y+.56,-d*.5-.014,3*h,h);
    return;
  }
  if (c.s.id === dsqubedUnit) {
    // Full-width checkout fascia, not another unrelated campaign easel.
    const h = .305, faceZ = -(d - .025) / 2;
    a.block(b, 0, y + .50, faceZ - .002, 3 * h + .055, h + .040, .025, paint(0x101822, Finish.enamel, .49));
    c.mill.print.suppliedSign(dsqubedUnit, a, b, 0, y + .50, faceZ - .017, h);
    return;
  }
  if (isModernistaUnit(c.s.id)) return modernistaCheckout(c,c.s.id,i);
  if (c.s.id === kittyUnit) return kittyCheckout(c,i);
  if (c.s.id === mirrorCrateUnit) return mirrorCrateCheckout(c,i);
  if (isTravelBathUnit(c.s.id)) return travelBathCheckout(c, i, c.s.id);
  if (isWestFashionUnit(c.s.id)) return westFashionCheckout(c, i, c.s.id);
  if (isHomeEditorial(c.s.id)) return homeEditorialTill(c, i);
  if (c.s.id===hurovaUnit) return hurovaTill(c,i);
  if (c.s.id === finchUnit) return finchTill(c, i);
  if (c.s.id === denyrkUnit) return denyrkTill(c,i);
  if (c.s.id === mianvellUnit) return mianvellTill(c,i);
  if (c.s.id === chilvanaUnit) return chilvanaTill(c,i);
  if (c.s.id === pleatKoviaUnit) return pleatKoviaTill(c,i);
  if (c.s.id === samsonivaUnit) return samsonivaTill(c,i);
  if (c.s.id === bosoundUnit) return bosoundTill(c,i);
  if (c.s.id === g2foldUnit) return g2foldTill(c,i);
  if (c.s.id === skiffUnit) return skiffHost(c,i);
  if (c.s.id === katsuIoriUnit) return katsuIoriHost(c,i);
  if (c.s.id === trufavoUnit) return trufavoHost(c,i);
  if (w > 1.45) {
    const u = -w * 0.37;
    const id = c.s.id;
    if (Object.hasOwn(sportTillMarks, id)) {
      const { mark, aspect, board } = sportTillMarks[id as keyof typeof sportTillMarks];
      // Replace the legacy portrait card only. The plate stands on the
      // same counter, beside the terminal at the old position.
      const width = Math.min(0.52, w * 0.26 - 0.05);
      a.block(b, u, y + 1.094, -0.16, width, 0.17, 0.025, board);
      c.mill.print[mark](a, b, u, y + 1.094, -0.178, (width - 0.032) / aspect);
    } else if (id === 'L4-23') {
      // Keep the existing countertop position; replace the unowned campaign.
      const width = Math.min(.58, w * .26 - .05), h = (width - .039) / 3;
      a.block(b, u, y + 1.10, -.16, width, h + .025, .025, paint(0x151b24,Finish.enamel,.53));
      if (!c.mill.print.suppliedSign(id, a, b, u, y + 1.10, -.178, h))
        c.mill.print.sign(a, b, u, y + 1.10, -.178, width-.036, h, 'ADISTRIDE PERFORMANCE', 0xf7f1e5, 3);
    } else if (id === jellyHopUnit) {
      const width=Math.min(.53,w*.26-.05),h=(width-.036)/3;
      a.block(b,u,y+1.10,-.16,width,h+.018,.025,hopMilk);
      jellyHopMark(c.mill.print,a,b,u,y+1.10,-.178,width-.032,h);
    } else if (id === dynaireUnit) {
      const plate=Math.min(.57,w*.27-.062);
      a.block(b,u,y+1.10,-.16,plate,plate/3+.027,.025,st.fascia);
      dynaireMark(c.mill.print,a,b,u,y+1.10,-.178,plate-.041,plate/3);
    } else if (isArcadeSpecialist(id)) {
      const width=Math.min(.48,w*.26-.05);
      a.block(b,u,y+1.10,-.16,width,.175,.025,st.lining);
      arcadeSpecialistMark(c,id,b,u,y+1.10,-.177,width-.027,.14);
    } else if (isB1Atelier(id)) {
      const width=Math.min(.48,w*.26-.05);
      a.block(b,u,y+1.10,-.16,width,.175,.025,st.lining);
      b1AtelierSign(c,id,b,u,y+1.10,-.177,width-.027,.14);
    } else if (id === nordveltUnit) {
      // Rebrand the original checkout card rather than keeping unrelated campaign artwork.
      a.block(b,u,y+1.165,-.16,.25,.334,.025,nordveltLinen);
      nordveltMark(c.mill.print,a,b,u,y+1.165,-.175,.215,.113);
    } else if (id === 'B1-29' || id === xyzUnit) {
      // Keep the footwear counters and POS unchanged; only the old
      // campaign card becomes a low plaque in the same tabletop slot.
      const width = Math.min(.52,w*.26-.05), h = (width-.038)/3;
      a.block(b,u,y+1.10,-.16,width,.18,.025,st.fascia);
      if(id===xyzUnit) c.mill.print.xyzGrandstep(a,b,u,y+1.10,-.178,h);
      else c.mill.print.suppliedSign(id,a,b,u,y+1.10,-.178,h);
    } else if (id === sunwinkUnit) {
      // Use the old point-of-sale card footprint, not another fixture.
      a.block(b, u, y + 1.095, -0.16, 0.25, 0.165, 0.025, st.fascia);
      if (!c.mill.print.suppliedSign(id, a, b, u, y + 1.106, -0.175, 0.073))
        c.mill.print.sign(a, b, u, y + 1.106, -0.175, 0.211, 0.065, 'SUNWINK', st.logo, 3, 0.14);
    } else if (id === 'L4-12' || id === 'L4-13') {
      // The checkout card is part of the same tenant as the wall display.
      a.block(b, u, y + 1.095, -0.16, 0.25, 0.166, 0.025, st.fascia);
      c.mill.print.suppliedSign(id, a, b, u, y + 1.104, -0.175, 0.073);
    } else {
      a.block(b, u, y + 1.165, -0.16, 0.25, 0.334, 0.025, st.fascia);
      // SAO's register receives the existing L2 CNJ lockup, not the shared
      // watch campaign. Leave the mounting plate, terminal and other tills alone.
      if (id === cnjUnit) cnjLockup(a,b,u,y+1.165,-0.175,.192,c.mill);
      else if (id === 'L1-04')
        c.mill.print.hourGlancePoster(a,b,u,y+1.165,-.175,.215,.312);
      else if (id===kenzooUnit)
        kenzooCampaign(a,b,u,y+1.165,-.175,.215,.312,c.mill);
      else if (id === charlesNeatUnit && i.number === 13)
        charlesNeatCampaign(c, b, u, y + 1.165, -0.175, 0.215, 0.312);
      else c.mill.print.poster(a, b, u, y + 1.165, -0.175, 0.215, 0.312, st.print, false, false, tenantCampaign(c.s));
    }
  }
}
function stock(c: Joinery, use: Use, b: Bay, u: number, h: number, v: number, len: number, r: number, level = 0) {
  const west = use === 'fashion' && isWestFashionUnit(c.s.id) ? c.s.id : undefined;
  const n = Math.max(1, Math.round(len / 1.11)),
    w = len / n;
  for (let j = 0; j < n; j++) {
    const style = (r + level + Math.floor(j / 2)) % 3;
    const garment = use === 'luggage' ? 0.76 : 1;
    const scaleX = Math.min(w, 1.34);
    const knit = c.s.id === 'L1-21' && use === 'fashion';
    const x = u + (j - (n - 1) * 0.5) * w;
    if (use === 'watch' && (c.s.id === 'L1-04' || c.s.id === 'L1-10')) {
      chronometers(c, b, x, h, v, scaleX, r + level + j);
      continue;
    }
    if (use === 'perfume' && houseFragrance(c.s.id)) {
      fragranceSet(c, b, x, h, v, scaleX, r + level + j);
      continue;
    }
    if (isArcadeSpecialist(c.s.id) && (use==='shoes'||use==='bags'||use==='sport')) {
      arcadeSpecialistStock(c,c.s.id,b,x,h,v,scaleX,r+level+j);
      continue;
    }
    if (isB1Atelier(c.s.id) && (use==='shoes'||use==='bags')) {
      b1AtelierStock(c,c.s.id,b,x,h,v,scaleX,r+level+j);
      continue;
    }
    if (isLocalSpecialist(c.s.id) && (use==='pantry'||use==='toys')) {
      localSpecialistStock(c,c.s.id,b,x,h,v,scaleX,r+level+j);
      continue;
    }
    if (isIntlQuad(c.s.id)) {
      quadStock(c,c.s.id,b,x,h,v,scaleX,r+level+j);
      continue;
    }
    if (isLevelThreeEdit(c.s.id)) {
      l3EditStock(c,c.s.id,b,x,h,v,scaleX,r+level+j);
      continue;
    }
    if (isGroundWardrobe(c.s.id)) {
      groundWardrobeStock(c,c.s.id,b,x,h,v,scaleX,r+level+j);
      continue;
    }
    if (isFourSide(c.s.id)) {
      fourSideStock(c,c.s.id,b,x,h,v,scaleX,r+level+j);
      continue;
    }
    if (isFineDetails(c.s.id)) {
      fineStock(c,c.s.id,b,x,h,v,scaleX,r+level+j);
      continue;
    }
    if (isQuietCorner(c.s.id)) {
      quietStock(c,c.s.id,b,x,h,v,scaleX,r+level+j);
      continue;
    }
    if (isLastSportBay(c.s.id)) {
      lastSportStock(c,c.s.id,b,x,h,v,scaleX,r+level+j);
      continue;
    }
    if (c.s.id === sunwinkUnit && use === 'optics') {
      sunwinkStock(c, b, x, h, v, scaleX, r + level + j);
      continue;
    }
    if (c.s.id === 'L3-50' && use === 'tech') {
      const edition = (r+level+j)%5;
      c.put('L3 camera kiosk stock '+edition,(a)=>cameraKioskStock(a,edition),b,x,h,v,scaleX,1,1);
      continue;
    }
    if (c.s.id === fairwayUnit && use === 'fashion') {
      fairwayFoldStock(c,b,x,h,v,scaleX,r+level+j);
      continue;
    }
    if (c.s.id === kivaraUnit && use === 'fashion') {
      kivaraFoldStock(c, b, x, h, v, scaleX, r + level + j);
      continue;
    }
    if (isModernistaUnit(c.s.id) && (use === 'fashion' || use === 'denim')) {
      modernistaStock(c,c.s.id,b,x,h,v,scaleX,r+level+j);
      continue;
    }
    if (isGolfUnit(c.s.id) && (use === 'sport' || use === 'fashion' || use === 'shoes')) {
      golfStock(c, c.s.id, b, x, h, v, scaleX, r + level + j);
      continue;
    }
    if (west) {
      c.put(`WEST folded ${west}/${style}`, kit=>folded(kit,style,false,westFashionClothing(west,style)),
        b,x,h,v,scaleX,1,1);
      continue;
    }
    const mix = (r + level + j) % 4;
    if (c.s.id === rimoraUnit && use === 'luggage') {
      rimoraStock(c, b, x, h, v, scaleX, mix);
      continue;
    }
    if (c.s.id === lusshUnit && bodyCare(use)) {
      lusshStock(c, b, x, h, v, scaleX, r + Math.floor(j / 2), level);
      continue;
    }
    if (use === 'bags' && leatherHouse(c.s.id)) {
      atelierBags(c, b, x, h, v, scaleX, r + level + j);
      continue;
    }
    c.put(
      (knit ? 'folded GENT ' : 'goods ' + use + ' ') + style,
      (a) => knit ? folded(a, style, true) : retailStock(a, use, style),
      b,
      x,
      h,
      v,
      scaleX,
      garment,
      1,
    );
  }
}
function hanger(c: Joinery, b: Bay, h: number, v: number, w: number, style: number) {
  if (isModernistaUnit(c.s.id)) return modernistaRail(c,c.s.id,b,h,v,w,style);
  const west = isWestFashionUnit(c.s.id) ? c.s.id : undefined;
  const golf = isGolfUnit(c.s.id) ? c.s.id : undefined;
  const trim = west ? westFashionRailMetal(west) : c.st.trim;
  const n = Math.max(1, Math.round(w / 1.14)),
    size = w / n;
  c.a.tube(locate(b, -w / 2, h, v), locate(b, w / 2, h, v), 0.019, trim, 7);
  if (c.s.id==='L3-47') {
    const y=h-.285;
    c.a.block(b,0,y-.021,v,w-.043,.027,.27,c.st.top);
    arcadeSpecialistStock(c,'L3-47',b,0,y,v,w-.16,style);
    return;
  }
  if(c.s.id==='L3-28'){
    const y=h-.292;
    c.a.block(b,0,y-.021,v,w-.043,.027,.258,c.st.top);
    l3EditStock(c,'L3-28',b,0,y,v,w-.16,style);
    return;
  }
  if(c.s.id==='L2-19'||c.s.id==='L2-21')return quadRail(c,c.s.id,b,h,v,w,style);
  if(c.s.id==='L3-48'||c.s.id==='L3-49')return l3EditRail(c,c.s.id,b,h,v,w,style);
  if(c.s.id==='L1-21'||c.s.id==='L2-11'||c.s.id==='L2-52')return groundWardrobeRail(c,c.s.id,b,h,v,w,style);
  if(c.s.id==='L3-27'){
    const y=h-.29;
    c.a.block(b,0,y-.017,v,w-.038,.025,.263,c.st.top);
    lastSportStock(c,c.s.id,b,0,y,v,w-.12,style);
    return;
  }
  if (c.s.id === fairwayUnit) return fairwayRailStock(c,b,h,v,w,style);
  if (c.s.id === kivaraUnit) return kivaraRailStock(c, b, h, v, w, style);
  for (let j = 0; j < n; j++) {
    const r = (style + Math.floor(j / 2)) % 4;
    const tailored = c.s.id === 'L1-21' || golf !== undefined;
    const key = west ? `WEST rail ${west}/` : golf ? `GOLF ${golf} apparel rail ` : tailored ? 'GENT rail ' : 'clothes ';
    c.put(key + r, (a) => garmentsOnRail(a,r,tailored,west ? westFashionClothing(west,r) : golf ? golfPalette(golf) : undefined), b,
      (j - (n - 1) / 2) * size, h, v, size, 1, 1);
  }
}

function rail(c: Joinery, i: Item) {
  const { b, depth: d } = i,
    { a, y, st, s } = c,
    w = b.width;
  const h = s.use === 'kids' ? 1.29 : 1.571;
  const trim = isWestFashionUnit(s.id) ? westFashionRailMetal(s.id) : st.trim;
  for (const k of [-1, 1]) {
    const u = k * (w / 2 - 0.054);
    a.block(b, u, y + h / 2, 0, 0.035, h, 0.037, trim);
    a.block(b, u, y + 0.07, 0, 0.033, 0.043, d * 0.76, trim);
    for (const l of [-1, 1]) a.block(b, u, y + 0.044, l * d * 0.35, 0.053, 0.071, 0.061, black);
  }
  a.block(b, 0, y + 0.19, 0, w - 0.077, 0.063, d * 0.62, st.cabinetry);
  a.block(b, 0, y + 0.099, 0, w - 0.127, 0.043, 0.049, st.trim);
  hanger(c, b, y + h, 0, w - 0.1, s.use === 'denim' ? 0 : (i.number + s.variant) % 4);
}

/** DIPTIC's existing poster bay becomes a lacquered fragrance display. */
function dipticFeature(c: Joinery, b: Bay, d: number, h: number, edition: number) {
  const { a, y, mill, s } = c;
  const w = b.width - 0.099, back = d / 2 - 0.081;
  const top = y + h - 0.20, bottom = y + 0.389;
  const walnut = paint(0x50362b, Finish.wood, 0.53);
  const rim = steel(0xb99a67, 0.5);
  const jade = paint(0x26483d, Finish.enamel, 0.39, 0.10);
  const cream = paint(0xece0c1, Finish.enamel, 0.43);
  const amber = paint(edition % 2 ? 0x9f511c : 0x65412d, Finish.enamel, 0.22, 0.28);
  const enamelBlack = paint(0x25221f, Finish.enamel, 0.33);
  a.block(b, 0, (bottom + top) / 2, back + 0.023, w, top - bottom, 0.045, jade);
  for (const k of [-1, 1])
    a.block(b, k * (w / 2 - 0.021), (bottom + top) / 2, back - 0.007, 0.023, top - bottom - 0.11, 0.021, rim);
  a.block(b, 0, top - 0.075, 0, w - 0.035, 0.109, Math.min(0.24, d - 0.085), walnut);
  a.block(b, 0, top - 0.136, -0.064, w - 0.101, 0.017, 0.035, light(0xffedca, 1.21));
  mill.print.suppliedSign(s.id, a, b, 0, top - 0.41, back - 0.014, Math.min(0.364, (w - 0.19) / 3));
  const shelfY = bottom + 0.65;
  a.block(b, 0, shelfY - 0.066, 0, w - 0.103, 0.132, d - 0.135, walnut);
  a.block(b, 0, shelfY - 0.03, -d / 2 + 0.06, w - 0.126, 0.016, 0.015, rim);
  const [x, , z] = locate(b, 0, shelfY, 0.011);
  a.oval(x, shelfY + 0.313, z, 0.216, 0.312, 0.133, amber, 24, 12);
  a.round(x, shelfY + 0.021, z, 0.103, 0.041, amber, 16);
  a.round(x, shelfY + 0.63, z, 0.080, 0.069, rim, 16);
  a.round(x, shelfY + 0.695, z, 0.111, 0.104, enamelBlack, 16);
  const plaqueAt = shelfY + 0.29;
  const from = locate(b, 0, plaqueAt, -0.124), to = locate(b, 0, plaqueAt, -0.132);
  a.tube(from, to, 0.116, cream, 24);
  mill.print.sign(a, b, 0, plaqueAt, -0.135, 0.173, 0.049, 'DIPTIC', 0x2a211a, 1, 0.31);
  for (const k of [-1, 1]) {
    const [cx, , cz] = locate(b, k * (w * 0.32), shelfY, -0.016);
    a.round(cx, shelfY + 0.096, cz, 0.089, 0.192, k < 0 ? cream : enamelBlack, 18);
    a.round(cx, shelfY + 0.194, cz, 0.079, 0.013, rim, 18);
  }
}

function propsWall(c: Joinery, item: Item) {
  const { a, st, y, s } = c,
    { b, depth: d, use, number: i } = item,
    w = b.width;
  const h = Math.min(3.014, c.soffit - y - 0.55);
  const fashion = garments(use);
  a.block(b, 0, y + h * 0.5, d * 0.5 - 0.034, w, h, 0.067, st.backing);
  a.block(b, 0, y + 0.194, 0.027, w, 0.35, d - 0.055, st.cabinetry);
  a.block(b, 0, y + 0.367, 0.004, w, 0.044, d - 0.016, st.top);
  if(s.id!=='L1-02'){
    a.block(b, 0, y + h - 0.061, 0.012, w, 0.122, d - 0.024, st.cabinetry);
    a.block(b, 0, y + h - 0.139, -d * 0.32, w - 0.073, 0.044, 0.071, st.lamp);
  }
  const columns = Math.max(1, Math.round(w / 1.58)),
    pitch = w / columns;
  const fill = s.id === 'L4-12' ? porcelainBay : s.id === 'L4-13' ? collectibleBay : undefined;
  const west = isWestFashionUnit(s.id) ? s.id : undefined;
  const upright = west ? westFashionRailMetal(west) : fill ? st.cabinetry : st.trim;
  if(s.id==='L1-02')salonMill(c,b,d,columns);
  else for (let j = 0; j <= columns; j++) {
    const u = (j - columns * 0.5) * pitch;
    a.block(b, u, y + h * 0.5, 0, 0.046, h, d - 0.023, upright);
  }
  for (let col = 0; col < columns; col++) {
    const x = (col - (columns - 1) * 0.5) * pitch,
      p = rotated(b, x, 0, pitch - 0.08);
    const pattern = i + col + s.variant;
    const poster = pattern % 5 === 1 && use !== 'market' && use !== 'books' && w > 2.3;
    if (s.id === cnjUnit && i === 0 && col === 0) {
      cnjWallSign(a,p,y,p.width,d,c.mill);
      continue;
    }
    if (s.id === sunwinkUnit && (poster || (i === 0 && col === Math.floor(columns / 2)))) {
      sunwinkCampaign(c, p, d, h, pattern + i);
      continue;
    }
    if (poster && isModernistaUnit(s.id)) {
      modernistaFeature(c,s.id,p,d,h,pattern);
      continue;
    }
    if (poster && isGolfUnit(s.id)) {
      golfEditorial(c,p,d,h,i+col*2,s.id);
      continue;
    }
    if (poster && isTravelBathUnit(s.id)) {
      travelBathFeature(c, p, d, h, pattern, s.id);
      continue;
    }
    if (poster && west) {
      westFashionFeature(c, p, d, h, pattern, west);
      continue;
    }
    if (poster && s.id === 'L1-16') {
      dipticFeature(c, p, d, h, pattern);
      continue;
    }
    // A campaign bay belongs to the tenant, including when the shelves use a specialty fit-out.
    if (poster && s.id === 'L4-13') {
      collectibleFeature(c, p, d, h, pattern);
      continue;
    }
    if (poster && s.id === 'L4-12') {
      porcelainFeature(c, p, d, h, pattern);
      continue;
    }
    if (poster && s.id !== cnjUnit) {
      const pw = Math.min(pitch - 0.19, 1.27);
      a.block(p, 0, y + h * 0.55, 0.148, pw, h - 0.69, 0.073, black);
      if (leLoiPerfumePanel(c,p,i,y+h*.55,.109,pw-.052,h-.765)) continue;
      if (s.id === 'L1-14') {
        const g = y+h*.55;
        a.face(p,0,g,.110,pw-.052,h-.765,white);
        c.mill.print.joMelon(a,p,0,g+.20,.107,Math.min(.46,(pw-.09)/2.16));
        c.mill.print.sign(a,p,0,g-.24,.106,pw-.13,.115,'THỬ HƯƠNG',0x2c2928,3,.27);
      } else if (s.id === 'L1-20') {
        const g=y+h*.55;
        a.face(p,0,g,.110,pw-.052,h-.765,black);
        c.mill.print.chanelleMark(a,p,0,g+.22,.107,Math.min(.59,(pw-.14)/1.25));
        c.mill.print.chanelleWord(a,p,0,g-.275,.106,Math.min(.151,(pw-.14)/7));
        c.mill.print.sign(a,p,0,g-.53,.105,pw-.15,.11,'THỬ HƯƠNG',0xe8d9c1,3,.50);
      } else if (isLevelThreeEdit(s.id)) {
        const cy=y+h*.55;
        a.face(p,0,cy,.110,pw-.052,h-.765,st.lining);
        l3EditMark(c,s.id,p,0,cy,.108,pw-.103,.31);
      } else if (isLastSportBay(s.id)) {
        const cy=y+h*.55;
        a.face(p,0,cy,.110,pw-.052,h-.765,st.lining);
        lastSportMark(c,s.id,p,0,cy,.108,pw-.103,.31);
      } else if (isQuietCorner(s.id)) {
        const cy=y+h*.55;
        a.face(p,0,cy,.110,pw-.052,h-.765,st.lining);
        quietMark(c,s.id,p,0,cy,.108,pw-.103,.31);
      } else if (isFineDetails(s.id)) {
        const cy=y+h*.55;
        a.face(p,0,cy,.110,pw-.052,h-.765,st.lining);
        fineMark(c,s.id,p,0,cy,.108,pw-.103,.31);
      } else if (isFourSide(s.id)) {
        const cy=y+h*.55;
        a.face(p,0,cy,.110,pw-.052,h-.765,st.lining);
        fourSideMark(c,s.id,p,0,cy,.108,pw-.103,.31);
      } else if (isGroundWardrobe(s.id)) {
        const cy=y+h*.55;
        a.face(p,0,cy,.110,pw-.052,h-.765,st.lining);
        groundMark(c,s.id,p,0,cy,.108,pw-.103,.31);
      } else if (isIntlQuad(s.id)) {
        const cy=y+h*.55;
        a.face(p,0,cy,.110,pw-.052,h-.765,st.lining);
        quadMark(c,s.id,p,0,cy,.108,pw-.103,.31);
      } else if (isLocalSpecialist(s.id)) {
        const cy=y+h*.55;
        a.face(p,0,cy,.110,pw-.052,h-.765,st.lining);
        localSpecialistMark(c.mill.print,a,s.id,p,0,cy,.108,pw-.103,.31);
      } else if (isArcadeSpecialist(s.id)) {
        const cy=y+h*.55;
        a.face(p,0,cy,.110,pw-.052,h-.765,st.lining);
        arcadeSpecialistMark(c,s.id,p,0,cy,.108,pw-.103,.31);
      } else if (isB1Atelier(s.id)) {
        const cy=y+h*.55;
        a.face(p,0,cy,.110,pw-.052,h-.765,st.lining);
        b1AtelierSign(c,s.id,p,0,cy,.108,pw-.103,.31);
      } else if (s.id===kenzooUnit) {
        kenzooCampaign(a,p,0,y+h*.55,.109,pw-.052,h-.765,c.mill);
      } else if (s.id === 'L1-04') {
        // The owner already has a street version of this exact watch graphic.
        // Apply it here without modifying the shared public gallery artwork.
        c.mill.print.hourGlancePoster(a,p,0,y+h*.55,.109,pw-.052,h-.765);
      } else if (s.id === charlesNeatUnit && charlesNeatPanels.has(i)) {
        charlesNeatCampaign(c, p, 0, y + h * 0.55, 0.109, pw - 0.052, h - 0.765);
      } else c.mill.print.poster(a, p, 0, y + h * 0.55, 0.109, pw - 0.052, h - 0.765, st.print, false, false, tenantCampaign(s));
      continue;
    }
    if (fill) {
      fill(c, p, d, h, pattern);
      continue;
    }
    if (fashion && pattern % 3 !== 1) {
      hanger(c, p, y + 1.776, -0.023, p.width, use === 'denim' ? 0 : pattern % 4);
      for (let k = 0; k < 2; k++) {
        const ht = y + 1.96 + k * 0.441;
        a.block(p, 0, ht, 0, p.width, 0.036, d * 0.846, st.top);
        stock(c, 'fashion', p, 0, ht + 0.019, 0, p.width - 0.052, pattern, k);
      }
      continue;
    }
    if (s.id === 'L1-02') {
      salonWall(c,p,d,pattern);
      continue;
    }
    const fitted = displayWall(c);
    if (fitted) displayLining(c,p,d,h);
    if (leatherHouse(s.id)) bagBay(c,p,y,d,h);
    const levels = use === 'luggage' ? 4 : use === 'books' || use === 'market' || use === 'shoes' ? 6 : 5;
    const gap = (h - 0.598) / levels;
    for (let j = 0; j < levels; j++) {
      const ht = y + 0.391 + j * gap;
      if (j > 0)
        a.block(p, 0, ht - 0.021, 0.018, p.width, 0.041, d * 0.823, valuables(use) ? displayGlass : st.top);
      const goods = use === 'sport' && j > 2 ? 'shoes' : use;
      if (fitted) shelfFittings(c,p,d,ht,pattern,j);
      if (leatherHouse(s.id)) bagShelf(c,p,ht,d,j);
      const offset = fitted && use === 'jewels' ? -.118 : fitted && use === 'watch' ? .032 : 0;
      stock(c, goods, p, 0, ht + (fitted && use === 'watch' ? .0435 : 0), offset, p.width - 0.055, pattern, j);
      if (bodyCare(use) || valuables(use) || j % 2 === 1)
        a.block(p, 0, ht - 0.041, -d * 0.359, p.width, 0.014, 0.027, st.lamp);
    }
  }
}

/** The show face occupies the same .71 m bay as a normal store shelf.
 * The display back doubles as an illuminated fitting mirror inside. */
function showcase(c: Joinery, item: Item) {
  const { a, y, st, s } = c,
    { depth: d, b: inside } = item,
    w = inside.width;
  if (s.id === 'L1-21') return collectionWindow(a, s, item, y, st, c);
  const b = rotated(inside, 0, 0, w, Math.PI);
  const n = Math.max(1, Math.round(w / 1.58));
  const h = 3.04;
  a.block(b, 0, y + h / 2, d / 2 - 0.026, w, h, 0.051, st.backing);
  a.block(b, 0, y + 0.203, 0, w, 0.405, d, st.cabinetry);
  a.block(b, 0, y + 0.421, 0, w, 0.045, d, st.top);
  a.block(b, 0, y + h - 0.063, 0, w, 0.126, d, st.trim);
  for (let i = 0; i < n; i++) {
    const x = ((i - (n - 1) / 2) * w) / n;
    const style = (s.variant + i + item.number) % 5;
    a.block(
      b,
      x,
      y + 1.519,
      d / 2 + 0.006,
      w / n - 0.104,
      2.14,
      0.015,
      paint(0xb7c5bf, Finish.mirror, 0.139, 0.83),
    );
    a.block(b, x, y + h - 0.141, 0, w / n - 0.107, 0.041, 0.126, st.lamp);
    if (style === 2) {
      const width = Math.min(1.18, w / n - 0.087);
      if (s.id === 'L3-36' || s.id === 'L3-37') {
        // Replace only these two tenant-owned prints; the shared NẾP campaign remains intact.
        const athletic = s.id === 'L3-37', centre = y + 1.68, face = d * 0.318;
        const field = paint(athletic ? 0xc8d0d4 : 0x29272a, Finish.enamel, .63);
        const trim = paint(athletic ? 0x304a63 : 0x74664d, Finish.enamel, .54);
        a.face(b, x, centre, face, width, 2.37, field);
        for (const side of [-1, 1]) {
          a.face(b, x, centre + side * 0.94, face - .002, width * .82, athletic ? .028 : .014, trim);
        }
        const markY = centre + .045;
        if (!c.mill.print.suppliedSign(s.id,a,b,x,markY,face-.004,Math.min(.34,width*.86/3))) {
          c.mill.print.sign(a,b,x,markY,face-.004,width*.85,.189,s.displayName ?? s.name,
            athletic ? 0x122d49 : 0xf8efdb,athletic ? 3 : 1,.44);
        }
      } else if (isLevelThreeEdit(s.id)) {
        const z=d*.318;
        a.face(b,x,y+1.68,z,width,2.37,st.lining);
        l3EditMark(c,s.id,b,x,y+1.69,z-.003,width*.88,.39);
      } else if (isLastSportBay(s.id)) {
        const z=d*.318;
        a.face(b,x,y+1.68,z,width,2.37,st.lining);
        lastSportMark(c,s.id,b,x,y+1.69,z-.003,width*.88,.39);
      } else if (isQuietCorner(s.id)) {
        const z=d*.318;
        a.face(b,x,y+1.68,z,width,2.37,st.lining);
        quietMark(c,s.id,b,x,y+1.69,z-.003,width*.88,.39);
      } else if (isFineDetails(s.id)) {
        const z=d*.318;
        a.face(b,x,y+1.68,z,width,2.37,st.lining);
        fineMark(c,s.id,b,x,y+1.69,z-.003,width*.88,.39);
      } else if (isFourSide(s.id)) {
        const z=d*.318;
        a.face(b,x,y+1.68,z,width,2.37,st.lining);
        fourSideMark(c,s.id,b,x,y+1.69,z-.003,width*.88,.39);
      } else if (isGroundWardrobe(s.id)) {
        const z=d*.318;
        a.face(b,x,y+1.68,z,width,2.37,st.lining);
        groundMark(c,s.id,b,x,y+1.69,z-.003,width*.88,.39);
      } else if (isIntlQuad(s.id)) {
        const z=d*.318;
        a.face(b,x,y+1.68,z,width,2.37,st.lining);
        quadMark(c,s.id,b,x,y+1.69,z-.003,width*.88,.39);
      } else if (isLocalSpecialist(s.id)) {
        const z=d*.318;
        a.face(b,x,y+1.68,z,width,2.37,st.lining);
        localSpecialistMark(c.mill.print,a,s.id,b,x,y+1.69,z-.003,width*.88,.36);
      } else if (isArcadeSpecialist(s.id)) {
        const z=d*.318;
        a.face(b,x,y+1.68,z,width,2.37,st.lining);
        arcadeSpecialistMark(c,s.id,b,x,y+1.69,z-.003,width*.88,.39);
      } else if (isB1Atelier(s.id)) {
        const z=d*.318;
        a.face(b,x,y+1.68,z,width,2.37,st.lining);
        b1AtelierSign(c,s.id,b,x,y+1.69,z-.003,width*.88,.40);
      } else c.mill.print.poster(a, b, x, y + 1.68, d * 0.318, width, 2.37, st.print, false, false, tenantCampaign(s));
    } else if (s.use === 'shoes') {
      for (let j = 0; j < 4; j++) {
        const level = y + 0.491 + j * 0.482;
        a.block(b, x, level, 0, w / n - 0.089, 0.037, 0.56, st.trim);
        stock(c, 'shoes', b, x, level + 0.028, 0, w / n - 0.122, style, j);
      }
    } else {
      c.put('model ' + style, (a) => mannequin(a, style), b, x, y + 0.445, 0, 1, 1, 1, i % 2 ? 0.2 : -0.21);
      a.block(b, x, y + 2.417, 0.146, w / n - 0.32, 0.023, 0.24, st.trim);
    }
  }
  for (let j = 0; j <= n; j++) {
    a.block(b, w * (j / n - 0.5), y + 1.54, d * 0.392, 0.05, h - 0.11, 0.185, st.trim);
    a.block(b, w * (j / n - 0.5), y + 1.51, d / 2 + 0.021, 0.021, 2.44, 0.023, st.lamp);
  }
}
// Reuse the approved wordmark at its original aspect ratio within a portrait
// insert. Only the printed surface changes; the tester or divider stays put.
function beautyCampaign(c: Joinery, b: Bay, u: number, y: number, v: number, w: number, h: number, inside = false) {
  if (c.s.id === fairwayUnit) return fairwayBackdrop(c,b,u,y,v,w,h,inside);
  if (c.s.id !== 'B1-12') {
    c.mill.print.poster(c.a, b, u, y, v, w, h, c.st.print, inside, false, tenantCampaign(c.s));
    return;
  }
  const offset = inside ? 0.002 : -0.002;
  c.a.face(b, u, y, v, w, h, paint(0xf6f2e5, Finish.enamel, 0.57), undefined, inside);
  const rule = paint(0x627c42, Finish.enamel, 0.58);
  for (const k of [-1, 1])
    c.a.face(b, u, y + k * h * 0.376, v + offset, w * 0.78, h * 0.025, rule, undefined, inside);
  c.mill.print.suppliedSign(c.s.id, c.a, b, u, y, v + offset * 2, Math.min(w * 0.305, h * 0.28), inside);
}

function testerBar(c: Joinery, i: Item, h: number) {
  const { b, depth: d, number: k } = i,
    { s, a, st } = c;
  const w = b.width,
    style = (s.variant + k) % 3;
  // Leave working gaps for a shopper, a tester mirror and a lit hero bottle.
  const ref = rotated(b, 0, -d * 0.145, w);
  const n = Math.max(2, Math.round(w / 0.88));
  const span = (w - 0.193) / n;
  for (let j = 0; j < n; j++) {
    const u = (j - (n - 1) * 0.5) * span;
    if (j === (k + s.variant) % n) {
      const [x, , z] = locate(b, u, h, 0);
      a.round(x, h + 0.029, z, 0.173, 0.055, st.trim, 14);
      a.round(x, h + 0.196, z, 0.016, 0.362, st.trim, 7);
      if (style !== 2) {
        a.tube(locate(b, u, h + 0.517, 0.04), locate(b, u, h + 0.517, -0.041), 0.219, st.trim, 24);
        a.tube(locate(b, u, h + 0.517, -0.042), locate(b, u, h + 0.517, -0.049), 0.205, st.lamp, 24);
        a.tube(
          locate(b, u, h + 0.517, -0.05),
          locate(b, u, h + 0.517, -0.057),
          0.188,
          paint(0xcbd4cf, Finish.mirror, 0.116, 0.86),
          22,
        );
      } else {
        a.block(b, u, h + 0.43, 0, 0.457, 0.641, 0.042, st.fascia);
        beautyCampaign(c, b, u, h + 0.43, -0.023, 0.408, 0.587);
      }
    } else {
      const v = (j + k + s.variant) % 3;
      if (s.use === 'cosmetics' && v === 1) {
        a.block(ref, u, h + 0.053, 0, span - 0.054, 0.101, 0.379, black);
        for (let col = 0; col < 6; col++) {
          for (let row = 0; row < 3; row++) {
            const pigment = [0xf1ceaf, 0xe49b83, 0xd99777, 0xbd7055, 0xa95151, 0x88313e][(col + row) % 6];
            const ox = ((col - 2.5) * (span - 0.105)) / 6,
              oz = (row - 1) * 0.114;
            const [x, , z] = locate(ref, u + ox, h, oz);
            a.round(x, h + 0.112, z, 0.045, 0.019, st.trim, 10);
            a.round(x, h + 0.124, z, 0.039, 0.009, pigment, 10);
          }
        }
      } else {
        stock(c, s.use, ref, u, h, 0, span - 0.047, s.variant + j + k);
      }
      if (d > 0.8) {
        a.block(b, u, h + 0.097, d * 0.269, span - 0.06, 0.191, d * 0.276, st.backing);
        if (v === 2) {
          a.block(b, u, h + 0.411, d * 0.296, span - 0.13, 0.433, 0.048, st.fascia);
          if (!((s.id==='B1-12' || leLoiBeautySign(s.id)) && c.mill.print.suppliedSign(s.id,a,b,u,h+.408,d*.296-.026,Math.min(.245,(span-.163)/3))))
          c.mill.print.sign(
            a,
            b,
            u,
            h + 0.408,
            d * 0.296 - 0.026,
            span - 0.163,
            0.142,
            s.name,
            st.logo,
            st.style,
            0.87,
          );
        } else stock(c, 'perfume', b, u, h + 0.193, d * 0.257, span - 0.093, s.variant + j, 1);
      }
    }
  }
}
function displayCabinet(c: Joinery, item: Item) {
  const { b, depth: d, use, number: k } = item,
    { y, st, s, a } = c,
    w = b.width;
  const fashion = garments(use),
    high = use === 'market' || use === 'pantry' || use === 'books';
  const shelf = high ? 1.694 : 1.255;
  const threadwing = s.id === threadwingUnit;
  a.block(b, 0, y + 0.119, 0, w - 0.07, 0.193, d - 0.061, threadwing ? threadwingWood : st.cabinetry);
  a.block(b, 0, y + shelf / 2, 0, w - 0.08, shelf, 0.061, threadwing ? threadwingIvory : st.backing);
  for (const sign of [-1, 1]) {
    a.block(b, sign * (w / 2 - 0.028), y + shelf * 0.5, 0, 0.055, shelf, d, st.cabinetry);
  }
  if(isLocalSpecialist(s.id) && s.form==='island') for(const side of [-1,1]){
    const face=rotated(b,0,side*(d*.5-.023),w,side>0?Math.PI:0);
    a.block(face,0,y+shelf-.104,0,Math.min(w-.11,1.42),.216,.023,st.fascia);
    localSpecialistMark(c.mill.print,a,s.id,face,0,y+shelf-.104,-.02,Math.min(w-.15,1.35),.19);
  }
  if(s.id===legumiUnit) for(const side of [-1,1]){
    const face=rotated(b,0,side*(d*.5-.022),w,side>0?Math.PI:0);
    a.block(face,0,y+1.579,0,Math.min(w-.075,1.25),.221,.023,st.fascia);
    legumiMark(c.mill.print,a,face,0,y+1.579,-.02,Math.min(w-.12,1.2),.20);
  }
  const n = high ? 4 : use === 'luggage' ? 2 : 3;
  for (let j = 0; j < n; j++) {
    const h = y + 0.24 + (j * (shelf - 0.24)) / n;
    a.block(b, 0, h - 0.017, 0, w, 0.033, d, st.top);
    for (const sign of [-1, 1]) {
      const p = rotated(b, 0, sign * d * 0.255, w, sign < 0 ? 0 : Math.PI);
      if(s.id===annomMarketUnit && k%4===0)annomSectionStock(c,p,h,w-.097,d*.49,Math.floor(k/4)%4,j);
      else if(s.id===legumiUnit) legumiShelf(c,p,h,w-.097,d*.49,k+j);
      else if (s.id === marlowUnit) marlowShelf(c, p, h, w - .097, d * .49, k, j, sign);
      else if(s.id===rivageUnit)rivageCabinetStock(c,p,h,w-.097,d*.49,s.variant+k+(sign<0?0:1),j);
      else if(s.id===alluverraUnit)alluverraShelf(c,p,h,w-.097,k,sign<0?0:1,j);
      else if(threadwing) threadwingShelf(c,p,h,w-.097,d*.49,s.variant+k+(sign<0?0:1),j);
      else stock(c, fashion ? 'fashion' : use, p, 0, h, 0, w - 0.097, s.variant + k + (sign < 0 ? 0 : 1), j);
      if (high) a.block(p, 0, h - 0.02, -d * 0.244, w - 0.127, 0.033, 0.014, s.id===alluverraUnit ? st.trim : white);
    }
  }
  a.block(b, 0, y + shelf, 0, w, 0.055, d, st.cabinetry);
  if(s.id===annomMarketUnit)annomShelf(c,item);
}

function displayIsland(c: Joinery, item: Item) {
  if (c.s.id===waveBrushUnit) return waveBrushCounter(c,item);
  const { a, y, s, st } = c,
    { b, depth: d, use, number: i } = item,
    w = b.width;
  if (s.id === clefUnit) return clefCounter(c,item);
  if (s.id === casiqoUnit) return casiqoCounter(c,item);
  if (s.id === apertureBowUnit) return apertureBowCounter(c,item);
  if (beautyIsland(s) && w >= 2.7) return beautyCounter(c, item);
  const isCrystal = s.id === swarovitUnit;
  const cabinet = isCrystal ? crystalInk : st.cabinetry;
  const trim = isCrystal ? crystalSilver : st.trim;
  const caseGlass = isCrystal ? crystalGlass : displayGlass;
  const caseEdge = isCrystal ? crystalEdge : edge;
  const caseLamp = isCrystal ? crystalLamp : lamp;
  const jewelry = valuables(use),
    beauty = bodyCare(use);
  const h = jewelry ? 0.784 : beauty ? 0.904 : 0.814;
  a.block(b, 0, y + h * 0.5, 0, w - 0.062, h, d - 0.075, cabinet);
  a.block(b, 0, y + 0.074, 0, w - 0.086, 0.105, d - 0.033, trim);
  a.block(b, 0, y + h + 0.028, 0, w, 0.062, d, isCrystal ? neutral : st.top);
  a.block(b, 0, y + h - 0.06, -d * 0.5 + 0.031, w - 0.104, 0.02, 0.033, isCrystal ? crystalSilver : st.lamp);
  if (jewelry) {
    const boxBase = y + h + 0.06;
    const bottom = isCrystal ? crystalPad : velvet;
    a.rug(b, 0, boxBase + 0.002, 0, w - 0.11, d - 0.11, bottom);
    a.rug(b, 0, boxBase + 0.413, 0, w, d, caseGlass);
    for (const k of [-1, 1]) {
      a.face(b, 0, boxBase + 0.202, k * (d / 2 - 0.012), w, 0.419, caseGlass);
      a.block(b, 0, boxBase + 0.416, k * (d / 2 - 0.024), w, 0.027, 0.038, caseEdge);
      a.block(b, 0, boxBase + 0.383, k * (d / 2 - 0.041), w - 0.03, 0.018, 0.021, caseLamp);
      for (const m of [-1, 1])
        a.block(b, k * (w / 2 - 0.019), boxBase + 0.199, m * (d / 2 - 0.029), 0.025, 0.429, 0.035, trim);
      a.block(b, k * (w / 2 - 0.021), boxBase + 0.207, 0, 0.021, 0.405, d, caseGlass);
    }
    vitrine(c,item,boxBase);
    if (isCrystal) swarovitStock(c,item,boxBase+.003);
    else if (s.id === tachHourUnit) tachHourStock(c,item,boxBase+.003);
    else if (s.id === cnjUnit) cnjStock(c,item,boxBase+.003);
    else if (s.id === nacreLucentUnit) nacreLucentStock(c,item,boxBase+.003);
    else if (s.id === stylo.unit) styloStock(c, item, boxBase);
    else stock(c, use, b, 0, boxBase + 0.003, -0.105, w - 0.18, s.variant + i);
    if (s.id!==tachHourUnit && use !== 'jewels' && d > 0.821) stock(c, use, b, 0, boxBase + 0.003, 0.18, w - 0.18, s.variant + i + 1);
  } else if (s.id === 'L4-12' && item.kind === 'plinth') {
    porcelainWindow(c, item, y + h + 0.059);
  } else if (beauty && s.form === 'island' && w > 1.86 && (i + s.variant) % 4 !== 1) {
    testerBar(c, item, y + h + 0.062);
  } else {
    stock(c, use, b, 0, y + h + 0.062, d > 0.64 ? -0.191 : 0, w - 0.096, s.variant + i);
    if (d > 0.83) {
      a.block(b, 0, y + h + 0.126, d * 0.251, w - 0.12, 0.128, d * 0.427, st.backing);
      stock(c, use, b, 0, y + h + 0.191, d * 0.245, w - 0.192, s.variant + i + 1);
    }
    if (beauty && w > 1.79 && s.form === 'island') {
      const u = w * 0.295;
      a.block(b, u, y + h + 0.686, d * 0.25, 0.69, 1.06, 0.085, st.trim);
      beautyCampaign(c, b, u, y + h + 0.706, d * 0.25 - 0.046, 0.654, 0.953);
      a.block(
        b,
        u,
        y + h + 0.733,
        d * 0.25 + 0.047,
        0.628,
        0.893,
        0.039,
        paint(0xc8d0cb, Finish.mirror, 0.076, 0.86),
      );
      for (const k of [-1, 1]) a.block(b, u + k * 0.335, y + h + 0.669, d * 0.25, 0.032, 1.01, 0.107, st.lamp);
    }
  }
  if (isLastSportBay(s.id) && w>1.03) lastSportMark(c,s.id,b,0,y+h*.50,-d*.5+.031,w*.75,.176);
  else if (isQuietCorner(s.id) && w>1.03) quietMark(c,s.id,b,0,y+h*.50,-d*.5+.031,w*.75,.176);
  else if (isFineDetails(s.id) && w>1.03) fineMark(c,s.id,b,0,y+h*.50,-d*.5+.031,w*.75,.176);
  else if (isFourSide(s.id) && w>1.03) fourSideMark(c,s.id,b,0,y+h*.50,-d*.5+.031,w*.75,.176);
  else if (isGroundWardrobe(s.id) && w>1.03) groundMark(c,s.id,b,0,y+h*.50,-d*.5+.031,w*.75,.176);
  else if (isLevelThreeEdit(s.id) && w>1.03) l3EditMark(c,s.id,b,0,y+h*.50,-d*.5+.031,w*.75,.176);
  else if (isIntlQuad(s.id) && w>1.03) quadMark(c,s.id,b,0,y+h*.50,-d*.5+.031,w*.75,.176);
  else if (isCrystal) swarovitCaseFace(c,item,h);
  else if (s.id === tachHourUnit) tachHourFace(c,item,h);
  else if (s.id === cnjUnit) cnjCaseFace(c,item,h);
  else if (s.id===nacreLucentUnit) nacreLucentCasePlaque(c,item,h);
  else if (s.id === stylo.unit) styloCasePlaque(c, item, h);
  else if(isArcadeSpecialist(s.id) && (s.form==='island'||s.id==='L3-47') && w>1) {
    arcadeSpecialistMark(c,s.id,b,0,y+h*.5,-d/2+.031,w*.78,.198);
  }
  else if(isB1Atelier(s.id) && s.form==='island' && w>1) {
    b1AtelierSign(c,s.id,b,0,y+h*.5,-d/2+.031,w*.78,.198);
  }
  else if (s.id===fairwayUnit && item.kind==='plinth') {
    fairwayMark(c.mill.print,a,b,0,y+h*.5,-d/2+.031,w*.79,.225);
  }
  else if (s.id === kivaraUnit && item.kind === 'plinth') {
    // Reuse both original front plinth labels, at the same reveal.
    const v = -d / 2 + .031;
    if (!c.mill.print.suppliedSign(s.id, a, b, 0, y + h * .5, v, .198))
      c.mill.print.sign(a, b, 0, y + h * .5, v, w * .78, .198, kivaraName, st.logo, 3, .14);
  }
  else if (w > 1 && s.form === 'island') {
    if (!((s.id==='B1-12' || leLoiBeautySign(s.id)) && c.mill.print.suppliedSign(s.id,a,b,0,y+h*.5,-d/2+.031,Math.min(.218,w*.23))))
    c.mill.print.sign(a, b, 0, y + h * 0.5, -d / 2 + 0.031, w * 0.78, 0.198, surfaceBrand(s), 0xfff5df, st.style, 0.75);
  }
}
function runway(c: Joinery, i: Item) {
  const { a, y, st, s } = c,
    { b, depth: d } = i;
  const w = b.width;
  a.block(b, 0, y + 0.148, 0, w, 0.252, d, st.cabinetry);
  a.block(b, 0, y + 0.285, 0, w, 0.025, d, st.top);
  a.block(b, 0, y + 0.053, -d * 0.5, w, 0.021, 0.027, st.lamp);
  const n = Math.max(1, Math.floor(w / 0.76)),
    step = w / n;
  for (let j = 0; j < n; j++) {
    const v = (i.number + j + s.variant) % 5;
    const size = s.use === 'kids' ? 0.78 : 1 - 0.021 * (j % 3);
    c.put(
      (s.id === 'B1-06' ? 'MODERNISTA B1-06 curated ivory and ink look ' : s.id === 'L1-21' ? 'GENT look ' : 'model ') + v,
      (a) => s.id === 'B1-06' ? recherieModel(a,v) : s.id === 'L1-21' ? windowModel(a, v) : mannequin(a, v),
      b,
      (j - (n - 1) / 2) * step,
      y + (s.id === 'L1-21' ? 0.2975 : 0.3),
      0,
      size,
      size,
      size,
      j % 2 === 0 ? -0.19 : 0.16,
    );
  }
}
function padded(c: Joinery, i: Item) {
  const { a, st, y } = c,
    { b, depth: d } = i,
    w = b.width;
  a.block(b, 0, y + 0.132, 0, w - 0.116, 0.224, d - 0.121, st.cabinetry);
  a.block(b, 0, y + 0.314, 0, w, 0.228, d, st.fabric);
  a.block(b, 0, y + 0.435, 0, w - 0.046, 0.043, d - 0.031, st.fabric);
  if (i.kind === 'bed') {
    a.block(b, 0, y + 0.559, 0, w, 0.206, d, white);
    a.block(b, 0, y + 0.62, d * 0.47, w, 0.923, 0.134, st.fabric);
    a.block(b, 0, y + 0.721, -d * 0.169, w + 0.03, 0.134, d * 0.618, paint(st.swatch[4], Finish.fabric, 0.87));
    a.block(b, 0, y + 0.802, -d * 0.27, w + 0.03, 0.035, d * 0.221, paint(st.swatch[3], Finish.textile, 0.88));
    for (const k of [-1, 1])
      a.oval(...locate(b, w * 0.227 * k, y + 0.762, d * 0.336), w * 0.22, 0.102, 0.172, porcelain, 10, 6);
  }
}

/** Coarse geometry remains in the aperture even while the high detail
 * sector is draining. All tiers share the same fixture centres. */
export function proxyCase(a: Atelier, i: Item, y: number, st: Scheme, room: Room) {
  const { s } = room;
  if(s.id===lowlandsUnit && i.kind==='screen')return lowlandsFence(a,i,y,false);
  if (i.kind === 'cubicle' || i.kind === 'wash') return washroom(a, room, i, y);
  const { kind: k, b, depth: d } = i,
    w = b.width;
  if (s.id === finchUnit && finchProxy(a,i,y,st)) return;
  if (k === 'sales' && beautyIsland(s) && w >= 2.7) return beautySilhouette(a, i, y, st);
  if (k === 'wall' && s.id === 'L2-25') return shoeArcade(a, i, y);
  if (k === 'wall' && entryReturn(s, b))
    return arcadeShelf(a, s, rotated(b, 0, 0, w, Math.PI), y, d, false);
  if (k === 'wall' && facesVoid(b)) {
    if (s.id === 'L1-21') return collectionWindow(a, s, i, y, st);
    const f = rotated(b, 0, 0, w, Math.PI);
    a.block(f, 0, y + 1.51, d * 0.44, w, 3.02, 0.062, st.backing);
    a.block(f, 0, y + 0.217, 0, w, 0.428, d, st.cabinetry);
    a.block(f, 0, y + 2.949, 0, w, 0.047, d * 0.54, st.lamp);
    const n = Math.max(1, Math.round(w / 1.58));
    for (let j = 0; j < n; j++) {
      const u = ((j - (n - 1) / 2) * w) / n;
      if (i.use === 'shoes') {
        for (let k = 0; k < 4; k++) {
          a.block(f, u, y + 0.514 + k * 0.472, 0, w / n - 0.12, 0.038, d * 0.74, st.trim);
          for (const sign of [-1, 1])
            a.block(f, u + sign * 0.281, y + 0.607 + k * 0.472, 0, 0.223, 0.136, 0.246, st.swatch[(j + k) % 5]);
        }
      } else {
        a.block(f, u, y + 1.191, 0, 0.216, 1.52, 0.198, neutral);
        a.block(f, u, y + 1.64, 0, 0.472, 0.549, 0.256, st.swatch[j % 5]);
        a.block(f, u, y + 2.035, 0, 0.191, 0.207, 0.194, neutral);
      }
    }
    return;
  }
  if (k === 'table' || k === 'booth') {
    a.block(b, 0, y + 0.407, 0, 0.19, 0.779, 0.19, metal);
    a.block(b, 0, y + 0.781, 0, 1.236, 0.067, 0.837, st.top);
    for (const sign of [-1, 1]) a.block(b, 0, y + 0.45, sign * 0.734, 1.33, 0.653, 0.512, st.fabric);
    return;
  }
  const height =
    k === 'wall' || k === 'kitchen' || k === 'screen'
      ? 2.65
      : k === 'mannequin'
        ? 2.03
        : k === 'rail' || k === 'cabinet'
          ? 1.46
          : k === 'seat' || k === 'bed'
            ? 0.58
            : 0.89;
  if (k === 'rail' || k === 'mannequin') {
    const count = k === 'rail' ? 5 : Math.max(1, Math.floor(w / 0.76));
    for (let j = 0; j < count; j++) {
      const t = ((j - (count - 1) / 2) * w) / count;
      a.block(
        b,
        t,
        y + height * 0.638,
        0,
        Math.min(w / count - 0.03, 0.365),
        height * 0.535,
        0.391,
        st.swatch[j % st.swatch.length],
      );
      if (k === 'mannequin') a.block(b, t, y + height * 0.352, 0, 0.179, 1.32, 0.131, neutral);
    }
    a.block(b, 0, y + 0.145, 0, w, 0.2, d * 0.798, st.cabinetry);
    return;
  }
  a.block(b, 0, y + height * 0.5, 0, w, height, d, st.cabinetry);
  const tall = height > 1.22;
  if (k === 'wall' || k === 'kitchen' || k === 'cabinet') {
    const n = tall ? 4 : 1;
    for (let j = 0; j < n; j++) {
      a.face(
        b,
        0,
        y + 0.327 + ((height - 0.294) * (j + 0.35)) / n,
        -d * 0.5 - 0.016,
        w - 0.048,
        ((height - 0.311) / n) * 0.71,
        j % 2 ? st.swatch[j] : st.backing,
      );
      a.face(b, 0, y + 0.298 + ((height - 0.307) * j) / n, -d * 0.5 - 0.022, w - 0.043, 0.027, st.lamp);
    }
  } else if (k === 'sales' || k === 'plinth' || k === 'counter') {
    a.block(b, 0, y + height, 0, w, 0.063, d, st.top);
    for (let j = 0; j < 3; j++)
      a.block(b, (j - 1) * w * 0.294, y + height + 0.17, 0, w * 0.216, 0.27, d * 0.43, st.swatch[j]);
  }
}
export function casework(c: Joinery, r: Room, i: Item) {
  if (boutiqueCafe(c, i)) return;
  if (c.s.id === rivageUnit || c.s.id === rimoraUnit) {
    c = travelMill(c);
    if (i.kind !== 'wall' || !facesVoid(i.b)) luggageDetails(c, i);
  }
  const { a, y, st } = c;
  if (r.s.id===g2foldUnit) {
    if (i.kind==='wall') return g2foldWall(c,i);
    if (i.kind==='mannequin') return g2foldWindow(c,i);
    if (i.kind==='rail') return g2foldRail(c,i);
    if (i.kind==='plinth') return g2foldPlinth(c,i);
  }
  if (clovettaItem(c,i)) return;
  if (r.s.id===mavemontUnit && mavemontItem(c,i)) return;
  if (r.s.id===mianvellUnit && mianvellItem(c,i)) return;
  if (r.s.id===chilvanaUnit && chilvanaItem(c,i)) return;
  if (r.s.id===pleatKoviaUnit && pleatKoviaItem(c,i)) return;
  if (r.s.id===briscoviUnit && briscoviItem(c,i)) return;
  if (r.s.id===jacqoraUnit && jacqoraItem(c,i)) return;
  if (r.s.id===softstrideUnit && softstrideItem(c,i)) return;
  if (r.s.id===samsonivaUnit && samsonivaItem(c,i)) return;
  if (r.s.id===bosoundUnit && bosoundItem(c,i)) return;
  if (r.s.id===dynaireUnit && dynaireItem(c,i)) return;
  if (r.s.id===denyrkUnit) {
    if (i.kind==='wall') return denyrkWall(c,i);
    if (i.kind==='mannequin') return denyrkWindow(c,i);
    if (i.kind==='rail') return denyrkRail(c,i);
    if (i.kind==='plinth') return denyrkPlinth(c,i);
  }
  switch (i.kind) {
    case 'cubicle':
    case 'wash':
      return washroom(a, r, i, y, c.put);
    case 'cash':
    case 'host':
      return cashDesk(c, i);
    case 'bed':
    case 'seat':
      return padded(c, i);
    case 'rail':
      return rail(c, i);
    case 'wall':
      if (c.s.id === finchUnit) return finchWall(c,i);
      if (c.s.id === kittyUnit && !facesVoid(i.b)) return kittyWall(c,i);
      if (c.s.id === mirrorCrateUnit && !facesVoid(i.b)) return mirrorCrateWall(c,i);
      if (entryReturn(c.s, i.b)) {
        returnPanelling(c, i);
        return arcadeShelf(c.a, c.s, rotated(i.b, 0, 0, i.b.width, Math.PI), c.y, i.depth, true);
      }
      if (c.s.id === dsqubedUnit && !facesVoid(i.b)) return dsqubedDenimWall(c, i);
      if(c.s.id===rivageUnit && !facesVoid(i.b))return rivageWall(c,i);
      if(c.s.id===xyzUnit && !facesVoid(i.b))return xyzShoeWall(c,i);
      return facesVoid(i.b) ? showcase(c, i) : propsWall(c, i);
    case 'cabinet':
      if(c.s.id===loomfiveUnit)return loomfiveCabinet(c,i);
      return c.s.id===evorianUnit ? evorianCabinet(c,i) : displayCabinet(c, i);
    case 'plinth':
    case 'sales':
      if (c.s.id === finchUnit) return i.kind === 'plinth' ? finchWindow(c,i) : finchSales(c,i);
      if (c.s.id === kittyUnit) return kittyPlinth(c,i);
      if (c.s.id === mirrorCrateUnit) return mirrorCrateIsland(c,i);
      if (c.s.id === coSaiThanhUnit) return coSaiThanhSales(c, i);
      if (c.s.id === armannoParfumUnit && i.kind==='sales') return armannoParfumSales(c,i);
      if (c.s.id === esselyraUnit && i.kind==='sales') return esselyraCounter(c,i);
      if (c.s.id === veracielUnit && i.kind==='sales') return veracielCounter(c,i);
      if (c.s.id === penwickRoweUnit && i.kind==='sales') return penwickCounter(c,i);
      if (c.s.id === shiromeiUnit && i.kind==='sales') return shiromeiCounter(c,i);
      if (c.s.id === crestvaneUnit && i.kind==='sales') return crestvaneCounter(c,i);
      if (c.s.id === torenNoirUnit && i.kind==='sales') return torenCounter(c,i);
      if (c.s.id === lusshUnit) return lusshDisplay(c, i);
      if (c.s.id === dsqubedUnit) return dsqubedPlinth(c, i);
      if (c.s.id === 'L2-03' || c.s.id === 'L2-05') return westFashionPlinth(c, i, c.s.id);
      if(c.s.id===rivageUnit)return rivagePilot(c,i);
      if(c.s.id===xyzUnit)return xyzFeature(c,i);
      if (i.kind === 'plinth' && c.s.id === 'L1-02') return salonTable(c,i);
      if (i.kind === 'plinth') bagPlinth(c, i);
      return displayIsland(c, i);
    case 'mannequin':
      if (isWestFashionUnit(c.s.id)) return westFashionRunway(c, i, c.s.id);
      return c.s.id === dsqubedUnit ? dsqubedRunway(c, i) : runway(c, i);
    case 'screen': {
      if(isLastSportBay(c.s.id)){
        const {b,depth:d}=i,w=b.width;
        a.block(b,0,y+1.07,0,w,2.14,d,st.fascia);
        for(const k of [-1,1]){
          const pos=k*(d*.5+.009);
          a.face(b,0,y+1.27,pos,w-.09,1.65,st.lining,undefined,k>0);
          lastSportMark(c,c.s.id,b,0,y+1.34,pos+k*.002,w-.17,.29,k>0);
        }
        return;
      }
      if(isQuietCorner(c.s.id)){
        const {b,depth:d}=i,w=b.width;
        a.block(b,0,y+1.07,0,w,2.14,d,st.fascia);
        for(const k of [-1,1]){
          const pos=k*(d*.5+.009);
          a.face(b,0,y+1.27,pos,w-.09,1.65,st.lining,undefined,k>0);
          quietMark(c,c.s.id,b,0,y+1.34,pos+k*.002,w-.17,.29,k>0);
        }
        return;
      }
      if(isFineDetails(c.s.id)){
        const {b,depth:d}=i,w=b.width;
        a.block(b,0,y+1.07,0,w,2.14,d,st.fascia);
        for(const k of [-1,1]){
          const pos=k*(d*.5+.009);
          a.face(b,0,y+1.27,pos,w-.09,1.65,st.lining,undefined,k>0);
          fineMark(c,c.s.id,b,0,y+1.34,pos+k*.002,w-.17,.29,k>0);
        }
        return;
      }
      if(isFourSide(c.s.id)){
        const {b,depth:d}=i,w=b.width;
        a.block(b,0,y+1.07,0,w,2.14,d,st.fascia);
        for(const k of [-1,1]){
          const pos=k*(d*.5+.009);
          a.face(b,0,y+1.27,pos,w-.09,1.65,st.lining,undefined,k>0);
          fourSideMark(c,c.s.id,b,0,y+1.34,pos+k*.002,w-.17,.29,k>0);
        }
        return;
      }
      if(isGroundWardrobe(c.s.id)){
        const {b,depth:d}=i,w=b.width;
        a.block(b,0,y+1.07,0,w,2.14,d,st.fascia);
        for(const k of [-1,1]){
          const pos=k*(d*.5+.009);
          a.face(b,0,y+1.27,pos,w-.09,1.65,st.lining,undefined,k>0);
          groundMark(c,c.s.id,b,0,y+1.34,pos+k*.002,w-.17,.29,k>0);
        }
        return;
      }
      if(isLevelThreeEdit(c.s.id)){
        const {b,depth:d}=i,w=b.width;
        a.block(b,0,y+1.07,0,w,2.14,d,st.fascia);
        for(const k of [-1,1]){
          const pos=k*(d*.5+.009);
          a.face(b,0,y+1.27,pos,w-.09,1.65,st.lining,undefined,k>0);
          l3EditMark(c,c.s.id,b,0,y+1.34,pos+k*.002,w-.17,.29,k>0);
        }
        return;
      }
      if(isIntlQuad(c.s.id)){
        const {b,depth:d}=i,w=b.width;
        a.block(b,0,y+1.07,0,w,2.14,d,st.fascia);
        for(const k of [-1,1]){
          const pos=k*(d*.5+.009);
          a.face(b,0,y+1.27,pos,w-.09,1.65,st.lining,undefined,k>0);
          quadMark(c,c.s.id,b,0,y+1.34,pos+k*.002,w-.17,.29,k>0);
        }
        return;
      }
      if(isLocalSpecialist(c.s.id)){
        const {b,depth:d}=i,w=b.width;
        a.block(b,0,y+1.07,0,w,2.14,d,st.fascia);
        for(const k of [-1,1]){
          const z=k*(d*.5+.009);
          a.face(b,0,y+1.29,z,w-.09,1.64,st.lining,undefined,k>0);
          localSpecialistMark(c.mill.print,a,c.s.id,b,0,y+1.35,z+k*.003,w-.18,.30,k>0);
        }
        return;
      }
      if (c.s.id===legumiUnit) return legumiScreen(c,i);
      if (isArcadeSpecialist(c.s.id)) {
        const { b, depth:d }=i;
        const w=b.width;
        a.block(b,0,y+1.07,0,w,2.14,d,st.fascia);
        for(const k of [-1,1]){
          const pos=k*(d*.5+.009);
          a.face(b,0,y+1.27,pos,w-.09,1.65,st.lining,undefined,k>0);
          arcadeSpecialistMark(c,c.s.id,b,0,y+1.34,pos+k*.002,w-.17,.27,k>0);
        }
        return;
      }
      if (isB1Atelier(c.s.id)) return b1AtelierScreen(c,c.s.id,i);
      if (c.s.id===tachHourUnit) return tachHourScreen(c,i);
      if (c.s.id === threadwingUnit) return threadwingScreen(c,i);
      if (c.s.id === coSaiThanhUnit) return coSaiThanhScreen(c, i);
      if (c.s.id === nacreLucentUnit) return nacreLucentScreen(c,i);
      if (c.s.id === kisaragiUnit) return kisaragiScreen(c,i);
      if (c.s.id === nagoleafUnit) return nagoleafScreen(c,i);
      if (c.s.id === evorianUnit) return evorianScreen(c,i);
      if (c.s.id === alluverraUnit) return alluverraScreen(c, i);
      if(c.s.id===lowlandsUnit)return lowlandsFence(a,i,y,true);
      if (c.s.id === esselyraUnit) return esselyraPanel(c,i);
      if (c.s.id === torenNoirUnit) return torenPanel(c,i);
      if (c.s.id === penwickRoweUnit) return penwickPanel(c,i);
      if (c.s.id === casiqoUnit) return casiqoScreen(c,i);
      if (beautyIsland(c.s)) return beautyScreen(c, i);
      const { b, depth: d } = i;
      const catinat = c.s.id === 'B2-23';
      const screen = catinat ? paint(0x123e40, Finish.enamel, .47) : st.fascia;
      a.block(b, 0, y + 1.07, 0, b.width, 2.14, d, screen);
      if (c.s.id === marlowUnit) marlowScreenMarks(a, i, y, c.mill.print);
      for (const k of [-1, 1]) {
        const pos = (d * 0.5 + 0.009) * k;
        if (catinat) {
          c.mill.print.catinat(a,b,0,y+1.65,pos,Math.min(.32,(b.width-.12)/2.71),k>0);
          c.mill.print.sign(a,b,0,y+1.18,pos,Math.min(.94,b.width-.14),.177,'CÀ PHÊ · TRÀ',0xffe9c4,3,.66,k>0);
          c.mill.print.sign(a,b,0,y+.88,pos,Math.min(.84,b.width-.14),.125,'GỌI MÓN',0xffe9c4,3,.66,k>0);
        } else if (c.s.id === stylo.unit) {
          c.mill.print.sign(a,b,0,y+1.40,pos,b.width-.12,.235,stylo.name,0xffefd9,1,.66,k>0);
          c.mill.print.sign(a,b,0,y+1.02,pos,b.width-.18,.133,'BẠC & PHỤ KIỆN',0xffefd9,3,.50,k>0);
        } else if (c.s.id !== marlowUnit) beautyCampaign(c, b, 0, y + 1.27, pos, Math.min(b.width - 0.03, 1.153), 1.651, k > 0);
        for (const j of [-1, 1]) a.block(b, j * (b.width / 2 - 0.061), y + 1.06, pos, 0.032, 2.09, 0.021, st.lamp);
      }
      return;
    }
    case 'counter':
      if (r.s.use === 'reception') return informationDesk(c,i);
  }
  proxyCase(a, i, y, st, r);
}
