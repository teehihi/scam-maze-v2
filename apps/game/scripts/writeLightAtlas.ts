import { crc32, deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";

function chunk(name:string, data:Buffer) {
  const body = Buffer.concat([Buffer.from(name),data]);
  const size = Buffer.alloc(4), checksum = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([size,body,checksum]);
}

// Linear RGB data. The test can recover the geometry fingerprint and
// inspect the unfiltered rows without a browser or a PNG decoder.
export function writeLightAtlas(texturePath: string, pixels: Buffer, size: number, fingerprint: string) {
  const stride = size*3;
  const rows = Buffer.alloc((stride+1)*size);
  for (let j=0;j<size;j++) pixels.copy(rows,j*(stride+1)+1,j*stride,(j+1)*stride);
  const header = Buffer.from([0,0,0,0,0,0,0,0,8,2,0,0,0]);
  header.writeUInt32BE(size);
  header.writeUInt32BE(size,4);
  writeFileSync(texturePath, Buffer.concat([
    Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",header),
    chunk("IDAT",deflateSync(rows,{level:9})),chunk("tEXt",Buffer.from("scene\0"+fingerprint)),chunk("IEND",Buffer.alloc(0)),
  ]));
}
