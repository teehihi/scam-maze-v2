import type { Space, Use } from './programme';
import { tenantDisplayName } from './tenantIdentity';

type CampaignUse = Use | 'mall';
export type Campaign = Readonly<{ title: string; use: CampaignUse }>;
type Venue = Pick<Space, 'id' | 'name' | 'use'>;

export const surfaceBrand = ({id, name}: Pick<Venue, 'id' | 'name'>) =>
  id === 'L4-10' ? 'UNICOOL' : tenantDisplayName(id, name);

export const tenantCampaign = (shop: Venue): Campaign => ({title: surfaceBrand(shop), use: shop.use});
export const featureCampaign = (id: string, use: Use): Campaign => ({title: surfaceBrand({id, name: 'SAIGON CENTRE'}), use});
export const mallCampaign: Campaign = {title: 'SAIGON CENTRE', use: 'mall'};

const palettes = [
  ['#f6e5cc', '#bd7956', '#422923'], ['#ece8d2', '#a2ad91', '#18372f'],
  ['#e9d9cf', '#b9829a', '#4a263e'], ['#e4e9e8', '#93aaba', '#1d3243'],
] as const;
const care = new Set<CampaignUse>(['perfume','cosmetics','salon']);
const dining = new Set<CampaignUse>(['dining','grill','sushi','noodles','market','pantry','bakery','cafe','tea','dessert']);
const apparel = new Set<CampaignUse>(['fashion','denim','kids']);
const equipment = new Set<CampaignUse>(['sport','shoes','court']);

// Render an original, unbranded product silhouette and set the exact public
// title in the same tile. Never reuse legacy lettering baked into a stock ad.
export function drawCampaign(c: CanvasRenderingContext2D, campaign: Campaign, x: number, y: number, w: number, h: number) {
  const seed = [...campaign.title].reduce((n, ch) => ((n * 31 + ch.charCodeAt(0)) >>> 0), 0);
  const {title, use} = campaign;
  const [bg, mid, ink] = palettes[use === 'bags' || use === 'luggage' ? 0 : use === 'watch' ? 3 : seed % palettes.length];
  c.save(); c.translate(x, y); c.scale(w / 96, h / 144);
  const paper = c.createLinearGradient(0, 0, 96, 144);
  paper.addColorStop(0, bg); paper.addColorStop(1, mid);
  c.fillStyle = paper; c.fillRect(0, 0, 96, 144);
  c.strokeStyle = ink; c.lineWidth = 1; c.strokeRect(5, 5, 86, 134);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = ink; c.font = 'bold 13px Georgia, serif'; c.fillText(title, 48, 23, 80);
  c.fillRect(39, 34, 18, 1);
  c.fillStyle = '#ffefe598'; c.beginPath(); c.ellipse(48, 84, 34, 40, -0.32, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#29190330'; c.beginPath(); c.ellipse(49, 119, 31, 5, 0, 0, Math.PI * 2); c.fill();
  const box = (x: number,y: number,w: number,h: number,r: number,color: string) => {
    c.beginPath(); c.roundRect(x,y,w,h,r); c.fillStyle = color; c.fill();
  };
  const oval = (x: number,y: number,rx: number,ry: number,color: string) => {
    c.beginPath(); c.ellipse(x,y,rx,ry,0,0,Math.PI*2); c.fillStyle = color; c.fill();
  };
  if (use === 'bags' || use === 'luggage') {
    c.strokeStyle = ink; c.lineWidth = 5; c.beginPath(); c.arc(47, 76, 13, Math.PI, 2*Math.PI); c.stroke();
    const leather = c.createLinearGradient(20, 75, 75, 120);
    leather.addColorStop(0, mid); leather.addColorStop(1, ink);
    c.fillStyle = leather; c.beginPath(); c.roundRect(19, 76, 58, 42, 7); c.fill();
    c.strokeStyle = bg; c.lineWidth = .75; c.strokeRect(24, 81, 48, 31);
    box(44, 91, 9, 7, 2, '#d9b571');
  } else if (use === 'watch' || use === 'jewels') {
    if (use === 'watch') {
      box(42, 52, 12, 64, 4, ink); oval(48, 84, 22, 22, ink); oval(48, 84, 19, 19, '#d9b571');
      oval(48, 84, 16, 16, bg); c.strokeStyle = ink; c.lineWidth = 2;
      c.beginPath(); c.moveTo(48, 74); c.lineTo(48, 84); c.lineTo(56, 90); c.stroke();
    } else {
      c.strokeStyle = '#a7763d'; c.lineWidth = 5; c.beginPath(); c.ellipse(48, 92, 24, 19, -.28, 0, Math.PI * 2); c.stroke();
      c.fillStyle = ink; c.beginPath(); c.moveTo(48, 53); c.lineTo(65, 72); c.lineTo(48, 86); c.lineTo(31, 72); c.closePath(); c.fill();
      c.fillStyle = bg; c.beginPath(); c.moveTo(48, 57); c.lineTo(55, 71); c.lineTo(42, 72); c.closePath(); c.fill();
    }
  } else if (care.has(use)) {
    box(40, 50, 16, 15, 2, ink); box(29, 63, 38, 54, 8, ink);
    box(32, 76, 32, 24, 3, bg); box(35, 80, 2, 14, 1, mid);
  } else if (dining.has(use)) {
    if (use === 'cafe' || use === 'tea') {
      oval(48,108,26,8,ink); box(29,76,38,26,7,ink); oval(48,76,18,7,mid);
      c.strokeStyle=ink; c.lineWidth=4; c.beginPath(); c.arc(67,85,9,-Math.PI/2,Math.PI/2); c.stroke();
    } else {
      oval(48,93,32,26,ink); oval(48,91,28,22,bg); oval(48,91,23,17,mid);
      for (let i=0;i<7;i++) oval(34+i*4.7,86+(i%3)*4,4,2.5,i%2?ink:'#fdf0c7');
      c.strokeStyle=ink; c.lineWidth=2; c.beginPath(); c.moveTo(37,79); c.lineTo(74,59); c.moveTo(40,83); c.lineTo(78,64); c.stroke();
    }
  } else if (apparel.has(use)) {
    c.fillStyle=ink; c.beginPath();
    [[29,68],[39,62],[46,67],[52,67],[59,62],[69,68],[79,87],[65,94],[63,115],[33,115],[31,94],[17,87]].forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    c.closePath(); c.fill(); box(46, 76, 4, 37, 1, mid);
  } else if (equipment.has(use)) {
    c.fillStyle=ink; c.beginPath();
    c.moveTo(15,105); c.quadraticCurveTo(21,95,39,91); c.lineTo(49,72);
    c.quadraticCurveTo(60,70,63,86); c.quadraticCurveTo(82,92,83,106); c.lineTo(82,115); c.lineTo(15,115); c.closePath(); c.fill();
    box(16,108,66,6,2,bg);
    for(let i=0;i<4;i++) box(44+i*4,82+i*2,13,2,1,mid);
  } else {
    for(let i=0;i<3;i++) { box(24+i*13,70+i*9,35,46-i*8,4,ink); box(26+i*13,77+i*9,30,5,1,mid); }
  }
  c.restore();
}
