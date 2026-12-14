import { CylinderGeometry, MathUtils, MeshStandardMaterial, TorusGeometry, type Group, type Material } from "three";
import { box, mesh } from "../simulation/scene-kit";
import { streetGlass } from "./streetGlass";

/** Closed neighbours' windows. The source block has no interior. The opaque
 * backstop samples a folded curtain 14 cm behind the surface of the pane.
 * This leaves the view-dependent probe reflection on the glass itself. */
export function curtainedWindow() {
  const material = new MeshStandardMaterial({
    color: 0x314043, emissive: 0xffcf97, emissiveIntensity: .01, roughness: .17,
  });
  material.userData.courtyardWindow = true;
  streetGlass(material);
  const pane = material.onBeforeCompile;
  material.customProgramCacheKey = () => "boarding-curtain-v1";
  material.onBeforeCompile = (shader, renderer) => {
    pane.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>", /* glsl */ `
      #include <emissivemap_fragment>
      vec3 viewRay = normalize(cameraPosition - vPanePoint);
      vec2 textile = vPanePoint.xy - viewRay.xy * (.14 / max(.20, abs(viewRay.z)));
      float panel = floor((vPanePoint.x + .35) * .25);
      float seed = paneHash(panel + step(3.,vPanePoint.y) * 31.);
      float ripple = textile.x * 49. + .26 * sin(textile.y * 3. + panel) + seed * 21.;
      float resolve = 1. - smoothstep(.9,3.14,fwidth(ripple));
      float pleat = .75 + resolve * (.23 * cos(ripple) - .09 * sin(2.*ripple));
      float height = vPanePoint.y - step(3.,vPanePoint.y)*3.04;
      float reveal = smoothstep(1.91,2.1,height) * .6;
      float openGap = 1. - smoothstep(.02,.06,abs(fract(textile.x*.87 + seed)-.5));
      float cloth = pleat * (1.-.7*openGap) * (1.-reveal);
      vec3 dye = mix(vec3(.91,.87,.76), vec3(.54,.84,.95),seed);
      diffuseColor.rgb *= dye * (.48 + cloth);
      totalEmissiveRadiance *= dye * (.21 + .79 * step(.23,seed)) * (.12 + cloth);
    `);
  };
  return material;
}

/** The reveal, centre rail and sill deliberately extend in front of the
 * closed window, leaving the existing main door and its trigger untouched. */
export function fitBoardingWindow(root: Group, x: number, y: number, z: number, width: number, height: number,
  pane: Material, frame: Material, sill: Material) {
  box(root, [x,y,z], [width,height,.08], pane);
  const face = z + .052;
  for (const sign of [-1,1]) {
    box(root, [x + sign * width/2,y,face], [.037,height + .044,.047], frame, false);
    box(root, [x,y + sign * height/2,face], [width,.042,.046], frame, false);
  }
  box(root, [x,y,face], [.034,height,.042], frame, false);
  box(root, [x,y + .31*height,face], [width,.029,.048], frame, false);
  box(root, [x,y - height/2 - .05,face], [width + .16,.055,.18], sill);
}

/** Recessed intake and a thin safety grille on the existing AC casings. */
export function condenserFan(root: Group, x: number, y: number, front: number, radius: number, dark: Material, frame: Material) {
  const rim = mesh(root, new CylinderGeometry(radius,radius,.014,24), dark, [x,y,front + .006], false);
  rim.rotation.x = Math.PI / 2;
  for (const fraction of [.24,.49,.73,.96]) {
    mesh(root, new TorusGeometry(radius * fraction,.004,4,20), frame, [x,y,front + .02], false);
  }
  for (let i=0;i<4;i++) {
    const spoke = box(root, [x,y,front+.019], [.011,1.92*radius,.009], frame, false);
    spoke.rotation.z = MathUtils.degToRad(i * 45);
  }
  for (let i=0;i<6;i++) {
    box(root, [x+radius*1.82,y + radius*(i-2.5)*.18,front+.002], [radius*.70,.012,.007], dark, false);
  }
}
