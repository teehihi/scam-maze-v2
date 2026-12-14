// One spawn east of the atrium escalator head. The sample stand and
// vestibule are reached from the public side of the corrugated wall.
export const diningSpawn = '&t=507.20,-23.587&ty=22.12&yaw=1.106&pitch=.091';
export const diningPath = [
  ['check', 'L5', 22.12],
  ['look', 1.106, 0.091, 'arrival'],
  ['walk', -2.62, 6.598, -0.021],
  ['walk', -7.92, 6.597, 0.049],
  ['look', 0.874, 0.18, 'frontage'],
  ['walk', -12.49, 6.59, -0.032],
  ['look', 0.64, -0.132, 'stand'],
  ['walk', -14.096, 6.634, -0.022],
  ['block', 'sample stand', 0, 5.728],
  ['look', 0.013, -0.438, 'menu'],
  ['walk', -14.092, 6.637, -0.07, 'KeyS'],
  ['walk', -9.363, 6.638, -0.03],
  ['walk', -9.36, 3.522, -0.031],
  ['look', 0.253, -0.05, 'vestibule'],
  ['walk', -9.337, -0.417, -0.051],
  ['look', -0.932, -0.102, 'central'],
  ['walk', -9.341, -3.517, -0.053],
  ['look', -1.01, -0.047, 'timber'],
  ['walk', -17.542, -3.53, -0.041],
  ['look', -3.05, -0.023, 'wing'],
  ['walk', -17.479, 3.565, -0.073],
  ['look', 0.242, 0.008, 'banquette'],
  ['walk', -17.543, -3.507, 0.008],
  ['walk', -9.345, -3.51, -0.011],
  ['walk', -9.35, 6.617, -0.025],
  ['check', 'L5', 22.12],
];

// Fixed diagnostics only. These also cover the west counters, northern
// noodle house and the separate grill and hot pot units along the east.
export const diningViews = [
  ['landing', -2.138, 22.12, 10.664, 1.078, 0.043, 15],
  ['tea', -8.129, 22.12, 6.361, 2.809, -0.173, 7],
  ['host', -7.842, 22.12, 6.813, 0.643, 0.045, 8],
  ['sushi', -12.075, 22.12, -3.283, -0.626, -0.087, 10],
  ['broth', 4.614, 22.12, -2.38, -1.644, 0.047, 9],
  ['grill', 15.54, 22.12, 35.21, -1.426, -0.099, 10],
  ['gelato', -31.267, 22.12, -7.964, 1.604, -0.081, 9],
  ['noodle-window', -28.51, 22.12, -29.221, 0.286, 0.053, 10],
  ['noodle-pass', -31.379, 22.12, -36.35, 0.009, -0.067, 10],
];
