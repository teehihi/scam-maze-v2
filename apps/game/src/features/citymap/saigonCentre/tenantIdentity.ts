// Public directory identities actually visible in the game. The internal
// programme name and legacy variant seed still drive the original fit-out.
export const storefrontAliases: Readonly<Record<string, string>> = {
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

export function tenantDisplayName(id:string, internalName:string){
  return storefrontAliases[id] ?? internalName;
}
