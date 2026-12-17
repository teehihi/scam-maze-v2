import { gogiHouseScheme, gogiHouseUnit } from './gogiHouse';
import { isLastSportBay, lastSportScheme } from './lastSportBays';
import { isQuietCorner, quietScheme } from './quietCorners';
import { isFineDetails, fineScheme } from './fineDetails';
import { isFourSide, fourSideScheme } from './fourSideConcessions';
import { isGroundWardrobe, groundWardrobeScheme } from './groundAndWardrobe';
import { isLevelThreeEdit, levelThreeScheme } from './levelThreeEdit';
import { isIntlQuad, quadScheme } from './internationalQuad';
import { isLocalSpecialist, localSpecialistScheme } from './localSpecialists';
import { sunwinkScheme, sunwinkUnit } from './sunwinkStudio';
import { dynaireScheme, dynaireUnit } from './dynaire';
import { tachHourScheme, tachHourUnit } from './tachHour';
import { fairwayScheme, fairwayUnit } from './fairwayLine';
import { arcadeSpecialistScheme, isArcadeSpecialist } from './arcadeSpecialists';
import { b1AtelierScheme, isB1Atelier } from './b1FashionAteliers';
import { waveBrushScheme, waveBrushUnit } from './waveBrush';
import { marlowScheme, marlowUnit } from './marlowJunction';
import { kivaraScheme, kivaraUnit } from './maisonKivara';
import { isModernistaUnit, modernistaScheme } from './modernista';
import { mirrorCrateScheme, mirrorCrateUnit } from './mirrorCrate';
import { coSaiThanhScheme, coSaiThanhUnit } from './coSaiThanh';
import { clefScheme, clefUnit } from './clefDeSoie';
import { golfScheme, isGolfUnit } from './golfRetail';
import { koluverraScheme, koluverraUnit } from './koluverra';
import { isTravelBathUnit, travelBathScheme } from './travelBath';
import { isWestFashionUnit, westFashionScheme } from './westFashion';
import { dsqubedScheme, dsqubedUnit } from './dsqubed';
import { moriyuzuScheme, moriyuzuUnit } from './moriyuzu';
import { sorinScheme, sorinUnit } from './sushiSorin';
import { asanomoriScheme, asanomoriUnit } from './asanomori';
import { boteyoriScheme, boteyoriUnit } from './boteyori';
import { tamonariScheme, tamonariUnit } from './tamonari';
import { teaBoutiqueScheme, teaBoutiqueUnit } from './teaWorthGoldBoutique';
import { alluverraScheme, alluverraUnit } from './alluverraCacao';
import { paulierScheme, paulierUnit } from './paulier';
import { mavemontScheme, mavemontUnit } from './mavemont';
import { veracielScheme, veracielUnit } from './maisonVeraciel';
import { clovettaScheme, clovettaUnit } from './clovetta';
import { penwickRoweScheme, penwickRoweUnit } from './penwickRowe';
import { shiromeiScheme, shiromeiUnit } from './shiromei';
import { crestvaneScheme, crestvaneUnit } from './crestvane';
import { torenNoirScheme, torenNoirUnit } from './torenNoir';
import { evorianScheme, evorianUnit } from './evorian';
import { loomfiveScheme, loomfiveUnit } from './loomfive';
import { esselyraScheme, esselyraUnit } from './esselyra';
import { casiqoScheme, casiqoUnit } from './casiqo';
import { armannoParfumScheme, armannoParfumUnit } from './armannoParfum';
import { hokavenScheme, hokavenUnit } from './hokaven';
import { havaterraScheme, havaterraUnit } from './havaterra';
import { inningScheme, inningUnit } from './urbanInning';
import { wilvexScheme, wilvexUnit } from './wilvexTennis';
import { viveloraScheme, viveloraUnit } from './vivelora';
import { niospiraScheme, niospiraUnit } from './niospira';
import { chatefraisScheme, chatefraisUnit } from './chatefrais';
import { mucOngTamScheme, mucOngTamUnit } from './mucOngTam';
import { traVangScheme, traVangUnit } from './traVang';
import { finchScheme, finchUnit } from './atelierFinch';
import { g2foldScheme, g2foldUnit } from './g2fold';
import { skiffScheme, skiffUnit } from './skiffSiam';
import { trufavoScheme, trufavoUnit } from './trufavo';
import { chilvanaScheme, chilvanaUnit } from './chilvana';
import { mianvellScheme, mianvellUnit } from './mianvell';
import { pleatKoviaScheme, pleatKoviaUnit } from './pleatKovia';
import { briscoviScheme, briscoviUnit } from './briscovi';
import { jacqoraScheme, jacqoraUnit } from './jacqora';
import { softstrideScheme, softstrideUnit } from './softstride';
import { samsonivaScheme, samsonivaUnit } from './samsoniva';
import { bosoundScheme, bosoundUnit } from './bosound';
import { katsuIoriScheme, katsuIoriUnit } from './katsuIori';
import { tabbyRollsScheme, tabbyRollsUnit } from './tabbyRolls';
import { kisaragiScheme, kisaragiUnit } from './kisaragi';
import { luxiLoopScheme, luxiLoopUnit } from './luxiLoop';
import { nagoleafScheme, nagoleafUnit } from './nagoleaf';
import { legumiScheme, legumiUnit } from './legumiPantry';
import { hokkaiScheme, hokkaiUnit } from './hokkaiSwirl';
import { vicayaScheme, vicayaUnit } from './vicayaCafe';
import { pepperBoxScheme, pepperBoxUnit } from './pepperBox';
import { jellyHopScheme, jellyHopUnit } from './jellyHop';
import { prismEditScheme, prismEditUnit } from './prismEdit';
import { apertureBowScheme, apertureBowUnit } from './apertureBow';
import { denyrkScheme, denyrkUnit } from './denyrk';
import { rivageScheme, rivageUnit } from './rivageTravel';
import { jenPelloScheme, jenPelloUnit } from './jenPello';
import { stanveilScheme, stanveilUnit } from './stanveil';
import { kidfoliaScheme, kidfoliaUnit } from './kidfolia';
import { kivaferScheme, kivaferUnit } from './kivafer';
import { norikasaScheme, norikasaUnit } from './norikasa';
import { yamareiScheme, yamareiUnit } from './yamareiKeys';
import { hurovaScheme, hurovaUnit } from './hurova';
import { balimiuScheme, balimiuUnit, blokoniqScheme, blokoniqUnit } from './blokoniqBalimiu';
import { tamotrekScheme, tamotrekUnit } from './tamotrek';
import { mirukoScheme, mirukoUnit } from './mirukoHouse';
import { kapsumiScheme, kapsumiUnit } from './kapsumi';
import { homeEditorialScheme, isHomeEditorial } from './homeEditorial';
import { kittyScheme, kittyUnit } from './kittyKensington';
import { xyzScheme, xyzUnit } from './xyzStage';
import { black, brass, Finish, glass, light, nickel, paint, porcelain, steel, veneer, type Skin } from './atelier';
import { bodyCare, catering, garments, valuables } from './fit';
import type { Space, Use } from './programme';
import { starducksScheme, starducksUnit } from './starducks';
import { stylo, styloScheme } from './stylo';
import { nacreLucentScheme, nacreLucentUnit } from './nacreLucent';
import { cnjScheme, cnjUnit } from './cnj';

