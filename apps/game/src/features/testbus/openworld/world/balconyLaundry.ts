import {
  BoxGeometry, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshDepthMaterial,
  MeshStandardMaterial, RGBADepthPacking,
} from "three";
import { windField, windVertex } from "./windField";
import { windShelterUniforms } from "./windShelter";

const PIECES = [
  { colour: 0xcbcebf, width: .46, length: .61, waves: 3, shirt: false },
  { colour: 0x42647a, width: .54, length: .69, waves: 4, shirt: true },
  { colour: 0xc87858, width: .41, length: .83, waves: 3, shirt: false },
  { colour: 0xd7c99e, width: .55, length: .55, waves: 4, shirt: true },
  { colour: 0x456053, width: .45, length: .76, waves: 3, shirt: false },
];

/** The line runs along local X at Y=0. Rounded folds grow below two
 * pegs. The top row stays on the line in both colour and depth passes. */
export function laundryGeometry() {
  const positions: number[] = [], colours: number[] = [], uvs: number[] = [], indices: number[] = [];
  const peg = new BoxGeometry(.018, .073, .029);
  const pin = peg.getAttribute("position");
  const columns = 16;
  for (const [i, item] of PIECES.entries()) {
    const base = new Color(item.colour);
    const cx = i * .88;
    const rows = [0,.045,.10,.18,.25,.31,.34,.40,.57,.68,.78,.84,.86,.89,.92,.933,.975,1];
    const first = positions.length / 3;
    for (const [row,h] of rows.entries()) {
      const arm = item.shirt ? (h < .25 ? .072 * Math.min(1,h/.1) : h < .34 ? .072 : 0) : 0;
      for (let col = 0; col <= columns; ++col) {
        const u = col/columns, across = (u - .5)*2;
        const angle = (u*item.waves + i*.22 + .09*h + .04*h*h) * Math.PI * 2;
        const fold = .023 * Math.sin(angle) + .006 * Math.sin(1.63*angle);
        const ripple = fold*Math.sqrt(h);
        const stripe = !item.shirt && ((h >= .86 && h <= .89) || (h >= .92 && h <= .933));
        const shade = (stripe ? .48 : h > .97 ? .76 : 1) * (.93 + .09 * Math.cos(angle));
        const x = cx + across*(item.width*.5 + arm) + .011*h*Math.sin(i*2.4);
        const drop = h*(item.length + .013*Math.sin(u*5.6+i) + .007*Math.cos(angle));
        positions.push(x, -drop, ripple);
        colours.push(base.r*shade,base.g*shade,base.b*shade);
        uvs.push(u, 1-h);
        if (col && row) {
          const v = first + row*(columns+1) + col;
          indices.push(v-columns-2,v-1,v, v-columns-2,v,v-columns-1);
        }
      }
    }
    const wood = new Color(i%2 ? 0xac8863 : 0xc5ab78);
    for (const side of [-1,1]) {
      const start = positions.length/3;
      for (let v = 0; v < pin.count; ++v) {
        positions.push(cx + side*item.width*.436 + pin.getX(v), pin.getY(v)+.009, pin.getZ(v));
        uvs.push(.5, 1);
        colours.push(wood.r,wood.g,wood.b);
      }
      const face = peg.index!;
      for (let k = 0; k < face.count; ++k) indices.push(start + face.getX(k));
    }
  }
  peg.dispose();
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(positions,3));
  geo.setAttribute("color", new Float32BufferAttribute(colours,3));
  geo.setAttribute("uv", new Float32BufferAttribute(uvs,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  geo.boundingSphere!.radius += .33;
  return geo;
}

export function balconyLaundry(lineY: number, wind: {time: {value: number}; amp: {value: number}}) {
  const cloth = new MeshStandardMaterial({vertexColors:true, roughness:.94, side:DoubleSide});
  const depth = new MeshDepthMaterial({depthPacking:RGBADepthPacking, side:DoubleSide});
  for (const mat of [cloth,depth]) {
    mat.customProgramCacheKey = () => "saigon-balcony-laundry-v1";
    mat.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, windShelterUniforms, {
        uStreetWind: windField, uLaundryTime: wind.time, uLaundryForce: wind.amp,
      });
      shader.vertexShader = windVertex + "uniform float uLaundryTime, uLaundryForce;\n" +
        shader.vertexShader.replace("#include <begin_vertex>", /* glsl */ `
          #include <begin_vertex>
          float hang = 1.-uv.y;
          vec3 point = (modelMatrix*vec4(position,1.)).xyz;
          float flutter = sin(uLaundryTime*4.3 + point.x*4.2 - hang*2.6);
          vec2 gust = streetGust(point,uLaundryTime + position.y*.68,flutter);
          vec2 swing = gust * vec2(.040,.098) * hang * uLaundryForce;
          transformed.xz += swing;
          transformed.y += dot(swing,swing) / max(.25,-2.*position.y);
        `);
    };
  }
  const mesh = new Mesh(laundryGeometry(),cloth);
  mesh.name = "boarding-balcony-laundry";
  mesh.position.set(25.2,lineY,-12.56);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.customDepthMaterial = depth;
  cloth.addEventListener("dispose", () => depth.dispose());
  return mesh;
}
