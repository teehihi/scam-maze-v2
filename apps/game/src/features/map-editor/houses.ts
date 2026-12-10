import type { Feature, Point } from './types';

export const HOUSES = {
 old:{name:'Nhà ống ban công lõm',short:'Nhà ống cũ',color:'#cc9565',roof:'#a85d47',w:4.26,d:8.4,h:6.56},
 modern:{name:'Nhà ống kính lam',short:'Nhà ống mới',color:'#a7d5df',roof:'#527487',w:5.03,d:8.32,h:10.24},
 corner:{name:'Tiệm góc hai mặt',short:'Tiệm góc phố',color:'#d5ab72',roof:'#8e6446',w:6.88,d:9.08,h:10.19},
 glass:{name:'Nhà kính bo góc',short:'Nhà kính',color:'#79a7df',roof:'#47618e',w:7.2,d:8.0,h:12.58},
 garden:{name:'Nhà sân lùi vườn mái',short:'Nhà vườn mái',color:'#a5c381',roof:'#627f4b',w:6.3,d:8.67,h:8.9},
 breeze:{name:'Nhà gạch bông gió',short:'Gạch bông gió',color:'#c38261',roof:'#966149',w:4.86,d:8.632,h:9.13},
 'classic-shop':{name:'Tiệm góc Sài Gòn cổ',short:'Tiệm góc cổ',color:'#d6b48d',roof:'#9c7455',w:6.4,d:7.17,h:7.58},
 'hy3d-row':{name:'Nhà phố hai tầng HY3D',short:'Nhà phố HY3D',color:'#c5be97',roof:'#8c8668',w:5.697,d:7.839,h:7.922},
 'photo-villa':{name:'Biệt thự hai tầng mái ngói',short:'Biệt thự mái ngói',color:'#d0b09e',roof:'#94624e',w:9.545,d:10.925,h:6.51},
 loggia:{name:'Nhà ống loggia sâu',short:'Nhà ống loggia',color:'#b4bbaf',roof:'#7c8579',w:4.9,d:12.8,h:16.25},
 'modern-villa':{name:'Biệt thự hiện đại có sân',short:'Biệt thự sân',color:'#c1c8bd',roof:'#78897e',w:9,d:12.8,h:11},
 'limestone-office':{name:'Văn phòng mặt đá',short:'Văn phòng đá',color:'#bbc4cd',roof:'#6d7e8c',w:7.45,d:12.8,h:22},
 'hy3d-breeze-row':{name:'Nhà ống lam gió',short:'Lam gió',color:'#9f967e',roof:'#776b57',w:4.1,d:9.3,h:10.3},
 'hy3d-ochre-corner':{name:'Nhà góc sơn vàng',short:'Nhà góc vàng',color:'#b69658',roof:'#826b48',w:5.8,d:9.6,h:14},
 'hy3d-glazed-row':{name:'Nhà phố mặt kính',short:'Phố mặt kính',color:'#9e9e95',roof:'#73776f',w:4.6,d:9.6,h:12.5},
 'hy3d-alley-shop':{name:'Tiệm trong hẻm một tầng',short:'Tiệm mái tôn',color:'#919985',roof:'#6b7a70',w:4.5,d:7.2,h:4.3},
 'hy3d-cholon-apartment':{name:'Chung cư cũ Chợ Lớn',short:'Chung cư Chợ Lớn',color:'#a49986',roof:'#777c72',w:8.1,d:9.5,h:15.9},
} as const;
export type HouseType=keyof typeof HOUSES;
export function isHouseType(value:unknown):value is HouseType{
 return typeof value==='string' && Object.hasOwn(HOUSES,value);
}
export function houseFootprint(type:HouseType,[x,z]:Point,angle=0):Point[]{
 const {w,d}=HOUSES[type], c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180);
 return [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>[x+u*c-v*s,z+u*s+v*c]);
}
export function colorsForHouse(f:Feature){
 if(f.houseType)return HOUSES[f.houseType];
 const h=f.height??0;
 if(h>=24)return {color:'#8a9fc4',roof:'#556c91',short:'Nhà cao tầng'};
 if(h>=11)return {color:'#bbaccc',roof:'#796c97',short:'Nhà trung tầng'};
 return {color:'#c6a486',roof:'#9f775d',short:'Nhà thấp tầng'};
}
export function houseAsset(type:HouseType,extension:'jpg'|'glb'){
 return new URL('./houses/'+type+'.'+extension,document.baseURI).href;
}