export type Scheme = {
  fascia: Skin;
  logo: number;
  style: number;
  trim: Skin;
  lining: Skin;
  end: Skin;
  floor: Skin;
  cabinetry: Skin;
  top: Skin;
  backing: Skin;
  lamp: Skin;
  glazing: Skin;
  ceiling: Skin;
  fabric: Skin;
  swatch: number[];
  print: number;
};
const cool = light(0xebf5ff, 2.03),
  sun = light(0xfff0d6, 2.35),
  amber = light(0xffc46a, 1.94);
const ivory = paint(0xf1e8d8, Finish.stone, 0.35);
const gold = steel(0xd8b068, 0.21),
  bronze = steel(0x835239, 0.29);
const charcoal = paint(0x211f22, Finish.enamel, 0.25, 0.1),
  walnut = veneer(0x76412a);
const oak = veneer(0xc99768),
  plaster = paint(0xeee9df, Finish.stone, 0.78);
const lacquer = paint(0x161519, Finish.enamel, 0.14, 0.14);
const palette = [
  [0x211e23, 0x665446, 0xc6a772, 0xf0e9db, 0xb1a497, 0x715b57],
  [0x253748, 0x8aa3b1, 0xf1e7d7, 0x3d5a7a, 0x181e28, 0xb96c4c],
  [0xf7e0d0, 0xc96b64, 0xb64040, 0xc9c0b1, 0xeacd9e, 0x79343d],
  [0xc2cdbd, 0x677663, 0x405849, 0x2b3f36, 0xc19d70, 0xede3ce],
  [0x752c26, 0xe8cdb3, 0x2a2326, 0xd1a354, 0xc16a3e, 0xf3eadb],
  [0xe12532, 0xe97d1e, 0x98bb26, 0x10afa6, 0x2573ad, 0xf1d24e],
  [0x12345e, 0x2b5788, 0x4d6e96, 0x8fb0ce, 0xd7dfde, 0x162036],
  [0x2b2f35, 0x101720, 0xd74a29, 0xf4dd34, 0xeeeade, 0x78ade0],
  [0xce8a74, 0xe8c79a, 0x7c9e99, 0xb2c5cd, 0xf8ebd4, 0x174954],
];
const inks = [0x122e45, 0x762d39, 0x272326, 0x3d5756, 0x773e2e, 0xbb9b71, 0x242529, 0x435047];
export function watchPrint(use: Use) {
  if (valuables(use)) return 1;
  if (bodyCare(use)) return 0;
  if (use === 'sushi' || use === 'noodles') return 3;
  if (catering(use) || use === 'market' || use === 'pantry') return 2;
  if (use === 'tech' || use === 'audio') return 7;
  if (garments(use)) return 4;
  if (use === 'home' || use === 'bedding') return 6;
  return 5;
}
export function interiorScheme({ use: u, variant: v, form, id }: Space): Scheme {
  const odd = v % 2 === 1,
    ink = inks[v % inks.length];
  const dark = odd || u === 'sport' || u === 'tech';
  const s: Scheme = {
    fascia: dark ? ink : ivory,
    logo: dark ? 0xfff8e6 : 0x201f25,
    style: v % 4,
    trim: odd ? brass : nickel,
    lining: plaster,
    end: paint(ink, Finish.enamel, 0.34),
    floor: paint(0xddd2bf, Finish.stone, 0.42),
    cabinetry: oak,
    top: porcelain,
    backing: 0xefe5d4,
    lamp: sun,
    glazing: glass(odd ? 0xc2d6da : 0xc4cdda, 0.105),
    ceiling: 0xece6dd,
    fabric: paint(ink, Finish.fabric, 0.78),
    swatch: palette[v % 5],
    print: bodyCare(u) ? [0, 5, 6][v % 3] : valuables(u) && odd ? 7 : watchPrint(u),
  };
  if (isModernistaUnit(id)) return modernistaScheme(s,id);
  if (id === asanomoriUnit) return asanomoriScheme(s);
  if (id === boteyoriUnit) return boteyoriScheme(s);
  if (id === tamonariUnit) return tamonariScheme(s);
  if (id === teaBoutiqueUnit) return teaBoutiqueScheme(s);
  if (id === alluverraUnit) return alluverraScheme(s);
  if (id === paulierUnit) return paulierScheme(s);
  if (id === finchUnit) return finchScheme(s);
  if (id === clefUnit) return clefScheme(s);
  if (id === armannoParfumUnit) return armannoParfumScheme(s);
  if (id === esselyraUnit) return esselyraScheme(s);
  if (id === veracielUnit) return veracielScheme(s);
  if (id === penwickRoweUnit) return penwickRoweScheme(s);
  if (id === shiromeiUnit) return shiromeiScheme(s);
  if (id === crestvaneUnit) return crestvaneScheme(s);
  if (id === torenNoirUnit) return torenNoirScheme(s);
  if (id === marlowUnit) return marlowScheme(s);
  if (id===evorianUnit) return evorianScheme(s);
  if (id===loomfiveUnit) return loomfiveScheme(s);
  if (id === casiqoUnit) return casiqoScheme(s);
  if (id === sunwinkUnit) return sunwinkScheme(s);
  if (id === kivaraUnit) return kivaraScheme(s);
  if (id === koluverraUnit) return koluverraScheme(s);
  if (id === hokavenUnit) return hokavenScheme(s);
  if (id === havaterraUnit) return havaterraScheme(s);
  if (id === inningUnit) return inningScheme(s);
  if (id === wilvexUnit) return wilvexScheme(s);
  if (id === denyrkUnit) return denyrkScheme(s);
  if (id === mianvellUnit) return mianvellScheme(s);
  if (id === chilvanaUnit) return chilvanaScheme(s);
  if (id === pleatKoviaUnit) return pleatKoviaScheme(s);
  if (id === briscoviUnit) return briscoviScheme(s);
  if (id === jacqoraUnit) return jacqoraScheme(s);
  if (id === softstrideUnit) return softstrideScheme(s);
  if (id === luxiLoopUnit) return luxiLoopScheme(s);
  if (id === samsonivaUnit) return samsonivaScheme(s);
  if (id === bosoundUnit) return bosoundScheme(s);
  if (id === katsuIoriUnit) return katsuIoriScheme(s);
  if (id === tabbyRollsUnit) return tabbyRollsScheme(s);
  if (id === dynaireUnit) return dynaireScheme(s);
  if (id === kisaragiUnit) return kisaragiScheme(s);
  if (id === nagoleafUnit) return nagoleafScheme(s);
  if (id === legumiUnit) return legumiScheme(s);
  if (id === hokkaiUnit) return hokkaiScheme(s);
  if (id === vicayaUnit) return vicayaScheme(s);
  if (id === pepperBoxUnit) return pepperBoxScheme(s);
  if (id === jellyHopUnit) return jellyHopScheme(s);
  if (id === tachHourUnit) return tachHourScheme(s);
  if (id === fairwayUnit) return fairwayScheme(s);
  if(isArcadeSpecialist(id)) return arcadeSpecialistScheme(s,id);
  if (isB1Atelier(id)) return b1AtelierScheme(s,id);
  if (isLocalSpecialist(id)) return localSpecialistScheme(s,id);
  if (isIntlQuad(id)) return quadScheme(s,id);
  if (isLevelThreeEdit(id)) return levelThreeScheme(s,id);
  if (isGroundWardrobe(id)) return groundWardrobeScheme(s,id);
  if (isFourSide(id)) return fourSideScheme(s,id);
  if (isFineDetails(id)) return fineScheme(s,id);
  if (isQuietCorner(id)) return quietScheme(s,id);
  if (isLastSportBay(id)) return lastSportScheme(s,id);
  if (id === waveBrushUnit) return waveBrushScheme(s);
  if (id === prismEditUnit) return prismEditScheme(s);
  if (id === apertureBowUnit) return apertureBowScheme(s);
  if (id === viveloraUnit) return viveloraScheme(s);
  if (id === g2foldUnit) return g2foldScheme(s);
  if (id === skiffUnit) return skiffScheme(s);
  if (id === trufavoUnit) return trufavoScheme(s);
  if (id === niospiraUnit) return niospiraScheme(s);
  if (id === mucOngTamUnit) return mucOngTamScheme(s);
  if (id === chatefraisUnit) return chatefraisScheme(s);
  if (id === traVangUnit) return traVangScheme(s);
  if (id === sorinUnit) return sorinScheme(s);
  if (id === moriyuzuUnit) return moriyuzuScheme(s);
  if (id === kittyUnit) return kittyScheme(s);
  if (id === rivageUnit) return rivageScheme(s);
  if (id === mavemontUnit) return mavemontScheme(s);
  if (id===clovettaUnit) return clovettaScheme(s);
  if (id===norikasaUnit) return norikasaScheme(s);
  if (id===tamotrekUnit) return tamotrekScheme(s);
  if (id===mirukoUnit) return mirukoScheme(s);
  if (id===kapsumiUnit) return kapsumiScheme(s);
  if (id===blokoniqUnit) return blokoniqScheme(s);
  if (id===balimiuUnit) return balimiuScheme(s);
  if (id===yamareiUnit) return yamareiScheme(s);
  if (id===kivaferUnit) return kivaferScheme(s);
  if (id===hurovaUnit) return hurovaScheme(s);
  if (id===kidfoliaUnit) return kidfoliaScheme(s);
  if (id===jenPelloUnit) return jenPelloScheme(s);
  if (id===stanveilUnit) return stanveilScheme(s);
  if (isHomeEditorial(id)) return homeEditorialScheme(s,id);
  if (id === xyzUnit) return xyzScheme(s);
  if (id === starducksUnit) return starducksScheme(s);
  if (id === nacreLucentUnit) return nacreLucentScheme(s);
  if (id === stylo.unit) return styloScheme(s);
  if (id === cnjUnit) return cnjScheme(s);
  if (id === 'L3-40') return {
    ...s, fascia: charcoal, trim: black, lining: paint(0x3b3c42,Finish.stone,.56),
    end: lacquer, floor: veneer(0xbf8d5e), cabinetry: lacquer, top: charcoal,
    ceiling: paint(0x22252c,Finish.enamel,.67), backing: 0x252930,
    logo: 0xfff5e7, lamp: light(0xffead7,1.38), style: 3,
  };
  if (u === 'wc' || u === 'core') {
    s.fascia = u === 'wc' ? 0x354246 : ivory;
    s.logo = 0xfff9ed;
    s.style = 0;
    s.lining = paint(0xe8ded1, Finish.stone, 0.35);
    s.end = paint(0x665e54, Finish.granite, 0.44);
    s.floor = paint(0xd0cbc1, Finish.granite, 0.39);
    s.cabinetry = veneer(0x885c3c);
    s.top = porcelain;
  } else if (u === 'watch' || u === 'jewels' || u === 'bags' || u === 'perfume') {
    s.style = 1;
    s.fascia = v % 3 === 0 ? ivory : paint(v % 3 === 1 ? ink : 0x191a21, Finish.enamel, 0.23);
    s.logo = v % 3 === 0 ? 0x362b22 : 0xffefd0;
    s.trim = gold;
    s.lining = paint(v % 3 === 1 ? 0xb5a18a : 0xeee4d7, Finish.stone, 0.31);
    s.end = odd ? paint(0x251f21, Finish.slats, 0.36) : veneer(0x76462d);
    s.floor = paint(v % 3 === 0 ? 0x827363 : 0xf5ead8, Finish.marble, 0.23);
    s.cabinetry = odd ? lacquer : walnut;
    s.backing = odd ? 0xeee1c8 : 0x3a2a25;
    s.top = paint(0xdac9ab, Finish.fabric, 0.55);
    s.ceiling = odd ? 0xd4bd98 : 0x47382e;
    s.lamp = odd ? sun : amber;
  } else if (bodyCare(u) || u === 'optics') {
    s.trim = odd ? gold : steel(0xbe8d83, 0.28);
    s.lamp = v % 3 === 0 ? cool : sun;
    s.cabinetry = [lacquer, porcelain, paint(0xb67868, Finish.enamel, 0.27), oak][v % 4];
    s.top = paint(0xfaf6f2, Finish.marble, 0.19);
    s.end = odd ? 0x201d20 : 0xe9c0ac;
    s.floor = paint(v % 3 === 0 ? 0x2f2a31 : 0xf5ede9, Finish.marble, 0.21);
    s.swatch = palette[2];
  } else if (id === 'L4-14') {
    s.fascia = veneer(0xba8856);
    s.floor = paint(0x876247, Finish.wood, 0.63);
    s.lining = paint(0xdeb989, Finish.wood, 0.59);
    s.end = paint(0x8d623e, Finish.slats, 0.58);
    s.ceiling = plaster;
    s.cabinetry = veneer(0xdeba8c);
    s.trim = charcoal;
  } else if (id === 'L4-15' || id === 'L4-16') {
    s.style = 1;
    s.fascia = paint(0x12382d, Finish.enamel, 0.305);
    s.logo = 0xfff3da;
    s.trim = gold;
    s.lining = paint(0xc89868, Finish.slats, 0.61);
    s.end = paint(0x1a4838, Finish.ceramic, 0.38);
    s.ceiling = paint(0x211b1b, Finish.enamel, 0.61);
    s.floor = paint(0xd4c4ab, Finish.stone, 0.52);
    s.cabinetry = veneer(0xd19e65);
    s.top = paint(0xf3eddd, Finish.marble, 0.31);
    s.fabric = paint(0x3a6046, Finish.fabric, 0.79);
  } else if (catering(u)) {
    const asian = u === 'sushi' || u === 'grill' || u === 'noodles';
    s.style = asian ? 3 : odd ? 2 : 1;
    s.fascia = asian ? paint(odd ? 0x321c17 : 0xa33424, Finish.wood, 0.51) : v % 3 === 0 ? 0x134036 : walnut;
    s.logo = 0xffebbc;
    s.trim = odd ? bronze : brass;
    s.lining = asian
      ? paint(odd ? 0x9b6946 : 0x62412f, Finish.slats, 0.56)
      : v % 3 === 0
        ? paint(0x995c43, Finish.brick, 0.75)
        : ivory;
    s.end = asian ? 0x542722 : 0x14352d;
    s.ceiling = asian ? 0x332523 : 0x57443c;
    s.floor = paint(odd ? 0xa47d57 : 0x815b42, odd ? Finish.tile : Finish.wood, 0.47);
    s.cabinetry = veneer(asian ? 0x733824 : 0x966841);
    s.top = odd ? veneer(0xb8814f) : paint(0xf1ddbb, Finish.stone, 0.32);
    s.backing = paint(0xc3a277, Finish.tile, 0.39);
    s.lamp = amber;
    s.fabric = paint([0x8b3225, 0x293c34, 0x54302d, 0x9b643d, 0x7b2a28][v % 5], Finish.fabric, 0.62);
    s.swatch = palette[4];
  } else if (u === 'sport' || u === 'shoes' || u === 'denim' || u === 'luggage') {
    s.fascia = u === 'sport' ? (v % 3 === 0 ? 0xcf3a28 : 0x202126) : 0x243141;
    s.logo = 0xfdfbf8;
    s.trim = black;
    s.style = 3;
    s.ceiling = dark ? 0x1d2021 : 0xdddcd4;
    s.lamp = cool;
    s.floor = paint(u === 'denim' ? 0x946949 : 0xaca9a1, u === 'denim' ? Finish.wood : Finish.granite, 0.49);
    s.lining = odd ? paint(0x815a4a, Finish.brick, 0.67) : paint(0x8c8981, Finish.stone, 0.58);
    s.end = 0x262c33;
    s.cabinetry = dark ? charcoal : oak;
    s.backing = dark ? 0x41414a : 0xebe6dc;
    s.swatch = palette[u === 'denim' ? 6 : 7];
  } else if (u === 'tech' || u === 'audio') {
    s.style = 3;
    s.fascia = 0x131417;
    s.trim = steel(0x575960);
    s.cabinetry = odd ? charcoal : oak;
    s.floor = paint(0x888b90, Finish.granite, 0.38);
    s.lamp = cool;
    s.swatch = palette[1];
    s.backing = 0x24282c;
    s.ceiling = 0x272930;
  } else if (
    u === 'books' ||
    u === 'home' ||
    u === 'market' ||
    u === 'pantry' ||
    u === 'bedding' ||
    form === 'portal'
  ) {
    s.floor = veneer(0xd3a575);
    s.lining = veneer(0xc99769);
    s.end = walnut;
    s.top = oak;
    s.cabinetry = veneer(0xbd8251);
    s.fascia = form === 'portal' ? 0xb82528 : 0x28433e;
    s.logo = 0xfff6e1;
    s.style = form === 'portal' ? 3 : 0;
    s.trim = dark ? black : brass;
    s.swatch = palette[3];
  } else if (u === 'kids' || u === 'toys') {
    s.swatch = palette[u === 'toys' ? 5 : 8];
    s.fascia = s.swatch[3];
    s.logo = 0xffffff;
    s.style = 3;
    s.cabinetry = porcelain;
    s.floor = paint(0xc3b697, Finish.carpet, 0.62);
    s.trim = steel(0xf1dfc4, 0.39);
  } else {
    s.trim = dark ? black : bronze;
    s.cabinetry = odd ? walnut : porcelain;
    s.floor = odd ? veneer(0xbf976d) : paint(0xafa195, Finish.carpet, 0.72);
  }
  if (id === mirrorCrateUnit) return mirrorCrateScheme(s);
  if (id === coSaiThanhUnit) return coSaiThanhScheme(s);
  if (isGolfUnit(id)) return golfScheme(s, id);
  if (isTravelBathUnit(id)) return travelBathScheme(s, id);
  if (id === dsqubedUnit) return dsqubedScheme(s);
  if (isWestFashionUnit(id)) return westFashionScheme(s, id);
  if (id.startsWith('L1-') && form === 'island' && bodyCare(u)) {
    const shade =
      id === 'L1-41'
        ? 0x641d33
        : id === 'L1-35'
          ? 0x21473d
          : id === 'L1-44'
            ? 0x25333c
            : [0x633f35, 0x34393d, 0x33242c][v % 3];
    s.cabinetry = paint(shade, Finish.slats, 0.35, 0.115);
    s.fascia = paint(shade, Finish.enamel, 0.22, 0.12);
    s.trim = gold;
    s.logo = 0xffeac5;
    s.style = id === 'L1-35' ? 0 : 1;
    s.backing = paint(0x37282a, Finish.enamel, 0.27);
    s.top = paint(id === 'L1-35' ? 0xc8c9ae : 0xf4ddc4, Finish.marble, 0.264);
    s.lamp = light(0xffe1ad, 1.7);
  }
  if (id === 'B1-28') {
    s.fascia = paint(0x50313a, Finish.enamel, 0.36);
    s.glazing = glass(0xbdcece, 0.096);
    s.floor = paint(0xe1d4c7, Finish.honedTile, 0.49);
    s.lining = paint(0xe4c4bb, Finish.stone, 0.61);
    s.end = paint(0xc59894, Finish.slats, 0.52);
    s.ceiling = paint(0xf1e5da, Finish.stone, 0.72);
    s.logo = 0xffecd6;
  }
  if (id === 'B1-27') {
    s.cabinetry = veneer(0xc48e59);
    s.trim = steel(0x393137, 0.29);
    s.end = paint(0x332622, Finish.slats, 0.4);
    s.glazing = glass(0xbdd3ce, 0.085);
    s.floor = paint(0xe6dbca, Finish.marble, 0.37);
    s.ceiling = paint(0xf2ebdf, Finish.stone, 0.83);
  }
  if (id.startsWith('L3-')) {
    if (u === 'sport' || u === 'shoes') {
      s.fascia = paint(id === 'L3-28' || v % 3 ? 0x232629 : 0x973820, Finish.enamel, 0.33);
      s.glazing = glass(0xb1ceda, 0.105);
      s.top = paint(dark ? 0x64564e : 0xd3c9b5, Finish.stone, 0.49);
      s.ceiling = paint(0x232329, Finish.enamel, 0.69);
      s.lining = odd ? veneer(0x956140) : paint(0xa5a29b, Finish.stone, 0.65);
      s.backing = paint(0x343337, Finish.slats, 0.47);
      s.floor = paint(odd ? 0x817e76 : 0xb19f88, Finish.granite, 0.42);
      s.fabric = paint(0xaf4931, Finish.fabric, 0.82);
    } else if (u === 'home' || u === 'bedding') {
      s.fascia = paint(odd ? 0x2c4941 : 0x594438, Finish.enamel, 0.39);
      s.style = 1;
      s.logo = 0xffeed3;
      s.backing = veneer(u === 'bedding' ? 0xcaa779 : 0xaf754b);
      s.trim = brass;
      s.cabinetry = veneer(odd ? 0x965e3d : 0xcda375);
      s.lining = veneer(0xf1d5a0);
      s.top = paint(0xe5d7c2, Finish.stone, 0.434);
      s.ceiling = paint(0xe3d8c8, Finish.enamel, 0.69);
      s.floor = u === 'bedding' ? paint(0xb9a896, Finish.carpet, 0.772) : veneer(0xb18c66);
    } else if (u === 'toys') {
      s.fascia = paint([0x1d6d78, 0xba443a, 0x344660][v%3], Finish.enamel, 0.345);
      s.lining = veneer(0xf1c992);
      s.ceiling = 0xe9dece;
      s.top = porcelain;
      s.cabinetry = veneer(0xe0ac6c);
      s.trim = steel(0xe5ad56, 0.313);
    }
  }
  // The neighbouring L4 bays keep their approved fascia and door trim.
  if (id === 'L4-12') {
    s.cabinetry = paint(0xcab89f, Finish.enamel, 0.38);
    s.top = veneer(0xe1bc84);
    s.lining = s.end = paint(0xefe4d2, Finish.enamel, 0.67);
    s.floor = paint(0xd8b382, Finish.wood, 0.54);
    s.glazing = paint(0xd3e0dd, Finish.railGlass, 0.23, 0.08, 0.12);
  } else if (id === 'L4-13') {
    s.ceiling = paint(0x18171b, Finish.enamel, 0.78);
    s.lining = s.end = paint(0xe9e4d5, Finish.enamel, 0.61);
    s.floor = paint(0xebe7da, Finish.honedTile, 0.39);
    s.top = paint(0xd4d5d6, Finish.brushedBand, 0.34, 0.45);
    s.cabinetry = paint(0xb5b4b0, Finish.brushedRail, 0.39, 0.37);
    s.glazing = paint(0xd3e0dd, Finish.railGlass, 0.23, 0.08, 0.12);
  }
  if (id === 'L3-28') {
    // SÓNG: warm timber inside a restrained graphite storefront, with
    // light concrete behind the dark exposed tracks. Keep the lease line.
    s.trim = steel(0x363b3e, 0.44);
    s.floor = paint(0xcaa477, Finish.wood, 0.48);
    s.ceiling = paint(0xb4b1a8, Finish.stone, 0.79);
    s.lining = paint(0xb5b0a5, Finish.stone, 0.67);
  }
  if (id === 'L1-21') {
    s.fascia = paint(0x16272e, Finish.enamel, 0.325);
    s.cabinetry = veneer(0x51392e);
    s.top = paint(0xc2a783, Finish.stone, 0.32);
    s.backing = paint(0x34433f, Finish.slats, 0.39);
    s.trim = steel(0xb08858, 0.31);
    s.glazing = glass(0xb2cdd0, 0.092);
    s.logo = 0xffebc9;
    s.style = 1;
  }
  if (form === 'portal') {
    s.fascia = 0xb82528;
    s.logo = 0xffffff;
    s.style = 3;
    s.lamp = cool;
    s.floor = veneer(0xc8966d);
  }
  if (id === 'L1-20') {
    s.fascia = charcoal;
    s.cabinetry = lacquer;
    s.backing = paint(0xefe4d0, Finish.enamel, .46);
    s.trim = charcoal;
    s.end = paint(0x691f36, Finish.enamel, .29);
  }
  if (id === 'L1-35') {
    s.fascia = ivory;
    s.cabinetry = veneer(0xb7986d);
    s.top = paint(0xf2e6d5, Finish.stone, .37);
    s.trim = paint(0x263b60, Finish.enamel, .4);
  }
  if (id === 'L1-32') {
    s.fascia = paint(0x934831, Finish.enamel, .41);
    s.cabinetry = veneer(0xc39263);
    s.top = paint(0xf3e7d3, Finish.stone, .35);
    s.trim = bronze;
  }
  return id === gogiHouseUnit ? gogiHouseScheme(s) : s;
}
