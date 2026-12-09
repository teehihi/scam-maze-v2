import sharp from "sharp";
// Recompose the existing CC0 terrazzo scan as fine, worn terrazzo squares, not new photo data.
const base = new URL("../public/assets/saigon/binh-tay/terrazzo.webp", import.meta.url);
const result = new URL("../public/assets/saigon/binh-tay/terrazzo-hall.webp", import.meta.url);
const size = 512, tile = 128;
const {data: source} = await sharp(base.pathname).toColourspace('srgb')
  .removeAlpha().resize(size,size).raw().toBuffer({ resolveWithObject:true });
const out = Buffer.alloc(size * size * 3);
const tint = [2, -2, 1, -5, -2, 3, 0, 2, 4, 0, -3, 3, -3, 2, 1, -1];
const clamp = v => Math.max(0,Math.min(255, v));
for (let y=0; y<size; y++) for (let x=0;x<size;x++) {
  const i = Math.floor(y / tile)*4+Math.floor(x / tile);
  const u = x % tile, v = y % tile;
  const edge = Math.min(u, tile - 1 - u, v, tile - 1 - v);
  const sx = ((i % 2 ? tile-1-u : u) + i * 97) % size;
  const sy = ((i % 3 ? v : tile-1-v) + i * 71) % size;
  const run = 1.7 * Math.sin((x + y * .38) * Math.PI / 16);
  const low = (Math.sin(x*2*Math.PI/size)*Math.cos(y*2*Math.PI/size)+.6*Math.cos(y*4*Math.PI/size))*1.1;
  const traffic = Math.max(0, 1-Math.hypot((u-64)/54,(v-63)/58));
  for (let c=0;c<3;c++) {
    // Silt in the joints. Slightly rounded shoulders and matte central footfall.
    const src = source[(sx+sy*size)*3+c];
    const col = 191 + (src-191)*(0.54-0.05*traffic) + tint[i] + low + [2,0,-4][c];
    const joint = edge === 0 ? .31 : edge === 1 ? .12 : edge === 2 ? .018 : 0;
    out[(x+y*size)*3+c] = clamp(Math.round(col*(1-joint) + (130+run+[3,1,-4][c])*joint));
  }
}
await sharp(out,{raw:{width:size,height:size,channels:3}})
  .webp({quality:84,effort:6}).toFile(result.pathname);
