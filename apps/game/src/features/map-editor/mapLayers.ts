import type { FeatureKind } from './types';
 
/** 2D draws and picks in surface order, independently from the checkbox list.
 * Protected plots are ground, like the low protected mesh in the 3D scene. */
const stack: Record<FeatureKind,number> = {
  water:0, protected:1, road:2, sidewalk:3, building:4, crosswalk:5, signal:6, prop:7,
};
export const mapPaintOrder=(kind:FeatureKind)=>stack[kind];
