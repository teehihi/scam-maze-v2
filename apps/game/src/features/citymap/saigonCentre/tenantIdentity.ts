// Public directory identities actually visible in the game. The internal
// programme name and legacy variant seed still drive the original fit-out.
export const storefrontAliases: Readonly<Record<string, string>> = {
  'L1-38': 'LA PRÉLUNE',
  'L1-16': 'DIPTIC',
  'L2-35': 'DSQUBED2',
  'B2-43': 'IRVISH',
  'B2-26': 'ROYAL CRUMB',
  'L5-05': 'RAMEN ICHIBOWL',
  'L1-09': 'RIMORA',
  'L2-06': 'PAR & LONA',
  'L2-07': 'HAZZLE GOLF',
  'L2-25': 'ONI STRIPE',
  'L3-04': 'AMERICAN TOURLISTER',
  'L3-05': 'A.CARRY',
  'L3-31': 'MUJOLT',
  'L3-32': 'BURKENSTEPS',
  'L5-13': 'Som Tấm Thai',
  'L5-15': 'Điểm Tức Tắc',
  'L5-20': 'Jin Din Bun',
  'L5-22': 'Yakiniku Lite',
  'L5-24': 'Kang Hơi',
  'L1-05': 'L’OCCITRINE',
  'L1-06': 'XERVOIX',
  'L1-07': 'ELIXELLE',
  'L2-08': "TEA WORTH GOLD",
  'L1-04': "THE HOUR GLANCE",
  'L5-01': "LONG GRIN",
  'L5-23': "GENKYO SUSHI",
  'B2-11': "BAIKO KEN",
  'B2-14': "TSUKOJI GRILL",
  'B2-12': "TSUKOJI SUSHI",
  'B1-29': "CONVERSTAR",
  'L3-02': "J!NX",
  'L3-03': "GASP",
  'L2-38': "LUSSH",
  'L2-40': "WEEKEND MAX MIRA",
  'L2-02': "majou",
  'L2-03': "SANDRAW",
  'L2-05': "LABEL LAG",
  'L2-22': "GEOZ",
  'L2-33': "SJG",
  'L5-12': 'MANWOW',
  'L5-11': 'GOGÌ HOUSE',
  'L1-01': 'Chloué',
  'L1-02': 'Christian Louboots',
  'L5-17': 'the 351F',
  'L4-12': 'QHOMIE',
  'L2-26': 'SOLE HAAN',
  'L4-13': 'PLOP MART',
  'B2-17': 'CƠM TẤM MỘT DĨA',
  'B2-19': 'AZUKI SORA',
  'B2-27': 'MAROO STATION',
  'B1-12': 'YVES ROCHEUX',
  'B1-13': 'CÔ SÀI THÀNH',
  'B1-32': 'MIRROR CRATE',
  'B1-28': 'ANNA COQUELLE',
  'L5-25': "GYU SIZZLE",
  'L5-26': "PEPPER PUNCH",
  'L3-36': "GIORDANOVA LADIES",
  'L3-37': "FIVA",
  'B2-36': "MEAT & MATE",
  'B2-18': "YUMAZAKI",
  'B1-27': "OWNDAZE",
  'L2-39': "CHARLES & NEAT",
  'L2-41': "LYNX",
  'L5-02': "RẮC THÁI",
  'L2-31': "CALVIN CLYNE",
  'L2-30': "ARMANNO EXCHANGE",
  'L2-29': "PEDRÉ",
  'L2-28': "ALDU",
  'L2-27': "TOMMY HILLFIGURE",
  'L4-18': "DJY",
  'L4-19': "MINIGÜD",
  'L1-17': "KENZOO",
  'L1-23': "RuNằm",
  'B2-29': 'BreadBark',
  'L3-41': 'MIYUMI',
  'L5-03': 'POULOL',
  'L5-04': "L'USINETTE",
  'B2-05': 'BASKIN RABBITS',
  'B2-06': 'BEARD MAMA’S',
  'B2-23': 'CATINAT',
  'L1-03': 'LOUIS VUITUOI',
  'L1-08': 'COUCH',
  'L1-10': 'CARATIER',
  'L1-11': 'LONGJUMP',
  'L1-14': 'JO MELON',
  'L1-15': 'BOSSY',
  'L1-20': 'CHANELLÉ',
  'L1-32': 'HERMOOSE',
  'L1-35': 'BEARBERRY',
  'L2-17': 'LACROCS',
  'L2-18': 'VERSNAKE',
  'L3-38': 'BASICS',
  'L3-44': 'LEAFY’S',
  'L3-50': 'FUJIFRAME',
  // This is only the branded entrance within the contiguous NẾP hall.
  'L4-10': 'NẾP (UNICOOL)',
  'L4-14': 'SAHARA',
  'L4-15': 'PHÚC LƯỜI',
  'L4-16': 'PHÚC LƯỜI',
};

export const leLoiBeautySign = (id: string) => id === 'L1-05' || id === 'L1-06' || id === 'L1-07';

export function tenantDisplayName(id:string, internalName:string){
  return storefrontAliases[id] ?? internalName;
}


// Only approved B2 fixtures use the public mark. Shared legacy props in
// other bays keep their existing graphics; food copy and the fit-out seed are
// deliberately not passed through this resolver.
const b2RenamedFixtureBays = new Set(['B2-11', 'B2-12', 'B2-14', 'B2-17', 'B2-18', 'B2-19', 'B2-36']);
export function b2FixtureBrand(id: string, internalName: string, fixture: 'counter' | 'menu' | 'backbar' | 'curtain') {
  if (fixture === 'curtain') return ['B2-11', 'B2-12', 'B2-14'].includes(id) ? tenantDisplayName(id, internalName) : internalName;
  if (b2RenamedFixtureBays.has(id) ||
      (id === 'B2-29' && fixture !== 'backbar') ||
      (id === 'B2-27' && fixture === 'menu')) return tenantDisplayName(id, internalName);
  return internalName;
}
