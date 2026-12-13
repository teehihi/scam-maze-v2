// @vitest-environment node
import { expect, it } from "vitest";
import { cityImageBounds } from "./streetFleetTexture";

it("caps the long axis without enlarging already small, unknown or truncated images", () => {
  const png = Buffer.from("89504e470d0a1a0a0000000d494844520000040000000200", "hex");
  expect(cityImageBounds(png)).toEqual({resizeWidth:512});
  expect(cityImageBounds(png.subarray(0,22))).toBeUndefined();
  expect(cityImageBounds(Buffer.alloc(128))).toBeUndefined();
  for (const encoding of ["VP8X","VP8L","VP8 "]) {
    const bytes=Buffer.alloc(32);
    bytes.write("RIFF");
    bytes.write("WEBP"+encoding,8);
    if (encoding==="VP8X") {
      bytes.writeUIntLE(255,24,3);
      bytes.writeUIntLE(1023,27,3);
    } else if (encoding==="VP8L") {
      bytes[20]=0x2f;
      bytes.writeUInt32LE(255|(1023<<14),21);
    } else {
      bytes.writeUInt16LE(256,26);
      bytes.writeUInt16LE(1024,28);
    }
    expect(cityImageBounds(bytes)).toEqual({resizeHeight:512});
    expect(cityImageBounds(bytes.subarray(0,24))).toBeUndefined();
  }
  png.writeUInt32BE(512,16);
  expect(cityImageBounds(png)).toBeUndefined();
});
