import * as T from "three";
import { CURB_HEIGHT } from "../simulation/boarding";

// Calibrated to the signed two-leaf entrance. The baked GLB clip is not used.
export const HY3D_BOARDING_GATE = {
  hingeWidth: 0.291,
  sourceHalfFrameWidth: 0.39337798953056335,
  sourceHingeHeight: 0.067,
  sourceSillBand: 0.078,
  sillRise: 0.043,
  topY: 3.34, // The low courtyard eave aligns with the y=3.05 short wall.
  signCenterY: 3.60, // sign bottom (3.37) clears the roof ridge without a lintel
  signExteriorRise: 0.10, // rear eave is higher; keep the street-facing lettering clear
  signEdgeOffsetX: 0.30, // hang one thin plate at each eave so near viewers see all lettering
  signFaceOffsetX: 0.026,
  sourceTopY: 0.8422921,
  depthScale: 1.8,
  canopyDepthScale: 2.4,
} as const;

export function fitHy3dGateHeight(y: number): number {
  const { sourceSillBand, sillRise, sourceTopY, topY } = HY3D_BOARDING_GATE;
  return y <= sourceSillBand ? y * sillRise / sourceSillBand :
    sillRise + (y - sourceSillBand) * (topY - CURB_HEIGHT - sillRise) / (sourceTopY - sourceSillBand);
}

function findStaticMesh(asset: T.Object3D, name: string): T.Mesh | null {
  const mesh = asset.getObjectByName(name);
  // The adapter deliberately expects the exact exported morning version.
  if (!(mesh instanceof T.Mesh) || mesh.children.length ||
      !mesh.geometry.hasAttribute("uv") || !mesh.geometry.hasAttribute("normal") ||
      !mesh.geometry.hasAttribute("position") || !mesh.geometry.index || Array.isArray(mesh.material)) return null;
  return mesh;
}

export function fitHy3dBoardingGate(
  asset: T.Object3D, halfOpening: number, leafBottom: number,
): { frame: T.Mesh; left: T.Mesh; right: T.Mesh; dispose: () => void } | null {
  const sourceFrame = findStaticMesh(asset, "HY3D_Frame");
  const sourceLeft = findStaticMesh(asset, "Leaf_L");
  const sourceRight = findStaticMesh(asset, "Leaf_R");
  if (!sourceFrame || !sourceLeft || !sourceRight) return null;
  const widthScale = halfOpening / HY3D_BOARDING_GATE.hingeWidth;
  const hingeY = fitHy3dGateHeight(HY3D_BOARDING_GATE.sourceHingeHeight);
  const fit = (src: T.Mesh, isFrame: boolean) => {
    const geometry = src.geometry.clone();
    const position = geometry.getAttribute("position");
    const normal = geometry.getAttribute("normal");
    const n = new T.Vector3();
    const { sourceSillBand, sillRise, sourceTopY, topY, sourceHingeHeight } = HY3D_BOARDING_GATE;
    const depthScale = isFrame ? HY3D_BOARDING_GATE.canopyDepthScale : HY3D_BOARDING_GATE.depthScale;
    const dyLow = sillRise / sourceSillBand;
    const dyHigh = (topY - CURB_HEIGHT - sillRise) / (sourceTopY - sourceSillBand);
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i) + (isFrame ? 0 : sourceHingeHeight);
      const postY = fitHy3dGateHeight(y) - (isFrame ? 0 : hingeY);
      position.setXYZ(i, position.getX(i) * widthScale, postY, position.getZ(i) * depthScale);
      // Correct normals under anisotropic and piecewise vertical scaling.
      n.set(normal.getX(i) / widthScale, normal.getY(i) / (y <= sourceSillBand ? dyLow : dyHigh),
        normal.getZ(i) / depthScale).normalize();
      normal.setXYZ(i, n.x, n.y, n.z);
    }
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const mesh = new T.Mesh(geometry, src.material);
    mesh.name = src.name;
    // The source frame's low metal eave is on +Z. Face it into the
    // courtyard (+X); the independent left/right leaf hinges do not flip.
    mesh.rotation.y = isFrame ? Math.PI / 2 : -Math.PI / 2;
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    mesh.position.y = isFrame ? 0 : CURB_HEIGHT + hingeY - leafBottom;
    return mesh;
  };
  const frame = fit(sourceFrame, true);
  const left = fit(sourceLeft, false);
  const right = fit(sourceRight, false);
  return { frame, left, right, dispose: () => [frame, left, right].forEach(mesh => mesh.geometry.dispose()) };
}
