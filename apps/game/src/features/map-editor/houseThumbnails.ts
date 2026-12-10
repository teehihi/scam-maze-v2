import type { HouseType } from './houses';

// Embed lightweight editor thumbnails in the authenticated client so later image requests
// cannot fail independently of the page/session. GLBs still load on demand.
const thumbnails=import.meta.glob<string>('./thumbnails/*.webp',{
 eager:true,query:'?inline',import:'default',
});
export const houseThumbnail=(type:HouseType):string=>
 thumbnails['./thumbnails/'+type+'.webp'];
