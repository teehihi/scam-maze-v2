// Public directory identities actually visible in the game. The internal
// programme name and legacy variant seed still drive the original fit-out.
export const storefrontAliases: Readonly<Record<string, string>> = {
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
