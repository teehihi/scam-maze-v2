// Start outside SÓNG, at the L3 south-facing storefront. Only the
// initial URL selects a position. The path then uses walkGallery's
// key events and the game's mouse look, including all return trips.
export const familySpawn = '&t=469.15,-27.27&ty=11.72&yaw=.812&pitch=.09';
export const trackPath = [
  ['check', 'L3', 11.72],
  ['look', 0.812, 0.09, 'song'],
  ['walk', -44.28, 5.73, -0.021],
  ['look', 0.005, 0.052, 'threshold'],
  ['walk', -44.278, 2.48, -0.042],
  ['look', 0.69, -0.164, 'platform'],
  ['walk', -44.29, 0.34, -0.033],
  ['look', 0.753, -0.071, 'running'],
  ['look', 0.002, -0.045, 'training'],
  ['walk', -44.3, -3.44, -0.04],
  ['look', 0.107, -0.102, 'shoes'],
  ['walk', -44.32, 5.7, -0.054, 'KeyS'],
  ['check', 'L3', 11.72],
];

export const familyPath = [
  ...trackPath,
  ['walk', -32.37, 5.71, -0.026],
  ['walk', -32.37, -8.46, -0.019],
  ['look', 1.497, -0.11, 'sports'],
  ['walk', -32.23, -26.92, -0.016],
  ['walk', -31.67, -32.9, -0.013],
  ['walk', -30.28, -32.9, -0.021],
  ['walk', -30.3, -36.66, -0.081],
  ['look', 0.947, -0.179, 'kitchen'],
  ['walk', -30.28, -32.9, -0.052, 'KeyS'],
  ['walk', -23.31, -32.91, -0.013],
  ['look', -2.633, -0.126, 'porcelain'],
  ['walk', -18.49, -32.91, -0.042],
  ['look', -0.223, 0.141, 'department'],
  ['walk', -5.17, -32.96, -0.029],
  ['walk', -5.17, -36.18, -0.033],
  ['look', 0.674, -0.152, 'linen'],
  ['walk', -5.17, -33, -0.05, 'KeyS'],
  ['walk', 5.28, -33, -0.014],
  ['look', -1.963, 0.069, 'toys'],
  ['walk', 4.96, -31.06, -0.029],
  ['walk', 10.85, -31.03, -0.052],
  ['look', -0.777, -0.167, 'play'],
  ['check', 'L3', 11.72],
];

// Fixed poses are for paired captures and profiling only. The extra
// angles check the south aisle and the central toy island off the walk.
export const familyViews = [
  ['song', -40.35, 11.72, 5.73, 0.812, 0.09, 18],
  ['threshold', -44.28, 11.72, 5.73, 0.005, 0.052, 10],
  ['platform', -44.278, 11.72, 2.48, 0.69, -0.164, 11],
  ['wall', -44.27, 11.72, -3.65, 0.045, -0.035, 11],
  ['table', -49.84, 11.72, -1.91, -3.11, -0.207, 11],
  ['campaign', -47.59, 11.72, 6.35, 0.236, 0.025, 12],
  ['training', -44.29, 11.72, 0.34, 0.002, -0.045, 10],
  ['running', -44.29, 11.72, 0.34, 0.753, -0.071, 10],
  ['sports', -32.37, 11.72, -8.46, 1.497, -0.11, 10],
  ['kitchen', -30.3, 11.72, -36.66, 0.947, -0.179, 12],
  ['porcelain', -23.31, 11.72, -32.91, -2.633, -0.126, 10],
  ['department', -18.49, 11.72, -32.91, -0.223, 0.141, 10],
  ['linen', -5.17, 11.72, -36.18, 0.674, -0.152, 10],
  ['toys', 5.28, 11.72, -33, -1.963, 0.069, 12],
  ['play', 10.85, 11.72, -31.03, -0.777, -0.167, 11],
  ['recliners', -6.82, 11.72, -7.44, -0.839, -0.127, 12],
  ['wheels', -10.24, 11.72, 5.78, -0.608, -0.152, 12],
  ['south', -19.32, 11.72, 36.19, -2.069, 0.037, 10],
];
