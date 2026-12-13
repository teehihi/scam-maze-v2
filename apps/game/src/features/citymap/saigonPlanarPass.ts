import type { Camera, PerspectiveCamera, WebGLRenderer } from "three";

type Surface = "canal" | "pool" | "road";
type Captures = Record<Surface, number> & { active: Surface | null; failed: number };
const perRenderer = new WeakMap<WebGLRenderer, Captures>();

function counters(renderer: WebGLRenderer) {
  let counts = perRenderer.get(renderer);
  if (!counts) {
    counts = { canal: 0, pool: 0, road: 0, active: null, failed: 0 };
    perRenderer.set(renderer, counts);
  }
  return counts;
}

export function reflectionStats(renderer: WebGLRenderer) {
  return { ...counters(renderer) };
}

export function insideReflection(renderer: WebGLRenderer) {
  return perRenderer.get(renderer)?.active != null;
}

/**
 * All three surfaces borrow the renderer. A secondary camera may read a prior
 * texture but must never claim another pass. Preserve the host's pending shadow
 * update and active face even if a material throws while rendering the bank.
 */
export function renderPlanarPass(renderer: WebGLRenderer, camera: Camera, surface: Surface, render: () => void) {
  const counts = counters(renderer);
  if (counts.active) return false;
  const { shadowMap, xr } = renderer;
  const target = renderer.getRenderTarget(), face = renderer.getActiveCubeFace(), mip = renderer.getActiveMipmapLevel();
  const auto = shadowMap.autoUpdate, dirty = shadowMap.needsUpdate, vr = xr.enabled;
  counts.active = surface;
  try {
    shadowMap.needsUpdate = false;
    shadowMap.autoUpdate = false;
    render();
    counts[surface]++;
    return true;
  } catch (error) {
    counts.failed++;
    throw error;
  } finally {
    counts.active = null;
    shadowMap.needsUpdate = dirty;
    shadowMap.autoUpdate = auto;
    xr.enabled = vr;
    if (renderer.getRenderTarget() !== target || renderer.getActiveCubeFace() !== face || renderer.getActiveMipmapLevel() !== mip)
      renderer.setRenderTarget(target, face, mip);
    const viewport = (camera as PerspectiveCamera).viewport;
    if (viewport) renderer.state.viewport(viewport);
  }
}
