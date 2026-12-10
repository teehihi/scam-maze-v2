import {describe,it,expect} from 'vitest';
import {roadWidthFromDrag,roadHandleAnchor} from './roadWidth';
describe('road width direct manipulation',()=>{
 it('uses perpendicular movement, keeps both sides symmetric, and limits the width',()=>{
  expect(roadWidthFromDrag(8,[20,-12],[0,-1],1,4)).toBe(14);
  expect(roadWidthFromDrag(8,[20,12],[0,-1],-1,4)).toBe(14);
  expect(roadWidthFromDrag(8,[100,0],[0,-1],1,4)).toBe(8);
  expect(roadWidthFromDrag(8,[0,100],[0,-1],1,4)).toBe(.4);
 });
 it('anchors on an onscreen segment even when both endpoints are outside',()=>{
  expect(roadHandleAnchor([[-110,152],[230,152]],200,320)).toMatchObject({p:[100,152],n:[-0,1]});
  expect(roadHandleAnchor([[-110,-152],[-230,-152]],200,320)).toBeUndefined();
 });
});
