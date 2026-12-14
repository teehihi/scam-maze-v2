import * as T from "three";

/**
 * Only for the city PCX, A45 exhibit and Chapter 1 Cub. Each caller owns
 * its GLTFLoader result and prepares it before the first draw or clone.
 * In r174 even one transmissive visor re-renders the entire opaque city.
 * These models have thin sheets and lamp covers, with no optical volume.
 */
export function prepareStreetVehicleOptics(root: T.Object3D, model: "cub" | "pcx" | "a45") {
  root.traverse(object => {
    if (!(object instanceof T.Mesh)) return;
    for (const m of Array.isArray(object.material) ? object.material : [object.material]) {
      if (!(m instanceof T.MeshPhysicalMaterial) || m.transmission <= 0) continue;
      if (model === "cub") {
        // One RGB compression atlas sets transmission on the opaque rubber,
        // paint, spokes and upholstery. The actual lamps are separate meshes.
        // Keep the map on the material so disposeScene still owns the texture.
        if (m.transmissionMap && !m.transparent) m.transmission = 0;
        continue;
      }

      const lamp = model === "pcx" && (m.name === "lanterna" || m.name === "parte_escura_lanterna");
      if (!m.transparent && !lamp) continue;
      if (lamp) m.opacity = 1 - .42 * m.transmission;
      m.transmission = 0;
      m.transparent = true;
      m.depthWrite = false;
      // The same thin pane is visible from both seats and the street.
      m.forceSinglePass = true;
      m.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
          float sheetFacing = clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.);
          diffuseColor.a += (1. - diffuseColor.a) * pow(1. - sheetFacing, 5.);
          #include <opaque_fragment>
        `);
      };
      m.customProgramCacheKey = () => "saigon-vehicle-thin-sheet-v1";
    }
  });
}
